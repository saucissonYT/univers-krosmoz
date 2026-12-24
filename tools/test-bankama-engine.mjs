import assert from "node:assert/strict";
import { test } from "node:test";
import { createPatrol } from "../scripts/bankama-engine.js";
import { advanceGame, gameScores, gameView, importGame, newGame } from "../lib/server/bankama-engine.mjs";

const wire = value => JSON.parse(JSON.stringify(value));
const hit = (state, index = 0) => ["h", state.game.pool[index].id, "base"];
const play = (state, ...events) => advanceGame(state, events,
  events.reduce((ms, [type, count]) => type === "t" ? ms + count * 100 : ms, 0));

// Un lot invalide ne doit jamais laisser de gain, même si sa première action est valide.
function reject(state, events, elapsed = 0) {
  const before = structuredClone(state);
  assert.throws(() => advanceGame(state, events, elapsed), { name: "Error" }, JSON.stringify(events).slice(0, 100));
  assert.deepEqual(state, before);
}

test("Départ au Zaap sans score ni avantage et mêmes tirages pour une même partie", () => {
  const state = newGame(42);
  const { partie, pool } = gameView(state);
  assert.deepEqual(gameScores(state), { succes: 0, bans: 0, fusions: 0, songes: 0 });
  assert.equal(partie.zone, 0);
  assert.equal(partie.cash, 0);
  assert.deepEqual(partie.seen.filter(Boolean), [true]);
  assert.deepEqual(partie.succesValides, []);
  assert.equal(new Set(pool.map(t => t.id)).size, pool.length);
  assert.deepEqual(gameView(state), createPatrol(null, 42).game);
  assert.notDeepEqual(pool, newGame(43).game.pool);
});

test("Le navigateur joue pas à pas et le serveur rejoue les lots après sérialisation", () => {
  let state = newGame(42);
  let client = createPatrol(wire(gameView(state)));
  function batch(...events) {
    for (const event of events) {
      if (event[0] === "t") {
        for (let i = 0; i < event[1]; i++) client.act(["t", 1]);
      } else client.act(event);
    }
    state = wire(play(wire(state), ...wire(events)));
    assert.deepEqual(gameView(state), wire(client.game));
  }
  const portrait = ["Premier-Bot", 0, Array.from({ length: 7 }, () => [16, 128, 237])];
  batch([...hit(state), portrait], hit(state, 1), hit(state, 2), hit(state, 3), hit(state, 4));
  assert.equal(state.game.partie.fusion.premier.pseudo, portrait[0]);
  batch(["achat", 1, false], ["t", 200], ["succes", "all"]);
  batch(["t", 300]);
  client = createPatrol(wire(gameView(state)));
  batch(["t", 200]);
  assert.equal(state.game.partie.tickets.actif.numero, 847291);
  batch(["ticket", 0], ["t", 200], hit(state), ["succes", "all"]);
  for (let i = 0; i < 10; i++) batch(["t", 250], hit(state), ["succes", "all"]);
  assert.ok(state.game.partie.auto > 0);
  assert.ok(gameScores(state).succes > 0);
  assert.equal(gameScores(state).bans, state.game.partie.lifetime);
});

test("Seules les commandes et les cibles autorisées sont acceptées", () => {
  const state = newGame(42);
  const id = state.game.pool[0].id;
  for (const event of [
    { cash: 999999, succesValides: ["ban12"] }, ["score", 100000], ["t", 1, { cash: 100000 }],
    ["succes", "absent"], ["succes", "all", 100000], ["succes", ["ban12"]],
    ["h", 999999, "base"], ["h", String(id), "base"], ["h", id, "or"], ["h", id, "copie"],
    ["h", id, "ancien"], ["h", id, "base", ["<balise>", 0, []]],
    ["achat", 0, false], ["achat", -1, true], ["achat", 0, 1], ["voyage", 1],
    ["shop", 0], ["marche", "double"], ["offres"], ["fusion", 0], ["fusion", -1],
    ["lot", 0], ["ticket", 0], ["message", true], ["defense", 0], ["generique", 0], ["studio", "<balise>"]
  ]) reject(state, [event]);
  reject(state, [hit(state), hit(state)]);
  reject(state, [hit(state), ["voyage", 19]]);
  const early = play(state, ["succes", "ban12"]);
  assert.equal(gameScores(early).succes, 0);
  assert.deepEqual(early.game.partie.succesValides, []);
});

