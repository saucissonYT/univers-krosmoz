import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, join } from "node:path";

const root = process.cwd();
const charactersDir = join(root, "pages", "personnages");

const sourceCatalog = {
  krosmoz: "<li><cite>Krosmoz.com</cite>, ancien site officiel du Krosmoz, rubriques de présentation du Krosmoz, des plans, des dieux, des dragons et des peuples primordiaux.</li>",
  dofus: "<li><cite>DOFUS</cite>, MMORPG, Ankama Games.</li>",
  wakfuMmo: "<li><cite>WAKFU</cite>, MMORPG, Ankama Games.</li>",
  wakfuSeries: "<li><cite>WAKFU</cite>, série animée, Ankama Animations.</li>",
  wakfuS4: "<li><cite>WAKFU</cite>, saison 4, Ankama Animations, 2024.</li>",
  waven: "<li><cite>WAVEN</cite>, jeu vidéo, Ankama Games.</li>",
  islands: "<li><cite>Islands of Wakfu</cite>, Ankama Play, 2011.</li>",
  grandeVague: "<li><cite>WAKFU : La Grande Vague</cite>, Ankama Éditions.</li>",
  grandeVagueT2: "<li><cite>WAKFU : La Grande Vague</cite>, tome 2, Ankama Éditions, 2025.</li>",
  kerubim: "<li><cite>DOFUS : Aux trésors de Kerubim</cite>, série animée, Ankama Animations, 2013.</li>",
  julith: "<li><cite>Dofus, livre I : Julith</cite>, long métrage, Ankama Animations, 2016.</li>",
  goultard: "<li><cite>Goultard le Barbare</cite>, épisode spécial, Ankama Animations.</li>",
  ogrest: "<li><cite>Ogrest</cite>, manga, Ankama Éditions.</li>",
  dofusManga: "<li><cite>Dofus</cite>, manga, Ankama Éditions.</li>",
  dofusMonster: "<li><cite>Dofus Monster</cite>, Ankama Éditions.</li>",
  wakfuManga: "<li><cite>Wakfu</cite>, manga, Ankama Éditions.</li>",
  wakfuHeroes: "<li><cite>Wakfu Heroes</cite>, Ankama Éditions.</li>",
  remington: "<li><cite>Remington</cite>, bande dessinée, Ankama Éditions.</li>",
  maskemane: "<li><cite>Maskemane</cite>, bande dessinée, Ankama Éditions.</li>",
  pandala: "<li><cite>Pandala</cite>, bande dessinée, Ankama Éditions.</li>",
  lancedur: "<li><cite>La Dernière Aventure du Comte Lance-Dur</cite>, Ankama Animations.</li>",
  bestiale: "<li><cite>Bestiale</cite>, récit du Krosmoz, Ankama.</li>",
  oneMoreGate: "<li><cite>One More Gate: A Wakfu Legend</cite>, Ankama Games.</li>",
  almanax: "<li><cite>Almanax</cite>, contenu officiel DOFUS, Ankama Games.</li>",
  krosmozCorner: "<li><cite>Krosmoz Corner : l'histoire du Krosmoz de A à Z</cite>, Ankama Live, émissions des 19 et 26 août 2026.</li>"
};

const bySlug = new Map([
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
  ["grougalorasalar", ["wakfuSeries", "wakfuS4", "grandeVague"]],
  ["reines-de-bonta", ["wakfuS4", "grandeVague"]],
  ["toross-mordal", ["wakfuS4"]],
  ["rotalstrom", ["wakfuS4"]],
  ["kerubim-crepin", ["kerubim", "julith"]],
  ["atcham-crepin", ["kerubim", "julith"]],
  ["joris-jurgen", ["kerubim", "julith"]],
  ["julith-abigor", ["julith"]],
  ["jahash-jurgen", ["julith"]],
  ["bakara-jurgen", ["julith"]],
  ["khan-karkass", ["julith"]],
  ["goultard", ["goultard", "dofusManga", "wakfuSeries", "wakfuS4"]],
  ["katar", ["goultard"]],
  ["dark-vlad", ["goultard", "dofusManga"]],
  ["ogrest", ["ogrest", "wakfuSeries"]],
  ["dathura", ["ogrest", "wakfuSeries"]],
  ["otomai", ["ogrest", "dofus"]],
  ["echo", ["ogrest", "wakfuSeries"]],
  ["oropo", ["wakfuSeries", "oneMoreGate"]],
  ["ush-galesh", ["ogrest", "wakfuSeries", "dofus"]],
  ["coqueline", ["ogrest", "lancedur"]],
  ["poo", ["ogrest", "wakfuSeries"]],
  ["kali", ["ogrest", "wakfuSeries"]],
  ["sipho", ["ogrest", "wakfuSeries"]],
  ["bump", ["ogrest", "wakfuSeries"]],
  ["lacrima", ["ogrest", "wakfuSeries"]],
  ["gein", ["ogrest", "dofus"]],
  ["toxine", ["ogrest", "dofus"]],
  ["comte-harebourg", ["wakfuManga", "ogrest", "wakfuSeries", "dofus"]],
  ["arpagone", ["wakfuManga", "wakfuSeries"]],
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
  ["jiva", ["almanax", "dofus", "wakfuSeries"]],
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
  ["yrehn", ["lancedur"]],
  ["nimoda", ["lancedur"]],
  ["elante", ["lancedur"]],
  ["karn", ["lancedur"]]
]);

