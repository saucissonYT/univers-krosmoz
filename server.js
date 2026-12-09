/*
  Site développé par phomsay pour zaki.
  Contact Discord : @phomsay671.
  Dev web : phomsay. Admin : sauci.
  Recherche et édition : Zaki & B.
*/

import { createServer } from "node:http";
import { host, port, root } from "./lib/server/config.mjs";
import { sendJson } from "./lib/server/http.mjs";
import { redirectWwwToCanonicalHost } from "./lib/server/redirects.mjs";
import { serveStatic, sendErrorPage } from "./lib/server/static.mjs";
import {
  handleSplashDleCatalog,
  handleSplashDleTodayImage
} from "./lib/server/splash.mjs";
import {
  handleContact,
  handleDleTarget,
  handleDleWins,
  handleYouTubeFeed,
  handleYouTubeThumb,
  handlePageLikeCounts,
  handlePageLikes,
  handleTrendingGet,
  handleTrendingVisit,
  setTrendingAvailable
} from "./lib/server/routes.mjs";
import { closeDatabase, getDatabase } from "./lib/server/storage.mjs";
import { initializeRequiredDatabase } from "./lib/server/startup.mjs";
import {
  closeTrending,
  initTrending,
  purgeTrendingData
} from "./lib/trending.mjs";
import { rejectApiAbuse } from "./lib/server/api-abuse.mjs";
import { rejectUnsafeApiWrite } from "./lib/server/api-request.mjs";
import { logger } from "./lib/server/logger.mjs";
import { initializeLatestFiches } from "./lib/server/latest-fiches.mjs";
import { handleNewsFeed, handleNewsImage } from "./lib/server/news-feed.mjs";

await initializeRequiredDatabase({ getDatabase, closeDatabase, logger });
const latestFiches = await initializeLatestFiches({ root, database: await getDatabase() });

const server = createServer(async (request, response) => {
  try {
    const url = new URL(request.url || "/", "http://localhost");

    if (redirectWwwToCanonicalHost(request, response, url)) {
      return;
    }

    // Contrôles avant lecture du corps et avant toute ouverture/écriture en base.
    if (rejectUnsafeApiWrite(request, response, url)) return;
    if (rejectApiAbuse(request, response, url)) return;

    if (request.method === "GET" && url.pathname === "/api/latest-fiches") {
      sendJson(response, 200, { items: latestFiches });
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

    if (url.pathname === "/api/splash-dle-today/image") {
      await handleSplashDleTodayImage(request, response);
      return;
    }

    if (url.pathname === "/api/splash-dle-catalog") {
      await handleSplashDleCatalog(request, response);
      return;
    }

    if (request.method === "POST" && url.pathname === "/api/trending/visit") {
      await handleTrendingVisit(request, response);
      return;
    }

    if ((request.method === "GET" || request.method === "HEAD") && /^\/api\/news-images\/[a-f0-9]{64}\.webp$/.test(url.pathname)) {
      await handleNewsImage(request, response, url);
      return;
    }

    if (request.method === "GET" && url.pathname === "/api/news-feed") {
      await handleNewsFeed(request, response);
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

    sendErrorPage(request, response, 405);
  } catch (error) {
    logger.error("Erreur HTTP inattendue.", {
      error,
      method: request.method,
      path: String(request.url || "/").split("?", 1)[0]
    });
    if (response.headersSent) {
      response.destroy();
    } else if (String(request.url || "/").startsWith("/api/")) {
      sendJson(response, 500, { ok: false, message: "Erreur serveur." });
    } else {
      sendErrorPage(request, response, 500);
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
