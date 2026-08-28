import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, join } from "node:path";

const root = process.cwd();
const charactersDir = join(root, "pages", "personnages");
const historyDir = join(root, "pages", "histoire");

function citeSource(title, suffix, href = "") {
  const cite = href ? `<cite><a href="${href}">${title}</a></cite>` : `<cite>${title}</cite>`;
  return `<li>${cite}${suffix}</li>`;
}

const sourceCatalog = {
  krosmoz: citeSource("Krosmoz.com", ", ancien site officiel du Krosmoz, rubriques de présentation du Krosmoz, de la Grande Déesse Éliatrope et du Grand Dragon."),
  dofus: citeSource("DOFUS", ", MMORPG, Ankama Games.", "../histoire/dofus-mmo"),
  wakfuMmo: citeSource("WAKFU", ", MMORPG, Ankama Games.", "../histoire/wakfu-mmo"),
  wakfuSeries: citeSource("WAKFU", ", série animée, Ankama Animations.", "../histoire/wakfu-saison-1"),
  wakfuS4: citeSource("WAKFU", ", série animée, Ankama Animations.", "../histoire/wakfu-saison-1"),
  waven: citeSource("WAVEN", ", jeu vidéo, Ankama Games.", "../histoire/waven-jeu"),
  islands: citeSource("Islands of Wakfu", ", Ankama Play, 2011.", "../histoire/island-of-wakfu"),
  grandeVague: citeSource("WAKFU : La Grande Vague", ", Ankama Éditions.", "../histoire/wakfu-la-grande-vague"),
  grandeVagueT2: citeSource("WAKFU : La Grande Vague", ", tome 2, Ankama Éditions, 2025.", "../histoire/wakfu-la-grande-vague"),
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
  pandala: citeSource("Pandala", ", bande dessinée, Ankama Éditions."),
  lancedur: citeSource("La Dernière Aventure du Comte Lance-Dur", ", Ankama Animations.", "../histoire/lancedur"),
  bestiale: citeSource("Bestiale", ", récit du Krosmoz, Ankama.", "../histoire/bestiale"),
  oneMoreGate: citeSource("One More Gate: A Wakfu Legend", ", Ankama Games."),
  savara: citeSource("Savara", ", jeu vidéo, Ankama Games.", "../histoire/savara"),
  almanax: citeSource("Almanax", ", contenu officiel DOFUS, Ankama Games."),
  krosmozCorner: citeSource("Krosmoz Corner : l'histoire du Krosmoz de A à Z", ", Ankama Live, émissions des 19 et 26 août 2026.")
};

