import fs from "node:fs";
import path from "node:path";
import { movedRepliqueFile } from "../lib/server/replique-aliases.mjs";

const ROOT = process.cwd();
const VERBOSE = process.argv.includes("--verbose");

// Extensions considérées comme des assets locaux (un chemin doit en finir pour être vérifié).
const ASSET_EXT = /\.(webp|png|jpe?g|gif|svg|avif|ico|css|js|mjs|json|woff2?|ttf|otf|eot|mp4|webm|mp3|ogg|wav|pdf|xml|txt|csv|map)$/i;

// Domaines « à soi » : les URLs absolues vers ces domaines sont résolues localement.
const SELF_DOMAINS = /^https?:\/\/(?:www\.)?(?:univers-krosmoz\.fr|localhost|127\.0\.0\.1)(?::\d+)?(\/.*)$/i;

// Bases d'exécution connues par script (dossier du projet, sans slash final) :
// les fragments JS ("amayiro.webp", "objets/x.webp"…) y sont préfixés au runtime.
const FRAGMENT_BASES = {
  "scripts/affinites.js": ["assets/personnages/cartes", "assets/affinites"],
  "scripts/almanax.js": ["assets/personnages"],
  "scripts/artefacts.js": ["assets/artefacts"],
  "scripts/galerie.js": ["assets/personnages", "assets/affinites/portraits", "assets/personnages/cartes"]
};

// ---------------------------------------------------------------------------
// Utilitaires
// ---------------------------------------------------------------------------

function walk(dir, exts, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === "node_modules" || entry.name === ".git" || entry.name === ".data") continue;
    const p = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(p, exts, out);
    else if (exts.has(path.extname(entry.name).toLowerCase())) out.push(p);
  }
  return out;
}

// Retire query string (?v=…) et fragment (#…), coupe les espaces.
function cleanRef(ref) {
  return String(ref).trim().split("?")[0].split("#")[0];
}

// Une référence est « vérifiable » si elle pointe vers un asset local complet.
function looksLikeAsset(ref) {
  const clean = cleanRef(ref);
  if (!clean || clean.includes("${")) return false;
  // Les préfixes de dossiers ("../../assets/personnages/") n'ont pas d'extension finale.
  return ASSET_EXT.test(clean);
}

// Dans les JS/JSON, les chaînes du type "amayiro.webp" ou "objets/x.webp" sont des
// fragments préfixés au runtime (base assets/artefacts/, assets/regions/, …) : on ne
// vérifie que les chemins autonomes (racine, ../ ou dossier top-level connu).
function isFullPathLike(ref) {
  const clean = cleanRef(ref);
  if (clean.startsWith("/") || clean.startsWith("./") || clean.startsWith("../")) return true;
  return /^(assets|data|scripts|styles|pages|lib|fonts)\//i.test(clean);
}

