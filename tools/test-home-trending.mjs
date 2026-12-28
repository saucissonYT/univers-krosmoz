import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { closeTrending, getTrendingContent, initTrending, recordTrendVisit } from "../lib/trending.mjs";
import { MIN_UNIQUE_VISITORS } from "../lib/trending-config.mjs";

const directory = await mkdtemp(join(tmpdir(), "krosmoz-trends-"));
process.env.TRENDING_DATABASE_DIR = directory;
try {
  await initTrending({ root: fileURLToPath(new URL("../", import.meta.url)) });
  const home = async () => {
    const { items } = await getTrendingContent({ limit: 5 });
    assert.equal(items.length, 5);
    assert.equal(new Set(items.map(item => item.image.split("?")[0])).size, 5);
    assert.equal(new Set(items.map(item => item.key.replace(/-biographie$/, ""))).size, 5);
    return items;
  };
  await home();
  const paths = [
    "media/arbre-affinites", "chronologies/chronologie-historique",
    "chronologies/chronologie-oeuvres", "chronologies/oeuvres",
    "histoire/histoire-krosmoz", "groupes/bellaphones", "groupes/bellaphones-biographie",
    "personnages/canelle-sheran-sharm", "regions/monde-des-douze"
  ];
  for (const [index, path] of paths.entries()) {
    for (let i = 0; i < MIN_UNIQUE_VISITORS + paths.length - index; i++) {
      assert.ok(recordTrendVisit("pages/" + path, "visitor-" + i), path);
    }
  }
  const items = await home();
  assert.deepEqual(items.map(item => item.category), ["media", "chronologie", "histoire", "personnage", "region"]);
  assert.ok(items.every(item => !item.fallback));
  const filtered = await getTrendingContent({ limit: 5, category: "chronologie" });
  assert.equal(filtered.items.filter(item => !item.fallback).length, 3);
  console.log(items.map(item => item.title).join(" / "));
} finally {
  await closeTrending();
  await rm(directory, { recursive: true, force: true });
}
