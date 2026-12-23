import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { Readable, Writable } from "node:stream";
import { finished } from "node:stream/promises";
import Database from "better-sqlite3";
import { createBankamaApi } from "../lib/server/bankama-api.mjs";
import * as actualEngine from "../lib/server/bankama-engine.mjs";
import { discordConfig } from "../lib/server/bankama-discord.mjs";
import { rejectUnsafeApiWrite } from "../lib/server/api-request.mjs";
import { createApiAbuseGuard } from "../lib/server/api-abuse.mjs";

// Ni réseau, ni compte réel, ni accès à la base du site.
const env = { DISCORD_CLIENT_ID: "123456789", DISCORD_CLIENT_SECRET: "secret-test" };
const origin = "https://univers-krosmoz.fr";
const callback = origin + "/api/bankama/callback";
let clock = 1760000000000;
const now = () => clock;
let db = new Database(":memory:");
let code, challenge, attempts = 0;
const profiles = {
  alice: { id: "123456789012345678", username: "Alice", global_name: "Alice la Crâ" },
  bob: { id: "987654321012345678", username: "Bob" }
};

async function fakeDiscord(url, options) {
  assert.equal(options.redirect, "error");
  assert.match(options.headers["user-agent"], /^DiscordBot \(https:\/\/univers-krosmoz\.fr\/bankama, /);
  if (url === "https://discord.com/api/oauth2/token") {
    attempts++;
    assert.equal(options.headers["content-type"], "application/x-www-form-urlencoded");
    const form = Object.fromEntries(options.body);
    assert.equal(options.method, "POST");
    assert.equal(form.grant_type, "authorization_code");
    assert.equal(form.client_id, env.DISCORD_CLIENT_ID);
    assert.equal(form.client_secret, env.DISCORD_CLIENT_SECRET);
    assert.equal(form.redirect_uri, callback);
    assert.equal(createHash("sha256").update(form.code_verifier).digest("base64url"), challenge);
    code = form.code;
    if (!profiles[code]) return new Response(null, { status: 400 });
    return Response.json({ access_token: "exemple", token_type: "Bearer", scope: "identify" });
  }
  assert.equal(url, "https://discord.com/api/v10/users/@me");
  assert.equal(options.headers.authorization, "Bearer exemple");
  return Response.json(profiles[code]);
}

// Le moteur métier a ses propres tests. Ici un double permet de mesurer
// indépendamment le temps transmis, les rejouages et la persistance.
const engine = {
  newGame(seed) {
    assert.ok(Number.isInteger(seed) && seed >= 0 && seed <= 0xffffffff);
    return { seed, bans: 0, calls: 0, elapsed: 0 };
  },
  advanceGame(state, events, elapsed) {
    for (const event of events) {
      state.bans++;
      if (event !== "ban") throw new Error("Action refusée");
    }
    return { ...state, calls: state.calls + 1, elapsed };
  },
  gameView({ bans, elapsed, calls }) { return { partie: { total: bans }, elapsed, calls }; },
  gameScores({ bans }) { return { succes: 10 * bans, bans, fusions: Math.floor(bans / 10), songes: 0 }; }
};
const open = () => createBankamaApi({ db, engine, env, now, fetchImpl: fakeDiscord });
let api = createBankamaApi({ db, engine, now, env: {} });

async function request(path, { cookie, body, raw, headers = {}, method = body === undefined && !raw ? "GET" : "POST" } = {}) {
  const url = new URL("/api/bankama/" + path, origin);
  const payload = raw ?? JSON.stringify(body ?? {});
  const req = Readable.from([Buffer.from(payload)]);
  Object.assign(req, {
    url: url.pathname + url.search, method, socket: { remoteAddress: "203.0.113.42" },
    headers: { host: url.host, origin, "content-type": "application/json", cookie, ...headers }
  });
  const output = {};
  const chunks = [];
  const res = new Writable({ write(chunk, _, done) { chunks.push(chunk); done(); } });
  res.req = req;
  res.setHeader = (key, value) => { output[key] = value; };
  res.writeHead = (status, values) => { Object.assign(output, values, { status }); };
  if (!rejectUnsafeApiWrite(req, res, url)) await api(req, res, url);
  await finished(res);
  assert.equal(output["cache-control"], "no-store");
  return { ...output, data: chunks.length ? JSON.parse(Buffer.concat(chunks).toString()) : null };
}
const send = (path, cookie, body = {}, headers) => request(path, { cookie, body, headers });
const get = (path, cookie) => request(path, { cookie });
const status = async (result, expected) => assert.equal((await result).status, expected);

async function begin(name) {
  const response = await get("login");
  assert.equal(response.status, 303);
  const url = new URL(response.location);
  const params = url.searchParams;
  assert.equal(url.origin + url.pathname, "https://discord.com/oauth2/authorize");
  assert.equal(params.get("scope"), "identify");
  assert.equal(params.get("redirect_uri"), callback);
  assert.equal(params.get("response_type"), "code");
  assert.equal(params.get("code_challenge_method"), "S256");
  assert.equal(params.has("client_secret"), false);
  challenge = params.get("code_challenge");
  const cookie = response["set-cookie"][0];
  assert.match(cookie, /^__Host-bankama-login=.+; Path=\/; HttpOnly; SameSite=Lax; Max-Age=600; Secure$/);
  return { path: "callback?iss=https://discord.com&state=" + params.get("state") + "&code=" + name,
    cookie: cookie.split(";")[0] };
}

async function login(name) {
  const { path, cookie } = await begin(name);
  const result = await get(path, cookie);
  assert.equal(result.location, "/bankama?classe=1");
  assert.equal(result["referrer-policy"], "no-referrer");
  const token = result["set-cookie"][1];
  assert.match(token, /^__Host-bankama-session=.+; Path=\/; HttpOnly; SameSite=Lax; Max-Age=2592000; Secure$/);
  assert.equal((await get(path, cookie)).location, "/bankama?discord=erreur");
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM bankama_sessions WHERE token_hash=?").get(token.split(";")[0].split("=")[1]).n, 0);
  return token.split(";")[0];
}

assert.deepEqual((await get("session")).data, { enabled: false, verify: true, user: null });
assert.deepEqual((await get("ladder")).data, { rows: [], me: null });
assert.equal((await get("login")).location, "/bankama?discord=erreur");
await status(send("start", "", {}, { origin: "https://other.example" }), 403);
const offlineDiscord = (await send("start")).data;
const guestBatch = { run: offlineDiscord.run, proof: offlineDiscord.proof, id: "guest1", revision: 0, events: ["ban"] };
const guest = (await send("sync", "", guestBatch)).data;
assert.equal(guest.scores.bans, 1);
clock += 1000;
assert.deepEqual((await send("sync", "", guestBatch)).data, guest);
await status(send("sync", "", { ...guestBatch, events: ["ban", "ban"] }), 409);
const altered = structuredClone(guest.proof);
altered.state.bans = 1_000_000;
await status(send("start", "", { proof: altered }), 409);
await status(send("start", "", { proof: offlineDiscord.proof }), 409);
assert.equal(db.prepare("SELECT COUNT(*) AS n FROM bankama_players").get().n, 0);
const stored = db.prepare("SELECT * FROM bankama_proofs").get();
assert.equal(stored.discord_id, null);
assert.equal(stored.state, undefined);
assert.equal(stored.bans, undefined);
assert.equal(JSON.stringify(stored).includes(guest.proof.token), false);
assert.equal(JSON.stringify(stored).includes(guest.run), false);
const local = { ...env, DISCORD_REDIRECT_URI: "http://127.0.0.1:3000/api/bankama/callback" };
assert.equal(discordConfig(local).secure, false);
assert.equal(discordConfig({ ...local, NODE_ENV: "production" }), null);
assert.equal(discordConfig({ ...local, RAILWAY_ENVIRONMENT_ID: "demo" }), null);
assert.equal(discordConfig({ ...env, DISCORD_REDIRECT_URI: "https://example.org/other" }), null);
api = open();
assert.deepEqual((await get("session")).data, { enabled: true, verify: true, user: null });
assert.deepEqual((await request("session", { headers: { host: "other.example" } })).data, { enabled: false, verify: true, user: null });
await status(get("start"), 405);
const resumedGuest = (await send("start", "", { proof: guest.proof })).data;
assert.deepEqual(resumedGuest.scores, guest.scores);
assert.notEqual(resumedGuest.run, guest.run);
await status(send("sync", "", guestBatch), 409);
assert.deepEqual((await get("ladder")).data, { rows: [], me: null });
await status(send("start", "", {}, { origin: "http://univers-krosmoz.fr" }), 403);
await status(send("start", "", {}, { "content-type": "text/plain" }), 415);
await status(get("unknown"), 404);
await status(get("ladder?sort=bad"), 400);
await status(get("ladder?sort=constructor"), 400);

const bad = await begin("alice");
assert.equal((await get(bad.path)).location, "/bankama?discord=erreur");
assert.equal((await get(bad.path.replace("state=", "state=A"), bad.cookie)).location, "/bankama?discord=erreur");
assert.equal((await get(bad.path.replace("discord.com", "example.org"), bad.cookie)).location, "/bankama?discord=erreur");
const expired = await begin("alice");
clock += 600_001;
assert.equal((await get(expired.path, expired.cookie)).location, "/bankama?discord=erreur");
assert.equal(attempts, 0);
const refused = await begin("refused");
assert.equal((await get(refused.path, refused.cookie)).location, "/bankama?discord=erreur");
assert.equal(attempts, 1);
const alice = await login("alice");
assert.equal(attempts, 2);
assert.deepEqual((await get("session", alice)).data, { enabled: true, verify: true, user: { name: "Alice la Crâ" } });
await status(send("start", alice, { partie: { total: 99 } }), 422);
const { data: start } = await send("start", alice);
assert.equal(start.revision, 0);
assert.equal(start.game.partie.total, 0);
assert.equal(start.game.seed, undefined);
const batch = { id: "lot1", run: start.run, revision: 0, events: ["ban", "ban"] };
const sync = changes => send("sync", alice, { ...batch, ...changes });
clock += 5200;
const { data: result } = await sync();
assert.equal(result.revision, 1);
assert.equal(result.game.elapsed, 5200);
assert.deepEqual(result.scores, { succes: 20, bans: 2, fusions: 0, songes: 0 });
clock += 1000;
assert.deepEqual((await sync()).data, result);
await status(sync({ events: [] }), 409);
await status(sync({ id: "autre" }), 409);
await status(sync({ revision: 1 }), 409);
await status(sync({ bans: 10000 }), 422);
await status(sync({ id: "lot2", revision: 1, events: ["ban", "invalide"] }), 422);
await status(sync({ id: "lot2", revision: 1, events: Array(513).fill("ban") }), 422);
await status(request("sync", { cookie: alice, raw: "{" }), 400);
await status(request("sync", { cookie: alice, raw: " ".repeat(196_609) }), 413);
await status(sync({ events: [" ".repeat(65_537)] }), 413);
clock += 1800;
const second = (await sync({ id: "lot2", revision: 1, events: [] })).data;
assert.equal(second.game.elapsed, 2800);
assert.equal(second.game.calls, 2);
assert.deepEqual(second.scores, result.scores);
clock += 900_000;
assert.equal((await sync({ id: "lot3", revision: 2, events: [] })).data.game.elapsed, 30_000);

// Simuler une réouverture SQLite et un démarrage dans un nouvel onglet.
const backup = db.serialize();
db.close();
db = new Database(backup);
api = open();
clock += 900_000;
const resumed = (await send("start", alice)).data;
assert.equal(resumed.revision, 3);
assert.notEqual(resumed.run, start.run);
assert.deepEqual(resumed.scores, result.scores);
await status(sync({ revision: 3 }), 409);
clock += 500;
const next = { run: resumed.run, revision: 3, id: "sync:a-b", events: ["ban"] };
const simultaneous = await Promise.all([sync(next), sync({ ...next, id: "second" })]);
assert.deepEqual(simultaneous.map(row => row.status).sort(), [200, 409]);
assert.equal(simultaneous.find(row => row.status === 200).data.game.elapsed, 500);
const bob = await login("bob");
const other = (await send("start", bob)).data;
assert.equal(other.scores.bans, 0);
await status(send("sync", bob, next), 409);
await status(send("sync", bob, { ...batch, run: other.run }), 200);
for (const key of ["succes", "bans", "fusions", "songes"]) {
  const url = "ladder?sort=" + key;
  const publicView = (await get(url)).data;
  assert.equal(publicView.me, null);
  assert.ok(publicView.rows.every(row => !row.me));
  assert.equal(publicView.rows.length, 2);
  assert.equal(JSON.stringify(publicView).includes(profiles.alice.id), false);
  assert.deepEqual(Object.keys(publicView.rows[0]).sort(), ["bans", "fusions", "me", "name", "rank", "songes", "succes"]);
  const personal = (await get(url, bob)).data;
  assert.equal(personal.me.rank, ["succes", "bans"].includes(key) ? 2 : 1);
  assert.equal(personal.me.name, "Bob");
  assert.deepEqual(personal.rows.find(r => r.me), personal.me);
}
for (let i = 0; i < 50; i++) {
  const identifier = String(500 + i), expiry = clock + 86_400_000;
  db.prepare(`INSERT INTO bankama_players(discord_id,name,state,run,synced_at,succes,bans,fusions,songes)
    VALUES (?, 'Concurrent','{}','',0,50,5,0,20)`).run(identifier);
  db.prepare("INSERT INTO bankama_sessions VALUES (?,?,'Concurrent',?)").run(identifier, identifier, expiry);
  db.prepare(`INSERT INTO bankama_proofs(token_hash,state_hash,run_hash,revision,synced_at,expires,discord_id,session_hash)
    VALUES (?,'','',0,0,?,?,?)`).run(identifier, expiry, identifier, identifier);
}
const top = (await get("ladder?sort=succes", alice)).data;
assert.equal(top.rows.length, 50);
assert.ok(top.rows.every(row => row.rank === 1 && !row.me));
assert.equal(top.me.rank, 51);
assert.equal((await get("ladder?sort=songes", bob)).data.me.rank, 51);
const replacement = await login("alice");
assert.equal((await get("session", alice)).data.user, null);
assert.equal((await send("start", replacement)).data.scores.bans, 3);
await status(send("logout", replacement), 200);
assert.equal((await get("session", replacement)).data.user, null);
clock += 31 * 86400 * 1000;
assert.equal((await get("session", bob)).data.user, null);
assert.deepEqual((await get("ladder")).data, { rows: [], me: null });
db.close();

// Une seule progression. L'invité commence avant la configuration OAuth,
// le compte reprend toute la partie, puis la déconnexion la rend privée.
db = new Database(":memory:");
api = createBankamaApi({ db, engine, now, env: {} });
const guestStart = (await send("start")).data;
const unused = (await send("start")).data;
const lot = (view, id) => ({ proof: view.proof, run: view.run, revision: view.revision, id, events: ["ban"] });
const first = (await send("sync", "", lot(guestStart, "guest"))).data;
api = open();
const account = await login("alice");
const ranked = (await send("start", account, { proof: first.proof })).data;
assert.deepEqual(ranked.game, first.game);
assert.deepEqual(ranked.scores, first.scores);
assert.equal(ranked.revision, first.revision);
assert.notEqual(ranked.proof.token, first.proof.token);
assert.equal((await get("ladder", account)).data.me.bans, 1);
await status(send("start", "", { proof: first.proof }), 409);
await status(send("start", "", { proof: ranked.proof }), 409);
const otherAccount = await login("bob");
await status(send("start", otherAccount, { proof: ranked.proof }), 409);
const rankedMove = (await send("sync", account, lot(ranked, "signed-in"))).data;
assert.equal((await get("ladder", account)).data.me.bans, 2);
await status(send("logout", account), 200);
assert.deepEqual((await get("ladder")).data, { rows: [], me: null });
const anonymousAgain = (await send("start", "", { proof: rankedMove.proof })).data;
assert.deepEqual(anonymousAgain.game, rankedMove.game);
const latest = (await send("sync", "", lot(anonymousAgain, "guest-again"))).data;
assert.equal(latest.scores.bans, 3);
assert.equal(db.prepare("SELECT bans FROM bankama_players").get().bans, 2);
await status(send("start", otherAccount, { proof: latest.proof }), 409);
const connected = await login("alice");
assert.deepEqual((await get("ladder", connected)).data, { rows: [], me: null });
const linked = (await send("start", connected, { proof: latest.proof })).data;
assert.equal(linked.scores.bans, 3);
assert.equal((await get("ladder", connected)).data.me.bans, 3);
const elsewhere = (await send("sync", connected, lot(linked, "other-device"))).data;
const collision = (await send("start", connected, { proof: linked.proof })).data;
assert.equal(collision.conflict, true);
assert.deepEqual(collision.game, elsewhere.game);
clock += 31 * 86400 * 1000;
const afterExpiry = (await send("start", "", { proof: collision.proof })).data;
assert.deepEqual(afterExpiry.game, elsewhere.game);
assert.deepEqual((await get("ladder")).data, { rows: [], me: null });
clock += 800 * 86400 * 1000;
const longPause = (await send("start", "", { proof: afterExpiry.proof })).data;
assert.deepEqual(longPause.game, elsewhere.game);
assert.equal(longPause.scores.bans, 4);
await status(send("start", "", { proof: unused.proof }), 409);
assert.equal((await send("start", await login("alice"), { proof: longPause.proof })).data.scores.bans, 4);
db.close();

// Vérifier le contrat réel entre le serveur, le moteur généré et le classement.
db = new Database(":memory:");
api = createBankamaApi({ db, engine: actualEngine, env, now, fetchImpl: fakeDiscord });
const user = await login("alice");
const { run } = (await send("start", user)).data;
clock += 1000;
const realBatch = { run, revision: 0, id: run + ".0", events: [["h", 1, "base"], ["h", 2, "base"], ["t", 10]] };
const saved = (await send("sync", user, realBatch)).data;
assert.equal(saved.scores.bans, 2);
assert.deepEqual((await send("sync", user, realBatch)).data, saved);
const realSync = events => send("sync", user, { run, revision: 1, id: run + ".1", events });
await status(realSync([["h", 1, "base"]]), 422);
await status(realSync([["t", 300]]), 422);
await status(realSync([["voyage", 19]]), 422);
assert.equal((await get("ladder?sort=bans", user)).data.me.bans, 2);
assert.deepEqual((await send("start", user)).data.game, saved.game);
const { partie, psFraction, attenteSupport } = saved.game;
const legacy = { version: 1, partie, psFraction, attenteSupport };
await status(send("start", "", { legacy: { ...legacy, records: { points: 9999 } } }), 422);
const migrated = (await send("start", "", { legacy })).data;
assert.equal(migrated.game.partie.lifetime, 2);
assert.deepEqual(migrated.scores, { succes: 0, bans: 0, fusions: 0, songes: 0 });
const moved = (await send("sync", "", { ...lot(migrated, "new-action"), events: [["h", 1, "base"]] })).data;
assert.equal(moved.scores.bans, 1);
assert.equal((await get("ladder")).data.rows.length, 1);
const linkMigration = await login("bob");
assert.equal((await send("start", linkMigration, { proof: moved.proof })).data.scores.bans, 1);
assert.equal((await get("ladder", linkMigration)).data.me.bans, 1);
db.close();

const guard = createApiAbuseGuard({ now });
const req = { headers: {}, method: "POST", socket: { remoteAddress: "203.0.113.42" } };
const res = { req, setHeader() {}, writeHead(code) { assert.equal(code, 429); }, end() {} };
for (let i = 0; i < 41; i++) assert.equal(guard(req, res, { pathname: "/api/bankama/sync" }), i === 40);
console.log("Ban’Kama vérifié. OAuth Discord simulé, sessions, transactions, horloge, reprise, quotas et 4 classements.");
