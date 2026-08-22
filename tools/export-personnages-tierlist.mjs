/*
  Exporte les images de personnages (cartes) renommées par leur nom,
  dans un dossier de staging prêt à être zippé.
  Usage : node tools/export-personnages-tierlist.mjs <dossierSortie>
*/
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";

const root = resolve(".");
const outputDir = resolve(process.argv[2] || "tierlist-staging");
const cartesDir = join(root, "assets", "personnages", "cartes");
const dleFile = join(root, "data", "krosmoz-dle.json");

const dle = JSON.parse(readFileSync(dleFile, "utf8"));
const bySlug = new Map(dle.map((c) => [c.slug, c]));
const usedByImage = new Map(dle.map((c) => [c.image.split("/").pop(), c]));

// Cartes présentes dans le dossier mais absentes du DLE : nom lisible généré depuis le slug.
const fallbackNames = {
  "bellaphone.webp": "Bellaphone",
  "jiva.webp": "Jiva (ancienne carte)",
  "lance-originelle.webp": "Lance Originelle"
};

function prettyNameFromSlug(slug) {
  return slug
    .split("-")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function sanitizeFilename(name) {
  // Caractères interdits sur Windows + espaces de fin.
  return name
    .replace(/[\\/:*?"<>|]/g, "-")
    .replace(/\s+$/g, "")
    .trim();
}

if (existsSync(outputDir)) {
  rmSync(outputDir, { recursive: true, force: true });
}
mkdirSync(outputDir, { recursive: true });

const files = readdirSync(cartesDir).filter((f) => /\.webp$/i.test(f));
const usedNames = new Map();
const namesList = [];

let copied = 0;
let renamed = 0;

for (const file of files.sort((a, b) => a.localeCompare(b, "fr", { sensitivity: "base" }))) {
  const entry = usedByImage.get(file) || bySlug.get(file.replace(/\.webp$/i, ""));
  let baseName = entry?.nom || fallbackNames[file] || prettyNameFromSlug(file.replace(/\.webp$/i, ""));

  // Évite les collisions de noms.
  let candidate = baseName;
  let suffix = 2;
  while (usedNames.has(candidate.toLowerCase())) {
    candidate = `${baseName} ${suffix}`;
    suffix += 1;
  }
  usedNames.set(candidate.toLowerCase(), true);

  const target = sanitizeFilename(`${candidate}.webp`);
  copyFileSync(join(cartesDir, file), join(outputDir, target));
  copied += 1;
  if (target !== file) renamed += 1;
  namesList.push({ nom: candidate, fichier: target });
}

const namesContent = namesList
  .map(({ nom, fichier }, index) => `${String(index + 1).padStart(3, " ")}. ${nom}  →  ${fichier}`)
  .join("\n");

writeFileSync(join(outputDir, "noms-personnages.txt"), `Liste des ${namesList.length} personnages (Univers Krosmoz)\n\n${namesContent}\n`, "utf8");

console.log(`Copié ${copied} images (dont ${renamed} renommées) dans ${outputDir}`);
console.log(`Fichier de noms : noms-personnages.txt`);
