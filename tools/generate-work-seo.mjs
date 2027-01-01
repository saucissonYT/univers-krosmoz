import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

const source = await readFile(new URL("../scripts/chronologie-oeuvres.js", import.meta.url), "utf8");
const marker = "window.KROSMOZ_WORKS = works;";
if (!source.includes(marker)) throw new Error("Catalogue des œuvres introuvable");
// Exécution du seul catalogue local de confiance, sans DOM ni accès réseau.
const context = vm.createContext({ window: {} });
vm.runInContext(source.slice(0, source.indexOf(marker) + marker.length), context, { timeout: 1000 });
const works = context.window.KROSMOZ_WORKS.map((work) => ({
  slug: work.slug,
  title: work.title,
  description: work.preview || "Découvrez cette œuvre du Krosmoz.",
  image: new URL(work.image || "../../assets/oeuvres/oeuvres-bg.jpg", "https://univers-krosmoz.fr/pages/chronologies/oeuvre-detail").href
}));
const output = new URL("../lib/server/works-seo.json", import.meta.url);
const content = JSON.stringify(works, null, 2) + "\n";
if (process.argv.includes("--check")) {
  const { default: sharp } = await import("sharp");
  // Les cartes et les suggestions ouvrent la présentation, la chronologie peut cibler un passage du récit.
  for (const work of context.window.KROSMOZ_WORKS) {
    if (work.catalogueHref !== "oeuvre-detail?work=" + encodeURIComponent(work.slug)) {
      throw new Error("Présentation d’œuvre contournée pour " + work.slug);
    }
    if (!work.href) continue;
    const story = await readFile(new URL("../pages/chronologies/" + work.href + ".html", import.meta.url), "utf8");
    if (!story.includes("history-illustrations.js")) throw new Error("Modèle de lecture absent pour " + work.slug);
    if (work.category) {
      if (!work.heroImage || work.heroImage === work.image || !story.includes(`--hero-image: url('${work.heroImage}')`)) {
        throw new Error("Bannière manquante ou différente du récit pour " + work.slug);
      }
      const path = new URL("../pages/chronologies/" + work.heroImage, import.meta.url);
      const { width, height } = await sharp(fileURLToPath(path)).metadata();
      if (width < 1600 || width <= height) throw new Error("Bannière trop petite ou verticale pour " + work.slug);
    }
    for (const { fragment } of work.timelinePlacements || []) {
      if (!story.includes('id="' + fragment + '"')) throw new Error("Passage absent pour " + work.slug + "#" + fragment);
    }
  }
  if (await readFile(output, "utf8") !== content) throw new Error("Métadonnées périmées : relancer node tools/generate-work-seo.mjs");
} else {
  await writeFile(output, content, "utf8");
}
console.log(works.length + " métadonnées d'œuvres " + (process.argv.includes("--check") ? "vérifiées." : "générées."));

const sitemapFile = new URL("../sitemap.xml", import.meta.url);
const sitemap = await readFile(sitemapFile, "utf8");
const eol = sitemap.match(/\r?\n/)?.[0] ?? "\n";
const block = [
  "  <!-- Œuvres : début -->",
  ...works.flatMap((work) => [
    "  <url>",
    "    <loc>https://univers-krosmoz.fr/pages/chronologies/oeuvre-detail?work=" + encodeURIComponent(work.slug) + "</loc>",
    "  </url>"
  ]),
  "  <!-- Œuvres : fin -->"
].join(eol);
const pattern = sitemap.includes("<!-- Œuvres : début -->")
  ? /  <!-- Œuvres : début -->[\s\S]*?<!-- Œuvres : fin -->/
  : /  <url>\s*<loc>https:\/\/univers-krosmoz\.fr\/pages\/chronologies\/oeuvre-detail<\/loc>[\s\S]*?<\/url>/;
if (!pattern.test(sitemap)) throw new Error("Bloc des œuvres absent du sitemap");
const updated = sitemap.replace(pattern, () => block);
if (process.argv.includes("--check")) {
  if (updated !== sitemap) throw new Error("Sitemap des œuvres périmé");
} else {
  await writeFile(sitemapFile, updated, "utf8");
}
