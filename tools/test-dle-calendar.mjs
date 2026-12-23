import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import vm from "node:vm";
import "../scripts/replique-rules.js";
import { calculateDailyTarget, getDailyCharacters } from "../lib/server/dle-target.mjs";
import { selectDailySplash } from "../lib/server/splash.mjs";
const source = await readFile(new URL("../scripts/dle-engine.js", import.meta.url), "utf8");
const fresh = () => {
  const context = { window: { KROSMOZ: { helpers: {} } } };
  vm.runInNewContext(source, context);
  return context.window.KROSMOZ.dleEngine.selectDailyItem;
};
const select = fresh();
const keyAt = (offset) => new Date(Date.UTC(2025, 0, 1 + offset)).toISOString().slice(0, 10);
const options = { namespace: "classique", minGapDays: 50, getId: (item) => item.slug };
const characters = getDailyCharacters();
const lastSeen = new Map();
const expected = [];
for (let day = 0; day < 1096; day++) {
  const key = keyAt(day);
  const target = select(characters, key, options).slug;
  assert.ok(!lastSeen.has(target) || day - lastSeen.get(target) > 50, target + " revient trop tôt le " + key);
  lastSeen.set(target, day);
  expected.push(target);
  assert.equal(calculateDailyTarget(key), target, "Parité Classique " + key);
}
assert.notEqual(select(characters, "2026-05-05", options).slug, select(characters, "2026-05-08", options).slug, "Régression Miranda : 5 et 8 mai 2026");
const restarted = fresh();
for (let day = 1095; day >= 0; day -= 13) {
  assert.equal(restarted([...characters].reverse(), keyAt(day), options).slug, expected[day], "Ordre des requêtes et du catalogue indépendant");
}
const splashes = characters.slice(0, 80).map((item) => ({ id: item.slug, characterSlug: item.slug }));
for (let day = 0; day < 366; day++) {
  assert.equal(selectDailySplash(splashes, keyAt(day)).id, select(splashes, keyAt(day), { namespace: "splash" }).id, "Parité Splash");
}
// Plusieurs répliques d'un même personnage partagent le même délai.
const quotes = characters.slice(0, 80).flatMap(({ slug }) =>
  [1, 2].map(n => ({ slug, id: slug + "-" + n, availableFrom: keyAt(0) })));
const speakers = new Map();
for (let day = 0; day < 365; day++) {
  const { slug } = globalThis.KROSMOZ.repliqueRules.selectDailyQuote(quotes, keyAt(day), select);
  assert.ok(!speakers.has(slug) || day - speakers.get(slug) > 50, "Personnage de citation trop récent");
  speakers.set(slug, day);
}
const scheduled = Array.from({ length: 55 }, (_, index) => ({ id: "q" + index, availableFrom: index < 51 ? "2025-01-01" : "2025-02-01" }));
const questionHistory = new Map();
for (let day = 0; day < 100; day++) {
  const key = keyAt(day);
  const item = select(scheduled, key, { namespace: "citation" });
  assert.ok(item.availableFrom <= key, "Ne pas choisir une citation avant sa disponibilité");
  assert.ok(!questionHistory.has(item.id) || day - questionHistory.get(item.id) > 50, "Espacement malgré une nouvelle citation");
  questionHistory.set(item.id, day);
}
assert.equal(select(scheduled, "2024-12-31"), null);
assert.equal(select([], "2026-01-01"), null);
assert.throws(() => select(splashes, "2026-02-30"), /invalid_daily_date/);
for (const size of [1, 3, 50, 51]) {
  const pool = Array.from({ length: size }, (_, index) => ({ id: "id" + index }));
  const history = new Map();
  for (let day = 0; day < 110; day++) {
    const id = select([...pool, pool[0]], keyAt(day), { namespace: "small" }).id;
    assert.ok(!history.has(id) || day - history.get(id) >= Math.min(size, 51), "Petit catalogue : espacement maximal et doublons ignorés");
    history.set(id, day);
  }
}
// Les copies navigateur/serveurs doivent rester identiques.
const core = (text) => text
  .slice(text.indexOf("  // Un calendrier continu"), text.indexOf("\n  };", text.indexOf("const selectDailyItem =")) + 5)
  .replaceAll("\r\n", "\n")
  .replace("  export const selectDailyItem =", "  const selectDailyItem =");
for (const file of ["dle-target.mjs", "splash.mjs"]) {
  assert.equal(core(await readFile(new URL("../lib/server/" + file, import.meta.url), "utf8")), core(source));
}
console.log("Calendrier DLE : 1 096 jours sans répétition à moins de 51 jours, régression Miranda, parité, redémarrage, disponibilités et petits catalogues vérifiés.");
