import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const charactersDir = path.join(root, "pages", "personnages");
const outputFile = path.join(root, "data", "krosmoz-dle.json");

const existingCharacters = fs.existsSync(outputFile)
  ? JSON.parse(fs.readFileSync(outputFile, "utf8"))
  : [];
const existingBySlug = new Map(existingCharacters.map((character) => [character.slug, character]));

const fixMojibake = (value = "") => {
  if (!/[ÃÂ]/.test(value)) return value;

  try {
    return Buffer.from(value, "latin1").toString("utf8");
  } catch {
    return value;
  }
};

const decodeHtml = (value = "") =>
  fixMojibake(
    value
      .replace(/&amp;/gi, "&")
      .replace(/&quot;/gi, '"')
      .replace(/&#39;/gi, "'")
      .replace(/&apos;/gi, "'")
      .replace(/&nbsp;/gi, " ")
      .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
      .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
  );

const clean = (value = "") =>
  decodeHtml(
    value
      .replace(/<br\s*\/?>/gi, ", ")
      .replace(/<[^>]+>/g, " ")
  )
    .replace(/\s+/g, " ")
    .trim();

const normalizeUnknown = (value) => {
  const v = clean(value);
  if (!v) return "Inconnu";
  if (/^(inconnue?|non renseign[eé]e?|n\/a)$/i.test(v)) return "Inconnu";
  return v;
};

const splitMulti = (value) => {
  const cleaned = normalizeUnknown(value);
  if (cleaned === "Inconnu") return [];
  return cleaned
    .split(/\s*,\s*/)
    .map((part) => part.trim())
    .filter(Boolean);
};

const files = fs
  .readdirSync(charactersDir, { withFileTypes: true })
  .filter((entry) => entry.isFile() && entry.name.endsWith(".html"))
  .map((entry) => entry.name);

const characters = [];

for (const file of files) {
  const fullPath = path.join(charactersDir, file);
  const html = fs.readFileSync(fullPath, "utf8");

  const nameMatch = html.match(/<h1[^>]*class=["'][^"']*\bhero-name\b[^"']*["'][^>]*>([\s\S]*?)<\/h1>/i);
  if (!nameMatch) continue;

  const nom = clean(nameMatch[1]);
  if (!nom) continue;

  const info = {};
  const blockRegex = /<div[^>]*class=["'][^"']*\binfo-block\b[^"']*["'][^>]*>\s*<div[^>]*class=["'][^"']*\binfo-label\b[^"']*["'][^>]*>([\s\S]*?)<\/div>\s*<div[^>]*class=["'][^"']*\binfo-value\b[^"']*["'][^>]*>([\s\S]*?)<\/div>\s*<\/div>/gi;

  let blockMatch;
  while ((blockMatch = blockRegex.exec(html)) !== null) {
    const label = clean(blockMatch[1]).toLowerCase();
    info[label] = clean(blockMatch[2]);
  }

  const ogImageMatch = html.match(/<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["'][^>]*>/i);
  let image = `/assets/personnages/cartes/${path.basename(file, ".html")}.webp`;

  if (ogImageMatch) {
    try {
      const url = new URL(ogImageMatch[1]);
      image = url.pathname;
    } catch {
      if (ogImageMatch[1].startsWith("/")) image = ogImageMatch[1];
    }
  }

  const slug = path.basename(file, ".html");
  const existing = existingBySlug.get(slug) || {};

  characters.push({
    slug,
    nom,
    image,
    lien: `/pages/personnages/${slug}`,
    sexe: normalizeUnknown(existing.sexe),
    classe: normalizeUnknown(info["classe"]),
    role: normalizeUnknown(info["rôle"] ?? info["role"]),
    groupe: splitMulti(info["groupe"]),
    univers: splitMulti(info["univers"]),
    region: Array.isArray(existing.region) ? existing.region : []
  });
}

characters.sort((a, b) => a.nom.localeCompare(b.nom, "fr"));

fs.mkdirSync(path.dirname(outputFile), { recursive: true });
fs.writeFileSync(outputFile, JSON.stringify(characters, null, 2) + "\n", "utf8");

const withSex = characters.filter((c) => c.sexe !== "Inconnu").length;
const withClass = characters.filter((c) => c.classe !== "Inconnu").length;
const withRole = characters.filter((c) => c.role !== "Inconnu").length;
const withGroup = characters.filter((c) => c.groupe.length).length;
const withUniverse = characters.filter((c) => c.univers.length).length;
const withRegion = characters.filter((c) => c.region.length).length;

console.log(`Krosmoz Dle : ${characters.length} personnages générés.`);
console.log(`Sexe : ${withSex}/${characters.length}`);
console.log(`Classe : ${withClass}/${characters.length}`);
console.log(`Rôle : ${withRole}/${characters.length}`);
console.log(`Groupe : ${withGroup}/${characters.length}`);
console.log(`Univers : ${withUniverse}/${characters.length}`);
console.log(`Région : ${withRegion}/${characters.length}`);
console.log(`Fichier : ${path.relative(root, outputFile)}`);

