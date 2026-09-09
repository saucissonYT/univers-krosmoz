import { KF_ARTIFACTS } from "../../../data/krosmoz-fighting/artifacts.js?v=15bbcf518d";
import { KF_COMBATANTS } from "../../../data/krosmoz-fighting/combatants.js?v=dfbe3c8072";
import { KF_LOCATIONS } from "../../../data/krosmoz-fighting/locations.js?v=6fe37d0314";
import { createRng, shuffle, weightedPick } from "./random.js?v=bf489d0644";
import { generateEnemyTeams } from "./opponents.js?v=8537d0dd53";
import { simulateBattle } from "./simulation.js?v=60e58839aa";
import { KF_VERSION } from "./storage.js?v=2745b158cd";
import { ELITE_SLOT_PROBABILITY, isTopTier, TOP_TIER_WEIGHTS } from "./tiers.js?v=b8aeea8dcb";

export const PICK_STEPS = [
  { key: "combatant-1", label: "Premier combattant", type: "combatant" },
  { key: "combatant-2", label: "Deuxième combattant", type: "combatant" },
  { key: "combatant-3", label: "Troisième combattant", type: "combatant" },
  { key: "location", label: "Lieu", type: "location" },
  { key: "artifact", label: "Artefact", type: "artifact" }
];

export function createGameId(now = Date.now()) {
  return `kf-${now.toString(36)}-${Math.floor(Math.random() * 1_000_000).toString(36)}`;
}

