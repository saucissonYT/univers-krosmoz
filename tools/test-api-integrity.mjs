import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import vm from "node:vm";
import { recordDleWin, getDleWinCount, saveKrosmozFightingProgress, getKrosmozFightingProgress } from "../lib/server/storage.mjs";
import { expectedWinTarget } from "../lib/server/dle-win-validation.mjs";
import { cleanDleGameKey, cleanDleTarget, cleanVoterId, getParisDayKey } from "../lib/server/http.mjs";
import { writeProgressWithinQuota, initializeProgressQuota } from "../lib/server/progress-quota.mjs";
import { getDailyCharacters } from "../lib/server/dle-target.mjs";

let db;
try { const { default: Database } = await import("better-sqlite3"); db = new Database(":memory:"); }
catch { const { DatabaseSync } = await import("node:sqlite"); db = new DatabaseSync(":memory:"); }
db.exec(`
CREATE TABLE dle_targets (game TEXT, day TEXT, target TEXT, PRIMARY KEY(game,day));
CREATE TABLE dle_wins (game TEXT, day TEXT, voter_hash TEXT, target TEXT, attempts INTEGER, PRIMARY KEY(game,day,voter_hash));
CREATE TABLE krosmoz_fighting_progress (player_hash TEXT PRIMARY KEY, game_json TEXT, champions_json TEXT NOT NULL DEFAULT '[]', updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
`);
const routes = await readFile(new URL("../lib/server/routes.mjs", import.meta.url), "utf8");
const source = routes.slice(routes.indexOf("export function resolveDleWinDay"), routes.indexOf("function isBotRequest")).replaceAll("export ", "");
const context = { getDatabase: async () => db, getParisDayKey, cleanDleGameKey, cleanDleTarget, cleanVoterId,
  getDleWinCount, recordDleWin, saveKrosmozFightingProgress, getKrosmozFightingProgress,
  getDleVoterHash: (game, day, voter) => game + day + voter, getKrosmozFightingPlayerHash: x => x,
  getIp: () => "127.0.0.1", isDleWinRateLimited: () => false, isKrosmozFightingProgressRateLimited: () => false,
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
    const body = { game, day, target, voterId: "joueur-test-0001", attempts: 1 };
    const before = count();
    assert.equal((await request("handleDleWins", {...body, target: "cible-inexistante"})).status, 400);
    if (game !== "quiz-dle") {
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
  assert.equal((await request("handleDleWins", {game:"inconnu",day,target:"yugo",voterId:"joueur-test-0001",attempts:1})).status,400);
  assert.equal((await request("handleDleWins", null, "GET", "game=inconnu")).status,400);
  await assert.rejects(recordDleWin(db,"inconnu",day,"hash","yugo",1), /invalid_dle_win/);
  await assert.rejects(recordDleWin(db,"classique",day,"hash","inexistant",1), /invalid_dle_win/);

  // Migration de données existantes, puis compteurs incrémentaux en octets UTF-8.
  db.prepare("INSERT INTO krosmoz_fighting_progress(player_hash,game_json) VALUES (?,?)").run("ancien",'{"nom":"é"}');
  initializeProgressQuota(db);
  const usage = () => db.prepare("SELECT players, bytes FROM progress_usage").get();
  const verifyUsage = () => {
    const actual = db.prepare("SELECT COUNT(*) AS players, COALESCE(SUM(length(CAST(COALESCE(game_json,'') AS BLOB)) + length(CAST(champions_json AS BLOB))),0) AS bytes FROM krosmoz_fighting_progress").get();
    assert.deepEqual({...usage()}, {...actual});
  };
  verifyUsage();
  const limits = {players:2,bytes:100,perPlayerBytes:80,retentionDays:180};
  writeProgressWithinQuota(db,"nouveau",'{"nom":"français"}',"[]",limits);
  assert.throws(() => writeProgressWithinQuota(db,"troisieme","{}","[]",limits), /progress_quota_exceeded/);
  const previous = getKrosmozFightingProgress(db,"nouveau");
  assert.throws(() => writeProgressWithinQuota(db,"nouveau",'"'+"x".repeat(70)+'"',"[]",{...limits,bytes:50}), /progress_quota_exceeded/);
  assert.deepEqual(getKrosmozFightingProgress(db,"nouveau"),previous);
  assert.throws(() => writeProgressWithinQuota(db,"nouveau","é".repeat(40),"[]",limits), /progress_too_large/);
  // Mise à jour possible à quota de joueurs plein ; réduction possible après dépassement hérité.
  writeProgressWithinQuota(db,"nouveau","{}","[]",{...limits,bytes:1});
  verifyUsage();
  db.prepare("UPDATE krosmoz_fighting_progress SET updated_at = datetime('now','-181 days') WHERE player_hash = ?").run("ancien");
  assert.equal(getKrosmozFightingProgress(db,"ancien").game,null);
  writeProgressWithinQuota(db,"troisieme","{}","[]",limits);
  assert.equal(db.prepare("SELECT 1 FROM krosmoz_fighting_progress WHERE player_hash='ancien'").get(),undefined);
  assert.equal(usage().players,2);
  verifyUsage();

  // Le quota serveur produit une réponse explicite, sans remplacer une sauvegarde active.
  const realSave = context.saveKrosmozFightingProgress;
  context.saveKrosmozFightingProgress = () => { throw new Error("progress_quota_exceeded"); };
  assert.equal((await request("handleKrosmozFightingProgress",{playerId:"joueur-test-0001",game:{},champions:[]})).status,507);
  context.saveKrosmozFightingProgress = realSave;
  assert.equal((await request("handleKrosmozFightingProgress",{playerId:"joueur-test-0001",game:{nom:"é"},champions:[]})).status,200);
  verifyUsage();
  console.log("A03 vérifié : jeux/cibles/essais invalides refusés, doublons, quotas atomiques, octets UTF-8, conservation des parties actives, rétention et réponses HTTP.");
} finally { db.close(); }
