import { existsSync, statSync } from "node:fs";
import { join, normalize } from "node:path";

import { canonicalHost, legacyWwwHost, pageDirectories, root, trustProxy } from "./config.mjs";
import { getSecurityHeaders, isInsideRoot, isLocalPreviewRequest } from "./http.mjs";

/*
  Routes « propres » (URL sans extension) vers leurs fichiers HTML.
  Les redirections historiques (anciennes URL → nouvelles URL) sont regroupées
  dans cleanRouteRedirects ci-dessous.
*/
export const cleanRouteFiles = new Map([
  ["/bestiaire", "/pages/bestiaire/bestiaire.html"],
  ["/artefacts", "/pages/artefacts/artefacts.html"],
  ["/almanax", "/pages/almanax/almanax.html"],
  ["/contact", "/pages/contact/contact.html"],
  ["/chroniques", "/pages/chroniques/chroniques.html"],
  ["/jeux", "/pages/jeux/jeux.html"],
  ["/bankama", "/pages/jeux/bankama.html"],
  ["/personnages", "/pages/personnages/personnages.html"],
  ["/hub-dle", "/pages/jeux/hub-dle.html"],
  ["/classique-dle", "/pages/jeux/classique-dle.html"],
  ["/citation-dle", "/pages/jeux/citation-dle.html"],
  ["/splash-dle", "/pages/jeux/splash-dle.html"],
  ["/quiz-dle", "/pages/jeux/quiz-dle.html"],
  ["/pages/lexique", "/pages/lexique/lexique.html"],
  ["/pages/regions", "/pages/regions/regions.html"]
]);

/*
  Redirections 301 : ancienne URL (avec ou sans .html, anciens slugs, anciens
  dossiers) vers l'URL canonique actuelle.
*/
const lanceOriginelle = "/pages/regions/archipel-valonia-biographie#lance-originelle";
const erePiraterie = "/pages/histoire/histoire-la-grande-vague#la-stropia";
const retiredWorkPages = new Map([
  ["histoire-ere-piraterie", erePiraterie],
  ["pandala-2", "/pages/chronologies/oeuvre-detail?work=pandala"]
]);

