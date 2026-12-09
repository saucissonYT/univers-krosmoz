import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { createNewsFeedLoader, parseNewsFeed, newsFeedUrl } from "../lib/server/news-feed.mjs";
import { getSecurityHeaders } from "../lib/server/http.mjs";

const now = Date.parse("2026-12-04T12:00:00Z");
const item = ({ id = "1", title = "Welsh &amp; Shedar", date = "2026-11-23", link = `https://www.jeuxonline.info/actualite/${id}/serie`, image = "https://jolstatic.fr/image.jpg" } = {}) =>
  `<item><title>${title}</title><link>${link}</link><pubDate>${date}</pubDate><description><![CDATA[<p>Un épisode inédit, à découvrir.</p>]]></description><enclosure url="${image}" /></item>`;
const rss = (...items) => `<rss version="2.0"><channel>${items.join("")}</channel></rss>`;
const xml = rss(item(), item({ id: "2", date: "2026-12-01", title: "La série d&#039;Ankama" }));
const parsed = parseNewsFeed(xml, now);
assert.equal(parsed[0].title, "La série d'Ankama");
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
const load = createNewsFeedLoader({ now: () => time, fetchImpl: async (url, options) => {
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

// Exécution du contrôleur Explorer avec un DOM minimal : arrivée directe, navigation et erreurs.
const script = readFileSync("scripts/explorer.js", "utf8");
async function checkUi(payload, failure = false) {
  const element = () => ({ innerHTML: "", textContent: "", hidden: true, classList: { toggle() {} }, setAttribute() {}, addEventListener(type, cb) { this[type] = cb; } });
  const grid = element();
  const empty = element();
  const tabs = ["actualites", "jeux"].map(category => ({ ...element(), dataset: { explorerFilter: category } }));
  let resolveNews;
  let newsCalls = 0;
  const pending = new Promise(resolve => { resolveNews = resolve; });
  const context = {
    URLSearchParams, Intl, Date, AbortSignal,
    document: {
      body: element(), addEventListener() {},
      querySelector: selector => ({ '[data-explorer-grid]': grid, '[data-explorer-empty]': empty }[selector] || null),
      querySelectorAll: selector => selector === '[data-explorer-filter]' ? tabs : []
    },
    window: { location: { search: '?category=actualites' }, addEventListener() {} },
    fetch: url => {
      if (url !== '/api/news-feed') return new Promise(() => {});
      newsCalls++;
      return pending;
    }
  };
  vm.runInNewContext(script, context);
  assert.match(empty.textContent, /Chargement des actualités/);
  resolveNews({ ok: !failure, json: async () => payload });
  await new Promise(resolve => setImmediate(resolve));
  if (failure) {
    assert.match(empty.textContent, /temporairement indisponibles/);
    assert.equal(grid.innerHTML, '');
  } else {
    assert.match(grid.innerHTML, /Welsh &amp; Shedar/);
    assert.equal(empty.hidden, !payload.stale);
    tabs[1].click();
    tabs[0].click();
    if (!payload.stale) assert.equal(newsCalls, 1);
  }
}
await checkUi(first);
await checkUi({ ...first, stale: true });
await checkUi(null, true);
console.log("Actualités : RSS, tri, filtrage, liens, cache, requêtes simultanées, panne et affichage vérifiés.");