// True si la référence est externe (hors de notre domaine) ou non-résolvable.
function isSkippable(ref) {
  if (!ref) return true;
  if (/^(?:data:|mailto:|tel:|javascript:|#|\/\/)/i.test(ref)) return true;
  if (/^https?:\/\//i.test(ref)) return !SELF_DOMAINS.test(ref);
  return false;
}

// Bases de résolution essayées pour chaque référence (on ne signale une casse
// que si AUCUNE ne mène à un fichier existant).
function candidatePaths(ref, fromFile) {
  const clean = cleanRef(ref);
  const out = new Set();

  // 1. Racine du projet : on retire "/" et les "../" initiaux
  //    ("../../assets/x" → "assets/x", "/assets/x" → "assets/x").
  const rootRel = clean.replace(/^\/+/, "").replace(/^(?:\.\.\/)+/, "");
  out.add(path.resolve(ROOT, rootRel));

  // 2. Relatif au fichier qui référence.
  if (!clean.startsWith("/") && !/^[a-zA-Z]+:/.test(clean)) {
    out.add(path.resolve(path.dirname(fromFile), clean));
  }

  // 3. URL absolue vers notre propre domaine.
  const m = clean.match(SELF_DOMAINS);
  if (m) out.add(path.resolve(ROOT, m[1].replace(/^\/+/, "")));

  return [...out];
}

function exists(ref, fromFile) {
  if (candidatePaths(ref, fromFile).some((p) => fs.existsSync(p))) return true;
  const target = movedRepliqueFile(ROOT, cleanRef(ref));
  return target && fs.existsSync(target);
}

// Les scripts detailOverviewEngine déclarent directorySegment ("groupes", "regions", …) :
// leurs images sont relatives à assets/<segment>/.
function detectDirectorySegmentBases(text) {
  const m = text.match(/directorySegment\s*:\s*["']([^"']+)["']/);
  return m && m[1] ? [`assets/${m[1]}`] : [];
}

// Les valeurs `download: "x.webp"` sont des noms de fichier de téléchargement,
// pas des références d'asset : on les exclut.
function extractDownloadNames(text) {
  const names = new Set();
  const re = /\bdownload\s*[:=]\s*["']([^"']+)["']/g;
  for (const m of text.matchAll(re)) names.add(cleanRef(m[1]));
  return names;
}

// Un fragment est résolu en le préfixant par chacune des bases connues du script.
function resolveFragment(fragment, bases) {
  const clean = cleanRef(fragment);
  return bases.some((base) => fs.existsSync(path.resolve(ROOT, base, clean)));
}

// ---------------------------------------------------------------------------
// Extraction des références
// ---------------------------------------------------------------------------

const ATTR_NAMES = "src|href|content|poster|data-src|data-bg|data-image|data-background|data-poster";
const attrRe = new RegExp(`\\b(?:${ATTR_NAMES})\\s*=\\s*("([^"]*)"|'([^']*)')`, "g");
const srcsetRe = /\bsrcset\s*=\s*("([^"]*)"|'([^']*)')/g;
const urlRe = /url\(\s*(['"]?)([^'")]*)\1\s*\)/g;
const ldJsonRe = /<script\b[^>]*type\s*=\s*["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;

function* walkStrings(value) {
  if (typeof value === "string") yield value;
  else if (Array.isArray(value)) for (const v of value) yield* walkStrings(v);
  else if (value && typeof value === "object") for (const v of Object.values(value)) yield* walkStrings(v);
}

function extractHtmlRefs(text) {
  const refs = [];

  for (const m of text.matchAll(attrRe)) {
    const value = m[2] ?? m[3];
    if (value) refs.push(value);
  }

  for (const m of text.matchAll(srcsetRe)) {
    const value = m[2] ?? m[3];
    if (!value) continue;
    // "url1 640w, url2 1280w" → ne garder que l'URL (premier jeton) de chaque candidat.
    for (const candidate of value.split(",")) {
      const url = candidate.trim().split(/\s+/)[0];
      if (url) refs.push(url);
    }
  }

  for (const m of text.matchAll(urlRe)) {
    if (m[2]) refs.push(m[2]);
  }

  for (const m of text.matchAll(ldJsonRe)) {
    try {
      for (const s of walkStrings(JSON.parse(m[1]))) refs.push(s);
    } catch {
      // JSON-LD malformé : on l'ignore (pas un asset cassé).
    }
  }

  return refs;
}

const jsStringRe = /"([^"\n]*)"|'([^'\n]*)'|`([^`\n]*)`/g;

function extractJsRefs(text) {
  const refs = [];
  for (const m of text.matchAll(jsStringRe)) {
    const value = m[1] ?? m[2] ?? m[3];
    if (value && !value.includes("${")) refs.push(value);
  }
  return refs;
}

function extractJsonRefs(text) {
  const refs = [];
  try {
    for (const s of walkStrings(JSON.parse(text))) refs.push(s);
  } catch {
    // JSON invalide : signalé plus haut, pas de références extractibles.
  }
  return refs;
}

// Dans le CSS, les url(...) ET les @import (sans url()) sont des références.
function extractCssRefs(text) {
  const refs = [];
  // url('…') ou url("…") ou url(…)
  for (const m of text.matchAll(urlRe)) {
    if (m[2]) refs.push(m[2]);
  }
  // @import "foo.css" / @import 'foo.css'  (hors @import url(…), déjà couvert)
  const importRe = /@import\s+["']([^"']+)["']/g;
  for (const m of text.matchAll(importRe)) {
    if (m[1]) refs.push(m[1]);
  }
  return refs;
}

// ---------------------------------------------------------------------------
// Scan
// ---------------------------------------------------------------------------

const targets = [];
for (const f of ["index.html", ...walk(path.join(ROOT, "pages"), new Set([".html"]))]) {
  targets.push({ file: f, kind: "html" });
}
for (const f of [
  ...walk(path.join(ROOT, "scripts"), new Set([".js"])),
  ...walk(path.join(ROOT, "data"), new Set([".js"]))
]) {
  targets.push({ file: f, kind: "js" });
}
for (const f of walk(path.join(ROOT, "data"), new Set([".json"]))) {
  targets.push({ file: f, kind: "json" });
}
for (const f of [
  ...walk(path.join(ROOT, "styles"), new Set([".css"])),
  ...walk(path.join(ROOT, "assets"), new Set([".css"]))
]) {
  targets.push({ file: f, kind: "css" });
}

const broken = new Map(); // file -> Set de références cassées (dédoublonnées)
let checkedRefs = 0;
let skippedRefs = 0;
let dataUrlCount = 0;  // data:… encontrés (non vérifiables statiquement)
let parseErrors = 0;

for (const { file, kind } of targets) {
  let text;
  try {
    text = fs.readFileSync(file, "utf8");
  } catch {
    continue;
  }

  const refs = kind === "html"
    ? extractHtmlRefs(text)
    : kind === "css"
      ? extractCssRefs(text)
      : kind === "js"
        ? extractJsRefs(text)
        : extractJsonRefs(text);

  if (kind === "json" && refs.length === 0 && !/^\s*(\{|\[)/.test(text)) {
    parseErrors++;
  }

  const rel = path.relative(ROOT, file).split(path.sep).join("/");

  // Pour les JS : bases de résolution des fragments + noms de téléchargement à ignorer.
  const overviewBases = kind === "js" ? detectDirectorySegmentBases(text) : [];
  const fragmentBases = kind === "js"
    ? [...(FRAGMENT_BASES[rel] || []), ...overviewBases]
    : [];
  // detailOverviewEngine préfixe aussi les images qui remontent vers un dossier voisin.
  const relativeImages = new Set();
  if (overviewBases.length) {
    for (const match of text.matchAll(/\bimage\s*:\s*["'`](\.\.?\/[^"'`]+)["'`]/g)) {
      relativeImages.add(match[1]);
    }
  }
  const downloadNames = kind === "js" ? extractDownloadNames(text) : new Set();

  for (const ref of refs) {
    if (isSkippable(ref)) {
      if (ref.startsWith("data:") && ref.length > 10) dataUrlCount++;
      if (VERBOSE && !/^(?:data:|#|\/\/)/.test(ref)) skippedRefs++;
      continue;
    }
    if (!looksLikeAsset(ref)) continue;
    if (kind === "js" && downloadNames.has(cleanRef(ref))) continue;

    // Fragments JS : résolus uniquement si le script a une base connue.
    if (kind === "js" && (!isFullPathLike(ref) || relativeImages.has(ref))) {
      if (fragmentBases.length === 0) continue;
      checkedRefs++;
      if (!resolveFragment(ref, fragmentBases)) {
        if (!broken.has(rel)) broken.set(rel, new Set());
        broken.get(rel).add(cleanRef(ref));
      }
      continue;
    }

    // Fragments JSON : pas de base connue, on ignore (chemins pleins attendus).
    if (kind === "json" && !isFullPathLike(ref)) continue;

    checkedRefs++;
    if (!exists(ref, file)) {
      if (!broken.has(rel)) broken.set(rel, new Set());
      broken.get(rel).add(cleanRef(ref));
    }
  }
}

// ---------------------------------------------------------------------------
// Rapport
// ---------------------------------------------------------------------------

console.log(`Scanné : ${targets.length} fichiers (HTML + CSS + JS + JSON).`);
console.log(`Références d'assets vérifiées : ${checkedRefs}.`);
if (VERBOSE) console.log(`Références externes/dynamiques ignorées : ${skippedRefs}.`);
if (dataUrlCount > 0) console.log(`URLs data: (non vérifiables) : ${dataUrlCount}.`);
if (parseErrors) console.log(`⚠ JSON illisibles : ${parseErrors}.`);
console.log("");

let totalOccurrences = 0;
if (broken.size === 0) {
  console.log("✅ Aucune référence d'asset cassée.");
} else {
  console.log("❌ Références cassées (fichier inexistant) :\n");
  for (const [file, refs] of [...broken.entries()].sort()) {
    for (const ref of [...refs].sort()) {
      console.log(`  ${file}\n    → ${ref}`);
      totalOccurrences++;
    }
  }
  console.log("");
  console.log(`Total : ${totalOccurrences} référence(s) cassée(s) dans ${broken.size} fichier(s).`);
}

process.exit(broken.size > 0 ? 1 : 0);
