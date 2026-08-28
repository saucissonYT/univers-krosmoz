import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, join } from "node:path";

const root = process.cwd();
const hintsPath = join(root, "data", "sources", "wiki-character-source-hints.json");
const broadIndexPath = join(root, "data", "sources", "wiki-source-character-index.json");
const hints = JSON.parse(readFileSync(hintsPath, "utf8"));
const broadIndex = JSON.parse(readFileSync(broadIndexPath, "utf8"));
const groupsDir = join(root, "pages", "groupes");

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

function normalizeFineSource(raw) {
  const source = cleanup(raw);
  const lower = source.toLowerCase();

  if (!source || /^en:/i.test(source) || /^https?:\/\//i.test(source)) {
    return null;
  }

  if (lower.includes("fandom.com")) {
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
    return `<li><cite>WAKFU</cite>, série animée, Ankama Animations.</li>`;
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

function existingListItems(html) {
  const details = html.match(/<details class="bio-sources">([\s\S]*?)<\/details>/i);
  if (!details) {
    return [];
  }
  return [...details[1].matchAll(/<li>[\s\S]*?<\/li>/gi)].map((match) => match[0]);
}

function normalizeForCompare(li) {
  return li
    .replace(/<[^>]+>/g, " ")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .replace(/\.$/, "")
    .trim()
    .toLowerCase()
    .replace(/^wakfu\s*,\s*saison\s*[0-9]+\s*,\s*ankama animations$/, "wakfu, serie animee, ankama animations")
    .replace(/^serie\s+wakfu\s*,\s*saison\s*[0-9]+$/, "wakfu, serie animee, ankama animations")
    .replace(/^wakfu\s*-\s*manga\s*,\s*manga\s*,\s*ankama editions$/, "wakfu, manga, ankama editions")
    .replace(/^dofus\s*-\s*manga\s*,\s*manga\s*,\s*ankama editions$/, "dofus, manga, ankama editions")
    .replace(/^wakfu\s*:\s*la grande vague\s*,\s*ankama editions$/, "wakfu la grande vague, ankama editions")
    .replace(/^wakfu\s*-\s*la grande vague\s*,\s*webtoon\s*,\s*ankama \/ allskreen$/, "wakfu la grande vague, ankama editions")
    .replace(/\s+([,.;:])/g, "$1");
}

let updated = 0;
const summary = {
  characters: [],
  groups: []
};

function appendSourcesToBio(filePath, additions) {
  const html = readFileSync(filePath, "utf8");
  const currentItems = existingListItems(html);
  if (currentItems.length === 0) {
    return 0;
  }

  const seen = new Set(currentItems.map(normalizeForCompare));
  const uniqueAdditions = [];

  for (const item of additions) {
    const comparable = normalizeForCompare(item);
    if (seen.has(comparable)) {
      continue;
    }
    seen.add(comparable);
    uniqueAdditions.push(item);
  }

  if (uniqueAdditions.length === 0) {
    return 0;
  }

  const next = html.replace(/(\s*<\/ul>\s*<\/details>)/, `\n${uniqueAdditions.map((item) => `          ${item}`).join("\n")}$1`);
  writeFileSync(filePath, next, "utf8");
  return uniqueAdditions.length;
}

for (const character of hints.characters) {
  const filePath = join(root, "pages", "personnages", `${character.slug}.html`);
  const additions = [];

  for (const wikiSource of character.wikiSources) {
    if (wikiSource.wiki !== "dofus-rp") {
      continue;
    }

    for (const raw of wikiSource.sources) {
      const item = normalizeFineSource(raw);
      if (!item) {
        continue;
      }
      additions.push(item);
    }
  }

  const added = appendSourcesToBio(filePath, additions);
  if (added > 0) {
    updated += 1;
    summary.characters.push({ slug: character.slug, added });
  }
}

const groupSlugs = new Set(
  readdirSync(groupsDir)
    .filter((file) => file.endsWith("-biographie.html"))
    .map((file) => basename(file, "-biographie.html"))
);
const groupSourceItems = new Map();

for (const sourceEntry of broadIndex.sources ?? []) {
  const item = normalizeFineSource(sourceEntry.rawSource);
  if (!item) {
    continue;
  }

  for (const entry of sourceEntry.characters ?? []) {
    if (entry.wiki !== "dofus-rp" || !groupSlugs.has(entry.slug)) {
      continue;
    }

    if (!groupSourceItems.has(entry.slug)) {
      groupSourceItems.set(entry.slug, []);
    }
    groupSourceItems.get(entry.slug).push(item);
  }
}

for (const [slug, additions] of groupSourceItems.entries()) {
  const filePath = join(groupsDir, `${slug}-biographie.html`);
  const added = appendSourcesToBio(filePath, additions);
  if (added > 0) {
    updated += 1;
    summary.groups.push({ slug, added });
  }
}

console.log(JSON.stringify({
  updated,
  characters: summary.characters.length,
  groups: summary.groups.length,
  examples: {
    characters: summary.characters.slice(0, 20),
    groups: summary.groups.slice(0, 20)
  }
}, null, 2));