export const cleanRouteRedirects = new Map([
  ["/pages/explorer-videos", "/#videos"],
  ["/pages/explorer-videos.html", "/#videos"],
  ["/pages/explorer/videos/newest", "/#videos"],
  ["/pages/explorer/videos/newest.html", "/#videos"],
  ["/pages/groupes/soeurs-dathura", "/pages/lexique#soeurs-dathura"],
  ["/pages/groupes/soeurs-dathura.html", "/pages/lexique#soeurs-dathura"],
  ["/pages/groupes/soeurs-dathura-biographie", "/pages/lexique#soeurs-dathura"],
  ["/pages/groupes/soeurs-dathura-biographie.html", "/pages/lexique#soeurs-dathura"],
  ["/pages/personnages/brouce-boulgoure", "/pages/lexique#brouce-boulgoure"],
  ["/pages/personnages/brouce-boulgoure.html", "/pages/lexique#brouce-boulgoure"],
  ["/personnages-html/brouce-boulgoure", "/pages/lexique#brouce-boulgoure"],
  ["/personnages-html/brouce-boulgoure.html", "/pages/lexique#brouce-boulgoure"],
  ["/pages/personnages/lance-originelle", lanceOriginelle],
  ["/pages/personnages/lance-originelle.html", lanceOriginelle],
  ["/personnages-html/lance-originelle", lanceOriginelle],
  ["/personnages-html/lance-originelle.html", lanceOriginelle],
  ["/lance-originelle.html", lanceOriginelle],
  ["/pages/histoire/histoire-ere-piraterie", erePiraterie],
  ["/pages/histoire/histoire-ere-piraterie.html", erePiraterie],
  ["/pages/chronologies/oeuvre/histoire-ere-piraterie", erePiraterie],
  ["/pages/chronologies/oeuvre/histoire-ere-piraterie.html", erePiraterie],
  ["/histoire-html/histoire-ere-piraterie.html", erePiraterie],
  ["/pages/histoire-html/histoire-ere-piraterie.html", erePiraterie],
  ["/histoire-ere-piraterie.html", erePiraterie],
  ["/ere-piraterie.html", erePiraterie],
  ["/piraterie.html", erePiraterie],
  ["/personnages/ulgrude", "/pages/personnages/ulgrude"],
  ["/personnages/ulgrude.html", "/pages/personnages/ulgrude"],
  ["/personnages/pouchecot", "/pages/personnages/pouchecot"],
  ["/personnages/pouchecot.html", "/pages/personnages/pouchecot"],
  ["/personnages/rosal", "/pages/personnages/rosal"],
  ["/personnages/rosal.html", "/pages/personnages/rosal"],
  ["/personnages/jiva", "/pages/personnages/jiva"],
  ["/personnages/jiva.html", "/pages/personnages/jiva"],
  ["/personnages/sumens", "/pages/personnages/sumens"],
  ["/personnages/sumens.html", "/pages/personnages/sumens"],
  ["/personnages/hecate", "/pages/personnages/hecate"],
  ["/personnages/hecate.html", "/pages/personnages/hecate"],
  ["/personnages/raval", "/pages/personnages/raval"],
  ["/personnages/raval.html", "/pages/personnages/raval"],
  ["/personnages/silouate", "/pages/personnages/silouate"],
  ["/personnages/silouate.html", "/pages/personnages/silouate"],
  ["/personnages/djaul", "/pages/personnages/djaul"],
  ["/personnages/djaul.html", "/pages/personnages/djaul"],
  ["/personnages/brumaire", "/pages/personnages/brumaire"],
  ["/personnages/brumaire.html", "/pages/personnages/brumaire"],
  ["/personnages/maimane", "/pages/personnages/maimane"],
  ["/personnages/maimane.html", "/pages/personnages/maimane"],
  ["/personnages/silvosse", "/pages/personnages/silvosse"],
  ["/personnages/silvosse.html", "/pages/personnages/silvosse"],
  ["/groupes/merydes", "/pages/groupes/merydes"],
  ["/groupes/merydes.html", "/pages/groupes/merydes"],
  ["/groupes/gardiens-des-mois", "/pages/groupes/gardiens-des-mois"],
  ["/groupes/gardiens-des-mois.html", "/pages/groupes/gardiens-des-mois"],
  ["/pages/regions/frigost-sakai", "/pages/regions/ile-sakai"],
  ["/pages/regions/frigost-sakai.html", "/pages/regions/ile-sakai"],
  ["/pages/regions/frigost-chateau-du-comte-harebourg", "/pages/regions/frigost"],
  ["/pages/regions/frigost-chateau-du-comte-harebourg.html", "/pages/regions/frigost"],
  ["/pages/regions/frigost-village-enseveli", "/pages/regions/frigost"],
  ["/pages/regions/frigost-village-enseveli.html", "/pages/regions/frigost"],
  ["/pages/chronologies/oeuvre/one-more-gate-a-wakfu-legend", "/pages/chronologies/oeuvre-detail?work=one-more-gate"],
  ["/pages/chronologies/oeuvre/one-more-gate-a-wakfu-legend.html", "/pages/chronologies/oeuvre-detail?work=one-more-gate"],
  ["/chronologies-html/chronologies", "/pages/chronologies/chronologie-historique"],
  ["/chronologies-html/chronologies.html", "/pages/chronologies/chronologie-historique"],
  ["/krosmoz-fighting", "/jeux"],
  ["/krosmoz-fighting.html", "/jeux"],
  ["/jeux/krosmoz-fighting", "/jeux"],
  ["/jeux/krosmoz-fighting.html", "/jeux"],
  ["/pages/jeux/krosmoz-fighting", "/jeux"],
  ["/pages/jeux/krosmoz-fighting.html", "/jeux"],
  ["/about/a-propos", "/pages/about/a-propos"],
  ["/about/a-propos.html", "/pages/about/a-propos"],
  ["/bestiaire.html", "/bestiaire"],
  ["/bestiaire/boss", "/bestiaire#boss"],
  ["/pages/bestiaire", "/bestiaire"],
  ["/pages/bestiaire/bestiaire", "/bestiaire"],
  ["/pages/bestiaire/bestiaire.html", "/bestiaire"],
  ["/pages/bestiaire/boss", "/bestiaire#boss"],
  ["/pages/bestiaire/boss.html", "/bestiaire#boss"],
  ["/artefacts.html", "/artefacts"],
  ["/pages/artefacts", "/artefacts"],
  ["/pages/artefacts/artefacts", "/artefacts"],
  ["/pages/artefacts/artefacts.html", "/artefacts"],
  ["/almanax.html", "/almanax"],
  ["/pages/almanax", "/almanax"],
  ["/pages/almanax/almanax", "/almanax"],
  ["/pages/almanax/almanax.html", "/almanax"],
  ["/contact.html", "/contact"],
  ["/pages/contact", "/contact"],
  ["/pages/contact/contact", "/contact"],
  ["/pages/contact/contact.html", "/contact"],
  ["/personnages.html", "/personnages"],
  ["/bellaphone.html", "/pages/groupes/bellaphones"],
  ["/moumoune.html", "/pages/personnages/moumoune-stroud"],
  ["/pages/personnages/bellaphone", "/pages/groupes/bellaphones"],
  ["/pages/personnages/bellaphone.html", "/pages/groupes/bellaphones"],
  ["/personnages-html/bellaphone.html", "/pages/groupes/bellaphones"],
  ["/personnages-html/moumoune.html", "/pages/personnages/moumoune-stroud"],
  ["/pages/personnages", "/personnages"],
  ["/pages/personnages/personnages", "/personnages"],
  ["/pages/personnages/personnages.html", "/personnages"],
  ["/personnage-2", "/personnages"],
  ["/personnage-2.html", "/personnages"],
  ["/pages/personnages/personnage-2", "/personnages"],
  ["/pages/personnages/personnage-2.html", "/personnages"],
  ["/jeux.html", "/jeux"],
  ["/bankama/", "/bankama"],
  ["/bankama.html", "/bankama"],
  ["/jeux/bankama", "/bankama"],
  ["/jeux/bankama.html", "/bankama"],
  ["/pages/jeux/bankama", "/bankama"],
  ["/pages/jeux/bankama.html", "/bankama"],
  ["/jeux/jeux", "/jeux"],
  ["/jeux/jeux.html", "/jeux"],
  ["/jeux-html/jeux", "/jeux"],
  ["/jeux-html/jeux.html", "/jeux"],
  ["/jeux/jeu-personnage", "/pages/jeux/jeu-personnage"],
  ["/jeux/jeu-personnage.html", "/pages/jeux/jeu-personnage"],
  ["/jeux/test-personnalite", "/pages/jeux/jeu-personnage"],
  ["/jeux/test-personnalite.html", "/pages/jeux/jeu-personnage"],
  ["/jeux/quiz-krosmoz", "/quiz-dle"],
  ["/jeux/quiz-krosmoz.html", "/quiz-dle"],
  ["/pages/jeux/quiz-krosmoz", "/quiz-dle"],
  ["/pages/jeux/quiz-krosmoz.html", "/quiz-dle"],
  ["/jeux/quiz-dle", "/quiz-dle"],
  ["/jeux/quiz-dle.html", "/quiz-dle"],
  ["/pages/jeux/quiz-dle", "/quiz-dle"],
  ["/pages/jeux/quiz-dle.html", "/quiz-dle"],
  ["/jeux/hub-dle", "/hub-dle"],
  ["/jeux/hub-dle.html", "/hub-dle"],
  ["/jeux/classique-dle", "/classique-dle"],
  ["/jeux/classique-dle.html", "/classique-dle"],
  ["/jeux/citation-dle", "/citation-dle"],
  ["/jeux/citation-dle.html", "/citation-dle"],
  ["/jeux/repliques", "/citation-dle"],
  ["/jeux/repliques.html", "/citation-dle"],
  ["/jeux/krosmoz-dle", "/classique-dle"],
  ["/jeux/krosmoz-dle.html", "/classique-dle"],
  ["/pages/jeux", "/jeux"],
  ["/pages/jeux/jeux", "/jeux"],
  ["/pages/jeux/jeux.html", "/jeux"],
  ["/hub-dle.html", "/hub-dle"],
  ["/classique-dle.html", "/classique-dle"],
  ["/citation-dle.html", "/citation-dle"],
  ["/splash-dle.html", "/splash-dle"],
  ["/quiz-dle.html", "/quiz-dle"],
  ["/pages/jeux/splash-dle", "/splash-dle"],
  ["/pages/jeux/splash-dle.html", "/splash-dle"],
  ["/pages/jeux/citation-dle", "/citation-dle"],
  ["/pages/jeux/citation-dle.html", "/citation-dle"],
  ["/pages/jeux/repliques", "/citation-dle"],
  ["/pages/jeux/repliques.html", "/citation-dle"],
  ["/repliques", "/citation-dle"],
  ["/repliques.html", "/citation-dle"],
  ["/krosmoz-dle", "/classique-dle"],
  ["/krosmoz-dle.html", "/classique-dle"],
  ["/groupes", "/personnages#groupes"],
  ["/groupes.html", "/personnages#groupes"],
  ["/pages/groupes", "/personnages#groupes"],
  ["/pages/groupes/groupes", "/personnages#groupes"],
  ["/pages/groupes/groupes.html", "/personnages#groupes"],
  ["/galerie.html", "/pages/media/galerie"],
  ["/pages/media/galerie.html", "/pages/media/galerie"],
  ["/lexique", "/pages/lexique"],
  ["/pages/chroniques/chroniques", "/chroniques"],
  ["/pages/chroniques/chroniques.html", "/chroniques"],
  ["/actualites", "/#actualites"],
  ["/actualites/", "/#actualites"],
  ["/actualites.html", "/#actualites"],
  ["/pages/actualites", "/#actualites"],
  ["/pages/actualites/", "/#actualites"],
  ["/pages/actualites/actualites", "/#actualites"],
  ["/pages/actualites/actualites.html", "/#actualites"],
  ["/lexique.html", "/pages/lexique"],
  ["/pages/lexique/lexique", "/pages/lexique"],
  ["/pages/lexique/lexique.html", "/pages/lexique"],
  ["/regions", "/pages/regions"],
  ["/regions.html", "/pages/regions"],
  ["/pages/regions/regions", "/pages/regions"],
  ["/pages/regions/regions.html", "/pages/regions"],
  ["/chronologie-historique.html", "/pages/chronologies/chronologie-historique"],
  ["/chronologie-oeuvres.html", "/pages/chronologies/chronologie-oeuvres"],
  ["/chronologies.html", "/pages/chronologies/chronologie-historique"],
  ["/oeuvres.html", "/pages/chronologies/oeuvres"]
]);

