import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, join } from "node:path";

const root = process.cwd();
const charactersDir = join(root, "pages", "personnages");
const groupsDir = join(root, "pages", "groupes");
const regionsDir = join(root, "pages", "regions");
const aboutPath = join(root, "pages", "about", "a-propos.html");
const broadIndexPath = join(root, "data", "sources", "wiki-source-character-index.json");
const normalizedIndexPath = join(root, "data", "sources", "source-character-index.json");
const historyDir = join(root, "pages", "histoire");

const sourceLinks = new Map([
  ["DOFUS", "https://www.dofus.com/fr"],
  ["WAKFU", "https://www.wakfu.com/fr/mmorpg"],
  ["WAVEN", "https://www.waven-game.com/fr/"],
  ["Savara", "https://www.ankama.com/fr"],
  ["Ankama", "https://www.ankama.com/fr"],
  ["Ankama Éditions", "https://www.ankama-editions.com/fr"],
  ["Ankama Shop", "https://www.ankama-shop.com/fr/"],
  ["Krosmoz.com", "https://www.krosmoz.com/fr"],
  ["Allskreen", "https://www.allskreen.com/webtoon"]
]);

const preferredOrder = [
  "Krosmoz.com",
  "Wally Elconom : Voyager sans jamais perdre le nord",
  "DOFUS, MMORPG, Ankama Games",
  "WAKFU, MMORPG, Ankama Games",
  "WAKFU, série animée, Ankama Animations",
  "WAVEN, jeu vidéo, Ankama Games",
  "Savara, jeu vidéo, Ankama Games",
  "Islands of Wakfu, Ankama Play, 2011",
  "WAKFU : La Grande Vague, Ankama Éditions",
  "WAKFU : La Grande Vague, tome 2, Ankama Éditions, 2025",
  "Krosmoz Corner : l'histoire du Krosmoz de A à Z",
  "DOFUS : Aux trésors de Kerubim, série animée, Ankama Animations, 2013",
  "Dofus, livre I : Julith, long métrage, Ankama Animations, 2016",
  "Goultard le Barbare, épisode spécial, Ankama Animations",
  "Ogrest, manga, Ankama Éditions",
  "Dofus, manga, Ankama Éditions",
  "Dofus Monster, Ankama Éditions",
  "Wakfu, manga, Ankama Éditions",
  "Wakfu Heroes, Ankama Éditions",
  "Remington, bande dessinée, Ankama Éditions",
  "Maskemane, bande dessinée, Ankama Éditions",
  "Pandala, bande dessinée, Ankama Éditions",
  "La Dernière Aventure du Comte Lance-Dur, Ankama Animations",
  "Bestiale, récit du Krosmoz, Ankama",
  "One More Gate: A Wakfu Legend, Ankama Games",
  "Almanax"
];

