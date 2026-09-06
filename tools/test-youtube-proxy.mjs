import assert from "node:assert/strict";
import fs from "node:fs";
import { readLimitedResponseBody } from "../lib/server/routes.mjs";

const small = new Response("flux vidéo", { headers: { "content-length": "12" } });
assert.equal((await readLimitedResponseBody(small, 64)).toString("utf8"), "flux vidéo");

await assert.rejects(
  readLimitedResponseBody(new Response("contenu trop grand"), 4),
  /upstream_payload_too_large/
);
await assert.rejects(
  readLimitedResponseBody(new Response("x", { headers: { "content-length": "999" } }), 8),
  /upstream_payload_too_large/
);

for (const scriptPath of ["scripts/explorer.js", "scripts/explorer-videos.js"]) {
  const script = fs.readFileSync(scriptPath, "utf8");
  assert.match(script, /Vidéos temporairement indisponibles/);
  assert.doesNotMatch(script, /corsproxy\.io|allorigins\.win/);
}

const explorerPage = fs.readFileSync("pages/explorer.html", "utf8");
assert.match(explorerPage, /class="explorer-feed" aria-label="Contenus Explorer"/);
assert.doesNotMatch(explorerPage, /data-explorer-count/);

console.log("Proxy YouTube vérifié : réponses distantes plafonnées et repli hors ligne explicite.");
