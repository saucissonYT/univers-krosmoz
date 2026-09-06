import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import vm from "node:vm";

const token = randomBytes(32).toString("hex");
process.env.KROSMOZ_ENABLE_LOCAL_ASSET_SAVE = "true";
process.env.KROSMOZ_LOCAL_ASSET_TOKEN = token;
process.env.HOST = "0.0.0.0";
const { host } = await import("../lib/server/config.mjs");
const { canSaveLocalAsset } = await import("../lib/server/local-asset-access.mjs");
const { isLocalPreviewRequest } = await import("../lib/server/http.mjs");
assert.equal(host, "127.0.0.1");
const request = (headers = {}, address = "127.0.0.1") => ({ method: "POST", socket: { remoteAddress: address }, headers: {
  host: "localhost:3000", origin: "http://localhost:3000", "content-type": "application/json", authorization: `Bearer ${token}`, ...headers
} });
const denied = [
  request({}, "203.0.113.42"), request({}, "192.168.1.5"), request({}, undefined),
  request({ host: "attacker.example" }), request({ authorization: "" }),
  request({ authorization: "Bearer " + "0".repeat(64) }), request({ origin: "https://attacker.example" }),
  request({ "sec-fetch-site": "cross-site" }), request({ "content-type": "text/plain" }),
  request({ "x-forwarded-for": "127.0.0.1" }), request({ forwarded: "for=127.0.0.1" })
];
denied[2].socket = {};
for (const req of denied) assert.equal(canSaveLocalAsset(req), false);
for (const [address, hostHeader] of [["127.0.0.1", "localhost:3000"], ["::ffff:127.0.0.1", "127.0.0.1:3000"], ["::1", "[::1]:3000"]]) {
  const req = request({ host: hostHeader, origin: `http://${hostHeader}` }, address);
  assert.equal(isLocalPreviewRequest(req), true);
  assert.equal(canSaveLocalAsset(req), true);
}
assert.equal(isLocalPreviewRequest(request({}, "203.0.113.42")), false);

// Exécuter la route réelle sans lire de corps réseau ni écrire d’image.
const source = await readFile(new URL("../lib/server/splash.mjs", import.meta.url), "utf8");
const handler = source.slice(source.indexOf("function cleanFighterAssetCategory")).replace("export ", "");
let reads = 0;
let writes = 0;
const context = {
  canSaveLocalAsset, root: "/workspace", Buffer,
  readBody: async () => { reads++; return JSON.stringify({ category: "combatants", id: "yugo", image: "data:image/webp;base64,AAAA" }); },
  normalize: (value) => value, join: (...parts) => parts.join("/"), isInsideRoot: () => true,
  mkdirSync() {}, writeFile: async () => { writes++; }, logger: { error() {} },
  sendJson: (res, status) => { res.status = status; }
};
vm.runInNewContext(handler, context);
for (const req of denied) {
  const res = {};
  await context.handleKrosmozFightingAssetSave(req, res);
  assert.equal(res.status, 403);
}
assert.equal(reads, 0);
assert.equal(writes, 0);
const res = {};
await context.handleKrosmozFightingAssetSave(request(), res);
assert.equal(res.status, 200);
assert.equal(reads, 1);
assert.equal(writes, 1);
for (const enabled of ["false", "true"]) {
  const result = spawnSync(process.execPath, ["--input-type=module", "-e", "import './lib/server/config.mjs'"], {
    cwd: process.cwd(), encoding: "utf8", env: { ...process.env, KROSMOZ_ENABLE_LOCAL_ASSET_SAVE: enabled, KROSMOZ_LOCAL_ASSET_TOKEN: "" }
  });
  assert.equal(result.status, enabled === "true" ? 1 : 0);
}
console.log("Accès local vérifié : faux Host, IP distantes, proxy, origine étrangère et clés invalides refusés avant lecture/écriture ; accès local authentifié accepté, écoute loopback imposée.");
