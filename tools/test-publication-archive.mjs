import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import Database from "better-sqlite3";
import { createNewsFeedLoader, newsSources } from "../lib/server/news-feed.mjs";
import { createPublicationArchive } from "../lib/server/publication-archive.mjs";
import { scanLatestFiches } from "../lib/server/latest-fiches.mjs";
import { characterPublications } from "../lib/server/youtube-publications.mjs";
import { fileURLToPath } from "node:url";

const directory = mkdtempSync(join(tmpdir(), "krosmoz-archive-"));
const file = join(directory, "test.sqlite");
let db = new Database(file);
try {
  let now = Date.parse("2026-12-24T11:00:00Z");
  let xml = "";
  const news = (first, count) => "<rss><channel>" + Array.from({ length: count }, (_, n) =>
    `<item><title>Le tournoi ${first + n}</title><link>https://www.dofus.com/fr/news/${first + n}</link>
    <pubDate>2026-12-20</pubDate><description>Découverte du Kolizéum</description></item>`).join("") + "</channel></rss>";
  const options = {
    cacheDirectory: directory, sources: newsSources.filter(feed => feed.source === "DOFUS"),
    now: () => now, fetchImpl: async () => new Response(xml)
  };
  // Simuler le dernier cache du site avant l'arrivée de l'historique.
  xml = news(1, 8);
  assert.equal((await createNewsFeedLoader(options)()).items.length, 1);
  now += 2 * 86_400_000;
  const archive = createPublicationArchive(db);
  const load = createNewsFeedLoader({ ...options, onPublications: archive.record });
  xml = news(8, 2);
  assert.equal((await load()).items.length, 1);
  assert.equal(archive.list().items.length, 9, "Reprise du cache expiré, au-delà des cinq titres et sans doublon");
  const video = { id: "VideoId0001", title: "L’île de Moon", kind: "video", source: "Zaki Wakfu", text: "Le masque", date: "2026-12-22" };
  archive.record([video, { ...video, id: "VideoId0002" }]);
  const { revision } = archive.list();
  archive.record([video]);
  assert.deepEqual(archive.list(revision), { revision }, "Un flux inchangé ne renvoie pas le catalogue");
  archive.record([{ ...video, kind: "short" }]);
  archive.record([{ ...video, title: "Moon", date: "", text: "" }]);
  archive.record([video], true);
  const changed = archive.list(revision);
  assert.equal(changed.items.length, 11);
  assert.deepEqual(changed.items.find(item => item.id === video.id), {
    ...video, title: "Moon", kind: "short", kicker: "", keywords: []
  }, "Un lien /watch ou une ancienne sauvegarde n'efface pas les métadonnées");
  now += 300_001;
  xml = news(10, 1);
  await load();
  const expected = archive.list().items;
  assert.equal(expected.length, 12);
  db.close();
  db = new Database(file);
  const restored = createPublicationArchive(db);
  const offline = createNewsFeedLoader({ ...options, now: () => now + 86_400_001,
    fetchImpl: async () => { throw new Error("offline"); }, onPublications: restored.record });
  await assert.rejects(offline(), /news_unavailable/);
  assert.deepEqual(restored.list().items, expected, "Historique conservé après redémarrage et perte des flux");
  const references = [];
  await scanLatestFiches(fileURLToPath(new URL("../", import.meta.url)), (html, character) => {
    const videos = characterPublications(html, character);
    // Recensement indépendant de toutes les destinations, y compris les notes et les doublons.
    const links = [...html.matchAll(/<a\b[^>]*\shref\s*=\s*["'](https?:\/\/(?:youtu\.be|(?:www\.|m\.)?youtube(?:-nocookie)?\.com)\/[^"']+)["']/gi)];
    const ids = links.flatMap(([, href]) => {
      const url = new URL(href.replaceAll("&amp;", "&"));
      if (url.pathname === "/watch") return [url.searchParams.get("v")];
      if (url.hostname === "youtu.be" || /^\/(shorts|embed|live)\//.test(url.pathname)) {
        return [url.pathname.split("/").filter(Boolean).at(-1)];
      }
      return [];
    });
    assert.deepEqual(videos.map(item => item.id), ids, character);
    references.push(...videos);
  });
  const seeded = createPublicationArchive(db, references);
  const catalog = seeded.list().items;
  const uniqueIds = new Set(references.map(row => row.id));
  assert.equal(catalog.length, expected.length + uniqueIds.size);
  for (const card of references) {
    const row = catalog.find(item => item.id === card.id);
    assert.equal(row.kind, card.kind);
    assert.ok(row.text.includes(card.character), card.title);
    if (card.href) assert.equal(row.href, card.href);
    const names = [row.title, ...row.keywords];
    assert.ok(names.includes(card.character));
    assert.ok(names.includes(card.title));
    if (card.citation && !/^\d+$/.test(card.citation)) assert.ok(names.includes(card.citation));
  }
  const [sample] = references;
  const signature = "Ici, on explore le Krosmoz sous toutes ses formes : WAKFU, DOFUS";
  seeded.record([{ ...video, id: "XqQK_nrCcms", kind: "short", text: signature }]);
  assert.match(seeded.list().items.find(item => item.id === "XqQK_nrCcms").text, /Elaine/);
  seeded.record([{ ...video, id: "XqQK_nrCcms", kind: "short", text: "Le récit d’Elaine. " + signature }]);
  assert.equal(seeded.list().items.find(item => item.id === "XqQK_nrCcms").text, "Le récit d’Elaine.");
  seeded.record([{ ...sample, source: "Zaki Wakfu", title: "Titre complet" }], true);
  const merged = seeded.list().items.find(item => item.id === sample.id);
  assert.equal(merged.title, "Titre complet");
  assert.ok(merged.keywords.includes(sample.title));
  const archived = `Moon ${String.fromCodePoint(0x2014)} L’île ${String.fromCodePoint(0x2013)} Partie 1`;
  seeded.record([{ ...video, title: archived, text: archived }]);
  const archivedVideo = seeded.list().items.find(item => item.id === video.id);
  assert.equal(archivedVideo.title, "Moon - L’île - Partie 1");
  assert.equal(archivedVideo.text, "Moon - L’île - Partie 1");
  console.log(`${references.length} liens YouTube vérifiés dans les cartes et les sources des fiches, soit ${uniqueIds.size} vidéos distinctes.`);
  console.log("Historique SQLite vérifié, y compris reprise, doublons, mises à jour et panne des flux.");
} finally {
  if (db.open) db.close();
  rmSync(directory, { recursive: true, force: true });
}
