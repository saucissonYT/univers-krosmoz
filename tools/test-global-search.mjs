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
      setAttribute(name, value) { this[name] = value; },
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
  + "return { loadIndex, renderResults, buildPublicationEntries, resultSummary, normalize }; }());", context);
const entries = await api.loadIndex();
function search(query) {
  const container = { replaceChildren(...nodes) { this.children = nodes; }, append(node) { this.children.push(node); } };
  api.renderResults(container, entries, query);
  return container.children.map(link => {
    assert.equal(link.tag, "a", query);
    const text = tag => link.children.find(node => node.tag === tag)?.textContent;
    const related = link.className.includes("krosmoz-search-related");
    assert.ok(related || text("small"), `Rubrique manquante pour ${text("strong")}`);
    const target = link.dataset.searchSection && {
      section: link.dataset.searchSection, title: link.dataset.searchTitle,
      hash: new URL(link.href).hash, variety: link.dataset.searchVariety, videoId: link.dataset.searchVideoId
    };
    const marks = link.children.find(node => node.tag === "span")?.children.filter(node => node.tag === "mark").map(node => node.textContent) || [];
    return { title: related ? link["aria-label"].split(" · ")[0] : text("strong"),
      section: related ? link.textContent : text("small"), related, href: link.href, summary: text("span"), marks, target,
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
  ["Dofus Emeraude", "Le Dofus Émeraude", "Artefact · Relique", "artefacts/dofus-emeraude"],
  ["Le Dofus Émeraude", "Le Dofus Émeraude", "Artefact · Relique", "artefacts/dofus-emeraude"],
  ["Crocabulia", "Crocabulia", "Bestiaire · Boss", "bestiaire/crocabulia"],
  ["scarabosse dore", "Scarabosse Doré", "Bestiaire · Boss", "bestiaire/scarabosse-dore"]
]) {
  const [first] = search(query);
  assert.equal(first.title, title, query);
  assert.equal(first.section, section, query);
  assert.equal(first.href, root + path, query);
  console.log(`${query} → ${first.title} (${first.section})`);
}

const yugo = search("Yugo")[0];
assert.match(yugo.summary, /Confrérie du Tofu/);
assert.ok(!entries.some(entry => entry.type === "Personnage" && entry.searchText.includes("liens avec lhistoire de dofus, wakfu et waven")));
assert.ok(!entries.find(entry => entry.title === "Aerafal" && entry.type === "Personnage").searchText.includes("waven"));
const waven = search("Waven");
assert.match(waven[0].summary, /WAVEN ouvre/);
assert.ok(waven.findIndex(result => result.title === "La Grande Vague") >= 0);
assert.ok(waven.findIndex(result => result.title === "La Grande Vague") < waven.findIndex(result => result.title === "Adamaï"));
for (const query of ["Crâ", "cra"]) {
  const archers = search(query);
  assert.equal(archers[0].title, "Crâ");
  assert.ok(archers.some(result => result.title === "Les Crâs"));
  assert.ok(!archers.some(result => ["Crail", "Crapauds"].includes(result.title)));
}
assert.equal(search("crai")[0].title, "Crail");
for (const name of ["Bouftou", "Tofu", "Abraknyde", "Bwork"]) {
  assert.equal(search(name)[0].section, "Bestiaire · Monstres");
}
assert.match(search("Bouftou").find(row => row.section === "Lexique · Monstres").summary, /^Créature ovine.*viande\.$/);
for (const query of ["bouftou roy", "abraknyde anc", "scarabosse dore"]) {
  const [boss, ...others] = search(query);
  assert.equal(boss.section, "Bestiaire · Boss");
  const sameTitle = others.filter(row => row.title === boss.title);
  assert.ok(sameTitle.every(row => row.related));
  assert.ok(sameTitle.some(row => row.section === "Lexique"));
  assert.ok(sameTitle.some(row => row.target?.variety === boss.title));
}
const planet = search("La Planète Eliatrope").filter(result => result.title === "La Planète Eliatrope");
assert.equal(planet.length, 2);
assert.notEqual(planet[0].summary, planet[1].summary);
assert.match(planet[0].summary, /Monde des Douze\.$/);

for (const [query, name] of [
  ["confrerie du tof", "La Confrérie du Tofu"],
  ["Confrérie du Tofu", "La Confrérie du Tofu"],
  ["fratrie des oubl", "La Fratrie des Oubliés"],
  ["Fratrie des Oubliés", "La Fratrie des Oubliés"]
]) {
  const results = search(query);
  assert.equal(results[0].title, name);
  assert.equal(results[0].section, "Groupe");
  assert.ok(results.some(result => result.section.startsWith("Lexique")));
}
for (const query of ["Nécromonde", "La Planète Eliatrope"]) {
  const regions = search(query).filter(result => result.title === "Nécromonde");
  const bio = regions.find(result => result.section === "Région · Biographie");
  assert.match(bio.summary, /six Dofus/);
  assert.notEqual(bio.summary, regions.find(result => result.section === "Région").summary);
}

for (const title of ["Goultard Bazar", "Les Shushus de Rushu", "Islands of Wakfu"]) {
  const rows = search(title).filter(row => row.title === title);
  assert.equal(rows.filter(row => !row.related).length, 1);
  assert.ok(rows.some(row => row.related && row.section === "Lecture" && row.href.includes("/pages/histoire/")));
}
assert.match(search("lecture goultard bazar")[0].summary, /Cinq récits/);
assert.ok(!entries.some(entry => entry.type === "Lecture" && entry.summary.startsWith("Accéder à la fiche")));
for (const query of ["naissance de brak", "Naissance de Brâkmar"]) {
  const rows = search(query);
  assert.equal(rows[0].title, "Naissance de Brâkmar");
  assert.ok(!rows.some(row => /Abraknyde Ancestral|Cornelia Granpa/.test(row.title)));
}
assert.match(search("Naissance de Bolgrot")[0].summary, /éclot/);
assert.match(search("Chute de Bolgrot")[0].summary, /combat fatal/);

for (const [title, ...variants] of [
  ["Tristepin de Percedal", "tristepn", "tristepn de percedal", "trist perc", "percedal tristepin"],
  ["Bouftou Royal", "bouftuo royal", "bouf roy", "royal bouftou"],
  ["Dofus Émeraude", "dofus emeraudee", "dofus emer", "emeraude dofus", "emer dofus"],
  ["Confrérie du Tofu", "confrerie du toffu", "confr tof", "tofu confrerie"],
  ["Château du Comte Harebourg", "chateau du comte hareburg", "chat hareb", "harebourg comte chateau"],
  ["Naissance de Brâkmar", "naissnace de brakmar", "naissance de brak", "brakmar naissance", "brak naissance"]
]) {
  const [expected] = search(title);
  for (const variant of variants) {
    const [first] = search(variant);
    assert.equal(first.href, expected.href, variant);
    assert.equal(first.title, expected.title, variant);
  }
}
assert.deepEqual(search("brak naissance"), search("naissance de brak"));
for (const [title, typo, split] of [
  ["Tristepin de Percedal", "tristepn de percdal", "triste pin de percedal"],
  ["Bouftou Royal", "bouftuo royl", "bouf tou royal"],
  ["Dofus Émeraude", "dofsu emeraudee", "dofus eme raude"],
  ["Confrérie du Tofu", "confrere du toffu", "con fre rie du tofu"],
  ["Château du Comte Harebourg", "chateu du comte hareburg", "chateau du comte hare bourg"],
  ["Naissance de Brâkmar", "naissnace de brakmr", "naissance de brak mar"]
]) {
  const expected = search(title);
  for (const variant of [typo, split, title.replaceAll(" ", ""), "   " + title.replaceAll(" ", "    ") + "   "]) {
    assert.deepEqual(search(variant), expected, variant);
  }
}
assert.equal(search("tristpen")[0].title, "Tristepin de Percedal");
assert.equal(search("frigotsx")[0].title, "Frigost");
assert.equal(search("confrerie dutofu")[0].section, "Groupe");
assert.equal(search("ledofusemeraude")[0].section, "Artefact · Relique");
// Comparer la liste complète pour détecter aussi les changements de classement secondaire.
for (const [title, ...variants] of [
  ["Bouftou Royal", "bouftuoroyal", "royal bouftuo", "royalbouftou", "royalbouftuo"],
  ["Dofus Émeraude", "dofusemeruade", "emeruade dofus", "emeraudedofus", "emeruadedofus"],
  ["Tristepin de Percedal", "tristepnde percedal", "percedal de tristepn", "percedal detristepin", "percedal detristepn"],
  ["La Confrérie du Tofu", "confreriedu toffu", "toffu confrerie", "tofu laconfrerie", "toffu laconfrerie"],
  ["Château du Comte Harebourg", "chateaudu comte hareburg", "hareburg comte chateau", "harebourg chateaudu comte", "hareburg chateaudu comte"],
  ["Naissance de Brâkmar", "naissancede brakmr", "brakmr naissance", "brakmar naissancede", "brakmr naissancede"],
  // Plusieurs fautes dans un seul mot ou réparties entre les mots inversés.
  ["Bouftou Royal", "royalbuftuo", "royalebouftuo", "royalebuftuo", "royale bouftuo"],
  ["Dofus Émeraude", "emruadedofus", "emeruadedofsu", "emruadedofsu", "emeruade dofsu"],
  ["Tristepin de Percedal", "percedaldetristepn", "percedaldetristpn", "percdaldetristepn", "percdaldetristpn", "percdal de tristepn"],
  ["La Confrérie du Tofu", "toffulaconfrerie", "tofulaconfreriiee", "toffulaconfreri", "toffulaconfrri", "toffu confreri", "toffu la confreri"],
  ["Château du Comte Harebourg", "harburg chateaudu comte", "hareburg chateudu comte", "hareburg chateudu comt", "hareburg chateu comte", "hareburg chateu du comte"],
  ["Naissance de Brâkmar", "brakmrnaissancede", "brkmrnaissancede", "brakmrnaissncede", "brkmrnaissncede", "brakmr naissnce", "brakmr naissnce de"],
]) {
  const expected = search(title);
  for (const variant of variants) assert.deepEqual(search(variant), expected, variant);
}
// Mots inversés et collés, avec une fin de mot manquante et jusqu'à deux fautes.
for (const [title, complete, short] of [
  ["Bouftou Royal", "roaylbuoftou", "royalbouf"],
  ["Dofus Émeraude", "emreaduedofus", "emeraudedo"],
  ["Tristepin de Percedal", "percedladetirstepin", "percedaldetriste"],
  ["La Confrérie du Tofu", "toffulacnofrerie", "tofulaconfre"],
  ["Château du Comte Harebourg", "hareburgcomtduchateau", "harebourgcomteduchat"],
  ["Naissance de Brâkmar", "brakmrniassance", "brakmarnaissa"],
]) {
  const expected = search(title);
  for (const variant of [short, complete, complete.slice(0, -1), complete.slice(0, -2), complete.slice(0, -3)]) {
    assert.deepEqual(search(variant), expected, variant);
  }
}
// Deux mots inversés et abrégés, chacun avec une faute, avec ou sans espaces.
for (const [title, ...variants] of [
  ["Bouftou Royal", "ryoa buofto", "ryo buoft", "rooya bufto"],
  ["Dofus Émeraude", "eemraud dfou", "eemrau dfo", "emmeraud dfu"],
  ["Tristepin de Percedal", "preceda tirstepi", "preced tirstep", "peerceda tistepi"],
  ["La Confrérie du Tofu", "tfo cnofreri", "tfo cnofrer", "toof cnfreri", "tfo confreri"],
  ["Château du Comte Harebourg", "hraebour comte cahtea", "hraebou comte cahte", "haarebour comte catea"],
  ["Naissance de Brâkmar", "barkma niassanc", "barkm niassan", "brrakma nissanc"],
]) {
  const expected = search(title);
  for (const variant of variants) {
    assert.deepEqual(search(variant), expected, variant);
    assert.deepEqual(search(variant.replaceAll(" ", "")), expected, variant);
  }
}
// Trois mots tronqués dans l'ordre inverse, avec deux ou trois inversions de lettres.
for (const title of [
  "Château du Comte Harebourg", "Dofus Argenté Scintillant", "Puissante Ceinture Fulgurante",
  "Masque Vaudou Sarbak", "Amalia Sheran Sharm", "Jeune Boufton Céleste",
  "Petit Chacha Blanc", "Guerre Méchasme Eliatrope"
]) {
  const expected = search(title);
  const words = api.normalize(title).split(" ").filter(word => word !== "du").reverse();
  const swap = word => word[0] + word[2] + word[1] + word.slice(3);
  for (const missing of [1, 2]) {
    const prefixes = words.map(word => word.slice(0, -missing));
    const two = prefixes.map((word, i) => i === 1 ? word : swap(word));
    const three = prefixes.map(swap);
    for (const variant of [prefixes.join(""), two.join(""), three.join(""), two.join(" "), three.join(" ")]) {
      assert.deepEqual(search(variant), expected, variant);
    }
  }
}
// Quatre mots, y compris les titres avec un tiret entre la série et le sujet.
for (const [title, reversed] of [
  ["Protecteurs du Sanctuaire des Jardins éternels", "eternels jardins sanctuaire protecteurs"],
  ["Grand Maître du Culte Occulte", "occulte culte maitre grand"],
  ["Le songe qu’il fallut garder", "garder fallut quil songe"],
  ["Bannissement de la Grande Déesse Éliatrope", "eliatrope deesse grande bannissement"],
  ["Dofus Monster - Le Dragon Cochon", "cochon dragon monster dofus"],
  ["Frigost - Château du Comte Harebourg", "harebourg comte chateau frigost"],
]) {
  const links = query => search(query).map(result => result.href);
  const expected = links(title);
  for (const missing of [0, 1, 2]) {
    const words = reversed.split(" ").map(word => word.slice(0, Math.max(3, word.length - missing)));
    for (const errors of [0, 2, 3, 4]) {
      const parts = words.map((word, i) => i < errors ? word[0] + word[2] + word[1] + word.slice(3) : word);
      for (const query of [parts.join(""), parts.join(" ")]) {
        assert.deepEqual(links(query), expected, query);
      }
    }
  }
}
assert.deepEqual(search("roybouft"), search("Bouftou Royal"));
for (const variant of ["percdaldetristp", "percdaldetrsit", "percdaldetrisst"]) {
  assert.deepEqual(search(variant), search("Tristepin de Percedal"), variant);
}
assert.deepEqual(search("emeraude do").map(result => result.href), search("emeraudedo").map(result => result.href));
for (const variant of ["emeraudedof", "emredofsu", "emeruadofsu"]) {
  assert.deepEqual(search(variant), search("Dofus Émeraude"), variant);
}
assert.equal(search("aspirateur")[0].title, "Zhou’tan");
assert.equal(search("souris")[0].title, "Souris Verte");
assert.equal(search("frigo")[0].title, "Frigost");
assert.equal(search("yuog")[0].title, "Yugo");
assert.equal(search("yuggo")[0].title, "Yugo");
for (const [name, ...typos] of [
  ["Nox", "nxo", "noxs"], ["Iop", "ipo", "iob"], ["Ush", "uhs", "usgh"], ["Crâ", "crza"],
  ["Yugo", "ygo", "yuhgo", "yugi"], ["Tofu", "touf", "tfu", "todfu", "tofi"],
  ["Ruel", "rul", "ruiel", "rual"], ["Féca", "fca", "fexca", "feka"],
  ["Qilby", "qiby", "quilby", "qilbi"], ["Kimbo", "kimo", "kimnbo", "kymbo"],
  ["Oropo", "orpo", "orokpo", "orobo"], ["Joris", "jors", "joruis", "jorys"],
  ["Ogrest", "ogret", "ogresd"], ["Amalia", "amlia"], ["Adamaï", "admai", "adamei"],
  ["Goultard", "goultart"]
]) {
  const expected = search(name)[0];
  for (const typo of typos) {
    const first = search(typo)[0];
    assert.equal(first.title, expected.title, typo);
    assert.equal(first.href, expected.href, typo);
  }
}
assert.equal(search("amélia")[0].title, "Amélia Sancœur");
assert.equal(search("iopl")[0].title, "Iop");
const headline = "Packs des Sourciers : ça coule de source";
entries.push({ title: headline, normalizedTitle: normalizeSearch(headline), searchText: normalizeSearch(headline),
  type: "Actualité", href: root });
assert.equal(search("ca")[0].title, headline);
assert.deepEqual(Array.from(api.renderResults(document.createElement("div"), entries, "ca")), ["Crâ"]);
entries.pop();
for (const [query, ...expected] of [
  ["nx", "Nox"], ["ca", "Crâ"], ["ip", "Iop"], ["uh", "Ush Galesh"],
  ["noc", "Nox"], ["car", "Crâ"], ["cre", "Crâ"], ["uch", "Ush Galesh"],
  ["kilby", "Bilby", "Qilby"], ["amélia", "Amalia Sheran Sharm"],
  ["ilby", "Bilby", "Qilby"], ["Mila", "Mica", "Mina"], ["Mia", "Mica", "Mina"],
  ["Crequeleur", "Craqueleur", "Croqueleur"], ["Amilia", "Amalia Sheran Sharm", "Amélia Sancœur"],
  ["Elietropes", "Eliatropes", "Éliotropes"],
  ["vol"], ["moi"], ["XV"], ["Amalia"], ["Mica"], ["Mina"], ["Craqueleur"], ["Croqueleur"],
  ["oui"], ["non"], ["café"], ["si"], ["bol"], ["lampe"], ["craie"], ["duo"], ["due"], ["mûre"]
]) {
  const suggestions = api.renderResults(document.createElement("div"), entries, query);
  assert.deepEqual(Array.from(suggestions || []).sort(), expected, query);
  for (const title of expected) assert.equal(search(title)[0].title.replace(/^Les /, ""), title);
}
assert.deepEqual(search("il").map(row => row.title), ["Le songe qu’il fallut garder"]);
assert.deepEqual(search("or").map(row => row.title), ["Le Spectre aux doigts d’or"]);
for (const [variants, titles] of [
  [["bouftom noir", "bouftom nior", "bouftom nor", "bouftom noit", "buoftom noir",
    "buoftom nior", "bouftom noirr", "buofto nior", "buoft nior", "bouftom nio", "buoftom noi",
    "buofto nio", "buoft nio", "buofto noi", "buofto no"], ["Boufton Noir", "Bouftou Noir"]],
  [["maitre hiboux", "maitr hiboux", "miatre hiboux", "maitrre hiboux", "maitre hibuox",
    "miatre hibuox", "maitr hibout", "miatr hiboux", "miat hiboux", "maitr hibuox", "miatr hibu"],
    ["Maître Hibouf", "Maître Hibour"]],
  [["miatre hbiou", "miatr hbiou", "miatr hibou"],
    ["Maître Hibouf", "Maître Hiboukin", "Maître Hibour", "Maître Hibourge"]],
  [["miatr hbio", "miatr hbi"], ["Maître Hiboss", "Maître Hibouf", "Maître Hibour"]]
]) {
  for (const query of variants.flatMap(variant => {
    const [left, right] = variant.split(" ");
    return [variant, right + " " + left, left + right, right + left];
  })) {
    const container = document.createElement("div");
    const choices = api.renderResults(container, entries, query);
    assert.deepEqual(Array.from(choices || []).sort(), titles, query);
    assert.equal(container.childElementCount, 0, query);
  }
  for (const title of titles) assert.equal(search(title)[0].title, title);
}
for (const [part, title] of [["buoftn", "Boufton Noir"], ["buoftu", "Bouftou Noir"]]) {
  const expected = search(title);
  for (const variant of [part + " nio", "nio " + part, part + "nio", "nio" + part]) {
    assert.deepEqual(search(variant), expected, variant);
  }
}
for (const query of ["Démon III", "demoniii", "iii demon", "iiidemon"]) {
  assert.equal(search(query)[0].title, "Démon III", query);
}
assert.equal(search("demon xivv")[0].title, "Démon XIV");
assert.equal(search("bouftuo noir")[0].title, "Bouftou Noir");
assert.equal(search("maitre hiboru")[0].title, "Maître Hibour");
for (const query of ["miatre hibfu", "hibfu miatre", "miatrehibfu", "hibfumiatre"]) {
  assert.deepEqual(search(query), search("Maître Hibouf"), query);
}
assert.equal(search("bouftuo noit")[0].title, "Bouftou Noir");
const elision = "La lueur de l’Émeraude.";
entries.push({ title: "Extrait", type: "Page", href: root, summary: elision,
  normalizedTitle: "extrait", searchText: normalizeSearch(elision) });
assert.ok(search("émeraude").some(row => row.summary === elision));
entries.pop();
for (const variant of ["bouftoudofus", "tristepinharebourg", "zzzzzzzzzzzz",
  "démon wifi", "démon mini", "démon kiwi", "demonwifi", "wifidemon", "kiwi démon",
  "bouftou soir", "boufton soir", "tofu soir", "toffu soir", "buoftou voir", "buoftou noix",
  "soirbouftou", "tofusoir", "maitre bijoux", "miatre bijoux",
  "miatr bijou", "bouftom soi", "buofto soir", "buofto noix", "buofto voi",
  "clavier", "wifi", "voiture", "tomate", "taxi", "télévision",
  "café", "lampe", "joug", "yoyo", "youpi", "douche", "bouton", "boulot",
  "boucle", "crème", "craie", "pantalon", "frite", "focus", "la", "du", "de", "le", "si"]) {
  const container = { replaceChildren(...nodes) { this.children = nodes; }, append(node) { this.children.push(node); } };
  api.renderResults(container, entries, variant);
  assert.equal(container.children[0].textContent, "Aucun résultat trouvé.", variant);
}
// Vérifier à la fois les choix ambigus et la destination après sélection.
for (const [query, choices, section] of [
  ["Kiti", ["Viti", "Titi"]], ["Miti", ["Midi", "Mimi", "Viti", "Titi"]],
  ["Dum", ["Duf", "Duc"]], ["Gruk", ["Grut", "Grüg"]],
  ["Lokoko", ["Dokoko", "Kokoko"]], ["Pandara", ["Pandala", "Pandawa"]],
  ["Biouf", ["Bitouf", "Bilouf"]],
  ["Jenry Hones Mr.", ["Jenry Hones Jr.", "Jenry Hones Sr."]],
  ["les elietropes", ["Eliatropes", "Éliotropes"]],
  ["dofus arnea", ["DOFUS Arena - Jeu", "DOFUS Arena - Manga"]],
  ["almanax miti", ["Viti", "Titi"], "Almanax"],
  ["méryde kiti", ["Viti", "Titi"], "Almanax"],
  ["lexique bimouf", ["Bitouf", "Bilouf"], "Lexique"],
  ...["galerie", "illustration", "image"].map(prefix => [prefix + " kilby", ["Bilby", "Qilby"], "Galerie"])
]) {
  const container = document.createElement("div");
  assert.deepEqual(Array.from(api.renderResults(container, entries, query) || []).sort(), choices.sort(), query);
  assert.equal(container.childElementCount, 0, query);
  for (const title of choices) {
    const first = search(section ? query.split(" ")[0] + " " + title : title)[0];
    assert.equal(first.title.replace(/^(?:Le|La|Les) /, ""), title, query);
    if (section) assert.ok(first.section.startsWith(section), query);
  }
}
for (const [query, expected] of [
  ["welshshedar", "Welsh & Shedar"], ["Le bleus de Luis", "Le blues de Luis"],
  ["Jen Hones Jr.", "Jenry Hones Jr."], ["Jen Hones Sr.", "Jenry Hones Sr."],
  ["Dfu", "Duf"], ["almanax vti", "Viti"], ["Les Drago", "Les Dragons"],
  ["Les Draggons", "Les Dragons"], ["Le Dolmmanax", "Le Dolmanax"],
  ["Bna’Kmaa", "Ban’Kama"], ["xvideomn", "Démon XVI"], ["xivdeomn", "Démon XIV"],
  ["classiquedle", "Classique DLE"], ["Quel persnonage incarnez-vous ?", "Quel personnage incarnez-vous ?"],
  ["Wakfu - Les Lames de sang", "Wakfu - Les Larmes de sang"], ["dofus monstre moon", "Dofus Monster - Moon"],
  ["Fore du Trool", "Foire du Trool"], ["Île aux Monies", "Île aux Moines"], ["Le Dous Ocre", "Le Dofus Ocre"],
  ["wakfu saiosn 2", "Wakfu - Saison 2"], ["boufbowl nuémro 2", "Boufbowl - Numéro 2"],
  ["illustration frigots", "Frigost"], ["carte alilster", "Allister"], ["portrait djual", "Djaul"],
  ["lecture goultard bazra", "Goultard Bazar"], ["chronologie jour maudit", "Jour Maudit"]
]) assert.equal(search(query)[0].title, expected, query);
const partial = search("dofus emer");
assert.deepEqual(search("emer dofus"), partial);
assert.equal(partial[0].title, "Le Dofus Émeraude");
assert.ok(partial.every(result => normalizeSearch([result.title, result.summary].join(" ")).includes("emeraude")));
assert.ok(!partial.some(result => /émerge|remercie/i.test(result.summary)));
assert.deepEqual(search("Dofus Émer").map(result => result.href), partial.map(result => result.href));
const shortPrefix = search("dofus e").slice(0, 3);
assert.ok(shortPrefix.every(result => result.marks.every(mark => mark.length > 1)));
assert.deepEqual(shortPrefix.map(result => result.title).sort(),
  ["Dofus Ébène", "Dofus éliatropes", "Dofus Émeraude"].sort());
for (const query of ["dofus ebe", "Dofus Ébène"]) {
  const results = search(query);
  assert.equal(results[0].title, "Le Dofus Ébène");
  assert.ok(!results.some(result => result.title === "Grimebène"));
  assert.ok(results.some(result => result.title === "La Lune d’ébène"));
}
assert.equal(search("grimeb")[0].title, "Grimebène");
assert.match(partial.find(result => result.title === "Elil").summary, /Mot-clé · Émeraude$/);
const dragon = partial.find(result => result.title === "Aerafal");
assert.equal(dragon.summary, "Dragon lié au Dofus Émeraude");
assert.deepEqual(dragon.marks, ["Dofus", "Émer"]);
assert.deepEqual(partial[0].marks.slice(0, 2), ["Dofus", "Émer"]);
assert.deepEqual(search("Dofus Émeraude").find(result => result.title === "Aerafal").marks, ["Dofus", "Émeraude"]);
assert.ok(partial.find(result => result.title === "Shedar Sheran Sharm").marks.includes("Émer"), "Correspondance dans les mots-clés");
const august = search("auguste")[0];
assert.equal(august.title, "August");
assert.match(august.summary, /Autre nom · Auguste/);
const sisters = search("soeurs de dathura");
assert.deepEqual(sisters, search("Sœurs de Dathura"));
assert.deepEqual(sisters[0].marks.slice(0, 2), ["Sœurs", "Dathura"]);
assert.doesNotMatch(sisters[0].summary, /Autre nom/);
for (const query of ["illustration frigost", "image frigost", "carte allister", "portrait djaul", "banniere adamai"]) {
  const [image] = search(query);
  assert.match(image.section, /^Galerie/);
  assert.ok(!image.summary.includes(image.title) && !image.summary.includes("Mot-clé"), query);
}
assert.ok(search("chateau du comte harebourg").some(row => row.title === "Frigost - Château du Comte Harebourg"));
assert.match(partial.find(result => result.title === "Aconit").summary, /Fiche liée · DOFUS/);

// Vérifier les correspondances invisibles dans la présentation par défaut,
// indépendamment de la limite de 24 résultats de la loupe.
let checked = 0;
for (const entry of entries) {
  const visible = api.normalize([entry.title, entry.type, entry.summary].join(" "));
  const hidden = [...new Set(entry.searchText.split(/[^\p{L}\p{M}\p{N}-]+/u)
    .filter(term => term.length >= 3 && !visible.includes(term)))];
  for (const term of hidden) {
    const span = document.createElement("span");
    highlightSearch(span, api.resultSummary(entry, [term]), [term]);
    assert.ok(span.children.some(node => node.tag === "mark" && api.normalize(node.textContent) === term),
      `${entry.title} - correspondance masquée pour ${term}`);
    checked++;
  }
  if (hidden.length > 1) {
    const terms = [hidden[0], hidden.at(-1)];
    const summary = api.normalize(api.resultSummary(entry, terms));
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
assert.equal(search("Crocabulia").find(row => row.section === "Lexique").target, undefined, "Le lexique conserve sa navigation habituelle");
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
const article = publications.find(item => item.kind === "article");
const episodeVideos = ["1", "4", "47", "5 & 6"].map((number, index) => ({
  ...publications[0], id: "VideoId001" + index, title: "Welsh & Shedar - Épisode " + number,
  keywords: ["vers 19 min 47", "4", "5"]
}));
const tagged = { ...publications[1], title: "La reine des pirates ! #dofus #wakfu #animé", id: "ShortId0002" };
entries.push(...api.buildPublicationEntries([...episodeVideos, tagged]));
assert.deepEqual(search("welsh shedar episode 4").map(row => row.title), [episodeVideos[1].title]);
assert.deepEqual(search("welsh shedar episode 1").map(row => row.title), [episodeVideos[0].title]);
assert.equal(search("welsh shedar épisode 6")[0].title, episodeVideos[3].title);
assert.equal(search(tagged.title)[0].title, "La reine des pirates !");
// Les publications conservent leurs titres malgré la ponctuation, les fautes
// courantes et les épisodes voisins. Les numéros restent des contraintes.
const typoPublications = [
  { ...publications[0], id: "VideoId0020", title: "WAKFU · L'ORIGINE des DOFUS PRIMORDIAUX RÉVÉLÉE !" },
  { ...publications[1], id: "ShortId0020", title: "La FUTURE REINE des PIRATES, ELAINE !" },
  { ...article, title: "Pack Célébration : pour en mettre plein la vue !", href: "https://www.dofus.com/fr/news/456" },
  { ...article, title: "Dofus et Wakfu accueillent la classe des Bellaphones", href: "https://www.dofus.com/fr/news/789" },
  { ...article, title: "Version 0.23.7", href: "https://www.waven-game.com/fr/news/23" },
  { ...publications[0], id: "VideoId0021", title: "WAKFU SAISON 4 ÉPISODE 9" },
  { ...publications[1], id: "ShortId0022", title: "Le PERSONNAGE le plus puissant ! #wakfu" }
];
entries.push(...api.buildPublicationEntries(typoPublications));
const publicationTitle = (query, title) => {
  const first = search(query)[0];
  assert.equal(first?.title, title, query);
};
publicationTitle("wlesh shedar episode 4", episodeVideos[1].title);
publicationTitle("welsh shedar episo 5", episodeVideos[3].title);
publicationTitle("origine des dofus primodriaux", typoPublications[0].title);
publicationTitle("future reine pirtaes elaine", typoPublications[1].title);
publicationTitle("pack célébrtion", typoPublications[2].title);
publicationTitle("classe bellaphnes", typoPublications[3].title);
publicationTitle("Vresion 0.23.7", typoPublications[4].title);
publicationTitle("wakfu saison 4 episo 9", typoPublications[5].title);
publicationTitle("9epiosde4saisonwakuf", typoPublications[5].title);
publicationTitle("short le persnonage le plus puissant", "Le PERSONNAGE le plus puissant !");
assert.ok(!search("welsh shedar episode 5").some(row => row.title === episodeVideos[0].title));
for (const query of ["wakfu saison 9", "wakfu livre 9", "Version 0.23.9", "wakfu taxi", "frigost tomate",
  "welsh pizza", "frida wifi", "actualité bluetooth", "cadeau aspirateur"]) {
  const container = document.createElement("div");
  assert.ok(!api.renderResults(container, entries, query)?.length, query);
  assert.equal(container.textContent, "Aucun résultat trouvé.", query);
}
entries.splice(-typoPublications.length);
entries.splice(-5);
assert.equal(search("zaki masque legendaire")[0].target.videoId, "VideoId0001");
assert.equal(search("short lile de moon")[0].target.videoId, "ShortId0001");
assert.equal(search("article dofus sufokia")[0].href, article.href);
assert.ok(search("DOFUS").some(result => result.href === article.href), "Source visible parmi les 24 résultats");
assert.equal(api.buildPublicationEntries([{ ...publications[0], id: "invalide" },
  { ...article, href: "javascript:alert(0)" }]).length, 0);
console.log("Recherche par titre, résumé et source, lecteur intégré et articles en nouvel onglet vérifiés.");
