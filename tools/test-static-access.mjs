import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { Writable } from "node:stream";
import { finished } from "node:stream/promises";
import { serveStatic } from "../lib/server/static.mjs";
import { publicJson, versionImages } from "../lib/server/published-images.mjs";
import { cleanRouteFiles } from "../lib/server/redirects.mjs";
import { isLocalMapPath, isLocalStaticRequest } from "../lib/server/static-access.mjs";

async function request(path, { local = false, method = "HEAD", headers = {} } = {}) {
  let status;
  let responseHeaders;
  const chunks = [];
  const req = { url: path, method, headers: { host: local ? "localhost:3000" : "univers-krosmoz.fr", ...headers }, socket: { remoteAddress: local ? "127.0.0.1" : "203.0.113.42" } };
  const res = new Writable({ write(chunk, encoding, callback) { chunks.push(chunk); callback(); } });
  res.req = req;
  res.writeHead = (code, values) => { status = code; responseHeaders = values; };
  await serveStatic(req, res);
  await finished(res);
  return { status, headers: responseHeaders, body: Buffer.concat(chunks).toString("utf8") };
}


// Les fiches doivent pouvoir charger le même catalogue sur les deux serveurs.
const cataloguePath = "/data/personnages/character-links.json";
const commonScript = (await request("/scripts/site-common.js", { method: "GET" })).body;
assert.ok(commonScript.includes(cataloguePath.slice(1)), "Adresse du catalogue des personnages");

// L’accueil affiche son menu avant que le script commun monte la navigation.
const home = (await request("/", { method: "GET" })).body;
const homeNav = home.match(/<nav\b[^>]*\bclass="top-nav"[^>]*>[\s\S]*?<\/nav>/)?.[0];
const sharedNav = commonScript.match(/const links = \[[\s\S]*?\n  \];/)?.[0];
for (const nav of [homeNav, sharedNav]) {
  assert.match(nav, /Autres/);
  assert.doesNotMatch(nav, /\bchroniques?\b/i, "Les chroniques restent hors de la navigation principale");
}

for (const local of [true, false]) {
  const result = await request(cataloguePath, { local, method: "GET" });
  assert.equal(result.status, 200);
  const { relatedCharacters } = JSON.parse(result.body);
  const aerafal = relatedCharacters.find(card => card.href === "aerafal");
  assert.equal(aerafal.groups[0], "Les Dragons");
  const dragons = relatedCharacters.filter(card => card !== aerafal && card.groups.includes(aerafal.groups[0]));
  assert.ok(dragons.length >= 3, "Trois autres dragons pour le panneau d’Aerafal");
}

// Les anciennes adresses publiques renvoient vers les jeux restants.
for (const path of ["/krosmoz-fighting","/krosmoz-fighting.html","/jeux/krosmoz-fighting","/jeux/krosmoz-fighting.html","/pages/jeux/krosmoz-fighting","/pages/jeux/krosmoz-fighting.html"]) {
  for (const method of ["GET", "HEAD"]) {
    const result = await request(path, { method });
    assert.equal(result.status, 301, path);
    assert.equal(result.headers.location, "/jeux", path);
  }
}
for (const [path, destination] of [
  ["/explorer", "/"], ["/pages/explorer", "/"], ["/pages/explorer.html?category=videos", "/#videos"],
  ["/pages/explorer-videos", "/#videos"], ["/pages/explorer-videos.html", "/#videos"],
  ["/pages/explorer/videos/newest", "/#videos"], ["/pages/explorer/videos/newest.html", "/#videos"],
  ["/pages/explorer?category=actualites", "/#actualites"], ["/explorer?category=jeux", "/jeux"],
  ["/explorer?category=actualites", "/#actualites"], ["/actualites", "/#actualites"],
  ["/actualites/", "/#actualites"], ["/actualites.html", "/#actualites"],
  ["/pages/actualites", "/#actualites"], ["/pages/actualites/", "/#actualites"],
  ["/pages/actualites/actualites", "/#actualites"], ["/pages/actualites/actualites.html", "/#actualites"],
  ["/actualites?utm_source=discord", "/?utm_source=discord#actualites"],
  ["/pages/explorer?category=chroniques", "/chroniques"], ["/pages/explorer?category=lexique", "/lexique"],
  ["/pages/explorer?category=galerie", "/pages/media/galerie"]
]) {
  const result = await request(path);
  assert.equal(result.status, 301, path);
  assert.equal(result.headers.location, destination, path);
}
for (const path of ["/krosmoz-fighting-cadrage", "/scripts/krosmoz-fighting/krosmoz-fighting.js", "/data/krosmoz-fighting/combatants.js", "/assets/jeux/krosmoz-fighting.webp"]) {
  for (const local of [false, true]) assert.equal((await request(path, { local })).status, 404, path);
}

