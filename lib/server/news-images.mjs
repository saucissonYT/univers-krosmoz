import { createHash } from "node:crypto";
import sharp from "sharp";
import { getSecurityHeaders } from "./http.mjs";
import { readLimitedResponseBody } from "./routes.mjs";

export const newsImageFallback = "/assets/oeuvres/wakfu-saison-5.webp";
const prefix = "/api/news-images/";
const lifetime = 24 * 60 * 60 * 1000;
const imageHosts = new Set(["jolstatic.fr", "static.ankama.com", "clan.fastly.steamstatic.com"]);

// Seules les images inscrites par le flux sont accessibles : pas de proxy d'URL libre.
export function createNewsImageStore({ fetchImpl = globalThis.fetch, now = Date.now, capacity = 64 } = {}) {
  const entries = new Map();
  function register(source) {
    let url;
    try { url = new URL(source); } catch { return newsImageFallback; }
    if (url.protocol !== "https:" || !imageHosts.has(url.hostname) || url.username || url.password || url.port) return newsImageFallback;
    const key = createHash("sha256").update(url.href).digest("hex") + ".webp";
    const existing = entries.get(key);
    entries.delete(key);
    entries.set(key, existing || { source: url.href, expiresAt: 0, retryAt: 0, body: null, pending: null });
    while (entries.size > capacity) entries.delete(entries.keys().next().value);
    return prefix + key;
  }
  async function get(key) {
    const entry = entries.get(key);
    if (!entry) return null;
    if (entry.body && now() < entry.expiresAt) return entry.body;
    if (entry.pending) return entry.pending;
    if (now() < entry.retryAt) return entry.body;
    entry.pending = (async () => {
      try {
        const response = await fetchImpl(entry.source, {
          redirect: "error", signal: AbortSignal.timeout(10_000),
          headers: { accept: "image/*", "user-agent": "UniversKrosmoz/1.0" }
        });
        if (!response.ok) throw new Error("news_image_unavailable");
        const input = await readLimitedResponseBody(response, 5_000_000);
        entry.body = await sharp(input, { limitInputPixels: 16_000_000 })
          .rotate().resize({ width: 1280, height: 720, fit: "inside", withoutEnlargement: true })
          .webp({ quality: 82, effort: 4 }).toBuffer();
        entry.expiresAt = now() + lifetime;
        entry.retryAt = 0;
      } catch {
        entry.retryAt = now() + 60_000;
      }
      return entry.body;
    })();
    try { return await entry.pending; }
    finally { entry.pending = null; }
  }
  async function respond(request, response, pathname) {
    const key = pathname.startsWith(prefix) ? pathname.slice(prefix.length) : "";
    const body = await get(key);
    if (!body) {
      response.writeHead(302, { ...getSecurityHeaders("image", request), location: newsImageFallback, "cache-control": "no-store" });
      response.end();
      return;
    }
    const etag = '"' + createHash("sha256").update(body).digest("hex") + '"';
    const headers = { ...getSecurityHeaders("image", request), "content-type": "image/webp", "cache-control": "public, max-age=86400", etag };
    if (request.headers["if-none-match"] === etag) {
      response.writeHead(304, headers);
      response.end();
      return;
    }
    response.writeHead(200, { ...headers, "content-length": body.length });
    response.end(request.method === "HEAD" ? undefined : body);
  }
  return { register, get, respond };
}

export const newsImages = createNewsImageStore();
