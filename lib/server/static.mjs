import { hasWork, workCanonicalPath, renderWorkHtml, sendWorkHtml } from "./work-seo.mjs";
import { renderChronicleHtml } from "./chronicle-seo.mjs";
import { serveMediaFile } from "./media-range.mjs";
import { movedRepliqueFile } from "./replique-aliases.mjs";
import { createReadStream, existsSync, statSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
import { pipeline } from "node:stream/promises";

import { root } from "./config.mjs";
import { publishedFile, versionImages } from "./published-images.mjs";
import {
  createETag,
  getInlineCspHashes,
  getSecurityHeaders,
  getStaticCacheHeaders,
  isNotModifiedSince,
  mimeTypes
} from "./http.mjs";
import {
  compressBuffer,
  createCompressionStream,
  isCompressible,
  pickEncoding
} from "./compression.mjs";
import {
  cleanRouteFiles,
  cleanRouteRedirects,
  findQueryRedirect,
  findLegacyRedirect,
  findPrettyRedirect,
  getCanonicalRedirectSearch,
  getRobotsTagHeader,
  redirectPermanent
} from "./redirects.mjs";
import { isAllowedStaticFile, isLocalMapPath, isLocalMapRequest, isLocalStaticRequest, normalizeStaticPath } from "./static-access.mjs";

const localOnlyStaticPrefixes = [
  "/tools",
  "/tools/"
];

// Cet espace est réservé aux fichiers publics déjà autorisés pour la requête.
// Au plus 8 Mio de sources, plus leurs variantes gzip et Brotli à la demande.
// Un changement du fichier invalide aussi les empreintes des scripts/styles.
const maxSourceBytes = 8 * 1024 * 1024;
const maxFileBytes = 2 * 1024 * 1024;
const texts = new Map();
let sourceBytes = 0;

function forgetText(file) {
  sourceBytes -= texts.get(file).size;
  texts.delete(file);
}

function loadText(file, stat, html) {
  const version = [stat.ino, stat.mtimeMs, stat.ctimeMs, stat.size].join(":");
  const existing = texts.get(file);
  if (existing?.version === version) {
    texts.delete(file);
    texts.set(file, existing);
    return existing.ready;
  }
  if (existing) forgetText(file);
  // Les requêtes simultanées partagent la lecture et les compressions en cours.
  const entry = { version, size: stat.size };
  entry.ready = readFile(file).then((body) => ({
    body,
    hashes: html ? getInlineCspHashes(body.toString("utf8")) : undefined,
    variants: new Map()
  })).catch((error) => {
    if (texts.get(file) === entry) forgetText(file);
    throw error;
  });
  if (stat.size <= maxFileBytes) {
    while (sourceBytes + stat.size > maxSourceBytes || texts.size >= 256) {
      forgetText(texts.keys().next().value);
    }
    texts.set(file, entry);
    sourceBytes += stat.size;
  }
  return entry.ready;
}

function encodedBody(text, encoding) {
  if (!encoding) return text.body;
  if (!text.variants.has(encoding)) {
    text.variants.set(encoding, compressBuffer(encoding, text.body).catch((error) => {
      text.variants.delete(encoding);
      throw error;
    }));
  }
  return text.variants.get(encoding);
}

function isLocalOnlyStaticPath(pathname) {
  return (
    pathname.startsWith("/scripts/") && pathname.endsWith(".mjs") ||
    localOnlyStaticPrefixes.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`))
  );
}

const errorTitles = {
  400: "Requête invalide",
  403: "Accès refusé",
  404: "Page introuvable",
  405: "Méthode non autorisée",
  429: "Trop de requêtes",
  500: "Erreur serveur",
  502: "Service indisponible",
  503: "Service indisponible"
};

export function sendErrorPage(request, response, status) {
  const title = errorTitles[status] || "Erreur";
  const body = `<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>${status} - ${title} | Univers Krosmoz</title>
<style>
:root { color-scheme: dark; }
* { box-sizing: border-box; }
body {
  margin: 0;
  min-height: 100vh;
  padding: clamp(1.25rem, 4vw, 3rem);
  color: #fff7df;
  background: #05070b;
  font-family: Inter, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
}
body::before {
  content: "";
  position: fixed;
  inset: 0;
  z-index: -1;
  background: rgba(5, 7, 11, .48);
}
main {
  min-height: calc(100vh - clamp(1.25rem, 4vw, 3rem) * 2);
  display: flex;
  align-items: flex-end;
  justify-content: center;
  text-align: center;
}
.error-visual {
  position: fixed;
  inset: 0;
  z-index: -2;
  width: 100vw;
  height: 100vh;
  object-fit: cover;
  filter: none;
}
.back-link {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: 2.8rem;
  padding: .75rem 1.2rem;
  border: 1px solid rgba(201, 168, 76, .55);
  border-radius: 8px;
  color: #1a1208;
  background: #c9a84c;
  font-weight: 800;
  text-decoration: none;
  text-transform: uppercase;
}
.back-link:hover { background: #f0d477; }
</style>
</head>
<body>
<main>
  <img class="error-visual" src="/assets/necromonde.webp" alt="Necromonde" width="1200" height="675">
  <a class="back-link" href="/">Retour</a>
</main>
</body>
</html>`;

  response.writeHead(status, {
    "content-type": "text/html; charset=utf-8",
    "cache-control": "no-store",
    "x-robots-tag": "noindex, nofollow",
    ...getSecurityHeaders("html", request, getInlineCspHashes(body))
  });
  if (request.method === "HEAD") {
    response.end();
    return;
  }
  response.end(body);
}

function denyLocalOnlyStaticPath(request, response) {
  sendErrorPage(request, response, 404);
}

export async function serveStatic(request, response, shortLinks) {
  const url = new URL(request.url || "/", "http://localhost");
  let pathname;
  try {
    pathname = normalizeStaticPath(url.pathname);
  } catch {
    sendErrorPage(request, response, 400);
    return;
  }
  if (!pathname || (isLocalOnlyStaticPath(pathname.toLowerCase()) && !isLocalStaticRequest(request))) {
    denyLocalOnlyStaticPath(request, response);
    return;
  }
  if (isLocalMapPath(pathname)) {
    if (!isLocalMapRequest(request)) {
      denyLocalOnlyStaticPath(request, response);
      return;
    }
    if (["/cartes", "/cartes.html"].includes(pathname)) pathname = "/pages/cartes";
  }

  const oldWorkRoute = pathname.match(/^\/pages\/chronologies\/oeuvre\/([a-z0-9-]+)$/);
  if (oldWorkRoute && hasWork(oldWorkRoute[1])) {
    redirectPermanent(request, response, workCanonicalPath(oldWorkRoute[1]));
    return;
  }

  const redirectSearch = getCanonicalRedirectSearch(url.searchParams);
  const withRedirectSearch = (location) => {
    if (!redirectSearch) return location;
    const [pathAndSearch, fragment] = location.split("#");
    const [targetPath, targetSearch = ""] = pathAndSearch.split("?");
    const mergedParams = new URLSearchParams(targetSearch);
    const sourceParams = new URLSearchParams(redirectSearch);
    for (const [key, value] of sourceParams.entries()) {
      if (!mergedParams.has(key)) {
        mergedParams.append(key, value);
      }
    }
    const mergedSearch = mergedParams.toString();
    const path = mergedSearch ? `${targetPath}?${mergedSearch}` : targetPath;
    return fragment ? `${path}#${fragment}` : path;
  };
  const cleanRouteRedirect = cleanRouteRedirects.get(pathname);
  if (cleanRouteRedirect) {
    redirectPermanent(request, response, withRedirectSearch(cleanRouteRedirect));
    return;
  }

  const legacyRedirect = findLegacyRedirect(pathname);
  if (legacyRedirect) {
    redirectPermanent(request, response, withRedirectSearch(legacyRedirect));
    return;
  }

  const queryRedirect = findQueryRedirect(pathname, url.searchParams);
  if (queryRedirect) {
    redirectPermanent(request, response, queryRedirect);
    return;
  }

  const prettyRedirect = findPrettyRedirect(pathname);
  if (prettyRedirect) {
    redirectPermanent(request, response, withRedirectSearch(prettyRedirect));
    return;
  }

  const shortcut = shortLinks?.resolve(pathname);
  if (shortcut) {
    redirectPermanent(request, response, withRedirectSearch(shortcut));
    return;
  }

  const requested = pathname === "/" ? "/index.html" : pathname;
  const individualEntryRoute = pathname.match(/^\/(bestiaire|artefacts)\/([a-z0-9]+(?:-[a-z0-9]+)*)$/);
  const cleanRouteFile = cleanRouteFiles.get(pathname)
    || (individualEntryRoute ? cleanRouteFiles.get(`/${individualEntryRoute[1]}`) : null);
  const routePath = cleanRouteFile || (pathname.startsWith("/result:") || pathname.startsWith("/result/")
    ? "/pages/jeux/jeu-personnage.html"
    : requested);
  const directFilePath = normalize(join(root, routePath));
  const htmlFilePath = extname(routePath)
    ? directFilePath
    : normalize(join(root, `${routePath}.html`));
  // Les défis mémorisés peuvent encore pointer vers les noms d'origine des extraits.
  const filePath = existsSync(directFilePath) ? directFilePath : movedRepliqueFile(root, pathname) || htmlFilePath;

  if (!isAllowedStaticFile(filePath, request)) {
    sendErrorPage(request, response, 404);
    return;
  }

  const servedFile = publishedFile(filePath);
  const fileStat = statSync(servedFile);
  if (!fileStat.isFile()) {
    sendErrorPage(request, response, 404);
    return;
  }

  if (filePath === normalize(join(root, "pages/chronologies/oeuvre-detail.html")) && url.searchParams.has("work")) {
    const slug = (url.searchParams.get("work") || "").trim().toLowerCase();
    const html = renderWorkHtml(await readFile(servedFile, "utf8"), slug);
    if (!html) { sendErrorPage(request, response, 404); return; }
    return sendWorkHtml(request, response, versionImages(html));
  }

  const extension = extname(filePath).toLowerCase();
  const isHtml = extension === ".html" || extension === "";
  const html = isHtml ? await loadText(servedFile, fileStat, true) : null;
  if (html && pathname.startsWith("/pages/personnages/") && url.searchParams.has("chronique")) {
    const story = renderChronicleHtml(html.body.toString("utf8"), url.searchParams);
    if (story) return sendWorkHtml(request, response, versionImages(story));
  }
  const etag = createETag(fileStat);
  const lastModified = fileStat.mtime.toUTCString();
  const cacheHeaders = getStaticCacheHeaders(extension, request, url);
  if (isCompressible(extension)) cacheHeaders.vary = "Accept-Encoding";
  const securityHeaders = getSecurityHeaders(isHtml ? "html" : "asset", request, html?.hashes);
  const robotsTagHeader = isHtml ? getRobotsTagHeader(pathname, url.searchParams) : "";
  const seoHeaders = robotsTagHeader ? { "x-robots-tag": robotsTagHeader } : {};

  // Revalidation conditionnelle : 304 si le client possède déjà la version à jour.
  const validators = request.headers["if-none-match"]?.split(",").map(token => token.trim().replace(/^W\//, ""));
  if (validators?.includes("*") || validators?.includes(etag.replace(/^W\//, "")) || isNotModifiedSince(request, fileStat)) {
    response.writeHead(304, {
      etag,
      "last-modified": lastModified,
      ...securityHeaders,
      ...seoHeaders,
      ...cacheHeaders
    });
    response.end();
    return;
  }

  const headers = {
    ...securityHeaders,
    ...cacheHeaders,
    ...seoHeaders,
    "content-type": mimeTypes[extension] || "application/octet-stream",
    etag,
    "last-modified": lastModified
  };

  if ([".ogg", ".mp3", ".wav", ".m4a", ".mp4", ".webm"].includes(extension)) {
    serveMediaFile(request, response, filePath, fileStat, headers);
    return;
  }

  const encoding = pickEncoding(request, extension, fileStat.size);
  if (encoding) headers["content-encoding"] = encoding;
  if (request.method === "HEAD") {
    response.writeHead(200, headers);
    response.end();
    return;
  }

  if (html || (encoding && fileStat.size <= maxFileBytes)) {
    const text = html || await loadText(servedFile, fileStat, false);
    const body = await encodedBody(text, encoding);
    response.writeHead(200, headers);
    response.end(body);
    return;
  }

  response.writeHead(200, headers);
  const source = createReadStream(servedFile);
  try {
    if (encoding) await pipeline(source, createCompressionStream(encoding), response);
    else await pipeline(source, response);
  } catch (error) {
    // Changer de page peut annuler le téléchargement d'une image en cours.
    if (!response.destroyed || error.code !== "ERR_STREAM_PREMATURE_CLOSE") throw error;
  }
}
