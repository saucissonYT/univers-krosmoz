import assert from "node:assert/strict";
import { KF_ARTIFACTS } from "../data/krosmoz-fighting/artifacts.js";
import { KF_COMBATANTS } from "../data/krosmoz-fighting/combatants.js";
import { KF_LOCATIONS } from "../data/krosmoz-fighting/locations.js";
import { advanceAfterBattle, createNewGame, ensureBattleResult, isGameInProgress, normalizeGameStatus, rerollOffers, selectOffer } from "../scripts/krosmoz-fighting/engine/game-state.js";
import { generateEnemyTeams, STAGE_ORDER } from "../scripts/krosmoz-fighting/engine/opponents.js";
import { calculateTeamProfile } from "../scripts/krosmoz-fighting/engine/scoring.js";
import { simulateBattle } from "../scripts/krosmoz-fighting/engine/simulation.js";
import { getRoleContributions } from "../scripts/krosmoz-fighting/engine/synergies.js";
import { isTopTier, TIER_ORDER } from "../scripts/krosmoz-fighting/engine/tiers.js";

const data = {
  combatants: KF_COMBATANTS,
  locations: KF_LOCATIONS,
  artifacts: KF_ARTIFACTS
};
const simpleSynergyRoles = new Set(["degats", "resistance", "entrave", "aide", "tempo"]);

function draftFirstValidTeam(seed = "test-seed") {
  let game = createNewGame({ seed, gameId: seed, data });
  while (game.phase === "draft") {
    game = selectOffer(game, game.currentOffers[0].id, data);
  }
  return game;
}

function ids(items) {
  return items.map((item) => item.id);
}

{
  for (const combatant of KF_COMBATANTS) {
    assert(combatant.roles.every((role) => simpleSynergyRoles.has(role)), `${combatant.name} utilise un rôle de jauge simplifié`);
    assert(Object.keys(combatant.synergyWeights || {}).every((role) => simpleSynergyRoles.has(role)), `${combatant.name} pondère seulement une jauge simplifiée`);
    assert(TIER_ORDER.includes(combatant.tier), `${combatant.name} possède un rang valide`);
  }

  for (const item of [...KF_LOCATIONS, ...KF_ARTIFACTS]) {
    const affinities = Object.keys(item.affinities || {});
    const gaugeAffinities = affinities.filter((affinity) => simpleSynergyRoles.has(affinity));
    assert(affinities.every((affinity) => simpleSynergyRoles.has(affinity)), `${item.name} expose seulement les cinq synergies`);
    assert(gaugeAffinities.length > 0, `${item.name} remplit au moins une jauge simplifiée`);
  }
}

{
  const goultard = KF_COMBATANTS.find((item) => item.id === "goultard");
  assert.deepEqual(getRoleContributions(goultard, simpleSynergyRoles), ["degats", "degats"], "Goultard remplit deux crans de dégâts");
}

{
  const game = draftFirstValidTeam("repro");
  const enemy = game.enemies[0].team;
  const first = simulateBattle(game.playerTeam, enemy, "same");
  const second = simulateBattle(game.playerTeam, enemy, "same");
  const third = simulateBattle(game.playerTeam, enemy, "other");
  assert.deepEqual(first, second, "même graine = même résultat");
  assert.notDeepEqual(first, third, "graine différente = résultat différent");
}

{
  // Chaque combat fait entre 5 et 7 actions : l'ordre est mélangé mais le match
  // se termine toujours par l'action décisive de l'équipe victorieuse.
  let playerWins = 0;
  let enemyWins = 0;
  for (let index = 0; index < 40; index += 1) {
    const game = draftFirstValidTeam(`finisher-${index}`);
    for (let stage = 0; stage < game.enemies.length; stage += 1) {
      const result = simulateBattle(game.playerTeam, game.enemies[stage].team, `${game.seed}:battle:${stage}`);
      const events = result.events;
      const loserSide = result.winner === "player" ? "enemy" : "player";
      const winnerActions = events.filter((event) => event.side === result.winner).length;
      const loserActions = events.filter((event) => event.side === loserSide).length;
      assert(events.length >= 5 && events.length <= 7, `5 à 7 actions (seed ${index}, manche ${stage})`);
      assert.equal(events.at(-1).type, "finisher", `la dernière action est l'assaut décisif (seed ${index}, manche ${stage})`);
      assert.equal(events.at(-1).side, result.winner, `le match se termine par une action du vainqueur (seed ${index}, manche ${stage})`);
      assert.equal(winnerActions, Math.ceil(events.length / 2), `le vainqueur garde la majorité des actions (seed ${index}, manche ${stage})`);
      assert.equal(loserActions, Math.floor(events.length / 2), `le perdant a le reste des actions (seed ${index}, manche ${stage})`);
      if (result.winner === "player") playerWins += 1;
      else enemyWins += 1;
    }
  }
  assert(playerWins > 0 && enemyWins > 0, "le tournoi contient des victoires et des défaites");
}

{
  let game = createNewGame({ seed: "reroll", gameId: "reroll", data });
  const before = ids(game.currentOffers);
  game = rerollOffers(game, data);
  assert.equal(game.rerollsRemaining, 2, "un reroll consomme une charge");
  assert.notDeepEqual(ids(game.currentOffers), before, "un reroll remplace les offres immédiates");
}

{
  const game = draftFirstValidTeam("duplicates");
  assert.equal(new Set(ids(game.playerTeam.combatants)).size, 3, "pas de doublon dans la composition joueur");
}