test("La cadence des clics et le temps actif sont bornés, y compris entre deux lots", () => {
  const state = newGame(42);
  for (const n of [0, -1, 1.5, 301, Infinity, "1"]) reject(state, [["t", n]], 30000);
  for (const elapsed of [-1, NaN, Infinity]) reject(state, [["t", 1]], elapsed);
  reject(state, []);
  reject(state, Array(513).fill(["succes", "all"]));
  reject(state, [["t", 150], ["t", 151]], 30100);
  reject(state, [["t", 300]], 1);
  const burst = play(state, ...Array.from({ length: 5 }, (_, i) => hit(state, i)));
  reject(burst, [hit(burst)]);
  assert.equal(play(burst, ["t", 1], hit(burst)).game.partie.ban, 6);
  const ahead = advanceGame(state, [["t", 15]], 0);
  reject(ahead, [["t", 15]]);
  const late = advanceGame(state, [["t", 40]], 7000);
  assert.equal(advanceGame(late, [["t", 40]], 1000).game.ticks, 80);
  const afterPause = advanceGame(state, [["t", 1]], 3600000);
  assert.equal(afterPause.game.ticks, 1);
  reject(afterPause, [["t", 100]]);
});

test("Achats, fractions de bans automatiques, seuil de voyage et succès non cumulable", () => {
  const state = newGame(42);
  state.game.partie.cash = 12;
  const bought = play(state, ["achat", 1, true]);
  assert.equal(bought.game.partie.levels[1], 5);
  assert.equal(bought.game.partie.cash, 0);
  reject(bought, [["achat", 1, true]]);
  const partial = play(bought, ["t", 7]);
  assert.equal(partial.game.partie.auto, 0);
  const paid = play(wire(partial), ["t", 113], ["succes", "ban12"]);
  assert.equal(paid.game.partie.auto, 12);
  assert.equal(paid.game.partie.voyage, 7);
  assert.deepEqual(gameScores(paid), { succes: 5, bans: 12, fusions: 0, songes: 0 });
  const again = play(paid, ["succes", "ban12"]);
  assert.deepEqual(gameScores(again), gameScores(paid));
  again.game.partie.voyage = 349;
  again.game.partie.total = again.game.partie.lifetime = 354;
  reject(again, [["voyage", 1]]);
  const travel = play(again, hit(again), ["voyage", 1]);
  assert.equal(travel.game.partie.zone, 1);
  assert.equal(travel.game.partie.seen[1], true);
  reject(travel, [hit(again)]);
});

test("En AFK, chaque trajet complet prend au moins dix minutes, même sans changer de carte", () => {
  let state = newGame(42);
  state.game.partie.levels.fill(25, 1, 4);
  const attendre = secondes => {
    for (let t = 0; t < secondes; t += 30) state = wire(play(state, ["t", Math.min(30, secondes - t) * 10]));
  };
  attendre(300);
  const p = state.game.partie;
  assert.equal(p.voyage, 175);
  assert.ok(p.auto > 2100);
  assert.equal(p.cash, p.auto);
  assert.equal(gameScores(state).bans, p.auto);
  reject(state, [["voyage", 1]]);
  attendre(300);
  assert.equal(state.game.partie.voyage, 350);
  assert.equal(play(state, ["voyage", 1]).game.partie.zone, 1);
  attendre(300);
  assert.equal(state.game.partie.zone, 0);
  assert.equal(state.game.partie.voyage, 1225);
  reject(state, [["voyage", 2]]);
  attendre(300);
  assert.equal(play(state, ["voyage", 2]).game.partie.zone, 2);
});

test("Une partie v6 conserve sa progression, ses accès non visités et son décalage de seuils", () => {
  const state = newGame(42), p = state.game.partie;
  delete p.voyage;
  delete p.resteVoyage;
  Object.assign(p, { carteVersion: 6, total: 73500, lifetime: 73500, avanceTerritoires: -2000, accesAnciens: ["nowel"] });
  // À mi-chemin du Kolizéum (60 000) à Crocabulia (87 000) après décalage.
  const client = createPatrol(wire(state.game));
  const local = importGame(42, { version: 1, partie: wire(p) });
  for (const partie of [client.game.partie, local.game.partie]) {
    assert.equal(partie.voyage, 121500);
    assert.equal(partie.total, 73500);
    assert.equal(partie.carteVersion, 7);
  }
  const reprise = play(state, ["voyage", 8]);
  assert.equal(reprise.game.partie.voyage, 121500);
  reject(reprise, [["voyage", 9]]);
  assert.equal(play(reprise, ["voyage", 12]).game.partie.zone, 12);
  const actif = play(reprise, hit(reprise));
  assert.equal(actif.game.partie.voyage - 121500, actif.game.partie.total - 73500);
});

