import { readFile, readdir } from "node:fs/promises";
import { join } from "node:path";

const CATEGORIES = {
  personnages: ["personnage", "Personnage"],
  regions: ["region", "Région"],
  groupes: ["groupe", "Groupe"],
  histoire: ["histoire", "Histoire"],
  artefacts: ["artefact", "Artefact"],
  bestiaire: ["bestiaire", "Bestiaire"],
  chronologies: ["chronologie", "Chronologie"],
  almanax: ["almanax", "Almanax"],
  jeux: ["jeu", "Jeu"],
  media: ["media", "Média"],
  lexique: ["lexique", "Lexique"]
};
const EXCLUDED = new Set(["index", "oeuvre-detail", "oeuvres"]);

function decodeText(value) {
  const entities = { amp: "&", quot: '"', apos: "'", lt: "<", gt: ">", nbsp: " " };
  return value.replace(/&(#x[\da-f]+|#\d+|amp|quot|apos|lt|gt|nbsp);/gi, (match, entity) => {
    if (!entity.startsWith("#")) return entities[entity.toLowerCase()];
    const point = entity[1].toLowerCase() === "x" ? parseInt(entity.slice(2), 16) : Number(entity.slice(1));
    return point > 0 && point <= 0x10ffff ? String.fromCodePoint(point) : match;
  });
}

function attributes(tag) {
  return Object.fromEntries([...tag.matchAll(/([\w:-]+)\s*=\s*(["'])(.*?)\2/gs)]
    .map((match) => [match[1].toLowerCase(), decodeText(match[3])]));
}

// Les fichiers réellement présents font foi, sans dépendre du catalogue de recherche.
export async function scanLatestFiches(root, onCharacter, onPage) {
  const items = [];
  async function visit(directory, categoryDirectory) {
    let entries;
    try { entries = await readdir(join(root, directory), { withFileTypes: true }); }
    catch (error) { if (error.code === "ENOENT") return; throw error; }
    for (const entry of entries) {
      const file = `${directory}/${entry.name}`;
      if (entry.isDirectory()) { await visit(file, categoryDirectory); continue; }
      if (!entry.isFile() || !entry.name.endsWith(".html")) continue;
      const slug = entry.name.slice(0, -5);
      if (slug === categoryDirectory || EXCLUDED.has(slug)) continue;
      const html = await readFile(join(root, file), "utf8");
      const metas = [...html.matchAll(/<meta\b[^>]*>/gi)].map((match) => attributes(match[0]));
      if (metas.some((meta) => /^(?:robots|googlebot)$/i.test(meta.name || "") && /\bnoindex\b/i.test(meta.content || ""))) continue;
      if (metas.some((meta) => /^refresh$/i.test(meta["http-equiv"] || ""))) continue;
      const heading = html.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i)?.[1];
      if (!heading) continue;
      const title = decodeText(heading.replace(/<[^>]*>/g, "")).replace(/\s+/g, " ").trim();
      if (!title) continue;
      if (categoryDirectory === "personnages") onCharacter?.(html, title);
      const url = `/${file.slice(0, -5)}`;
      onPage?.(url, html);
      let image = "/assets/logo-krosmoz.webp";
      const declaredImage = metas.find((meta) => meta.property?.toLowerCase() === "og:image")?.content;
      if (declaredImage) {
        try {
          const resolved = new URL(declaredImage, `https://univers-krosmoz.fr${url}`);
          if (resolved.origin === "https://univers-krosmoz.fr" && resolved.pathname.startsWith("/assets/")) image = resolved.pathname;
        } catch { /* Une métadonnée invalide conserve le visuel par défaut. */ }
      }
      const [category, categoryLabel] = CATEGORIES[categoryDirectory];
      items.push({ title, category, categoryLabel, url, image });
    }
  }
  for (const directory of Object.keys(CATEGORIES)) await visit(`pages/${directory}`, directory);
  return items;
}

export async function initializeLatestFiches({ root, database, now = new Date(), baseline, preferences, onCharacter, onPage }) {
  baseline ??= JSON.parse(await readFile(new URL("./latest-fiches-baseline.json", import.meta.url), "utf8"));
  preferences ??= JSON.parse(await readFile(new URL("./latest-fiches-preferences.json", import.meta.url), "utf8"));
  const excludedUrls = new Set(preferences.excludedUrls || []);
  const sameDateOrder = new Map((preferences.sameDateOrder || []).map((url, index) => [url, index]));
  const items = await scanLatestFiches(root, onCharacter, onPage);
  database.exec(`CREATE TABLE IF NOT EXISTS latest_fiches (
    url TEXT PRIMARY KEY,
    added_at TEXT NOT NULL
  )`);
  const insert = database.prepare("INSERT OR IGNORE INTO latest_fiches (url, added_at) VALUES (?, ?)");
  const find = database.prepare("SELECT added_at FROM latest_fiches WHERE url = ?");
  // Conserver aussi les dates des pages supprimées : une restauration ne les rajeunit pas.
  database.exec("BEGIN");
  try {
    for (const item of items) {
      insert.run(item.url, baseline[item.url] || now.toISOString());
      item.addedAt = find.get(item.url).added_at;
    }
    database.exec("COMMIT");
  } catch (error) {
    database.exec("ROLLBACK");
    throw error;
  }
  // Dans les nouveautés, privilégier la fiche courte des groupes et des régions.
  // Sans fiche courte publiée, le récit reste éligible. Chaque page garde sa date.
  const publishedUrls = new Set(items.map(item => item.url));
  const biographySuffix = "-biographie";
  return items.filter(({ url, category }) => {
    if (excludedUrls.has(url)) return false;
    if (category !== "groupe" && category !== "region") return true;
    return !url.endsWith(biographySuffix) || !publishedUrls.has(url.slice(0, -biographySuffix.length));
  })
    .sort((a, b) => b.addedAt.localeCompare(a.addedAt)
      || (sameDateOrder.get(a.url) ?? Number.MAX_SAFE_INTEGER) - (sameDateOrder.get(b.url) ?? Number.MAX_SAFE_INTEGER)
      || a.url.localeCompare(b.url))
    .slice(0, 5);
}
