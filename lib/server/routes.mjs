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
  isPageLikeRateLimited
} from "./rate-limit.mjs";
import {
  getDatabase,
  getDleWinCount,
  getPageLikeCount,
  getPageLikeStatus,
  recordDleWin,
  setPageLike
} from "./storage.mjs";
import {
  getTrendingContent,
  getTrendingDebug,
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

  if (url.pathname === "/api/trending/debug") {
    sendJson(response, 200, { ok: true, ...getTrendingDebug() });
    return;
  }

  const limit = url.searchParams.get("limit") || "";
  const category = url.searchParams.get("category") || "";
  const result = await getTrendingContent({ limit, category });
  sendJson(response, 200, { ok: true, ...result });
}