test("Ticket du support à usage unique et expiration du renfort automatique", () => {
  const state = newGame(42);
  state.game.attenteSupport = 0.1;
  const offer = play(state, ["t", 1]);
  reject(offer, [["ticket", 3]]);
  const reply = play(offer, ["ticket", 1]);
  assert.equal(reply.game.partie.tickets.effet, "auto");
  assert.equal(reply.game.partie.fusion.totalTickets, 1);
  assert.equal(reply.game.partie.fusion.bonsTickets, 1);
  reject(reply, [["ticket", 0]]);
  const midway = play(reply, ["t", 100]);
  assert.equal(midway.game.partie.auto, 10);
  const end = play(midway, ["t", 150]);
  assert.equal(end.game.partie.tickets.effet, undefined);
  assert.equal(end.game.partie.auto, 20);
});

test("Compensaton non réutilisable et ticket différé jusqu’à la fin de l’incident", () => {
  const state = newGame(42);
  state.game.attenteSupport = 0.1;
  const offer = play(state, ["t", 1]);
  offer.game.flash = { id: "cadeau", duree: 5, score: 0, fin: 51, or: 0 };
  const pending = play(offer, hit(offer), ["ticket", 0]);
  assert.equal(pending.game.partie.tickets.enAttente, "prime");
  assert.equal(pending.game.partie.fusion.totalTickets, 1);
  const collected = play(pending, ["lot", 0]);
  assert.equal(collected.game.partie.cash, pending.game.partie.cash * 2);
  assert.equal(collected.game.partie.cumul_cadeau, 1);
  reject(collected, [["lot", 0]]);
  const resolved = play(wire(collected), ["t", 50]);
  assert.equal(resolved.game.partie.tickets.enAttente, undefined);
  assert.equal(resolved.game.partie.fusion.totalTickets, 1);
  assert.ok(resolved.game.partie.cash > collected.game.partie.cash);
  reject(resolved, [["ticket", 0]]);
});

test("Pots-de-vin, marché noir et contrôle bloquant", () => {
  const state = newGame(42);
  state.game.partie.corruption.attente = 0.1;
  const offer = play(state, ["t", 1]);
  const accepted = play(offer, ["message", true]);
  assert.equal(accepted.game.partie.cash, offer.game.partie.corruption.offre.gain);
  assert.ok(accepted.game.partie.corruption.score > 0);
  reject(accepted, [["message", true]]);
  const refused = play(offer, ["message", false]);
  assert.equal(gameScores(refused).bans, 1);
  assert.equal(refused.game.partie.cash, 0);
  state.game.partie.cash = 2000;
  const c = state.game.partie.corruption;
  c.score = 39;
  reject(state, [["marche", "double"]]);
  c.score = 40;
  const bought = play(state, ["marche", "double"]);
  assert.equal(bought.game.partie.cash, 500);
  reject(bought, [["marche", "double"]]);
  c.score = 99;
  const control = play(state, ["t", 1], ["message", true]);
  assert.equal(control.game.partie.corruption.controle, true);
  reject(control, [hit(control)]);
  reject(control, [["t", 1]], 100);
  const resolved = play(control, ["defense", 4]);
  assert.equal(resolved.game.partie.corruption.controle, false);
  assert.equal(resolved.game.partie.corruption.score, 0);
  assert.ok(resolved.game.partie.cash < control.game.partie.cash);
  reject(resolved, [["defense", 4]]);
});

// Simuler une sauvegarde serveur au seuil des Songes sans accélérer l'horloge de jeu.
function songes(n, depense = 0) {
  const state = newGame(42);
  const p = state.game.partie;
  p.voyage = p.total = p.lifetime = 3100000;
  p.ban = 120;
  Object.assign(p.fusion, { n, jouees: n, monde: n ? 0 : -1, depense });
  return play(state, ["voyage", 19]);
}

test("Songes et première fusion, sans compter les bans passifs ni les multiplicateurs de clic", () => {
  const state = songes(0);
  const p = state.game.partie;
  p.fusion.songes = 49;
  p.levels[1] = 5;
  p.levels[0] = 5;
  const wait = play(state, ["t", 100]);
  assert.equal(wait.game.partie.auto, 10);
  assert.equal(wait.game.partie.fusion.songes, 49);
  reject(wait, [["offres"]]);
  const ready = play(wait, hit(wait), ["offres"]);
  assert.equal(ready.game.partie.fusion.songes, 50);
  assert.equal(gameScores(ready).songes, 1);
  assert.ok(ready.game.partie.total > wait.game.partie.total + 1);
  const capped = play(ready, hit(ready));
  assert.equal(capped.game.partie.fusion.songes, 50);
  const offers = capped.game.partie.fusion.offres;
  assert.equal(new Set(offers).size, 3);
  reject(capped, [["fusion", 999]]);
  const next = play(capped, ["fusion", offers[0]]);
  assert.equal(gameScores(next).fusions, 1);
  assert.equal(gameScores(next).bans, gameScores(capped).bans);
  assert.equal(next.game.partie.zone, 0);
  assert.equal(next.game.partie.total, 0);
  assert.equal(next.game.partie.voyage, 0);
  assert.equal(next.game.partie.resteVoyage, 0);
  assert.equal(next.game.partie.fusion.songes, 0);
  assert.ok(next.game.partie.fusion.og >= 100);
  reject(next, [["fusion", offers[0]]]);
  reject(next, [["shop", 4]]);
  const upgrade = play(next, ["shop", 0]);
  assert.equal(upgrade.game.partie.fusion.rangs[0], 1);
  assert.equal(upgrade.game.partie.fusion.og, next.game.partie.fusion.og - 20);
});

