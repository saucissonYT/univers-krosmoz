import { readFileSync } from "node:fs";
import { join } from "node:path";
import { root } from "./config.mjs";

let characters;

export function getDailyCharacters() {
  if (!characters) {
    const catalog = JSON.parse(readFileSync(join(root, "data", "krosmoz-dle.json"), "utf8"));
    if (!Array.isArray(catalog) || !catalog.length || catalog.some((item) =>
      !item || typeof item.nom !== "string" || !/^[a-z0-9-]{1,80}$/.test(item.slug)
    ) || new Set(catalog.map((item) => item.slug)).size !== catalog.length) {
      throw new Error("invalid_dle_catalog");
    }
    characters = catalog.filter(c => (c.status || "actif") === "actif").sort((a, b) => a.nom.localeCompare(b.nom, "fr"));
  }
  return characters;
}

export function invalidateDailyCharacters() { characters = undefined; }

// Calendrier identique au navigateur et à Splash, protégé par les tests de parité.
const hashString = (value) => {
    let hash = 2166136261;
    for (const ch of String(value || "")) {
      hash ^= ch.charCodeAt(0);
      hash = Math.imul(hash, 16777619);
    }
    return hash >>> 0;
  };

  const gcd = (a, b) => {
    let left = Math.abs(a);
    let right = Math.abs(b);
    while (right) {
      [left, right] = [right, left % right];
    }
    return left || 1;
  };

  const selectionStep = (length, namespace) => {
    if (length <= 1) return 1;
    let step = hashString(`${namespace}:step`) % length || 1;
    while (gcd(step, length) !== 1) {
      step = (step % length) + 1;
    }
    return step;
  };

  const baseDailyIndex = (key, length, namespace) => {
    if (!Number.isInteger(length) || length <= 0) return 0;
    const start = hashString(`${namespace}:${key}:start`) % length;
    return (start + selectionStep(length, namespace)) % length;
  };

  // Un calendrier continu depuis une date fixe : chaque jour réutilise l'historique réel du calcul.
  // Le cache est borné et ne change pas le résultat après un redémarrage.
  const dailyCalendars = new Map();
  const dailyGapDays = 50;
  const dailyEpoch = Date.UTC(1970, 0, 1);
  const dailyMilliseconds = 86400000;
  export const selectDailyItem = (pool, key, options = {}) => {
    const { namespace = "dle", minGapDays = dailyGapDays, previousTargets = [], onPreviousOccurrences,
      getId = (item) => item?.id || item?.slug || item?.characterSlug || "" } = options;
    const byId = new Map();
    for (const item of Array.isArray(pool) ? pool : []) {
      if (!item) continue;
      const id = String(getId(item) || "").trim();
      if (id && !byId.has(id)) byId.set(id, item);
    }
    const ids = [...byId.keys()].sort();
    if (!ids.length) return null;
    const timestamp = Date.parse(key + "T00:00:00Z");
    if (!Number.isFinite(timestamp) || new Date(timestamp).toISOString().slice(0, 10) !== key || timestamp < dailyEpoch) {
      throw new Error("invalid_daily_date");
    }
    const dayIndex = Math.floor((timestamp - dailyEpoch) / dailyMilliseconds);
    const gap = Math.max(0, Number.parseInt(minGapDays, 10) || 0);
    const availability = ids.map((id) => String(byId.get(id).availableFrom || ""));
    const overrides = new Map(previousTargets.filter((entry) => entry.day <= key && byId.has(entry.target)).map((entry) => [entry.day, entry.target]));
    const signature = JSON.stringify([namespace, gap, ids, availability, [...overrides].sort()]);
    let calendar = dailyCalendars.get(signature);
    if (!calendar) {
      if (dailyCalendars.size >= 8) dailyCalendars.delete(dailyCalendars.keys().next().value);
      calendar = { selected: [], lastSeen: new Map() };
      dailyCalendars.set(signature, calendar);
    }
    for (let day = calendar.selected.length; day <= dayIndex; day++) {
      const date = new Date(dailyEpoch + day * dailyMilliseconds).toISOString().slice(0, 10);
      const eligible = ids.filter((id, index) => !availability[index] || availability[index] <= date);
      if (!eligible.length) { calendar.selected.push(null); continue; }
      const start = baseDailyIndex(date, eligible.length, namespace);
      const step = selectionStep(eligible.length, namespace + ":" + date + ":walk");
      let chosen = null;
      let oldest = Infinity;
      for (let offset = 0; offset < eligible.length; offset++) {
        const id = eligible[(start + offset * step) % eligible.length];
        const last = calendar.lastSeen.get(id) ?? -Infinity;
        // Une cible tirée le jour J reste exclue de J+1 à J+gap inclus.
        if (day - last > gap) { chosen = id; break; }
        // Catalogue trop petit : retenir la cible absente depuis le plus longtemps.
        if (last < oldest) { oldest = last; chosen = id; }
      }
      if (overrides.has(date) && eligible.includes(overrides.get(date))) chosen = overrides.get(date);
      calendar.selected.push(chosen);
      calendar.lastSeen.set(chosen, day);
    }
    const selectedId = calendar.selected[dayIndex];
    if (selectedId && typeof onPreviousOccurrences === "function") {
      const occurrences = [];
      for (let day = 0; day < dayIndex; day++) {
        if (calendar.selected[day] === selectedId) {
          occurrences.push(new Date(dailyEpoch + day * dailyMilliseconds).toISOString().slice(0, 10));
        }
      }
      onPreviousOccurrences(occurrences);
    }
    return byId.get(selectedId) || null;
  };

export { dailyGapDays };

export function calculateDailyTarget(day, previousTargets = []) {
  return selectDailyItem(getDailyCharacters(), day, {
    namespace: "classique",
    previousTargets,
    getId: (character) => character.slug
  }).slug;
}
