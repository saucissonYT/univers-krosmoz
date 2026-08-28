import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, join } from "node:path";

const root = process.cwd();
const regionsDir = join(root, "pages", "regions");

function citeSource(title, suffix, href = "") {
  const cite = href ? `<cite><a href="${href}">${title}</a></cite>` : `<cite>${title}</cite>`;
  return `<li>${cite}${suffix}</li>`;
}

const sourceCatalog = {
  wally: citeSource("Wally Elconom : Voyager sans jamais perdre le nord", ", texte officiel Ankama."),
  dofus: citeSource("DOFUS", ", MMORPG, Ankama Games.", "../histoire/dofus-mmo"),
  wakfuMmo: citeSource("WAKFU", ", MMORPG, Ankama Games.", "../histoire/wakfu-mmo"),
  wakfuSeries: citeSource("WAKFU", ", série animée, Ankama Animations.", "../histoire/wakfu-saison-1"),
  waven: citeSource("WAVEN", ", jeu vidéo, Ankama Games.", "../histoire/waven-jeu"),
  krosmoz: citeSource("Krosmoz.com", ", ancien site officiel du Krosmoz."),
  krosmozCorner: citeSource("Krosmoz Corner : l'histoire du Krosmoz de A à Z", ", Ankama Live, émissions des 19 et 26 août 2026."),
  islands: citeSource("Islands of Wakfu", ", Ankama Play, 2011.", "../histoire/island-of-wakfu"),
  grandeVague: citeSource("WAKFU : La Grande Vague", ", Ankama Éditions.", "../histoire/wakfu-la-grande-vague"),
  kerubim: citeSource("DOFUS : Aux trésors de Kerubim", ", série animée, Ankama Animations, 2013.", "../histoire/dofus-aux-tresors-kerubim"),
  julith: citeSource("Dofus, livre I : Julith", ", long métrage, Ankama Animations, 2016.", "../histoire/dofus-le-film"),
  lancedur: citeSource("La Dernière Aventure du Comte Lance-Dur", ", Ankama Animations.", "../histoire/lancedur"),
  frigost: citeSource("Artbook DOFUS 2.0 : Frigost", ", Ankama Éditions."),
  frigostReloaded: citeSource("Frigost Reloaded", ", contenus officiels DOFUS, Ankama Games."),
  nowel: citeSource("Premier et deuxième chant de Nowel", ", textes officiels Ankama."),
  pandala: citeSource("Pandala", ", bande dessinée, Ankama Éditions."),
  ogrestManga: citeSource("Ogrest", ", manga, Ankama Éditions.", "../histoire/ogrest-episodes-1-a-8"),
  wakfuManga: citeSource("Wakfu", ", manga, Ankama Éditions.", "../histoire/wakfu-manga"),
  remington: citeSource("Remington", ", bande dessinée, Ankama Éditions.", "../histoire/remington")
};

const mainlandDofusRegions = [
  "abysses-sufokia",
  "amakna",
  "astrub",
  "bilbyza",
  "bonta",
  "brakmar",
  "cania",
  "crocuzko",
  "foire-du-trool",
  "hormonde",
  "ile-aux-moines",
  "ile-de-rok",
  "ile-des-brumes",
  "ile-minotoror",
  "ile-moon",
  "ile-otomai",
  "ile-wabbits",
  "incarnam",
  "katrepat",
  "kolizeum",
  "mer-dasse",
  "monde-des-douze",
  "montagnes-koalaks",
  "nimotopia",
  "pandala",
  "pandalousie",
  "pyramide-ocre",
  "saharach",
  "sufokia",
  "vulkania"
];

const explicitSources = new Map([
  ["arbre-vagabonds", []],
  ["archipel-valonia", []],
  ["bibliotemple", ["krosmoz", "krosmozCorner", "wakfuMmo"]],
  ["dimension-obscure", ["dofus"]],
  ["domaine-sauvage", ["wakfuMmo", "wakfuSeries"]],
  ["ecaflipus", ["dofus"]],
  ["enutrosor", ["dofus"]],
  ["ereboria", ["lancedur"]],
  ["ether", ["krosmoz", "krosmozCorner"]],
  ["externam", ["krosmoz", "dofus"]],
  ["frigost", ["dofus", "frigost", "frigostReloaded"]],
  ["ile-nowel", ["dofus", "nowel"]],
  ["inglorium", ["krosmoz", "wakfuSeries", "krosmozCorner"]],
  ["kelba", ["wakfuSeries", "wakfuMmo"]],
  ["krosmoz", ["krosmoz", "islands", "wakfuSeries", "grandeVague", "krosmozCorner"]],
  ["mont-zinit", ["islands", "wakfuSeries", "wakfuMmo", "grandeVague"]],
  ["necromonde", ["wakfuSeries", "grandeVague", "krosmozCorner"]],
  ["osavora", []],
  ["plan-materiel", ["krosmoz", "dofus", "wakfuSeries", "krosmozCorner"]],
  ["royaume-chuchoku", ["wakfuMmo"]],
  ["royaume-sadida", ["wakfuSeries", "wakfuMmo", "grandeVague"]],
  ["shukrute", ["dofus", "wakfuMmo", "wakfuSeries", "remington"]],
  ["srambad", ["dofus", "wakfuMmo"]],
  ["xelorium", ["dofus", "wakfuMmo"]]
]);

// Références DOFUS RP : ces zones ne sont pas documentées par le MMORPG WAKFU.
const removedWakfuMmoRegions = new Set([
  "abysses-sufokia",
  "arbre-vagabonds",
  "guilde-des-murmures"
]);

