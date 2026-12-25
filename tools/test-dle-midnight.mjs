import { expectedWinTarget } from "../lib/server/dle-win-validation.mjs";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import vm from "node:vm";
import { getParisDayKey } from "../lib/server/http.mjs";
import { recordDleWin, getDleWinCount } from "../lib/server/storage.mjs";
let Database;
try { ({ default: Database } = await import("better-sqlite3")); }
catch { ({ DatabaseSync: Database } = await import("node:sqlite")); }
const db = new Database(":memory:");
db.exec("CREATE TABLE dle_wins (game TEXT, day TEXT, voter_hash TEXT, target TEXT, attempts INTEGER, PRIMARY KEY(game,day,voter_hash))");
db.exec("CREATE TABLE dle_targets (game TEXT, day TEXT, target TEXT, PRIMARY KEY(game,day))");
let now;
const routes = await readFile(new URL("../lib/server/routes.mjs", import.meta.url), "utf8");
const handlerSource = routes.slice(routes.indexOf("export function resolveDleWinDay"), routes.indexOf("export async function handleDleTarget")).replaceAll("export ", "");
const server = { getDatabase: async () => db, getParisDayKey: () => getParisDayKey(new Date(now)),
  cleanDleGameKey: (v) => ["classique", "citation", "splash", "quiz-dle"].includes(v) ? v : "",
  cleanVoterId: (v) => v, cleanDleTarget: (v) => v, readBody: async (req) => req.body,
  getDleVoterHash: (game, day, voter) => game + day + voter, getIp: () => "127.0.0.1",
  isDleWinRateLimited: () => false, getDleWinCount, recordDleWin,
  sendJson: (res, status, payload) => Object.assign(res, { status, payload }) };
vm.runInNewContext(handlerSource, server);
const request = async (url, options = {}) => {
  const res = {};
  await server.handleDleWins({ method: options.method || "GET", body: options.body }, res, new URL(url, "https://univers-krosmoz.fr"));
  return { ok: res.status === 200, status: res.status, json: async () => res.payload };
};
const engineSource = await readFile(new URL("../scripts/dle-engine.js", import.meta.url), "utf8");
const previousDayKey = (day) => new Date(Date.parse(day + "T00:00:00Z") - 86400000).toISOString().slice(0, 10);
try {
  for (const midnight of ["2026-09-05T22:00:00Z", "2026-03-29T22:00:00Z", "2026-10-25T23:00:00Z", "2026-12-31T23:00:00Z"]) {
    now = Date.parse(midnight) - 1000;
    const before = getParisDayKey(new Date(now));
    const storage = new Map();
    class Clock extends Date { constructor(...args) { super(...(args.length ? args : [now])); } static now() { return now; } }
    const browser = { Date: Clock, window: { KROSMOZ: { helpers: { dayKey: (date) => getParisDayKey(date || new Date(now)), previousDayKey } }, location: { href: "https://univers-krosmoz.fr/pages/jeux/classique-dle" } },
      localStorage: { getItem: (key) => storage.get(key) || null, setItem: (key, value) => storage.set(key, value), removeItem: (key) => storage.delete(key) },
      fetch: request, URLSearchParams, document: { createElement: () => ({}) } };
    vm.runInNewContext(await readFile(new URL("../scripts/safe-storage.js", import.meta.url), "utf8"), browser);
    vm.runInNewContext(engineSource, browser);
    const engine = browser.window.KROSMOZ.dleEngine;
    const games = await Promise.all(["classique", "citation", "splash"].map(async (gameKey) => {
      const target = await expectedWinTarget(db, gameKey, before);
      const stats = engine.createStats({ prefix: gameKey, statsVersion: "v1", getTargetSlug: () => target });
      stats.recordPlayed();
      const found = {};
      const voterKey = gameKey + ":voter";
      storage.set(voterKey, "test-voter");
      const wins = engine.createWins({ gameKey, voterKey, foundCountEl: found });
      return { gameKey, stats, wins, found, target };
    }));
    now += 2000;
    const after = getParisDayKey(new Date(now));
    assert.notEqual(before, after);
    for (const { gameKey, stats, wins, found, target } of games) {
      assert.equal(stats.storageKey(), gameKey + ":" + before);
      const result = stats.recordWin(3);
      assert.equal(result.days[before].target, target);
      assert.equal(result.days[before].won, true);
      assert.equal(result.days[after], undefined);
      assert.equal(stats.computedStats().streak, 1);
      await wins.sendWin(target, 3);
      await wins.sendWin(target, 3);
      assert.equal(getDleWinCount(db, gameKey, before), 1, "Victoire unique sur la veille");
      assert.equal(getDleWinCount(db, gameKey, after), 0, "Aucune victoire déplacée au lendemain");
      await wins.refreshFoundCount();
      assert.match(found.textContent, /^1 personne a déjà trouvé/);
      wins.setFoundCount(2);
      assert.match(found.textContent, /^2 personnes ont déjà trouvé/);
      const nextStats = engine.createStats({ prefix: gameKey, statsVersion: "v1", getTargetSlug: () => "djaul" });
      assert.equal(nextStats.storageKey(), gameKey + ":" + after);
      assert.equal(nextStats.loadStats().days[before].won, true);
    }
    const element = { querySelector() { return this.link; }, append(link) { this.link = link; } };
    engine.createCountdown(element, before).update();
    assert.match(element.textContent, /Nouveau défi/);
    assert.equal(element.link.href, browser.window.location.href);
    // Une requête déjà en transit à minuit reste attribuée à sa date de session.
    const payload = { game: "quiz-dle", voterId: "quiz-voter", target: "quiz-dle", attempts: 3, day: before };
    assert.equal((await request("/api/dle-wins", { method: "POST", body: JSON.stringify(payload) })).status, 200);
    assert.equal(getDleWinCount(db, "quiz-dle", after), 0);
    for (const day of [undefined, "", "2026-02-30", previousDayKey(before), "2099-01-01"]) {
      assert.equal((await request("/api/dle-wins", { method: "POST", body: JSON.stringify({ ...payload, day }) })).status, 409);
    }
    assert.equal((await request("/api/dle-wins?game=classique&day=" + previousDayKey(before))).status, 409);
  }
  console.log("Minuit DLE vérifié : sauvegardes, statistiques, victoires et compteurs restent sur la date de session ; nouveau défi, dates expirées, été/hiver et changement d’année couverts.");
} finally { db.close(); }
