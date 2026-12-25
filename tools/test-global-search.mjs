import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { getArtefactEntries } from "./search-artefacts.mjs";
import { workCanonicalPath } from "../lib/server/work-seo.mjs";
import { checkSearchCoverage } from "./check-search-coverage.mjs";

const read = path => readFileSync(new URL("../" + path, import.meta.url), "utf8");
const common = read("scripts/site-common.js");
const helperSource = common.slice(common.indexOf("  const sharedNormalize ="), common.indexOf("  window.KROSMOZ.helpers ="));
const document = {
  createElement(tag) {
    return {
      tag, dataset: {}, children: [],
      get childElementCount() { return this.children.filter(node => typeof node !== "string").length; },
      get textContent() { return this.children.map(node => typeof node === "string" ? node : node.textContent).join(""); },
      set textContent(text) { this.children = [text]; },
      append(...nodes) { this.children.push(...nodes); },
      replaceChildren(...nodes) { this.children = nodes; }
    };
  }
};
const helpersForPage = (sessionStorage, hash = "") => vm.runInNewContext(
  helperSource + "({ normalizeSearch: sharedNormalizeSearch, highlightSearch, selectSearchTarget, registerSearchTarget });",
  { document, window: { sessionStorage, location: { hash } } }
);
const { normalizeSearch, highlightSearch } = helpersForPage();
const root = "https://example.test/";
const context = vm.createContext({
  URL,
  window: {
    location: { href: root },
    KROSMOZ: { helpers: {
      normalizeSearch, highlightSearch,
      loadCharacterIndex: async () => JSON.parse(read("data/personnages/character-links.json"))
    } }
  },
  document
});
for (const path of ["data/search/search-data.js", "data/lexique/entries.js", "data/lexique/chronicle-entries.js"]) {
  vm.runInContext(read(path), context);
}

// Exercer le rendu de la loupe avec les vrais catalogues, sans démarrer le site.
const script = read("scripts/global-search.js");
const api = vm.runInContext(script.slice(0, script.indexOf("  const mountGlobalSearch ="))
  + "return { loadIndex, renderResults, buildPublicationEntries, resultSummary }; }());", context);
const entries = await api.loadIndex();
function search(query) {
  const container = { replaceChildren(...nodes) { this.children = nodes; }, append(node) { this.children.push(node); } };
  api.renderResults(container, entries, query);
  return container.children.map(link => {
    assert.equal(link.tag, "a", query);
    const text = tag => link.children.find(node => node.tag === tag)?.textContent;
    assert.ok(text("small"), `Rubrique manquante pour ${text("strong")}`);
    const target = link.dataset.searchSection && {
      section: link.dataset.searchSection, title: link.dataset.searchTitle,
      hash: new URL(link.href).hash, variety: link.dataset.searchVariety, videoId: link.dataset.searchVideoId
    };
    const marks = link.children.find(node => node.tag === "span")?.children.filter(node => node.tag === "mark").map(node => node.textContent) || [];
    return { title: text("strong"), section: text("small"), href: link.href, summary: text("span"), marks, target,
      newTab: link.target === "_blank" && link.rel === "noopener noreferrer" };
  });
}

for (const [query, title, section, path] of [
  ["Yugo", "Yugo", "Personnage", "pages/personnages/yugo"],
  ["Frigost", "Frigost", "Région", "pages/regions/frigost"],
  ["Adamaï", "Adamaï", "Personnage", "pages/personnages/adamai"],
  ["Adamai", "Adamaï", "Personnage", "pages/personnages/adamai"],
  ["Dragoune Dorée", "Dragoune Dorée", "Bestiaire · Créatures", "bestiaire/dragoune-doree"],
  ["Dragoune Doree", "Dragoune Dorée", "Bestiaire · Créatures", "bestiaire/dragoune-doree"],
  ["Kimbo", "Kimbo", "Bestiaire · Boss", "bestiaire/kimbo"],
  ["Milivar", "Milivar", "Almanax · Mérydes", "almanax"],
  ["Dofus Emeraude", "Dofus Émeraude", "Lexique · Objets", "pages/lexique?q=Dofus%20%C3%89meraude#dofus-emeraude"],
  ["Crocabulia", "Crocabulia", "Lexique · Monstres", "pages/lexique?q=Crocabulia#crocabulia"]
]) {
  const [first] = search(query);
  assert.equal(first.title, title, query);
  assert.equal(first.section, section, query);
  assert.equal(first.href, root + path, query);
  console.log(`${query} → ${first.title} (${first.section})`);
}

