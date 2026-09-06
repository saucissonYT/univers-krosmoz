import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import vm from "node:vm";
const engineSource = await readFile(new URL("../scripts/dle-engine.js", import.meta.url), "utf8");
const common = await readFile(new URL("../scripts/site-common.js", import.meta.url), "utf8");
const helpersSource = common.slice(common.indexOf("  const sharedParisDateFormatter ="), common.indexOf("  const sharedPreviousDayKey ="));
let now;
let formatterCreations = 0;
let dayCalls = 0;
class Clock extends Date { constructor(...args) { super(...(args.length ? args : [now])); } static now() { return now; } }
class Formatter extends Intl.DateTimeFormat { constructor(...args) { super(...args); formatterCreations++; } }
const helperContext = { Date: Clock, Intl: { DateTimeFormat: Formatter } };
vm.runInNewContext(helpersSource + "\nglobalThis.dayKey = sharedDayKey;", helperContext);
const listeners = new Set();
const timers = new Map();
let nextTimer = 0;
const document = { visibilityState: "visible", createElement: () => ({}),
  addEventListener: (name, fn) => listeners.add(fn), removeEventListener: (name, fn) => listeners.delete(fn) };
const context = { Date: Clock, document, window: { location: { href: "https://univers-krosmoz.fr/pages/jeux/classique-dle" },
  KROSMOZ: { helpers: { dayKey: (date) => { dayCalls++; return helperContext.dayKey(date); } } },
  setInterval: (fn) => { const id = ++nextTimer; timers.set(id, fn); return id; }, clearInterval: (id) => timers.delete(id) } };
vm.runInNewContext(engineSource, context);
const engine = context.window.KROSMOZ.dleEngine;
const element = () => ({ textContent: "", querySelector() { return this.link; }, append(link) { this.link = link; } });
for (const [start, end, hours] of [
  ["2026-03-28T23:00:00Z", "2026-03-29T22:00:00Z", 23],
  ["2026-10-24T22:00:00Z", "2026-10-25T23:00:00Z", 25],
  ["2026-12-31T23:00:00Z", "2027-01-01T23:00:00Z", 24]
]) {
  now = Date.parse(start);
  const node = element();
  const before = dayCalls;
  const counter = engine.createCountdown(node);
  counter.start();
  assert.equal(node.textContent, hours + " h 00 min 00 s");
  assert.ok(dayCalls - before <= 20, "Recherche initiale bornée");
  const initialCalls = dayCalls;
  for (let second = 1; second <= 60; second++) { now += 1000; counter.update(); }
  assert.equal(dayCalls, initialCalls, "Aucun calcul de date pendant les 60 rafraîchissements");
  assert.equal(node.textContent, (hours - 1) + " h 59 min 00 s");
  counter.start();
  assert.equal(timers.size, 1, "Pas de minuteur dupliqué");
  assert.equal(listeners.size, 1, "Pas d’écouteur dupliqué");
  document.visibilityState = "hidden";
  const hiddenCalls = dayCalls;
  now += 10000;
  counter.update();
  assert.equal(dayCalls, hiddenCalls);
  document.visibilityState = "visible";
  for (const fn of listeners) fn();
  assert.ok(dayCalls > hiddenCalls, "Recalcul au retour sur l’onglet");
  now = Date.parse(end) - 1;
  counter.update();
  assert.equal(node.textContent, "0 h 00 min 01 s");
  now += 1;
  counter.update();
  assert.match(node.textContent, /Nouveau défi/);
  assert.ok(node.link.href);
  counter.stop();
  assert.equal(timers.size, 0);
  assert.equal(listeners.size, 0);
}
assert.equal(formatterCreations, 1, "Un seul formateur partagé pour tous les calculs");
console.log("Compte à rebours : ≤20 calculs de date à l’initialisation, aucun pendant 60 ticks ; journées de 23/25 h, minuit exact, visibilité et arrêt vérifiés.");
