/*
  Site développé par phomsay pour zaki.
  Contact Discord : @phomsay671.
  Dev web : phomsay. Admin : sauci.
  Recherche et édition : Zaki & B.
*/

import { createReadStream, existsSync, statSync } from "node:fs";
import { extname, join, normalize } from "node:path";
import { createServer } from "node:http";

import { host, port, root } from "./lib/server/config.mjs";
import {
  createETag,
  getSecurityHeaders,
  getStaticCacheHeaders,
  isInsideRoot,
  isNotModifiedSince,
  mimeTypes,
  sendJson
} from "./lib/server/http.mjs";
import {
  createCompressionStream,
  isCompressible,
  pickEncoding
} from "./lib/server/compression.mjs";
import {
  cleanRouteFiles,
  cleanRouteRedirects,
  findQueryRedirect,
  findLegacyRedirect,
  findPrettyRedirect,
  getCanonicalRedirectSearch,
  getRobotsTagHeader,
  redirectPermanent,
  redirectWwwToCanonicalHost
} from "./lib/server/redirects.mjs";
import {
  handleKrosmozFightingAssetSave,
  handleSplashDleCatalog,
  handleSplashDleTodayImage
} from "./lib/server/splash.mjs";
import {
  handleContact,
  handleDleTarget,
  handleDleWins,
  handleYouTubeFeed,
  handleYouTubeThumb,
  handleKrosmozFightingProgress,
  handlePageLikeCounts,
  handlePageLikes,
  handleTrendingGet,
  handleTrendingVisit,
  setTrendingAvailable
} from "./lib/server/routes.mjs";
import { closeDatabase } from "./lib/server/storage.mjs";
import {
  closeTrending,
  initTrending,
  purgeTrendingData
} from "./lib/trending.mjs";
import { logger } from "./lib/server/logger.mjs";

async function serveStatic(request, response) {
  const url = new URL(request.url || "/", "http://localhost");
  const pathname = decodeURIComponent(url.pathname);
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

  if (!isInsideRoot(filePath) || !existsSync(filePath)) {
    response.writeHead(404, {
      "content-type": "text/plain; charset=utf-8",
      ...getSecurityHeaders("asset", request)
    });
    response.end("Not found");
    return;
  }

  const fileStat = statSync(filePath);
  if (!fileStat.isFile()) {
    response.writeHead(404, {
      "content-type": "text/plain; charset=utf-8",
      ...getSecurityHeaders("asset", request)
    });
    response.end("Not found");
    return;
  }

  const extension = extname(filePath).toLowerCase();
  const etag = createETag(fileStat);
  const lastModified = fileStat.mtime.toUTCString();
  const cacheHeaders = getStaticCacheHeaders(extension, request, url);
  const securityHeaders = getSecurityHeaders(extension === ".html" || extension === "" ? "html" : "asset", request);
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
    createReadStream(filePath).pipe(createCompressionStream(encoding)).pipe(response);
    return;
  }

  if (isCompressible(extension)) {
    headers.vary = "Accept-Encoding";
  }
  response.writeHead(200, headers);
  createReadStream(filePath).pipe(response);
}

const server = createServer(async (request, response) => {
  try {
    const url = new URL(request.url || "/", "http://localhost");

    if (redirectWwwToCanonicalHost(request, response, url)) {
      return;
    }

    if (request.method === "POST" && url.pathname === "/api/contact") {
      await handleContact(request, response);
      return;
    }

    if ((request.method === "GET" || request.method === "POST") && url.pathname === "/api/page-likes") {
      await handlePageLikes(request, response, url);
      return;
    }

    if (request.method === "POST" && url.pathname === "/api/page-like-counts") {
      await handlePageLikeCounts(request, response);
      return;
    }

    if ((request.method === "GET" || request.method === "POST") && url.pathname === "/api/dle-wins") {
      await handleDleWins(request, response, url);
      return;
    }

    if (request.method === "GET" && url.pathname === "/api/dle-target") {
      await handleDleTarget(request, response, url);
      return;
    }

    if ((request.method === "GET" || request.method === "POST") && url.pathname === "/api/krosmoz-fighting-progress") {
      await handleKrosmozFightingProgress(request, response, url);
      return;
    }

    if (url.pathname === "/api/splash-dle-today/image") {
      await handleSplashDleTodayImage(request, response);
      return;
    }

    if (url.pathname === "/api/splash-dle-catalog") {
      await handleSplashDleCatalog(request, response);
      return;
    }

    if (url.pathname === "/api/krosmoz-fighting-asset") {
      await handleKrosmozFightingAssetSave(request, response);
      return;
    }

    if (request.method === "POST" && url.pathname === "/api/trending/visit") {
      await handleTrendingVisit(request, response);
      return;
    }

    if (request.method === "GET" && url.pathname === "/api/youtube-feed") {
      await handleYouTubeFeed(request, response, url);
      return;
    }

    if (request.method === "GET" && url.pathname === "/api/youtube-thumb") {
      await handleYouTubeThumb(request, response, url);
      return;
    }

    if (request.method === "GET" && url.pathname === "/api/trending") {
      await handleTrendingGet(request, response, url);
      return;
    }

    if (request.method === "GET" || request.method === "HEAD") {
      await serveStatic(request, response);
      return;
    }

    response.writeHead(405, {
      "content-type": "text/plain; charset=utf-8",
      ...getSecurityHeaders("asset", request)
    });
    response.end("Method not allowed");
  } catch (error) {
    logger.error("Erreur HTTP inattendue.", {
      error,
      method: request.method,
      path: String(request.url || "/").split("?", 1)[0]
    });
    if (response.headersSent) {
      response.destroy();
    } else {
      sendJson(response, 500, { ok: false, message: "Erreur serveur." });
    }
  }
});

let isShuttingDown = false;

function shutdown(signal) {
  if (isShuttingDown) {
    return;
  }

  isShuttingDown = true;
  logger.info("Arrêt demandé, fermeture du serveur en cours.", { signal });

  const forceExitTimeout = setTimeout(() => {
    logger.error("Fermeture trop longue, arrêt forcé.");
    process.exit(1);
  }, 8_000);
  forceExitTimeout.unref();

  server.close((error) => {
    clearTimeout(forceExitTimeout);

    if (error) {
      logger.error("Erreur pendant la fermeture du serveur.", { error });
      process.exitCode = 1;
    }

    try {
      closeDatabase();
      closeTrending();
    } catch (databaseError) {
      logger.error("Erreur pendant la fermeture de la base des réactions.", { error: databaseError });
      process.exitCode = 1;
    }

    process.exit();
  });

  server.closeAllConnections?.();
}

process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));

try {
  await initTrending({ root });
  setTrendingAvailable(true);
  const trendingPurgeInterval = setInterval(() => {
    try {
      purgeTrendingData();
    } catch (purgeError) {
      logger.error("Purge des données de tendances impossible.", { error: purgeError });
    }
  }, 24 * 60 * 60 * 1000);
  trendingPurgeInterval.unref?.();
  logger.info("Tendances : moteur initialisé.");
} catch (trendingError) {
  logger.warn("Tendances indisponibles.", { reason: trendingError.message });
}

server.listen(port, host, () => {
  logger.info("Serveur démarré.", { host, port, url: `http://${host}:${port}` });
});