const addedWakfuMmoRegions = new Set([
  "ile-moon", "ereboria", "saharach", "ile-wabbits", "ile-de-rok", "ile-des-brumes",
  "astrub", "amakna", "bonta", "brakmar", "sufokia", "pandalousie", "bilbyza",
  "ile-aux-moines", "katrepat", "foire-du-trool", "bibliotemple", "monde-des-douze",
  "enutrosor", "xelorium", "srambad", "shukrute", "incarnam"
]);

for (const slug of mainlandDofusRegions) {
  const existing = explicitSources.get(slug) || [];
  explicitSources.set(slug, [...new Set(["wally", "dofus", ...existing])]);
}

// Les Abysses de Sufokia sont une zone de DOFUS : ne pas les attribuer au MMORPG WAKFU.
explicitSources.set("abysses-sufokia", ["wally", "dofus"]);

explicitSources.set("abysses-sufokia", ["wally", "dofus"]);
explicitSources.set("sufokia", ["wally", "dofus", "wakfuMmo", "wakfuSeries"]);
explicitSources.set("pandala", ["wally", "dofus", "pandala"]);
explicitSources.set("monde-des-douze", ["wally", "dofus", "wakfuMmo", "wakfuSeries", "waven", "krosmozCorner"]);
explicitSources.set("incarnam", ["wally", "dofus", "wakfuMmo"]);
explicitSources.set("ile-moon", ["wally", "dofus", "wakfuMmo"]);
explicitSources.set("amakna", ["wally", "dofus", "wakfuMmo"]);
explicitSources.set("astrub", ["wally", "dofus", "wakfuMmo"]);
explicitSources.set("bonta", ["wally", "dofus", "wakfuMmo"]);
explicitSources.set("brakmar", ["wally", "dofus", "wakfuMmo"]);
explicitSources.set("bilbyza", ["wally", "dofus", "wakfuMmo"]);
explicitSources.set("ereboria", ["lancedur", "wakfuMmo"]);
explicitSources.set("enutrosor", ["dofus", "wakfuMmo"]);
explicitSources.set("foire-du-trool", ["wally", "dofus", "wakfuMmo"]);
explicitSources.set("ile-aux-moines", ["wally", "dofus", "wakfuMmo"]);
explicitSources.set("ile-de-rok", ["wally", "dofus", "wakfuMmo"]);
explicitSources.set("ile-des-brumes", ["wally", "dofus", "wakfuMmo"]);
explicitSources.set("ile-wabbits", ["wally", "dofus", "wakfuMmo"]);
explicitSources.set("katrepat", ["wally", "dofus", "wakfuMmo"]);
explicitSources.set("pandalousie", ["wally", "dofus", "wakfuMmo"]);
explicitSources.set("saharach", ["wally", "dofus", "wakfuMmo"]);

for (const slug of removedWakfuMmoRegions) {
  const sources = explicitSources.get(slug) || [];
  explicitSources.set(slug, sources.filter((source) => source !== "wakfuMmo"));
}

for (const slug of addedWakfuMmoRegions) {
  const sources = explicitSources.get(slug) || ["dofus"];
  if (!sources.includes("wakfuMmo")) sources.push("wakfuMmo");
  explicitSources.set(slug, sources);
}

function stripTags(value) {
  return value
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .replace(/\s+([,.;:])/g, "$1")
    .trim();
}

function normalizeText(value) {
  return String(value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

function sourceKey(item) {
  const href = item.match(/href="([^"]+)"/i)?.[1];
  if (href) {
    return `href:${href}`;
  }

  return `text:${normalizeText(stripTags(item)).replace(/[^a-z0-9]+/g, " ").trim()}`;
}

function addUnique(list, ...ids) {
  for (const id of ids) {
    if (sourceCatalog[id] && !list.includes(id)) {
      list.push(id);
    }
  }
}

function pickSources(slug) {
  const sources = [];
  addUnique(sources, ...(explicitSources.get(slug) || []));
  if (sources.length === 0) {
    addUnique(sources, "dofus");
  }
  return sources;
}

function sourceBlock(slug, sourceIds) {
  const seen = new Set();
  const items = sourceIds
    .map((id) => sourceCatalog[id])
    .filter(Boolean)
    .filter((item) => {
      const key = sourceKey(item);
      if (seen.has(key)) {
        return false;
      }
      seen.add(key);
      return true;
    })
    .map((item) => `          ${item}`)
    .join("\n");

  return `\n\n      <details class="bio-sources">\n        <summary id="${slug}-sources">Sources bibliographiques</summary>\n        <ul>\n${items}\n        </ul>\n      </details>\n`;
}

let updated = 0;
const examples = {};

for (const file of readdirSync(regionsDir)) {
  if (!file.endsWith("-biographie.html")) {
    continue;
  }

  const filePath = join(regionsDir, file);
  const slug = basename(file, "-biographie.html");
  const html = readFileSync(filePath, "utf8");

  if (!html.includes('class="bio-text region-biography-text"')) {
    continue;
  }

  const sources = pickSources(slug);
  const block = sourceBlock(slug, sources);
  let next;

  if (html.includes('class="bio-sources"')) {
    next = html.replace(/\s*<details class="bio-sources">[\s\S]*?<\/details>\s*/, block);
  } else {
    next = html.replace(/(<div class="bio-text region-biography-text">[\s\S]*?)(\s*<\/div>)(\s*<a class="back-link")/, `$1${block}$2$3`);
  }

  if (next !== html) {
    writeFileSync(filePath, next, "utf8");
    updated += 1;
  }

  if (["amakna", "astrub", "frigost", "inglorium", "krosmoz", "sufokia"].includes(slug)) {
    examples[slug] = sources;
  }
}

console.log(JSON.stringify({ updated, examples }, null, 2));
