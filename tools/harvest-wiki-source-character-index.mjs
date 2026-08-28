import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, dirname, join } from "node:path";

const root = process.cwd();
const outputPath = join(root, "data", "sources", "wiki-source-character-index.json");

const wikiApis = [
  {
    id: "dofus-rp",
    label: "Wiki Role Play Dofus",
    api: "https://dofus-rp.fandom.com/fr/api.php"
  },
  {
    id: "krosmoz-fr",
    label: "Wiki Krosmoz FR",
    api: "https://krosmoz.fandom.com/fr/api.php"
  }
];

const siteSlugs = new Set(
  readdirSync(join(root, "pages", "personnages"))
    .filter((file) => file.endsWith(".html") && file !== "personnages.html")
    .map((file) => basename(file, ".html"))
);

function slugify(value) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/&/g, " et ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function decodeEntities(value) {
  return value
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#039;/g, "'")
    .replace(/&apos;/g, "'")
    .replace(/&nbsp;/g, " ");
}

function cleanWikitextLine(line) {
  return decodeEntities(line)
    .replace(/<ref[^>]*>[\s\S]*?<\/ref>/gi, "")
    .replace(/<ref[^/]*\/>/gi, "")
    .replace(/\{\{[^{}]*\}\}/g, "")
    .replace(/\[\[(?:[^|\]]*\|)?([^\]]+)\]\]/g, "$1")
    .replace(/\[(https?:\/\/[^\s\]]+)\s+([^\]]+)\]/g, "$2 ($1)")
    .replace(/\[(https?:\/\/[^\s\]]+)\]/g, "$1")
    .replace(/''+/g, "")
    .replace(/<[^>]+>/g, "")
    .replace(/^[*#:;\s]+/, "")
    .replace(/\s+/g, " ")
    .replace(/\s+([,.;:])/g, "$1")
    .trim();
}

function extractSourceLines(wikitext) {
  const section = wikitext.match(/==\s*(?:Sources?|Références?|References?)\s*==([\s\S]*?)(?=\n==[^=]|(?:\n\[\[Cat[ée]gor)|$)/i);
  if (!section) {
    return [];
  }

  return section[1]
    .split(/\r?\n/)
    .map(cleanWikitextLine)
    .filter(Boolean)
    .filter((line) => !/^liste des catégories$/i.test(line));
}

function extractCategories(wikitext) {
  return [...wikitext.matchAll(/\[\[Cat[ée]gorie:([^\]|]+)(?:\|[^\]]*)?\]\]/gi)]
    .map((match) => match[1].trim());
}

function looksLikeCharacter(title, categories, wikitext) {
  const lowerTitle = title.toLowerCase();
  if (lowerTitle.includes("/") || lowerTitle.includes(":")) {
    return false;
  }

  const categoryText = categories.join(" ").toLowerCase();
  const negative = /(lieu|région|region|donjon|quête|quete|objet|arme|équipement|equipement|dofus$|ressource|sort|classe|organisation|peuple|catégorie|bestiaire|monstre|famille de monstres)/;
  const positive = /(personnage|masculin|féminin|feminin|dragons?|démons?|demons?|dieux|déesse|deesse|méryde|meryde|protecteur|huppermage|fécas?|fecas?|iops?|crâs?|cras?|xélors?|xelors?|sadidas?|sacrieur|eniripsa|enutrof|osamodas|sram|pandawa|zobal|roublard|shushu|eliatrope|éliatrope)/;

  if (positive.test(categoryText)) {
    return true;
  }

  if (negative.test(categoryText)) {
    return false;
  }

  return /\{\{infobox[\s\S]{0,700}(classe|famille|naissance|organisation|résidence|residence|sexe|race)\s*=/i.test(wikitext);
}

async function apiGet(api, params) {
  const url = new URL(api);
  for (const [key, value] of Object.entries(params)) {
    url.searchParams.set(key, value);
  }
  const response = await fetch(url, {
    headers: { "user-agent": "Univers-Krosmoz source character index" }
  });
  if (!response.ok) {
    throw new Error(`${response.status} ${response.statusText}`);
  }
  return response.json();
}

async function listAllPages(wiki) {
  const pages = [];
  let apcontinue;
  do {
    const data = await apiGet(wiki.api, {
      action: "query",
      list: "allpages",
      apnamespace: "0",
      aplimit: "500",
      format: "json",
      formatversion: "2",
      ...(apcontinue ? { apcontinue } : {})
    });
    pages.push(...(data.query?.allpages || []));
    apcontinue = data.continue?.apcontinue;
  } while (apcontinue);
  return pages;
}

async function fetchPageBatch(wiki, titles) {
  const data = await apiGet(wiki.api, {
    action: "query",
    titles: titles.join("|"),
    prop: "revisions|categories",
    rvprop: "content",
    cllimit: "max",
    format: "json",
    formatversion: "2"
  });
  return data.query?.pages || [];
}

function normalizeRawSource(source) {
  return source.replace(/\.$/, "").trim();
}

const sourceCharacters = new Map();
const wikiStats = {};

for (const wiki of wikiApis) {
  const allPages = await listAllPages(wiki);
  wikiStats[wiki.id] = { pages: allPages.length, pagesWithSources: 0, characterPagesWithSources: 0 };

  for (let index = 0; index < allPages.length; index += 50) {
    const batch = allPages.slice(index, index + 50).map((page) => page.title);
    const pages = await fetchPageBatch(wiki, batch);

    for (const page of pages) {
      const wikitext = page.revisions?.[0]?.content || "";
      const sources = extractSourceLines(wikitext).map(normalizeRawSource).filter(Boolean);
      if (sources.length === 0) {
        continue;
      }
      wikiStats[wiki.id].pagesWithSources += 1;

      const categories = [
        ...extractCategories(wikitext),
        ...(page.categories || []).map((category) => category.title.replace(/^Cat[ée]gorie:/i, ""))
      ];
      if (!looksLikeCharacter(page.title, categories, wikitext)) {
        continue;
      }
      wikiStats[wiki.id].characterPagesWithSources += 1;

      const slug = slugify(page.title);
      const character = {
        title: page.title,
        slug,
        onSite: siteSlugs.has(slug),
        wiki: wiki.id,
        wikiLabel: wiki.label
      };

      for (const source of sources) {
        if (!sourceCharacters.has(source)) {
          sourceCharacters.set(source, new Map());
        }
        const characters = sourceCharacters.get(source);
        if (!characters.has(`${wiki.id}:${page.title}`)) {
          characters.set(`${wiki.id}:${page.title}`, character);
        }
      }
    }
  }
}

const sources = [...sourceCharacters.entries()]
  .map(([source, characters]) => ({
    rawSource: source,
    characters: [...characters.values()].sort((a, b) => a.title.localeCompare(b.title, "fr"))
  }))
  .sort((a, b) => a.rawSource.localeCompare(b.rawSource, "fr"));

mkdirSync(dirname(outputPath), { recursive: true });
writeFileSync(outputPath, `${JSON.stringify({
  generatedAt: new Date().toISOString(),
  note: "Index large des sources brutes citées par les wikis et des pages de personnages associées. Les libellés doivent être normalisés avant affichage public.",
  wikiStats,
  sources
}, null, 2)}\n`, "utf8");

console.log(JSON.stringify({
  wikiStats,
  sources: sources.length,
  outputPath
}, null, 2));
