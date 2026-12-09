import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { Writable } from "node:stream";
import { finished } from "node:stream/promises";
import { serveStatic } from "../lib/server/static.mjs";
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


// Les anciennes adresses publiques renvoient vers les jeux restants.
for (const path of ["/krosmoz-fighting","/krosmoz-fighting.html","/jeux/krosmoz-fighting","/jeux/krosmoz-fighting.html","/pages/jeux/krosmoz-fighting","/pages/jeux/krosmoz-fighting.html"]) {
  for (const method of ["GET", "HEAD"]) {
    const result = await request(path, { method });
    assert.equal(result.status, 301, path);
    assert.equal(result.headers.location, "/pages/explorer?category=jeux", path);
  }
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
for (const [route] of cleanRouteFiles) {
  assert.equal((await request(route)).status, 200, route);
}
assert.equal((await request('/index.html')).headers.location, '/');
assert.equal((await request('/pages/personnages/yugo.html')).headers.location, '/pages/personnages/yugo');
const script = await request('/scripts/site-common.js', { method: 'GET' });
assert.equal(script.body, await readFile('scripts/site-common.js', 'utf8'));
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