test("Septième étage, finale et records conservés après une nouvelle entreprise", () => {
  const sixth = songes(8, 1330);
  sixth.game.records.songes = 6;
  Object.assign(sixth.game.partie.fusion, { songes: 750, recordEtage: 6, og: 20 });
  const locked = play(sixth, hit(sixth));
  assert.equal(locked.game.partie.fusion.songes, 750);
  const state = play(locked, ["shop", 0], hit(locked));
  assert.equal(state.game.partie.fusion.songes, 751);
  assert.equal(gameScores(state).songes, 6);
  state.game.partie.fusion.songes = 999;
  const top = play(state, hit(state), ["succes", "all"]);
  assert.equal(gameScores(top).songes, 7);
  assert.ok(top.game.partie.succesValides.includes("fusion_songe7"));
  const final = songes(9, 1350);
  final.game.records.songes = 7;
  const f = final.game.partie.fusion;
  assert.equal(f.cibleFinale, 12);
  Object.assign(f, { songes: 11, recordEtage: 7 });
  reject(final, [["fusion", -1]]);
  const ready = play(final, hit(final));
  reject(ready, [["fusion", 0]]);
  const credits = play(ready, ["fusion", -1]);
  assert.equal(credits.game.partie.fusion.epilogue, true);
  const done = play(wire(credits), ["generique", 0], ["succes", "all"]);
  assert.equal(done.game.partie.fusion.epilogue, false);
  reject(done, [["generique", 0]]);
  reject(done, [["fusion", -1]]);
  const scores = gameScores(done);
  assert.equal(scores.fusions, 10);
  assert.equal(scores.songes, 7);
  assert.ok(scores.succes > 0);
  const reset = play(done, ["studio", "Astrub"]);
  assert.equal(reset.game.partie.entreprise, "Astrub");
  assert.equal(reset.game.partie.lifetime, 0);
  assert.equal(reset.game.partie.fusion.n, 0);
  assert.deepEqual(reset.game.partie.succesValides, done.game.partie.succesValides);
  assert.deepEqual(gameScores(reset), scores);
  const again = play(reset, hit(reset), ["studio", "Nouvelle entreprise"]);
  assert.deepEqual(gameScores(again), { ...scores, bans: scores.bans + 1 });
});

test("La reprise garde les acquis locaux et ne classe que la suite vérifiable", () => {
  const partie = newGame(81).game.partie;
  Object.assign(partie, { lifetime: 2000011, total: 11, ban: 11, cash: 120, succesValides: ["premier"] });
  Object.assign(partie.fusion, { n: 1, jouees: 1, recordEtage: 6, monde: 1 });
  const etat = importGame(54, { version: 1, partie, psFraction: .25, attenteSupport: 35 });
  assert.equal(etat.game.partie.lifetime, 2000011);
  assert.equal(etat.game.partie.fusion.recordEtage, 6);
  assert.equal(etat.game.partie.cash, 120);
  assert.equal(etat.game.psFraction, .25);
  assert.equal(etat.game.attenteSupport, 35);
  const encaisse = play(etat, ["succes", "all"]);
  assert.ok(encaisse.game.partie.succesValides.includes("ban12"));
  assert.deepEqual(gameScores(encaisse), { succes: 0, bans: 0, fusions: 0, songes: 0 });
  const suite = play(encaisse, hit(encaisse), ["achat", 0, false], ["succes", "all"]);
  assert.ok(gameScores(suite).succes > 0);
  assert.equal(gameScores(suite).bans, suite.game.partie.lifetime - 2000011);
  const nouvelle = play(suite, ["studio", "Ankama"]);
  assert.deepEqual(gameScores(nouvelle), gameScores(suite));
  assert.throws(() => importGame(1, { version: 1, partie: { ...partie, cash: -1 } }));
  assert.throws(() => importGame(1, { version: 1, partie, records: { points: 3230 } }));
});
