import { createRng, shuffle } from "./random.js?v=bf489d0644";
import { calculateMatchup, calculateTeamProfile } from "./scoring.js?v=511b520589";
import { describeToken } from "./synergies.js?v=277dff75c2";

function randomFactor(rng) {
  return 0.95 + rng() * 0.1;
}

function pickActionCount(rng) {
  const roll = rng();
  if (roll < 0.5) return 5;
  if (roll < 0.85) return 6;
  return 7;
}

function strongestPositive(profile) {
  const entries = [
    ["role", profile.roleBonus, "Une répartition des rôles équilibrée stabilise l'équipe."],
    ["tags", profile.tagSynergyBonus, `La synergie ${describeToken(profile.tagSynergies?.[0]?.tag || "d'équipe")} s'active.`],
    ["location", profile.locationBonus, `${profile.locationDetails?.[0]?.combatantName || "L'équipe"} profite du terrain.`],
    ["artifact", profile.artifactBonus, `${profile.artifactDetails?.[0]?.combatantName || "L'équipe"} tire parti de l'artefact.`],
    ["relation", profile.relationshipBonus, profile.relationships?.[0]?.description || "Une relation spéciale influence la cohésion."]
  ];
  return entries.filter(([, value]) => value > 1).sort((a, b) => b[1] - a[1])[0];
}

function strongestNegative(profile) {
  if (profile.relationshipBonus < 0) {
    return ["relation", profile.relationshipBonus, profile.relationships?.find((item) => item.bonus < 0)?.description || "Une mauvaise relation coûte de la cohésion."];
  }
  if (profile.roleBonus < 0) return ["role", profile.roleBonus, "La composition manque d'équilibre dans ses rôles."];
  return null;
}

const GENERIC_ACTIONS = {
  player: ["Votre équipe enchaîne les coups.", "Votre équipe garde le rythme."],
  enemy: ["L'adversaire enchaîne les coups.", "L'adversaire garde le rythme."]
};

export function buildBattleEvents(playerTeam, enemyTeam, playerProfile, enemyProfile, matchup, winner, playerFactor, enemyFactor, rng) {
  const contextual = [];
  const playerPositive = strongestPositive(playerProfile);
  const enemyPositive = strongestPositive(enemyProfile);
  const playerNegative = strongestNegative(playerProfile);
  const enemyNegative = strongestNegative(enemyProfile);

  if (playerPositive) contextual.push({ type: playerPositive[0], side: "player", label: playerPositive[2] });
  if (enemyPositive) contextual.push({ type: enemyPositive[0], side: "enemy", label: enemyPositive[2] });
  if (playerNegative) contextual.push({ type: playerNegative[0], side: "enemy", label: playerNegative[2] });
  if (enemyNegative) contextual.push({ type: enemyNegative[0], side: "player", label: enemyNegative[2] });
  for (const note of matchup.notes || []) contextual.push({ type: "counter", side: note.side, label: note.label });

  if (Math.abs(playerFactor - enemyFactor) > 0.055) {
    contextual.push({
      type: "variance",
      side: playerFactor > enemyFactor ? "player" : "enemy",
      label: playerFactor > enemyFactor
        ? "Un enchaînement favorable vous donne une courte avance."
        : "L'adversaire profite d'un tempo favorable."
    });
  }

  // 5 à 7 étapes selon le combat. L'ordre des coups est mélangé : on ne sait
  // plus d'avance que le premier qui tape est le vainqueur. La toute dernière
  // action reste toujours l'assaut décisif de l'équipe victorieuse.
  const loserSide = winner === "player" ? "enemy" : "player";
  const totalActions = pickActionCount(rng);
  const winnerCount = Math.ceil(totalActions / 2);
  const loserCount = Math.floor(totalActions / 2);

  const pools = {
    [winner]: contextual.filter((event) => event.side === winner),
    [loserSide]: contextual.filter((event) => event.side === loserSide)
  };
  const fillers = {
    [winner]: [...GENERIC_ACTIONS[winner]],
    [loserSide]: [...GENERIC_ACTIONS[loserSide]]
  };
  const take = (side) => pools[side].shift() || {
    type: "counter",
    side,
    label: fillers[side].shift() || "Le combat se poursuit."
  };

  const events = [];
  for (let index = 0; index < winnerCount - 1; index += 1) events.push(take(winner));
  for (let index = 0; index < loserCount; index += 1) events.push(take(loserSide));
  const ordered = shuffle(events, rng);
  ordered.push({
    type: "finisher",
    side: winner,
    label: winner === "player"
      ? `${playerTeam.combatants[0].name} mène l'assaut décisif.`
      : `${enemyTeam.combatants[0].name} prend définitivement l'avantage.`
  });
  return ordered;
}

export function simulateBattle(playerTeam, enemyTeam, seed) {
  const rng = createRng(seed);
  const playerProfile = calculateTeamProfile(playerTeam);
  const enemyProfile = calculateTeamProfile(enemyTeam);
  const matchup = calculateMatchup(playerProfile, enemyProfile);
  const playerFactor = randomFactor(rng);
  const enemyFactor = randomFactor(rng);
  const playerScore = (playerProfile.intrinsicScore + matchup.playerBonus) * playerFactor;
  const enemyScore = (enemyProfile.intrinsicScore + matchup.enemyBonus) * enemyFactor;
  const winner = playerScore >= enemyScore ? "player" : "enemy";

  return {
    winner,
    playerScore: Number(playerScore.toFixed(1)),
    enemyScore: Number(enemyScore.toFixed(1)),
    playerProfile,
    enemyProfile,
    matchup,
    playerRandomFactor: Number(playerFactor.toFixed(3)),
    enemyRandomFactor: Number(enemyFactor.toFixed(3)),
    events: buildBattleEvents(playerTeam, enemyTeam, playerProfile, enemyProfile, matchup, winner, playerFactor, enemyFactor, rng)
  };
}
