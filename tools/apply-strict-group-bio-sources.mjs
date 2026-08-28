import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, join } from "node:path";

const root = process.cwd();
const groupsDir = join(root, "pages", "groupes");
const historyDir = join(root, "pages", "histoire");

function citeSource(title, suffix, href = "") {
  const cite = href ? `<cite><a href="${href}">${title}</a></cite>` : `<cite>${title}</cite>`;
  return `<li>${cite}${suffix}</li>`;
}

const sourceCatalog = {
  krosmoz: citeSource("Krosmoz.com", ", ancien site officiel du Krosmoz, rubriques de présentation du Krosmoz et des grandes puissances cosmiques."),
  dofus: citeSource("DOFUS", ", MMORPG, Ankama Games.", "../histoire/dofus-mmo"),
  wakfuMmo: citeSource("WAKFU", ", MMORPG, Ankama Games.", "../histoire/wakfu-mmo"),
  wakfuSeries: citeSource("WAKFU", ", série animée, Ankama Animations.", "../histoire/wakfu-saison-1"),
  waven: citeSource("WAVEN", ", jeu vidéo, Ankama Games.", "../histoire/waven-jeu"),
  islands: citeSource("Islands of Wakfu", ", Ankama Play, 2011.", "../histoire/island-of-wakfu"),
  grandeVague: citeSource("WAKFU : La Grande Vague", ", Ankama Éditions.", "../histoire/wakfu-la-grande-vague"),
  kerubim: citeSource("DOFUS : Aux trésors de Kerubim", ", série animée, Ankama Animations, 2013.", "../histoire/dofus-aux-tresors-kerubim"),
  julith: citeSource("Dofus, livre I : Julith", ", long métrage, Ankama Animations, 2016.", "../histoire/dofus-le-film"),
  goultard: citeSource("Goultard le Barbare", ", épisode spécial, Ankama Animations.", "../histoire/goultard-le-barbare"),
  ogrestManga: citeSource("Ogrest", ", manga, Ankama Éditions.", "../histoire/ogrest-episodes-1-a-8"),
  dofusManga: citeSource("Dofus", ", manga, Ankama Éditions.", "../histoire/dofus-manga"),
  dofusMonster: citeSource("Dofus Monster", ", Ankama Éditions.", "../histoire/dofus-monster-dragon-cochon"),
  wakfuManga: citeSource("Wakfu", ", manga, Ankama Éditions.", "../histoire/wakfu-manga"),
  wakfuHeroes: citeSource("Wakfu Heroes", ", Ankama Éditions.", "../histoire/corbeau-noir"),
  remington: citeSource("Remington", ", bande dessinée, Ankama Éditions.", "../histoire/remington"),
  maskemane: citeSource("Maskemane", ", bande dessinée, Ankama Éditions.", "../histoire/maskemane"),
  lancedur: citeSource("La Dernière Aventure du Comte Lance-Dur", ", Ankama Animations.", "../histoire/lancedur"),
  bestiale: citeSource("Bestiale", ", récit du Krosmoz, Ankama.", "../histoire/bestiale"),
  oneMoreGate: citeSource("One More Gate: A Wakfu Legend", ", Ankama Games."),
  savara: citeSource("Savara", ", jeu vidéo, Ankama Games.", "../histoire/savara"),
  almanax: citeSource("Almanax", ", contenu officiel DOFUS, Ankama Games."),
  krosmozCorner: citeSource("Krosmoz Corner : l'histoire du Krosmoz de A à Z", ", Ankama Live, émissions des 19 et 26 août 2026.")
};

const divineClasses = [
  "cras",
  "ecaflips",
  "eniripsas",
  "enutrofs",
  "fecas",
  "iops",
  "osamodas",
  "pandawas",
  "sacrieurs",
  "sadidas",
  "srams",
  "xelors",
  "zobals"
];

