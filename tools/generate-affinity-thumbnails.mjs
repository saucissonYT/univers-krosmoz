// node tools/generate-affinity-thumbnails.mjs [--check]
// Rejouer après ajout ou remplacement des illustrations des affinités.
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";
import sharp from "sharp";

const root = fileURLToPath(new URL("../", import.meta.url));
const tree = resolve(root, "pages/media/arbre-affinites.html");
const output = resolve(root, "assets/affinites/miniatures");
const check = process.argv.includes("--check");
const context = vm.createContext({ window: {}, document: { addEventListener() {} } });
vm.runInContext(await readFile(resolve(root, "scripts/affinites.js"), "utf8"), context);

// L'arbre combine les groupes du SVG initial et ceux ajoutés depuis les relations.
const html = await readFile(tree, "utf8");
const names = new Set(vm.runInContext("getSupplementalAffinityNames([])", context));
for (const [, group] of html.matchAll(/<g(?:\s[^>]*)?>(.*?)<\/g>/gs)) {
  if (!group.includes("<circle")) continue;
  const label = group.match(/<text\b[^>]*font-size="(?:9|11|13|16)"[^>]*>([^<]+)<\/text>/)?.[1];
  if (label) names.add(label.replaceAll("&amp;", "&"));
}
const icons = new Set(Array.from(names, name => context.window.KrosmozAffinities.getIcon(name)));
let count = 0, bytes = 0, originals = 0;
const stale = [];
for (const icon of icons) {
  const miniature = context.affinityThumbnail(icon);
  if (miniature === icon) continue;
  const source = resolve(dirname(tree), icon);
  const target = resolve(dirname(tree), miniature);
  if (!source.startsWith(resolve(root, "assets") + sep) || !target.startsWith(output + sep)) {
    throw new Error("Chemin de portrait inattendu " + icon);
  }
  const input = await readFile(source);
  // Même cadrage que le SVG en xMidYMid slice, deux pixels par unité du médaillon.
  const thumbnail = await sharp(input)
    .resize(192, 192, { fit: "cover", position: "centre", withoutEnlargement: true })
    .webp({ quality: 85 })
    .toBuffer();
  const current = await readFile(target).catch(error => {
    if (error.code !== "ENOENT") throw error;
    return null;
  });
  if (!current?.equals(thumbnail)) {
    if (check) stale.push(miniature);
    else {
      await mkdir(dirname(target), { recursive: true });
      await writeFile(target, thumbnail);
    }
  }
  originals += input.length;
  bytes += thumbnail.length;
  count++;
}
if (stale.length) throw new Error("Vignettes à régénérer\n" + stale.join("\n"));
console.log(`${count} vignettes d’affinités, ${bytes} octets au lieu de ${originals}.`);
