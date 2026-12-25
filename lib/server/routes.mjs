import { randomUUID } from "node:crypto";
import { mkdir, readFile, rename, rm, stat, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { resolveClassicSession } from "./classic-session.mjs";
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
  getSecurityHeaders,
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
  getPageLikeCounts,
  getPageLikeStatus,
  recordDleWin,
  resolveDleTarget,
  setPageLike
} from "./storage.mjs";
import {
  getTrendingContent,
  recordTrendVisit,
  resolveTrendPageKey
} from "../trending.mjs";
import { parseYouTubePublications } from "./youtube-publications.mjs";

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
    target: resolveClassicSession(database, day).target.slug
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
const youtubeFeedHandle = "ZakiWakfu";
const youtubeFeedCache = new Map();
const youtubePendingFeeds = new Map();
const youtubeFeedCacheMs = 5 * 60 * 1000;
const youtubeFeedDirectory = process.env.YOUTUBE_CACHE_DIR || join(process.cwd(), ".data", "youtube-feed");
const youtubeBackupLifetime = 7 * 24 * 60 * 60 * 1000;
const youtubeTextLimit = 2_000_000;
const youtubeImageLimit = 5_000_000;
const youtubePublicationSubscribers = new Set();

/**
 * Abonne l'historique interne aux publications observées dans les flux Zaki.
 * Le rappel synchrone reçoit un tableau de publications normalisées.
 */
export function subscribeYouTubePublications(callback) {
  if (typeof callback !== "function") throw new TypeError("Le rappel doit être une fonction");
  youtubePublicationSubscribers.add(callback);
  return () => youtubePublicationSubscribers.delete(callback);
}

