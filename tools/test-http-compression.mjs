import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFile, unlink, writeFile } from "node:fs/promises";
import { Writable } from "node:stream";
import { finished } from "node:stream/promises";
import { brotliDecompressSync, gunzipSync } from "node:zlib";
import { sendJson } from "../lib/server/http.mjs";
import { serveStatic } from "../lib/server/static.mjs";

async function request(url, accept, { method = "GET", headers = {}, json, local } = {}) {
  const req = {
    url, method,
    headers: { host: local ? "localhost" : "univers-krosmoz.fr", "accept-encoding": accept, ...headers },
    socket: { remoteAddress: local ? "127.0.0.1" : "203.0.113.42" }
  };
  const chunks = [];
  const res = new Writable({ write(chunk, _, next) { chunks.push(chunk); next(); } });
  res.req = req;
  res.writeHead = (status, values) => Object.assign(res, { status, headers: values });
  if (json) await sendJson(res, 200, json);
  else await serveStatic(req, res);
  await finished(res);
  return { status: res.status, headers: res.headers, body: Buffer.concat(chunks) };
}

for (const [url, file] of [
  ["/bestiaire", "pages/bestiaire/bestiaire.html"],
  ["/scripts/bankama.js", "scripts/bankama.js"],
  ["/styles/common.css", "styles/common.css"],
  ["/data/games/krosmoz-quiz.csv", "data/games/krosmoz-quiz.csv"],
  ["/data/almanax/merydes.json", "data/almanax/merydes.json"]
]) {
  const source = await readFile(file);
  const [br, concurrent, gz, plain] = await Promise.all([
    request(url, "gzip, br"), request(url, "br"), request(url, "br;q=0, gzip"), request(url, "identity")
  ]);
  assert.equal(br.status, 200);
  assert.equal(br.headers["content-encoding"], "br");
  assert.equal(gz.headers["content-encoding"], "gzip");
  assert.equal(plain.headers["content-encoding"], undefined);
  assert.deepEqual(brotliDecompressSync(br.body), source);
  assert.deepEqual(concurrent.body, br.body);
  assert.deepEqual(gunzipSync(gz.body), source);
  assert.deepEqual(plain.body, source);
  const head = await request(url, "br", { method: "HEAD" });
  assert.equal(head.headers["content-encoding"], "br");
  assert.equal(head.body.length, 0);
  const fresh = await request(url, "br", { headers: { "if-none-match": br.headers.etag } });
  assert.equal(fresh.status, 304);
  assert.equal(fresh.body.length, 0);
  for (const tag of ["*", '"autre", ' + br.headers.etag.replace(/^W\//, "")]) {
    assert.equal((await request(url, "br", { headers: { "if-none-match": tag } })).status, 304);
  }
  for (const result of [br, gz, plain, head, fresh]) {
    assert.equal(result.headers.vary, "Accept-Encoding");
    assert.equal(result.headers.etag, br.headers.etag);
    assert.equal(result.headers["content-security-policy"], br.headers["content-security-policy"]);
  }
}

// Une modification à la même adresse doit invalider les représentations en mémoire.
const name = "compression-" + randomUUID() + ".mjs";
const fixture = new URL(name, import.meta.url);
const url = "/tools/" + name;
await writeFile(fixture, "// avant\n".repeat(200), { flag: "wx" });
try {
  const before = await request(url, "br", { local: true });
  const body = "// après\n".repeat(200);
  await writeFile(fixture, body);
  const after = await request(url, "br", { local: true, headers: { "if-none-match": before.headers.etag } });
  assert.equal(after.status, 200);
  assert.notEqual(after.headers.etag, before.headers.etag);
  assert.equal(brotliDecompressSync(after.body).toString(), body);
  assert.match(after.headers["cache-control"], /no-store/);
  assert.equal((await request(url, "br")).status, 404);
} finally {
  await unlink(fixture);
}

for (const value of ["A", "B"]) {
  const json = { value: value.repeat(5000) };
  const response = await request("/api/test", "br", { json });
  assert.equal(response.headers["cache-control"], "no-store");
  assert.deepEqual(JSON.parse(brotliDecompressSync(response.body)), json);
}
assert.equal((await request("/api/test", "br", { json: { ok: true } })).headers["content-encoding"], undefined);
console.log("Compression vérifiée pour HTML, JS, CSS et JSON, y compris variantes, concurrence et invalidation.");
