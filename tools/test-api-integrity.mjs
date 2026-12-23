import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import vm from "node:vm";
import { recordDleWin, getDleWinCount } from "../lib/server/storage.mjs";
import { expectedWinTarget } from "../lib/server/dle-win-validation.mjs";
import { cleanDleGameKey, cleanDleTarget, cleanVoterId, getParisDayKey } from "../lib/server/http.mjs";
import { getDailyCharacters } from "../lib/server/dle-target.mjs";

let db;
try { const { default: Database } = await import("better-sqlite3"); db = new Database(":memory:"); }
catch { const { DatabaseSync } = await import("node:sqlite"); db = new DatabaseSync(":memory:"); }
db.exec(`
CREATE TABLE dle_targets (game TEXT, day TEXT, target TEXT, PRIMARY KEY(game,day));
CREATE TABLE dle_wins (game TEXT, day TEXT, voter_hash TEXT, target TEXT, attempts INTEGER, PRIMARY KEY(game,day,voter_hash));
`);
const routes = await readFile(new URL("../lib/server/routes.mjs", import.meta.url), "utf8");
const source = routes.slice(routes.indexOf("export function resolveDleWinDay"), routes.indexOf("function isBotRequest")).replaceAll("export ", "");
const context = { getDatabase: async () => db, getParisDayKey, cleanDleGameKey, cleanDleTarget, cleanVoterId,
  getDleWinCount, recordDleWin,
  getDleVoterHash: (game, day, voter) => game + day + voter,
  getIp: () => "127.0.0.1", isDleWinRateLimited: () => false,
  readBody: async req => req.body, sendJson: (res, status, payload) => Object.assign(res, {status, payload}) };
vm.runInNewContext(source, context);
const request = async (handler, payload, method = "POST", query = "") => {
  const res = {};
  await context[handler]({method, body: JSON.stringify(payload)}, res, new URL("https://univers-krosmoz.fr/?" + query));
  return res;
};
const day = getParisDayKey();
const count = () => db.prepare("SELECT COUNT(*) AS n FROM dle_wins").get().n;
try {
  for (const game of ["classique", "citation", "splash", "quiz-dle"]) {
    const target = await expectedWinTarget(db, game, day);
    const body = { game, day, target, voterId: "joueur-test-0001", attempts: game === "quiz-dle" ? 3 : 1 };
    const before = count();
    assert.equal((await request("handleDleWins", {...body, target: "cible-inexistante"})).status, 400);
    if (game === "quiz-dle") {
      for (const attempts of [1, 2, 4]) {
        assert.equal((await request("handleDleWins", {...body, attempts})).status, 400);
      }
    } else {
      const other = getDailyCharacters().find(c => c.slug !== target).slug;
      assert.equal((await request("handleDleWins", {...body, target: other})).status, 400);
    }
    for (const attempts of [0, -1, 1.5, 1000, "1"]) {
      assert.equal((await request("handleDleWins", {...body, attempts})).status, 400);
    }
    assert.equal(count(), before);
    assert.equal((await request("handleDleWins", body)).status, 200);
    assert.equal((await request("handleDleWins", body)).payload.count, 1);
    assert.equal(count(), before + 1);
  }
  // Une partie commencée avant la mise à jour ne compte qu’une fois terminée.
  const oldPlayer = { game: "quiz-dle", day, target: "quiz-dle", voterId: "joueur-test-0002", attempts: 3 };
  db.prepare("INSERT INTO dle_wins VALUES (?, ?, ?, ?, 1)").run(
    oldPlayer.game, day, context.getDleVoterHash(oldPlayer.game, day, oldPlayer.voterId), oldPlayer.target);
  const oldCount = count();
  assert.equal(getDleWinCount(db, oldPlayer.game, day), 1);
  assert.equal((await request("handleDleWins", oldPlayer)).payload.count, 2);
  assert.equal((await request("handleDleWins", oldPlayer)).payload.count, 2);
  assert.equal(count(), oldCount);
  assert.equal((await request("handleDleWins", {game:"inconnu",day,target:"yugo",voterId:"joueur-test-0001",attempts:1})).status,400);
  assert.equal((await request("handleDleWins", null, "GET", "game=inconnu")).status,400);
  await assert.rejects(recordDleWin(db,"inconnu",day,"hash","yugo",1), /invalid_dle_win/);
  await assert.rejects(recordDleWin(db,"classique",day,"hash","inexistant",1), /invalid_dle_win/);

  console.log("Intégrité DLE vérifiée : jeux, cibles, essais et doublons.");
} finally { db.close(); }
