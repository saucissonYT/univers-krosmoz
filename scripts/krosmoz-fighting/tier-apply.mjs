/*
 * Helper Node partagé par les générateurs : charge les rangs du CSV et les
 * applique aux combattants (rang + puissance recalculée sur le rang).
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { TIER_ORDER, tierRating } from "./engine/tiers.js?v=b8aeea8dcb";

// Anciens ids renommés côté pages : l'id du CSV pointe vers le combattant réel.
const ID_ALIASES = {
  "deesse-pandawa": "deesse-panda"
};

export function loadTierMap(root = process.cwd()) {
  const csv = readFileSync(join(root, "data", "krosmoz-fighting", "krosmoz-fighter-tiers.csv"), "utf8");
  const rows = csv
    .trim()
    .split(/\r?\n/)
    .slice(1)
    .map((line) => line.split(","));
  const tierById = new Map();
  for (const row of rows) {
    const id = ID_ALIASES[row[0]] || row[0];
    if (TIER_ORDER.includes(row[2])) tierById.set(id, row[2]);
  }
  return tierById;
}

export function applyTiers(combatants, tierById) {
  return combatants.map((item) => {
    const tier = tierById.get(item.id) || "E";
    return {
      ...item,
      tier,
      rating: tierRating(tier, item.id)
    };
  });
}
