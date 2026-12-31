import assert from "node:assert/strict";
import { mkdtemp, mkdir, writeFile, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import vm from "node:vm";
import { initializeLatestFiches, scanLatestFiches } from "../lib/server/latest-fiches.mjs";
import { fileURLToPath } from "node:url";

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

  // Une chronique reste un récit de la fiche, pas une nouveauté de l'accueil.
  await mkdir(join(root, "data/chroniques/recits"), { recursive: true });
  await writeFile(join(root, "data/chroniques/recits/une-chronique.html"), "<p>Une nouvelle histoire.</p>", "utf8");
  await page("ancien", '<h1>Ancien corrigé</h1><template id="chronique-une-chronique"><h1>Une chronique</h1><p>Une nouvelle histoire.</p></template>');
  const withChronicle = await scan(new Date("2026-11-19T09:00:00Z"));
  assert.deepEqual(withChronicle.map((item) => item.url), items.map((item) => item.url), "Ajouter une chronique ne crée pas de nouveauté");
  assert.equal(withChronicle.find((item) => item.url === oldUrl).addedAt, baseline[oldUrl], "Ajouter une chronique ne rajeunit pas la fiche du personnage");
  assert.equal(withChronicle.find((item) => item.url === oldUrl).title, "Ancien corrigé");

  await rm(join(root, "pages/personnages/nouveau.html"));
  assert.equal((await scan()).length, 1, "Retirer les pages supprimées");
  await page("nouveau", "<h1>Restauré</h1>");
  assert.equal((await scan(new Date("2026-11-19T10:00:00Z")))[0].addedAt, now.toISOString());
  for (let index = 0; index < 7; index++) await page(`lot-${index}`, `<h1>Lot ${index}</h1>`);
  items = await scan(new Date("2026-11-20T10:00:00Z"));
  assert.equal(items.length, 5);
  assert.deepEqual(items.map((item) => item.title), ["Lot 0", "Lot 1", "Lot 2", "Lot 3", "Lot 4"]);

  // Les exclusions ne vident pas la liste ; l'ordre éditorial ne départage que les dates identiques.
  const preferences = {
    excludedUrls: ["/pages/personnages/lot-0", "/pages/personnages/lot-1"],
    sameDateOrder: [oldUrl, "/pages/personnages/lot-6", "/pages/personnages/lot-5"]
  };
  items = await initializeLatestFiches({ root, database, baseline, preferences, now });
  assert.deepEqual(items.map((item) => item.title), ["Lot 6", "Lot 5", "Lot 2", "Lot 3", "Lot 4"]);
  const restored = await initializeLatestFiches({ root, database, baseline, preferences: {}, now });
  assert.equal(restored[0].url, "/pages/personnages/lot-0");
  assert.equal(restored[0].addedAt, "2026-11-20T10:00:00.000Z", "Réafficher sans changer la date d'ajout");
  await page("future", "<h1>Publication future</h1>");
  items = await initializeLatestFiches({ root, database, baseline, preferences, now: new Date("2026-11-21T10:00:00Z") });
  assert.equal(items[0].url, "/pages/personnages/future", "Les futures publications passent devant la sélection éditoriale");
  const allUrls = database.prepare("SELECT url FROM latest_fiches").all().map((row) => row.url);
  assert.deepEqual(await initializeLatestFiches({ root, database, baseline, preferences: { excludedUrls: allUrls }, now }), []);

  // La sélection éditoriale reste visible avec les nouvelles publications.
  const configured = JSON.parse(await readFile(new URL("../lib/server/latest-fiches-preferences.json", import.meta.url), "utf8"));
  const projectItems = await scanLatestFiches(fileURLToPath(new URL("../", import.meta.url)));
  const excluded = new Set(configured.excludedUrls);
  const visibleUrls = new Set(projectItems.filter(item => !excluded.has(item.url)).map(item => item.url));
  for (const url of configured.sameDateOrder) {
    assert.ok(visibleUrls.has(url), `Fiche publiée visible : ${url}`);
  }
  for (const url of [
    "/pages/personnages/blair", "/pages/groupes/trepasseurs",
    "/pages/personnages/manitou-zoth", "/pages/personnages/silas",
    "/pages/histoire/boufbowl", "/pages/histoire/wakfu-les-larmes-de-sang",
    "/pages/groupes/flaqueux", "/pages/groupes/flaqueux-biographie"
  ]) {
    assert.ok(projectItems.some(item => item.url === url), `Fiche conservée : ${url}`);
    assert.ok(!visibleUrls.has(url), `Fiche exclue des nouveautés : ${url}`);
  }
  assert.ok(!visibleUrls.has("/pages/groupes/trepasseurs-biographie"), "La biographie ne doit pas doubler la fiche des Trépasseurs");
  for (const url of configured.excludedUrls.filter(url => url.startsWith("/pages/personnages/")).slice(0, 3)) await page(url.split("/").at(-1), "<h1>Petite mise à jour</h1>");
  for (const url of configured.sameDateOrder) await page(url.split("/").at(-1), `<h1>${url.split("/").at(-1)}</h1>`);
  const configuredItems = await scan(new Date("2026-11-22T10:00:00Z"));
  const sheranSharm = ["welsh", "shedar", "annette", "canelle", "zabel"]
    .map(name => `/pages/personnages/${name}-sheran-sharm`);
  assert.deepEqual(configuredItems.map(item => item.url), sheranSharm);
  await page("manitou-zoth", "<h1>Manitou Zoth</h1>");
  assert.deepEqual((await scan(new Date("2026-12-23T10:00:00Z"))).map(item => item.url), sheranSharm,
    "Le lot de décembre ne remplace pas la sélection Welsh & Shedar");
  await page("apres-mise-a-jour", "<h1>Prochaine fiche</h1>");
  assert.deepEqual((await scan(new Date("2026-12-24T10:00:00Z"))).map(item => item.url),
    ["/pages/personnages/apres-mise-a-jour", ...sheranSharm.slice(0, 4)], "La sélection évolue à la publication suivante");

  // Les fiches courtes et leurs récits peuvent être publiés au même instant.
  // Un personnage distinct peut avoir la même illustration que son groupe.
  const odessa = "/pages/groupes/royaume-odessa";
  const region = "/pages/regions/archipel";
  const iz = "/pages/personnages/iz";
  const solo = "/pages/groupes/sans-resume-biographie";
  for (const directory of ["groupes", "regions"]) await mkdir(join(root, "pages", directory));
  for (const url of [odessa, region, iz, solo, odessa + "-biographie", region + "-biographie"]) {
    const title = url.startsWith(odessa) ? "Royaume d’Odessa" : url.split("/").at(-1);
    await writeFile(join(root, url + ".html"), `<h1>${title}</h1><meta property="og:image" content="/assets/iz.webp">`);
  }
  const dated = new Date("2026-12-25T10:00:00Z");
  const latest = date => initializeLatestFiches({ root, database, baseline, preferences: {}, now: date });
  const selection = await latest(dated);
  assert.deepEqual(selection.map(item => item.url), [
    odessa, solo, iz, region, "/pages/personnages/apres-mise-a-jour"
  ], "Garder les résumés, la biographie seule et le personnage, puis compléter les cinq places");

  // Un récit retiré des nouveautés reste daté et accessible dans le catalogue.
  const bio = odessa + "-biographie";
  assert.ok((await scanLatestFiches(root)).some(item => item.url === bio));
  await rm(join(root, odessa + ".html"));
  const withoutSummary = await latest(new Date("2026-12-26T10:00:00Z"));
  assert.equal(withoutSummary.find(item => item.url === bio)?.addedAt, dated.toISOString(),
    "La biographie redevient éligible avec sa date de publication initiale");

  // Exécuter le script navigateur réel sans serveur ni navigateur.
  const source = await readFile(new URL("../scripts/latest-fiches.js", import.meta.url), "utf8");
  const element = () => ({
    children: [], style: { setProperty() {} },
    append(...children) { this.children.push(...children); },
    replaceChildren(...children) { this.children = children; },
    attributes: new Map(),
    setAttribute(name, value) { this.attributes.set(name, value); },
    removeAttribute(name) { this.attributes.delete(name); }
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
    assert.ok(!grid.attributes.has("aria-busy"), "Grille sortie de l'état de chargement");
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
  console.log("Nouveautés : détection, persistance, exclusions, priorité à date égale et affichage validés.");
} finally {
  database.close();
  // Seul le répertoire temporaire explicitement créé pour ce test est supprimé.
  await rm(root, { recursive: true, force: true });
}