function normalizeKey(value) {
  return String(value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/&amp;/g, "&")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

const manualWorkSourceLinks = new Map([
  ["dofus, mmorpg, ankama games", "../histoire/dofus-mmo"],
  ["wakfu, mmorpg, ankama games", "../histoire/wakfu-mmo"],
  ["wakfu, serie animee, ankama animations", "../histoire/wakfu-saison-1"],
  ["waven, jeu video, ankama games", "../histoire/waven-jeu"],
  ["islands of wakfu, ankama play, 2011", "../histoire/island-of-wakfu"],
  ["wakfu la grande vague, ankama editions", "../histoire/wakfu-la-grande-vague"],
  ["wakfu la grande vague, tome 2, ankama editions, 2025", "../histoire/wakfu-la-grande-vague"],
  ["dofus aux tresors de kerubim, serie animee, ankama animations, 2013", "../histoire/dofus-aux-tresors-kerubim"],
  ["dofus, livre i julith, long metrage, ankama animations, 2016", "../histoire/dofus-le-film"],
  ["goultard le barbare, episode special, ankama animations", "../histoire/goultard-le-barbare"],
  ["ogrest, manga, ankama editions", "../histoire/ogrest-episodes-1-a-8"],
  ["dofus, manga, ankama editions", "../histoire/dofus-manga"],
  ["dofus monster, ankama editions", "../histoire/dofus-monster-dragon-cochon"],
  ["wakfu, manga, ankama editions", "../histoire/wakfu-manga"],
  ["wakfu heroes, ankama editions", "../histoire/corbeau-noir"],
  ["remington, bande dessinee, ankama editions", "../histoire/remington"],
  ["maskemane, bande dessinee, ankama editions", "../histoire/maskemane"],
  ["la derniere aventure du comte lance dur, ankama animations", "../histoire/lancedur"],
  ["bestiale, recit du krosmoz, ankama", "../histoire/bestiale"],
  ["savara, jeu video, ankama games", "../histoire/savara"]
].map(([source, href]) => [normalizeKey(source), href]));

function stripTags(value) {
  return value
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .replace(/\s+([,.;:])/g, "$1")
    .trim();
}

function extractTitle(html, slug) {
  const h1 = html.match(/<h1\b[^>]*class="[^"]*\bhero-name\b[^"]*"[^>]*>([\s\S]*?)<\/h1>/i);
  if (h1) {
    return stripTags(h1[1]);
  }
  return slug.split("-").map((part) => part.charAt(0).toUpperCase() + part.slice(1)).join(" ");
}

function extractHistoryType(html) {
  const match = html.match(/<div class="history-info-label">Type<\/div>\s*<div class="history-info-value">([\s\S]*?)<\/div>/i);
  return match ? stripTags(match[1]) : "";
}

function sourceLabelsForWork(title, type) {
  const labels = [];
  const lowerType = type.toLowerCase();
  if (!title || !type || lowerType === "soon") {
    return labels;
  }

  if (lowerType.includes("webtoon")) {
    labels.push(`${title}, webtoon, Ankama / Allskreen`);
  } else if (lowerType.includes("oav")) {
    labels.push(`${title}, OAV, Ankama Animations`);
  } else if (lowerType.includes("série") || lowerType.includes("serie") || lowerType.includes("film")) {
    labels.push(`${title}, œuvre d'animation, Ankama Animations`);
  } else if (lowerType.includes("game") || lowerType.includes("jeu") || lowerType.includes("mmo")) {
    labels.push(`${title}, jeu vidéo, Ankama Games`);
  } else if (lowerType.includes("manga") || lowerType === "bd" || lowerType.includes("bande dessin")) {
    labels.push(`${title}, ${type.toLowerCase()}, Ankama Éditions`);
  }

  return labels;
}

const workSourceLinks = new Map(manualWorkSourceLinks);

for (const file of readdirSync(historyDir)) {
  if (!file.endsWith(".html")) {
    continue;
  }

  const slug = basename(file, ".html");
  const html = readFileSync(join(historyDir, file), "utf8");
  const title = extractTitle(html, slug);
  const type = extractHistoryType(html);
  const href = `../histoire/${slug}`;

  for (const label of sourceLabelsForWork(title, type)) {
    workSourceLinks.set(normalizeKey(label), href);
  }
}

function extractSourceName(itemHtml) {
  return stripTags(itemHtml).replace(/\.$/, "");
}

function normalizeDisplaySource(source) {
  if (/^WAKFU,\s*saison\s*[0-9]/i.test(source)) {
    return "WAKFU, série animée, Ankama Animations";
  }

  if (/^Wally Elconom\s*:\s*Voyager sans jamais perdre le nord/i.test(source)) {
    return "Wally Elconom : Voyager sans jamais perdre le nord, texte officiel Ankama";
  }

  return source;
}

function cleanup(value) {
  return value
    .replace(/\s+/g, " ")
    .replace(/\s+([,.;:])/g, "$1")
    .trim()
    .replace(/\.$/, "");
}

function quoteTitle(value) {
  return value.replace(/^["«\[]+|["»\]]+$/g, "").trim();
}

function escapeHtml(value) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function isAssociatedEntry(character) {
  const title = cleanup(character.title || "");
  const lower = title.toLowerCase();

  if (!title || /^(?:[ivxlcdm]+)$/i.test(title)) {
    return false;
  }

  if (/^(bataille|invasion)\s+/i.test(title)) {
    return false;
  }

  if (lower.includes("chronologie") || lower.includes("quête") || lower.includes("quêtes")) {
    return false;
  }

  return true;
}

