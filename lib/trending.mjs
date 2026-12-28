/*
  Moteur de tendances d'Univers Krosmoz.
  - Catalogue des contenus dérivé de data/search/search-data.js.
  - Enregistrement des visites (anonymisées, dédupliquées sur 24 h).
  - Calcul du Trend Score sur une fenêtre glissante avec bonus de progression.
  - Cache en mémoire + purge des données techniques.
  - Stockage : SQLite (better-sqlite3) quand le module natif est disponible,
    sinon repli transparent sur un fichier JSON (mêmes agrégations).
  Voir lib/trending-config.mjs pour les paramètres.
*/

import { existsSync, mkdirSync, statSync, writeFileSync } from "node:fs";
import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";

import {
  TREND_PERIOD_DAYS,
  MIN_UNIQUE_VISITORS,
  TREND_RESULTS,
  TREND_CACHE_DURATION_MINUTES,
  MAX_CATEGORY_RATIO,
  FRESHNESS_COEFFICIENTS,
  HISTORY_WINDOW_DAYS,
  PROGRESSION_MIN_BASELINE_WEEKLY,
  PROGRESSION_BONUS_MAX,
  PROGRESSION_RISE_THRESHOLD,
  POPULAR_TOP_COUNT,
  PURGE_VISITS_AFTER_DAYS,
  TREND_RESULTS_MAX
} from "./trending-config.mjs";

const TYPE_TO_CATEGORY = {
  Personnage: "personnage",
  "Région": "region",
  Groupe: "groupe",
  Histoire: "histoire",
  Chronologie: "chronologie",
  Artefact: "artefact",
  Lexique: "lexique",
  Bestiaire: "bestiaire",
  Media: "media",
  Jeu: "jeu",
  Almanax: "almanax",
  Page: "page",
  "À propos": "page"
};

const CATEGORY_LABELS = {
  personnage: "Personnage",
  region: "Région",
  groupe: "Groupe",
  histoire: "Histoire",
  chronologie: "Chronologie",
  artefact: "Artefact",
  lexique: "Lexique",
  bestiaire: "Bestiaire",
  media: "Média",
  jeu: "Jeu",
  almanax: "Almanax",
  page: "Page",
  autre: "Autre"
};

const FALLBACK_CATEGORY_PRIORITY = new Map([
  ["personnage", 1],
  ["region", 2],
  ["groupe", 3],
  ["artefact", 4],
  ["bestiaire", 5],
  ["chronologie", 6],
  ["histoire", 7],
  ["almanax", 8],
  ["jeu", 9],
  ["media", 10],
  ["lexique", 11],
  ["page", 99],
  ["autre", 100]
]);

const PAGE_DIRECTORIES = [
  "pages/bestiaire",
  "pages/artefacts",
  "pages/chronologies",
  "pages/contact",
  "pages/histoire",
  "pages/jeux",
  "pages/lexique",
  "pages/media",
  "pages/groupes",
  "pages/personnages",
  "pages/regions"
];