const explicitSources = new Map([
  ["grand-dragon", ["krosmoz", "islands", "wakfuS4", "grandeVagueT2", "krosmozCorner"]],
  ["grande-deesse-eliatrope", ["krosmoz", "islands", "wakfuS4", "krosmozCorner"]],
  ["lokus", ["wakfuS4", "krosmozCorner"]],
  ["orgonax", ["islands", "krosmozCorner"]],
  ["yugo", ["islands", "wakfuSeries", "wakfuS4", "grandeVague"]],
  ["adamai", ["islands", "wakfuSeries", "wakfuS4"]],
  ["qilby", ["islands", "wakfuSeries", "wakfuS4"]],
  ["nora", ["islands", "wakfuS4"]],
  ["efrim", ["islands", "wakfuS4"]],
  ["grougaloragran", ["islands", "wakfuSeries"]],
  ["shinonome", ["islands", "wakfuSeries"]],
  ["phaeris", ["islands", "wakfuSeries"]],
  ["chibi", ["islands", "wakfuSeries"]],
  ["glip", ["islands", "wakfuSeries"]],
  ["mina", ["islands", "wakfuSeries"]],
  ["balthazar", ["islands", "wakfuSeries"]],
  ["amalia-sheran-sharm", ["wakfuSeries", "wakfuS4", "grandeVague"]],
  ["grougalorasalar", ["dofus", "wakfuS4", "grandeVague"]],
  ["toross-mordal", ["wakfuS4"]],
  ["rotalstrom", ["wakfuS4"]],
  ["kerubim-crepin", ["kerubim", "julith"]],
  ["atcham-crepin", ["kerubim", "julith"]],
  ["joris-jurgen", ["kerubim", "julith", "grandeVague"]],
  ["julith-abigor", ["julith"]],
  ["jahash-jurgen", ["julith"]],
  ["bakara-jurgen", ["julith"]],
  ["khan-karkass", ["julith"]],
  ["goultard", ["goultard", "dofusManga", "wakfuSeries"]],
  ["katar", ["goultard"]],
  ["dark-vlad", ["goultard", "dofusManga"]],
  ["ogrest", ["dofus", "wakfuSeries", "ogrestManga"]],
  ["dathura", ["wakfuSeries"]],
  ["otomai", ["dofus"]],
  ["oropo", ["wakfuSeries", "oneMoreGate"]],
  ["echo", ["dofus", "wakfuSeries", "oneMoreGate"]],
  ["chibi", ["islands", "wakfuSeries", "oneMoreGate"]],
  ["grougaloragran", ["islands", "wakfuSeries"]],
  ["kabrok", ["wakfuHeroes", "wakfuSeries"]],
  ["corbeau-noir", ["wakfuHeroes", "wakfuSeries"]],
  ["remington-smisse", ["remington", "wakfuSeries"]],
  ["grany-smisse", ["remington", "wakfuSeries"]],
  ["maskemane", ["maskemane"]],
  ["percimol", ["wakfuHeroes", "wakfuSeries"]],
  ["moon", ["dofusMonster", "dofus"]],
  ["wa-wabbit", ["dofusMonster", "dofus", "wakfuSeries"]],
  ["dragon-cochon", ["dofusMonster", "dofus"]],
  ["arty", ["dofusManga"]],
  ["djaul", ["dofusManga", "almanax", "dofus"]],
  ["jiva", ["almanax", "dofus"]],
  ["solar", ["almanax", "dofus"]],
  ["silvosse", ["almanax", "dofus"]],
  ["menalt", ["almanax", "dofus"]],
  ["ulgrude", ["almanax", "dofus", "wakfuSeries"]],
  ["silouate", ["almanax", "dofus"]],
  ["rosal", ["almanax", "dofus"]],
  ["sumens", ["almanax", "dofus"]],
  ["hecate", ["almanax", "dofus"]],
  ["pouchecot", ["almanax", "dofus"]],
  ["raval", ["almanax", "dofus"]],
  ["maimane", ["almanax", "dofus"]],
  ["brumaire", ["almanax", "dofus"]],
  ["pandiego-de-la-vega", ["pandala", "dofus"]],
  ["agard", ["lancedur"]],
  ["lancedur", ["lancedur"]],
  ["dieu-iop", ["dofus", "wakfuSeries", "savara"]],
  ["savara", ["savara"]],
  ["yrehn", ["bestiale"]],
  ["nimoda", ["bestiale"]],
  ["elante", ["bestiale"]],
  ["karn", ["bestiale", "savara"]]
]);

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

const explicitWavenSlugs = [
  "dieu-enutrof",
  "deesse-cra",
  "evangelyne",
  "pin-de-percedal",
  "tristepin",
  "ruel-stroud",
  "goultard",
  "bordegann",
  "ogrest",
  "joris-jurgen"
];

const excludedSources = new Map([
  ["dieu-iop", ["bestiale", "dofusManga", "dofusMonster", "goultard"]],
  ["helioboros", ["ogrestManga"]],
  ["savara", ["bestiale", "waven"]],
  ["elante", ["waven"]],
  ["galanthe", ["wakfuSeries"]],
  ["jiva", ["wakfuSeries"]],
  ["karn", ["waven"]],
  ["nimoda", ["waven"]],
  ["ombre", ["wakfuSeries"]]
]);

for (const slug of explicitWavenSlugs) {
  const existing = explicitSources.get(slug) || [];
  if (!existing.includes("waven")) {
    explicitSources.set(slug, [...existing, "waven"]);
  }
}

const explicitWakfuMmoSlugs = [
  "ogrest",
  "otomai",
  "goultard",
  "tristepin",
  "amalia-sheran-sharm",
  "evangelyne",
  "yugo",
  "toross-mordal",
  "anathar",
  "aguabrial",
  "pandora",
  "comte-harebourg",
  "missiz-frizz",
  "remington-smisse",
  "dieu-sram",
  "dieu-xelor",
  "corbeau-noir",
  "dragon-cochon",
  "nogord-l-ezarale",
  "rushu",
  "tal-kasha",
  "moon",
  "nox"
];

