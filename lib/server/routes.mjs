import {
  contactTo,
  resendApiKey,
  resendFrom
} from "./config.mjs";
import {
  cleanDleGameKey,
  cleanDleTarget,
  cleanPageKey,
  cleanText,
  cleanTrendVisitorId,
  cleanVoterId,
  getDleVoterHash,
  getIp,
  getKrosmozFightingPlayerHash,
  getParisDayKey,
  getTrendVisitorHash,
  getVoterHash,
  pageExists,
  readBody,
  sendJson
} from "./http.mjs";
import {
  isContactRateLimited,
  isDleWinRateLimited,
  isKrosmozFightingProgressRateLimited,
  isPageLikeRateLimited
} from "./rate-limit.mjs";
import {
  getKrosmozFightingProgress,
  getDatabase,
  getDleWinCount,
  getPageLikeCount,
  getPageLikeCounts,
  getPageLikeStatus,
  recordDleWin,
  resolveDleTarget,
  saveKrosmozFightingProgress,
  setPageLike
} from "./storage.mjs";
import {
  getTrendingContent,
  recordTrendVisit,
  resolveTrendPageKey
} from "../trending.mjs";

let trendingAvailable = false;

export function setTrendingAvailable(available) {
  trendingAvailable = available;
}

export async function handleContact(request, response) {
  if (!resendApiKey) {
    sendJson(response, 500, { ok: false, message: "Le formulaire n'est pas encore configuré." });
    return;
  }

  const ip = getIp(request);
  if (isContactRateLimited(ip)) {
    sendJson(response, 429, { ok: false, message: "Trop d'envois rapprochés. Réessaie un peu plus tard." });
    return;
  }

  let payload;
  try {
    payload = JSON.parse(await readBody(request));
  } catch {
    sendJson(response, 400, { ok: false, message: "Message invalide." });
    return;
  }

  const name = cleanText(payload.name, 80);
  const subject = cleanText(payload.subject, 120);
  const message = cleanText(payload.message, 4000);
  const page = cleanText(payload.page, 500);

  if (!name || !subject || message.length < 10) {
    sendJson(response, 400, { ok: false, message: "Vérifie les champs du formulaire." });
    return;
  }

  const emailText = [
    `Nom ou pseudo : ${name}`,
    `Sujet : ${subject}`,
    `Page : ${page || "Non renseignée"}`,
    `IP : ${ip}`,
    "",
    "Message :",
    message
  ].join("\n");

  const resendAbort = AbortSignal.timeout(10_000);
  const resendResponse = await fetch("https://api.resend.com/emails", {
    method: "POST",
    signal: resendAbort,
    headers: {
      authorization: `Bearer ${resendApiKey}`,
      "content-type": "application/json"
    },
    body: JSON.stringify({
      from: resendFrom,
      to: [contactTo],
      subject: `[Univers Krosmoz] ${subject}`,
      text: emailText
    })
  });

  if (!resendResponse.ok) {
    sendJson(response, 502, { ok: false, message: "Impossible d'envoyer le message pour le moment." });
    return;
  }

  sendJson(response, 200, { ok: true, message: "Message envoyé. Merci pour ton retour." });
}

export async function handlePageLikes(request, response, url) {
  const database = await getDatabase();

  if (request.method === "GET") {
    const page = cleanPageKey(url.searchParams.get("page"));
    if (!page) {
      sendJson(response, 400, { ok: false, message: "Page invalide." });
      return;
    }
    if (!pageExists(page)) {
      sendJson(response, 404, { ok: false, message: "Page introuvable." });
      return;
    }

    const voterId = cleanVoterId(url.searchParams.get("voterId"));
    const voterHash = voterId ? getVoterHash(page, voterId) : "";
    sendJson(response, 200, {
      ok: true,
      count: getPageLikeCount(database, page),
      status: getPageLikeStatus(database, page, voterHash)
    });
    return;
  }

  if (request.method !== "POST") {
    response.writeHead(405, { "content-type": "text/plain; charset=utf-8" });
    response.end("Method not allowed");
    return;
  }

  let payload;
  try {
    payload = JSON.parse(await readBody(request, 4_000));
  } catch {
    sendJson(response, 400, { ok: false, message: "Vote invalide." });
    return;
  }

  const page = cleanPageKey(payload.page);
  const voterId = cleanVoterId(payload.voterId);
  const action = payload.action === "unlike" ? "unlike" : "like";

  if (!page || !voterId) {
    sendJson(response, 400, { ok: false, message: "Vote invalide." });
    return;
  }
  if (!pageExists(page)) {
    sendJson(response, 404, { ok: false, message: "Page introuvable." });
    return;
  }

  const voterHash = getVoterHash(page, voterId);
  if (isPageLikeRateLimited(`${getIp(request)}:${page}:${voterHash}`)) {
    sendJson(response, 429, {
      ok: false,
      message: "Trop d'actions rapprochées sur cette page. Réessaie dans quelques secondes.",
      count: getPageLikeCount(database, page),
      status: getPageLikeStatus(database, page, voterHash)
    });
    return;
  }

  const entry = setPageLike(database, page, voterHash, action);
  sendJson(response, 200, {
    ok: true,
    count: entry.count,
    status: entry.status
  });
}

