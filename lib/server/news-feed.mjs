import { sendJson } from "./http.mjs";
import { readLimitedResponseBody } from "./routes.mjs";
import { newsImages } from "./news-images.mjs";
import { createHash, randomUUID } from "node:crypto";
import { mkdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";

export const newsFeedUrl = "https://ankama.jeuxonline.info/rss/actualites/rss.xml";
const jeuxOnline = { source: "JeuxOnLine", url: newsFeedUrl };
const waven = { source: "WAVEN", url: "https://store.steampowered.com/feeds/news/app/2343650/?l=french" };
const wavenImage = "/assets/oeuvres/waven-jeu.webp";
export const newsSources = [
  { source: "DOFUS", url: "https://www.dofus.com/fr/rss/news.xml" },
  { source: "WAKFU", url: "https://www.wakfu.com/fr/mmorpg/rss.xml" },
  { source: "DOFUS Touch", url: "https://www.dofus-touch.com/fr/rss/news.xml" },
  waven,
  jeuxOnline
];
const cacheMs = 5 * 60 * 1000;
const retryMs = 60 * 1000;
const staleMs = 24 * 60 * 60 * 1000;
const fallbackImage = "/assets/oeuvres/wakfu-saison-5.webp";
const enDash = String.fromCodePoint(0x2013);
const emDash = String.fromCodePoint(0x2014);

const entities = {
  amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", rsquo: "’", lsquo: "‘",
  hellip: "…", laquo: "«", raquo: "»", ndash: enDash, mdash: emDash, euro: "€", oelig: "œ", ccedil: "ç",
  agrave: "à", acirc: "â", auml: "ä", eacute: "é", egrave: "è", ecirc: "ê", euml: "ë",
  icirc: "î", iuml: "ï", ocirc: "ô", ouml: "ö", ugrave: "ù", ucirc: "û", uuml: "ü"
};
function decodeEntities(value) {
  return value.replace(/&(#x[\da-f]+|#\d+|[a-z]+);/gi, (entity, code) => {
    if (code[0] !== "#") {
      const character = entities[code.toLowerCase()];
      if (typeof character !== "string") return entity;
      return /^[A-Z]/.test(code) ? character.toUpperCase() : character;
    }
    const point = code[1].toLowerCase() === "x" ? parseInt(code.slice(2), 16) : parseInt(code.slice(1), 10);
    return point > 0 && point <= 0x10ffff && !(point >= 0xd800 && point <= 0xdfff) ? String.fromCodePoint(point) : "";
  });
}

function field(item, tag) {
  const value = item.match(new RegExp(`<${tag}\\b[^>]*>([\\s\\S]*?)<\\/${tag}>`, "i"))?.[1] || "";
  return decodeEntities(value.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1"))
    .replace(/<\/?(?:strong|b|i|em|span|a)\b[^>]*>/gi, "")
    .replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
}

function normalizeText(value) {
  return value.replaceAll(enDash, "-").replaceAll(emDash, "-");
}

function safeUrl(value, image = false) {
  try {
    const url = new URL(value);
    const allowed = image ? url.hostname === "jolstatic.fr" : /^(?:[a-z0-9-]+\.)?jeuxonline\.info$/.test(url.hostname);
    return url.protocol === "https:" && !url.username && !url.password && !url.port && allowed ? url.href : "";
  } catch { return ""; }
}

// Les flux des MMO placent l'illustration dans la description, Steam et JeuxOnLine dans une enclosure.
export function parseNewsFeed(xml, now = Date.now(), feed = jeuxOnline, limit = 5) {
  if (!/<rss\b/i.test(xml) || !/<\/rss>\s*$/i.test(xml) || /<!DOCTYPE|<!ENTITY/i.test(xml)) throw new Error("news_invalid_feed");
  const seen = new Set();
  const items = [];
  const official = feed.url !== newsFeedUrl;
  const isWaven = feed.url === waven.url;
  const origin = new URL(feed.url).origin;
  for (const match of xml.matchAll(/<item\b[^>]*>([\s\S]*?)<\/item>/gi)) {
    const item = match[1];
    const title = normalizeText(field(item, "title"));
    const text = normalizeText(field(item, "description"));
    const link = field(item, "link");
    let href;
    if (isWaven) {
      if (!/^https:\/\/store\.steampowered\.com\/news\/app\/2343650\/view\/\d+\/?$/.test(link)) continue;
      href = link + "?l=french";
    } else {
      href = official ? (link.startsWith(origin + "/fr/") ? link : "") : safeUrl(link);
    }
    const date = Date.parse(field(item, "pubDate"));
    // JeuxOnLine complète les annonces officielles avec les séries et adaptations.
    if (!official && !/anim(?:ation|ée?s?)\b|\bsérie\b|\bfilm\b|\bwebtoon\b|\bmanga\b|welsh|shedar|lancedur|morshiken|bestiale|julith/i.test(`${title} ${text}`)) continue;
    if (!title || !href || !Number.isFinite(date) || date > now || seen.has(href)) continue;
    const enclosure = item.match(/<enclosure\b[^>]*\burl\s*=\s*(["'])(.*?)\1/i)?.[2] || "";
    const illustration = item.match(/<img\b[^>]*\bsrc=["'](https:\/\/static\.ankama\.com\/[^"']+)["']/i)?.[1];
    let image;
    if (isWaven) {
      image = enclosure.startsWith("https://clan.fastly.steamstatic.com/images/44049144/") ? decodeEntities(enclosure) : wavenImage;
    } else {
      image = official ? illustration && decodeEntities(illustration) : safeUrl(decodeEntities(enclosure), true);
    }
    seen.add(href);
    items.push({
      title: title.slice(0, 200),
      text: text.length > 240 ? `${text.slice(0, 237).trimEnd()}…` : text,
      href, date: new Date(date).toISOString(),
      kicker: isWaven ? "Ankama · Steam" : official ? "Ankama" : "Animation Ankama",
      image: image || fallbackImage,
      source: feed.source
    });
  }
  return items.sort((a, b) => b.date.localeCompare(a.date)).slice(0, limit);
}

function createSourceLoader(feed, fetchImpl, now, cacheDirectory, onPublications) {
  let cached = null;
  let pending = null;
  let retryAt = 0;
  const cacheFile = cacheDirectory && join(cacheDirectory, createHash("sha256").update(feed.url).digest("hex") + ".json");
  function readItems(xml, fromBackup = false) {
    // La sélection éditoriale de l'accueil ne doit pas limiter l'historique.
    const items = parseNewsFeed(xml, now(), feed, onPublications ? Infinity : 5);
    if (items.length && onPublications) {
      onPublications(items.map(({ href, title, source, date, text, kicker }) =>
        ({ kind: "article", href, title, source, date, text, kicker })), fromBackup);
    }
    return items.slice(0, 5);
  }
  let restored = false;
  const restore = async () => {
    if (restored || !cacheFile) return;
    restored = true;
    try {
      const saved = JSON.parse(await readFile(cacheFile, "utf8"));
      // Reparse the original RSS so cached data uses exactly the live feed's validation.
      if (!Number.isFinite(saved.fetchedAt) || saved.fetchedAt > now() || typeof saved.xml !== "string" || Buffer.byteLength(saved.xml) > 1_000_000) return;
      const items = readItems(saved.xml, true);
      if (now() - saved.fetchedAt >= staleMs) return;
      if (items.length) cached = { fetchedAt: saved.fetchedAt, payload: { items, updatedAt: new Date(saved.fetchedAt).toISOString(), stale: false } };
    } catch { /* Missing or invalid cache: try the live feed. */ }
  };
  const persist = async (xml, fetchedAt) => {
    if (!cacheFile) return;
    const temporary = cacheFile + "." + randomUUID() + ".tmp";
    try {
      await mkdir(cacheDirectory, { recursive: true });
      await writeFile(temporary, JSON.stringify({ xml, fetchedAt }), "utf8");
      await rename(temporary, cacheFile);
    } catch { /* A read-only disk must not prevent live news from working. */ }
    finally { await rm(temporary, { force: true }).catch(() => {}); }
  };
  const fallback = () => {
    if (cached && now() - cached.fetchedAt < staleMs) return { ...cached.payload, stale: true };
    throw new Error("news_unavailable");
  };
  return async function loadNews() {
    if (pending) return pending;
    pending = (async () => {
      await restore();
      if (cached && now() - cached.fetchedAt < cacheMs) return cached.payload;
      if (now() < retryAt) return fallback();
      try {
        const response = await fetchImpl(feed.url, {
          headers: { "user-agent": "Mozilla/5.0 (compatible; UniversKrosmoz/1.0)", accept: "application/rss+xml, application/xml" },
          redirect: "error",
          signal: AbortSignal.timeout(10_000)
        });
        if (!response.ok) throw new Error("news_upstream_failed");
        const xml = (await readLimitedResponseBody(response, 1_000_000)).toString("utf8");
        const items = readItems(xml);
        if (!items.length) throw new Error("news_empty_feed");
        const fetchedAt = now();
        const payload = { items, updatedAt: new Date(fetchedAt).toISOString(), stale: false };
        cached = { payload, fetchedAt };
        retryAt = 0;
        await persist(xml, fetchedAt);
        return payload;
      } catch {
        retryAt = now() + retryMs;
        return fallback();
      }
    })();
    try { return await pending; }
    finally { pending = null; }
  };
}

function selectNews(candidates) {
  const selected = [];
  const sources = new Set();
  const titles = new Set();
  candidates.sort((a, b) => b.date.localeCompare(a.date));
  for (const item of candidates) {
    const title = item.title.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
    if (sources.has(item.source) || titles.has(title)) continue;
    selected.push(item);
    titles.add(title);
    sources.add(item.source);
    if (selected.length === 5) break;
  }
  return selected;
}

export function createNewsFeedLoader({ fetchImpl = globalThis.fetch, now = Date.now, sources = newsSources, cacheDirectory = null, onPublications } = {}) {
  const loaders = sources.map(feed => createSourceLoader(feed, fetchImpl, now, cacheDirectory, onPublications));
  return async () => {
    const results = await Promise.allSettled(loaders.map(load => load()));
    const feeds = results.filter(result => result.status === "fulfilled").map(result => result.value);
    if (!feeds.length) throw new Error("news_unavailable");
    const items = selectNews(feeds.flatMap(feed => feed.items));
    return {
      items: items.map(item => item.image === wavenImage ? item : { ...item, image: newsImages.register(item.image) }),
      updatedAt: feeds.map(feed => feed.updatedAt).sort().at(-1),
      stale: feeds.some(feed => feed.stale)
    };
  };
}

export const newsCacheDirectory = process.env.NEWS_CACHE_DIR || join(process.cwd(), ".data", "news-feed");
export async function handleNewsImage(request, response, url, loadNews) {
  // Réinscrit les images après un redémarrage, même si le navigateur a gardé le JSON.
  try { await loadNews(); } catch { /* Le cache d'images ou le WebP de secours reste disponible. */ }
  await newsImages.respond(request, response, url.pathname);
}

export async function handleNewsFeed(request, response, loadNews) {
  try {
    sendJson(response, 200, await loadNews());
  } catch {
    sendJson(response, 502, { message: "Les actualités sont temporairement indisponibles." });
  }
}
