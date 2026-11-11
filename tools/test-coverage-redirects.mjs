import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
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
  assert.ok(biography.body.includes('<link rel="canonical" href="' + origin + canonicalPath + '">'), biographyPath);
  const destination = await request(canonicalPath);
  assert.equal(destination.status, 200, canonicalPath);
  assert.ok(destination.body.includes('<link rel="canonical" href="' + origin + canonicalPath + '">'), canonicalPath);
  assert.ok(sitemap.includes("<loc>" + origin + canonicalPath + "</loc>"), canonicalPath);
  assert.ok(!sitemap.includes("<loc>" + origin + biographyPath + "</loc>"), biographyPath);
}

// Les suppressions confirmées et les URL inconnues restent de vraies 404.
for (const path of [
  "/pages/histoire/histoire-ere-piraterie",
  "/pages/personnages/lance-originelle",
  "/cartes-html/carte-interactive",
  "/pages/chronologies/oeuvre-detail?work=pandala-2",
  "/personnages/personnage-inexistant"
]) {
  assert.equal((await request(path, "HEAD")).status, 404, path);
}
console.log("19 anciennes URL et leurs variantes HTML redirigées, destinations et paramètres vérifiés ; 7 canoniques consolidées ; suppressions conservées.");

