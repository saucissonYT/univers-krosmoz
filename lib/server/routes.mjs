import {
  contactTo,
  resendApiKey,
  resendFrom
} from "./config.mjs";
import { KF_ARTIFACTS } from "../../data/krosmoz-fighting/artifacts.js";
import { KF_COMBATANTS } from "../../data/krosmoz-fighting/combatants.js";
import { KF_LOCATIONS } from "../../data/krosmoz-fighting/locations.js";
import { calculateTeamProfile } from "../../scripts/krosmoz-fighting/engine/scoring.js";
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
  listKrosmozFightingRuns,
  recordKrosmozFightingRun,
  recordDleWin,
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

function extractFinishedFightingRun(game) {
  if (!game || typeof game !== "object") return null;
  if (game.status !== "champion" && game.status !== "defeat") return null;
  if (!game.gameId || typeof game.gameId !== "string") return null;

  const combatants = Array.isArray(game.playerTeam?.combatants) ? game.playerTeam.combatants : [];
  if (combatants.length !== 3 || !game.playerTeam?.location || !game.playerTeam?.artifact) return null;

  const victories = Array.isArray(game.battleResults)
    ? game.battleResults.filter((battle) => battle?.result?.winner === "player").length
    : 0;
  const profile = calculateTeamProfile(game.playerTeam);

  return {
    gameId: game.gameId.slice(0, 120),
    status: game.status,
    victories: Math.max(0, Math.min(4, victories)),
    score: Number(profile.intrinsicScore || 0),
    combatants: combatants.map((item) => item?.id).filter((id) => typeof id === "string").slice(0, 3),
    locationId: String(game.playerTeam.location?.id || "").slice(0, 90),
    artifactId: String(game.playerTeam.artifact?.id || "").slice(0, 90)
  };
}

function bumpStats(map, id, won = false) {
  if (!id) return;
  const item = map.get(id) || { picked: 0, wins: 0 };
  item.picked += 1;
  if (won) item.wins += 1;
  map.set(id, item);
}

function rankedStats(map, catalog, limit = 12) {
  return [...map.entries()]
    .map(([id, stats]) => {
      const item = catalog.get(id) || {};
      return {
        id,
        name: item.name || id,
        tier: item.tier || "",
        picked: stats.picked,
        wins: stats.wins,
        winRate: stats.picked ? Number(((stats.wins / stats.picked) * 100).toFixed(1)) : 0
      };
    })
    .sort((a, b) => b.wins - a.wins || b.picked - a.picked || a.name.localeCompare(b.name, "fr"))
    .slice(0, limit);
}

function parseRunCombatants(row) {
  try {
    const parsed = JSON.parse(row.combatants_json || "[]");
    return Array.isArray(parsed) ? parsed.filter((id) => typeof id === "string") : [];
  } catch {
    return [];
  }
}

function buildKrosmozFightingStats(rows) {
  const combatantCatalog = new Map(KF_COMBATANTS.map((item) => [item.id, item]));
  const locationCatalog = new Map(KF_LOCATIONS.map((item) => [item.id, item]));
  const artifactCatalog = new Map(KF_ARTIFACTS.map((item) => [item.id, item]));
  const combatants = new Map();
  const locations = new Map();
  const artifacts = new Map();
  const tiers = new Map();
  const finished = rows.length;
  let champions = 0;
  let scoreSum = 0;

  for (const row of rows) {
    const won = row.status === "champion";
    if (won) champions += 1;
    scoreSum += Number(row.score || 0);

    for (const id of parseRunCombatants(row)) {
      bumpStats(combatants, id, won);
      const tier = combatantCatalog.get(id)?.tier || "Inconnu";
      bumpStats(tiers, tier, won);
    }
    bumpStats(locations, row.location_id, won);
    bumpStats(artifacts, row.artifact_id, won);
  }

  return {
    totalRuns: finished,
    championRuns: champions,
    championRate: finished ? Number(((champions / finished) * 100).toFixed(1)) : 0,
    averageScore: finished ? Number((scoreSum / finished).toFixed(1)) : 0,
    combatants: rankedStats(combatants, combatantCatalog),
    locations: rankedStats(locations, locationCatalog, 8),
    artifacts: rankedStats(artifacts, artifactCatalog, 8),
    tiers: [...tiers.entries()]
      .map(([tier, stats]) => ({
        tier,
        picked: stats.picked,
        wins: stats.wins,
        winRate: stats.picked ? Number(((stats.wins / stats.picked) * 100).toFixed(1)) : 0
      }))
      .sort((a, b) => b.wins - a.wins || a.tier.localeCompare(b.tier, "fr"))
  };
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

  const run = extractFinishedFightingRun(game);
  if (run) {
    recordKrosmozFightingRun(database, playerHash, run);
  }

  sendJson(response, 200, {
    ok: true,
    ...saveKrosmozFightingProgress(database, playerHash, game, champions)
  });
}

export async function handleKrosmozFightingStats(request, response, url) {
  if (request.method !== "GET") {
    response.writeHead(405, { "content-type": "text/plain; charset=utf-8" });
    response.end("Method not allowed");
    return;
  }

  const database = await getDatabase();
  const limit = Number.parseInt(url.searchParams.get("limit") || "10000", 10);
  sendJson(response, 200, {
    ok: true,
    ...buildKrosmozFightingStats(listKrosmozFightingRuns(database, limit))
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