for (const slug of explicitWakfuMmoSlugs) {
  const existing = explicitSources.get(slug) || [];
  if (!existing.includes("wakfuMmo")) {
    explicitSources.set(slug, [...existing, "wakfuMmo"]);
  }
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

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function extractCharacterTitle(html, slug) {
  const match = html.match(/<h1 class="hero-name">([\s\S]*?)<\/h1>/i);
  return match ? stripTags(match[1]) : slug;
}

const characterNameMatches = readdirSync(charactersDir)
  .filter((file) => file.endsWith(".html") && file !== "personnages.html")
  .map((file) => {
    const slug = basename(file, ".html");
    const html = readFileSync(join(charactersDir, file), "utf8");
    return {
      slug,
      names: [extractCharacterTitle(html, slug)]
    };
  });

const characterAliases = new Map([
  ["vargass", ["Vargasse"]]
]);

for (const entry of characterNameMatches) {
  const aliases = characterAliases.get(entry.slug) || [];
  entry.names.push(...aliases);
}

function textMentionsCharacter(text, name) {
  const normalizedName = normalizeText(name).trim();
  if (!normalizedName) {
    return false;
  }

  const isMultiWord = /\s/.test(normalizedName);
  if (!isMultiWord && normalizedName.length < 4) {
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

function characterSlugsFromHistoryHtml(html) {
  const characterSlugs = new Set();

  for (const match of html.matchAll(/<a\b[^>]*href="\.\.\/personnages\/([^"#?]+)(?:[#?][^"]*)?"[^>]*>([\s\S]*?)<\/a>/g)) {
    const slug = match[1];
    if (!slug || slug === "personnages") {
      continue;
    }

    const linkText = stripTags(match[2]).toLowerCase();
    const deityClassOnly = /^(?:dieu|deesse|déesse)-/.test(slug) && !/\b(?:dieu|deesse|déesse)\b/i.test(linkText);
    if (deityClassOnly) {
      continue;
    }

    characterSlugs.add(slug);
  }

  const normalizedText = normalizeText(stripTags(html));
  for (const character of characterNameMatches) {
    if (character.names.some((name) => textMentionsCharacter(normalizedText, name))) {
      characterSlugs.add(character.slug);
    }
  }

  return characterSlugs;
}

function attachHistorySourceToCharacters(file, sourceId) {
  const html = readFileSync(join(historyDir, file), "utf8");

  for (const slug of characterSlugsFromHistoryHtml(html)) {
    const existing = explicitSources.get(slug) || [];
    if (!existing.includes(sourceId)) {
      explicitSources.set(slug, [...existing, sourceId]);
    }
  }
}

for (const [file, sourceId] of sourceByHistoryFile.entries()) {
  attachHistorySourceToCharacters(file, sourceId);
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
  attachHistorySourceToCharacters(file, sourceId);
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

function extractUniverse(html) {
  const match = html.match(/<div class="info-label">Univers<\/div>\s*<div class="info-value">([\s\S]*?)<\/div>/i);
  return match ? match[1].replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim().toLowerCase() : "";
}

function pickSources(slug, html) {
  const sources = [];
  addUnique(sources, ...(explicitSources.get(slug) || []));

  const universe = extractUniverse(html);
  if (universe.includes("dofus")) {
    addUnique(sources, "dofus");
  }
  if (universe.includes("wakfu la série") || universe.includes("wakfu la serie")) {
    addUnique(sources, "wakfuSeries");
  }
  if (universe.includes("waven")) {
    addUnique(sources, "waven");
  }
  if (universe.includes("lancedur")) {
    addUnique(sources, "lancedur");
  }
  if (universe.includes("bestiale")) {
    addUnique(sources, "bestiale");
  }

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

for (const file of readdirSync(charactersDir)) {
  if (!file.endsWith(".html") || file === "personnages.html") {
    continue;
  }

  const filePath = join(charactersDir, file);
  const slug = basename(file, ".html");
  const html = readFileSync(filePath, "utf8");

  if (!html.includes('class="bio-text"')) {
    continue;
  }

  const sources = pickSources(slug, html);
  const block = sourceBlock(slug, sources);
  let next;

  if (html.includes('class="bio-sources"')) {
    next = html.replace(/\s*<details class="bio-sources">[\s\S]*?<\/details>\s*/, block);
  } else {
    next = html.replace(/(<div class="bio-text">[\s\S]*?)(\s*<\/div>)(\s*<a class="back-link")/, `$1${block}$2$3`);
  }

  if (next !== html) {
    writeFileSync(filePath, next, "utf8");
    updated += 1;
  }

  if (["adamai", "ogrest", "grand-dragon", "joris-jurgen"].includes(slug)) {
    examples[slug] = sources;
  }
}

console.log(JSON.stringify({ updated, examples }, null, 2));
