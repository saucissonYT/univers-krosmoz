import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const read = path => readFileSync(new URL(path, import.meta.url), "utf8");
const entities = {
  amp: "&", apos: "'", eacute: "é", Eacute: "É", egrave: "è", Egrave: "È",
  ecirc: "ê", Ecirc: "Ê", euml: "ë", Euml: "Ë", agrave: "à", Agrave: "À",
  acirc: "â", Acirc: "Â", icirc: "î", Icirc: "Î", iuml: "ï", Iuml: "Ï",
  ocirc: "ô", Ocirc: "Ô", ugrave: "ù", Ugrave: "Ù", uuml: "ü", Uuml: "Ü",
  ccedil: "ç", Ccedil: "Ç", rsquo: "’", lsquo: "‘", ldquo: "“", rdquo: "”",
  laquo: "«", raquo: "»", oelig: "œ", OElig: "Œ", nbsp: " "
};
const decodeHtml = value => String(value || "")
  .replace(/&(#x[\da-f]+|#\d+|[a-z]+);/gi, (match, entity) => {
    if (entity.startsWith("#x")) return String.fromCodePoint(Number.parseInt(entity.slice(2), 16));
    if (entity.startsWith("#")) return String.fromCodePoint(Number.parseInt(entity.slice(1), 10));
    return entities[entity] || match;
  });
const text = value => decodeHtml(value).replace(/<[^>]+>/g, " ").replaceAll("**", "").replace(/\s+/g, " ").trim();
const brief = value => {
  const first = text(value).split(/(?<=[.!?…])\s+/)[0] || "Fiche de l’artefact.";
  return first.length <= 170 ? first : `${first.slice(0, 169).trimEnd()}…`;
};
const normalize = value => text(value).normalize("NFD").replace(/[\u0300-\u036f]/g, "")
  .toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
const canonicalName = value => normalize(value).replace(/^(?:le|la|les|l)\s+/, "");

function staticEntries() {
  const html = read("../pages/artefacts/artefacts.html");
  const rows = [];
  for (const match of html.matchAll(/<article\b(?=[^>]*\bbestiary-page-card\b)(?=[^>]*\bdata-artifact-category="([^"]+)")[^>]*>[\s\S]*?<\/article>/g)) {
    const card = match[0];
    const category = match[1];
    const heading = card.match(/<h2\b[^>]*\bid="([^"]+)"[^>]*>([\s\S]*?)<\/h2>/i);
    const description = card.match(/<div\b[^>]*\bbestiary-scroll\b[^>]*>[\s\S]*?<p\b[^>]*>([\s\S]*?)<\/p>/i);
    assert(heading, "Fiche artefact statique sans titre");
    const title = text(heading[2]);
    assert(title && description, `Fiche artefact incomplète : ${title || heading[1]}`);
    rows.push({
      title,
      type: `Artefact - ${category === "objets" ? "Objet" : "Relique"}`,
      href: `artefacts/${heading[1].replace(/^item-/, "").replace(/-title$/, "")}`,
      summary: brief(description[1])
    });
  }
  return rows;
}

function catalogEntries() {
  const context = { window: {} };
  for (const path of ["../data/artefacts-items.js", "../data/artefacts-wakfu-items.js"]) {
    vm.runInNewContext(read(path), context);
  }
  return [...context.window.KROSMOZ_ARTEFACT_ITEMS, ...context.window.KROSMOZ_WAKFU_ARTEFACT_ITEMS];
}

export function getArtefactEntries() {
  const entries = staticEntries();
  assert(entries.length, "Aucune fiche artefact statique");
  const known = new Set(entries.map(entry => canonicalName(entry.title)));
  for (const item of catalogEntries()) {
    const key = canonicalName(item.name);
    if (!key || known.has(key)) continue;
    known.add(key);
    entries.push({
      title: text(item.name),
      type: `Artefact - ${item.type === "a" ? "Relique" : "Objet"}`,
      // Même slug que les cartes ajoutées par scripts/artefacts.js et le moteur partagé.
      href: `artefacts/${key.replace(/\s+/g, "-")}`,
      summary: brief(Array.isArray(item.lore) ? item.lore[0] : item.lore)
    });
  }
  const hrefs = new Set(entries.map(entry => entry.href));
  assert.equal(hrefs.size, entries.length, "Collision d’adresse dans les fiches artefact");
  assert(entries.every(entry => /^artefacts\/[a-z0-9]+(-[a-z0-9]+)*$/.test(entry.href)), "Adresse d’artefact invalide");
  return entries;
}
