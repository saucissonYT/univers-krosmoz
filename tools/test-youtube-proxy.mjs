import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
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

const explorerScript = fs.readFileSync("scripts/explorer.js", "utf8");
async function renderVideoFeed(kinds) {
  const element = () => ({ classList: { toggle() {} }, addEventListener() {}, setAttribute() {} });
  const grid = { ...element(), innerHTML: "" };
  const tab = { ...element(), dataset: { explorerFilter: "videos" } };
  const entries = kinds.map((isShort, index) => ({
    querySelector(selector) {
      if (selector.startsWith("link")) return { getAttribute: () => `https://www.youtube.com/${isShort ? "shorts/" : "watch?v="}video${index}` };
      return { textContent: selector === "title" ? `Vidéo ${index}` : selector === "published" ? "2026-12-09T12:00:00Z" : `video${index}` };
    }
  }));
  vm.runInNewContext(explorerScript, {
    document: {
      querySelector: (selector) => selector === "[data-explorer-grid]" ? grid : null,
      querySelectorAll: (selector) => selector === "[data-explorer-filter]" ? [tab] : [],
      body: element(), addEventListener() {}
    },
    window: { location: { search: "?category=videos" }, addEventListener() {} },
    URLSearchParams,
    DOMParser: class { parseFromString() { return { querySelectorAll: () => entries }; } },
    fetch: async () => ({ ok: true, text: async () => "<feed/>" })
  });
  await new Promise(setImmediate);
  return {
    ids: [...grid.innerHTML.matchAll(/data-video-id="([^"]+)"/g)].map((match) => match[1]),
    featured: (grid.innerHTML.match(/explorer-tile-featured/g) || []).length
  };
}

// Cas de production : la deuxième vidéo longue arrive après les dix premiers contenus.
const productionLayout = await renderVideoFeed([...Array(9).fill(true), false, false, true, false, true, false]);
assert.deepEqual(productionLayout.ids, ["video9", "video0", "video1", "video10", "video2", "video3"]);
assert.equal(productionLayout.featured, 2);

// Les Shorts sélectionnés doivent rester visibles même sans deux vidéos longues.
for (const kinds of [[false, ...Array(9).fill(true)], Array(10).fill(true)]) {
  const layout = await renderVideoFeed(kinds);
  assert.equal(layout.ids.length, 6);
  assert.equal(new Set(layout.ids).size, 6);
  assert.ok(layout.ids.includes("video2") && layout.ids.includes("video3"));
}

console.log("Proxy YouTube vérifié : réponses distantes plafonnées et repli hors ligne explicite.");
