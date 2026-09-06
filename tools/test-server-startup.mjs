import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { assertSupportedNode, initializeRequiredDatabase } from "../lib/server/startup.mjs";

for (const node of ["18.20.0", "20.19.0", "22.18.0", "23.0.0", "24.0.0", "invalid"]) {
  assert.throws(() => assertSupportedNode({ node }), /Node.js 22/);
}
for (const node of ["22.19.0", "22.20.0", "22.99.0"]) assertSupportedNode({ node });
assert.throws(() => assertSupportedNode({ node: "22.19.0", bun: "1" }));
const logs = [];
const logger = { info: (...args) => logs.push(args), error: (...args) => logs.push(args) };
let closed = 0;
let queried = 0;
const options = { logger, versions: { node: "22.19.0" }, closeDatabase: () => closed++ };
await initializeRequiredDatabase({ ...options, getDatabase: async () => ({ prepare(sql) {
  assert.equal(sql, "SELECT 1 AS ready");
  return { get() { queried++; return { ready: 1 }; } };
} }) });
assert.equal(queried, 1);
assert.equal(closed, 0);
for (const message of ["module absent", "module ABI incompatible", "EACCES"]) {
  const cause = new Error(message);
  await assert.rejects(initializeRequiredDatabase({ ...options, getDatabase: async () => { throw cause; } }), (error) => {
    assert.match(error.message, /Démarrage impossible/);
    assert.equal(error.cause, cause);
    return true;
  });
}
assert.equal(closed, 3);
await assert.rejects(initializeRequiredDatabase({ ...options, getDatabase: async () => ({ prepare() { throw new Error("base illisible"); } }) }), /Démarrage impossible/);
const pkg = JSON.parse(await readFile(new URL("../package.json", import.meta.url), "utf8"));
const lock = JSON.parse(await readFile(new URL("../package-lock.json", import.meta.url), "utf8"));
assert.equal(pkg.engines.node, lock.packages[""].engines.node);
assert.equal((await readFile(new URL("../.nvmrc", import.meta.url), "utf8")).trim(), "22");
assert.equal((await readFile(new URL("../.node-version", import.meta.url), "utf8")).trim(), "22");
const server = await readFile(new URL("../server.js", import.meta.url), "utf8");
assert.ok(server.indexOf("await initializeRequiredDatabase(") < server.indexOf("const server = createServer("));
console.log("Démarrage vérifié : versions incompatibles refusées, base contrôlée avant HTTP, erreurs explicites et configuration cohérente.");
