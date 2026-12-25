import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { mkdtemp, readdir, rm, rmdir } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import vm from "node:vm";
import { createNewsFeedLoader, parseNewsFeed, newsFeedUrl, newsSources } from "../lib/server/news-feed.mjs";
import { getSecurityHeaders } from "../lib/server/http.mjs";

const now = Date.parse("2026-12-04T12:00:00Z");
const emDash = String.fromCodePoint(0x2014);
const item = ({ id = "1", title = "Welsh &amp; Shedar", date = "2026-11-23", link = `https://www.jeuxonline.info/actualite/${id}/serie`, image = "https://jolstatic.fr/image.jpg" } = {}) =>
  `<item><title>${title}</title><link>${link}</link><pubDate>${date}</pubDate><description><![CDATA[<p>Un épisode inédit, à découvrir.</p>]]></description><enclosure url="${image}" /></item>`;
const rss = (...items) => `<rss version="2.0"><channel>${items.join("")}</channel></rss>`;
const xml = rss(item(), item({ id: "2", date: "2026-12-01", title: `La série d&#039;Ankama ${emDash} &mdash; &#8212; &#x2014;` }));
const parsed = parseNewsFeed(xml, now);
assert.equal(parsed[0].title, "La série d'Ankama - - - -");
const enDashTitle = `La série ${String.fromCodePoint(0x2013)} &ndash; &#8211; &#x2013;`;
assert.equal(parseNewsFeed(rss(item({ title: enDashTitle })), now)[0].title, "La série - - - -");
assert.equal(parsed[1].title, "Welsh & Shedar");
assert.equal(parsed[0].text, "Un épisode inédit, à découvrir.");
assert.equal(parseNewsFeed(rss(item(), item()), now).length, 1);
assert.equal(parseNewsFeed(rss(...Array.from({ length: 8 }, (_, i) => item({ id: String(i) }))), now).length, 5);
assert.equal(parseNewsFeed(rss(item({ title: "Équilibrage des classes DOFUS" })), now).length, 0);
for (const options of [{ date: "invalid" }, { date: "2099-01-01" }, { link: "javascript:alert(1)" }, { link: "https://jeuxonline.info.evil.test/a" }]) {
  assert.equal(parseNewsFeed(rss(item(options)), now).length, 0);
}
assert.match(parseNewsFeed(rss(item({ image: "https://evil.test/image.jpg" })), now)[0].image, /^\/assets\//);
assert.throws(() => parseNewsFeed("<html>Erreur</html>"), /news_invalid_feed/);
assert.throws(() => parseNewsFeed('<!DOCTYPE rss SYSTEM "file:///secret">' + xml), /news_invalid_feed/);

let time = now;
let calls = 0;
let fail = false;
const load = createNewsFeedLoader({ sources: newsSources.filter(feed => feed.url === newsFeedUrl), now: () => time, fetchImpl: async (url, options) => {
  calls++;
  assert.equal(url, newsFeedUrl);
  assert.equal(options.redirect, "error");
  if (fail) throw new Error("offline");
  return new Response(xml);
} });
const [first, concurrent] = await Promise.all([load(), load()]);
assert.deepEqual(first, concurrent);
assert.equal(calls, 1);
await load();
assert.equal(calls, 1);
time += 300_001;
await load();
assert.equal(calls, 2);
fail = true;
time += 300_001;
assert.equal((await load()).stale, true);
await load();
assert.equal(calls, 3, "Une panne ne doit pas déclencher une requête distante à chaque visite");
time += 86_400_001;
await assert.rejects(load(), /news_unavailable/);
for (const response of [new Response("erreur", { status: 503 }), new Response("<html>Erreur</html>"), new Response(rss()), new Response("x", { headers: { "content-length": "1000001" } })]) {
  await assert.rejects(createNewsFeedLoader({ fetchImpl: async () => response })(), /news_unavailable/);
}
assert.match(getSecurityHeaders("html")["content-security-policy"], /img-src[^;]*https:\/\/jolstatic\.fr/);

const official = (url, id, title, day) => `<item><title><![CDATA[${title}]]></title>
  <link><![CDATA[${new URL(url).origin}/fr/mmorpg/actualites/news/${id}]]></link>
  <description><![CDATA[Un &eacute;v&eacute;nement d&rsquo;hiver !<img src="https://static.ankama.com/actu.jpg">]]></description>
  <pubDate>2026-12-0${day}T08:00:00Z</pubDate></item>`;
const waven = newsSources.find(feed => feed.source === "WAVEN");
const wavenLink = "https://store.steampowered.com/news/app/2343650/view/675132895796398398";
const wavenXml = rss(`<item><title>Version 0.23.7</title><link><![CDATA[${wavenLink}]]></link>
  <description>&lt;div&gt;Mise à jour de WAVEN&lt;/div&gt;</description>
  <pubDate>Tue, 29 Sep 2026 07:48:57 +0000</pubDate></item>`);
assert.equal(parseNewsFeed(wavenXml.replace("2343650", "999"), now, waven).length, 0);
const feeds = new Map(newsSources.map(({ url, source }) => [url, url === newsFeedUrl ? xml : url === waven.url ? wavenXml : rss(
  official(url, 1, "Annonce commune !", 4),
  official(url, 2, source + " en hiver", 3),
  official(url, 3, source + " en automne", 2)
)]));
const combined = () => createNewsFeedLoader({ now: () => now, fetchImpl: async url => {
  if (!feeds.has(url)) throw new Error("offline");
  return new Response(feeds.get(url));
} })();
const mixed = await combined();
assert.equal(mixed.items.length, 5);
assert.equal(new Set(mixed.items.map(i => i.source)).size, 5);
const announcement = mixed.items.find(i => i.source === "WAVEN");
assert.equal(announcement.href, wavenLink + "?l=french");
assert.equal(announcement.text, "Mise à jour de WAVEN");
assert.equal(announcement.image, "/assets/oeuvres/waven-jeu.webp");
assert.equal(new Set(mixed.items.map(i => i.title)).size, 5);
assert.equal(mixed.items[0].text, "Un événement d’hiver !");
assert.match(mixed.items[0].image, /^\/api\/news-images\//);
assert.deepEqual(mixed.items.map(i => i.date), mixed.items.map(i => i.date).sort().reverse());
feeds.delete(newsSources[0].url);
const partial = await combined();
assert.equal(partial.items.length, 4);
assert.equal(new Set(partial.items.map(i => i.source)).size, 4);
feeds.delete(newsSources[1].url);
assert.equal((await combined()).items.length, 3);
assert.equal(parseNewsFeed(feeds.get(newsSources[2].url), now, newsSources[0]).length, 0);

// After a server restart, the last real RSS response remains available during an outage.
const cacheDirectory = await mkdtemp(join(tmpdir(), "krosmoz-news-"));
try {
  const sources = newsSources.filter(feed => feed.url === newsFeedUrl);
  const online = createNewsFeedLoader({ now: () => now, sources, cacheDirectory, fetchImpl: async () => new Response(xml) });
  const saved = await online();
  const offline = createNewsFeedLoader({ now: () => now + 300_001, sources, cacheDirectory, fetchImpl: async () => { throw new Error("offline"); } });
  const restored = await offline();
  assert.deepEqual(restored.items, saved.items);
  assert.equal(restored.updatedAt, saved.updatedAt);
  assert.equal(restored.stale, true);
  const expired = createNewsFeedLoader({ now: () => now + 86_400_001, sources, cacheDirectory, fetchImpl: async () => { throw new Error("offline"); } });
  await assert.rejects(expired(), /news_unavailable/);
} finally {
  for (const file of await readdir(cacheDirectory)) await rm(join(cacheDirectory, file));
  await rmdir(cacheDirectory);
}

// Les actualités restent accessibles sur l’accueil, entre les tendances et le DLE.
const home = readFileSync("index.html", "utf8");
assert.match(home, /id="home-trending-title"[\s\S]*id="actualites"[\s\S]*data-news-grid[\s\S]*id="home-discover-title"/);
assert.match(home, /scripts\/news-feed\.js[^>]*defer[\s\S]*scripts\/actualites\.js[^>]*defer/);
assert.doesNotMatch(home, /href="\/actualites"/);
assert.doesNotMatch(readFileSync("scripts/site-common.js", "utf8"), /label: "Actualités"/);
const script = readFileSync("scripts/actualites.js", "utf8");
async function checkUi(payload, failure = false) {
  const element = () => ({ children: [], textContent: "", hidden: true, classList: { toggle() {} },
    append(...nodes) { this.children.push(...nodes); }, replaceChildren(...nodes) { this.children = nodes; },
    setAttribute() {}, addEventListener(type, cb) { this[type] = cb; } });
  const grid = element();
  const empty = element();
  const retry = element();
  let resolveNews;
  let newsCalls = 0;
  const pending = new Promise(resolve => { resolveNews = resolve; });
  const context = {
    URL, Intl, Date, AbortSignal,
    document: {
      body: element(), createElement: element, createTextNode: textContent => ({ textContent }), addEventListener() {},
      querySelector: selector => ({ '[data-news-grid]': grid, '[data-news-status]': empty, '[data-news-retry]': retry }[selector] || null)
    },
    window: { location: { origin: 'https://univers-krosmoz.fr' } },
    fetch: url => {
      if (url !== '/api/news-feed') return new Promise(() => {});
      newsCalls++;
      return pending;
    }
  };
  vm.runInNewContext(readFileSync("scripts/news-feed.js", "utf8"), context);
  vm.runInNewContext(script, context);
  assert.match(empty.textContent, /Chargement des actualités/);
  resolveNews({ ok: !failure, json: async () => payload });
  await new Promise(resolve => setImmediate(resolve));
  if (failure) {
    assert.match(empty.textContent, /temporairement indisponibles/);
    assert.equal(grid.children.length, 0);
    assert.equal(retry.hidden, false);
    retry.click();
    assert.equal(newsCalls, 2);
  } else if (!payload.items.length) {
    assert.equal(grid.children.length, 0);
    assert.equal(empty.hidden, false);
    assert.equal(retry.hidden, false);
  } else {
    assert.equal(grid.children.length, payload.items.length);
    assert.equal(grid.children[0].href, parsed[0].href);
    assert.equal(grid.children[0].children[0].children[0].loading, "lazy");
    assert.equal(empty.hidden, !payload.stale);
    assert.equal(retry.hidden, true);
    assert.equal(newsCalls, 1);
  }
}
await checkUi(first);
await checkUi({ items: [] });
await checkUi({ ...first, stale: true });
await checkUi(null, true);
console.log("Actualités : RSS, tri, filtrage, liens, cache, requêtes simultanées, panne et affichage vérifiés.");