// Les anciennes fiches pointent directement vers leur notice du lexique.
for (const slug of ["oskar-khas", "furye", "loutonis"]) {
  const destination = `/pages/lexique#${slug}`;
  for (const prefix of ["/pages/personnages/", "/personnages-html/", "/personnages/"]) {
    cleanRouteRedirects.set(prefix + slug, destination);
    cleanRouteRedirects.set(prefix + slug + ".html", destination);
  }
  cleanRouteRedirects.set(`/${slug}.html`, destination);
}

// Anciens dossiers "xxx-html" réorganisés vers pages/xxx.
const legacyDirectoryRedirects = new Map([
  ["chronologies-html", "pages/chronologies"],
  ["contact-html", "pages/contact"],
  ["histoire-html", "pages/histoire"],
  ["jeux-html", "pages/jeux"],
  ["lexique-html", "pages/lexique"],
  ["media-html", "pages/media"],
  ["personnages-html", "pages/personnages"],
  ["regions-html", "pages/regions"]
]);

const removableSeoParams = new Set(["era"]);
const noindexQueryPaths = new Set(["/personnages"]);
const explorerDestinations = new Map([
  ["videos", "/#videos"],
  ["actualites", "/#actualites"],
  ["jeux", "/jeux"],
  ["chroniques", "/chroniques"],
  ["lexique", "/lexique"],
  ["galerie", "/pages/media/galerie"]
]);

