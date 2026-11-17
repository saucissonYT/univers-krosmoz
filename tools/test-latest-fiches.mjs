import assert from "node:assert/strict";
import { mkdtemp, mkdir, writeFile, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import vm from "node:vm";
import { initializeLatestFiches } from "../lib/server/latest-fiches.mjs";

let Database;
try { ({ default: Database } = await import("better-sqlite3")); }
catch { ({ DatabaseSync: Database } = await import("node:sqlite")); }
const root = await mkdtemp(join(tmpdir(), "krosmoz-latest-"));
const databaseFile = join(root, "test.sqlite");
let database = new Database(databaseFile);
const oldUrl = "/pages/personnages/ancien";
const baseline = { [oldUrl]: "2026-09-01T00:00:00.000Z" };
const now = new Date("2026-11-17T10:00:00Z");
const page = (slug, html) => writeFile(join(root, "pages/personnages", `${slug}.html`), html, "utf8");
const scan = (date = now) => initializeLatestFiches({ root, database, baseline, now: date });

try {
  await mkdir(join(root, "pages/personnages"), { recursive: true });
  await page("ancien", '<h1>Ancien</h1><meta property="og:image" content="https://univers-krosmoz.fr/assets/ancien.webp">');
  await page("personnages", "<h1>Index des personnages</h1>");
  await page("index", "<h1>Index</h1>");
  await page("cache", '<meta content="noindex, follow" name="robots"><h1>Caché</h1>');
  await page("redirection", '<meta http-equiv="refresh" content="0; url=/"><h1>Ancienne adresse</h1>');
  await page("incomplet", "<title>Sans contenu</title>");
  await mkdir(join(root, "pages/contact"));
  await writeFile(join(root, "pages/contact/contact.html"), "<h1>Contact</h1>", "utf8");
  let items = await scan();
  assert.equal(items.length, 1, "Exclure les index, pages techniques et non publiables");
  assert.equal(items[0].addedAt, baseline[oldUrl]);
  assert.equal(items[0].image, "/assets/ancien.webp");

  // Une vraie nouvelle page sans inscription au catalogue de recherche apparaît.
  await page("nouveau", '<meta content="../../assets/nouveau.webp" property="og:image"><h1>Éliotrope <span>&amp; &#233; &#xE0;</span></h1>');
  items = await scan();
  assert.equal(items[0].url, "/pages/personnages/nouveau");
  assert.equal(items[0].title, "Éliotrope & é à");
  assert.equal(items[0].image, "/assets/nouveau.webp");
  assert.equal(items[0].addedAt, now.toISOString());

  // Redémarrage avec la même base : une retouche ne rajeunit pas la fiche.
  database.close();
  database = new Database(databaseFile);
  await page("ancien", '<h1>Ancien corrigé</h1><meta property="og:image" content="http://[invalide">');
  items = await scan(new Date("2026-11-18T10:00:00Z"));
  assert.equal(items[0].addedAt, now.toISOString());
  assert.equal(items[1].title, "Ancien corrigé");
  assert.equal(items[1].addedAt, baseline[oldUrl]);
  assert.equal(items[1].image, "/assets/logo-krosmoz.webp");

  await rm(join(root, "pages/personnages/nouveau.html"));
  assert.equal((await scan()).length, 1, "Retirer les pages supprimées");
  await page("nouveau", "<h1>Restauré</h1>");
  assert.equal((await scan(new Date("2026-11-19T10:00:00Z")))[0].addedAt, now.toISOString());
  for (let index = 0; index < 7; index++) await page(`lot-${index}`, `<h1>Lot ${index}</h1>`);
  items = await scan(new Date("2026-11-20T10:00:00Z"));
  assert.equal(items.length, 5);
  assert.deepEqual(items.map((item) => item.title), ["Lot 0", "Lot 1", "Lot 2", "Lot 3", "Lot 4"]);

  // Exécuter le script navigateur réel sans serveur ni navigateur.
  const source = await readFile(new URL("../scripts/latest-fiches.js", import.meta.url), "utf8");
  const element = () => ({
    children: [], style: { setProperty() {} },
    append(...children) { this.children.push(...children); },
    replaceChildren(...children) { this.children = children; },
    setAttribute() {}
  });
  async function render(fetch) {
    const section = {};
    const grid = Object.assign(element(), { dataset: { limit: "5" }, closest: () => section });
    let init;
    vm.runInNewContext(source, {
      window: {}, AbortSignal, fetch,
      document: {
        readyState: "loading", createElement: element,
        querySelectorAll: () => [grid],
        addEventListener: (_event, callback) => { init = callback; }
      }
    });
    await init();
    return { section, grid };
  }
  const rendered = await render(async (url) => {
    assert.equal(url, "/api/latest-fiches");
    return { ok: true, json: async () => ({ items }) };
  });
  assert.equal(rendered.section.hidden, false);
  assert.equal(rendered.grid.children[0].children.length, 4);
  assert.equal(rendered.grid.children[1].href, items[0].url);
  for (const fetch of [
    async () => { throw new Error("Réseau indisponible"); },
    async () => ({ ok: false }),
    async () => ({ ok: true, json: async () => ({ items: [] }) }),
    async () => ({ ok: true, json: async () => ({}) })
  ]) assert.equal((await render(fetch)).section.hidden, true);
  console.log("Nouveautés : détection, persistance, modifications, suppressions, tri et affichage validés.");
} finally {
  database.close();
  // Seul le répertoire temporaire explicitement créé pour ce test est supprimé.
  await rm(root, { recursive: true, force: true });
}