function cleanPageLikeBatch(value) {
  if (!Array.isArray(value)) {
    return [];
  }

  return [...new Set(value.map(cleanPageKey).filter(Boolean))]
    .filter(pageExists)
    .slice(0, 500);
}

export async function handlePageLikeCounts(request, response) {
  if (request.method !== "POST") {
    response.writeHead(405, { "content-type": "text/plain; charset=utf-8" });
    response.end("Method not allowed");
    return;
  }

  let payload;
  try {
    payload = JSON.parse(await readBody(request, 24_000));
  } catch {
    sendJson(response, 400, { ok: false, message: "Liste invalide." });
    return;
  }

  const pages = cleanPageLikeBatch(payload.pages);
  if (!pages.length) {
    sendJson(response, 200, { ok: true, counts: {} });
    return;
  }

  const database = await getDatabase();
  sendJson(response, 200, {
    ok: true,
    counts: getPageLikeCounts(database, pages)
  });
}

export async function handleDleWins(request, response, url) {
  const database = await getDatabase();
  const day = getParisDayKey();

  if (request.method === "GET") {
    const game = cleanDleGameKey(url.searchParams.get("game"));
    if (!game) {
      sendJson(response, 400, { ok: false, message: "Jeu invalide." });
      return;
    }

    sendJson(response, 200, {
      ok: true,
      day,
      count: getDleWinCount(database, game, day)
    });
    return;
  }

  if (request.method !== "POST") {
    response.writeHead(405, { "content-type": "text/plain; charset=utf-8" });
    response.end("Method not allowed");
    return;
  }

  let payload;
  try {
    payload = JSON.parse(await readBody(request, 4_000));
  } catch {
    sendJson(response, 400, { ok: false, message: "Victoire invalide." });
    return;
  }

  const game = cleanDleGameKey(payload.game);
  const voterId = cleanVoterId(payload.voterId);
  const target = cleanDleTarget(payload.target);
  const attempts = Number.parseInt(payload.attempts || 0, 10) || 0;

  if (!game || !voterId || !target || attempts < 1) {
    sendJson(response, 400, { ok: false, message: "Victoire invalide." });
    return;
  }

  const voterHash = getDleVoterHash(game, day, voterId);
  if (isDleWinRateLimited(`${getIp(request)}:${game}:${voterHash}`)) {
    sendJson(response, 429, {
      ok: false,
      message: "Trop d'actions rapprochées sur ce jeu. Réessaie dans quelques secondes.",
      day,
      count: getDleWinCount(database, game, day)
    });
    return;
  }

  sendJson(response, 200, {
    ok: true,
    day,
    count: recordDleWin(database, game, day, voterHash, target, attempts)
  });
}

export async function handleDleTarget(request, response, url) {
  const database = await getDatabase();
  const day = getParisDayKey();
  const game = cleanDleGameKey(url.searchParams.get("game"));
  const candidate = cleanDleTarget(url.searchParams.get("candidate"));

  if (!game || !candidate) {
    sendJson(response, 400, { ok: false, message: "Cible DLE invalide." });
    return;
  }

  sendJson(response, 200, {
    ok: true,
    day,
    target: resolveDleTarget(database, game, day, candidate)
  });
}

function cleanFightingGame(game) {
  if (game == null) return null;
  if (!game || typeof game !== "object" || Array.isArray(game)) return null;
  const text = JSON.stringify(game);
  if (text.length > 80_000) return null;
  return game;
}

function cleanFightingChampions(champions) {
  if (!Array.isArray(champions)) return [];
  return [...new Set(champions)]
    .filter((id) => typeof id === "string" && /^[a-z0-9-]{2,90}$/i.test(id))
    .slice(0, 300);
}

export async function handleKrosmozFightingProgress(request, response, url) {
  const database = await getDatabase();

  if (request.method === "GET") {
    const playerId = cleanVoterId(url.searchParams.get("playerId"));
    if (!playerId) {
      sendJson(response, 400, { ok: false, message: "Joueur invalide." });
      return;
    }

    const playerHash = getKrosmozFightingPlayerHash(playerId);
    sendJson(response, 200, {
      ok: true,
      ...getKrosmozFightingProgress(database, playerHash)
    });
    return;
  }

  if (request.method !== "POST") {
    response.writeHead(405, { "content-type": "text/plain; charset=utf-8" });
    response.end("Method not allowed");
    return;
  }

  let payload;
  try {
    payload = JSON.parse(await readBody(request, 100_000));
  } catch {
    sendJson(response, 400, { ok: false, message: "Sauvegarde invalide." });
    return;
  }

  const playerId = cleanVoterId(payload.playerId);
  const game = cleanFightingGame(payload.game);
  const champions = cleanFightingChampions(payload.champions);

  if (!playerId || (payload.game != null && !game)) {
    sendJson(response, 400, { ok: false, message: "Sauvegarde invalide." });
    return;
  }

  const playerHash = getKrosmozFightingPlayerHash(playerId);
  if (isKrosmozFightingProgressRateLimited(`${getIp(request)}:${playerHash}`)) {
    sendJson(response, 429, { ok: false, message: "Sauvegardes trop rapprochées. Réessaie dans quelques secondes." });
    return;
  }

  sendJson(response, 200, {
    ok: true,
    ...saveKrosmozFightingProgress(database, playerHash, game, champions)
  });
}

