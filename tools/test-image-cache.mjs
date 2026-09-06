import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { writeFile, unlink, utimes } from "node:fs/promises";
import { Writable } from "node:stream";
import { finished } from "node:stream/promises";
import { serveStatic } from "../lib/server/static.mjs";
import { getStaticCacheHeaders } from "../lib/server/http.mjs";

// Un fichier neuf réservé au test ; aucune image du projet n'est remplacée.
const name = `cache-test-${randomUUID()}.svg`;
const file = new URL(`../assets/${name}`, import.meta.url);
const path = `/assets/${name}`;
const request = async (url, method = "GET", headers = {}) => {
  const req = { url, method, headers: { host: "univers-krosmoz.fr", ...headers }, socket: { remoteAddress: "203.0.113.42" } };
  const chunks = [];
  const res = new Writable({ write(chunk, encoding, callback) { chunks.push(chunk); callback(); } });
  res.req = req;
  res.writeHead = (status, headers) => Object.assign(res, { status, headers });
  await serveStatic(req, res);
  await finished(res);
  return { status: res.status, headers: res.headers, body: Buffer.concat(chunks).toString("utf8") };
};
await writeFile(file, '<svg xmlns="http://www.w3.org/2000/svg"><text>avant</text></svg>', { encoding: "utf8", flag: "wx" });
try {
  const first = await request(path);
  assert.equal(first.status, 200);
  assert.equal(first.headers["cache-control"], "public, no-cache");
  const unchanged = await request(path, "GET", { "if-none-match": first.headers.etag });
  assert.equal(unchanged.status, 304);
  assert.equal(unchanged.body, "");
  assert.equal(unchanged.headers["cache-control"], "public, no-cache");
  await writeFile(file, '<svg xmlns="http://www.w3.org/2000/svg"><text>après remplacement</text></svg>', "utf8");
  const modified = new Date(Date.parse(first.headers["last-modified"]) + 2000);
  await utimes(file, modified, modified);
  const updated = await request(path, "GET", { "if-none-match": first.headers.etag, "if-modified-since": first.headers["last-modified"] });
  assert.equal(updated.status, 200);
  assert.match(updated.body, /après remplacement/);
  assert.notEqual(updated.headers.etag, first.headers.etag);
  const head = await request(path, "HEAD");
  assert.equal(head.status, 200);
  assert.equal(head.body, "");
  assert.equal(head.headers.etag, updated.headers.etag);
  assert.equal((await request(path + "?v=ancienne-version")).headers["cache-control"], "public, no-cache");
  for (const extension of [".webp", ".png", ".jpg", ".svg", ".ico", ".woff2", ".mp4"]) {
    assert.equal(getStaticCacheHeaders(extension, null)["cache-control"], "public, no-cache");
  }
  assert.match(getStaticCacheHeaders(".js", null, new URL("https://example.test/script.js?v=123"))["cache-control"], /immutable/);
  const local = { headers: { host: "localhost:3000" }, socket: { remoteAddress: "127.0.0.1" } };
  assert.match(getStaticCacheHeaders(".webp", local)["cache-control"], /no-store/);
  console.log("Cache images vérifié : revalidation, 304 sans transfert, remplacement visible, HEAD, anciennes versions et aperçu local.");
} finally {
  await unlink(file);
}