function enabled(items, requireImage = false) {
  return items.filter((item) => {
    if (item.enabled === false) return false;
    if (!requireImage) return true;
    return typeof item.image === "string"
      && item.image.trim() !== ""
      && !/(?:^|[\\/])notfound(?:\.[a-z0-9]+)?(?:[?#]|$)/i.test(item.image);
  });
}

function poolForStep(step, game, data) {
  if (step.type === "combatant") {
    const picked = new Set(game.playerTeam.combatants.map((item) => item.id));
    return enabled(data.combatants).filter((item) => !picked.has(item.id));
  }
  if (step.type === "location") return enabled(data.locations);
  return enabled(data.artifacts, true);
}

export function getDefaultData() {
  return {
    combatants: KF_COMBATANTS,
    locations: KF_LOCATIONS,
    artifacts: KF_ARTIFACTS
  };
}

// Propose trois combattants en respectant la règle du slot élite :
// au plus un personnage SSS/SS/S par équipe, et son apparition est
// probabiliste (décidée au début de la partie pour cette équipe).
// - Équipe sans slot élite : aucune offre élite.
// - Équipe avec slot élite : tant qu'aucun élite n'est choisi, chaque tirage
//   contient une offre élite ; sur le dernier choix sans élite, toutes les
//   offres sont élites. Une fois l'élite choisie, plus aucune n'apparaît.
function generateCombatantOffers(source, game, rng) {
  const pickedElite = game.playerTeam.combatants.filter(isTopTier).length;
  const remaining = 3 - game.playerTeam.combatants.length;
  const hasEliteSlot = game.playerTeam?.hasEliteSlot !== false;
  const topPool = source.filter(isTopTier);
  const nonTopPool = source.filter((item) => !isTopTier(item));

  const fillTo = (offers) => {
    if (offers.length >= 3) return shuffle(offers, rng).slice(0, 3);
    const missing = shuffle(source.filter((item) => !offers.some((offer) => offer.id === item.id)), rng);
    return shuffle([...offers, ...missing], rng).slice(0, 3);
  };

  if (pickedElite >= 1 || !hasEliteSlot) {
    // Slot élite déjà rempli, ou équipe sans slot élite : aucune offre élite.
    return fillTo(shuffle(nonTopPool, rng).slice(0, 3));
  }

  if (remaining === 1) {
    // Dernier combattant sans élite : toutes les offres sont élites.
    return fillTo(shuffle(topPool, rng).slice(0, 3));
  }

  // Une offre élite pondérée (SSS rare, S courant) + deux offres non-élites.
  const elite = topPool.length ? weightedPick(topPool, rng, (item) => TOP_TIER_WEIGHTS[item.tier] || 1) : null;
  const others = shuffle(nonTopPool, rng).slice(0, 2);
  return fillTo(elite ? [elite, ...others] : others);
}

export function generateOffers(game, data = getDefaultData(), avoidIds = []) {
  const step = PICK_STEPS[game.currentPick];
  if (!step) return [];
  const avoid = new Set(avoidIds);
  const pool = poolForStep(step, game, data);
  const strictPool = pool.filter((item) => !avoid.has(item.id));
  const source = strictPool.length >= 3 ? strictPool : pool;
  const rng = createRng(`${game.seed}:offer:${game.currentPick}:${game.offerRolls[game.currentPick] || 0}`);
  if (step.type === "combatant") return generateCombatantOffers(source, game, rng);
  return shuffle(source, rng).slice(0, 3);
}

export function createNewGame(options = {}) {
  const gameId = options.gameId || createGameId(options.now);
  const seed = options.seed || gameId;
  const game = {
    version: KF_VERSION,
    gameId,
    seed,
    phase: "draft",
    currentPick: 0,
    rerollsRemaining: 3,
    offerRolls: {},
    currentOffers: [],
    playerTeam: {
      combatants: [],
      location: null,
      artifact: null,
      // Apparition probabiliste du slot élite, déterministe pour cette partie.
      hasEliteSlot: createRng(`${seed}:elite-slot`)() < ELITE_SLOT_PROBABILITY
    },
    enemies: [],
    battleResults: [],
    currentStage: 0,
    status: "in-progress"
  };
  game.currentOffers = generateOffers(game, options.data || getDefaultData());
  return game;
}

export function rerollOffers(game, data = getDefaultData()) {
  if (game.phase !== "draft" || game.rerollsRemaining <= 0) return game;
  const next = structuredClone(game);
  const currentIds = next.currentOffers.map((item) => item.id);
  next.rerollsRemaining -= 1;
  next.offerRolls[next.currentPick] = (next.offerRolls[next.currentPick] || 0) + 1;
  next.currentOffers = generateOffers(next, data, currentIds);
  return next;
}

export function selectOffer(game, offerId, data = getDefaultData()) {
  if (game.phase !== "draft") return game;
  const offer = game.currentOffers.find((item) => item.id === offerId);
  if (!offer) return game;
  const next = structuredClone(game);
  const step = PICK_STEPS[next.currentPick];

  if (step.type === "combatant") next.playerTeam.combatants.push(offer);
  if (step.type === "location") next.playerTeam.location = offer;
  if (step.type === "artifact") next.playerTeam.artifact = offer;

  next.currentPick += 1;
  if (next.currentPick >= PICK_STEPS.length) {
    next.phase = "battle";
    next.currentOffers = [];
    next.enemies = generateEnemyTeams(next.playerTeam, next.seed, data);
  } else {
    next.currentOffers = generateOffers(next, data);
  }

  return next;
}

export function ensureBattleResult(game, stageIndex) {
  if (game.phase !== "battle" || game.battleResults[stageIndex]) return normalizeGameStatus(game);
  const enemy = game.enemies[stageIndex];
  if (!enemy) return game;
  const next = structuredClone(game);
  const result = simulateBattle(next.playerTeam, enemy.team, `${next.seed}:battle:${stageIndex}`);
  next.battleResults[stageIndex] = {
    stageKey: enemy.stageKey,
    label: enemy.label,
    enemy,
    result
  };
  return next;
}

export function advanceAfterBattle(game) {
  if (game.phase !== "battle") return game;
  const current = game.battleResults[game.currentStage];
  if (!current) return game;
  const next = structuredClone(game);

  if (current.result.winner === "enemy") {
    next.battleResults[next.currentStage].resultViewed = true;
    next.phase = "result";
    next.status = "defeat";
    return next;
  }

  if (next.currentStage >= 3) {
    next.battleResults[next.currentStage].resultViewed = true;
    next.phase = "result";
    next.status = "champion";
    return next;
  }

  next.battleResults[next.currentStage].resultViewed = true;
  next.currentStage += 1;
  return next;
}

export function isValidSavedGame(game) {
  return Boolean(
    game &&
    game.version === KF_VERSION &&
    game.gameId &&
    game.seed &&
    game.playerTeam &&
    Array.isArray(game.playerTeam.combatants) &&
    Array.isArray(game.battleResults)
  );
}

export function normalizeGameStatus(game) {
  if (!isValidSavedGame(game)) return game;
  const next = structuredClone(game);
  const lostBattleIndex = next.battleResults.findIndex((battle) => battle?.result?.winner === "enemy");
  const wins = next.battleResults.filter((battle) => battle?.result?.winner === "player").length;

  if (lostBattleIndex >= 0 && next.phase === "battle" && next.status === "in-progress") {
    next.currentStage = lostBattleIndex;
    return next;
  }

  if (lostBattleIndex >= 0) {
    next.phase = "result";
    next.status = "defeat";
    next.currentStage = lostBattleIndex;
    return next;
  }

  if (wins >= 4) {
    next.phase = "result";
    next.status = "champion";
    next.currentStage = 3;
    return next;
  }

  if (next.phase === "result" && next.status === "in-progress") {
    next.phase = "battle";
  }

  return next;
}

export function isGameInProgress(game) {
  const normalized = normalizeGameStatus(game);
  return Boolean(isValidSavedGame(normalized) && normalized.status === "in-progress" && normalized.phase !== "result");
}