const privatePaths = [
  "/.git/HEAD", "/.git/config", "/.data/krosmoz/krosmoz.sqlite",
  "/.data/trending/trending.json", "/.env", "/server.js", "/package.json",
  "/package-lock.json", "/railway.toml", "/README.md", "/_redirects",
  "/lib/server/config.mjs", "/lib/server/static.mjs", "/output/audit-2026-09-05/rapport.md",
  "/data/reactions/page-likes.json", "/data/sources/wiki-character-source-hints.json",
  "/assets/..%2fserver.js", "/assets/%2e%2e%2f.git/HEAD",
  "/assets/..%5cserver.js", "/assets/%252e%252e%252fserver.js",
  "/assets/.env", "/assets/test.sqlite", "/scripts/.hidden.js", "/pages/.hidden/page.html"
];
for (const path of privatePaths) {
  for (const local of [false, true]) for (const method of ["GET", "HEAD"]) {
    assert.equal((await request(path, { local, method })).status, 404, path);
  }
}
for (const path of ["/tools/check-assets.mjs", "/assets/..%2ftools/check-assets.mjs", "/scripts/krosmoz-fighting/tier-apply.mjs", "/krosmoz-fighting-cadrage", "/assets/..%2fpages/jeux/krosmoz-fighting-cadrage", "/scripts/krosmoz-fighting/cadrage.js", "/SCRIPTS/krosmoz-fighting/CADRAGE.js"]) {
  assert.equal((await request(path)).status, 404, path);
  assert.equal((await request(path, { headers: { host: "localhost" } })).status, 404, path);
}
for (const path of ["/tools/check-assets.mjs"]) {
  assert.equal((await request(path, { local: true })).status, 200, path);
}
assert.equal(isLocalStaticRequest({ headers: { host: "[::1]:3000" }, socket: { remoteAddress: "::1" } }), true);
// La carte doit rester inaccessible en production, même si ses fichiers sont présents.
const mapPaths = ["/carte", "/cartes", "/cartes.html", "/pages/cartes", "/pages/cartes.html",
  "/atlas", "/carte-interactive.html", "/cartes-html/cartes", "/data/cartes-atlas.js",
  "/scripts/cartes.js", "/scripts/cartes-art.js", "/styles/cartes.css", "/assets/cartes/monde-dofus-v2.png",
  "/assets/..%2fpages/cartes.html", "/%63artes", "/PAGES/CARTES.HTML"];
