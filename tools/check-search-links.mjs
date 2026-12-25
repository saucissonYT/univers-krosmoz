import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { Writable } from "node:stream";
import { finished } from "node:stream/promises";
import { serveStatic } from "../lib/server/static.mjs";

// Vérifie les destinations réellement servies, sans ouvrir de port réseau.
// Le serveur des tendances lit le tableau en JSON strict.
const source = await readFile(new URL("../data/search/search-data.js", import.meta.url), "utf8");
const match = source.match(/window\.KROSMOZ_SEARCH_DATA\s*=\s*(\[[\s\S]*\])\s*;/);
assert.ok(match, "Catalogue de recherche introuvable");
const entries = JSON.parse(match[1]);
assert.ok(Array.isArray(entries) && entries.length > 0, "Index de recherche vide ou invalide");
const sections = source.match(/window\.KROSMOZ_SEARCH_SECTIONS\s*=\s*(\[[\s\S]*?\])\s*;/);
assert.ok(sections, "Rubriques de recherche introuvables");
const links = source.match(/window\.KROSMOZ_SEARCH_LINKS\s*=\s*(\[[\s\S]*?\])\s*;/);
assert.ok(links, "Liens directs de recherche introuvables");
entries.push(...JSON.parse(links[1]));
const destinations = new Set(entries.map(entry => entry.href));
for (const { type, href, entries: cards } of JSON.parse(sections[1])) {
  for (const card of cards) {
    const target = card.href || href;
    if (destinations.has(target)) continue;
    destinations.add(target);
    entries.push({ title: card.title || type, href: target });
  }
}
async function request(url) {
  const req = { url, method: "HEAD", headers: { host: "univers-krosmoz.fr" }, socket: { remoteAddress: "203.0.113.42" } };
  const res = new Writable({ write(chunk, encoding, callback) { callback(); } });
  res.req = req;
  res.writeHead = (status, headers) => Object.assign(res, { status, headers });
  await serveStatic(req, res);
  await finished(res);
  return res;
}
const base = "https://univers-krosmoz.fr/";
const failures = [];
for (const entry of entries) {
  try {
    assert.equal(typeof entry.href, "string", "Adresse manquante");
    let url = new URL(entry.href, base);
    let valid = false;
    const seen = new Set();
    for (let hop = 0; hop < 6; hop++) {
      assert.equal(url.origin, new URL(base).origin, "Destination externe inattendue");
      assert.ok(!seen.has(url.href), "Boucle de redirection");
      seen.add(url.href);
      const response = await request(url.pathname + url.search);
      if (response.status === 200) { valid = true; break; }
      assert.ok([301, 302, 307, 308].includes(response.status), "Réponse " + response.status);
      assert.ok(response.headers.location, "Redirection sans destination");
      url = new URL(response.headers.location, url);
    }
    assert.ok(valid, "Trop de redirections");
  } catch (error) {
    failures.push(entry.title + " — " + entry.href + " : " + error.message);
  }
}
assert.equal(failures.length, 0, failures.join("\n"));
console.log(entries.length + " destinations de recherche vérifiées : aucune page introuvable.");
