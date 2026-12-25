import assert from "node:assert/strict";
import fs from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import vm from "node:vm";
import { readLimitedResponseBody, youtubeFeedChannelId } from "../lib/server/routes.mjs";

const small = new Response("flux vidéo", { headers: { "content-length": "12" } });
assert.equal((await readLimitedResponseBody(small, 64)).toString("utf8"), "flux vidéo");

await assert.rejects(
  readLimitedResponseBody(new Response("contenu trop grand"), 4),
  /upstream_payload_too_large/
);
await assert.rejects(
  readLimitedResponseBody(new Response("x", { headers: { "content-length": "999" } }), 8),
  /upstream_payload_too_large/
);

const homePage = fs.readFileSync("index.html", "utf8");
assert.match(homePage, /id="home-new-title"[\s\S]*data-explorer-videos-grid[\s\S]*id="home-trending-title"/);
const videoScript = fs.readFileSync("scripts/explorer-videos.js", "utf8");
assert.match(videoScript, /Vidéos temporairement indisponibles/);
assert.doesNotMatch(videoScript, /corsproxy\.io|allorigins\.win/);
async function renderVideoFeed(feeds) {
  const grid = { classList: { contains: name => name === "explorer-grid-videos" }, addEventListener() {}, setAttribute() {}, innerHTML: "" };
  const requests = [];
  const entries = format => feeds[format].map(({ id, isShort, date }) => ({
    querySelector(selector) {
      if (selector.startsWith("link")) return { getAttribute: () => `https://www.youtube.com/${isShort ? "shorts/" : "watch?v="}${id}` };
      return { textContent: selector === "title" ? `Vidéo ${String.fromCodePoint(0x2013, 0x2014)} ${id}` : selector === "published" ? date : id };
    }
  }));
  vm.runInNewContext(videoScript, {
    document: {
      querySelector: (selector) => selector === "[data-explorer-videos-grid]" ? grid : null,
      addEventListener() {}
    },
    DOMParser: class { parseFromString(format) { return { querySelectorAll: () => entries(format) }; } },
    fetch: async url => {
      const format = new URL(url, "https://example.test/").searchParams.get("format") || "channel";
      requests.push(format);
      return { ok: Boolean(feeds[format]), text: async () => format };
    }
  });
  await new Promise(setImmediate);
  assert.doesNotMatch(grid.innerHTML, /[\u2013\u2014]/);
  if (grid.innerHTML.includes('data-video-id=')) assert.match(grid.innerHTML, /data-video-title="Vidéo -- /);
  return {
    ids: [...grid.innerHTML.matchAll(/data-video-id="([^"]+)"/g)].map((match) => match[1]),
    featured: (grid.innerHTML.match(/explorer-tile-featured/g) || []).length,
    shorts: (grid.innerHTML.match(/explorer-tile-short/g) || []).length,
    requests
  };
}

const shorts = Array.from({ length: 15 }, (_, i) => ({ id: "s" + i, isShort: true, date: new Date(Date.UTC(2026, 11, 23 - i)).toISOString() }));
const videos = [1, 0, 2].map(i => ({ id: "v" + i, isShort: false, date: new Date(Date.UTC(2026, 10, 23 - i)).toISOString() }));
// Quinze Shorts d’affilée dans le flux général, playlists en désordre, doublon
// et URL /watch pour les Shorts. Une ligne = une vidéo longue et deux Shorts.
const complete = await renderVideoFeed({
  videos, shorts: [...shorts, shorts[0]].reverse().map(v => ({ ...v, isShort: false })), channel: shorts
});
assert.deepEqual(complete.ids, ["v0", "s0", "s1", "v1", "s2", "s3"]);
assert.deepEqual(complete.requests, ["videos", "shorts"]);
assert.equal(complete.featured, 2);
assert.equal(complete.shorts, 4);
const fallback = await renderVideoFeed({ channel: [...shorts.slice(0, 11), ...videos] });
assert.deepEqual(fallback.ids, complete.ids);
const noDates = [{ id: "latest" }, { id: "previous" }];
const missingShorts = await renderVideoFeed({ videos: noDates, channel: [...shorts, ...videos] });
assert.deepEqual(missingShorts.ids, ["latest", "s0", "s1", "previous", "s2", "s3"]);
const partial = await renderVideoFeed({ shorts, channel: [videos[1], ...shorts] });
assert.deepEqual(partial.ids, ["v0", "s0", "s1", "s2", "s3"]);
assert.equal(partial.featured, 1);
assert.equal(partial.shorts, 4);
assert.deepEqual((await renderVideoFeed({ shorts, channel: shorts })).ids, ["s0", "s1", "s2", "s3"]);
assert.deepEqual((await renderVideoFeed({ videos, channel: videos })).ids, ["v0", "v1"]);
assert.deepEqual((await renderVideoFeed({})).ids, []);

// Isoler la chaîne, les deux playlists et les requêtes simultanées dans le cache.
const proxy = async (format, expectedStatus = 200) => {
  const url = new URL("https://univers-krosmoz.fr/api/youtube-feed?channel_id=" + youtubeFeedChannelId);
  if (format) url.searchParams.set("format", format);
  const req = { headers: { host: url.host }, socket: { remoteAddress: "203.0.113.1" } };
  const res = {
    req, writeHead(status, headers) { this.status = status; this.headers = headers; },
    end(body) { this.body = body; }
  };
  await handleYouTubeFeed(req, res, url);
  assert.equal(res.status, expectedStatus);
  if (expectedStatus === 200) assert.match(res.headers["content-type"], /^text\/xml/);
  return res.body;
};
const originalFetch = globalThis.fetch;
const requested = [];
const channel = youtubeFeedChannelId.slice(2);
const originalDirectory = process.env.YOUTUBE_CACHE_DIR;
const directory = fs.mkdtempSync(join(tmpdir(), "krosmoz-youtube-"));
let handleYouTubeFeed;
try {
  process.env.YOUTUBE_CACHE_DIR = directory;
  ({ handleYouTubeFeed } = await import("../lib/server/routes.mjs?online"));
  globalThis.fetch = async url => {
    requested.push(url);
    if (url.endsWith("playlist_id=UULF" + channel)) return new Response("<feed><entry><yt:videoId>long1</yt:videoId></entry></feed>");
    if (url.endsWith("playlist_id=UUSH" + channel)) return new Response("", { status: 404 });
    if (url.endsWith("channel_id=" + youtubeFeedChannelId)) return new Response("<feed><entry><yt:videoId>mixed</yt:videoId></entry></feed>");
    if (!url.endsWith("/@ZakiWakfu/shorts")) throw new Error("Source inattendue " + url);
    const data = { shortsLockupViewModel: {
      overlayMetadata: { primaryText: { content: "Short <A> & B" } },
      onTap: { innertubeCommand: { reelWatchEndpoint: { videoId: "short1" } } }
    } };
    return new Response(`<script>var ytInitialData = ${JSON.stringify(data)};</script>`);
  };
  const [long, same, short, mixed] = await Promise.all([proxy("videos"), proxy("videos"), proxy("shorts"), proxy("")]);
  assert.equal(long, same);
  assert.match(long, />long1</);
  assert.match(short, /youtube\.com\/shorts\/short1/);
  assert.match(short, /Short &lt;A&gt; &amp; B/);
  assert.match(mixed, />mixed</);
  assert.equal(await proxy("shorts"), short);
  assert.equal(requested.length, 4);
  assert.deepEqual(fs.readdirSync(directory).sort(), ["shorts.json", "videos.json"]);

  // Vider le cache mémoire comme lors d'un redémarrage, sans toucher au site local.
  globalThis.fetch = async () => { throw new Error("Hors ligne"); };
  ({ handleYouTubeFeed } = await import("../lib/server/routes.mjs?offline"));
  assert.equal(await proxy("videos"), long);
  assert.equal(await proxy("shorts"), short);
  await proxy("", 502);
  const file = join(directory, "videos.json");
  const now = Date.now();
  for (const invalid of [
    "{",
    JSON.stringify({ fetchedAt: now, xml: "<feed></feed>" }),
    JSON.stringify({ fetchedAt: now + 60_000, xml: long }),
    JSON.stringify({ fetchedAt: now - 7 * 86400_000, xml: long }),
    JSON.stringify({ fetchedAt: now, xml: long, padding: " ".repeat(2_000_000) })
  ]) {
    fs.writeFileSync(file, invalid);
    await proxy("videos", 502);
  }
  assert.equal(await proxy("shorts"), short);
} finally {
  globalThis.fetch = originalFetch;
  if (originalDirectory === undefined) delete process.env.YOUTUBE_CACHE_DIR;
  else process.env.YOUTUBE_CACHE_DIR = originalDirectory;
  fs.rmSync(directory, { recursive: true, force: true });
}

console.log("YouTube vérifié - deux vidéos, quatre Shorts, tri, doublons, cache, replis et limites de taille.");
