import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { cleanRouteFiles, cleanRouteRedirects, findLegacyRedirect, findQueryRedirect } from "../lib/server/redirects.mjs";
import { isLocalMapPath } from "../lib/server/static-access.mjs";
import { getReadingEntries } from "./search-readings.mjs";
import { getTimelineEntries } from "./search-timeline.mjs";
import { getGalleryEntries } from "./search-gallery.mjs";

const root = new URL("../", import.meta.url);
const read = path => readFileSync(new URL(path, root), "utf8");
const base = "https://example.test/";

function destination(href) {
  const url = new URL(href, base);
  const target = cleanRouteRedirects.get(url.pathname) || findLegacyRedirect(url.pathname)
    || findQueryRedirect(url.pathname, url.searchParams);
  if (target) return destination(target);
  // Les anciennes fiches transférées au lexique ont aussi un paramètre de recherche.
  if (url.pathname === "/pages/lexique" && url.hash) return url.pathname + url.hash;
  return url.pathname + url.search + url.hash;
}

function publicPages() {
  const pages = new Set();
  for (const [, href] of read("sitemap.xml").matchAll(/<loc>(.*?)<\/loc>/g)) {
    pages.add(destination(href.replaceAll("&amp;", "&")));
  }
  // Une page peut être ajoutée avant la prochaine mise à jour du plan du site.
  const routes = new Map([...cleanRouteFiles].map(([href, file]) => [file, href]));
  for (const file of readdirSync(new URL("pages/", root), { recursive: true })) {
    const path = "/pages/" + file.replaceAll("\\", "/");
    if (!path.endsWith(".html") || isLocalMapPath(path)) continue;
    const href = routes.get(path) || path.slice(0, -5);
    if (href === "/pages/chronologies/oeuvre-detail") continue; // Modèle des œuvres, vérifiées individuellement.
    const reading = href.startsWith("/pages/histoire/") && /<body[^>]*\bhistory-work-page\b/.test(read(path.slice(1)));
    pages.add(destination(href + (reading ? "?lecture=1" : "")));
  }
  return pages;
}

export function checkSearchCoverage(entries, search) {
  const pages = publicPages();
  const indexed = new Map(entries.map(entry => [destination(entry.href), entry.title]));
  const missing = [...pages].filter(path => !indexed.has(path));
  assert.deepEqual(missing, [], "Pages publiques sans résultat direct : " + missing.join(", "));
  const results = new Map();
  function check(title, href) {
    const path = destination(href);
    if (!results.has(title)) results.set(title, new Set(search(title).map(row => destination(row.href))));
    assert(results.get(title).has(path), `Résultat introuvable pour « ${title} » → ${path}`);
  }
  for (const page of pages) check(indexed.get(page), page);

  const events = getTimelineEntries();
  const readings = getReadingEntries();
  const gallery = getGalleryEntries();
  for (const entry of [...events, ...readings, ...gallery]) {
    check(entry.title, entry.href);
    for (const alias of entry.aliases || []) check(alias, entry.href);
    const url = new URL(entry.href, base);
    if (url.hash) {
      const html = read(url.pathname.slice(1) + ".html");
      assert(html.includes(`id="${url.hash.slice(1)}"`), `Passage absent : ${entry.href}`);
    }
    if (url.searchParams.has("image")) {
      const image = url.searchParams.get("image");
      assert(image.startsWith("assets/") && existsSync(new URL(image, root)), `Illustration manquante : ${image}`);
    }
  }
  for (const [title, href] of [
    ["Actualités", "#actualites"], ["Vidéos", "#videos"],
    ["Krosmozdle", "hub-dle"], ["Ban’Kama", "bankama"], ["Classique DLE", "classique-dle"],
    ["Citation DLE", "citation-dle"], ["Splash DLE", "splash-dle"], ["Quiz DLE", "quiz-dle"],
    ["Figures du Krosmoz", "personnages"], ["Univers Krosmoz", "/"]
  ]) check(title, href);
  assert(read("index.html").includes('id="actualites"'), "Section Actualités absente");
  assert(read("index.html").includes('id="videos"'), "Section Vidéos absente");
  console.log(`Couverture vérifiée pour ${pages.size} destinations publiques, ${events.length} événements, ${readings.length} lectures et passages, ${gallery.length} illustrations.`);
}
