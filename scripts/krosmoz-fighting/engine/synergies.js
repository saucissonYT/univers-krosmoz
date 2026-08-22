export const ROLE_LABELS = {
  degats: "Dégâts",
  resistance: "Résistance",
  entrave: "Entrave",
  aide: "Aide",
  tempo: "Tempo"
};

export const TOKEN_DESCRIPTIONS = {
  degats: "Inflige et termine les combats.",
  resistance: "Encaisse et stabilise l'équipe.",
  entrave: "Ralentit ou gêne l'adversaire.",
  aide: "Soigne, renforce ou couvre les alliés.",
  tempo: "Gère le rythme et les placements.",
  attaque: "Dégâts rapides.",
  defense: "Encaisse les coups.",
  soutien: "Aide les alliés.",
  controle: "Gêne l'adversaire.",
  distance: "Agit de loin.",
  "corps-a-corps": "Fort au contact.",
  invocation: "Ajoute des renforts.",
  mobilite: "Bouge et esquive mieux.",
  polyvalent: "S'adapte à plusieurs situations.",
  strategie: "Améliore la cohérence.",
  xelor: "Temps et ralentissement.",
  sadida: "Nature et poupées.",
  shushu: "Puissance démoniaque.",
  bonta: "Défense et lumière.",
  brakmar: "Pression et agressivité.",
  lumiere: "Protège et purifie.",
  ombre: "Attaque sournoise.",
  wakfu: "Énergie magique.",
  dofus: "Pouvoir des Dofus.",
  dragon: "Force et résistance.",
  monstre: "Force sauvage.",
  nature: "Soin et endurance.",
  brutalite: "Force frontale.",
  precision: "Frappe juste.",
  glace: "Ralentit et protège.",
  technologie: "Machines et tactiques.",
  richesse: "Bonus patient et stable.",
  chance: "Petit coup de pouce.",
  eau: "Souple et défensif.",
  feu: "Dégâts explosifs.",
  pression: "Force l'adversaire à réagir.",
  "ile-moon": "Style sauvage et mobile.",
  enutrosor: "Défense et richesse.",
  ogrest: "Puissance du Zinit.",
  science: "Analyse et préparation."
};

export function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

export function unique(values) {
  return [...new Set(values.filter(Boolean))];
}

export function getCombatantTokens(combatant) {
  return unique([
    combatant.id,
    combatant.type,
    ...(combatant.roles || []),
    ...(combatant.tags || []),
    ...(combatant.strengths || [])
  ]);
}

export function countOccurrences(items) {
  return items.reduce((counts, item) => {
    counts.set(item, (counts.get(item) || 0) + 1);
    return counts;
  }, new Map());
}

export function getRoleContributions(item, allowedRoles = null) {
  const allowed = allowedRoles ? new Set(allowedRoles) : null;
  const roles = new Set((item?.roles || []).filter((role) => !allowed || allowed.has(role)));
  const affinities = Object.entries(item?.affinities || {}).filter(([role]) => !allowed || allowed.has(role));
  const weights = item?.synergyWeights || {};
  const contributions = [];

  for (const role of roles) {
    const weight = Math.max(1, Math.min(5, Number(weights[role] || 1)));
    for (let index = 0; index < weight; index += 1) {
      contributions.push(role);
    }
  }

  for (const [role, value] of affinities) {
    if (!roles.has(role)) {
      const weight = Math.max(1, Math.min(5, Number(value || 1)));
      for (let index = 0; index < weight; index += 1) {
        contributions.push(role);
      }
    }
  }

  return contributions;
}

export function getActiveRelationships(combatantIds, relationships) {
  const ids = new Set(combatantIds);
  return relationships.filter((relationship) => {
    const members = relationship.members || [];
    return members.length >= 2 && members.every((member) => ids.has(member));
  });
}

export function describeToken(token) {
  return ROLE_LABELS[token] || token.replace(/-/g, " ");
}

export function describeTokenBrief(token) {
  return TOKEN_DESCRIPTIONS[token] || "Affinité de synergie.";
}
