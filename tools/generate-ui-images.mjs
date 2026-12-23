// Générer les dérivés WebP de l'interface sans écraser les illustrations originales.
// Lancer depuis la racine après remplacement d'une source.
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname } from "node:path";
import sharp from "sharp";

const images = [
  ["logo-krosmoz", "logo-krosmoz.webp", 128, 93],
  ["almanax-icon", "almanax-icon.webp", 96, 93],
  ["eliacube", "personnages/ELIACUBE.webp", 80, 93],
  ["bg-explorer", "explorer/backgrounds/bg-explorer.webp", 1920, 82],
  ["bg-bestiaire", "bestiaire/backgrounds/bg-bestiaire.webp", 1920, 82],
  ["bg-oeuvres", "oeuvres/oeuvres-bg.jpg", 2200, 82],
  ["actator", "personnages/actator-portrait-hd.webp", 900, 89],
  ["bestiale", "oeuvres/bestiale.webp", 1600, 89],
  ["curseur", "chronologie/curseur.webp", 224, 92],
  ["classique", "jeux/assets-dle/classique.webp", 1080, 85],
  ["bilbyza", "regions/bilbyza/bilbyza.webp", 1080, 85],
  ["yugo", "personnages/YUGO.webp", 1080, 85],
  ...["primitif", "wakfu", "waven"].map(era => ["logo-" + era, "chronologie/logo-" + era + ".webp", 280, 91])
];

// La frise ne montre que des vignettes. Les fiches gardent leur illustration HD.
const timeline = await readFile("scripts/chronologie.js", "utf8");
const sources = new Set(timeline.match(/histoire\/illustrations\/[\w-]+\.webp/g));
for (const src of sources) images.push([src.replace("histoire/illustrations/", "frise/").slice(0, -5), src, 900, 86]);

let total = 0;
for (const [name, source, maxSize, quality] of images) {
  const target = "assets/ui/" + name + ".webp";
  const input = await readFile("assets/" + source);
  const bytes = await sharp(input)
    .resize(maxSize, maxSize, { fit: "inside", withoutEnlargement: true })
    .webp({ quality, effort: 5 })
    .toBuffer();
  const output = source.endsWith(".webp") && bytes.length > input.length ? input : bytes;
  await mkdir(dirname(target), { recursive: true });
  await writeFile(target, output);
  total += output.length;
}
console.log(images.length + " visuels générés, " + total + " octets.");

// Limiter le coût des cinq portraits aléatoires sans changer le cadrage au survol.
const railPath = "data/home-rail.json";
const rail = JSON.parse(await readFile(railPath, "utf8"));
let avant = 0, apres = 0;
await mkdir("assets/ui/rail", { recursive: true });
for (const card of rail) {
  const slug = card.href.match(/^pages\/personnages\/([a-z0-9-]+)$/)?.[1];
  const source = await readFile(card.image);
  delete card.thumbnail;
  avant += source.length;
  if (slug && source.length > 100000) {
    const bytes = await sharp(source).resize({ width: 1200, withoutEnlargement: true })
      .webp({ quality: 85 }).toBuffer();
    if (bytes.length < source.length * 0.8) {
      card.thumbnail = "assets/ui/rail/" + slug + ".webp";
      await writeFile(card.thumbnail, bytes);
      apres += bytes.length;
      continue;
    }
  }
  apres += source.length;
}
await writeFile(railPath, JSON.stringify(rail, null, 2) + "\n");
console.log("Portraits de l'accueil", avant, "→", apres, "octets.");