function notifyYouTubePublications(xml, section) {
  const kind = section === "shorts" ? "short" : section === "videos" ? "video" : "";
  const publications = parseYouTubePublications(xml, kind);
  if (!publications.length) return;
  for (const callback of youtubePublicationSubscribers) {
    try { callback(publications); } catch { /* L'historique ne doit pas bloquer le flux. */ }
  }
}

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
  if (!videoId || seen.has(videoId) || renderer.upcomingEventData) return;

  const endpointUrl = renderer.navigationEndpoint?.commandMetadata?.webCommandMetadata?.url
    || renderer.navigationEndpoint?.reelWatchEndpoint?.url
    || renderer.navigationEndpoint?.watchEndpoint?.url;
  const title = getYouTubeText(renderer.title)
    || getYouTubeText(renderer.headline)
    || getYouTubeText(renderer.accessibility?.accessibilityData?.label)
    || "Vidéo de Zaki Wakfu";
  const published = getYouTubeText(renderer.publishedTimeText);

  seen.add(videoId);
  videos.push({
    id: videoId,
    title,
    url: normalizeYouTubePath(endpointUrl, videoId),
    published: /^\d{4}-\d{2}-\d{2}T/.test(published) ? published : ""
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
  if (lockup?.contentType && !lockup.contentType.endsWith("_VIDEO")) return;
  const videoId = lockup?.contentId
    || lockup?.rendererContext?.commandContext?.onTap?.innertubeCommand?.watchEndpoint?.videoId
    || findNestedYouTubeValue(lockup, (node) => node.reelWatchEndpoint?.videoId || node.watchEndpoint?.videoId || "");
  if (!videoId || seen.has(videoId)) return;

  const endpointUrl = lockup?.rendererContext?.commandContext?.onTap?.innertubeCommand?.commandMetadata?.webCommandMetadata?.url
    || findNestedYouTubeValue(lockup, (node) => node.webCommandMetadata?.url || "");
  const title = lockup?.metadata?.lockupMetadataViewModel?.title?.content
    || lockup?.overlayMetadata?.primaryText?.content
    || getYouTubeText(lockup?.title)
    || "Vidéo de Zaki Wakfu";

  seen.add(videoId);
  videos.push({
    id: videoId,
    title,
    url: normalizeYouTubePath(endpointUrl, videoId),
    published: ""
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
  if (node.shortsLockupViewModel) {
    addYouTubeLockupVideo(node.shortsLockupViewModel, videos, seen);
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
    ${video.published ? `<published>${escapeXml(video.published)}</published>` : ""}
    <updated>${escapeXml(video.published || updated)}</updated>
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

async function fetchYouTubeVideosPageFeed(channelId, section) {
  const pageResponse = await fetch(`https://www.youtube.com/@${youtubeFeedHandle}/${section}`, {
    headers: {
      "accept-language": "fr-FR,fr;q=0.9,en;q=0.8",
      "user-agent": "Mozilla/5.0 (compatible; UniversKrosmoz/1.0)"
    },
    signal: AbortSignal.timeout(5_000)
  });
  if (!pageResponse.ok) {
    throw new Error(`youtube_page_${pageResponse.status}`);
  }

  const html = (await readLimitedResponseBody(pageResponse, youtubeTextLimit)).toString("utf8");
  const initialData = findYouTubeInitialData(html);
  const tabs = initialData?.contents?.twoColumnBrowseResultsRenderer?.tabs;
  const tab = tabs?.find(item => item.tabRenderer?.selected)?.tabRenderer;
  const videos = collectYouTubeVideos(tab?.content || initialData);
  if (!videos.length) {
    throw new Error("youtube_page_empty");
  }

  if (section === "shorts") {
    for (const video of videos) video.url = `https://www.youtube.com/shorts/${encodeURIComponent(video.id)}`;
  }
  return buildYouTubeAtomFeed(videos, channelId);
}

async function fetchYouTubeFeed(channelId, section) {
  // Les deux listes de publications ont chacune leur historique, même si les
  // quinze dernières publications de la chaîne sont toutes des Shorts.
  const query = section
    ? "playlist_id=" + (section === "shorts" ? "UUSH" : "UULF") + channelId.slice(2)
    : "channel_id=" + channelId;
  try {
    const feedResponse = await fetch("https://www.youtube.com/feeds/videos.xml?" + query, {
      headers: { "user-agent": "Mozilla/5.0 (compatible; UniversKrosmoz/1.0)" },
      signal: AbortSignal.timeout(5_000)
    });
    if (!feedResponse.ok) throw new Error(`youtube_${feedResponse.status}`);
    const xml = (await readLimitedResponseBody(feedResponse, youtubeTextLimit)).toString("utf8");
    if (!xml.includes("<yt:videoId>") || !xml.includes("</feed>")) throw new Error("youtube_feed_empty");
    return xml;
  } catch (error) {
    if (channelId !== youtubeFeedChannelId) throw error;
    return fetchYouTubeVideosPageFeed(channelId, section || "videos");
  }
}

// Seules les deux playlists de Zaki ont un fichier de secours après redémarrage.
function isYouTubeBackup(xml) {
  return typeof xml === "string" && Buffer.byteLength(xml) <= youtubeTextLimit
    && /^\s*(?:<\?xml[^>]*>\s*)?<feed\b/.test(xml) && /<\/feed>\s*$/.test(xml)
    && /<entry\b/.test(xml) && /<yt:videoId>[\w-]+<\/yt:videoId>/.test(xml) && xml.includes("</entry>");
}

async function saveYouTubeBackup(file, xml) {
  if (!isYouTubeBackup(xml)) return;
  const data = JSON.stringify({ fetchedAt: Date.now(), xml });
  if (Buffer.byteLength(data) > youtubeTextLimit) return;
  const temporary = file + "." + randomUUID() + ".tmp";
  try {
    await mkdir(youtubeFeedDirectory, { recursive: true });
    await writeFile(temporary, data);
    await rename(temporary, file);
  } catch {
    // Un disque plein ou en lecture seule ne doit pas bloquer le flux en ligne.
    await rm(temporary, { force: true }).catch(() => {});
  }
}

async function loadYouTubeBackup(file) {
  try {
    const info = await stat(file);
    if (!info.isFile() || info.size > youtubeTextLimit) return null;
    const { fetchedAt, xml } = JSON.parse(await readFile(file, "utf8"));
    const age = Date.now() - fetchedAt;
    if (Number.isSafeInteger(fetchedAt) && age >= 0 && age < youtubeBackupLifetime && isYouTubeBackup(xml)) return xml;
  } catch { /* Fichier absent ou illisible. */ }
  return null;
}

async function getYouTubeFeed(channelId, section) {
  const key = `${channelId}:${section}`;
  const cached = youtubeFeedCache.get(key);
  if (cached?.expiresAt > Date.now()) return cached.xml;
  if (youtubePendingFeeds.has(key)) return youtubePendingFeeds.get(key);
  const backup = section && join(youtubeFeedDirectory, section + ".json");
  const pending = fetchYouTubeFeed(channelId, section).then(async xml => {
    if (!cached && youtubeFeedCache.size >= 16) youtubeFeedCache.delete(youtubeFeedCache.keys().next().value);
    youtubeFeedCache.set(key, { xml, expiresAt: Date.now() + youtubeFeedCacheMs });
    if (backup) await saveYouTubeBackup(backup, xml);
    if (channelId === youtubeFeedChannelId) notifyYouTubePublications(xml, section);
    return xml;
  }).catch(async error => {
    if (cached && Date.now() - cached.expiresAt < 24 * 60 * 60 * 1000) return cached.xml;
    const saved = backup && await loadYouTubeBackup(backup);
    if (saved) {
      if (channelId === youtubeFeedChannelId) notifyYouTubePublications(saved, section);
      return saved;
    }
    throw error;
  }).finally(() => youtubePendingFeeds.delete(key));
  youtubePendingFeeds.set(key, pending);
  return pending;
}

/** Actualise les trois flux et avertit les abonnés pour chaque flux réellement chargé. */
export function refreshYouTubePublications() {
  return Promise.allSettled(["videos", "shorts", ""].map(section => getYouTubeFeed(youtubeFeedChannelId, section)));
}

/**
 * Reprend les deux sauvegardes Atom déjà validées, sans tenir compte de leur âge.
 * À appeler au démarrage de l'historique avant la première actualisation réseau.
 */
export async function loadStoredYouTubePublications() {
  const saved = await Promise.all(["shorts", "videos"].map(async (section) => {
    try {
      const data = JSON.parse(await readFile(join(youtubeFeedDirectory, section + ".json"), "utf8"));
      return isYouTubeBackup(data?.xml) ? { section, xml: data.xml } : null;
    } catch {
      return null;
    }
  }));
  const publications = [];
  const seen = new Set();
  for (const entry of saved) {
    if (!entry) continue;
    const kind = entry.section === "shorts" ? "short" : "video";
    for (const publication of parseYouTubePublications(entry.xml, kind)) {
      if (seen.has(publication.id)) continue;
      seen.add(publication.id);
      publications.push(publication);
    }
  }
  return publications;
}

export async function handleYouTubeFeed(request, response, url) {
  const requestedChannel = String(url.searchParams.get("channel_id") || youtubeFeedChannelId).slice(0, 64);
  const channelId = /^[A-Za-z0-9_-]{8,64}$/.test(requestedChannel) ? requestedChannel : youtubeFeedChannelId;
  const format = url.searchParams.get("format");
  const section = channelId === youtubeFeedChannelId && ["videos", "shorts"].includes(format) ? format : "";
  let xml;
  try {
    xml = await getYouTubeFeed(channelId, section);
  } catch {
    sendJson(response, 502, { ok: false, message: "Flux vidéos indisponible pour le moment." });
    return;
  }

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
