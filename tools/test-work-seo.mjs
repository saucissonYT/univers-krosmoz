import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { Writable } from "node:stream";
import { finished } from "node:stream/promises";
import { gunzipSync } from "node:zlib";
import { serveStatic } from "../lib/server/static.mjs";
import { renderWorkHtml } from "../lib/server/work-seo.mjs";
const works = JSON.parse(await readFile(new URL("../lib/server/works-seo.json", import.meta.url), "utf8"));
const template = await readFile(new URL("../pages/chronologies/oeuvre-detail.html", import.meta.url), "utf8");
async function request(url, method = "GET", headers = {}) {
  const chunks = [];
  const req = { url, method, headers: { host: "univers-krosmoz.fr", ...headers }, socket: { remoteAddress: "203.0.113.42" } };
  const res = new Writable({ write(chunk, encoding, callback) { chunks.push(chunk); callback(); } });
  res.req = req;
  res.writeHead = (status, headers) => Object.assign(res, { status, headers });
  await serveStatic(req, res); await finished(res);
  return { status: res.status, headers: res.headers, body: Buffer.concat(chunks) };
}
const decode = (s) => s.replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
for (const work of works) {
  const path = '/pages/chronologies/oeuvre-detail?work=' + work.slug;
  const response = await request(path + '&utm_source=test');
  assert.equal(response.status, 200);
  const html = response.body.toString('utf8');
  const canonical = html.match(/<link rel="canonical" href="([^"]+)"/)[1];
  assert.equal(canonical, 'https://univers-krosmoz.fr' + path);
  assert.equal((await request(new URL(canonical).pathname + new URL(canonical).search, 'HEAD')).status, 200);
  const data = JSON.parse(html.match(/<script type="application\/ld\+json" data-seo="univers-krosmoz">([\s\S]*?)<\/script>/)[1]);
  assert.equal(data.url, canonical); assert.equal(data.description, work.description); assert.equal(data.image, work.image);
  assert.equal(decode(html.match(/<meta property="og:title" content="([^"]*)"/)[1]), work.title + ' | Univers Krosmoz');
  assert.equal(decode(html.match(/<meta property="og:image" content="([^"]*)"/)[1]), work.image);
  assert.equal(decode(html.match(/<meta name="twitter:description" content="([^"]*)"/)[1]), work.description);
  const old = await request('/pages/chronologies/oeuvre/' + work.slug, 'HEAD');
  assert.equal(old.status, 301); assert.equal(old.headers.location, path);
  const revalidation = await request(path, 'GET', { 'if-none-match': response.headers.etag });
  assert.equal(revalidation.status, 304); assert.equal(revalidation.body.length, 0);
}
const first = await request('/pages/chronologies/oeuvre-detail?work=' + works[0].slug);
const second = await request('/pages/chronologies/oeuvre-detail?work=' + works[1].slug, 'GET', { 'if-none-match': first.headers.etag });
assert.equal(second.status, 200); assert.notEqual(first.headers.etag, second.headers.etag);
const zipped = await request('/pages/chronologies/oeuvre-detail?work=' + works[0].slug, 'GET', { 'accept-encoding': 'gzip' });
assert.equal(gunzipSync(zipped.body).toString(), first.body.toString());
assert.equal((await request('/pages/chronologies/oeuvre-detail?work=inexistant')).status, 404);
assert.equal((await request('/pages/chronologies/oeuvre-detail?work=%3Cscript%3E')).status, 404);
assert.equal(renderWorkHtml(template, 'inexistant'), null);
assert.equal((await request('/lib/server/works-seo.json')).status, 404);
console.log(works.length + ' œuvres vérifiées : canonical, métadonnées HTML, redirections, HEAD, gzip, cache distinct et entrées invalides.');
