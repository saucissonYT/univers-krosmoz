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
  getSecurityHeaders,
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

// La veille reste recevable pour terminer une partie après minuit à Paris.
export function resolveDleWinDay(requestedDay, today) {
  const yesterday = new Date(Date.parse(today + "T00:00:00Z") - 86400000).toISOString().slice(0, 10);
  return requestedDay === today || requestedDay === yesterday ? requestedDay : null;
}

export async function handleDleWins(request, response, url) {
  const database = await getDatabase();
  let day = getParisDayKey();

  if (request.method === "GET") {
    const game = cleanDleGameKey(url.searchParams.get("game"));
    if (!game) {
      sendJson(response, 400, { ok: false, message: "Jeu invalide." });
      return;
    }

    day = resolveDleWinDay(url.searchParams.get("day") ?? day, day);
    if (!day) {
      sendJson(response, 409, { ok: false, message: "Ce défi est trop ancien. Ouvre le défi du jour." });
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
  const attempts = payload.attempts;

  if (!game || !voterId || !target || !Number.isInteger(attempts) || attempts < 1 || attempts > 999) {
    sendJson(response, 400, { ok: false, message: "Victoire invalide." });
    return;
  }

  day = resolveDleWinDay(payload.day, getParisDayKey());
  if (!day) {
    sendJson(response, 409, { ok: false, message: "Date de partie absente ou expirée. Ouvre le défi du jour." });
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

  try {
    const count = await recordDleWin(database, game, day, voterHash, target, attempts);
    sendJson(response, 200, { ok: true, day, count });
  } catch (error) {
    if (error.message !== "invalid_dle_win") throw error;
    sendJson(response, 400, { ok: false, message: "La victoire ne correspond pas au défi." });
  }
}

export async function handleDleTarget(request, response, url) {
  // Seul Classique DLE utilise une cible personnage persistée. Les paramètres
  // candidate et day des anciens clients ne participent jamais au choix serveur.
  const game = url.searchParams.get("game");
  if (game !== "classique") {
    sendJson(response, 400, { ok: false, message: "Jeu DLE invalide." });
    return;
  }

  const database = await getDatabase();
  const day = getParisDayKey();
  sendJson(response, 200, {
    ok: true,
    day,
    target: resolveDleTarget(database, game, day)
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

  try {
    sendJson(response, 200, { ok: true, ...saveKrosmozFightingProgress(database, playerHash, game, champions) });
  } catch (error) {
    if (!["progress_quota_exceeded", "progress_too_large"].includes(error.message)) throw error;
    sendJson(response, error.message === "progress_too_large" ? 413 : 507, {
      ok: false, message: "La sauvegarde serveur ne peut pas être conservée. La partie peut continuer sur cet appareil."
    });
  }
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
const youtubeFeedHandle = "ZakiWakfu";
const youtubeFeedCache = new Map();
const youtubeFeedCacheMs = 5 * 60 * 1000;
const youtubeTextLimit = 2_000_000;
const youtubeImageLimit = 5_000_000;

export async function readLimitedResponseBody(response, maxBytes) {
  const declaredLength = Number.parseInt(response.headers.get("content-length") || "0", 10);
  if (declaredLength > maxBytes) throw new Error("upstream_payload_too_large");
  if (!response.body) return Buffer.alloc(0);

  const reader = response.body.getReader();
  const chunks = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > maxBytes) throw new Error("upstream_payload_too_large");
      chunks.push(Buffer.from(value));
    }
  } catch (error) {
    await reader.cancel().catch(() => {});
    throw error;
  }
  return Buffer.concat(chunks, total);
}

function escapeXml(value) {
  return String(value || "").replace(/[<>&'"]/g, (char) => ({
    "<": "&lt;",
    ">": "&gt;",
    "&": "&amp;",
    "'": "&apos;",
    "\"": "&quot;"
  }[char]));
}

function getYouTubeText(value) {
  if (!value) return "";
  if (typeof value === "string") return value;
  if (typeof value.simpleText === "string") return value.simpleText;
  if (Array.isArray(value.runs)) {
    return value.runs.map((run) => run.text || "").join("").trim();
  }
  return "";
}

function findYouTubeInitialData(html) {
  const marker = "ytInitialData";
  const markerIndex = html.indexOf(marker);
  if (markerIndex < 0) return null;

  const start = html.indexOf("{", markerIndex);
  if (start < 0) return null;

  let depth = 0;
  let inString = false;
  let escaped = false;
  for (let index = start; index < html.length; index += 1) {
    const char = html[index];
    if (escaped) {
      escaped = false;
      continue;
    }
    if (char === "\\") {
      escaped = inString;
      continue;
    }
    if (char === "\"") {
      inString = !inString;
      continue;
    }
    if (inString) continue;
    if (char === "{") depth += 1;
    if (char === "}") {
      depth -= 1;
      if (depth === 0) {
        return JSON.parse(html.slice(start, index + 1));
      }
    }
  }

  return null;
}

function normalizeYouTubePath(path, videoId) {
  const cleanPath = String(path || "").trim();
  if (cleanPath.startsWith("https://www.youtube.com/")) return cleanPath;
  if (cleanPath.startsWith("http://www.youtube.com/")) return cleanPath.replace(/^http:/, "https:");
  if (cleanPath.startsWith("/")) return `https://www.youtube.com${cleanPath}`;
  return `https://www.youtube.com/watch?v=${encodeURIComponent(videoId)}`;
}

function addYouTubeRendererVideo(renderer, videos, seen) {
  const videoId = renderer?.videoId || renderer?.videoIdText?.simpleText;
  if (!videoId || seen.has(videoId)) return;

  const endpointUrl = renderer.navigationEndpoint?.commandMetadata?.webCommandMetadata?.url
    || renderer.navigationEndpoint?.reelWatchEndpoint?.url
    || renderer.navigationEndpoint?.watchEndpoint?.url;
  const title = getYouTubeText(renderer.title)
    || getYouTubeText(renderer.headline)
    || getYouTubeText(renderer.accessibility?.accessibilityData?.label)
    || "Vidéo de Zaki Wakfu";
  const published = getYouTubeText(renderer.publishedTimeText)
    || getYouTubeText(renderer.upcomingEventData?.startTime)
    || new Date().toISOString();

  seen.add(videoId);
  videos.push({
    id: videoId,
    title,
    url: normalizeYouTubePath(endpointUrl, videoId),
    published: /^\d{4}-\d{2}-\d{2}T/.test(published) ? published : new Date().toISOString()
  });
}

function findNestedYouTubeValue(node, predicate) {
  if (!node || typeof node !== "object") return "";
  if (predicate(node)) return predicate(node);
  if (Array.isArray(node)) {
    for (const item of node) {
      const value = findNestedYouTubeValue(item, predicate);
      if (value) return value;
    }
    return "";
  }
  for (const value of Object.values(node)) {
    if (value && typeof value === "object") {
      const found = findNestedYouTubeValue(value, predicate);
      if (found) return found;
    }
  }
  return "";
}

function addYouTubeLockupVideo(lockup, videos, seen) {
  const videoId = lockup?.contentId
    || lockup?.rendererContext?.commandContext?.onTap?.innertubeCommand?.watchEndpoint?.videoId
    || findNestedYouTubeValue(lockup, (node) => node.watchEndpoint?.videoId || "");
  if (!videoId || seen.has(videoId)) return;

  const endpointUrl = lockup?.rendererContext?.commandContext?.onTap?.innertubeCommand?.commandMetadata?.webCommandMetadata?.url
    || findNestedYouTubeValue(lockup, (node) => node.webCommandMetadata?.url || "");
  const title = lockup?.metadata?.lockupMetadataViewModel?.title?.content
    || getYouTubeText(lockup?.title)
    || "Vidéo de Zaki Wakfu";
  const metadataRows = lockup?.metadata?.lockupMetadataViewModel?.metadata?.contentMetadataViewModel?.metadataRows || [];
  const relativeDate = findNestedYouTubeValue(metadataRows, (node) => {
    const content = node.text?.content || "";
    return /^il y a\b|ago$/i.test(content) ? content : "";
  });

  seen.add(videoId);
  videos.push({
    id: videoId,
    title,
    url: normalizeYouTubePath(endpointUrl, videoId),
    published: new Date().toISOString(),
    relativeDate
  });
}

function collectYouTubeVideos(node, videos = [], seen = new Set()) {
  if (!node || videos.length >= 12) return videos;
  if (Array.isArray(node)) {
    for (const item of node) collectYouTubeVideos(item, videos, seen);
    return videos;
  }
  if (typeof node !== "object") return videos;

  for (const key of ["videoRenderer", "gridVideoRenderer", "compactVideoRenderer", "reelItemRenderer"]) {
    if (node[key]) addYouTubeRendererVideo(node[key], videos, seen);
  }
  if (node.lockupViewModel) {
    addYouTubeLockupVideo(node.lockupViewModel, videos, seen);
  }

  for (const value of Object.values(node)) {
    if (videos.length >= 12) break;
    if (value && typeof value === "object") collectYouTubeVideos(value, videos, seen);
  }
  return videos;
}

function buildYouTubeAtomFeed(videos, channelId) {
  const updated = videos[0]?.published || new Date().toISOString();
  const entries = videos.map((video) => `
  <entry>
    <id>yt:video:${escapeXml(video.id)}</id>
    <yt:videoId>${escapeXml(video.id)}</yt:videoId>
    <yt:channelId>${escapeXml(channelId)}</yt:channelId>
    <title>${escapeXml(video.title)}</title>
    <link rel="alternate" href="${escapeXml(video.url)}"/>
    <author>
      <name>Zaki Wakfu</name>
      <uri>https://www.youtube.com/@${escapeXml(youtubeFeedHandle)}</uri>
    </author>
    <published>${escapeXml(video.published)}</published>
    <updated>${escapeXml(video.published)}</updated>
  </entry>`).join("");

  return `<?xml version="1.0" encoding="UTF-8"?>
<feed xmlns:yt="http://www.youtube.com/xml/schemas/2015" xmlns="http://www.w3.org/2005/Atom">
  <link rel="self" href="https://www.youtube.com/feeds/videos.xml?channel_id=${escapeXml(channelId)}"/>
  <id>yt:channel:${escapeXml(channelId)}</id>
  <yt:channelId>${escapeXml(channelId)}</yt:channelId>
  <title>Zaki Wakfu</title>
  <link rel="alternate" href="https://www.youtube.com/@${escapeXml(youtubeFeedHandle)}"/>
  <author>
    <name>Zaki Wakfu</name>
    <uri>https://www.youtube.com/@${escapeXml(youtubeFeedHandle)}</uri>
  </author>
  <published>${escapeXml(updated)}</published>
${entries}
</feed>`;
}

async function fetchYouTubeVideosPageFeed(channelId) {
  const pageResponse = await fetch(`https://www.youtube.com/@${youtubeFeedHandle}/videos`, {
    headers: {
      "accept-language": "fr-FR,fr;q=0.9,en;q=0.8",
      "user-agent": "Mozilla/5.0 (compatible; UniversKrosmoz/1.0)"
    },
    signal: AbortSignal.timeout(10_000)
  });
  if (!pageResponse.ok) {
    throw new Error(`youtube_page_${pageResponse.status}`);
  }

  const html = (await readLimitedResponseBody(pageResponse, youtubeTextLimit)).toString("utf8");
  const initialData = findYouTubeInitialData(html);
  const videos = collectYouTubeVideos(initialData);
  if (!videos.length) {
    throw new Error("youtube_page_empty");
  }

  return buildYouTubeAtomFeed(videos, channelId);
}

export async function handleYouTubeFeed(request, response, url) {
  const requestedChannel = String(url.searchParams.get("channel_id") || youtubeFeedChannelId).slice(0, 64);
  const channelId = /^[A-Za-z0-9_-]{8,64}$/.test(requestedChannel) ? requestedChannel : youtubeFeedChannelId;

  const cached = youtubeFeedCache.get(channelId);
  if (cached && cached.expiresAt > Date.now()) {
    response.writeHead(200, {
      ...getSecurityHeaders("asset", request),
      "content-type": "text/xml; charset=utf-8",
      "cache-control": "public, max-age=300",
      "access-control-allow-origin": "*"
    });
    response.end(cached.xml);
    return;
  }

  let xml = "";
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
    xml = (await readLimitedResponseBody(feedResponse, youtubeTextLimit)).toString("utf8");
  } catch {
    try {
      xml = await fetchYouTubeVideosPageFeed(channelId);
    } catch (error) {
      sendJson(response, 502, { ok: false, message: "Flux vidéos indisponible pour le moment." });
      return;
    }
  }

  if (youtubeFeedCache.size >= 16) youtubeFeedCache.delete(youtubeFeedCache.keys().next().value);
  youtubeFeedCache.set(channelId, { xml, expiresAt: Date.now() + youtubeFeedCacheMs });

  response.writeHead(200, {
    ...getSecurityHeaders("asset", request),
    "content-type": "text/xml; charset=utf-8",
    "cache-control": "public, max-age=300",
    "access-control-allow-origin": "*"
  });
  response.end(xml);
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
      const buffer = await readLimitedResponseBody(thumbResponse, youtubeImageLimit);
      response.writeHead(200, {
        ...getSecurityHeaders("asset", request),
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

  response.writeHead(502, { ...getSecurityHeaders("asset", request), "content-type": "text/plain; charset=utf-8" });
  response.end("Miniature indisponible");
}
