import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const root = process.cwd();
const hints = JSON.parse(readFileSync(join(root, "data", "sources", "wiki-character-source-hints.json"), "utf8"));
const sourceByWork = {
  ogrest: /manga\s*ogrest|ogrest\s*,\s*manga/i,
  dofus: /dofus\s*manga|manga\s*dofus/i
};
const wanted = {
  ogrest: new Set([
    "ogrest", "dathura", "otomai", "lupa", "echo", "comte-harebourg", "lacrima", "ramona", "trumbo-le-iop",
    "kalinka", "poo", "sipho", "cayenne", "rocou", "pili", "buzzo-melvins", "dale-melvins", "klobar", "kabras",
    "derniere-sentinelle", "larentia", "manolo", "malec", "pere-lobo", "ygie", "cendre-mystigrize", "grougalorasalar",
    "dardondakal", "dieu-sadida", "dieu-sacrieur"
  ]),
  dofus: new Set([
    "arty", "ignemikhal", "vald", "goultard", "lily", "crail", "vil-smisse", "dodge", "ejipe", "noir-jack",
    "bilbiblabalou", "li-crounch-del-toro", "roi-gelax", "clustus-sheran-sharm", "many", "djaul", "brumaire", "hyrkul",
    "katar", "lethaline-sigisbul", "bruss", "atcham-crepin", "kerubim-crepin", "galgarion", "menalt", "mamie-bonbon",
    "kuri", "mylaise", "cornu-mollu", "groukakoss", "medoroziam", "dieu-iop", "aguabrial", "dardondakal",
    "grougalorasalar", "aerafal", "terrakourial", "jahash-jurgen", "julith-jurgen", "joris-jurgen", "gart-gartigan",
    "von-krakendorf", "lagoyave", "nord", "sud", "est", "ouest", "raoul", "francis", "joseph", "ala-babi",
    "jean-folle-gaule", "blanc-jack", "enutroid"
  ])
};

const aliases = new Map([
  ["trumbo-le-iop", ["trumbo"]], ["pere-lobo", ["père lobo", "pere lobo"]], ["dieu-sadida", ["dieu sadida"]],
  ["dieu-sacrieur", ["dieu sacrieur"]], ["lethaline-sigisbul", ["léthaline sigisbul", "lethaline sigisbul"]],
  ["clustus-sheran-sharm", ["clustus"]], ["li-crounch-del-toro", ["li crounch"]], ["roi-gelax", ["roi gelax"]],
  ["enutroid", ["enutroïd", "enutroid"]], ["jean-folle-gaule", ["jean-folle gaulé"]], ["medoroziam", ["médoroziam"]]
]);

function normalize(value) {
  return String(value || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}
function clean(value) {
  return String(value || "").replace(/\s+/g, " ").trim();
}
function titleFromFile(html, fallback) {
  return clean(html.match(/<h1 class="hero-name">([\s\S]*?)<\/h1>/i)?.[1]?.replace(/<[^>]+>/g, " ") || fallback);
}
function sourceItem(work) {
  return work === "ogrest"
    ? '<li><cite><a href="../histoire/ogrest-episodes-1-a-8">Ogrest</a></cite>, manga, Ankama Éditions.</li>'
    : '<li><cite><a href="../histoire/dofus-manga">Dofus</a></cite>, manga, Ankama Éditions.</li>';
}
function existingSources(html) {
  return [...html.matchAll(/<details class="bio-sources">[\s\S]*?<\/details>/i)][0]?.[0] || "";
}
function addSource(html, item) {
  if (html.includes(item)) return html;
  if (!existingSources(html)) return html;
  return html.replace(/(\s*<\/ul>\s*<\/details>)/i, `\n          ${item}$1`);
}

const files = new Map();
for (const character of hints.characters) {
  for (const wiki of character.wikiSources || []) {
    if (wiki.wiki !== "dofus-rp") continue;
    for (const raw of wiki.sources || []) {
      for (const [work, pattern] of Object.entries(sourceByWork)) {
        if (pattern.test(normalize(raw))) {
          if (!files.has(character.slug)) files.set(character.slug, new Set());
          files.get(character.slug).add(work);
        }
      }
    }
  }
}

let updated = 0;
for (const [slug, works] of files) {
  const allowed = Object.entries(wanted).filter(([, slugs]) => slugs.has(slug));
  if (allowed.length === 0) continue;
  const filePath = join(root, "pages", "personnages", `${slug}.html`);
  let html;
  try { html = readFileSync(filePath, "utf8"); } catch { continue; }
  const title = titleFromFile(html, slug);
  let next = html;
  for (const [work] of allowed) next = addSource(next, sourceItem(work));
  if (next !== html) { writeFileSync(filePath, next, "utf8"); updated += 1; }
}
console.log(JSON.stringify({ updated }, null, 2));