for (const path of mapPaths) {
  for (const method of ["GET", "HEAD"]) {
    assert.equal((await request(path, { method })).status, 404, path);
    assert.equal((await request(path, { method, headers: { host: "localhost" } })).status, 404, path);
  }
}
const originalEnv = process.env.NODE_ENV;
try {
  process.env.NODE_ENV = "production";
  for (const path of mapPaths) assert.equal((await request(path, { local: true })).status, 404, path);
} finally {
  if (originalEnv === undefined) delete process.env.NODE_ENV;
  else process.env.NODE_ENV = originalEnv;
}
if (existsSync("pages/cartes.html")) {
  for (const path of ["/cartes", "/pages/cartes", "/data/cartes-atlas.js", "/scripts/cartes.js", "/styles/cartes.css"]) {
    assert.equal((await request(path, { local: true })).status, 200, path);
  }
}
assert.equal((await request('/%ZZ')).status, 400);
for (const path of ["/", "/favicon.ico", "/robots.txt", "/sitemap.xml", "/pages/personnages/yugo", "/result:yugo", "/result/yugo", "/assets/necromonde.webp", "/styles/common.css?v=test", "/scripts/site-common.js", "/data/krosmoz-dle.json", "/data/games/krosmoz-quiz.csv"]) {
  assert.equal((await request(path)).status, 200, path);
}
for (const path of ["/bestiaire/crocabulia", "/artefacts/dofus-emeraude"]) {
  for (const local of [false, true]) assert.equal((await request(path, { local })).status, 200, path);
}
for (const path of ["/bestiaire/crocabulia/variante", "/artefacts/Dofus-Emeraude", "/bestiaire/crocabulia.html"]) {
  assert.equal((await request(path)).status, 404, path);
}
const bestiaryBoss = await request("/bestiaire/boss");
assert.equal(bestiaryBoss.status, 301);
assert.equal(bestiaryBoss.headers.location, "/bestiaire#boss");
for (const [route] of cleanRouteFiles) {
  assert.equal((await request(route)).status, 200, route);
}