const explicitSources = new Map([
  ["bellaphones", ["lancedur", "wakfuSeries"]],
  ["bontariens", ["dofus", "julith"]],
  ["brakmariens", ["dofus", "julith"]],
  ["cavaliers-eliocalypse", ["dofus"]],
  ["confrerie-du-tofu", ["wakfuSeries", "grandeVague"]],
  ["demons", ["krosmoz", "dofus", "wakfuSeries", "remington"]],
  ["dieux", ["krosmoz", "dofus", "wakfuSeries", "waven", "krosmozCorner"]],
  ["dragons", ["krosmoz", "dofus", "islands", "wakfuSeries", "krosmozCorner"]],
  ["eliatropes", ["krosmoz", "islands", "wakfuSeries", "grandeVague", "krosmozCorner"]],
  ["eliotropes", ["dofus", "wakfuMmo", "wakfuSeries"]],
  ["forgelances", ["dofus", "lancedur", "waven"]],
  ["fratrie-des-oublies", ["wakfuSeries", "oneMoreGate"]],
  ["gardiens-des-mois", ["almanax", "dofus"]],
  ["guilde-des-murmures", []],
  ["huppermages", ["dofus", "wakfuMmo", "julith", "waven"]],
  ["mechasmes", ["islands", "wakfuSeries", "krosmozCorner"]],
  ["merydes", ["almanax", "dofus"]],
  ["multiman", ["dofus"]],
  ["necromes", ["wakfuSeries", "krosmozCorner"]],
  ["ordre-du-coeur-vaillant", ["lancedur"]],
  ["ouginaks", ["dofus", "wakfuMmo", "waven"]],
  ["poupees-de-sadida", ["dofus"]],
  ["roublards", ["dofus", "wakfuMmo", "remington"]],
  ["shushus", ["dofus", "wakfuSeries", "remington"]],
  ["steamers", ["dofus", "wakfuMmo"]],
  ["voyageurs-dimensionnels", ["dofus"]]
]);

for (const slug of divineClasses) {
  explicitSources.set(slug, ["dofus", "wakfuMmo", "wakfuSeries", "waven"]);
}

const sourceByHistoryFile = new Map([
  ["bestiale.html", "bestiale"],
  ["corbeau-noir.html", "wakfuHeroes"],
  ["dofus-aux-tresors-kerubim.html", "kerubim"],
  ["dofus-le-film.html", "julith"],
  ["dofus-manga.html", "dofusManga"],
  ["dofus-monster-brumen-tinctorias.html", "dofusMonster"],
  ["dofus-monster-chene-mou.html", "dofusMonster"],
  ["dofus-monster-chevalier-noir.html", "dofusMonster"],
  ["dofus-monster-dragon-cochon.html", "dofusMonster"],
  ["dofus-monster-firefoux.html", "dofusMonster"],
  ["dofus-monster-koulosse.html", "dofusMonster"],
  ["dofus-monster-moon.html", "dofusMonster"],
  ["dofus-monster-nomekop.html", "dofusMonster"],
  ["dofus-monster-sphincter-cell.html", "dofusMonster"],
  ["dofus-monster-wa-wabbit.html", "dofusMonster"],
  ["dofus-monster-zatoishwan.html", "dofusMonster"],
  ["goultard-le-barbare.html", "goultard"],
  ["island-of-wakfu.html", "islands"],
  ["lancedur.html", "lancedur"],
  ["maskemane.html", "maskemane"],
  ["noximilien-horloger.html", "wakfuSeries"],
  ["ogrest-la-legende.html", "ogrestManga"],
  ["remington.html", "remington"],
  ["savara.html", "savara"],
  ["wakfu-la-grande-vague.html", "grandeVague"],
  ["wakfu-manga.html", "wakfuManga"],
  ["wakfu-oav-livre-1.html", "wakfuSeries"],
  ["wakfu-oav-livre-2.html", "wakfuSeries"],
  ["wakfu-oav-livre-3.html", "wakfuSeries"],
  ["wakfu-oav-oropo.html", "wakfuSeries"],
  ["wakfu-saison-1.html", "wakfuSeries"],
  ["wakfu-saison-2.html", "wakfuSeries"],
  ["wakfu-saison-3.html", "wakfuSeries"],
  ["wakfu-saison-4.html", "wakfuSeries"],
  ["wakfu-saison-5.html", "wakfuSeries"]
]);

const dynamicWorkSourceSkips = new Set([
  "dofus-mmo.html",
  "wakfu-mmo.html",
  "waven-jeu.html",
  "wakfu-saison-1.html",
  "wakfu-saison-2.html",
  "wakfu-saison-3.html",
  "wakfu-saison-4.html",
  "wakfu-saison-5.html"
]);

