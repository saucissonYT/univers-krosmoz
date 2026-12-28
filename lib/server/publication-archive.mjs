import { randomUUID } from "node:crypto";

const enDash = String.fromCodePoint(0x2013);
const emDash = String.fromCodePoint(0x2014);

// Sujets tirés des titres des shorts dont le flux ne fournit que la présentation de la chaîne.
const shortTopics = new Map([
  ["oudM9A5ofK4", "Frida et la puissance militaire de la Nouvelle-Sufokia."],
  ["XqQK_nrCcms", "Elaine pourrait-elle devenir la reine des pirates ?"],
  ["S2qQ9WBBcUA", "Madagaskan mérite-t-il sa réputation de redoutable assassin du Krosmoz ?"],
  ["PkXJMNHNjzg", "Elely de Percedal pourrait-elle devenir la déesse Iop dans Waven ?"],
  ["JRwnsnJ26YY", "Portrait de Jahash Jurgen, Huppermage de Bonta."],
  ["osyr9FuYP0U", "Khan Karkass et sa légende au-delà des terrains de Boufbowl."],
  ["dP6zzBR_4MI", "Quelle place occupe Kriss la Krass parmi les grands joueurs de Boufbowl ?"],
  ["dKutMo1DFjM", "Baltazar et les six Dofus éliatropes."],
  ["diQToFBjIt8", "Pourquoi Adamaï divise-t-il les fans de Wakfu ?"],
  ["ioQwMGxWmCs", "Le rôle d’Oropo dans les cataclysmes du Monde des Douze."],
  ["skPCOfDKRVg", "Coqueline a-t-elle pris la place d’Osamodas dans Waven ?"],
  ["ys3xF4VOnPk", "L’hypothèse d’un enfant de Kali et Poo."],
  ["Sfx5aNT8c6M", "Les sentiments de Dame Echo pour Oropo et leur influence sur ses choix."],
  ["LoDI-9y0Udc", "Le passé de Luis, la maison de Joris et Kerubim qui dévorait les Douziens."]
]);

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
  const characters = new Map();
  const externalVideos = new Map();
  for (const { id, title, character, citation, href } of featured) {
    if (href) externalVideos.set(id, href);
    if (!characters.has(id)) characters.set(id, new Set());
    if (character) characters.get(id).add(character);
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
        // Ne pas indexer la signature promotionnelle commune à toute la chaîne.
        video.text = item.text.split(/Ici, on explore le Krosmoz sous toutes ses formes/i)[0].trim();
        if (!video.text) video.text = shortTopics.get(key) || "";
        if (!video.text && characters.get(key)?.size) {
          const names = [...characters.get(key)];
          video.text = (names.length === 1 ? "Fiche associée · " : "Fiches associées · ") + names.join(", ");
        }
        if (externalVideos.has(key)) video.href = externalVideos.get(key);
        return video;
      });
      snapshot = { items, revision: randomUUID() };
    }
    return knownRevision === snapshot.revision ? { revision: knownRevision } : snapshot;
  }
  return { record, list };
}
