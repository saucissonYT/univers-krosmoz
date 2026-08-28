import { readdirSync, readFileSync } from "node:fs";
import { basename, join } from "node:path";

const root = process.cwd();
const hints = JSON.parse(readFileSync(join(root, "data", "sources", "wiki-character-source-hints.json"), "utf8"));
const charactersDir = join(root, "pages", "personnages");

const titleToSource = [
  [/^wakfu\s*hs\s*:\s*comte harebourg/i, "wakfu"],
  [/^s[ée]rie wakfu/i, "wakfu"],
  [/^webtoon\s*:\s*lance dur/i, "lancedur"],
  [/^la derni[eè]re aventure du comte lance dur/i, "lancedur"],
  [/^webtoon\s*wakfu\s*;?\s*la grande vague/i, "grande vague"],
  [/^gamakna/i, "gamakna"],
  [/^artbook dofus/i, "artbook dofus"],
  [/^dofus monster/i, "dofus monster"],
  [/^dofus manga/i, "dofus manga"],
  [/^manga\s*:\s*wakfu/i, "wakfu manga"],
  [/^manga\s*:\s*dofus/i, "dofus manga"],
  [/^dofus,\s*livre i/i, "julith"],
  [/^background officiel de frigost/i, "frigost"],
  [/^background officiel$/i, "background officiel"],
  [/^site du krosmoz/i, "site du krosmoz"],
  [/^almanax/i, "almanax"],
  [/^qu[eê]te/i, "qu[eê]te"],
  [/^avis de recherche/i, "avis de recherche"],
  [/^dialogue/i, "dialogue"],
  [/^description/i, "description"],
  [/^dofus\s*:\s*mmorpg/i, "dofus"],
  [/^dofus$/i, "dofus"],
  [/^wakfu$/i, "wakfu"],
  [/^waven$/i, "waven"]
];

const sourceToUniverse = {
  "lancedur": ["lancedur", "lance dur", "lance-dur"],
  "wakfu": ["wakfu"],
  "wakfu manga": ["wakfu"],
  "grande vague": ["wakfu", "grande vague"],
  "gamakna": ["dofus", "gamakna"],
  "artbook dofus": ["dofus"],
  "dofus monster": ["dofus"],
  "dofus manga": ["dofus"],
  "julith": ["dofus", "julith"],
  "frigost": ["dofus"],
  "background officiel": ["dofus", "wakfu"],
  "site du krosmoz": ["krosmoz", "dofus", "wakfu"],
  "almanax": ["dofus"],
  "qu[eê]te": ["dofus"],
  "avis de recherche": ["dofus"],
  "dialogue": ["dofus"],
  "description": ["dofus"],
  "dofus": ["dofus"],
  "wakfu": ["wakfu"],
  "waven": ["waven"]
};

function normalize(value) {
  return String(value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

function getUniverse(html) {
  const match = html.match(/<div class="info-label">Univers<\/div>\s*<div class="info-value">([\s\S]*?)<\/div>/i);
  return normalize(match?.[1] || "");
}

function classify(raw) {
  const value = normalize(raw).replace(/\s+/g, " ").trim();
  return titleToSource.find(([pattern]) => pattern.test(value))?.[1] || null;
}

const siteFiles = new Set(
  readdirSync(charactersDir)
    .filter((file) => file.endsWith(".html") && file !== "personnages.html")
    .map((file) => basename(file, ".html"))
);

const issues = [];
for (const character of hints.characters) {
  if (!siteFiles.has(character.slug)) continue;
  const html = readFileSync(join(charactersDir, `${character.slug}.html`), "utf8");
  const universe = getUniverse(html);
  for (const wiki of character.wikiSources || []) {
    if (wiki.wiki !== "dofus-rp") continue;
    for (const raw of wiki.sources || []) {
      const kind = classify(raw);
      const allowed = kind ? sourceToUniverse[kind] : null;
      if (!allowed || !universe || allowed.some((value) => universe.includes(value))) continue;
      issues.push({ slug: character.slug, title: character.title, universe, source: raw });
    }
  }
}

console.log(JSON.stringify({ checked: siteFiles.size, issues: issues.length, issues }, null, 2));