const TREND_CACHE_MS = TREND_CACHE_DURATION_MINUTES * 60 * 1000;
const NOT_FOUND_IMAGE_PATTERN = /(?:^|\/)notfound\.png(?:[?#].*)?$/i;

let rootDirectory = "";
let catalogReady = false;
let store = null;
let catalogByKey = new Map();
let computedCache = { computedAt: 0, items: [] };
const imageCache = new Map();

function getParisDayKey(date = new Date()) {
  const parts = new Intl.DateTimeFormat("fr-FR", {
    timeZone: "Europe/Paris",
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  }).formatToParts(date);
  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return `${values.year}-${values.month}-${values.day}`;
}

function getDayKeysBack(count, now, offsetDays = 0) {
  const keys = [];
  for (let index = offsetDays; index < offsetDays + count; index += 1) {
    keys.push(getParisDayKey(new Date(now.getTime() - index * 86_400_000)));
  }
  return keys;
}

function normalizeKey(href) {
  return String(href || "")
    .trim()
    .toLowerCase()
    .replace(/^\//, "")
    .replace(/\.html$/i, "")
    .replace(/\/+$/, "");
}

function getCategory(type) {
  return TYPE_TO_CATEGORY[type] || "autre";
}

function clamp(value, minimum, maximum) {
  if (!Number.isFinite(value)) return minimum;
  return Math.min(maximum, Math.max(minimum, value));
}

function fileExists(filePath) {
  try {
    return existsSync(filePath) && statSync(filePath).isFile();
  } catch {
    return false;
  }
}

/* ---------------------------------------------------------------- */
/*  Stockage : interface commune aux deux backends.                  */
/* ---------------------------------------------------------------- */

async function detectSqliteDriver() {
  // Bun ne peut pas charger le module natif better-sqlite3 (panique NAPI) :
  // on utilise le repli JSON, comme si le module n'était pas installé.
  if (process.versions.bun) {
    return null;
  }

  try {
    const module = await import("better-sqlite3");
    const Driver = module.default;
    const probe = new Driver(":memory:");
    probe.exec("CREATE TABLE _trending_probe (x INTEGER)");
    probe.close();
    return Driver;
  } catch {
    return null;
  }
}

class SqliteTrendStore {
  constructor(driver, root) {
    this.driver = driver;
    const directory = process.env.TRENDING_DATABASE_DIR || join(root, ".data", "trending");
    mkdirSync(directory, { recursive: true });
    this.database = new driver(join(directory, "trending.sqlite"));
    this.database.pragma("journal_mode = WAL");
    this.database.exec(`
      CREATE TABLE IF NOT EXISTS visits (
        page TEXT NOT NULL,
        visitor_hash TEXT NOT NULL,
        day TEXT NOT NULL,
        created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (page, visitor_hash, day)
      );
      CREATE INDEX IF NOT EXISTS idx_visits_day ON visits (day);
      CREATE INDEX IF NOT EXISTS idx_visits_page_day ON visits (page, day);

      CREATE TABLE IF NOT EXISTS visitor_seen (
        page TEXT NOT NULL,
        visitor_hash TEXT NOT NULL,
        first_seen TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (page, visitor_hash)
      );
      CREATE INDEX IF NOT EXISTS idx_visitor_seen_page ON visitor_seen (page);
    `);
  }

  recordVisit(page, visitorHash, day) {
    const info = this.database.prepare("INSERT OR IGNORE INTO visits (page, visitor_hash, day) VALUES (?, ?, ?)").run(page, visitorHash, day);
    this.database.prepare("INSERT OR IGNORE INTO visitor_seen (page, visitor_hash) VALUES (?, ?)").run(page, visitorHash);
    return info.changes > 0;
  }

  queryDaily(start, end) {
    return this.database.prepare(`
      SELECT page, day, COUNT(*) AS count
      FROM visits
      WHERE day >= ? AND day <= ?
      GROUP BY page, day
    `).all(start, end);
  }

  queryDistinct(start, end) {
    return this.database.prepare(`
      SELECT page, COUNT(DISTINCT visitor_hash) AS count
      FROM visits
      WHERE day >= ? AND day <= ?
      GROUP BY page
    `).all(start, end);
  }

  queryAllTime() {
    return this.database.prepare(`
      SELECT page, COUNT(*) AS count
      FROM visitor_seen
      GROUP BY page
    `).all();
  }

  purgeBefore(day) {
    return this.database.prepare("DELETE FROM visits WHERE day < ?").run(day).changes;
  }

  close() {
    this.database.close();
  }
}

class JsonTrendStore {
  constructor(root) {
    const directory = process.env.TRENDING_DATABASE_DIR || join(root, ".data", "trending");
    mkdirSync(directory, { recursive: true });
    this.file = join(directory, "trending.json");
    this.visits = new Map(); // `${page}|${visitor}|${day}` -> { page, visitor, day }
    this.seen = new Set(); // `${page}|${visitor}`
    this.dirty = false;
    this.saveTimer = null;
  }

  async load() {
    try {
      const raw = await readFile(this.file, "utf8");
      const data = JSON.parse(raw);
      if (data && Array.isArray(data.visits)) {
        for (const entry of data.visits) {
          if (entry && entry.page && entry.visitor && entry.day) {
            this.visits.set(`${entry.page}|${entry.visitor}|${entry.day}`, entry);
          }
        }
      }
      if (data && Array.isArray(data.seen)) {
        for (const entry of data.seen) {
          if (entry && entry.page && entry.visitor) {
            this.seen.add(`${entry.page}|${entry.visitor}`);
          }
        }
      }
    } catch {
      // Première utilisation : aucun historique.
    }
  }

  recordVisit(page, visitorHash, day) {
    const key = `${page}|${visitorHash}|${day}`;
    if (this.visits.has(key)) {
      return false;
    }
    this.visits.set(key, { page, visitor: visitorHash, day });
    this.seen.add(`${page}|${visitorHash}`);
    this.scheduleSave();
    return true;
  }

  queryDaily(start, end) {
    const byPageDay = new Map();
    for (const entry of this.visits.values()) {
      if (entry.day < start || entry.day > end) continue;
      const pageMap = byPageDay.get(entry.page) || new Map();
      pageMap.set(entry.day, (pageMap.get(entry.day) || 0) + 1);
      byPageDay.set(entry.page, pageMap);
    }
    const rows = [];
    for (const [page, dayMap] of byPageDay) {
      for (const [day, count] of dayMap) {
        rows.push({ page, day, count });
      }
    }
    return rows;
  }

  queryDistinct(start, end) {
    const byPage = new Map();
    for (const entry of this.visits.values()) {
      if (entry.day < start || entry.day > end) continue;
      const visitors = byPage.get(entry.page) || new Set();
      visitors.add(entry.visitor);
      byPage.set(entry.page, visitors);
    }
    return [...byPage.entries()].map(([page, visitors]) => ({ page, count: visitors.size }));
  }

  queryAllTime() {
    const byPage = new Map();
    for (const key of this.seen) {
      const page = key.slice(0, key.indexOf("|"));
      byPage.set(page, (byPage.get(page) || 0) + 1);
    }
    return [...byPage.entries()].map(([page, count]) => ({ page, count }));
  }

  purgeBefore(day) {
    let removed = 0;
    for (const [key, entry] of this.visits) {
      if (entry.day < day) {
        this.visits.delete(key);
        removed += 1;
      }
    }
    if (removed) {
      this.scheduleSave();
    }
    return removed;
  }

  scheduleSave() {
    this.dirty = true;
    if (this.saveTimer) return;
    this.saveTimer = setTimeout(() => {
      this.saveTimer = null;
      this.save();
    }, 1500);
  }

  save() {
    if (!this.dirty) return;
    try {
      writeFileSync(this.file, JSON.stringify({
        visits: [...this.visits.values()].map((entry) => ({
          page: entry.page,
          visitor: entry.visitor,
          day: entry.day
        })),
        seen: [...this.seen].map((key) => {
          const index = key.indexOf("|");
          return { page: key.slice(0, index), visitor: key.slice(index + 1) };
        })
      }));
      this.dirty = false;
    } catch {
      // Un échec d'écriture ne doit pas bloquer le service.
    }
  }

  close() {
    if (this.saveTimer) {
      clearTimeout(this.saveTimer);
      this.saveTimer = null;
    }
    this.save();
  }
}

async function getStore() {
  if (store) {
    return store;
  }

  const driver = await detectSqliteDriver();
  if (driver) {
    store = new SqliteTrendStore(driver, rootDirectory);
  } else {
    const jsonStore = new JsonTrendStore(rootDirectory);
    await jsonStore.load();
    store = jsonStore;
  }
  return store;
}

/* ---------------------------------------------------------------- */
/*  Catalogue des contenus.                                          */
/* ---------------------------------------------------------------- */

async function buildCatalog() {
  const searchDataPath = join(rootDirectory, "data", "search", "search-data.js");
  const raw = await readFile(searchDataPath, "utf8");
  const match = raw.match(/window\.KROSMOZ_SEARCH_DATA\s*=\s*(\[[\s\S]*\])\s*;/);
  if (!match) {
    throw new Error("Impossible de lire le catalogue de recherche.");
  }

  const entries = JSON.parse(match[1]);
  const catalog = new Map();
  for (const entry of entries) {
    if (!entry || typeof entry.href !== "string" || typeof entry.title !== "string") {
      continue;
    }
    const key = normalizeKey(entry.href);
    if (!key) {
      continue;
    }
    const type = String(entry.type || "Autre").trim();
    catalog.set(key, {
      key,
      title: entry.title,
      type,
      category: getCategory(type),
      url: `/${key}`
    });
  }

  return catalog;
}

function resolvePageFilePath(key) {
  const direct = join(rootDirectory, `${key}.html`);
  if (fileExists(direct)) {
    return direct;
  }

  const basename = key.split("/").pop();
  if (!basename) {
    return "";
  }

  for (const directory of PAGE_DIRECTORIES) {
    const candidate = join(rootDirectory, directory, `${basename}.html`);
    if (fileExists(candidate)) {
      return candidate;
    }
  }

  return "";
}

async function resolveTrendImage(key) {
  if (imageCache.has(key)) {
    return imageCache.get(key);
  }

  let image = "";
  const filePath = resolvePageFilePath(key);
  if (filePath) {
    try {
      const html = await readFile(filePath, "utf8");
      const match =
        html.match(/<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i) ||
        html.match(/<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:image["']/i);
      if (match) {
        image = match[1].replace(/^https?:\/\/[^/]+/i, "");
      }
    } catch {
      image = "";
    }
  }

  imageCache.set(key, image);
  return image;
}

function isNotFoundImage(image) {
  return NOT_FOUND_IMAGE_PATTERN.test(String(image || "").replace(/\\/g, "/"));
}

function canDisplayTrendItem(item) {
  return !(item.category === "personnage" && isNotFoundImage(item.image));
}

async function resolveDisplayableTrendItems(items, limit) {
  const resolved = [];
  for (const item of items) {
    const enriched = {
      ...item,
      categoryLabel: CATEGORY_LABELS[item.category] || item.category,
      image: await resolveTrendImage(item.key)
    };

    if (!canDisplayTrendItem(enriched)) {
      continue;
    }

    resolved.push(enriched);
    if (resolved.length >= limit) {
      break;
    }
  }

  return resolved;
}

/* ---------------------------------------------------------------- */
/*  Calcul du Trend Score.                                           */
/* ---------------------------------------------------------------- */

function computeTrending(now = new Date()) {
  const activeStore = store;
  if (!activeStore) {
    return [];
  }

  const windowDays = getDayKeysBack(TREND_PERIOD_DAYS, now, 0);
  const priorDays = getDayKeysBack(HISTORY_WINDOW_DAYS, now, TREND_PERIOD_DAYS);
  const windowStart = windowDays[windowDays.length - 1];
  const windowEnd = windowDays[0];
  const priorStart = priorDays[priorDays.length - 1];
  const priorEnd = priorDays[0];

  const dailyRows = activeStore.queryDaily(windowStart, windowEnd);
  const recentUniqueRows = activeStore.queryDistinct(windowStart, windowEnd);
  const priorUniqueRows = activeStore.queryDistinct(priorStart, priorEnd);
  const allTimeRows = activeStore.queryAllTime();

  const dailyMap = new Map();
  for (const row of dailyRows) {
    if (!dailyMap.has(row.page)) dailyMap.set(row.page, new Map());
    dailyMap.get(row.page).set(row.day, row.count);
  }

  const recentUnique = new Map(recentUniqueRows.map((row) => [row.page, row.count]));
  const priorUnique = new Map(priorUniqueRows.map((row) => [row.page, row.count]));
  const allTime = new Map(allTimeRows.map((row) => [row.page, row.count]));

  const scored = [];
  for (const page of catalogByKey.keys()) {
    const recent = recentUnique.get(page) || 0;
    if (recent < MIN_UNIQUE_VISITORS) {
      continue;
    }

    const byDay = dailyMap.get(page) || new Map();
    let weightedScore = 0;
    for (let index = 0; index < windowDays.length; index += 1) {
      const coefficient = FRESHNESS_COEFFICIENTS[index] || 0;
      weightedScore += (byDay.get(windowDays[index]) || 0) * coefficient;
    }

    const previous = priorUnique.get(page) || 0;
    const previousWeekly = previous * (TREND_PERIOD_DAYS / HISTORY_WINDOW_DAYS);
    const hasHistory = previousWeekly >= PROGRESSION_MIN_BASELINE_WEEKLY;
    const ratio = previousWeekly > 0 ? recent / previousWeekly : PROGRESSION_BONUS_MAX;
    const bonus = hasHistory ? clamp(ratio, 1, PROGRESSION_BONUS_MAX) : 1;
    const trendScore = weightedScore * bonus;

    if (!Number.isFinite(trendScore) || trendScore <= 0) {
      continue;
    }

    scored.push({
      key: page,
      title: catalogByKey.get(page).title,
      type: catalogByKey.get(page).type,
      category: catalogByKey.get(page).category,
      url: catalogByKey.get(page).url,
      trendScore: Math.round(trendScore * 100) / 100,
      weightedScore: Math.round(weightedScore * 100) / 100,
      bonus: Math.round(bonus * 100) / 100,
      recentUnique: recent,
      priorWeekly: Math.round(previousWeekly * 100) / 100,
      allTimeUnique: allTime.get(page) || 0
    });
  }

  scored.sort((a, b) => b.trendScore - a.trendScore || b.recentUnique - a.recentUnique);

  const popularPages = new Set(
    [...allTime.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, POPULAR_TOP_COUNT)
      .map(([page]) => page)
  );

  scored.forEach((item, index) => {
    const rank = index + 1;
    const isTopTrend = rank <= TREND_RESULTS;
    const isRising = item.bonus >= PROGRESSION_RISE_THRESHOLD;
    const isPopular = popularPages.has(item.key);

    const badges = [];
    if (isTopTrend) badges.push("🔥 Tendance");
    if (isRising) badges.push("↗ En hausse");
    if (isPopular) badges.push("★ Populaire");

    const status = isTopTrend ? "tendance" : isRising ? "hausse" : isPopular ? "populaire" : null;

    item.rank = rank;
    item.badges = badges;
    item.status = status;
  });

  return scored;
}

function getComputedTrending(now = new Date()) {
  if (!catalogReady || !store) {
    return [];
  }

  const nowMs = now.getTime();
  if (computedCache.computedAt && nowMs - computedCache.computedAt < TREND_CACHE_MS) {
    return computedCache.items;
  }

  const items = computeTrending(now);
  computedCache = { computedAt: nowMs, items };
  return items;
}

function applyDiversityCap(items, limit, candidateLimit = limit) {
  const maxPerCategory = Math.max(1, Math.ceil(limit * MAX_CATEGORY_RATIO));
  const picked = [];
  const deferred = [];
  const categoryCounts = new Map();

  for (const item of items) {
    const count = categoryCounts.get(item.category) || 0;
    if (count < maxPerCategory) {
      picked.push(item);
      categoryCounts.set(item.category, count + 1);
    } else {
      deferred.push(item);
    }

    if (picked.length >= candidateLimit) {
      break;
    }
  }

  // Si la règle de diversité empêche d'atteindre le quota, on complète avec
  // les contenus les plus forts restants (jamais de remplissage artificiel).
  let cursor = 0;
  while (picked.length < candidateLimit && cursor < deferred.length) {
    picked.push(deferred[cursor]);
    cursor += 1;
  }

  return picked;
}

async function selectHomeTrends(ranked, limit) {
  const selected = [];
  const categories = new Set();
  const images = new Set();
  const pages = new Set();

  async function pick(candidates, allowRepeat = false) {
    for (const item of candidates) {
      if (selected.length === limit) break;
      if (categories.has(item.category) && (!allowRepeat || item.category === "chronologie")) continue;
      const page = item.key.replace(/-biographie$/, "");
      if (pages.has(page)) continue;
      const image = await resolveTrendImage(item.key);
      const path = image.split(/[?#]/)[0];
      if (!path || isNotFoundImage(path) || images.has(path)) continue;
      selected.push({ ...item, image, categoryLabel: CATEGORY_LABELS[item.category] || item.category });
      pages.add(page);
      images.add(path);
      categories.add(item.category);
    }
  }

  // Réserver une place aux personnages et lieux éligibles, puis rétablir l’ordre des visites.
  await pick(ranked.filter(item => item.category === "personnage" || item.category === "region"));
  await pick(ranked);
  if (selected.length < limit) await pick(ranked, true);
  selected.sort((a, b) => b.trendScore - a.trendScore || b.recentUnique - a.recentUnique);
  if (selected.length < limit) {
    const fallback = getFallbackTrendingItems(selected, catalogByKey.size);
    await pick(fallback);
    if (selected.length < limit) await pick(fallback, true);
  }
  return selected;
}

function getFallbackTrendingItems(existingItems, limit, category = "") {
  const existingKeys = new Set(existingItems.map((item) => item.key));
  const fallbackItems = [];
  const candidates = [...catalogByKey.values()]
    .map((entry, index) => ({ entry, index }))
    .filter(({ entry }) => !existingKeys.has(entry.key))
    .filter(({ entry }) => !category || entry.category === category)
    .filter(({ entry }) => category || !["page", "autre"].includes(entry.category))
    .sort((left, right) => {
      const leftPriority = FALLBACK_CATEGORY_PRIORITY.get(left.entry.category) || 50;
      const rightPriority = FALLBACK_CATEGORY_PRIORITY.get(right.entry.category) || 50;
      return leftPriority - rightPriority || left.index - right.index;
    });

  for (const { entry } of candidates) {
    if (fallbackItems.length >= limit) {
      break;
    }

    fallbackItems.push({
      key: entry.key,
      title: entry.title,
      type: entry.type,
      category: entry.category,
      url: entry.url,
      trendScore: 0,
      weightedScore: 0,
      bonus: 1,
      recentUnique: 0,
      priorWeekly: 0,
      allTimeUnique: 0,
      badges: ["À découvrir"],
      status: null,
      fallback: true
    });
  }

  return fallbackItems;
}

/* ---------------------------------------------------------------- */
/*  API publique.                                                    */
/* ---------------------------------------------------------------- */

export async function initTrending({ root }) {
  rootDirectory = root;
  computedCache = { computedAt: 0, items: [] };
  catalogByKey = await buildCatalog();
  catalogReady = true;
  await getStore();
  purgeTrendingData();
  return catalogByKey.size;
}

export function resolveTrendPageKey(pathname) {
  const cleaned = normalizeKey(pathname);
  return catalogByKey.has(cleaned) ? cleaned : "";
}

export function recordTrendVisit(pageKey, visitorHash) {
  if (!catalogReady || !store || !catalogByKey.has(pageKey) || !visitorHash) {
    return false;
  }
  const recorded = store.recordVisit(pageKey, visitorHash, getParisDayKey());
  if (recorded) {
    // Une nouvelle visite invalide le cache : le prochain appel recalcule.
    computedCache.computedAt = 0;
  }
  return recorded;
}

export async function getTrendingContent({ limit = TREND_RESULTS, category = "" } = {}) {
  if (!catalogReady) {
    return { generatedAt: new Date().toISOString(), items: [] };
  }

  const safeLimit = clamp(Number.parseInt(limit, 10) || TREND_RESULTS, 1, TREND_RESULTS_MAX);
  const safeCategory = String(category || "").trim().toLowerCase();

  let items = getComputedTrending();
  if (!safeCategory && safeLimit === 5) {
    items = await selectHomeTrends(items, safeLimit);
  } else {
    const candidates = safeCategory
      ? items.filter(item => item.category === safeCategory)
      : applyDiversityCap(items, safeLimit, TREND_RESULTS_MAX);
    items = await resolveDisplayableTrendItems(candidates, safeLimit);
    if (items.length < safeLimit) {
      const fallbackItems = getFallbackTrendingItems(items, catalogByKey.size, safeCategory);
      const fallbackResolved = await resolveDisplayableTrendItems(fallbackItems, safeLimit - items.length);
      items = [...items, ...fallbackResolved];
    }
  }
  items.forEach((item, index) => {
    item.rank = index + 1;
  });

  return {
    generatedAt: new Date().toISOString(),
    periodDays: TREND_PERIOD_DAYS,
    minUniqueVisitors: MIN_UNIQUE_VISITORS,
    items
  };
}

export function getTrendingDebug() {
  if (!catalogReady) {
    return { generatedAt: new Date().toISOString(), items: [] };
  }

  const items = getComputedTrending().map((item) => ({
    ...item,
    categoryLabel: CATEGORY_LABELS[item.category] || item.category
  }));

  return {
    generatedAt: new Date().toISOString(),
    periodDays: TREND_PERIOD_DAYS,
    minUniqueVisitors: MIN_UNIQUE_VISITORS,
    cacheDurationMinutes: TREND_CACHE_DURATION_MINUTES,
    maxCategoryRatio: MAX_CATEGORY_RATIO,
    items
  };
}

export function purgeTrendingData(now = new Date()) {
  if (!store) {
    return 0;
  }
  const cutoffDay = getParisDayKey(new Date(now.getTime() - PURGE_VISITS_AFTER_DAYS * 86_400_000));
  return store.purgeBefore(cutoffDay);
}

export function closeTrending() {
  if (store) {
    store.close();
    store = null;
  }
}
