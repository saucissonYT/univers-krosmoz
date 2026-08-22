import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

const ROOT = process.cwd();
const DRY_RUN = process.argv.includes("--dry-run");

const IMAGE_EXTS = new Set([".webp", ".png", ".jpg", ".jpeg", ".gif", ".svg", ".ico"]);
const TEXT_EXTS = new Set([".html", ".js", ".mjs", ".json", ".css", ".md", ".txt"]);

function walk(dir, exts, skip) {
  const out = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (skip.has(e.name)) continue;
    const p = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...walk(p, exts, skip));
    else if (exts.has(path.extname(e.name).toLowerCase())) out.push(p);
  }
  return out;
}

// ---- 1. Fichiers à dédupliquer (images uniquement ; les fonts sont gérées à part) ----
const assetFiles = walk(path.join(ROOT, "assets"), IMAGE_EXTS, new Set());
const byHash = new Map();
for (const f of assetFiles) {
  const buf = fs.readFileSync(f);
  const hash = crypto.createHash("sha256").update(buf).digest("hex");
  if (!byHash.has(hash)) byHash.set(hash, []);
  byHash.get(hash).push(f);
}
const groups = [...byHash.values()].filter((g) => g.length > 1);

// ---- 2. Fichiers texte à scanner pour les références ----
// Inclure assets/ (fonts.css y référence les .woff2) — seuls les exts texte sont lus.
const textFiles = walk(ROOT, TEXT_EXTS, new Set(["node_modules", ".git", ".data"]));
const textContents = new Map();
for (const f of textFiles) {
  textContents.set(f, fs.readFileSync(f, "utf8"));
}

// Compte les occurrences d'un chemin (relatif à ROOT) dans tous les fichiers texte.
function countRefs(filePath) {
  // filePath est relatif au ROOT (ex: "assets/personnages/cartes/balthazar.webp")
  let count = 0;
  for (const content of textContents.values()) {
    let idx = 0;
    while ((idx = content.indexOf(filePath, idx)) !== -1) {
      count++;
      idx += filePath.length;
    }
  }
  return count;
}

// ---- 3. Choisir le canonique par groupe ----
const plan = []; // { canonical, toDelete: [{file, refs}], size }
for (const group of groups) {
  const scored = group.map((file) => {
    const rel = path.relative(ROOT, file).split(path.sep).join("/");
    const refs = countRefs(rel);
    return { file, rel, refs };
  });
  // tri : +référencé, puis +court, puis alphabétique
  scored.sort((a, b) =>
    b.refs - a.refs ||
    a.rel.length - b.rel.length ||
    a.rel.localeCompare(b.rel)
  );
  const canonical = scored[0];
  const toDelete = scored.slice(1);
  plan.push({ canonical, toDelete, size: fs.statSync(canonical.file).size });
}

// ---- 4. Rapport / application ----
let totalSaved = 0;
let totalDeleted = 0;
const rewrites = []; // { from, to, files: Set }

for (const item of plan) {
  if (item.toDelete.length === 0) continue;
  totalSaved += item.toDelete.length * item.size;
  totalDeleted += item.toDelete.length;

  const canonRel = item.canonical.rel;
  for (const del of item.toDelete) {
    // réécrire les références de del.rel -> canonRel dans tous les fichiers texte
    for (const [f, content] of textContents) {
      if (content.includes(del.rel)) {
        const newContent = content.split(del.rel).join(canonRel);
        rewrites.push({ file: f, from: del.rel, to: canonRel });
        if (!DRY_RUN) {
          textContents.set(f, newContent);
        }
      }
    }
  }
}

// ---- Écrire les fichiers texte modifiés ----
if (!DRY_RUN) {
  for (const [f, content] of textContents) {
    fs.writeFileSync(f, content);
  }
  // Supprimer les fichiers non canoniques
  for (const item of plan) {
    for (const del of item.toDelete) {
      if (fs.existsSync(del.file)) fs.unlinkSync(del.file);
    }
  }
}

// ---- Rapport ----
console.log(DRY_RUN ? "=== DRY-RUN (aucune modification) ===\n" : "=== DÉDUPLICATION APPLIQUÉE ===\n");
console.log(`Groupes traités : ${plan.filter((p) => p.toDelete.length > 0).length}`);
console.log(`Fichiers supprimés : ${totalDeleted}`);
console.log(`Octets récupérés : ${(totalSaved / 1024 / 1024).toFixed(2)} Mo`);
console.log(`Réécritures de références : ${rewrites.length}\n`);

console.log("--- Détail par groupe ---");
for (const item of plan.sort((a, b) => b.size - a.size)) {
  if (item.toDelete.length === 0) continue;
  console.log(`\n[${(item.size / 1024).toFixed(1)} Ko] x${item.toDelete.length + 1}`);
  console.log(`  GARDÉ   : ${item.canonical.rel} (${item.canonical.refs} réf.)`);
  for (const del of item.toDelete) {
    console.log(`  SUPPR.  : ${del.rel} (${del.refs} réf.)`);
  }
}
