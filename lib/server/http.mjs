import { existsSync, statSync } from "node:fs";
import { publicJson } from "./published-images.mjs";
import { createHash } from "node:crypto";
import { isIP } from "node:net";
import { isAbsolute, join, normalize, relative } from "node:path";

import { root, trustProxy } from "./config.mjs";
import { compressBuffer, pickEncoding } from "./compression.mjs";
import { isLocalStaticRequest } from "./static-access.mjs";

export const mimeTypes = {
  "": "text/html; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".csv": "text/csv; charset=utf-8",
  ".xml": "application/xml; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".jfif": "image/jpeg",
  ".mp4": "video/mp4",
  ".ogg": "audio/ogg",
  ".mp3": "audio/mpeg",
  ".wav": "audio/wav",
  ".m4a": "audio/mp4",
  ".webp": "image/webp",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
  ".woff": "font/woff",
  ".ttf": "font/ttf",
  ".otf": "font/otf",
  ".eot": "application/vnd.ms-fontobject"
};

export const longCacheExtensions = new Set([
  ".png",
  ".jpg",
  ".jpeg",
  ".webp",
  ".mp4",
  ".ogg",
  ".mp3",
  ".wav",
  ".webm",
  ".json",
  ".svg",
  ".ico",
  ".woff2",
  ".woff",
  ".ttf",
  ".otf",
  ".eot"
]);

export const shortCacheExtensions = new Set([".css", ".js"]);

// Styles injectés par site-common.js et global-search.js. Ils restent autorisés
// par empreinte exacte sans réactiver unsafe-inline pour les éléments <style>.
const trustedDynamicStyleHashes = [
  "'sha256-LaqHV6g0aF85sIZ7LRXJPf4t1fQ+PJx65hg3cORiiWw='",
  "'sha256-TaCCZq37gBUK5SVamF350NtJR9R3YVtwHOd+znje+h8='",
  "'sha256-McW2n1RLdCA/b0eZ3OYHpliD8RiIo3fn9v1reHpehYs='"
];

export function isLocalPreviewRequest(request) {
  return isLocalStaticRequest(request);
}

export function getInlineCspHashes(html) {
  const source = String(html || "");
  // Le parseur HTML normalise CRLF/CR en LF avant l'évaluation CSP.
  const hash = (content) => `'sha256-${createHash("sha256").update(content.replace(/\r\n?/g, "\n")).digest("base64")}'`;
  const scriptHashes = [];
  const styleHashes = [];
  for (const match of source.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) {
    if (!/\bsrc\s*=/i.test(match[1])) scriptHashes.push(hash(match[2]));
  }
  for (const match of source.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)) {
    styleHashes.push(hash(match[1]));
  }
  return {
    scriptHashes: [...new Set(scriptHashes)],
    styleHashes: [...new Set(styleHashes)]
  };
}

export function getSecurityHeaders(responseType, request, { scriptHashes = [], styleHashes = [] } = {}) {
  const isLocal = request && isLocalPreviewRequest(request);
  const headers = {};

  // Appliqués à toutes les réponses.
  headers["x-content-type-options"] = "nosniff";
  headers["referrer-policy"] = "strict-origin-when-cross-origin";

  if (responseType === "html") {
    headers["x-frame-options"] = "DENY";
    headers["content-security-policy"] = [
      "default-src 'self'",
      ["script-src 'self'", ...scriptHashes, "https://www.googletagmanager.com", "https://www.google-analytics.com"].join(" "),
      "style-src 'self'",
      ["style-src-elem 'self'", ...trustedDynamicStyleHashes, ...styleHashes].join(" "),
      "style-src-attr 'unsafe-inline'",
      "img-src 'self' data: blob: https://www.google-analytics.com https://i.ytimg.com https://jolstatic.fr",
      "frame-src 'self' https://www.youtube.com https://youtube.com https://www.youtube-nocookie.com",
      "font-src 'self'",
      "connect-src 'self' https://www.google-analytics.com https://region1.google-analytics.com https://api.resend.com",
      "frame-ancestors 'none'",
      "base-uri 'self'",
      "form-action 'self'"
    ].join("; ");
    headers["permissions-policy"] = "camera=(), microphone=(), geolocation=()";
  }

  if (!isLocal) {
    headers["strict-transport-security"] = "max-age=31536000; includeSubDomains; preload";
  }

  return headers;
}

export function getStaticCacheHeaders(extension, request, url = null) {
  if (request && isLocalPreviewRequest(request)) {
    return {
      "cache-control": "no-store, no-cache, must-revalidate, proxy-revalidate",
      pragma: "no-cache",
      expires: "0"
    };
  }

  if (longCacheExtensions.has(extension)) {
    // Ces fichiers peuvent être remplacés sur place, y compris sous une URL ?v=.
    // Les conserver en cache, mais vérifier leur validité avant chaque réutilisation.
    return {
      "cache-control": "public, no-cache"
    };
  }

  if (shortCacheExtensions.has(extension)) {
    // Les ressources versionnées par ?v=… ont une adresse stable : cache
    // immuable d'un an. Les autres gardent une revalidation courte afin de
    // ne jamais servir une version périmée.
    if (url && /\?v=/.test(url.search || "")) {
      return {
        "cache-control": "public, max-age=31536000, immutable"
      };
    }
    return {
      "cache-control": "public, max-age=3600, stale-while-revalidate=86400"
    };
  }

  if (extension === "" || extension === ".html") {
    return {
      "cache-control": "no-cache"
    };
  }

  return {
    "cache-control": "no-store"
  };
}

