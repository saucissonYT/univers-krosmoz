import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const read = path => readFileSync(new URL(path, import.meta.url), "utf8");

export function getGalleryEntries() {
  // Utiliser les mêmes ajouts, noms de portraits et règles de dédoublonnage que la galerie.
  const source = read("../scripts/galerie.js");
  const start = source.indexOf("const characterBase =");
  const end = source.indexOf("const downloadImage =", start);
  assert(start >= 0 && end > start, "Catalogue de la galerie introuvable");
  const context = vm.createContext({ window: {}, location: { search: "" }, URLSearchParams });
  vm.runInContext(read("../data/gallery/bannieres.js"), context, { timeout: 1000 });
  const gallery = vm.runInContext(source.slice(start, end)
    + "({ mapManifest, extraCharacterImages, characterImages, affinityImages, getImageIdentity, normalizeGalleryPath })",
    context, { timeout: 1000 });
  const index = JSON.parse(read("../data/personnages/character-links.json"));
  const items = [
    ...gallery.mapManifest(context.window.KROSMOZ_GALLERY_IMAGES),
    ...gallery.extraCharacterImages,
    ...gallery.characterImages(index.relatedCharacters),
    ...gallery.affinityImages(index.affinityPortraits)
  ];
  const entries = [];
  const seen = new Set();
  for (const item of items) {
    const key = gallery.getImageIdentity(item);
    if (seen.has(key)) continue;
    seen.add(key);
    const image = gallery.normalizeGalleryPath(item.image);
    const category = image.includes("/cartes/") ? "Carte" : item.category === "affinites" ? "Portrait" : "Bannière";
    const subject = { groupes: "Groupe", regions: "Région", affinites: "Arbre des affinités" }[item.category] || "Personnage";
    entries.push({
      title: item.name,
      type: "Galerie - " + category,
      href: "pages/media/galerie?image=" + encodeURIComponent(image),
      summary: subject + " · " + item.name,
      keywords: "image illustration"
    });
  }
  assert(entries.length, "Aucune illustration dans la galerie");
  assert.equal(new Set(entries.map(entry => entry.href)).size, entries.length, "Adresse de galerie en double");
  return entries;
}
