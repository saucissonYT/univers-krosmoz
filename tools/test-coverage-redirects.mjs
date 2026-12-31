import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { Writable } from "node:stream";
import { finished } from "node:stream/promises";
import { serveStatic } from "../lib/server/static.mjs";

// Anciennes adresses présentes dans l'export Search Console du 12 novembre 2026.
const redirects = [
  [
    "/personnages/ulgrude",
    "/pages/personnages/ulgrude"
  ],
  [
    "/personnages/pouchecot",
    "/pages/personnages/pouchecot"
  ],
  [
    "/personnages/rosal",
    "/pages/personnages/rosal"
  ],
  [
    "/personnages/jiva",
    "/pages/personnages/jiva"
  ],
  [
    "/personnages/sumens",
    "/pages/personnages/sumens"
  ],
  [
    "/personnages/hecate",
    "/pages/personnages/hecate"
  ],
  [
    "/personnages/raval",
    "/pages/personnages/raval"
  ],
  [
    "/personnages/silouate",
    "/pages/personnages/silouate"
  ],
  [
    "/personnages/djaul",
    "/pages/personnages/djaul"
  ],
  [
    "/personnages/brumaire",
    "/pages/personnages/brumaire"
  ],
  [
    "/personnages/maimane",
    "/pages/personnages/maimane"
  ],
  [
    "/personnages/silvosse",
    "/pages/personnages/silvosse"
  ],
  [
    "/groupes/merydes",
    "/pages/groupes/merydes"
  ],
  [
    "/groupes/gardiens-des-mois",
    "/pages/groupes/gardiens-des-mois"
  ],
  [
    "/pages/regions/frigost-sakai",
    "/pages/regions/ile-sakai"
  ],
  [
    "/pages/regions/frigost-chateau-du-comte-harebourg",
    "/pages/regions/frigost"
  ],
  [
    "/pages/regions/frigost-village-enseveli",
    "/pages/regions/frigost"
  ],
  [
    "/pages/chronologies/oeuvre/one-more-gate-a-wakfu-legend",
    "/pages/chronologies/oeuvre-detail?work=one-more-gate"
  ],
  [
    "/chronologies-html/chronologies",
    "/pages/chronologies/chronologie-historique"
  ]
];
const regions = ["ile-moon","montagnes-koalaks","pandalousie","ether","royaume-sadida","mont-zinit","externam"];
const origin = "https://univers-krosmoz.fr";
const sitemap = readFileSync(new URL("../sitemap.xml", import.meta.url), "utf8");
const staticRules = readFileSync(new URL("../_redirects", import.meta.url), "utf8")
  .split(/\r?\n/).map((line) => line.trim().split(/\s+/));

async function request(path, method = "GET") {
  const chunks = [];
  const req = { url: path, method, headers: { host: "univers-krosmoz.fr" }, socket: { remoteAddress: "203.0.113.42" } };
  const res = new Writable({ write(chunk, encoding, callback) { chunks.push(chunk); callback(); } });
  res.req = req;
  res.writeHead = (status, headers) => Object.assign(res, { status, headers });
  await serveStatic(req, res);
  await finished(res);
  return { status: res.status, headers: res.headers, body: Buffer.concat(chunks).toString("utf8") };
}

for (const [oldPath, target] of redirects) {
  for (const suffix of ["", ".html"]) {
    const path = oldPath + suffix;
    const redirected = await request(path, "HEAD");
    assert.equal(redirected.status, 301, path);
    assert.equal(redirected.headers.location, target, path);
    assert.equal(redirected.body, "", path);
    const rule = staticRules.find(([from]) => from === path);
    assert.deepEqual(rule, [path, target, "301"], path + " : cohérence des deux configurations");
  }
  const destination = await request(target);
  assert.equal(destination.status, 200, target);
  assert.ok(destination.body.includes('<link rel="canonical" href="' + origin + target + '">'), target);
  const tracked = await request(oldPath + "?utm_source=test", "HEAD");
  const expected = new URL(target, origin);
  expected.searchParams.set("utm_source", "test");
  assert.equal(tracked.headers.location, expected.pathname + expected.search, oldPath + " : conservation des paramètres");
}

