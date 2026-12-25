import { randomUUID } from "node:crypto";

const enDash = String.fromCodePoint(0x2013);
const emDash = String.fromCodePoint(0x2014);

// Une vidéo reste la même publication quand le flux général la présente comme
// /watch et que la playlist dédiée l'identifie ensuite comme un Short.
export function createPublicationArchive(database, featured = []) {
  database.exec(`
    CREATE TABLE IF NOT EXISTS search_publications (
      publication_key TEXT PRIMARY KEY,
      kind TEXT NOT NULL CHECK (kind IN ('article', 'video', 'short')),
      title TEXT NOT NULL,
      source TEXT NOT NULL,
      published TEXT NOT NULL,
      summary TEXT NOT NULL,
      kicker TEXT NOT NULL
    )
  `);
  const insert = database.prepare(`
    INSERT INTO search_publications (publication_key, kind, title, source, published, summary, kicker)
    VALUES (@key, @kind, @title, @source, @date, @text, @kicker)
    ON CONFLICT(publication_key) DO UPDATE SET
      kind = CASE WHEN kind = 'short' THEN kind ELSE excluded.kind END,
      title = excluded.title, source = excluded.source, kicker = excluded.kicker,
      published = coalesce(nullif(excluded.published, ''), published),
      summary = coalesce(nullif(excluded.summary, ''), summary)
    WHERE (NOT @backup OR (source = 'YouTube' AND
      (excluded.source != 'YouTube' OR (published = '' AND excluded.published != '')))) AND (
      (kind != 'short' AND kind != excluded.kind)
      OR title != excluded.title OR source != excluded.source OR kicker != excluded.kicker
      OR (excluded.published != '' AND published != excluded.published)
      OR (excluded.summary != '' AND summary != excluded.summary)
    )
  `);
  const read = database.prepare(`
    SELECT publication_key, kind, title, source, published AS date, summary AS text, kicker
    FROM search_publications ORDER BY published DESC, rowid
  `);
  let snapshot;
  const record = database.transaction((items, backup = false) => {
    for (const { kind, id, href, title, source, date = "", text = "", kicker = "" } of items) {
      const key = kind === "article" ? href : id;
      if (!title || !source || !key) continue;
      if (kind === "article" ? !key.startsWith("https://") : !/^[\w-]{11}$/.test(key)) continue;
      if (insert.run({ key, kind, title, source, date, text, kicker, backup: Number(backup) }).changes) {
        snapshot = null;
      }
    }
  });

  // Plusieurs fiches ou passages peuvent citer la même vidéo sous des noms différents.
  const references = new Map();
  const externalVideos = new Map();
  for (const { id, title, character, citation, href } of featured) {
    if (href) externalVideos.set(id, href);
    if (!references.has(id)) references.set(id, new Set());
    const terms = references.get(id);
    terms.add(title).add(character);
    if (citation && !/^\d+$/.test(citation)) terms.add(citation);
  }
  record(featured, true);

  // La recherche reste locale au navigateur. Les requêtes des visiteurs ne
  // sont jamais envoyées au serveur et une version déjà chargée n'est pas renvoyée.
  function list(knownRevision) {
    if (!snapshot) {
      const items = read.all().map(({ publication_key: key, ...item }) => {
        // Les publications déjà archivées peuvent précéder le nettoyage des flux.
        for (const field of ["title", "source", "text", "kicker"]) {
          item[field] = item[field].replaceAll(enDash, "-").replaceAll(emDash, "-");
        }
        if (item.kind === "article") return { ...item, href: key };
        const keywords = [...(references.get(key) || [])].filter(value => value !== item.title);
        const video = { ...item, id: key, keywords };
        if (externalVideos.has(key)) video.href = externalVideos.get(key);
        return video;
      });
      snapshot = { items, revision: randomUUID() };
    }
    return knownRevision === snapshot.revision ? { revision: knownRevision } : snapshot;
  }
  return { record, list };
}
