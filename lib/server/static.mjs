import { hasWork, workCanonicalPath, renderWorkHtml, sendWorkHtml } from "./work-seo.mjs";
import { createReadStream, existsSync, statSync, readFileSync } from "node:fs";
import { extname, join, normalize } from "node:path";

import { root } from "./config.mjs";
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
import { isAllowedStaticFile, isLocalStaticRequest, normalizeStaticPath } from "./static-access.mjs";

const localOnlyStaticPaths = new Set([
  "/krosmoz-fighting-cadrage",
  "/krosmoz-fighting-cadrage.html",
  "/krosmoz-fighting-cadrage-2",
  "/krosmoz-fighting-cadrage-2.html",
  "/pages/jeux/krosmoz-fighting-cadrage",
  "/pages/jeux/krosmoz-fighting-cadrage.html",
  "/pages/jeux/krosmoz-fighting-cadrage-2",
  "/pages/jeux/krosmoz-fighting-cadrage-2.html",
  "/scripts/krosmoz-fighting/cadrage.js",
  "/scripts/krosmoz-fighting/cadrage-2.js",
  "/styles/jeux/krosmoz-fighting-cadrage.css",
  "/styles/jeux/krosmoz-fighting-cadrage-2.css"
]);

const localOnlyStaticPrefixes = [
  "/tools",
  "/tools/"
];

function isLocalOnlyStaticPath(pathname) {
  return (
    localOnlyStaticPaths.has(pathname) ||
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

export async function serveStatic(request, response) {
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

  const oldWorkRoute = pathname.match(/^\/pages\/chronologies\/oeuvre\/([a-z0-9-]+)$/);
  if (oldWorkRoute && hasWork(oldWorkRoute[1])) {
    redirectPermanent(request, response, workCanonicalPath(oldWorkRoute[1]));
    return;
  }

  const redirectSearch = getCanonicalRedirectSearch(url.searchParams);
  const withRedirectSearch = (location) => {
    if (!redirectSearch) return location;
    const [targetPath, targetSearch = ""] = location.split("?");
    const mergedParams = new URLSearchParams(targetSearch);
    const sourceParams = new URLSearchParams(redirectSearch);
    for (const [key, value] of sourceParams.entries()) {
      if (!mergedParams.has(key)) {
        mergedParams.append(key, value);
      }
    }
    const mergedSearch = mergedParams.toString();
    return mergedSearch ? `${targetPath}?${mergedSearch}` : targetPath;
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

  const prettyRedirect = findPrettyRedirect(pathname);
  if (prettyRedirect) {
    redirectPermanent(request, response, withRedirectSearch(prettyRedirect));
    return;
  }

  const queryRedirect = findQueryRedirect(pathname, url.searchParams);
  if (queryRedirect) {
    redirectPermanent(request, response, queryRedirect);
    return;
  }

  const requested = pathname === "/" ? "/index.html" : pathname;
  const cleanRouteFile = cleanRouteFiles.get(pathname);
  const routePath = cleanRouteFile || (pathname.startsWith("/result:") || pathname.startsWith("/result/")
    ? "/pages/jeux/jeu-personnage.html"
    : requested);
  const directFilePath = normalize(join(root, routePath));
  const htmlFilePath = extname(routePath)
    ? directFilePath
    : normalize(join(root, `${routePath}.html`));
  const filePath = existsSync(directFilePath) ? directFilePath : htmlFilePath;

  if (!isAllowedStaticFile(filePath, request)) {
    sendErrorPage(request, response, 404);
    return;
  }

  const fileStat = statSync(filePath);
  if (!fileStat.isFile()) {
    sendErrorPage(request, response, 404);
    return;
  }

  if (filePath === normalize(join(root, "pages/chronologies/oeuvre-detail.html")) && url.searchParams.has("work")) {
    const slug = (url.searchParams.get("work") || "").trim().toLowerCase();
    const html = renderWorkHtml(readFileSync(filePath, "utf8"), slug);
    if (!html) { sendErrorPage(request, response, 404); return; }
    sendWorkHtml(request, response, html);
    return;
  }

  const extension = extname(filePath).toLowerCase();
  const htmlBody = extension === ".html" || extension === "" ? readFileSync(filePath) : null;
  const etag = createETag(fileStat);
  const lastModified = fileStat.mtime.toUTCString();
  const cacheHeaders = getStaticCacheHeaders(extension, request, url);
  const securityHeaders = getSecurityHeaders(
    htmlBody ? "html" : "asset",
    request,
    htmlBody ? getInlineCspHashes(htmlBody.toString("utf8")) : undefined
  );
  const robotsTagHeader = extension === ".html" || extension === "" ? getRobotsTagHeader(pathname, url.searchParams) : "";
  const seoHeaders = robotsTagHeader ? { "x-robots-tag": robotsTagHeader } : {};

  // Revalidation conditionnelle : 304 si le client possède déjà la version à jour.
  if (request.headers["if-none-match"] === etag || isNotModifiedSince(request, fileStat)) {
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

  if (request.method === "HEAD") {
    response.writeHead(200, headers);
    response.end();
    return;
  }

  const encoding = pickEncoding(request, extension);
  if (encoding) {
    headers["content-encoding"] = encoding;
    headers.vary = "Accept-Encoding";
    response.writeHead(200, headers);
    if (htmlBody) response.end(compressBuffer(encoding, htmlBody));
    else createReadStream(filePath).pipe(createCompressionStream(encoding)).pipe(response);
    return;
  }

  if (isCompressible(extension)) {
    headers.vary = "Accept-Encoding";
  }
  response.writeHead(200, headers);
  if (htmlBody) response.end(htmlBody);
  else createReadStream(filePath).pipe(response);
}
