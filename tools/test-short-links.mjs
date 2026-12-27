import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { scanLatestFiches } from "../lib/server/latest-fiches.mjs";
import { cleanRouteFiles, cleanRouteRedirects } from "../lib/server/redirects.mjs";
import { createShortLinks } from "../lib/server/short-links.mjs";
import { serveStatic } from "../lib/server/static.mjs";
import { workCanonicalPath, workSlugs } from "../lib/server/work-seo.mjs";

const links = createShortLinks();
const pages = await scanLatestFiches(".", undefined, links.addPage);
links.initialize();

for (const path of [...cleanRouteFiles.keys(), ...cleanRouteRedirects.keys(),
  "/admin", "/api", "/explorer", "/inconnu-123456", "/pages/personnages/yugo", "/yugo/autre"]) {
  assert.equal(links.resolve(path), undefined, path);
}
for (const { url } of pages) {
  const match = url.match(/^\/pages\/(personnages|groupes|regions|histoire)\/([^/]+)$/);
  if (!match || cleanRouteRedirects.has(url)) continue;
  const [, category, slug] = match;
  const alias = category === "histoire" ? (slug.startsWith("histoire-") ? slug : "recit-" + slug)
    : category.slice(0, -1) + "-" + slug;
  assert.equal(links.resolve("/" + alias)?.split("?")[0], url, alias);
}
for (const slug of workSlugs()) assert.equal(links.resolve("/oeuvre-" + slug), workCanonicalPath(slug));
for (const { href } of JSON.parse(readFileSync("data/chroniques/index-public.json", "utf8"))) {
  const slug = new URL(href, "https://univers-krosmoz.fr").searchParams.get("chronique");
  assert.equal(links.resolve("/chronique-" + slug), href);
}

async function redirect(url, expected, method = "GET") {
  let response;
  await serveStatic({ method, url, headers: { host: "univers-krosmoz.fr" }, socket: {} }, {
    writeHead(status, headers) { response = { status, location: headers.location }; },
    end(body) { if (method === "HEAD") assert.equal(body, undefined); }
  }, links);
  assert.deepEqual(response, { status: 301, location: expected }, url);
}
await redirect("/kerubim-crepin", "/pages/personnages/kerubim-crepin");
await redirect("/Yugo/", "/pages/personnages/yugo", "HEAD");
await redirect("/bonta", "/pages/regions/bonta-biographie");
await redirect("/region-bonta", "/pages/regions/bonta");
await redirect("/confrerie-du-tofu", "/pages/groupes/confrerie-du-tofu-biographie");
await redirect("/chaos-ogrest", "/pages/histoire/histoire-chaos-ogrest");
await redirect("/recit-boufbowl", "/pages/histoire/boufbowl?lecture=1");
await redirect("/kerubim?work=autre&test=1", workCanonicalPath("kerubim") + "&test=1");
await redirect("/chronique-kerubim", "/pages/histoire/dofus-aux-tresors-kerubim?bio=complete&chronique=kerubim");
await redirect("/tofu", "/bestiaire/tofu");
await redirect("/eliacube", "/artefacts/eliacube");
await redirect("/august?test=1", "/pages/lexique?test=1#august");
await redirect("/mazic", "/almanax?meryde=Mazic");
await redirect("/regions", "/pages/regions");
console.log("Liens courts et redirections vérifiés.");