// Suivre la carte comme le navigateur, sans réécriture JavaScript de l'URL.
const catalogue = await request("/jeux", { method: "GET" });
assert.equal(catalogue.status, 200);
const carte = [...catalogue.body.matchAll(/<a\b[^>]*\bhref="([^"]+)"[^>]*>([\s\S]*?)<\/a>/g)]
  .find(([, , contenu]) => /Ban['’]Kama/.test(contenu));
assert.ok(carte, "Carte Ban’Kama manquante dans /jeux");
let destination = carte[1];
if (destination !== "/bankama") {
  const lancement = await request(destination, { method: "GET" });
  assert.equal(lancement.status, 301);
  destination = lancement.headers.location;
}
assert.equal(destination, "/bankama");
assert.doesNotMatch(catalogue.body, /src="\/scripts\/bankama/);
for (const path of ["/pages/jeux/bankama", "/pages/jeux/bankama.html", "/bankama/", "/bankama.html", "/jeux/bankama", "/jeux/bankama.html"]) {
  const redirect = await request(path + "?dev=1&zone=13");
  assert.equal(redirect.status, 301, path);
  assert.equal(redirect.headers.location, "/bankama?dev=1&zone=13", path);
}
const bankama = await request(destination, { method: "GET" });
assert.equal(bankama.status, 200);
assert.match(bankama.body, /<link rel="canonical" href="https:\/\/univers-krosmoz\.fr\/bankama">/);
assert.match(bankama.body, /<script id="data" type="application\/json">null<\/script>/);
assert.match(bankama.body, /id="field"/);
const outils = bankama.body.match(/<div class="row tools">([\s\S]*?)<\/div>/)[1];
assert.match(outils, /id="navClassement"[^>]*>Classement<\/button>/);
assert.deepEqual([...outils.matchAll(/<button\b[^>]*\bid="([^"]+)"/g)].slice(0, 4).map(m => m[1]),
  ["navClassement", "navDiscord", "audio", "musique"]);
const scriptsJeu = [...bankama.body.matchAll(/<script\b[^>]*\bsrc="([^"]+)"/g)].map(match => match[1]);
assert.doesNotMatch(bankama.body, /bankama-export/);
for (const src of scriptsJeu) assert.equal((await request(src)).status, 200, src);
const scriptMoteur = scriptsJeu.find(src => src.split("?")[0] === "/scripts/bankama.js");
assert.ok(scriptMoteur);
const moteur = await request(scriptMoteur, { method: "GET" });
assert.equal(moteur.status, 200);
assert.doesNotMatch(moteur.body, /showSaveFilePicker|preparerExportBanKama|choisirPartie|partieHTML|Exporter ma partie/);
assert.equal((await request("/data/games/bankama-export.json")).status, 404);
assert.equal((await request("/scripts/bankama-export.js")).status, 404);
const ressources = new Set((bankama.body + moteur.body).match(/\/assets\/jeux\/bankama\/[\w-]+\.\w+/g));
for (const path of ressources) assert.equal((await request(path)).status, 200, path);
// Chaque tenue utilise sa propre planche pour le chargement à la demande.
const enLigne = JSON.parse(moteur.body.match(/const craData=(.+);/)[1]).equipment;
assert.ok(enLigne.sets.length > 0);
assert.equal(enLigne.sheets.length, enLigne.sets.length);
for (const [i, tenue] of enLigne.sets.entries()) {
  assert.match(enLigne.sheets[i], /\/tenue-[a-f0-9]+\.webp$/);
  assert.ok(tenue.pieces.length && Object.keys(tenue.fixed).length);
  for (const sprite of Object.values(tenue.fixed)) {
    assert.equal(sprite[7], i);
    assert.ok(sprite[2] > 0 && sprite[3] > 0);
  }
}
for (const path of ["/assets/audio/repliques/q001.ogg", "/assets/audio/repliques/q072.ogg"]) {
  assert.equal((await request(path)).status, 200, path);
}
const piste = [...ressources].find(path => path.endsWith(".mp3"));
assert.ok(piste);
const extrait = await request(piste, { method: "GET", headers: { range: "bytes=0-63" } });
assert.equal(extrait.status, 206);
assert.equal(extrait.headers["content-type"], "audio/mpeg");
assert.equal(extrait.headers["content-length"], 64);

assert.equal((await request('/index.html')).headers.location, '/');
assert.equal((await request('/pages/personnages/yugo.html')).headers.location, '/pages/personnages/yugo');
const script = await request('/scripts/site-common.js', { method: 'GET' });
const published = process.argv.includes("--published");
assert.equal(script.body, await readFile((published ? 'output/publication/' : '') + 'scripts/site-common.js', 'utf8'));
if (published) {
  const image = "/assets/personnages/cartes/oto-mustam.webp";
  const level = "/assets/jeux/assets-dle/splash-dle/oto-mustam/niveau-01.webp";
  const saved = { image: image + "?v=ancienne", portrait: image, levelImages: [level], message: image };
  const served = JSON.parse(publicJson(saved));
  assert.match(served.image, /oto-mustam\.webp\?v=[a-f0-9]{10}$/);
  assert.equal(served.portrait, served.image);
  assert.match(served.levelImages[0], /niveau-01\.webp\?v=[a-f0-9]{10}$/);
  assert.equal(served.message, image);
  assert.equal(saved.image, image + "?v=ancienne");
  const page = (await request("/pages/personnages/oto-mustam", { method: "GET" })).body;
  assert.ok(page.includes(served.image));
  const css = page.match(/styles\/personnages\/personnages\.css\?v=[a-f0-9]+/)[0];
  assert.ok((await request("/" + css, { method: "GET" })).body.includes(served.image));
  const cards = (await request("/personnages", { method: "GET" })).body;
  for (const screen of ["m", "d"]) {
    const crop = image.replace("/cartes/", "/cartes/crops/" + screen + "/");
    assert.notEqual(versionImages(crop), crop);
    assert.ok(cards.includes(versionImages(crop)));
  }
}
assert.equal((await request('/scripts/site-common.js', { headers: { 'if-none-match': script.headers.etag } })).status, 304);
assert.equal((await request('/server.js', { headers: { 'if-none-match': script.headers.etag } })).status, 404);

// Toutes les pages publiques existantes restent accessibles, sans ouvrir un port.
let pages = 0;
async function checkPages(directory) {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const file = directory + '/' + entry.name;
    if (entry.isDirectory()) await checkPages(file);
    else if (file.endsWith('.html')) {
      if (isLocalMapPath('/' + file)) continue;
      const result = await request('/' + file.slice(0, -5));
      assert([200, 301].includes(result.status), file);
      pages++;
    }
  }
}
await checkPages('pages');
console.log('Protection statique OK : fichiers internes, chemins encodés, accès local, GET/HEAD, cache et ' + pages + ' pages vérifiés.');