for (const slug of regions) {
  const canonicalPath = "/pages/regions/" + slug;
  const biographyPath = canonicalPath + "-biographie";
  const biography = await request(biographyPath);
  assert.equal(biography.status, 200, biographyPath);
  // Le résumé et le récit complet ont chacun leur adresse de référence.
  assert.ok(biography.body.includes('<link rel="canonical" href="' + origin + biographyPath + '">'), biographyPath);
  assert.ok(biography.body.includes('<meta property="og:url" content="' + origin + biographyPath + '">'), biographyPath);
  const destination = await request(canonicalPath);
  assert.equal(destination.status, 200, canonicalPath);
  assert.ok(destination.body.includes('<link rel="canonical" href="' + origin + canonicalPath + '">'), canonicalPath);
  assert.ok(sitemap.includes("<loc>" + origin + canonicalPath + "</loc>"), canonicalPath);
  assert.ok(sitemap.includes("<loc>" + origin + biographyPath + "</loc>"), biographyPath);
}

for (const path of ["/pages/personnages/blair", "/pages/groupes/trepasseurs", "/pages/groupes/trepasseurs-biographie"]) {
  assert.ok(sitemap.includes("<loc>" + origin + path + "</loc>"), path);
  assert.equal((await request(path)).status, 200, path);
}
for (const path of ["/pages/personnages/brouce-boulgoure", "/pages/groupes/soeurs-dathura", "/pages/groupes/soeurs-dathura-biographie"]) {
  assert.ok(!sitemap.includes("<loc>" + origin + path + "</loc>"), path);
  assert.equal((await request(path)).status, 301, path);
}

// Adresses signalées le 17 novembre et passages effectivement accessibles.
const lance = "/pages/regions/archipel-valonia-biographie#lance-originelle";
const piraterie = "/pages/histoire/histoire-la-grande-vague#la-stropia";
const pandala = "/pages/chronologies/oeuvre-detail?work=pandala";
const anciensLiens = [
  ["/pages/personnages/lance-originelle", lance],
  ["/histoire-html/histoire-ere-piraterie.html", piraterie],
  ["/pages/histoire-html/histoire-ere-piraterie.html", piraterie],
  ["/pages/histoire/histoire-ere-piraterie", piraterie],
  ["/pages/chronologies/oeuvre/histoire-ere-piraterie", piraterie],
  ["/pages/chronologies/oeuvre-detail?work=histoire-ere-piraterie", piraterie],
  ["/pages/chronologies/oeuvre-detail.html?work=pandala-2", pandala]
];
// Le lexique crée ses ancres à partir des entrées chargées côté client.
const lexique = {};
runInNewContext(readFileSync(new URL("../data/lexique/entries.js", import.meta.url), "utf8"), { window: lexique });
const pageLexique = await request("/pages/lexique");
assert.equal(pageLexique.status, 200);
for (const slug of ["oskar-khas", "furye", "loutonis"]) {
  assert.equal(lexique.KROSMOZ_LEXICON_ENTRIES.filter(entry => entry.id === slug).length, 1, slug);
  const cible = "/pages/lexique#" + slug;
  for (const dossier of ["/pages/personnages/", "/personnages/", "/personnages-html/"]) {
    anciensLiens.push([dossier + slug, cible], [dossier + slug + ".html", cible]);
  }
  anciensLiens.push(["/" + slug + ".html", cible]);
}

for (const [source, destination] of anciensLiens) {
  const ancienne = new URL(source, origin);
  const cible = new URL(destination, origin);
  const regle = ancienne.search ? [ancienne.pathname, ancienne.search.slice(1)] : [ancienne.pathname];
  assert.deepEqual(staticRules.find((r) => regle.every((v, i) => r[i] === v)), [...regle, destination, "301"]);
  const reponse = await request(source, "HEAD");
  assert.equal(reponse.status, 301, source);
  assert.equal(reponse.headers.location, destination, source);
  ancienne.searchParams.append("utm_source", "test");
  cible.searchParams.append("utm_source", "test");
  assert.equal((await request(ancienne.pathname + ancienne.search, "HEAD")).headers.location,
    cible.pathname + cible.search + cible.hash);
}

for (const destination of [lance, piraterie, pandala]) {
  const url = new URL(destination, origin);
  const page = await request(url.pathname + url.search);
  assert.equal(page.status, 200, destination);
  assert.ok(page.body.includes('<link rel="canonical" href="' + origin + url.pathname + url.search + '">'), destination);
  if (url.hash) assert.ok(page.body.includes('id="' + url.hash.slice(1) + '"'), destination);
}

for (const path of [
  "/cartes-html/carte-interactive",
  "/cdn-cgi/l/email-protection",
  "/pages/chronologies/oeuvre-detail?work=oeuvre-inexistante",
  "/personnages/personnage-inexistant"
]) {
  assert.equal((await request(path, "HEAD")).status, 404, path);
}
console.log("Anciennes URL, destinations, ancres, paramètres et canoniques vérifiés.");