export function createETag(stat) {
  return `W/"${stat.size.toString(16)}-${Math.floor(stat.mtimeMs).toString(16)}"`;
}

export function isNotModifiedSince(request, stat) {
  // If-None-Match a priorité sur If-Modified-Since (RFC 7232).
  if (request.headers["if-none-match"]) {
    return false;
  }
  const ims = request.headers["if-modified-since"];
  if (!ims) {
    return false;
  }
  const since = Date.parse(ims);
  return Number.isFinite(since) && Math.floor(stat.mtimeMs / 1000) * 1000 <= since;
}

export function sendJson(response, status, payload) {
  const body = Buffer.from(publicJson(payload));
  const encoding = pickEncoding(response.req, ".json", body.length);
  const headers = {
    "content-type": "application/json; charset=utf-8",
    "cache-control": "no-store",
    vary: "Accept-Encoding",
    ...getSecurityHeaders("json", response.req)
  };

  if (encoding) {
    headers["content-encoding"] = encoding;
    response.writeHead(status, headers);
    return compressBuffer(encoding, body).then(
      (compressed) => response.end(compressed),
      (error) => response.destroy(error)
    );
  }

  response.writeHead(status, headers);
  response.end(body);
}

export function isInsideRoot(filePath) {
  const relativePath = relative(root, filePath);
  return relativePath === "" || (!relativePath.startsWith("..") && !isAbsolute(relativePath));
}

export function readBody(request, maxLength = 32_000) {
  return new Promise((resolveBody, reject) => {
    let body = "";
    request.setEncoding("utf8");
    request.on("data", (chunk) => {
      body += chunk;
      if (body.length > maxLength) {
        reject(new Error("payload_too_large"));
        request.destroy();
      }
    });
    request.on("end", () => resolveBody(body));
    request.on("error", reject);
  });
}

export function cleanText(value, maxLength) {
  return String(value || "").replace(/\s+/g, " ").trim().slice(0, maxLength);
}

export function getIp(request) {
  const fallback = String(request.socket?.remoteAddress || "unknown");
  if (!trustProxy) return fallback;

  // Le proxy de confiance peut ajouter l'adresse réelle à droite de la chaîne.
  // Ne jamais accepter une adresse arbitraire placée en tête par le client.
  const forwarded = String(
    Array.isArray(request.headers["x-forwarded-for"])
      ? request.headers["x-forwarded-for"].join(",")
      : request.headers["x-forwarded-for"] || ""
  );
  const candidates = forwarded.split(",").map((value) => value.trim()).reverse();
  return candidates.find((candidate) => isIP(candidate)) || fallback;
}

export function getParisDayKey(date = new Date()) {
  const parts = new Intl.DateTimeFormat("fr-FR", {
    timeZone: "Europe/Paris",
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  }).formatToParts(date);
  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return `${values.year}-${values.month}-${values.day}`;
}

export function cleanVoterId(value) {
  const voterId = String(value || "").trim();
  return /^[a-z0-9._:-]{16,160}$/i.test(voterId) ? voterId : "";
}

export function cleanDleGameKey(value) {
  const game = String(value || "").trim().toLowerCase();
  return ["classique", "citation", "splash", "quiz-dle"].includes(game) ? game : "";
}

export function cleanDleTarget(value) {
  return String(value || "").trim().toLowerCase().replace(/[^a-z0-9-]/g, "").slice(0, 80);
}

export function getVoterHash(page, voterId) {
  return createHash("sha256").update(`${page}:${voterId}`).digest("hex");
}

export function getDleVoterHash(game, day, voterId) {
  return createHash("sha256").update(`${game}:${day}:${voterId}`).digest("hex");
}

export function getTrendVisitorHash(pageKey, visitorId) {
  return createHash("sha256").update(`${pageKey}:${visitorId}`).digest("hex");
}

export function cleanTrendVisitorId(value) {
  const visitorId = String(value || "").trim();
  return /^[a-z0-9._:-]{16,160}$/i.test(visitorId) ? visitorId : "";
}

export function cleanPageKey(value) {
  const page = String(value || "")
    .trim()
    .replace(/\\/g, "/")
    .replace(/\.html$/i, "")
    .replace(/\/+$/g, "");

  if (!/^\/pages\/(?:personnages|regions|groupes|chronologies\/oeuvre)\/[a-z0-9-]+(?:-biographie)?$/i.test(page)) {
    return "";
  }

  if (/\/(?:personnages|regions|groupes)$/i.test(page)) {
    return "";
  }

  return page.toLowerCase();
}

export function getPageFilePath(page) {
  return normalize(join(root, `${page}.html`));
}

// Le hub d'une œuvre est un template unique (oeuvre-detail.html) servi avec ?work=<slug> :
// la clé de like reste propre (/pages/chronologies/oeuvre/<slug>) mais le fichier n'existe pas tel quel.
export const workHubTemplateFile = normalize(join(root, "pages/chronologies/oeuvre-detail.html"));

export function pageExists(page) {
  if (/^\/pages\/chronologies\/oeuvre\/[a-z0-9-]+$/i.test(page)) {
    return isInsideRoot(workHubTemplateFile) && existsSync(workHubTemplateFile) && statSync(workHubTemplateFile).isFile();
  }

  const filePath = getPageFilePath(page);
  return isInsideRoot(filePath) && existsSync(filePath) && statSync(filePath).isFile();
}