{
  // Le slot élite (SSS/SS/S) est limité à un seul combattant par équipe, et son
  // apparition est probabiliste : une équipe a 0 ou 1 élite, jamais plus.
  let zeroElite = 0;
  let oneElite = 0;
  for (let index = 0; index < 60; index += 1) {
    const game = draftFirstValidTeam(`elite-slot-${index}`);
    const elites = game.playerTeam.combatants.filter(isTopTier);
    assert(elites.length <= 1, `au plus un élite par composition joueur (seed ${index})`);
    if (elites.length === 0) zeroElite += 1;
    else oneElite += 1;
  }
  assert(zeroElite > 0, "certaines équipes joueur n'ont pas d'élite (apparition probabiliste)");
  assert(oneElite > 0, "certaines équipes joueur possèdent un élite");

  for (const enemy of draftFirstValidTeam("elite-enemies").enemies) {
    assert(enemy.team.combatants.filter(isTopTier).length <= 1, "au plus un élite par équipe adverse");
  }
}

{
  // Le rang détermine la puissance : plus le rang est élevé, plus le rating l'est.
  const averages = TIER_ORDER.map((tier) => {
    const group = KF_COMBATANTS.filter((item) => item.tier === tier);
    const sum = group.reduce((total, item) => total + item.rating, 0);
    return sum / group.length;
  });
  for (let index = 1; index < averages.length; index += 1) {
    assert(averages[index - 1] > averages[index], `le rang ${TIER_ORDER[index - 1]} est plus fort que ${TIER_ORDER[index]}`);
  }
}

{
  const game = draftFirstValidTeam("enemy-exclusion");
  const playerCombatants = new Set(ids(game.playerTeam.combatants));
  const playerLocation = game.playerTeam.location.id;
  const playerArtifact = game.playerTeam.artifact.id;
  for (const enemy of game.enemies) {
    assert(enemy.team.combatants.every((item) => !playerCombatants.has(item.id)), "les adversaires excluent les combattants joueur");
    assert.notEqual(enemy.team.location.id, playerLocation, "les adversaires excluent le lieu joueur");
    assert.notEqual(enemy.team.artifact.id, playerArtifact, "les adversaires excluent l'artefact joueur");
  }
}

{
  const badRelationTeam = {
    combatants: [
      KF_COMBATANTS.find((item) => item.id === "yugo"),
      KF_COMBATANTS.find((item) => item.id === "qilby"),
      KF_COMBATANTS.find((item) => item.id === "nox")
    ],
    location: KF_LOCATIONS.find((item) => item.id === "xelorium"),
    artifact: KF_ARTIFACTS.find((item) => item.id === "eliacube")
  };
  const profile = calculateTeamProfile(badRelationTeam);
  assert(profile.relationshipBonus < 0, "les mauvaises relations appliquent un malus");
  assert(profile.tagSynergyBonus <= 12, "les synergies de tags sont plafonnées");
  assert(profile.locationBonus <= 14, "le lieu est plafonné");
  assert(profile.artifactBonus <= 14, "l'artefact est plafonné");
}

{
  const game = draftFirstValidTeam("difficulty");
  const scores = game.enemies.map((enemy) => enemy.profile.intrinsicScore);
  assert.equal(scores.length, 4, "quatre adversaires générés");
  assert(scores[3] >= scores[0], "la finale est plus forte que la qualification");
  assert.deepEqual(game.enemies.map((enemy) => enemy.stageKey), STAGE_ORDER, "ordre des manches cohérent");
}

{
  let game = draftFirstValidTeam("stored-battle");
  game = ensureBattleResult(game, 0);
  const stored = structuredClone(game.battleResults[0]);
  game = ensureBattleResult(game, 0);
  assert.deepEqual(game.battleResults[0], stored, "un combat déjà calculé n'est pas recalculé");
}

{
  const stale = draftFirstValidTeam("stale-defeat");
  stale.battleResults[0] = {
    stageKey: "qualification",
    label: "Qualification",
    enemy: stale.enemies[0],
    result: { winner: "enemy" }
  };
  stale.phase = "battle";
  stale.status = "in-progress";
  const normalized = normalizeGameStatus(stale);
  assert.equal(normalized.phase, "battle", "une défaite calculée reste affichable comme combat");
  assert.equal(normalized.status, "in-progress", "une défaite non validée laisse jouer le récit du combat");
  assert.equal(normalized.currentStage, 0, "la reprise revient sur le combat perdu");
}

{
  let game = draftFirstValidTeam("finalized-defeat");
  game.battleResults[0] = {
    stageKey: "qualification",
    label: "Qualification",
    enemy: game.enemies[0],
    result: { winner: "enemy" }
  };
  game.phase = "battle";
  game.status = "in-progress";
  game = advanceAfterBattle(game);
  const normalized = normalizeGameStatus(game);
  assert.equal(normalized.phase, "result", "une défaite validée devient terminale");
  assert.equal(normalized.status, "defeat", "une défaite validée n'est plus en cours");
  assert.equal(isGameInProgress(normalized), false, "une défaite finalisée ne déclenche pas la reprise en cours");
}

{
  const reducedData = {
    combatants: KF_COMBATANTS.map((item, index) => ({ ...item, enabled: index < 4 })),
    locations: KF_LOCATIONS.map((item, index) => ({ ...item, enabled: index < 2 })),
    artifacts: KF_ARTIFACTS.map((item, index) => ({ ...item, enabled: index < 2 }))
  };
  let game = createNewGame({ seed: "disabled", gameId: "disabled", data: reducedData });
  assert.equal(game.currentOffers.length, 3, "les offres fonctionnent avec des données désactivées");
}

{
  const game = draftFirstValidTeam("opponents-pure");
  const first = generateEnemyTeams(game.playerTeam, "opponents-pure", data);
  const second = generateEnemyTeams(game.playerTeam, "opponents-pure", data);
  assert.deepEqual(first, second, "génération adverse reproductible");
}

console.log("Tests Krosmoz Fighting OK");
