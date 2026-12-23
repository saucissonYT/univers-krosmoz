import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import vm from "node:vm";

const safeSource = await readFile(new URL("../scripts/safe-storage.js", import.meta.url), "utf8");
const engineSource = await readFile(new URL("../scripts/dle-engine.js", import.meta.url), "utf8");
const classicSource = await readFile(new URL("../scripts/krosmoz-dle.js", import.meta.url), "utf8");
// Conserver les fonctions de sauvegarde et leurs dépendances, sans lancer les requêtes du jeu.
const classic = classicSource.replace(/^init\(\);\s*$/m, "");
assert.notEqual(classic, classicSource, "Le démarrage du Classique DLE doit être isolé");

for (const mode of ["quota", "blocked", "healthy"]) {
  const disk = new Map();
  const notices = [];
  const fail = () => { throw new Error("QuotaExceededError"); };
  const storage = {
    getItem: (key) => disk.get(key) ?? null,
    setItem: (key, value) => mode === "quota" ? fail() : disk.set(key, value),
    removeItem: (key) => mode === "quota" ? fail() : disk.delete(key)
  };
  const context = {
    structuredClone, URLSearchParams,
    document: {
      getElementById: () => notices[0],
      querySelector: selector => selector === "main" ? { prepend: (node) => notices.push(node) } : null,
      querySelectorAll: () => [],
      addEventListener() {},
      createElement: () => ({ setAttribute() {} })
    },
    window: { KROSMOZ: { helpers: { dayKey: () => "2026-09-05" } } }
  };
  Object.defineProperty(context, "localStorage", { get() {
    if (mode === "blocked") throw new Error("SecurityError");
    return storage;
  } });
  vm.createContext(context);
  vm.runInContext(safeSource, context);
  const safe = context.KROSMOZ.safeStorage;
  disk.set("stale", "old");
  safe.setItem("stale", "new");
  assert.equal(safe.getItem("stale"), "new", "Une ancienne valeur ne remplace pas l’écriture en mémoire");
  safe.removeItem("stale");
  assert.equal(safe.getItem("stale"), null, "Une suppression refusée ne ressuscite pas l’ancienne valeur");
  vm.runInContext(engineSource, context);
  const stats = context.window.KROSMOZ.dleEngine.createStats({ prefix: "test", statsVersion: "v1", getTargetSlug: () => "yugo" });
  stats.recordPlayed();
  stats.recordWin(2);
  assert.equal(stats.loadStats().days["2026-09-05"].attempts, 2);
  vm.runInContext(classic, context, { filename: "scripts/krosmoz-dle.js" });
  const [gameKey, targetKey] = vm.runInContext('characters.push({ slug: "yugo" }); [storageKey(), targetStorageKey()]', context);
  safe.setItem(targetKey, "yugo");
  assert.equal(context.getSavedTarget().slug, "yugo");
  vm.runInContext('target = { slug: "amalia", nom: "Amalia" }; saveState();', context);
  safe.removeItem(targetKey);
  assert.equal(context.getSavedTarget().slug, "amalia", "La sauvegarde restaure une cible absente du catalogue");
  safe.setItem(gameKey, "{");
  assert.throws(() => context.getSavedTarget(), /illisible/);
  assert.equal(safe.getItem(gameKey), "{", "Une sauvegarde illisible est conservée");
  assert.equal(notices.length, mode === "healthy" ? 0 : 1, "Un seul avertissement en cas de panne");
}
console.log("Stockage vérifié : quota, accès bloqué, mémoire, suppression, statistiques et cible DLE.");