const eliatropeSlugs = new Set([
  "adamai", "balthazar", "chibi", "efrim", "glip", "grougaloragran", "mina", "nora", "phaeris", "qilby", "shinonome", "yugo"
]);

const godSlugs = new Set([
  "deesse-cra", "deesse-eniripsa", "deesse-feca", "deesse-panda", "deesse-sacrieur",
  "dieu-ecaflip", "dieu-enutrof", "dieu-iop", "dieu-osamodas", "dieu-ouginak", "dieu-sadida", "dieu-sram", "dieu-xelor"
]);

const primordialDragonSlugs = new Set([
  "aerafal", "aguabrial", "dardondakal", "grougalorasalar", "gargandyas", "gargoylone",
  "gresgaoulian", "ignemikhal", "imagirorukam", "terrakourial"
]);

function addUnique(list, ...ids) {
  for (const id of ids) {
    if (sourceCatalog[id] && !list.includes(id)) {
      list.push(id);
    }
  }
}

function extractUniverse(html) {
  const match = html.match(/<div class="info-label">Univers<\/div>\s*<div class="info-value">([\s\S]*?)<\/div>/i);
  return match ? match[1].replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim().toLowerCase() : "";
}

function extractBio(html) {
  const match = html.match(/<div class="bio-text">([\s\S]*?)(?:<details class="bio-sources">[\s\S]*?<\/details>)?\s*<\/div>\s*<a class="back-link"/i);
  return match ? match[1].toLowerCase() : html.toLowerCase();
}

function pickSources(slug, html) {
  const lower = html.toLowerCase();
  const bio = extractBio(html);
  const universe = extractUniverse(html);
  const sources = [];

  addUnique(sources, ...(bySlug.get(slug) || []));

  if (godSlugs.has(slug) || primordialDragonSlugs.has(slug) || bio.includes("dofus primordiaux") || bio.includes("poupées divines")) {
    addUnique(sources, "krosmoz", "dofus");
  }

  if (eliatropeSlugs.has(slug)) {
    addUnique(sources, "islands");
  }

  if (universe.includes("dofus")) {
    addUnique(sources, "dofus");
  }

  if (universe.includes("wakfu la série") || universe.includes("wakfu la serie")) {
    addUnique(sources, "wakfuSeries");
  }

  if (universe === "wakfu" || universe.includes("wakfu mmo")) {
    addUnique(sources, "wakfuMmo");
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

  if (bio.includes("aux trésors de kerubim") || bio.includes("aux tresors de kerubim") || bio.includes("ecaflip city")) {
    addUnique(sources, "kerubim");
  }

  if (bio.includes("dofus, livre i") || bio.includes("julith") || bio.includes("jahash") || bio.includes("bakara")) {
    addUnique(sources, "julith");
  }

  if (bio.includes("fratrie des oubliés") || bio.includes("fratrie") || bio.includes("ogrest")) {
    addUnique(sources, "ogrest");
  }

  if (bio.includes("confrérie du tofu") || bio.includes("tristepin") || bio.includes("rubilax")) {
    addUnique(sources, "wakfuSeries");
  }

  if (bio.includes("nécrome") || bio.includes("necrome") || bio.includes("toross") || bio.includes("lokus")) {
    addUnique(sources, "wakfuS4");
  }

  if (bio.includes("grande vague") || bio.includes("grougalorasalar") || bio.includes("éliasphère") || bio.includes("eliasphere")) {
    addUnique(sources, "grandeVague");
  }

  if (bio.includes("almanax") || bio.includes("protecteur du mois") || bio.includes("gardien des mois")) {
    addUnique(sources, "almanax");
  }

  if (bio.includes("shushu") || bio.includes("rushu") || bio.includes("rubilax")) {
    addUnique(sources, "wakfuSeries");
  }

  if (sources.length === 0) {
    addUnique(sources, "dofus");
  }

  return sources.slice(0, 6);
}

function sourceBlock(slug, sourceIds) {
  const items = sourceIds.map((id) => `          ${sourceCatalog[id]}`).join("\n");
  return `\n\n      <details class="bio-sources">\n        <summary id="${slug}-sources">Sources bibliographiques</summary>\n        <ul>\n${items}\n        </ul>\n      </details>\n`;
}

let updated = 0;
let skipped = 0;
let replaced = 0;
const touched = [];

for (const file of readdirSync(charactersDir)) {
  if (!file.endsWith(".html") || file === "personnages.html") {
    continue;
  }

  const filePath = join(charactersDir, file);
  const slug = basename(file, ".html");
  const html = readFileSync(filePath, "utf8");

  if (!html.includes('class="bio-text"')) {
    skipped += 1;
    continue;
  }

  const sources = pickSources(slug, html);
  const block = sourceBlock(slug, sources);
  let next;

  if (html.includes('class="bio-sources"')) {
    next = html.replace(/\s*<details class="bio-sources">[\s\S]*?<\/details>\s*/, block);
    replaced += next === html ? 0 : 1;
  } else {
    next = html.replace(/(<div class="bio-text">[\s\S]*?)(\s*<\/div>)(\s*<a class="back-link")/, `$1${block}$2$3`);
  }

  if (next === html) {
    skipped += 1;
    continue;
  }

  writeFileSync(filePath, next, "utf8");
  updated += 1;
  touched.push(`${slug}: ${sources.join(", ")}`);
}

console.log(JSON.stringify({ updated, replaced, skipped, touched }, null, 2));
