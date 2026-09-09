import { KF_COMBATANTS } from "../../../data/krosmoz-fighting/combatants.js?v=dfbe3c8072";
import { KF_LOCATIONS } from "../../../data/krosmoz-fighting/locations.js?v=6fe37d0314";
import { KF_ARTIFACTS } from "../../../data/krosmoz-fighting/artifacts.js?v=15bbcf518d";
import { createRng, pickOne, shuffle, weightedPick } from "./random.js?v=bf489d0644";
import { calculateMatchup, calculateTeamProfile } from "./scoring.js?v=075a7065ed";
import { ELITE_SLOT_PROBABILITY, isTopTier } from "./tiers.js?v=b8aeea8dcb";

export const STAGE_CONFIG = {
  qualification: {
    label: "Qualification",
    scoreOffset: -14,
    floor: 80,
    counterWeight: 0,
    candidateCount: 350
  },
  quarterfinal: {
    label: "Quart de finale",
    scoreOffset: -9,
    floor: 86,
    counterWeight: 0.1,
    candidateCount: 450
  },
  semifinal: {
    label: "Demi-finale",
    scoreOffset: -4,
    floor: 92,
    counterWeight: 0.25,
    candidateCount: 550
  },
  final: {
    label: "Finale",
    scoreOffset: 0,
    floor: 99,
    counterWeight: 0.4,
    candidateCount: 650
  }
};

// Poids du slot élite adverse par manche : les équipes ennemies montent en
// gamme au fil du tournoi (SSS de plus en plus présent dans les dernières manches).
const ELITE_STAGE_WEIGHTS = [
  { SSS: 0.6, SS: 1.2, S: 1.8 },
  { SSS: 0.9, SS: 1.4, S: 1.6 },
  { SSS: 1.2, SS: 1.5, S: 1.3 },
  { SSS: 1.6, SS: 1.5, S: 1.0 }
];

export const STAGE_ORDER = ["qualification", "quarterfinal", "semifinal", "final"];

