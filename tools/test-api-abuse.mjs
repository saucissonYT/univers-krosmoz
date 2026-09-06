import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import vm from "node:vm";
import { createApiAbuseGuard, getApiClientKey } from "../lib/server/api-abuse.mjs";
import { createBurstLimiter, createRateLimiter } from "../lib/server/rate-limit.mjs";
import { getIp } from "../lib/server/http.mjs";

let time = 0;
const now = () => time;
const routes = ["/api/page-likes", "/api/dle-wins", "/api/krosmoz-fighting-progress", "/api/trending/visit"];
function attempt(guard, path, { ip = "203.0.113.42", method = "POST", id = "visitor", headers = {} } = {}) {
  const request = { method, headers: { host: "localhost", ...headers }, socket: { remoteAddress: ip }, body: { voterId: id, visitorId: id, playerId: id } };
  const response = { req: request, setHeader() {}, writeHead(status, values) { this.status = status; this.headers = values; }, end(body) { this.body = JSON.parse(body.toString()); } };
  const rejected = guard(request, response, new URL(path, "http://localhost"));
  if (rejected) { assert.equal(response.status, 429); assert.equal(response.body.ok, false); }
  return rejected;
}

for (const route of routes) {
  time = 0;
  const guard = createApiAbuseGuard({ now });
  let accepted = 0;
  for (let i = 0; i < 100; i++) {
    time = i * 100;
    if (!attempt(guard, route, { id: "identity-" + i })) accepted++;
  }
  assert(accepted < 100, route + " : le changement d'identifiant ne contourne pas la limite");
  if (route === routes[0]) assert(accepted <= 30, "Pas de 100 likes en 10 secondes");
  time += 120_000;
  assert.equal(attempt(guard, route), false, "Reprise après la pause");
}

time = 0;
let guard = createApiAbuseGuard({ now });
for (let i = 0; i < 100; i++) {
  time = i * 5 * 60_000;
  assert.equal(attempt(guard, routes[0], { id: "human" }), false, "100 likes humains répartis dans la journée");
}
// Plusieurs personnes partageant une IP restent dans une tolérance raisonnable.
time = 0; guard = createApiAbuseGuard({ now });
for (let i = 0; i < 15; i++) assert.equal(attempt(guard, routes[0], { id: "shared-" + i }), false);
for (let i = 0; i < 30; i++) attempt(guard, routes[0]);
assert.equal(attempt(guard, routes[0], { ip: "203.0.113.43" }), false);
assert.equal(attempt(guard, "/api/dle-wins"), false, "Quotas distincts par route");
assert.equal(attempt(guard, routes[0], { method: "GET" }), false, "Lecture des compteurs préservée");
assert.equal(attempt(guard, "/api/page-like-counts"), false, "Chargement des compteurs par lot préservé");

// En l'absence de proxy de confiance, X-Forwarded-For est sans effet sur le quota.
if (!/^(1|true|yes)$/i.test(process.env.TRUST_PROXY || "")) {
  guard = createApiAbuseGuard({ now });
  let blocked = 0;
  for (let i = 0; i < 100; i++) blocked += attempt(guard, routes[0], { headers: { "x-forwarded-for": "198.51.100." + i } });
  assert(blocked > 0);
}
// Une réserve globale limite aussi les écritures provenant de nombreuses IP.
guard = createApiAbuseGuard({ now });
let globalBlocked = 0;
for (let i = 0; i < 600; i++) globalBlocked += attempt(guard, routes[0], { ip: "ip-" + i });
assert(globalBlocked > 0);

for (const make of [
  () => createRateLimiter({ windowMs: 10_000, maxActions: 1, maxEntries: 2, now }),
  () => createBurstLimiter({ capacity: 1, refillPerSecond: 0.1, maxEntries: 2, now })
]) {
  time = 0;
  const limit = make();
  assert.equal(limit("a"), false);
  assert.equal(limit("b"), false);
  for (let i = 0; i < 1000; i++) assert.equal(limit("new-" + i), true, "Capacité mémoire bornée");
  assert.equal(limit("a"), true, "Pas d'éviction d'une limite active");
  time = 10_000;
  assert.equal(limit("c"), false, "Libération des entrées expirées");
}

// Vérifier le branchement dans le véritable dispatcher, sans réseau ni base.
const source = await readFile(new URL("../server.js", import.meta.url), "utf8");
const dispatcher = source.slice(source.indexOf("const server = createServer"), source.indexOf("let isShuttingDown"));
time = 0;
let called = 0;
let callback;
const context = { URL, createServer: (fn) => { callback = fn; }, redirectWwwToCanonicalHost: () => false,
  rejectUnsafeApiWrite: () => false, rejectApiAbuse: createApiAbuseGuard({ now }), logger: { error: (message) => { throw new Error(message); } } };
for (const name of ["handlePageLikes", "handleDleWins", "handleKrosmozFightingProgress", "handleTrendingVisit"]) context[name] = async () => { called++; };
vm.runInNewContext(dispatcher, context);
for (let i = 0; i < 100; i++) {
  const req = { url: routes[0], method: "POST", headers: {}, socket: { remoteAddress: "203.0.113.42" } };
  const res = { req, setHeader() {}, writeHead(status) { assert.equal(status, 429); }, end() {} };
  await callback(req, res);
}
assert.equal(called, 20, "Les requêtes rejetées n'atteignent pas le gestionnaire ni la base");
console.log("Anti-abus OK : 100 likes humains acceptés, rafales et identifiants changeants limités, IP partagées, récupération, plafond mémoire et dispatcher vérifiés.");

const proxied = { headers: { "x-forwarded-for": "198.51.100.99, 203.0.113.42" }, socket: { remoteAddress: "127.0.0.1" } };
assert.equal(getApiClientKey(proxied, true), "203.0.113.42");
assert.equal(getApiClientKey(proxied, false), "127.0.0.1");
if (/^(1|true|yes)$/i.test(process.env.TRUST_PROXY || "")) {
  assert.equal(getIp(proxied), "203.0.113.42", "getIp doit utiliser l'adresse ajoutée par le proxy");
}
assert.equal(getApiClientKey({ headers: {}, socket: { remoteAddress: "::ffff:203.0.113.42" } }), "203.0.113.42");
assert.equal(getApiClientKey({ headers: {}, socket: { remoteAddress: "2001:db8:1234:5678::1" } }), getApiClientKey({ headers: {}, socket: { remoteAddress: "2001:db8:1234:5678:ffff::2" } }));

time = 0;
guard = createApiAbuseGuard({ now });
let youtubeBlocked = 0;
for (let i = 0; i < 20; i++) youtubeBlocked += attempt(guard, "/api/youtube-feed", { method: "GET" });
assert(youtubeBlocked > 0, "Le proxy YouTube doit être limité par IP");
