// node tools/generate-lexicon-links.mjs [--check]
// Les fiches n'ont besoin que du nombre de notices associées, pas du lexique complet.
import assert from "node:assert/strict";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { runInNewContext } from "node:vm";

const window = {};
for (const name of ["entries", "chronicle-entries"]) {
  runInNewContext(readFileSync(`data/lexique/${name}.js`, "utf8"), { window });
}
const groups = [window.KROSMOZ_LEXICON_ENTRIES, window.KROSMOZ_CHRONICLE_LEXICON_ENTRIES];
const entries = new Map();
const slug = name => name.normalize("NFD").replace(/[\u0300-\u036f]/g, "")
  .toLowerCase().replace(/['’]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
for (const group of groups) {
  const seen = new Set();
  for (const entry of group) {
    const id = entry.id || slug(entry.title);
    assert(!seen.has(id), `Ancre en double dans un catalogue · ${id}`);
    seen.add(id);
    if (!entries.has(id)) entries.set(id, entry);
  }
}

const counts = new Map();
const labels = new Map();
for (const [id, entry] of entries) {
  for (const neighbour of entry.related || []) {
    assert(neighbour !== id && entries.has(neighbour), `${id} → #${neighbour}`);
  }
  for (const [page, label] of Object.entries(entry.links || {})) {
    assert.match(page, /^(personnages|groupes|regions|histoire)\/[a-z0-9-]+$/);
    assert(existsSync(`pages/${page}.html`), `${id} → ${page}`);
    assert(label.trim() && (!labels.has(page) || labels.get(page) === label), page);
    labels.set(page, label);
    counts.set(page, (counts.get(page) || 0) + 1);
  }
}

const file = "scripts/lexicon-linked-pages.js";
const index = Object.fromEntries([...counts].sort(([a], [b]) => a.localeCompare(b, "fr")));
const output = `// Généré par tools/generate-lexicon-links.mjs.\nexport default ${JSON.stringify(index, null, 2)};\n`;
if (process.argv.includes("--check")) {
  assert(readFileSync(file, "utf8").replaceAll("\r\n", "\n") === output, "Relancer node tools/generate-lexicon-links.mjs");
} else {
  writeFileSync(file, output);
}
console.log(`${entries.size} notices, ${counts.size} pages reliées.`);
