// node tools/generate-character-links.mjs [--check]
// Rejouer après modification des cartes, des sous-titres des fiches, de la navigation ou des portraits du SVG.
import { readFile, writeFile } from "node:fs/promises";

const file = path => new URL("../" + path, import.meta.url);
// Conserver l'URL publique historique, y compris pour les serveurs déjà en cours.
const target = file("data/personnages/character-links.json");
const cards = await readFile(file("pages/personnages/personnages.html"), "utf8");
const tree = await readFile(file("pages/media/arbre-affinites.html"), "utf8");
// La navigation et les noms employés dans les œuvres sont édités à la main.
const source = await readFile(target, "utf8");
const { characters, relatedCharacters: previous } = JSON.parse(source);
const previousBySlug = new Map(previous.map(card => [card.href, card]));

const entities = { amp: "&", quot: '"', apos: "'", lt: "<", gt: ">", nbsp: "\u00a0" };
const decode = value => value.replace(/&(#x[\da-f]+|#\d+|\w+);/gi, (_, key) => {
  if (key.startsWith("#")) return String.fromCodePoint(Number(key.slice(1).replace(/^x/i, "0x")));
  if (!Object.hasOwn(entities, key)) throw new Error("Entité HTML non gérée " + key);
  return entities[key];
});
const attributes = tag => Object.fromEntries([...tag.matchAll(/([\w-]+)="([^"]*)"/g)]
  .map(([, key, value]) => [key, decode(value)]));

function readCards(section) {
  const grid = cards.match(new RegExp(`<section[^>]*data-p2-grid="${section}"[^>]*>(.*?)</section>`, "s"))?.[1];
  if (!grid) throw new Error("Grille introuvable " + section);
  const rows = [];
  for (const [, tag, body] of grid.matchAll(/<a\b([^>]*)>(.*?)<\/a>/gs)) {
    const data = attributes(tag);
    if (!data.class?.split(" ").includes("character-card")) continue;
    const name = decode(body.match(/<strong>([^<]+)<\/strong>/)?.[1] || "");
    const role = decode(body.match(/<span>([^<]+)<\/span>/)?.[1] || "");
    const href = data.href?.split("/").pop();
    if (!name || !role || !href || data.href !== `/pages/${section}/${href}`) {
      throw new Error("Carte incomplète " + tag);
    }
    if (section === "groupes") {
      rows.push({ name, href, subtitle: role, keywords: data["data-group"], universe: data["data-universe"] });
      continue;
    }
    const img = attributes(body.match(/<img\b[^>]*>/)?.[0] || "");
    const image = img["data-src"] || img.src;
    if (!image || !data["data-character"]) throw new Error("Image ou mots-clés manquants " + name);
    const groups = (data["data-group-label"] || "").split("||").map(s => s.trim()).filter(Boolean);
    const saved = previousBySlug.get(href);
    rows.push({ name, href, image, classLabel: data["data-class-label"] || "Personnage", groups,
      workAlias: saved?.workAlias, class: saved?.class,
      role, keywords: data["data-character"], universeLabel: data["data-universe-label"] || "" });
  }
  if (!rows.length || rows.length !== grid.match(/<a\b/g)?.length) throw new Error("Cartes manquantes " + section);
  return rows;
}

const relatedCharacters = readCards("personnages");
for (const card of relatedCharacters) {
  const page = await readFile(file(`pages/personnages/${card.href}.html`), "utf8");
  const subtitle = page.match(/<p class="hero-subtitle">([\s\S]*?)<\/p>/)?.[1];
  if (subtitle) card.subtitle = decode(subtitle.replace(/<[^>]+>/g, "")).trim();
}
const groupCards = readCards("groupes");
const affinityPortraits = [];
for (const [, group] of tree.matchAll(/<g(?:\s[^>]*)?>(.*?)<\/g>/gs)) {
  const image = group.match(/<image\b[^>]*data-portrait-src="([^"]*assets\/affinites\/portraits\/[^"]+)"/)?.[1];
  if (!image) continue;
  const name = group.match(/<text\b[^>]*>([^<]+)<\/text>/)?.[1];
  if (!name) throw new Error("Portrait sans nom " + image);
  affinityPortraits.push({ name: decode(name), image });
}
if (!affinityPortraits.length) throw new Error("Portraits de l'arbre introuvables");

// Une ligne par carte pour limiter les différences à chaque régénération.
const sections = { characters, relatedCharacters, groupCards, affinityPortraits };
const output = "{\n" + Object.entries(sections).map(([key, rows]) =>
  `  "${key}": [\n    ${rows.map(row => JSON.stringify(row)).join(",\n    ")}\n  ]`
).join(",\n") + "\n}\n";
if (process.argv.includes("--check")) {
  if (source.replaceAll("\r\n", "\n") !== output) {
    throw new Error("Index à régénérer avec node tools/generate-character-links.mjs");
  }
} else {
  await writeFile(target, output);
}
console.log(`${relatedCharacters.length} personnages, ${groupCards.length} groupes et ${affinityPortraits.length} portraits indexés.`);