function normalizeFineSource(raw) {
  const source = cleanup(raw);
  const lower = source.toLowerCase();

  if (!source || /^en:/i.test(source) || /^https?:\/\//i.test(source) || lower.includes("fandom.com")) {
    return null;
  }

  if (/artbook\s*dofus\s*t2/i.test(source) || /artbook\s*t2/i.test(source) || /artbook\s*dofus\s*session\s*2/i.test(source)) {
    const page = source.match(/p\.?\s*([0-9]+(?:\s*(?:-|à|a)\s*[0-9]+)?)/i)?.[1]?.replace(/\s+/g, " ");
    return page
      ? `<li><cite>Artbook DOFUS Session 2</cite>, p. ${page}.</li>`
      : `<li><cite>Artbook DOFUS Session 2</cite>, Ankama Éditions.</li>`;
  }

  if (/artbook\s*dofus\s*t3/i.test(source) || /artbook\s*t3/i.test(source) || /artbook\s*dofus\s*session\s*3/i.test(source)) {
    const page = source.match(/p\.?\s*([0-9]+(?:\s*(?:-|à|a)\s*[0-9]+)?)/i)?.[1]?.replace(/\s+/g, " ");
    return page
      ? `<li><cite>Artbook DOFUS Session 3</cite>, p. ${page}.</li>`
      : `<li><cite>Artbook DOFUS Session 3</cite>, Ankama Éditions.</li>`;
  }

  if (/dofus\s*artbook\s*:?[\s-]*frigost/i.test(source) || /background officiel de frigost/i.test(source)) {
    return `<li><cite>Artbook DOFUS 2.0 : Frigost</cite>, Ankama Éditions.</li>`;
  }

  if (/dofus\s*mag/i.test(source)) {
    const number = source.match(/(?:n°|nº|#)\s*([0-9]+)/i)?.[1];
    return number
      ? `<li><cite>DOFUS Mag</cite>, n°${number}, Ankama Presse.</li>`
      : `<li><cite>DOFUS Mag</cite>, Ankama Presse.</li>`;
  }

  if (/gamakna/i.test(source)) {
    const title = source.replace(/\s*\(https?:\/\/[^)]+\)/i, "");
    return `<li><cite>${cleanup(title)}</cite>, Ankama.</li>`;
  }

  if (/^quêtes?\s+d['’]alignements/i.test(source)) {
    return `<li><cite>DOFUS</cite>, quêtes d'alignement.</li>`;
  }

  if (/^série de quêtes/i.test(source)) {
    const quest = source.replace(/^série de quêtes\s*:\s*/i, "");
    return `<li><cite>DOFUS</cite>, série de quêtes « ${quoteTitle(quest)} ».</li>`;
  }

  if (/^quête\s*[:["\[]/i.test(source)) {
    const quest = source
      .replace(/^quête\s*[:"]?\s*/i, "")
      .replace(/^\[/, "")
      .replace(/\]$/, "");
    return `<li><cite>DOFUS</cite>, quête « ${quoteTitle(quest)} ».</li>`;
  }

  if (/^avis de recherche\s*:/i.test(source)) {
    const target = source.replace(/^avis de recherche\s*:\s*/i, "");
    return `<li><cite>DOFUS</cite>, avis de recherche « ${quoteTitle(target)} ».</li>`;
  }

  if (/^dialogue/i.test(source) || /^dialogues?\s+pnj/i.test(source)) {
    return `<li><cite>DOFUS</cite>, ${source.charAt(0).toLowerCase()}${source.slice(1)}.</li>`;
  }

  if (/^description/i.test(source) || /^descriptions/i.test(source)) {
    return `<li><cite>DOFUS</cite>, ${source.charAt(0).toLowerCase()}${source.slice(1)}.</li>`;
  }

  if (/^serveur/i.test(source) || /^description des serveurs/i.test(source)) {
    return `<li><cite>DOFUS</cite>, ${source.charAt(0).toLowerCase()}${source.slice(1)}.</li>`;
  }

  if (/^almanax/i.test(source)) {
    return `<li><cite>Almanax</cite>, ${source.replace(/^almanax\s*:\s*/i, "")}.</li>`;
  }

  if (/^manga\s*:\s*wakfu/i.test(source) || /^manga wakfu/i.test(source)) {
    return `<li><cite>Wakfu</cite>, manga, Ankama Éditions.</li>`;
  }

  if (/^manga\s*ogrest/i.test(source) || /^manga ogrest/i.test(source)) {
    const tome = source.match(/tome\s*([0-9]+)/i)?.[1];
    return tome
      ? `<li><cite>Ogrest</cite>, manga, tome ${tome}, Ankama Éditions.</li>`
      : `<li><cite>Ogrest</cite>, manga, Ankama Éditions.</li>`;
  }

  if (/^manga\s*dofus/i.test(source) || /^dofus manga/i.test(source)) {
    const tome = source.match(/tome\s*([0-9]+)/i)?.[1];
    return tome
      ? `<li><cite>Dofus</cite>, manga, tome ${tome}, Ankama Éditions.</li>`
      : `<li><cite>Dofus</cite>, manga, Ankama Éditions.</li>`;
  }

  if (/dofus monster/i.test(source)) {
    return `<li><cite>${source.replace(/^le manga\s*/i, "")}</cite>, Ankama Éditions.</li>`;
  }

  if (/^série\s*wakfu\s*:\s*saison/i.test(source) || /^série\s*:\s*wakfu\s*\(saison/i.test(source)) {
    const season = source.match(/saison\s*([0-9]+)/i)?.[1];
    return season
      ? `<li><cite>WAKFU</cite>, saison ${season}, Ankama Animations.</li>`
      : `<li><cite>WAKFU</cite>, série animée, Ankama Animations.</li>`;
  }

  if (/^série\s*wakfu$/i.test(source) || /^série\s*:\s*wakfu$/i.test(source)) {
    return `<li><cite>WAKFU</cite>, série animée, Ankama Animations.</li>`;
  }

  if (/wakfu.*noximilien/i.test(source)) {
    return `<li><cite>WAKFU : Noximilien l'Horloger</cite>, épisode spécial, Ankama Animations.</li>`;
  }

  if (/wakfu.*gardiens/i.test(source)) {
    return `<li><cite>Wakfu : Les Gardiens</cite>, jeu vidéo, Ankama Games.</li>`;
  }

  if (/wakfu.*comte harebourg/i.test(source)) {
    return `<li><cite>Wakfu Heroes : Le Corbeau Noir</cite>, Ankama Éditions.</li>`;
  }

  if (/webtoon.*lance dur/i.test(source) || /derni[eè]re aventure du comte lance/i.test(source)) {
    return `<li><cite>La Dernière Aventure du Comte Lance-Dur</cite>, Ankama Animations.</li>`;
  }

  if (/webtoon.*grande vague/i.test(source) || /la grande vague/i.test(source)) {
    return `<li><cite>WAKFU : La Grande Vague</cite>, Ankama Éditions.</li>`;
  }

  if (/^site du krosmoz/i.test(source) || /^background officiel$/i.test(source)) {
    return `<li><cite>Krosmoz.com</cite>, ancien site officiel du Krosmoz.</li>`;
  }

  if (/wally elconom/i.test(source) || /voyager sans jamais perdre le nord/i.test(source)) {
    return `<li><cite>Wally Elconom : Voyager sans jamais perdre le nord</cite>, texte officiel Ankama.</li>`;
  }

  if (/acidrik fenlapanse/i.test(source) || /fécaline la sage/i.test(source) || /fecaline la sage/i.test(source) || /candice yonéhair/i.test(source) || /hugo frais/i.test(source) || /ereziah melkewel/i.test(source) || /baul punyan/i.test(source)) {
    return `<li><cite>${source}</cite>, texte officiel Ankama.</li>`;
  }

  if (/^court-métrage\s*:\s*goultard/i.test(source)) {
    return `<li><cite>Goultard le Barbare</cite>, épisode spécial, Ankama Animations.</li>`;
  }

  if (/kroshop.*goultard/i.test(source)) {
    return `<li><cite>Goultard le Barbare</cite>, support officiel Ankama.</li>`;
  }

  if (/figurine krosmaster/i.test(source)) {
    return `<li><cite>Krosmaster</cite>, figurine « ${source.replace(/^figurine krosmaster\s*:\s*/i, "")} », Ankama.</li>`;
  }

  return null;
}

const sourcePages = new Map();

function collectSourcePagesFromDirectory({ dir, files, slugFromFile, hrefForSlug, indexKeyForSlug }) {
  for (const file of files) {
    const slug = slugFromFile(file);
    if (!slug) {
      continue;
    }

    const html = readFileSync(join(dir, file), "utf8");
    const title = extractTitle(html, slug);
    const details = html.match(/<details class="bio-sources">([\s\S]*?)<\/details>/i);

    if (!details) {
      continue;
    }

    const items = [...details[1].matchAll(/<li>([\s\S]*?)<\/li>/gi)];
    for (const item of items) {
      const source = normalizeDisplaySource(extractSourceName(item[1]));
      if (!source) {
        continue;
      }

      if (!sourcePages.has(source)) {
        sourcePages.set(source, new Map());
      }

      sourcePages.get(source).set(indexKeyForSlug(slug), {
        href: hrefForSlug(slug),
        title
      });
    }
  }
}

collectSourcePagesFromDirectory({
  dir: charactersDir,
  files: readdirSync(charactersDir),
  slugFromFile(file) {
    return file.endsWith(".html") && file !== "personnages.html" ? basename(file, ".html") : "";
  },
  hrefForSlug(slug) {
    return `../personnages/${slug}`;
  },
  indexKeyForSlug(slug) {
    return `personnage:${slug}`;
  }
});

collectSourcePagesFromDirectory({
  dir: groupsDir,
  files: readdirSync(groupsDir),
  slugFromFile(file) {
    return file.endsWith("-biographie.html") ? basename(file, "-biographie.html") : "";
  },
  hrefForSlug(slug) {
    return `../groupes/${slug}-biographie`;
  },
  indexKeyForSlug(slug) {
    return `groupe:${slug}`;
  }
});

collectSourcePagesFromDirectory({
  dir: regionsDir,
  files: readdirSync(regionsDir),
  slugFromFile(file) {
    return file.endsWith("-biographie.html") ? basename(file, "-biographie.html") : "";
  },
  hrefForSlug(slug) {
    return `../regions/${slug}-biographie`;
  },
  indexKeyForSlug(slug) {
    return `region:${slug}`;
  }
});

const sourceCandidates = new Map();
const normalizedIndex = new Map();
const siteCharacterSlugs = new Set(
  readdirSync(charactersDir)
    .filter((file) => file.endsWith(".html") && file !== "personnages.html")
    .map((file) => basename(file, ".html"))
);

for (const [source, pages] of sourcePages.entries()) {
  const displaySource = normalizeDisplaySource(source);
  if (!normalizedIndex.has(displaySource)) {
    normalizedIndex.set(displaySource, new Map());
  }

  for (const [entryKey, page] of pages.entries()) {
    const [kind, slug] = entryKey.split(":");
    normalizedIndex.get(displaySource).set(entryKey, {
      title: page.title,
      slug,
      kind,
      onSite: true
    });
  }
}

if (existsSync(broadIndexPath)) {
  const broadIndex = JSON.parse(readFileSync(broadIndexPath, "utf8"));

  for (const sourceEntry of broadIndex.sources ?? []) {
    const normalizedItem = normalizeFineSource(sourceEntry.rawSource);
    if (!normalizedItem) {
      continue;
    }

    const source = normalizeDisplaySource(extractSourceName(normalizedItem));
    if (!source) {
      continue;
    }

    if (!normalizedIndex.has(source)) {
      normalizedIndex.set(source, new Map());
    }
    if (!sourceCandidates.has(source)) {
      sourceCandidates.set(source, new Map());
    }

    for (const character of sourceEntry.characters ?? []) {
      if (!isAssociatedEntry(character)) {
        continue;
      }

      const slug = character.slug || "";
      if (!slug) {
        continue;
      }

      normalizedIndex.get(source).set(slug, {
        title: character.title,
        slug,
        onSite: siteCharacterSlugs.has(slug)
      });

      if (!siteCharacterSlugs.has(slug)) {
        sourceCandidates.get(source).set(slug, {
          title: character.title,
          slug
        });
      }
    }
  }
}

function slugify(value) {
  return String(value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[’']/g, "-")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function addManualCandidates(source, titles) {
  if (!normalizedIndex.has(source)) {
    normalizedIndex.set(source, new Map());
  }
  if (!sourceCandidates.has(source)) {
    sourceCandidates.set(source, new Map());
  }

  for (const title of titles) {
    const slug = slugify(title);
    if (!slug || siteCharacterSlugs.has(slug)) {
      continue;
    }

    normalizedIndex.get(source).set(slug, {
      title,
      slug,
      onSite: false
    });
    sourceCandidates.get(source).set(slug, {
      title,
      slug
    });
  }
}

addManualCandidates("WAKFU, MMORPG, Ankama Games", [
  "Ullu",
  "Chad",
  "Mishell",
  "Serre d'Acier",
  "Excarnus",
  "Milkar",
  "Magmog",
  "Shadofang",
  "Sham Moon"
]);

addManualCandidates("Ogrest, manga, Ankama Éditions", [
  "Lupa",
  "Ramona",
  "Trumbo le Iop",
  "Kalinka",
  "Cayenne",
  "Rocou",
  "Pili",
  "Buzzo Melvins",
  "Dale Melvins",
  "Klobar",
  "Kabras",
  "Dernière Sentinelle",
  "Larentia",
  "Manolo",
  "Malec",
  "Père Lobo",
  "Ygie",
  "Cendre Mystigrize"
]);

addManualCandidates("Dofus, manga, Ankama Éditions", [
  "Vald",
  "Lily",
  "Crail",
  "Ejipe",
  "Noir Jack",
  "Bilbiblabalou",
  "Li Crounch del Toro",
  "Roi Gelax",
  "Clustus Sheran Sharm",
  "Many",
  "Bruss",
  "Galgarion",
  "Mamie Bonbon",
  "Kuri",
  "Mylaise",
  "Groukakoss",
  "Gart Gartigan",
  "Von Krakendorf",
  "Lagoyave",
  "Nord",
  "Sud",
  "Est",
  "Ouest",
  "Raoul",
  "Francis",
  "Joseph",
  "Ala Babi",
  "Jean-Folle Gaulé",
  "Blanc Jack",
  "Enutroïd"
]);

function sourceHref(source) {
  const internalHref = workSourceLinks.get(normalizeKey(source));
  if (internalHref) {
    return {
      href: internalHref,
      external: false
    };
  }

  if (source.startsWith("DOFUS, MMORPG")) {
    return { href: sourceLinks.get("DOFUS"), external: true };
  }
  if (source.startsWith("WAKFU, MMORPG") || source.startsWith("WAKFU, série") || source.startsWith("WAKFU, saison")) {
    return { href: sourceLinks.get("WAKFU"), external: true };
  }
  if (source.startsWith("WAVEN")) {
    return { href: sourceLinks.get("WAVEN"), external: true };
  }
  if (source.startsWith("Savara")) {
    return { href: sourceLinks.get("Savara"), external: true };
  }
  if (source.startsWith("Krosmoz.com")) {
    return { href: sourceLinks.get("Krosmoz.com"), external: true };
  }

  if (source.includes("Grande Vague")) {
    return { href: "https://www.ankama-shop.com/fr/1347-wakfu-la-grande-vague", external: true };
  }

  if (source.startsWith("Islands of Wakfu") || source.startsWith("One More Gate: A Wakfu Legend")) {
    return { href: "https://www.ankama.com/fr", external: true };
  }

  if (
    source.includes("Ankama Éditions") ||
    source.startsWith("Dofus Monster") ||
    source.startsWith("Dofus, manga") ||
    source.startsWith("Wakfu, manga") ||
    source.startsWith("Wakfu Heroes") ||
    source.startsWith("Remington") ||
    source.startsWith("Maskemane") ||
    source.startsWith("Pandala") ||
    source.startsWith("Ogrest, manga")
  ) {
    return { href: "https://www.ankama-editions.com/fr", external: true };
  }

  return null;
}

function sourceIntro(source) {
  if (source.startsWith("Krosmoz.com")) {
    return "Ancien site officiel du Krosmoz, utilisé pour les bases cosmologiques et historiques.";
  }
  if (source.startsWith("Wally Elconom")) {
    return "Texte officiel Ankama repris par Dofus RP comme source principale de nombreuses régions du Monde des Douze.";
  }
  if (source.startsWith("Krosmoz Corner")) {
    return "Émissions Ankama Live utilisées pour les révélations et confirmations récentes du lore.";
  }
  if (source.startsWith("Almanax")) {
    return "Contenus officiels DOFUS liés aux Mérydes et aux Protecteurs des mois.";
  }
  return "Source primaire Ankama utilisée dans les bibliographies de fiches.";
}

function pageLinks(pages) {
  return pages
    .sort((a, b) => a.title.localeCompare(b.title, "fr"))
    .map((page) => `<a href="${page.href}">${page.title}</a>`)
    .join(", ");
}

function candidateNames(characters) {
  return characters
    .sort((a, b) => a.title.localeCompare(b.title, "fr"))
    .map((character) => `<span class="source-missing-character">${escapeHtml(character.title)}</span>`)
    .join(", ");
}

const sortedSources = [...new Set([...sourcePages.keys(), ...sourceCandidates.keys()])].sort((a, b) => {
  const aIndex = preferredOrder.indexOf(a);
  const bIndex = preferredOrder.indexOf(b);
  if (aIndex !== -1 || bIndex !== -1) {
    return (aIndex === -1 ? 999 : aIndex) - (bIndex === -1 ? 999 : bIndex);
  }
  return a.localeCompare(b, "fr");
});

const indexCards = sortedSources.map((source) => {
  const link = sourceHref(source);
  const title = link?.href
    ? `<a href="${link.href}"${link.external ? ' target="_blank" rel="noopener noreferrer"' : ""}>${source}</a>`
    : source;
  const pages = [...(sourcePages.get(source)?.values() ?? [])];
  const candidates = [...(sourceCandidates.get(source)?.values() ?? [])];
  const pagesBlock = pages.length > 0
    ? `        <details class="source-page-list">
          <summary>Pages liées (${pages.length})</summary>
          <p>${pageLinks(pages)}</p>
        </details>`
    : "";
  const candidatesBlock = candidates.length > 0
    ? `        <details class="source-page-list source-page-list--missing">
          <summary>Personnages / groupes à ajouter (${candidates.length})</summary>
          <p>${candidateNames(candidates)}</p>
        </details>`
    : "";
  return `      <article class="source-card source-card--index">
        <h3>${title}</h3>
        <p>${sourceIntro(source)}</p>
${[pagesBlock, candidatesBlock].filter(Boolean).join("\n")}
      </article>`;
}).join("\n\n");

const newSourcesSection = `  <section class="about-section about-sources" aria-labelledby="about-sources-title">
    <div class="about-section-heading">
      <h2 id="about-sources-title">Sources utilisées</h2>
      <p>Liste des sources bibliographiques reliées aux fiches du site et aux personnages, groupes ou régions repérés pour de futures fiches.</p>
    </div>

    <div class="source-grid source-grid--index">
${indexCards}
    </div>
  </section>`;

let about = readFileSync(aboutPath, "utf8");
const sectionRegex = /  <section class="about-section about-sources"[\s\S]*?  <\/section>\r?\n/;
const match = about.match(sectionRegex);
if (match) {
  about = about.replace(match[0], "");
}

const heroAnchor = /(<\/figure>\r?\n  <\/section>\r?\n)/;
if (!heroAnchor.test(about)) {
  throw new Error("Fin du bloc hero introuvable.");
}

about = about.replace(heroAnchor, `$1\n${newSourcesSection}\n`);
writeFileSync(aboutPath, about, "utf8");
writeFileSync(normalizedIndexPath, `${JSON.stringify({
  generatedAt: new Date().toISOString(),
  note: "Index normalisé des sources officielles et des personnages, groupes ou régions associés, préparé pour les futures fiches.",
  sources: [...normalizedIndex.entries()].map(([source, characters]) => ({
    source,
    characters: [...characters.values()].sort((a, b) => a.title.localeCompare(b.title, "fr"))
  })).sort((a, b) => a.source.localeCompare(b.source, "fr"))
}, null, 2)}\n`, "utf8");

console.log(JSON.stringify({
  sources: sortedSources.length,
  linkedPages: [...sourcePages.values()].reduce((total, pages) => total + pages.size, 0),
  pendingCharacters: [...sourceCandidates.values()].reduce((total, characters) => total + characters.size, 0),
  normalizedSources: normalizedIndex.size
}, null, 2));
