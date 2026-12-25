import assert from "node:assert/strict";
import { readdir, readFile, writeFile } from "node:fs/promises";
import vm from "node:vm";
import { workCanonicalPath } from "../lib/server/work-seo.mjs";
import { getArtefactEntries } from "./search-artefacts.mjs";
import { getGalleryEntries } from "./search-gallery.mjs";
import { getReadingEntries } from "./search-readings.mjs";
import { getTimelineEntries } from "./search-timeline.mjs";

const searchDataPath = new URL("../data/search/search-data.js", import.meta.url);
const bestiaryPath = new URL("../pages/bestiaire/bestiaire.html", import.meta.url);
const almanaxPath = new URL("../data/almanax/merydes.json", import.meta.url);

const months = [
  "Javian", "Flovor", "Martalo", "Aperirel", "Maisial", "Juinssidor",
  "Joullier", "Fraouctor", "Septange", "Octolliard", "Novamaire", "Descendre"
];
const monthOrder = new Map(months.map((month, index) => [month, index]));

const decodeHtml = (value) => String(value)
  .replace(/&nbsp;/gi, " ")
  .replaceAll("&rsquo;", "’")
  .replaceAll("&eacute;", "é")
  .replaceAll("&Eacute;", "É")
  .replace(/&amp;/gi, "&")
  .replace(/&quot;/gi, '"')
  .replace(/&#(?:x([\da-f]+)|(\d+));/gi, (_, hex, decimal) => String.fromCodePoint(parseInt(hex || decimal, hex ? 16 : 10)));
const plainText = (value) => decodeHtml(value.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim());
const brief = (value, limit = 170) => {
  const text = String(value || "").replace(/\s+/g, " ").trim();
  return text.length <= limit ? text : `${text.slice(0, limit - 1).trimEnd()}…`;
};

async function bestiaryEntries(html) {
  // Lire le même catalogue de variétés que la fenêtre du Bestiaire, sans lancer l’interface.
  const script = await readFile(new URL("../scripts/bestiaire.js", import.meta.url), "utf8");
  const start = script.indexOf("const FAMILY_VARIETIES =");
  const end = script.indexOf("const getModeFromHash", start);
  assert(start >= 0 && end > start, "Catalogue des variétés introuvable");
  const families = vm.runInNewContext(script.slice(start, end) + "FAMILY_VARIETIES;", {}, { timeout: 1000 });
  const varieties = [];
  const paths = new Set();
  const bossStart = html.search(/data-bestiary-mode-template=["']?boss\b/);
  const familiersStart = html.search(/data-bestiary-mode-template=["']?familiers\b/);
  assert(bossStart > 0 && familiersStart > bossStart, "Rubriques du bestiaire introuvables");
  const sections = [
    ["Bestiaire - Monstres", "bestiaire", html.slice(0, bossStart)],
    ["Bestiaire - Boss", "bestiaire#boss", html.slice(bossStart, familiersStart)],
    ["Bestiaire - Créatures", "bestiaire#creatures", html.slice(familiersStart)]
  ];
  const groups = sections.map(([type, href, source]) => {
    const entries = [];
    for (const article of source.matchAll(/<article\b(?=[^>]*\bbestiary-page-card\b)[\s\S]*?<\/article>/g)) {
      const card = article[0];
      const heading = card.match(/<h2\b[^>]*\bid=["']([^"']+)["'][^>]*>([\s\S]*?)<\/h2>/i);
      const title = plainText(heading?.[2] || "");
      const summary = plainText(card.match(/<p\b[^>]*\bbestiary-kicker\b[^>]*>([\s\S]*?)<\/p>/i)?.[1] || "");
      assert(title && summary, `Fiche bestiaire incomplète dans ${type}`);
      assert.doesNotMatch(title + summary, /&\w+;/, `Entité HTML non décodée dans ${title}`);
      // Même identifiant que celui de la fenêtre, y compris pour les familles.
      const slug = heading[1].replace(/^item-/, "").replace(/-title$/, "");
      assert.match(slug, /^[a-z0-9]+(?:-[a-z0-9]+)*$/, title);
      const path = `bestiaire/${slug}`;
      assert(slug !== "boss" && !paths.has(path), `Adresse du bestiaire réservée ou en double : ${path}`);
      paths.add(path);
      entries.push({ title, summary, href: path });
      const familyId = card.match(/\bdata-bestiary-family=["']([^"']+)["']/)?.[1];
      if (familyId) {
        assert(families[familyId]?.items.length, `Variétés introuvables pour ${title}`);
        for (const item of families[familyId].items) {
          varieties.push({ title: item.name, family: title, href: path });
        }
      }
    }
    const titles = new Set(entries.map(({ title }) => title));
    assert.equal(titles.size, entries.length, `Doublon dans ${type}`);
    assert(entries.length > 0, `Aucune fiche dans ${type}`);
    return { type, href, entries };
  });
  assert(varieties.length, "Aucune variété dans le Bestiaire");
  return [...groups, { type: "Bestiaire - Variété", href: "bestiaire", entries: varieties }];
}

function almanaxEntries(raw) {
  // Comme sur la page, retrouver le mois par son protecteur si la date est incomplète.
  const monthByProtector = new Map(raw.filter(entry => entry.month).map(entry => [entry.protector, entry.month]));
  const byDay = new Map();
  for (const entry of raw) {
    const month = entry.month || monthByProtector.get(entry.protector);
    if (!monthOrder.has(month)) continue;
    const day = Number(entry.dayNumber || String(entry.date || "").match(/(?:^|-)(\d{1,2})$/)?.[1]);
    if (!Number.isInteger(day) || day < 1) continue;
    const key = `${month}-${day}`;
    if (!byDay.has(key)) byDay.set(key, { ...entry, month, day });
  }
  const entries = [...byDay.values()]
    .sort((a, b) => monthOrder.get(a.month) - monthOrder.get(b.month) || a.day - b.day || a.meryde.localeCompare(b.meryde, "fr"))
    .map(({ meryde, month, day, description }) => ({
      title: meryde,
      summary: brief(`${day} ${month} · ${String(description || "").split(/(?<=[.!?…])\s+/)[0] || "Méryde de l’Almanax."}`)
    }));
  assert(entries.length > 0, "Aucune fiche Almanax");
  assert(entries.every(entry => entry.title), "Méryde sans nom dans l’Almanax");
  return { type: "Almanax - Mérydes", href: "almanax", entries };
}

// Les biographies ont leur propre page, y compris lorsqu’elles partagent
// leur titre avec la liste des membres ou des personnages de la région.
async function pageEntries() {
  const pages = [];
  for (const [directory, pattern, type] of [
    ["histoire", /^histoire-.*\.html$/, "Histoire"],
    ["groupes", /-biographie\.html$/, "Groupe"],
    ["regions", /-biographie\.html$/, "Région"]
  ]) {
    const folder = new URL(`../pages/${directory}/`, import.meta.url);
    for (const name of (await readdir(folder)).filter(file => pattern.test(file)).sort()) {
      const html = await readFile(new URL(name, folder), "utf8");
      const heading = html.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i);
      assert(heading, `Titre introuvable dans ${name}`);
      const title = plainText(heading[1]);
      const description = html.match(/<meta name="description" content="([^"]+)"/i)?.[1];
      pages.push({
        title, type, href: `pages/${directory}/${name.slice(0, -5)}`,
        summary: brief(decodeHtml(description || "")),
        ...(title.includes(" & ") ? { aliases: [title.replaceAll(" & ", " et ")] } : {})
      });
    }
  }
  return pages;
}

const sections = [
  ...await bestiaryEntries(await readFile(bestiaryPath, "utf8")),
  almanaxEntries(JSON.parse(await readFile(almanaxPath, "utf8")))
];
const existing = await readFile(searchDataPath, "utf8");
// Le serveur des tendances lit le dernier tableau en JSON strict. Le conserver intact.
const catalogue = existing.indexOf("window.KROSMOZ_SEARCH_DATA =");
assert(catalogue >= 0, "Catalogue de recherche introuvable");
const historical = JSON.parse(existing.slice(catalogue).match(/=\s*(\[[\s\S]*\])\s*;/)[1]);
const knownLinks = new Map(historical.map(entry => [entry.href.replace(/^\//, ""), entry]));
const readJson = async path => JSON.parse(await readFile(new URL(path, import.meta.url), "utf8"));
const works = await readJson("../lib/server/works-seo.json");
const chronicles = await readJson("../data/chroniques/index-public.json");
// Garder les mots-clés et les catégories plus précises des œuvres déjà référencées.
const directLinks = [
  ...getArtefactEntries(),
  ...works.map(({ title, slug, description }) => ({
    title, type: "Œuvre", href: workCanonicalPath(slug).slice(1), summary: brief(description)
  })),
  ...chronicles.map(({ title, source, href }) => ({
    title, type: "Chronique", href: href.replace(/^\//, ""), summary: source
  }))
].filter(entry => !knownLinks.has(entry.href));
// Les cartes de la frise n’ont pas toujours le même intitulé que le récit lié.
// Conserver tous les titres sans afficher plusieurs fois la même destination.
const byHref = new Map();
for (const entry of [...await pageEntries(), ...getReadingEntries(), ...getTimelineEntries()]) {
  const primary = byHref.get(entry.href) || entry;
  const aliases = new Set([...(primary.aliases || []), entry.title, knownLinks.get(entry.href)?.title]);
  aliases.delete(undefined);
  aliases.delete(primary.title);
  if (aliases.size) primary.aliases = [...aliases];
  byHref.set(entry.href, primary);
}
const links = [
  ...directLinks,
  ...[...byHref.values()].filter(entry => entry.aliases || knownLinks.get(entry.href)?.type !== entry.type),
  ...getGalleryEntries()
];
assert.equal(new Set(links.map(entry => entry.href)).size, links.length, "Lien de recherche en double");
const start = existing.indexOf("window.KROSMOZ_SEARCH_SECTIONS =");
const lines = sections.map(({ type, href, entries }) => {
  const rows = entries.map(entry => "    " + JSON.stringify(entry)).join(",\n");
  return `  {"type":${JSON.stringify(type)},"href":${JSON.stringify(href)},"entries":[\n${rows}\n  ]}`;
});
const sectionSource = `window.KROSMOZ_SEARCH_SECTIONS = [\n${lines.join(",\n")}\n];\n\n`
  + `window.KROSMOZ_SEARCH_LINKS = [\n${links.map(link => "  " + JSON.stringify(link)).join(",\n")}\n];\n\n`;
const updated = existing.slice(0, start < 0 ? catalogue : start)
  + sectionSource.replaceAll("\n", existing.includes("\r\n") ? "\r\n" : "\n")
  + existing.slice(catalogue);

if (process.argv.includes("--check")) {
  assert(existing === updated, "L’index des fiches de recherche est obsolète. Exécutez node tools/generate-search-sections.mjs.");
} else {
  await writeFile(searchDataPath, updated, "utf8");
}

console.log(sections.map(({ type, entries }) => `${type}: ${entries.length}`).join("\n"));
console.log(`${links.length} liens directs en complément du catalogue historique.`);
