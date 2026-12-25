import assert from "node:assert/strict";
import fs from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { characterPublications, parseYouTubePublications } from "../lib/server/youtube-publications.mjs";

const videoId = "VideoId0001";
const shortId = "ShortId0001";
const mixedId = "MixedId0001";
const emDash = String.fromCodePoint(0x2014);
const references = characterPublications(`
  <li><cite>Welsh &amp; Shedar</cite>, épisodes 6,
    <a href="https://www.youtube.com/watch?list=exemple&amp;v=${videoId}&amp;t=77s">7</a></li>
  <li><a href="https://youtu.be/${videoId}?t=90" data-youtube-external title="Le retour de Shedar">Le retour de <em>Shedar</em></a></li>
  <a href="https://youtube.com/shorts/${shortId}">La chaufferie de Merkator</a>
  <a href="https://www.youtube.com.evil.test/watch?v=${mixedId}">Autre site</a>
  <a href="https://www.youtube.com/@ZakiWakfu">Chaîne</a>
  <a href="https://www.youtube.com/watch?v=invalide">Sans vidéo</a>
`, "Shedar");
assert.deepEqual(references.map(({ id, kind, title }) => [id, kind, title]), [
  [videoId, "video", "Welsh & Shedar - Épisode 7"],
  [videoId, "video", "Le retour de Shedar"],
  [shortId, "short", "La chaufferie de Merkator"]
]);
assert.equal(references[0].href, undefined);
assert.equal(references[1].href, `https://youtu.be/${videoId}?t=90`);
const episode = characterPublications(`<a href="https://www.youtube.com/watch?v=${mixedId}" title="Épisode 7 ${emDash} Le repas de Zabelle &mdash; &#8212; &#x2014;">7</a>`, "Bakara");
assert.equal(episode[0].title, "Épisode 7 - Le repas de Zabelle - - -");
const enDashTitle = `Épisode 7 ${String.fromCodePoint(0x2013)} &ndash; &#8211; &#x2013;`;
const otherEpisode = characterPublications(`<a href="https://www.youtube.com/watch?v=${mixedId}" title="${enDashTitle}">7</a>`, "Bakara");
assert.equal(otherEpisode[0].title, "Épisode 7 - - - -");
const feed = (entries) => `<feed>${entries.map(entry => `<entry>
  <yt:videoId>${entry.id}</yt:videoId><title><![CDATA[${entry.title}]]></title>
  <summary>${entry.text || ""}</summary><published>${entry.date || "invalide"}</published>
  <link rel="alternate" href="${entry.url || `https://www.youtube.com/watch?v=${entry.id}`}"/>
</entry>`).join("")}</feed>`;

assert.deepEqual(parseYouTubePublications(feed([{ id: videoId, title: "Le &amp; grand &lt;test&gt;", text: "<b>Résumé</b> &amp; détails", date: "2026-12-24T10:00:00Z" }]), "video"), [{
  kind: "video", id: videoId, title: "Le & grand <test>", source: "Zaki Wakfu", date: "2026-12-24T10:00:00.000Z", text: "Résumé & détails"
}]);
assert.deepEqual(parseYouTubePublications(feed([{ id: "court", title: "Invalide" }]), "short"), []);
assert.equal(parseYouTubePublications(feed([{ id: shortId, title: "Short", url: `https://www.youtube.com/shorts/${shortId}` }]))[0].kind, "short");

const directory = fs.mkdtempSync(join(tmpdir(), "krosmoz-youtube-publications-"));
const oldDirectory = process.env.YOUTUBE_CACHE_DIR;
const originalFetch = globalThis.fetch;
try {
  fs.writeFileSync(join(directory, "videos.json"), JSON.stringify({ fetchedAt: 1, xml: feed([{ id: videoId, title: "Long conservé" }]) }));
  fs.writeFileSync(join(directory, "shorts.json"), JSON.stringify({ fetchedAt: 1, xml: feed([{ id: shortId, title: "Short conservé", url: `https://www.youtube.com/watch?v=${shortId}` }]) }));
  process.env.YOUTUBE_CACHE_DIR = directory;
  const routes = await import(`../lib/server/routes.mjs?publications=${Date.now()}`);
  const stored = await routes.loadStoredYouTubePublications();
  assert.deepEqual(stored.map(item => [item.id, item.kind]), [[shortId, "short"], [videoId, "video"]]);

  const received = [];
  const unsubscribe = routes.subscribeYouTubePublications(items => received.push(...items));
  globalThis.fetch = async () => new Response(feed([{ id: mixedId, title: "Publication fraîche" }]));
  const refreshed = await routes.refreshYouTubePublications();
  assert.equal(refreshed.filter(result => result.status === "fulfilled").length, 3);
  await routes.refreshYouTubePublications();
  assert.equal(received.length, 3, "Pas de nouvelle insertion depuis le cache en mémoire");
  unsubscribe();
  assert.deepEqual(received.map(item => item.kind).sort(), ["short", "video", "video"]);
} finally {
  globalThis.fetch = originalFetch;
  if (oldDirectory === undefined) delete process.env.YOUTUBE_CACHE_DIR;
  else process.env.YOUTUBE_CACHE_DIR = oldDirectory;
  fs.rmSync(directory, { recursive: true, force: true });
}

console.log("Publications YouTube vérifiées - XML, priorités, sauvegardes et abonnement.");