const partial = search("dofus emer");
const dragon = partial.find(result => result.title === "Aerafal");
assert.equal(dragon.summary, "Dragon lié au Dofus Émeraude");
assert.deepEqual(dragon.marks, ["Dofus", "Émer"]);
assert.deepEqual(partial[0].marks.slice(0, 2), ["Dofus", "Émer"]);
assert.deepEqual(search("Dofus Émeraude").find(result => result.title === "Aerafal").marks, ["Dofus", "Émeraude"]);
assert.ok(partial.find(result => result.title === "Shedar Sheran Sharm").marks.includes("Émer"), "Correspondance dans les mots-clés");
assert.match(search("auguste").find(result => result.title === "August").summary, /Autre nom · Auguste/);
assert.match(partial.find(result => result.title === "Aconit").summary, /Fiche liée · DOFUS/);

// Vérifier les correspondances invisibles dans la présentation par défaut,
// indépendamment de la limite de 24 résultats de la loupe.
let checked = 0;
for (const entry of entries) {
  const visible = normalizeSearch([entry.title, entry.type, entry.summary].join(" "));
  const hidden = [...new Set(entry.searchText.split(/[^\p{L}\p{M}\p{N}-]+/u)
    .filter(term => term.length >= 3 && !visible.includes(term)))];
  for (const term of hidden) {
    const span = document.createElement("span");
    highlightSearch(span, api.resultSummary(entry, [term]), [term]);
    assert.ok(span.children.some(node => node.tag === "mark" && normalizeSearch(node.textContent) === term),
      `${entry.title} - correspondance masquée pour ${term}`);
    checked++;
  }
  if (hidden.length > 1) {
    const terms = [hidden[0], hidden.at(-1)];
    const summary = normalizeSearch(api.resultSummary(entry, terms));
    assert.ok(terms.every(term => summary.includes(term)), `${entry.title} - ${terms.join(" ")}`);
  }
}
console.log(`${checked} correspondances vérifiées sur un catalogue de ${entries.length} entrées.`);

const description = document.createElement("p");
const original = "L’île de l’Émeraude et <em>Émeraude</em>";
highlightSearch(description, original, ["lile", "emer"]);
assert.equal(description.textContent, original);
assert.deepEqual(description.children.filter(node => node.tag).map(node => node.textContent), ["L’île", "Émer", "Émer"]);
highlightSearch(description, description.textContent, [""]);
assert.equal(description.childElementCount, 0);
assert.equal(description.textContent, original);

const longText = "Un passage très long. ".repeat(14) + "Le mot introuvableailleurs est à la fin.";
entries.push({ title: "Extrait", type: "Page", href: root, summary: longText, normalizedTitle: "extrait", searchText: normalizeSearch(longText) });
const [excerpt] = search("introuvableailleurs");
assert.deepEqual(excerpt.marks, ["introuvableailleurs"]);
assert.ok(excerpt.summary.startsWith("…"));
entries.pop();