function isBotRequest(request) {
  const userAgent = String(request.headers["user-agent"] || "").toLowerCase();
  if (/bot|spider|crawl|slurp|bingbot|googlebot|baidu|yandex|duckduck|headless|phantom|python|curl|wget|httpclient|okhttp|java\/|scrapy/i.test(userAgent)) {
    return true;
  }

  const secPurpose = String(request.headers["sec-purpose"] || "").toLowerCase();
  const purpose = String(request.headers.purpose || "").toLowerCase();
  const mozPurpose = String(request.headers["x-moz"] || "").toLowerCase();
  return (
    secPurpose.includes("prefetch") ||
    secPurpose.includes("prerender") ||
    purpose.includes("prefetch") ||
    mozPurpose.includes("prefetch")
  );
}

export async function handleTrendingVisit(request, response) {
  if (!trendingAvailable) {
    sendJson(response, 503, { ok: false, message: "Tendances indisponibles." });
    return;
  }

  if (isBotRequest(request)) {
    sendJson(response, 200, { ok: false, ignored: "bot" });
    return;
  }

  let payload;
  try {
    payload = JSON.parse(await readBody(request, 2000));
  } catch {
    sendJson(response, 400, { ok: false, message: "Requête invalide." });
    return;
  }

  const pageKey = resolveTrendPageKey(payload.page);
  const visitorId = cleanTrendVisitorId(payload.visitorId);
  if (!pageKey || !visitorId) {
    sendJson(response, 200, { ok: false, ignored: "hors_catalogue" });
    return;
  }

  recordTrendVisit(pageKey, getTrendVisitorHash(pageKey, visitorId));
  sendJson(response, 200, { ok: true });
}

export async function handleTrendingGet(request, response, url) {
  if (!trendingAvailable) {
    sendJson(response, 503, { ok: false, message: "Tendances indisponibles." });
    return;
  }

  const limit = url.searchParams.get("limit") || "";
  const category = url.searchParams.get("category") || "";
  const result = await getTrendingContent({ limit, category });
  sendJson(response, 200, { ok: true, ...result });
}

export const youtubeFeedChannelId = "UCBnR9AVNjPflxPSt6dz4ATw";

export async function handleYouTubeFeed(request, response, url) {
  const requestedChannel = String(url.searchParams.get("channel_id") || youtubeFeedChannelId).slice(0, 64);
  const channelId = /^[A-Za-z0-9_-]{8,64}$/.test(requestedChannel) ? requestedChannel : youtubeFeedChannelId;

  try {
    const feedResponse = await fetch(
      `https://www.youtube.com/feeds/videos.xml?channel_id=${encodeURIComponent(channelId)}`,
      {
        headers: { "user-agent": "Mozilla/5.0 (compatible; UniversKrosmoz/1.0)" },
        signal: AbortSignal.timeout(10_000)
      }
    );
    if (!feedResponse.ok) {
      throw new Error(`youtube_${feedResponse.status}`);
    }
    const xml = await feedResponse.text();
    response.writeHead(200, {
      "content-type": "text/xml; charset=utf-8",
      "cache-control": "public, max-age=300",
      "access-control-allow-origin": "*"
    });
    response.end(xml);
  } catch (error) {
    sendJson(response, 502, { ok: false, message: "Flux vidéos indisponible pour le moment." });
  }
}

export async function handleYouTubeThumb(request, response, url) {
  const id = String(url.searchParams.get("id") || "").slice(0, 24);
  if (!/^[A-Za-z0-9_-]{6,24}$/.test(id)) {
    response.writeHead(400, { "content-type": "text/plain; charset=utf-8" });
    response.end("Identifiant invalide");
    return;
  }

  // Meilleure qualité possible : maxresdefault (1280×720) existe seulement pour
  // les vidéos HD ; repli sur sddefault (640×480) puis hqdefault (480×360).
  const variants = ["maxresdefault", "sddefault", "hqdefault"];
  for (const variant of variants) {
    try {
      const thumbResponse = await fetch(`https://i.ytimg.com/vi/${encodeURIComponent(id)}/${variant}.jpg`, {
        headers: { "user-agent": "Mozilla/5.0 (compatible; UniversKrosmoz/1.0)" },
        signal: AbortSignal.timeout(8_000)
      });
      if (!thumbResponse.ok) {
        continue;
      }
      const buffer = Buffer.from(await thumbResponse.arrayBuffer());
      response.writeHead(200, {
        "content-type": "image/jpeg",
        "cache-control": "public, max-age=86400",
        "content-length": buffer.length
      });
      response.end(buffer);
      return;
    } catch {
      // Essaie la qualité suivante.
    }
  }

  response.writeHead(502, { "content-type": "text/plain; charset=utf-8" });
  response.end("Miniature indisponible");
}
