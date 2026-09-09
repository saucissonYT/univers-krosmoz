import { KF_RELATIONSHIPS } from "../../../data/krosmoz-fighting/relationships.js?v=910548dc56";
import { clamp, countOccurrences, describeToken, getActiveRelationships, getCombatantTokens, getRoleContributions, unique } from "./synergies.js?v=277dff75c2";

const ROLE_CORE = ["degats", "resistance", "entrave", "aide", "tempo"];

function activeCombatants(team) {
  return (team?.combatants || []).filter(Boolean);
}

function getRoleBonus(combatants) {
  const roles = combatants.flatMap((combatant) => getRoleContributions(combatant, ROLE_CORE));
  const roleCounts = countOccurrences(roles);
  let bonus = 0;
  const uniqueCount = roleCounts.size;

  if (uniqueCount >= 5) bonus += 6;
  else if (uniqueCount === 4) bonus += 4;
  else if (uniqueCount === 3) bonus += 2;
  else if (uniqueCount === 2) bonus += 0;
  else bonus -= 3;

  if (roleCounts.has("degats") && roleCounts.has("resistance") && (roleCounts.has("aide") || roleCounts.has("entrave"))) {
    bonus += 3;
  }

  for (const [role, count] of roleCounts) {
    if (count >= 5 && role !== "tempo") bonus -= 4;
    if (count >= 4 && role === "degats") bonus -= 2;
  }

  return clamp(bonus, -6, 8);
}

function getTagSynergyBonus(combatants) {
  const tags = combatants.flatMap((combatant) => combatant.tags || []);
  const counts = countOccurrences(tags);
  let bonus = 0;
  const details = [];

  for (const [tag, count] of counts) {
    if (count >= 3) {
      bonus += 6;
      details.push({ tag, value: 6 });
    } else if (count === 2) {
      bonus += 3;
      details.push({ tag, value: 3 });
    }
  }

  return {
    value: clamp(bonus, 0, 12),
    details: details.slice(0, 3)
  };
}

function getRelationshipBonus(combatants, relationships = KF_RELATIONSHIPS) {
  const active = getActiveRelationships(combatants.map((combatant) => combatant.id), relationships);
  const raw = active.reduce((sum, relationship) => sum + relationship.bonus, 0);
  return {
    value: clamp(raw, -8, 12),
    active
  };
}

function getAffinityBonus(combatants, source, cap) {
  if (!source) return { value: 0, details: [] };
  const affinities = source.affinities || {};
  let raw = Number(source.rating || 0) * 1.6;
  const details = [];

  for (const combatant of combatants) {
    const tokens = getCombatantTokens(combatant);
    for (const token of tokens) {
      if (affinities[token]) {
        raw += affinities[token];
        details.push({ combatantId: combatant.id, combatantName: combatant.name, token, value: affinities[token] });
      }
    }

    const special = source.specialAffinities?.[combatant.id];
    if (special) {
      raw += special * 1.2;
      details.push({ combatantId: combatant.id, combatantName: combatant.name, token: "lien direct", value: special });
    }
  }

  return {
    value: clamp(raw, 0, cap),
    details: details.sort((a, b) => b.value - a.value).slice(0, 3)
  };
}

function getDominant(values, limit = 4) {
  const counts = countOccurrences(values);
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "fr"))
    .slice(0, limit)
    .map(([value]) => value);
}

export function calculateTeamProfile(team, options = {}) {
  const combatants = activeCombatants(team);
  const baseRating = combatants.length
    ? combatants.reduce((sum, combatant) => sum + Number(combatant.rating || 0), 0) / combatants.length
    : 0;
  const roleBonus = getRoleBonus(combatants);
  const tagSynergy = getTagSynergyBonus(combatants);
  const relationship = getRelationshipBonus(combatants, options.relationships || KF_RELATIONSHIPS);
  const location = getAffinityBonus(combatants, team?.location, 14);
  const artifact = getAffinityBonus(combatants, team?.artifact, 14);
  const strengths = getDominant(combatants.flatMap((combatant) => [...(combatant.strengths || []), ...(combatant.roles || [])]), 5);
  const weaknesses = getDominant(combatants.flatMap((combatant) => combatant.weaknesses || []), 4);
  const intrinsicScore = baseRating + roleBonus + tagSynergy.value + relationship.value + location.value + artifact.value;

  return {
    baseRating: Number(baseRating.toFixed(1)),
    roleBonus,
    tagSynergyBonus: Number(tagSynergy.value.toFixed(1)),
    tagSynergies: tagSynergy.details,
    relationshipBonus: Number(relationship.value.toFixed(1)),
    relationships: relationship.active,
    locationBonus: Number(location.value.toFixed(1)),
    locationDetails: location.details,
    artifactBonus: Number(artifact.value.toFixed(1)),
    artifactDetails: artifact.details,
    intrinsicScore: Number(intrinsicScore.toFixed(1)),
    strengths,
    weaknesses,
    roles: unique(combatants.flatMap((combatant) => combatant.roles || []).filter((role) => ROLE_CORE.includes(role)))
  };
}

export function calculateMatchup(playerProfile, enemyProfile) {
  const playerStrengths = new Set(playerProfile?.strengths || []);
  const enemyStrengths = new Set(enemyProfile?.strengths || []);
  const playerWeaknesses = new Set(playerProfile?.weaknesses || []);
  const enemyWeaknesses = new Set(enemyProfile?.weaknesses || []);
  let playerBonus = 0;
  let enemyBonus = 0;
  const notes = [];

  for (const strength of playerStrengths) {
    if (enemyWeaknesses.has(strength)) {
      playerBonus += 2;
      notes.push({ side: "player", token: strength, label: `Votre ${describeToken(strength)} exploite une faille adverse.` });
    }
  }

  for (const strength of enemyStrengths) {
    if (playerWeaknesses.has(strength)) {
      enemyBonus += 2;
      notes.push({ side: "enemy", token: strength, label: `L'adversaire appuie sur votre faiblesse en ${describeToken(strength)}.` });
    }
  }

  return {
    playerBonus: clamp(playerBonus, 0, 6),
    enemyBonus: clamp(enemyBonus, 0, 6),
    notes: notes.slice(0, 4)
  };
}
