import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import vm from "node:vm";
import { resolveDleTarget } from "../lib/server/storage.mjs";
import { calculateDailyTarget, getDailyCharacters } from "../lib/server/dle-target.mjs";
import { resolveClassicSession } from "../lib/server/classic-session.mjs";
import { getParisDayKey } from "../lib/server/http.mjs";

// Base éphémère uniquement : aucun démarrage HTTP et aucune donnée locale modifiée.
let Database;
try { ({ default: Database } = await import("better-sqlite3")); }
catch { ({ DatabaseSync: Database } = await import("node:sqlite")); }
const db = new Database(":memory:");
db.exec("CREATE TABLE dle_targets (game TEXT, day TEXT, target TEXT NOT NULL, PRIMARY KEY (game, day))");
const rows = () => db.prepare("SELECT COUNT(*) AS count FROM dle_targets").get().count;
const day = "2026-09-05";
const expected = calculateDailyTarget(day);
const other = getDailyCharacters().find((character) => character.slug !== expected).slug;

try {
  // Même un ancien appel avec un quatrième argument ne peut imposer la cible.
  assert.equal(resolveDleTarget(db, "classique", day, other), expected);
  assert.equal(resolveDleTarget(db, "classique", day, "absent-du-catalogue"), expected);
  assert.equal(rows(), 1);
  db.prepare("UPDATE dle_targets SET target = ? WHERE day = ?").run(other, day);
  assert.equal(resolveDleTarget(db, "classique", day), other, "Conserver une cible existante valide");
  db.prepare("UPDATE dle_targets SET target = ? WHERE day = ?").run("absent-du-catalogue", day);
  assert.equal(resolveDleTarget(db, "classique", day), expected, "Réparer une ancienne cible invalide");
  assert.equal(resolveDleTarget(db, "classique", "2026-09-06"), calculateDailyTarget("2026-09-06"));
  assert.throws(() => resolveDleTarget(db, "jeu-inconnu", day));
  assert.equal(rows(), 2);

  // Exécuter le gestionnaire réel avec seulement sa base et son horloge remplacées.
  // Cela teste les paramètres HTTP sans module natif installé ni service réseau.
  const routes = await readFile(new URL("../lib/server/routes.mjs", import.meta.url), "utf8");
  const handlerSource = routes.slice(routes.indexOf("export async function handleDleTarget("), routes.indexOf("function isBotRequest"));
  let date = new Date("2026-09-05T21:59:59Z");
  let databaseReads = 0;
  const context = vm.createContext({
    getDatabase: async () => { databaseReads++; return db; },
    getParisDayKey: () => getParisDayKey(date),
    resolveClassicSession: (database, day) => resolveClassicSession(database, day, { today: getParisDayKey(date) }),
    sendJson: (response, status, payload) => Object.assign(response, { status, payload })
  });
  vm.runInContext(handlerSource.replace("export ", ""), context);
  const request = async (query) => {
    const response = {};
    await context.handleDleTarget({}, response, new URL("http://localhost/api/dle-target?" + query));
    return response;
  };
  for (const [index, candidate] of [other, "absent-du-catalogue", "../../.env", ""].entries()) {
    if (index) db.prepare("DELETE FROM classic_dle_sessions WHERE day = ?").run(day);
    db.prepare("DELETE FROM dle_targets WHERE day = ?").run(day);
    const result = await request("game=classique&day=1999-01-01&candidate=" + encodeURIComponent(candidate));
    assert.equal(result.status, 200);
    assert.equal(result.payload.target, expected);
    assert.equal(result.payload.day, "2026-09-05");
  }
  assert.equal((await request("game=classique")).payload.target, expected);
  const before = databaseReads;
  for (const game of ["", "inconnu", "citation", "splash", "quiz-dle", "Classique"]) {
    assert.equal((await request("game=" + game)).status, 400);
  }
  assert.equal(databaseReads, before, "Rejeter les jeux inconnus avant d'ouvrir la base");
  assert.equal(rows(), 2);
  date = new Date("2026-09-05T22:00:00Z");
  assert.equal((await request("game=classique")).payload.day, "2026-09-06", "Respecter minuit à Paris");

  // Vérifier la parité du calendrier continu entre serveur et navigateur.
  const previousDayKey = (key) => {
    const [year, month, day] = key.split("-").map(Number);
    return new Date(Date.UTC(year, month - 1, day - 1)).toISOString().slice(0, 10);
  };
  const browser = vm.createContext({ window: { KROSMOZ: { helpers: { previousDayKey } } } });
  vm.runInContext(await readFile(new URL("../scripts/dle-engine.js", import.meta.url), "utf8"), browser);
  for (let offset = 0; offset < 365; offset++) {
    const key = new Date(Date.UTC(2026, 0, 1 + offset)).toISOString().slice(0, 10);
    const target = browser.window.KROSMOZ.dleEngine.selectDailyItem(getDailyCharacters(), key, {
      namespace: "classique", minGapDays: 50, getId: (character) => character.slug
    });
    assert.equal(calculateDailyTarget(key), target.slug, key);
  }
  // Une cible enregistrée avec l'ancien calendrier doit bloquer sa réapparition.
  const migrationDay = "2026-12-15";
  // La cible du 26 octobre est encore exclue le 15 décembre (J+50).
  const predicted = calculateDailyTarget(migrationDay);
  db.prepare("INSERT INTO dle_targets (game, day, target) VALUES (?, ?, ?)").run("classique", "2026-10-26", predicted);
  assert.notEqual(resolveDleTarget(db, "classique", migrationDay), predicted);
  assert.equal(resolveDleTarget(db, "classique", "2026-10-26"), predicted, "Ne pas réécrire une partie existante");
  console.log("Cible DLE OK : candidats ignorés, jeux refusés, persistance, réparation, date de Paris et 365 jours de parité vérifiés.");
} finally {
  db.close();
}