const excludedSources = new Map([
  ["savara", ["waven"]],
  ["cavaliers-eliocalypse", ["waven"]],
  ["guilde-des-murmures", []],
  ["mechasmes", ["dofusManga", "dofusMonster", "julith", "kerubim", "lancedur", "remington"]],
  ["eliatropes", ["dofusManga", "dofusMonster", "julith", "kerubim", "lancedur", "remington"]],
  ["dragons", ["julith", "kerubim", "lancedur"]],
  ["poupees-de-sadida", ["dofus"]],
  ["voyageurs-dimensionnels", ["dofus"]]
]);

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

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function extractTitle(html, slug) {
  const match = html.match(/<h1 class="hero-name(?:\s+region-hero-name)?">([\s\S]*?)<\/h1>/i);
  return match ? stripTags(match[1]) : slug;
}

function titleAliases(title) {
  const names = new Set([title]);
  const withoutArticle = title.replace(/^(?:les|la|le|l['’])\s+/i, "").trim();
  if (withoutArticle && withoutArticle !== title) {
    names.add(withoutArticle);
  }
  return [...names];
}

const groupNameMatches = readdirSync(groupsDir)
  .filter((file) => file.endsWith("-biographie.html"))
  .map((file) => {
    const slug = basename(file, "-biographie.html");
    const html = readFileSync(join(groupsDir, file), "utf8");
    return {
      slug,
      names: titleAliases(extractTitle(html, slug))
    };
  });

const groupAliases = new Map([
  ["confrerie-du-tofu", ["Confrérie du Tofu"]],
  ["fratrie-des-oublies", ["Fratrie des Oubliés"]],
  ["gardiens-des-mois", ["Protecteurs des mois", "Gardiens des mois"]],
  ["poupees-de-sadida", ["Poupées de Sadida"]],
  ["ordre-du-coeur-vaillant", ["Ordre du Cœur Vaillant", "Ordre du Coeur Vaillant"]],
  ["cavaliers-eliocalypse", ["Cavaliers de l'Eliocalypse", "Cavaliers de l’Éliocalypse"]],
  ["mechasmes", ["Méchasmes", "Mechasmes"]],
  ["eliatropes", ["Éliatropes", "Eliatropes"]],
  ["eliotropes", ["Éliotropes", "Eliotropes"]],
  ["cras", ["Crâs", "Cras"]],
  ["fecas", ["Fécas", "Fecas"]],
  ["xelors", ["Xélors", "Xelors"]],
  ["eniripsas", ["Éniripsas", "Eniripsas"]],
  ["enutrofs", ["Énutrofs", "Enutrofs"]]
]);

const textMatchAllowedGroups = new Set([
  "bellaphones",
  "bontariens",
  "brakmariens",
  "cavaliers-eliocalypse",
  "confrerie-du-tofu",
  "eliatropes",
  "eliotropes",
  "forgelances",
  "fratrie-des-oublies",
  "gardiens-des-mois",
  "guilde-des-murmures",
  "huppermages",
  "mechasmes",
  "merydes",
  "multiman",
  "necromes",
  "ordre-du-coeur-vaillant",
  "ouginaks",
  "poupees-de-sadida",
  "roublards",
  "shushus",
  "steamers",
  "voyageurs-dimensionnels"
]);

for (const entry of groupNameMatches) {
  const aliases = groupAliases.get(entry.slug) || [];
  entry.names.push(...aliases);
}

function textMentionsGroup(text, name) {
  const normalizedName = normalizeText(name).trim();
  if (!normalizedName) {
    return false;
  }

  const isMultiWord = /\s/.test(normalizedName);
  if (!isMultiWord && normalizedName.length < 5) {
    return false;
  }

  const pattern = new RegExp(`(^|[^a-z0-9])${escapeRegExp(normalizedName)}([^a-z0-9]|$)`);
  return pattern.test(text);
}

function extractWorkTitle(html) {
  const match = html.match(/<h1 class="hero-name">([\s\S]*?)<\/h1>/i);
  return match ? stripTags(match[1]) : "";
}

function extractHistoryType(html) {
  const match = html.match(/<div class="history-info-label">Type<\/div>\s*<div class="history-info-value">([\s\S]*?)<\/div>/i);
  return match ? stripTags(match[1]) : "";
}

function sourceItemForWork(title, type, href) {
  const lowerType = type.toLowerCase();
  if (!title || !type || lowerType === "soon") {
    return "";
  }

  if (lowerType.includes("webtoon")) {
    return citeSource(title, ", webtoon, Ankama / Allskreen.", href);
  }

  if (lowerType.includes("oav")) {
    return citeSource(title, ", OAV, Ankama Animations.", href);
  }

  if (lowerType.includes("série") || lowerType.includes("serie") || lowerType.includes("film")) {
    return citeSource(title, ", œuvre d'animation, Ankama Animations.", href);
  }

  if (lowerType.includes("game") || lowerType.includes("jeu") || lowerType.includes("mmo")) {
    return citeSource(title, ", jeu vidéo, Ankama Games.", href);
  }

  if (lowerType.includes("manga") || lowerType === "bd" || lowerType.includes("bande dessin")) {
    return citeSource(title, `, ${type.toLowerCase()}, Ankama Éditions.`, href);
  }

  return "";
}

function groupSlugsFromHistoryHtml(html) {
  const groupSlugs = new Set();

  for (const match of html.matchAll(/<a\b[^>]*href="\.\.\/groupes\/([^"#?]+)(?:[#?][^"]*)?"[^>]*>[\s\S]*?<\/a>/g)) {
    const slug = match[1].replace(/-biographie$/, "");
    if (slug && slug !== "groupes") {
      groupSlugs.add(slug);
    }
  }

  const normalizedText = normalizeText(stripTags(html));
  for (const group of groupNameMatches) {
    if (!textMatchAllowedGroups.has(group.slug)) {
      continue;
    }

    if (group.names.some((name) => textMentionsGroup(normalizedText, name))) {
      groupSlugs.add(group.slug);
    }
  }

  return groupSlugs;
}

function addUnique(list, ...ids) {
  for (const id of ids) {
    const sourceId = id === "wakfuS4" ? "wakfuSeries" : id;
    if (sourceCatalog[sourceId] && !list.includes(sourceId)) {
      list.push(sourceId);
    }
  }
}

function sourceKey(item) {
  const href = item.match(/href="([^"]+)"/i)?.[1];
  if (href) {
    return `href:${href}`;
  }

  return `text:${normalizeText(stripTags(item)).replace(/[^a-z0-9]+/g, " ").trim()}`;
}

function attachHistorySourceToGroups(file, sourceId) {
  const html = readFileSync(join(historyDir, file), "utf8");

  for (const slug of groupSlugsFromHistoryHtml(html)) {
    const existing = explicitSources.get(slug) || [];
    if (!existing.includes(sourceId)) {
      explicitSources.set(slug, [...existing, sourceId]);
    }
  }
}

for (const [file, sourceId] of sourceByHistoryFile.entries()) {
  attachHistorySourceToGroups(file, sourceId);
}

for (const file of readdirSync(historyDir)) {
  if (!file.endsWith(".html") || dynamicWorkSourceSkips.has(file) || sourceByHistoryFile.has(file)) {
    continue;
  }

  const html = readFileSync(join(historyDir, file), "utf8");
  const title = extractWorkTitle(html);
  const type = extractHistoryType(html);
  const item = sourceItemForWork(title, type, `../histoire/${basename(file, ".html")}`);
  if (!item) {
    continue;
  }

  const sourceId = `work:${basename(file, ".html")}`;
  sourceCatalog[sourceId] = item;
  attachHistorySourceToGroups(file, sourceId);
}

function pickSources(slug) {
  const sources = [];
  addUnique(sources, ...(explicitSources.get(slug) || []));

  if (sources.length === 0) {
    addUnique(sources, "dofus");
  }

  const exclusions = excludedSources.get(slug) || [];
  return sources.filter((source) => !exclusions.includes(source));
}

function sourceBlock(slug, sourceIds) {
  const seen = new Set();
  const items = sourceIds
    .map((id) => sourceCatalog[id])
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

for (const file of readdirSync(groupsDir)) {
  if (!file.endsWith("-biographie.html")) {
    continue;
  }

  const filePath = join(groupsDir, file);
  const slug = basename(file, "-biographie.html");
  const html = readFileSync(filePath, "utf8");

  if (!html.includes('class="region-biography-text"')) {
    continue;
  }

  const sources = pickSources(slug);
  const block = sourceBlock(slug, sources);
  let next;

  if (html.includes('class="bio-sources"')) {
    next = html.replace(/\s*<details class="bio-sources">[\s\S]*?<\/details>\s*/, block);
  } else {
    next = html.replace(/(<div class="region-biography-text">[\s\S]*?)(\s*<\/div>)(\s*<a class="back-link")/, `$1${block}$2$3`);
  }

  if (next !== html) {
    writeFileSync(filePath, next, "utf8");
    updated += 1;
  }

  if (["eliatropes", "dieux", "confrerie-du-tofu", "mechasmes", "shushus"].includes(slug)) {
    examples[slug] = sources;
  }
}

console.log(JSON.stringify({ updated, examples }, null, 2));
