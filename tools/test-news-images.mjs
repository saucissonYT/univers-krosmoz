import assert from "node:assert/strict";
import sharp from "sharp";
import { createNewsImageStore, newsImageFallback } from "../lib/server/news-images.mjs";

const png = await sharp({ create: { width: 1600, height: 900, channels: 4, background: { r: 80, g: 40, b: 140, alpha: 0.5 } } }).png().toBuffer();
let calls = 0;
let time = 0;
let failed = false;
const store = createNewsImageStore({ now: () => time, fetchImpl: async (url, options) => {
  calls++;
  assert.equal(new URL(url).hostname, "jolstatic.fr");
  assert.equal(options.redirect, "error");
  if (failed) throw new Error("offline");
  return new Response(png);
} });
for (const url of ["http://jolstatic.fr/image.png", "https://jolstatic.fr.evil.test/image.png", "https://127.0.0.1/image.png", "https://user:pass@jolstatic.fr/image.png", "https://jolstatic.fr:444/image.png"]) {
  assert.equal(store.register(url), newsImageFallback);
}
assert.equal(calls, 0);
const imagePath = store.register("https://jolstatic.fr/image.png");
assert.match(imagePath, /^\/api\/news-images\/[a-f0-9]{64}\.webp$/);
const key = imagePath.split("/").pop();
const [a, b] = await Promise.all([store.get(key), store.get(key)]);
assert.deepEqual(a, b);
assert.equal(calls, 1, "Une seule récupération pour deux demandes simultanées");
const metadata = await sharp(a).metadata();
assert.equal(metadata.format, "webp");
assert.equal(metadata.width, 1280);
assert.equal(metadata.height, 720);
assert.equal(metadata.hasAlpha, true);
assert.equal(store.register("https://jolstatic.fr/image.png"), imagePath);
await store.get(key);
assert.equal(calls, 1, "Réinscrire une image ne vide pas son cache");
assert.equal(await store.get("inconnu.webp"), null);
assert.equal(calls, 1, "Une clé inconnue ne provoque aucune requête distante");

async function request(path = imagePath, method = "GET", headers = {}) {
  const res = { writeHead(status, value) { this.status = status; this.headers = value; }, end(body) { this.body = body; } };
  await store.respond({ method, headers }, res, path);
  return res;
}
const response = await request();
assert.equal(response.status, 200);
assert.equal(response.headers["content-type"], "image/webp");
assert.equal(response.headers["content-length"], a.length);
assert.match(response.headers["cache-control"], /max-age=86400/);
const head = await request(imagePath, "HEAD");
assert.equal(head.body, undefined);
assert.equal(head.headers.etag, response.headers.etag);
const notModified = await request(imagePath, "GET", { "if-none-match": response.headers.etag });
assert.equal(notModified.status, 304);
assert.equal(notModified.body, undefined);
const missing = await request("/api/news-images/unknown.webp");
assert.equal(missing.status, 302);
assert.equal(missing.headers.location, newsImageFallback);

time += 86_400_001;
failed = true;
assert.deepEqual(await store.get(key), a, "Une panne conserve la dernière image convertie");
await store.get(key);
assert.equal(calls, 2, "Les erreurs sont temporisées");

for (const bad of [() => new Response("broken"), () => new Response("error", { status: 500 }), () => new Response("x", { headers: { "content-length": "5000001" } })]) {
  const broken = createNewsImageStore({ fetchImpl: async () => bad() });
  const path = broken.register("https://jolstatic.fr/broken.png");
  assert.equal(await broken.get(path.split("/").pop()), null);
}
const bounded = createNewsImageStore({ capacity: 2 });
const first = bounded.register("https://jolstatic.fr/1.png");
bounded.register("https://jolstatic.fr/2.png");
bounded.register("https://jolstatic.fr/3.png");
assert.equal(await bounded.get(first.split("/").pop()), null);
console.log("Images d’actualités : WebP réel, transparence, dimensions, cache borné, concurrence, erreurs, HEAD/304 et restriction des sources vérifiés.");