const milivar = search("Milivar").filter(result => result.title === "Milivar");
assert.equal(milivar.length, 1);
assert.match(milivar[0].summary, /24 Descendre/);
// Certains mois sont déduits du protecteur et certains titres contiennent des entités HTML.
assert.match(search("Wish")[0].summary, /17 Martalo/);
assert.match(search("Orreip")[0].summary, /15 Fraouctor/);
assert(search("Roses Demoniaques").some(result => result.title === "Roses Démoniaques" && result.href === root + "bestiaire/roses-demoniaques"));
assert(search("Crocabulia").some(result => result.href === root + "bestiaire/crocabulia"));
assert(search("Crocabulia").some(result => result.title === "Crocoburio"));
assert(search("Dofus Emeraude").some(result => result.section === "Livre-jeu"));
const tofu = search("Tofu").slice(0, 3);
assert(tofu.some(result => result.title === "Tofu" && result.href === root + "bestiaire/tofu"));
assert(tofu.some(result => result.title === "La Confrérie du Tofu" && result.section === "Groupe"));
console.log("Tofu → " + tofu.map(result => `${result.title} (${result.section})`).join(", "));

// Chaque nouveau document a son propre gestionnaire et partage le stockage de l'onglet.
const storage = new Map();
const session = {
  getItem: key => storage.get(key),
  setItem: (key, value) => storage.set(key, value),
  removeItem: key => storage.delete(key)
};
assert.equal(search("Crocabulia")[0].target, undefined, "Le lexique conserve sa navigation habituelle");
for (const [section, first, next] of [
  ["bestiaire", "Dragoune Dorée", "Kimbo"],
  ["bestiaire", "Crocabulia", "Tofu"],
  ["almanax", "Milivar", "Wish"]
]) {
  const target = title => search(title).find(row => row.target?.section === section && row.title === title).target;
  const initial = target(first);
  const opened = [];
  const open = ({ title }) => opened.push(title);
  assert.equal(helpersForPage(session).selectSearchTarget(initial), false);
  const page = helpersForPage(session, initial.hash);
  page.registerSearchTarget(section, open);
  assert.deepEqual(opened, [first]);
  assert.equal(storage.size, 0);
  assert.equal(page.selectSearchTarget(target(next)), true);
  helpersForPage(session, initial.hash).registerSearchTarget(section, open);
  assert.deepEqual(opened, [first, next], "Aucune réouverture au rechargement");
}
assert.equal(helpersForPage().selectSearchTarget(search("Milivar")[0].target), false, "Lien utilisable sans stockage");
console.log("Passage entre pages, sélection sur place et consommation unique vérifiés.");

// Les fiches qui ont déjà une adresse doivent conserver un lien ordinaire, même
// quand seul le paramètre de l’œuvre ou de la chronique change sur la page.
const works = JSON.parse(read("lib/server/works-seo.json"));
const chronicles = JSON.parse(read("data/chroniques/index-public.json"));
for (const [label, catalogue] of [
  ["artefacts", getArtefactEntries()],
  ["œuvres", works.map(({ title, slug }) => ({ title, href: workCanonicalPath(slug) }))],
  ["chroniques", chronicles]
]) {
  for (const { title, href } of catalogue) {
    const links = search(title).filter(row => row.href === new URL(href, root).href);
    assert.equal(links.length, 1, `${title} → ${href}`);
    assert.equal(links[0].title, title);
    assert.equal(links[0].target, undefined);
  }
  console.log(`Recherche et liens directs vérifiés pour ${catalogue.length} ${label}.`);
}

const bestiary = context.window.KROSMOZ_SEARCH_SECTIONS.filter(group => group.type.startsWith("Bestiaire - "));
const cards = bestiary.filter(group => group.type !== "Bestiaire - Variété").flatMap(group => group.entries);
const paths = new Map(cards.map(({ title, href }) => [title, href]));
assert.equal(paths.size, cards.length);
for (const { title, href } of cards) {
  assert.match(href, /^bestiaire\/[a-z0-9]+(?:-[a-z0-9]+)*$/);
  assert(search(title).some(row => row.title === title && row.href === root + href), title);
}
console.log(`${cards.length} liens directs du bestiaire vérifiés.`);

