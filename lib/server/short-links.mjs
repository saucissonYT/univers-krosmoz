import { readFileSync } from "node:fs";
import { cleanRouteFiles, cleanRouteRedirects } from "./redirects.mjs";
import { workCanonicalPath, workSlugs } from "./work-seo.mjs";

const data = file => readFileSync(new URL("../../data/" + file, import.meta.url), "utf8");
const slugify = name => name.normalize("NFD").replace(/[\u0300-\u036f]/g, "")
  .toLowerCase().replace(/['’]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");

// Les tableaux générés sont du JSON. Ne pas exécuter les scripts du navigateur.
function readArray(source, name) {
  const match = source.match(new RegExp("window\\." + name + "\\s*=\\s*(\\[[\\s\\S]*?\\])\\s*;\\s*(?=window\\.|$)"));
  if (!match) throw new Error("Catalogue introuvable : " + name);
  return JSON.parse(match[1]);
}

// L'ordre de priorité ne dépend pas de l'ordre des fichiers sur disque.
const categories = ["personnage", "region", "groupe", "histoire", "oeuvre", "recit",
  "bestiaire", "artefact", "chronique", "meryde", "lexique"];
const reserved = new Set(["/404", "/index", "/admin", "/api", "/result", "/cartes", "/explorer",
  ...cleanRouteFiles.keys(), ...cleanRouteRedirects.keys()]);

export function createShortLinks() {
  const links = new Map();
  const candidates = new Map(categories.map(type => [type, new Map()]));

  function add(type, slug, target) {
    if (!/^[a-z0-9-]+$/.test(slug)) return;
    candidates.get(type).set(slug, target);
  }

  // Réutiliser la lecture des fiches au démarrage, sans second parcours du site.
  function addPage(path, html) {
    const match = path.match(/^\/pages\/(personnages|regions|groupes|histoire)\/([a-z0-9-]+)$/);
    if (!match || cleanRouteRedirects.has(path)) return;
    const [, folder, slug] = match;
    if (folder === "histoire") {
      const reading = /<link\b[^>]*rel="canonical"[^>]*\?lecture=1"/i.test(html);
      if (slug.startsWith("histoire-")) add("histoire", slug.slice(9), path);
      else add("recit", slug, path + (reading ? "?lecture=1" : ""));
    } else add(folder.slice(0, -1), slug, path);
  }

  function initialize() {
    for (const slug of workSlugs()) add("oeuvre", slug, workCanonicalPath(slug));
    for (const { href } of JSON.parse(data("chroniques/index-public.json"))) {
      if (!href.startsWith("/pages/")) continue;
      const slug = new URL(href, "https://univers-krosmoz.fr").searchParams.get("chronique");
      if (slug) add("chronique", slug, href);
    }
    const search = data("search/search-data.js");
    const sections = readArray(search, "KROSMOZ_SEARCH_SECTIONS");
    const entries = [...readArray(search, "KROSMOZ_SEARCH_LINKS"), ...readArray(search, "KROSMOZ_SEARCH_DATA")];
    for (const section of sections) {
      if (section.href === "almanax") {
        for (const { title } of section.entries) add("meryde", slugify(title), "/almanax?meryde=" + encodeURIComponent(title));
      } else entries.push(...section.entries);
    }
    for (const { href } of entries) {
      const match = href?.match(/^\/?(bestiaire|artefacts)\/([a-z0-9-]+)$/);
      if (match) add(match[1] === "artefacts" ? "artefact" : "bestiaire", match[2], "/" + match[1] + "/" + match[2]);
    }
    for (const [file, name] of [["entries", "KROSMOZ_LEXICON_ENTRIES"], ["chronicle-entries", "KROSMOZ_CHRONICLE_LEXICON_ENTRIES"]]) {
      for (const entry of readArray(data("lexique/" + file + ".js"), name)) {
        const slug = entry.id || slugify(entry.title);
        add("lexique", slug, "/pages/lexique#" + slug);
      }
    }

    // Chaque fiche garde aussi un alias qualifié, même en cas d'homonymie.
    function register(slug, target) {
      const path = "/" + slug;
      if (!reserved.has(path) && !links.has(path)) links.set(path, target);
    }
    for (const [type, items] of candidates) {
      for (const [slug, target] of items) register(type + "-" + slug, target);
    }
    for (const items of candidates.values()) {
      for (const [slug, target] of items) {
        register(slug, items.get(slug + "-biographie") || target);
      }
    }
    candidates.clear();
  }

  function resolve(path) {
    if (!/^\/[a-z0-9-]+\/?$/i.test(path)) return;
    return links.get(path.toLowerCase().replace(/\/$/, ""));
  }

  return { addPage, initialize, resolve };
}
