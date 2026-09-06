import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import vm from "node:vm";

const safeSource = await readFile(new URL("../scripts/safe-storage.js", import.meta.url), "utf8");
const engineSource = await readFile(new URL("../scripts/dle-engine.js", import.meta.url), "utf8");
const fightingSource = (await readFile(new URL("../scripts/krosmoz-fighting/engine/storage.js", import.meta.url), "utf8"))
  .replace(/^import .*;\r?\n/gm, "").replaceAll("export ", "");
const uiSource = await readFile(new URL("../scripts/krosmoz-fighting/krosmoz-fighting.js", import.meta.url), "utf8");
const persistence = uiSource.slice(uiSource.indexOf("function queueServerProgressSave()"), uiSource.indexOf("function escapeHtml("));

for (const mode of ["quota", "blocked", "healthy"]) {
  const disk = new Map();
  const notices = [];
  const requests = [];
  let timer;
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
      querySelector: () => ({ prepend: (node) => notices.push(node) }),
      createElement: () => ({ setAttribute() {} })
    },
    window: { KROSMOZ: { helpers: { dayKey: () => "2026-09-05" } },
      clearTimeout() {}, setTimeout(fn) { timer = fn; return 1; } },
    fetch: async (url, options) => { requests.push({ url, options }); return { ok: true, json: async () => ({ ok: true }) }; }
  };
  Object.defineProperty(context, "localStorage", { get() {
    if (mode === "blocked") throw new Error("SecurityError");
    return storage;
  } });
  vm.createContext(context);
  vm.runInContext(safeSource, context);
  vm.runInContext(fightingSource, context);
  const safe = context.KROSMOZ.safeStorage;
  disk.set("stale", "old");
  safe.setItem("stale", "new");
  assert.equal(safe.getItem("stale"), "new", "Une ancienne valeur ne remplace pas l’écriture en mémoire");
  safe.removeItem("stale");
  assert.equal(safe.getItem("stale"), null, "Une suppression refusée ne ressuscite pas l’ancienne valeur");
  const player = context.getPlayerId();
  assert.ok(player);
  assert.equal(context.getPlayerId(), player);
  vm.runInContext('var game = { version: 1, round: 3 }; var champions = ["yugo"]; var serverSaveTimer = 0;', context);
  vm.runInContext(persistence, context);
  context.persistProgress();
  assert.equal(context.loadGame().round, 3);
  assert.equal(typeof timer, "function", "La sauvegarde serveur doit être programmée");
  timer();
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(JSON.parse(requests.at(-1).options.body).playerId, player);
  assert.equal(JSON.parse(requests.at(-1).options.body).game.round, 3);
  context.persistChampions();
  assert.equal(context.loadChampions()[0], "yugo");
  timer();
  await new Promise((resolve) => setImmediate(resolve));
  assert.deepEqual(JSON.parse(requests.at(-1).options.body).champions, ["yugo"]);
  context.clearGame();
  assert.equal(context.loadGame(), null);
  vm.runInContext(engineSource, context);
  const stats = context.window.KROSMOZ.dleEngine.createStats({ prefix: "test", statsVersion: "v1", getTargetSlug: () => "yugo" });
  stats.recordPlayed();
  stats.recordWin(2);
  assert.equal(stats.loadStats().days["2026-09-05"].attempts, 2);
  const classic = await readFile(new URL("../scripts/krosmoz-dle.js", import.meta.url), "utf8");
  const savedTargetCode = classic.slice(classic.indexOf("function getSavedTarget("), classic.indexOf("async function resolveDailyTarget("));
  vm.runInContext('var characters = [{ slug: "yugo" }]; var targetStorageKey = () => "target"; var storageKey = () => "game"; var stats = { loadStats: () => ({}) }; var dayKey = () => "2026-09-05";', context);
  vm.runInContext(savedTargetCode, context);
  safe.setItem("target", "yugo");
  assert.equal(context.getSavedTarget().slug, "yugo");
  assert.equal(notices.length, mode === "healthy" ? 0 : 1, "Un seul avertissement en cas de panne");
}
console.log("Stockage vérifié : quota, accès bloqué, mémoire, suppression, identifiant stable, statistiques DLE et sauvegarde Fighting envoyée au serveur.");