export function getRobotsTagHeader(pathname, searchParams) {
  if (!noindexQueryPaths.has(pathname) || ![...searchParams.keys()].length) {
    return "";
  }

  return "noindex, follow";
}

export function getCanonicalRedirectSearch(searchParams) {
  const params = [...searchParams.keys()];
  if (!params.length) return "";
  return params.every((param) => removableSeoParams.has(param)) ? "" : `?${searchParams.toString()}`;
}

export function findQueryRedirect(pathname, searchParams) {
  if (/^\/(?:pages\/)?explorer(?:\.html)?\/?$/.test(pathname)) {
    return explorerDestinations.get(searchParams.get("category")) || "/";
  }

  if (pathname === "/pages/chronologies/oeuvre-detail" || pathname === "/pages/chronologies/oeuvre-detail.html") {
    const destination = retiredWorkPages.get(searchParams.get("work"));
    if (destination) {
      const target = new URL(destination, "http://localhost");
      for (const [key, value] of searchParams) {
        if (key !== "work") target.searchParams.append(key, value);
      }
      return target.pathname + target.search + target.hash;
    }
  }

  const params = [...searchParams.keys()];
  if (!params.length || !params.every((param) => removableSeoParams.has(param))) {
    return "";
  }

  if (pathname === "/" || pathname === "/index.html") {
    return "/";
  }

  if (/^\/pages\/(?:personnages|regions|groupes)\/[a-z0-9-]+(?:-biographie)?$/i.test(pathname)) {
    return pathname;
  }

  return "";
}