const varieties = bestiary.find(group => group.type === "Bestiaire - Variété").entries;
const sourcePage = helpersForPage(session);
const bestiaryPage = helpersForPage(session);
for (const { title, family } of varieties) {
  const result = search(title).find(row => row.title === title && row.target?.title === family);
  assert.equal(result?.href, root + paths.get(family), title);
  const opened = [];
  assert.equal(sourcePage.selectSearchTarget(result.target), false);
  bestiaryPage.registerSearchTarget("bestiaire", ({ title, variety }) => opened.push([title, variety]));
  assert.equal(bestiaryPage.selectSearchTarget(result.target), true);
  assert.deepEqual(opened, [[family, title], [family, title]], title);
  assert.equal(storage.size, 0);
}
console.log(`${varieties.length} variétés retrouvées avec leur famille, en navigation et sur place.`);

checkSearchCoverage(entries, search);

// Exercer le vrai lecteur avec une grille vide. Ces vidéos ne sont plus dans le flux.
function videoPage(hash = "") {
  const helpers = helpersForPage(session, hash);
  const grid = { classList: { contains: name => name === "explorer-grid-videos" }, addEventListener() {}, setAttribute() {} };
  const frame = {};
  const modal = { hidden: true, querySelector: () => ({ focus() {} }), addEventListener() {} };
  const elements = { "[data-explorer-videos-grid]": grid, "[data-video-modal]": modal, "[data-video-modal-frame]": frame };
  vm.runInNewContext(read("scripts/explorer-videos.js"), {
    window: { KROSMOZ: { helpers }, matchMedia: () => ({ matches: true }) },
    document: { querySelector: selector => elements[selector], addEventListener() {}, body: { classList: { add() {} } } },
    fetch: async () => ({ ok: false })
  });
  return { helpers, frame, modal };
}
function checkPublications(publications) {
  entries.push(...api.buildPublicationEntries(publications));
  const onHome = videoPage();
  for (const item of publications) {
    const matches = search(item.title);
    if (item.kind === "article" || item.href) {
      assert.ok(matches.some(link => link.href === new URL(item.href).href && link.newTab && !link.target), item.title);
      continue;
    }
    const link = matches.find(link => link.target?.videoId === item.id);
    assert.equal(link?.href, root + "#videos", item.title);
    assert.ok(link.section.startsWith(item.kind === "short" ? "Short" : "Vidéo"));
    assert.equal(helpersForPage(session).selectSearchTarget(link.target), false);
    const page = videoPage(link.target.hash);
    const verify = ({ frame, modal }) => {
      assert.equal(modal.hidden, false);
      assert.ok(frame.innerHTML.includes("https://www.youtube.com/embed/" + item.id + "?"), item.title);
      frame.innerHTML = "";
      modal.hidden = true;
    };
    verify(page);
    for (const current of [page, onHome]) {
      assert.equal(current.helpers.selectSearchTarget(link.target), true);
      verify(current);
    }
    assert.equal(storage.size, 0);
    assert.equal(videoPage(link.target.hash).modal.hidden, true, "Pas de réouverture au rechargement");
  }
}
const publications = [
  { kind: "video", title: "L’île de Moon", source: "Zaki Wakfu", text: "Le masque légendaire", id: "VideoId0001" },
  { kind: "short", title: "L’île de Moon", source: "Zaki Wakfu", id: "ShortId0001" },
  { kind: "video", title: "Vidéo externe", source: "YouTube", id: "VideoId0002", href: "https://www.youtube.com/watch?v=VideoId0002" },
  { kind: "article", title: "Festival des îles", text: "Rendez-vous à Sufokia", source: "DOFUS", href: "https://www.dofus.com/fr/news/123" }
];
checkPublications(publications);
assert.equal(search("zaki masque legendaire")[0].target.videoId, "VideoId0001");
assert.equal(search("short lile de moon")[0].target.videoId, "ShortId0001");
const article = publications.find(item => item.kind === "article");
assert.equal(search("article dofus sufokia")[0].href, article.href);
assert.ok(search("DOFUS").some(result => result.href === article.href), "Source visible parmi les 24 résultats");
assert.equal(api.buildPublicationEntries([{ ...publications[0], id: "invalide" },
  { ...article, href: "javascript:alert(0)" }]).length, 0);
console.log("Recherche par titre, résumé et source, lecteur intégré et articles en nouvel onglet vérifiés.");