function enabled(items, requireImage = false) {
  return items.filter((item) => {
    if (item.enabled === false) return false;
    if (!requireImage) return true;
    return typeof item.image === "string"
      && item.image.trim() !== ""
      && !/(?:^|[\\/])notfound(?:\.[a-z0-9]+)?(?:[?#]|$)/i.test(item.image);
  });
}

function scoreDistance(score, targetMin, targetMax) {
  if (score >= targetMin && score <= targetMax) return 0;
  return score < targetMin ? targetMin - score : score - targetMax;
}

function coherence(profile) {
  return profile.roleBonus + profile.tagSynergyBonus + profile.relationshipBonus + profile.locationBonus + profile.artifactBonus;
}

function pickSupport(rng, pool, stageIndex, count) {
  // Les non-élites s'appuient progressivement sur les meilleurs combattants.
  const preferStrong = stageIndex >= 1;
  const sortNoise = 40 - stageIndex * 8;
  return shuffle(pool, rng)
    .sort((a, b) => {
      if (!preferStrong) return 0;
      return b.rating - a.rating + (rng() - 0.5) * sortNoise;
    })
    .slice(0, count);
}

function buildCandidate(rng, pools, usedGlobal, stageIndex) {
  // Apparition probabiliste du slot élite : au plus un SSS/SS/S par équipe,
  // jamais garanti. Sans élite, on remplit avec trois non-élites.
  const hasElite = rng() < ELITE_SLOT_PROBABILITY;
  const elitePool = pools.combatants.filter(isTopTier);
  const nonElitePool = pools.combatants.filter((item) => !isTopTier(item));
  const weights = ELITE_STAGE_WEIGHTS[stageIndex] || ELITE_STAGE_WEIGHTS[0];

  let combatants;
  if (hasElite && elitePool.length) {
    const elite = weightedPick(elitePool, rng, (item) => weights[item.tier] || 1);
    const support = pickSupport(rng, nonElitePool, stageIndex, 2);
    combatants = shuffle([elite, ...support], rng);
  } else {
    const support = pickSupport(rng, nonElitePool, stageIndex, 3);
    combatants = support.length >= 3 ? support : shuffle(pools.combatants, rng).slice(0, 3);
  }

  return {
    combatants,
    location: pickOne(pools.locations, rng),
    artifact: pickOne(pools.artifacts, rng),
    usedGlobal
  };
}

function filterUnused(items, excludedIds, usedIds, minRemaining) {
  const strict = items.filter((item) => !excludedIds.has(item.id) && !usedIds.has(item.id));
  if (strict.length >= minRemaining) return strict;
  return items.filter((item) => !excludedIds.has(item.id));
}

export function generateEnemyTeams(playerTeam, seed, options = {}) {
  const allCombatants = enabled(options.combatants || KF_COMBATANTS);
  const allLocations = enabled(options.locations || KF_LOCATIONS);
  const allArtifacts = enabled(options.artifacts || KF_ARTIFACTS, true);
  const playerProfile = calculateTeamProfile(playerTeam);
  const excludedCombatants = new Set((playerTeam.combatants || []).map((item) => item.id));
  const excludedLocations = new Set([playerTeam.location?.id].filter(Boolean));
  const excludedArtifacts = new Set([playerTeam.artifact?.id].filter(Boolean));
  const usedCombatants = new Set();
  const usedLocations = new Set();
  const usedArtifacts = new Set();
  const enemies = [];

  STAGE_ORDER.forEach((stageKey, stageIndex) => {
    const config = STAGE_CONFIG[stageKey];
    // La difficulté est relative au score du joueur, avec un plancher par manche
    // pour que les compositions faibles restent mises au défi.
    const target = Math.max(playerProfile.intrinsicScore + config.scoreOffset, config.floor);
    const targetMin = target - 1;
    const targetMax = target + 1;
    const rng = createRng(`${seed}:enemy:${stageKey}`);
    const pools = {
      combatants: filterUnused(allCombatants, excludedCombatants, usedCombatants, 3),
      locations: filterUnused(allLocations, excludedLocations, usedLocations, 1),
      artifacts: filterUnused(allArtifacts, excludedArtifacts, usedArtifacts, 1)
    };
    const candidates = [];

    for (let index = 0; index < config.candidateCount; index += 1) {
      const candidate = buildCandidate(rng, pools, { usedCombatants, usedLocations, usedArtifacts }, stageIndex);
      if (new Set(candidate.combatants.map((item) => item.id)).size !== 3) continue;
      const profile = calculateTeamProfile(candidate);
      const matchup = calculateMatchup(profile, playerProfile);
      const distance = scoreDistance(profile.intrinsicScore, targetMin, targetMax);
      const stageCoherence = coherence(profile);
      const counterScore = matchup.playerBonus - matchup.enemyBonus;
      const rank = distance * 4 - stageCoherence * 0.02 + counterScore * config.counterWeight + rng() * 0.25;
      candidates.push({ candidate, profile, rank, distance });
    }

    candidates.sort((a, b) => a.rank - b.rank);
    const selected = candidates[0]?.candidate || buildCandidate(rng, {
      combatants: allCombatants.filter((item) => !excludedCombatants.has(item.id)),
      locations: allLocations.filter((item) => !excludedLocations.has(item.id)),
      artifacts: allArtifacts.filter((item) => !excludedArtifacts.has(item.id))
    }, {}, stageIndex);

    selected.combatants.forEach((item) => usedCombatants.add(item.id));
    usedLocations.add(selected.location.id);
    usedArtifacts.add(selected.artifact.id);
    enemies.push({
      stageKey,
      label: config.label,
      team: {
        combatants: selected.combatants,
        location: selected.location,
        artifact: selected.artifact
      },
      profile: calculateTeamProfile(selected)
    });
  });

  return enemies;
}