export function findLegacyRedirect(pathname) {
  const legacyDirectoryMatch = pathname.match(/^\/(?:.+\/)?([^/]+-html)\/(.+)\.html$/i);
  if (legacyDirectoryMatch) {
    const [, legacyDirectory, page] = legacyDirectoryMatch;
    const directory = legacyDirectoryRedirects.get(legacyDirectory);
    if (directory) {
      const targetPath = `/${directory}/${page}`;
      const filePath = normalize(join(root, `${targetPath}.html`));
      if (isInsideRoot(filePath) && existsSync(filePath) && statSync(filePath).isFile()) {
        return targetPath;
      }
    }
  }

  if (!/^\/[^/]+\.html$/i.test(pathname) || pathname === "/index.html") {
    return "";
  }

  const page = pathname.slice(1);
  for (const directory of pageDirectories) {
    const targetPath = `/${directory}/${page}`;
    const filePath = normalize(join(root, targetPath));
    if (isInsideRoot(filePath) && existsSync(filePath) && statSync(filePath).isFile()) {
      return targetPath.replace(/\.html$/i, "");
    }
  }

  return "";
}

export function findPrettyRedirect(pathname) {
  if (pathname === "/index.html") {
    return "/";
  }

  if (pathname.endsWith(".html")) {
    const filePath = normalize(join(root, pathname));
    if (isInsideRoot(filePath) && existsSync(filePath) && statSync(filePath).isFile()) {
      return pathname.replace(/\.html$/i, "");
    }
  }

  return "";
}

export function redirectPermanent(request, response, location) {
  response.writeHead(301, {
    location,
    ...getSecurityHeaders("asset", request),
    ...(isLocalPreviewRequest(request)
      ? {
          "cache-control": "no-store, no-cache, must-revalidate, proxy-revalidate",
          pragma: "no-cache",
          expires: "0"
        }
      : { "cache-control": "public, max-age=3600" })
  });

  if (request.method === "HEAD") {
    response.end();
    return;
  }

  response.end(`Moved permanently to ${location}`);
}

export function getRequestHost(request) {
  const forwardedHost = trustProxy ? request.headers["x-forwarded-host"] : "";
  const hostHeader = Array.isArray(forwardedHost)
    ? forwardedHost[0]
    : forwardedHost || request.headers.host || "";

  return String(hostHeader).split(",")[0].trim().toLowerCase().replace(/:\d+$/, "");
}

export function redirectWwwToCanonicalHost(request, response, url) {
  if (getRequestHost(request) !== legacyWwwHost) {
    return false;
  }

  redirectPermanent(request, response, `https://${canonicalHost}${url.pathname}${url.search}`);
  return true;
}
