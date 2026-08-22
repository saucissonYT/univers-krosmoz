/*
 * Applique les rangs (CSV) aux combattants de Krosmoz Fighting.
 *
 * Source : data/krosmoz-fighting/krosmoz-fighter-tiers.csv
 * (colonnes : id, nom, tier, ordre_tier — seul le rang compte, pas l'ordre)
 *
 * - Attribue un rang à chaque combattant (alias gérés pour les ids renommés).
 * - Recalcule la puissance (rating) à partir du rang uniquement, pour que les
 *   personnages d'un même rang soient du même niveau.
 * - Préserve toutes les autres données (rôles, tags, affinités, images...).
 */
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { applyTiers, loadTierMap } from "../scripts/krosmoz-fighting/tier-apply.mjs";

const root = process.cwd();
const dataDir = join(root, "data", "krosmoz-fighting");

function quote(value) {
  return JSON.stringify(value);
}

function serializeArray(items) {
  return items.map((item) => quote(item)).join(", ");
}

function serializeCombatant(item, indent) {
  const lines = [];
  lines.push(`${indent}{`);
  lines.push(`${indent}  id: ${quote(item.id)},`);
  lines.push(`${indent}  name: ${quote(item.name)},`);
  lines.push(`${indent}  image: ${quote(item.image)},`);
  lines.push(`${indent}  type: ${quote(item.type)},`);
  lines.push(`${indent}  tier: ${quote(item.tier)},`);
  lines.push(`${indent}  rating: ${item.rating},`);
  lines.push(`${indent}  roles: [${serializeArray(item.roles)}],`);
  if (item.synergyWeights) {
    const entries = Object.entries(item.synergyWeights).map(([key, value]) => `${key}: ${value}`);
    lines.push(`${indent}  synergyWeights: { ${entries.join(", ")} },`);
  }
  lines.push(`${indent}  tags: [${serializeArray(item.tags)}],`);
  lines.push(`${indent}  strengths: [${serializeArray(item.strengths)}],`);
  lines.push(`${indent}  weaknesses: [${serializeArray(item.weaknesses)}],`);
  lines.push(`${indent}  enabled: ${item.enabled}`);
  lines.push(`${indent}}`);
  return lines.join("\n");
}

const tierById = loadTierMap(root);
const { KF_COMBATANTS } = await import(`../data/krosmoz-fighting/combatants.js?t=${Date.now()}`);
const updated = applyTiers(KF_COMBATANTS, tierById);

const body = updated.map((item) => serializeCombatant(item, "  ")).join(",\n");
const content = `export const KF_COMBATANTS = [\n${body}\n];\n`;
writeFileSync(join(dataDir, "combatants.js"), content);

const byTier = {};
for (const item of updated) byTier[item.tier] = (byTier[item.tier] || 0) + 1;
console.log(`Combattants mis à jour : ${updated.length}`);
console.log(`Répartition par rang : ${Object.entries(byTier).map(([t, n]) => `${t}:${n}`).join(" ")}`);
