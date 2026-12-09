import { sendJson } from "./http.mjs";
import { readLimitedResponseBody } from "./routes.mjs";
import { newsImages } from "./news-images.mjs";

export const newsFeedUrl = "https://ankama.jeuxonline.info/rss/actualites/rss.xml";
const cacheMs = 5 * 60 * 1000;
const retryMs = 60 * 1000;
const staleMs = 24 * 60 * 60 * 1000;
const fallbackImage = "/assets/oeuvres/wakfu-saison-5.webp";

function decodeEntities(value) {
  return value.replace(/&(#x[\da-f]+|#\d+|amp|lt|gt|quot|apos|nbsp);/gi, (entity, code) => {
    if (code[0] !== "#") return { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " }[code.toLowerCase()];
    const point = code[1].toLowerCase() === "x" ? parseInt(code.slice(2), 16) : parseInt(code.slice(1), 10);
    return point > 0 && point <= 0x10ffff && !(point >= 0xd800 && point <= 0xdfff) ? String.fromCodePoint(point) : "";
  });
}

function field(item, tag) {
  const value = item.match(new RegExp(`<${tag}\\b[^>]*>([\\s\\S]*?)<\\/${tag}>`, "i"))?.[1] || "";
  return decodeEntities(value.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")).replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
}

function safeUrl(value, image = false) {
  try {
    const url = new URL(value);
    const allowed = image ? url.hostname === "jolstatic.fr" : /^(?:[a-z0-9-]+\.)?jeuxonline\.info$/.test(url.hostname);
    return url.protocol === "https:" && !url.username && !url.password && !url.port && allowed ? url.href : "";
  } catch { return ""; }
}

// Lecture du format RSS 2.0 de JeuxOnLine, sans résolution de DTD ni d'entités externes.
export function parseNewsFeed(xml, now = Date.now()) {
  if (!/<rss\b/i.test(xml) || !/<\/rss>\s*$/i.test(xml) || /<!DOCTYPE|<!ENTITY/i.test(xml)) throw new Error("news_invalid_feed");
  const seen = new Set();
  const items = [];
  for (const match of xml.matchAll(/<item\b[^>]*>([\s\S]*?)<\/item>/gi)) {
    const item = match[1];
    const title = field(item, "title");
    const text = field(item, "description");
    const href = safeUrl(field(item, "link"));
    const date = Date.parse(field(item, "pubDate"));
    // Conserve l'animation et ses adaptations, sans remplir l'onglet de mises à jour des MMO.
    if (!/anim(?:ation|ée?s?)\b|\bsérie\b|\bfilm\b|\bwebtoon\b|\bmanga\b|welsh|shedar|lancedur|morshiken|bestiale|julith/i.test(`${title} ${text}`)) continue;
    if (!title || !href || !Number.isFinite(date) || date > now || seen.has(href)) continue;
    const enclosure = item.match(/<enclosure\b[^>]*\burl\s*=\s*(["'])(.*?)\1/i)?.[2] || "";
    seen.add(href);
    items.push({
      title: title.slice(0, 200),
      text: text.length > 240 ? `${text.slice(0, 237).trimEnd()}…` : text,
      href, date: new Date(date).toISOString(),
      kicker: "Animation Ankama",
      image: safeUrl(decodeEntities(enclosure), true) || fallbackImage,
      source: "JeuxOnLine"
    });
  }
  return items.sort((a, b) => b.date.localeCompare(a.date)).slice(0, 5);
}

export function createNewsFeedLoader({ fetchImpl = globalThis.fetch, now = Date.now } = {}) {
  let cached = null;
  let pending = null;
  let retryAt = 0;
  const fallback = () => {
    if (cached && now() - cached.fetchedAt < staleMs) return { ...cached.payload, stale: true };
    throw new Error("news_unavailable");
  };
  return async function loadNews() {
    if (cached && now() - cached.fetchedAt < cacheMs) return cached.payload;
    if (pending) return pending;
    if (now() < retryAt) return fallback();
    pending = (async () => {
      try {
        const response = await fetchImpl(newsFeedUrl, {
          headers: { "user-agent": "Mozilla/5.0 (compatible; UniversKrosmoz/1.0)", accept: "application/rss+xml, application/xml" },
          redirect: "error",
          signal: AbortSignal.timeout(10_000)
        });
        if (!response.ok) throw new Error("news_upstream_failed");
        const xml = (await readLimitedResponseBody(response, 1_000_000)).toString("utf8");
        const items = parseNewsFeed(xml, now()).map(item => ({ ...item, image: newsImages.register(item.image) }));
        if (!items.length) throw new Error("news_empty_feed");
        const fetchedAt = now();
        const payload = { items, updatedAt: new Date(fetchedAt).toISOString(), stale: false };
        cached = { payload, fetchedAt };
        retryAt = 0;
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

const loadNews = createNewsFeedLoader();
export async function handleNewsImage(request, response, url) {
  // Réinscrit les images après un redémarrage, même si le navigateur a gardé le JSON.
  try { await loadNews(); } catch { /* Le cache d'images ou le WebP de secours reste disponible. */ }
  await newsImages.respond(request, response, url.pathname);
}

export async function handleNewsFeed(request, response) {
  try {
    sendJson(response, 200, await loadNews());
  } catch {
    sendJson(response, 502, { message: "Les actualités sont temporairement indisponibles." });
  }
}
