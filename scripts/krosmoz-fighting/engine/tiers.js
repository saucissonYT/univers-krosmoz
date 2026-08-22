// Rangs de puissance des combattants de Krosmoz Fighting.
// L'ordre va du plus fort au plus faible : SSS > SS > S > A > B > C > D > E.
// Un personnage "élite" (SSS, SS ou S) est limité à un seul par équipe.

export const TIER_ORDER = ["SSS", "SS", "S", "A", "B", "C", "D", "E"];

// Rangs réservés au slot élite : au plus un (et au moins un) par équipe.
export const TOP_TIERS = new Set(["SSS", "SS", "S"]);

// Puissance de base par rang (le rang détermine la force, pas l'ordre interne).
export const TIER_RATING_BASE = {
  SSS: 98,
  SS: 94,
  S: 90,
  A: 86,
  B: 82,
  C: 78,
  D: 74,
  E: 70
};

// Poids d'apparition du slot élite, par rang.
// SSS reste rare, SS intermédiaire, S le plus courant.
export const TOP_TIER_WEIGHTS = {
  SSS: 1,
  SS: 1.4,
  S: 1.8
};

// Probabilité qu'une équipe dispose d'un slot élite (SSS/SS/S).
// L'apparition est probabiliste : une équipe a 0 ou 1 élite, jamais plus,
// mais elle n'est plus garantie à chaque partie.
export const ELITE_SLOT_PROBABILITY = 0.8;

export function isTopTier(item) {
  return TOP_TIERS.has(item?.tier);
}

export function tierOf(item) {
  return item?.tier && TIER_ORDER.includes(item.tier) ? item.tier : "E";
}

export function tierRank(tier) {
  const index = TIER_ORDER.indexOf(tier);
  return index === -1 ? TIER_ORDER.length - 1 : index;
}

// Puissance déterministe d'un rang : base du rang + petite variance stable
// (indépendante de l'ordre interne du CSV) pour garder un peu de personnalité.
export function tierRating(tier, seedValue) {
  const base = TIER_RATING_BASE[tierOf({ tier })] ?? 70;
  let hash = 2166136261;
  const text = String(seedValue ?? "krosmoz");
  for (let index = 0; index < text.length; index += 1) {
    hash ^= text.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  const variance = (hash >>> 0) % 5 - 2; // -2 .. +2
  return base + variance;
}
