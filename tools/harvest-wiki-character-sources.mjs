import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, dirname, join } from "node:path";

const root = process.cwd();
const charactersDir = join(root, "pages", "personnages");
const outputPath = join(root, "data", "sources", "wiki-character-source-hints.json");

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
  },
  {
    id: "krosmoz-en",
    label: "Krosmoz Wiki EN",
    api: "https://krosmoz.fandom.com/api.php"
  }
];

function stripTags(value) {
  return value.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
}

function titleFromHtml(html, slug) {
  const h1 = html.match(/<h1 class="hero-name">([\s\S]*?)<\/h1>/i);
  if (h1) {
    return stripTags(h1[1]);
  }
  return slug.split("-").map((part) => part.charAt(0).toUpperCase() + part.slice(1)).join(" ");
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
    .filter((line) => !/^liste des catégories$/i.test(line))
    .filter((line) => !/^sauf mention contraire/i.test(line));
}

async function apiGet(api, params) {
  const url = new URL(api);
  for (const [key, value] of Object.entries(params)) {
    url.searchParams.set(key, value);
  }
  const response = await fetch(url, {
    headers: {
      "user-agent": "Univers-Krosmoz source audit"
    }
  });
  if (!response.ok) {
    throw new Error(`${response.status} ${response.statusText}`);
  }
  return response.json();
}

async function findPage(wiki, title) {
  const exact = await apiGet(wiki.api, {
    action: "query",
    redirects: "1",
    titles: title,
    prop: "revisions",
    rvprop: "content",
    format: "json",
    formatversion: "2"
  });

  const exactPage = exact.query?.pages?.[0];
  if (exactPage && !exactPage.missing) {
    return exactPage;
  }

  const search = await apiGet(wiki.api, {
    action: "query",
    list: "search",
    srsearch: title,
    srlimit: "1",
    format: "json",
    formatversion: "2"
  });
  const candidate = search.query?.search?.[0]?.title;
  if (!candidate) {
    return null;
  }

  const found = await apiGet(wiki.api, {
    action: "query",
    redirects: "1",
    titles: candidate,
    prop: "revisions",
    rvprop: "content",
    format: "json",
    formatversion: "2"
  });

  const foundPage = found.query?.pages?.[0];
  return foundPage && !foundPage.missing ? foundPage : null;
}

const characters = readdirSync(charactersDir)
  .filter((file) => file.endsWith(".html") && file !== "personnages.html")
  .map((file) => {
    const slug = basename(file, ".html");
    const html = readFileSync(join(charactersDir, file), "utf8");
    return {
      slug,
      title: titleFromHtml(html, slug)
    };
  });

async function harvestCharacter(character) {
  const wikiSources = [];
  for (const wiki of wikiApis) {
    try {
      const page = await findPage(wiki, character.title);
      if (!page?.revisions?.[0]?.content) {
        continue;
      }
      const lines = extractSourceLines(page.revisions[0].content);
      if (lines.length === 0) {
        continue;
      }
      wikiSources.push({
        wiki: wiki.id,
        wikiLabel: wiki.label,
        pageTitle: page.title,
        sources: lines
      });
    } catch (error) {
      wikiSources.push({
        wiki: wiki.id,
        wikiLabel: wiki.label,
        error: error.message,
        sources: []
      });
    }
  }

  if (wikiSources.length > 0) {
    return { ...character, wikiSources };
  }
  return null;
}

async function mapLimit(items, limit, mapper) {
  const results = new Array(items.length);
  let index = 0;

  async function worker() {
    while (index < items.length) {
      const currentIndex = index;
      index += 1;
      results[currentIndex] = await mapper(items[currentIndex], currentIndex);
    }
  }

  await Promise.all(Array.from({ length: limit }, worker));
  return results;
}

const results = (await mapLimit(characters, 8, harvestCharacter)).filter(Boolean);

mkdirSync(dirname(outputPath), { recursive: true });
writeFileSync(outputPath, `${JSON.stringify({
  generatedAt: new Date().toISOString(),
  note: "Sources brutes relevées depuis les sections Sources/Références de wikis communautaires. À normaliser et vérifier avant affichage.",
  characters: results
}, null, 2)}\n`, "utf8");

console.log(JSON.stringify({
  charactersScanned: characters.length,
  charactersWithWikiSources: results.length,
  outputPath
}, null, 2));
