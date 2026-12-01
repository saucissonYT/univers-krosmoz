import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile, readdir } from "node:fs/promises";
import vm from "node:vm";

function readProjectFile(path) {
  return readFile(new URL(`../${path}`, import.meta.url), "utf8");
}

function makeElement() {
  const element = {
    children: [],
    attributes: {},
    listeners: {},
    addEventListener(type, listener) { this.listeners[type] = listener; },
    setAttribute(name, value) { this.attributes[name] = value; },
    querySelector(selector) {
      if (selector === "span" && this.innerHTML?.includes("<span>")) {
        return this.label ??= { textContent: "Afficher" };
      }
      return null;
    },
    append(...items) { this.children.push(...items); }
  };
  element.classList = {
    toggle(name, force) {
      const classes = new Set((element.className || "").split(/\s+/).filter(Boolean));
      const enabled = force ?? !classes.has(name);
      if (enabled) classes.add(name);
      else classes.delete(name);
      element.className = [...classes].join(" ");
      return enabled;
    }
  };
  return element;
}

const biography = makeElement();
const context = vm.createContext({
  window: {},
  document: {
    title: "Grand Dragon | Univers Krosmoz",
    readyState: "complete",
    addEventListener() {},
    createElement: makeElement,
    querySelector(selector) {
      return {
        ".hero-name": { textContent: "Grand Dragon" },
        ".bio-panel": biography
      }[selector] || null;
    }
  }
});

vm.runInContext(await readProjectFile("scripts/affinites.js"), context);
const api = context.window.KrosmozAffinities;
const normalize = (name) => api.normalizeName(name);

function includesRelation(name, section, relative, label) {
  return api.getRelations(name)[section].some((entry) =>
    (!label || entry.label === label) &&
    entry.names.some((value) => normalize(value) === normalize(relative))
  );
}

const primordials = ["Aerafal", "Aguabrial", "Dardondakal", "Grougalorasalar", "Ignemikhal", "Terrakourial"];
const childGroup = "Dragons primordiaux du Monde des Douze";
for (const dragon of primordials) {
  assert(includesRelation("Grand Dragon", "family", dragon, childGroup), `${dragon} figure dans la lignée du Grand Dragon`);
  assert(includesRelation(dragon, "family", "Grand Dragon", "Père"), `${dragon} retrouve son père sur sa fiche`);
  assert(includesRelation("Le Grand Dragon", "family", dragon, childGroup), `La variante du nom conserve ${dragon}`);
}

assert(!includesRelation("Grand Dragon", "family", "Grand Dragon"), "Le Grand Dragon ne figure pas dans sa propre descendance");
assert(includesRelation("Grand Dragon", "family", "Rotalström", "Dragons primordiaux du Nécromonde"));
assert(includesRelation("Rotalström", "family", "Grand Dragon", "Père"));
assert(includesRelation("Rotalström", "family", "Grougalorasalar", "Frères du côté paternel"));
assert(includesRelation("Yugo", "family", "Grand Dragon", "Père selon le récit de la Seconde Danse"));
assert(includesRelation("Yugo", "family", "Alibert", "Père adoptif"), "La filiation adoptive existante reste distincte");
assert(includesRelation("Évangelyne", "couples", "Tristepin de Percedal"), "Évangelyne retrouve Tristepin dans les unions");
assert(includesRelation("Tristepin de Percedal", "couples", "Évangelyne"), "Le lien conjugal est réciproque");
assert(!includesRelation("Évangelyne", "family", "Tristepin de Percedal"), "Le lien conjugal est classé une seule fois");
assert(includesRelation("Lance Dur", "couples", "Belladone", "Anciens époux"));
assert(includesRelation("Belladone", "friends", "Lance Dur"), "L’entraide coexiste avec l’ancienne union");
assert(includesRelation("Yrehn", "family", "Nimoda"));
assert(includesRelation("Yrehn", "enemies", "Nimoda", "Affrontement entre sœurs"));
assert(includesRelation("Remington Smisse", "family", "Kouto Smisse", "Père"));
assert(includesRelation("Eresh", "family", "Utu", "Sœur jumelle"));
assert(includesRelation("Welsh", "friends", "Béchamel", "Amie d’enfance"));
for (const son of ["Kérubim Crépin", "Atcham Crépin", "Ush Galesh", "Écaron"]) {
  assert(includesRelation("Dieu Écaflip", "family", son, "Fils"));
  assert(includesRelation(son, "family", "Dieu Écaflip", "Père"));
}
for (const daughter of ["Domino", "Cendre Mystigrize"]) {
  assert(includesRelation("Dieu Écaflip", "family", daughter, "Filles"));
  assert(includesRelation(daughter, "family", "Dieu Écaflip", "Père"));
}
assert(includesRelation("Dieu Écaflip", "family", "Yakusha", "Fils dans WAKFU Raiders"));
assert(includesRelation("Yakusha", "family", "Elish Colahs", "Mère dans WAKFU Raiders"));
assert(includesRelation("Madagaskan", "family", "Cléophée", "Filles"));
assert(includesRelation("Madagaskan", "family", "Flopin de Percedal", "Petits-enfants"));
assert(includesRelation("Cornu Mollu", "family", "Lacrima", "Mère"));
assert(includesRelation("Cornu Mollu", "family", "Dieu Sadida", "Grand-père par Lacrima"));
assert(!includesRelation("Cornu Mollu", "family", "Dieu Sadida", "Père"));
assert(includesRelation("Joris Jurgen", "family", "Kérubim Crépin", "Père adoptif durant son enfance"));
assert(includesRelation("Joris Jurgen", "family", "Kérubim Crépin", "Fils adoptifs après leur réincarnation"));

const supplementalNames = vm.runInContext('getSupplementalAffinityNames(["Grand Dragon", "AGUABRIAL", "Joris Jurgen"])', context);
const normalizedSupplementalNames = Array.from(supplementalNames, normalize);
assert.equal(new Set(normalizedSupplementalNames).size, supplementalNames.length, "Les nœuds ajoutés sont uniques");
for (const existingName of ["Grand Dragon", "Aguabrial", "Joris Jurgen", "Joris"]) {
  assert(!normalizedSupplementalNames.includes(normalize(existingName)), `${existingName} dispose déjà d’un nœud ou d’un alias`);
}
assert(normalizedSupplementalNames.includes(normalize("Aerafal")), "Une figure liée sans nœud est disponible dans le supplément");
for (const name of ["Kouto Smisse", "Ozie", "Tiama", "Welsh"]) {
  assert(normalizedSupplementalNames.includes(normalize(name)), `${name} est sélectionnable dans l’arbre`);
}

function makeSvgElement(namespaceURI, tagName) {
  const classes = new Set();
  const classList = { add(...names) { names.forEach((name) => classes.add(name)); }, contains(name) { return classes.has(name); } };
  const element = { namespaceURI, tagName, children: [], attributes: new Map(), classList };
  return Object.assign(element, {
    setAttribute(name, value) { this.attributes.set(name, String(value)); },
    getAttribute(name) { return this.attributes.get(name); },
    removeAttribute(name) { this.attributes.delete(name); },
    cloneNode() {
      const clone = makeSvgElement(namespaceURI, tagName);
      clone.attributes = new Map(this.attributes);
      return clone;
    },
    append(...children) {
      children.forEach((child) => {
        child.remove();
        child.parent = this;
        this.children.push(child);
      });
    },
    remove() {
      if (this.parent) {
        this.parent.children.splice(this.parent.children.indexOf(this), 1);
        this.parent = null;
      }
    },
    querySelectorAll(selector) {
      const layoutId = selector.match(/^\[data-layout-id="([^"]+)"\]$/)?.[1];
      const matches = (child) => selector === ".affinity-family-title:not(.is-affinity-section-title)"
        ? child.classList.contains("affinity-family-title") && !child.classList.contains("is-affinity-section-title")
        : layoutId ? child.getAttribute("data-layout-id") === layoutId : child.tagName === selector;
      return this.children.flatMap((child) => [...(matches(child) ? [child] : []), ...child.querySelectorAll(selector)]);
    },
    querySelector(selector) {
      return this.querySelectorAll(selector.startsWith("clipPath") ? "clipPath" : selector)[0];
    }
  });
}

context.document.createElementNS = makeSvgElement;
context.svg = makeSvgElement("http://www.w3.org/2000/svg", "svg");
context.svg.viewBox = { baseVal: { x: 0, y: 300, width: 1900, height: 7540 } };
const legacyTitle = makeSvgElement(context.svg.namespaceURI, "text");
legacyTitle.classList.add("affinity-family-title");
legacyTitle.setAttribute("y", "6779");
legacyTitle.textContent = "✦ AUTRES PERSONNAGES DU KROSMOZ ✦";
context.svg.append(legacyTitle);
vm.runInContext('appendAffinityPortrait(svg, "Pandora", 300, 6910, "archive")', context);
const pandora = context.svg.children.at(-1);
vm.runInContext('appendAffinityPortrait(svg, "Cire Momore", 465, 6910, "archive")', context);
const cireMomore = context.svg.children.at(-1);
vm.runInContext('appendAffinityPortrait(svg, "Dieu Écaflip", 600, 2453, "archive")', context);
const ecaflip = context.svg.children.at(-1);
vm.runInContext('appendAffinityPortrait(svg, "Kérubim Crépin", 430, 2655, "archive")', context);
const kerubim = context.svg.children.at(-1);
const oldEcaflipPath = makeSvgElement(context.svg.namespaceURI, "path");
oldEcaflipPath.setAttribute("data-layout-id", "ecaflip-children");
context.svg.append(oldEcaflipPath);
const eliotropes = ["OROPO", "ATONE", "BOUILLON", "DESPERIA", "RIPULSE", "SIDAIRE"];
context.eliotropes = eliotropes;
const originalEliotropes = vm.runInContext(`eliotropes.map((name, index) => {
  appendAffinityPortrait(svg, name, 214 + index * 156, 3155, "archive");
  return svg.children.at(-1);
})`, context);
const oldFratriePath = makeSvgElement(context.svg.namespaceURI, "path");
oldFratriePath.setAttribute("data-layout-id", "fratrie-row-one");
context.svg.append(oldFratriePath);
vm.runInContext('appendAffinityPortrait(svg, "Dame Écho", 250, 3315, "archive")', context);
const echo = context.svg.children.at(-1);
vm.runInContext('appendAffinityPortrait(svg, "Ruel Stroud", 700, 5990, "archive")', context);
const ruel = context.svg.children.at(-1);
vm.runInContext('appendAffinityPortrait(svg, "Moumoune Stroud", 840, 5990, "archive")', context);
const moumoune = context.svg.children.at(-1);
const oldStroudPath = makeSvgElement(context.svg.namespaceURI, "path");
oldStroudPath.setAttribute("data-layout-id", "relations-ruel-moumoune");
context.svg.append(oldStroudPath);
vm.runInContext("appendSupplementalAffinityNodes(svg)", context);
assert(Number(context.svg.getAttribute("height")) > 7540, "La carte réserve de la place aux nouveaux nœuds");
assert(!context.svg.children.includes(legacyTitle), "Le premier bandeau des autres personnages est retiré");
assert.equal(pandora.getAttribute("data-affinity-section"), "autres", "Un portrait historique rejoint la grille commune");
assert.equal(cireMomore.getAttribute("data-affinity-section"), "cire-momore", "Un portrait déjà classé rejoint son bloc dédié");
assert(!context.svg.children.includes(oldEcaflipPath));
assert.equal(kerubim.getAttribute("data-affinity-section"), "lignee-ecaflip");
assert.equal(context.svg.querySelectorAll("g").filter((group) => group.getAttribute("data-affinity-section") === "lignee-ecaflip").length, 8);
const ecaflipId = ecaflip.querySelectorAll("clipPath")[0].id;
assert.equal(context.svg.querySelectorAll("path").filter((path) => path.getAttribute("data-affinity-from") === ecaflipId).length, 7);
assert(!context.svg.children.includes(oldFratriePath));
assert.equal(originalEliotropes[0].getAttribute("data-affinity-section"), "fratrie-des-oublies");
assert.equal(echo.getAttribute("data-affinity-section"), "fratrie-des-oublies");
assert(includesRelation("Oropo", "couples", "Dame Écho"));
assert(!context.svg.children.includes(oldStroudPath));
assert.equal(ruel.getAttribute("data-affinity-section"), "famille-stroud");
assert.equal(moumoune.getAttribute("data-affinity-section"), "famille-stroud");
for (const brother of originalEliotropes.slice(1)) {
  assert.equal(brother.getAttribute("data-affinity-section"), "famille-eliotrope");
}
assert.equal(context.svg.querySelectorAll("g").filter((group) => group.getAttribute("data-affinity-section") === "famille-eliotrope").length, 6);
const svgNames = vm.runInContext("getCharacterGroups(svg).map((group) => getCharacterTexts(group)[0].textContent)", context);
assert.equal(svgNames.filter((name) => normalize(name) === "OROPO").length, 2);
assert.equal(svgNames.filter((name) => normalize(name) === "CIRE MOMORE").length, 1);
assert(svgNames.some((name) => normalize(name) === "TIAMA") && svgNames.some((name) => normalize(name) === "WELSH"));
const layouts = vm.runInContext("AFFINITY_GROUP_LAYOUTS", context);
const sectionTitles = context.svg.querySelectorAll("text").filter((text) => text.textContent.startsWith("✦"));
assert.equal(sectionTitles.at(-1).textContent, "✦ Autres personnages du Krosmoz ✦");
for (const { title, rows, links } of layouts) {
  assert(sectionTitles.some((heading) => heading.textContent.includes(title)), `Le bloc ${title} possède un titre`);
  const members = new Set(rows.flat().map(normalize));
  for (const [from, to, type = "family"] of links) {
    assert(members.has(normalize(from)) && members.has(normalize(to)), `Les deux extrémités appartiennent à ${title}`);
    assert(includesRelation(from, type, to), `${from} et ${to} ont un lien ${type} documenté`);
  }
}
for (const { name, links } of vm.runInContext("AFFINITY_SECTION_ADDITIONS", context)) {
  for (const [anchor, type = "family"] of links) {
    assert(includesRelation(anchor, type, name), `${name} appartient au bloc de ${anchor}`);
  }
}
for (const { links } of vm.runInContext("AFFINITY_LEGACY_FAMILIES", context)) {
  for (const [from, to, type = "family"] of links) {
    assert(includesRelation(from, type, to), `${from} et ${to} ont un lien ${type} documenté`);
  }
}
vm.runInContext("appendSupplementalAffinityNodes(svg)", context);
assert.equal(context.svg.querySelectorAll("g").length, svgNames.length, "Le supplément ne duplique pas les nœuds existants");

const familyCopy = api.getRelations("Grand Dragon").family;
familyCopy.find((entry) => entry.label === childGroup).names.length = 0;
assert(includesRelation("Grand Dragon", "family", "Aguabrial", childGroup), "La modification d’un résultat ne touche pas le graphe");

const treePage = await readProjectFile("pages/media/arbre-affinites.html");
const dragonPage = await readProjectFile("pages/personnages/grand-dragon.html");
for (const html of [treePage, dragonPage]) {
  assert.match(html, /<script\b[^>]*src="[^"\s]*\/affinites\.js(?:\?v=[a-f0-9]+)?"/);
}
assert.match(dragonPage, /<script\b[^>]*src="[^"\s]*\/character-affinities\.js(?:\?v=[a-f0-9]+)?"/);

const treeUrl = new URL("../pages/media/arbre-affinites.html", import.meta.url);
const inlineSvg = treePage.match(/<svg\b.*?<\/svg>/s)[0];
const illustratedNames = Array.from(inlineSvg.matchAll(/<g(?:\s[^>]*)?>(.*?)<\/g>/gs), ([, group]) => {
  if (!group.includes("<circle")) return "";
  return group.match(/<text\b[^>]*font-size="(?:9|11|13|16)"[^>]*>([^<]+)<\/text>/)?.[1].replaceAll("&amp;", "&") ?? "";
}).filter(Boolean);
assert(illustratedNames.length >= 140, "Le contrôle inclut les nœuds de l’illustration d’origine");
context.illustratedNames = illustratedNames;
const portraitNames = vm.runInContext("illustratedNames.concat(getSupplementalAffinityNames([]))", context);
const uniquePortraitNames = new Map(portraitNames.map((name) => [api.normalizeName(name), name]));
const portraitsByHash = new Map();
for (const name of uniquePortraitNames.values()) {
  const path = api.getIcon(name);
  assert.match(path, /^\.\.\/\.\.\/assets\/.*\.(?:svg|webp)$/i, `${name} utilise une image locale`);
  assert(!path.endsWith("/notfound.webp"), `${name} possède une image dédiée`);
  const image = await readFile(new URL(path, treeUrl));
  assert(image.length > 0, `L’image de ${name} est disponible`);
  const hash = createHash("sha256").update(image).digest("hex");
  const previous = portraitsByHash.get(hash);
  context.portraitPair = previous ? [previous, name] : [];
  const sameCharacter = vm.runInContext("new Set(portraitPair.map(getAffinityLookupKey)).size <= 1", context);
  assert(sameCharacter, `${previous} et ${name} ont le même portrait`);
  portraitsByHash.set(hash, name);
  assert.equal(Boolean(api.getIconCaption(name)), path.includes("/emblemes/"), `L’image de ${name} est correctement signalée`);
}

const biographyScript = new vm.Script(await readProjectFile("scripts/character-affinities.js"));
biographyScript.runInContext(context);
function getLinks(node) {
  return [node.href, ...node.children.flatMap(getLinks)].filter(Boolean);
}

const biographyLinks = getLinks(biography);
assert(biographyLinks.includes("../media/arbre-affinites?personnage=Grand%20Dragon"), "La fiche permet d’ouvrir l’arbre sur le Grand Dragon");
for (const dragon of primordials) {
  assert(biographyLinks.some((url) => normalize(decodeURIComponent(url.split("personnage=").at(-1))) === normalize(dragon)), `${dragon} est navigable depuis la rubrique Relations`);
}

const biographyFiles = (await readdir(new URL("../pages/personnages/", import.meta.url)))
  .filter((file) => file.endsWith(".html") && file !== "personnages.html");
let biographiesWithoutRelations = 0;
for (const file of biographyFiles) {
  const html = await readProjectFile(`pages/personnages/${file}`);
  const name = html.match(/<h1\b[^>]*\bhero-name\b[^>]*>(.*?)<\/h1>/s)?.[1]
    .replace(/<[^>]*>/g, "").replaceAll("&amp;", "&").replace(/\s+/g, " ").trim();
  assert(name && html.includes('class="bio-panel"'), `${file} possède un nom et une biographie`);
  const dependencies = Array.from(html.matchAll(/<script\b[^>]*src="[^"\s]*\/(affinites|character-affinities)\.js(?:\?v=[a-f0-9]+)?"/g), ([, name]) => name);
  assert.deepEqual(dependencies, ["affinites", "character-affinities"], `${file} charge les dépendances dans l’ordre`);

  const bio = makeElement();
  biographyScript.runInNewContext({
    window: { KrosmozAffinities: api },
    document: {
      readyState: "complete",
      createElement: makeElement,
      querySelector(selector) { return { ".hero-name": { textContent: name }, ".bio-panel": bio }[selector] ?? null; }
    }
  });
  const [panel] = bio.children;
  assert(panel?.className.startsWith("character-affinity-summary"), `${file} affiche le rectangle Relations`);
  const treeHref = `../media/arbre-affinites?personnage=${encodeURIComponent(name)}`;
  assert(getLinks(panel).includes(treeHref), `${file} donne accès à l’arbre`);
  if (!Object.values(api.getRelations(name)).some((entries) => entries.length)) {
    biographiesWithoutRelations += 1;
    assert.deepEqual(getLinks(panel), [treeHref], `${file} ne présente aucun lien de relation fictif`);
  }
  {
    const toggle = panel.children[0].children.find((child) => child.className === "character-affinity-toggle");
    const content = panel.children.find((child) => child.className === "character-affinity-content");
    assert(toggle && content, `${file} possède un bouton et un panneau de relations`);
    assert.equal(toggle.attributes["aria-controls"], content.id);
    assert.equal(toggle.attributes["aria-expanded"], "false");
    assert.equal(content.attributes["aria-hidden"], "true");
    assert.equal(content.inert, true, `${file} ne laisse pas focaliser les liens repliés`);
    for (const open of [true, false, true, false]) {
      toggle.listeners.click();
      assert.equal(toggle.attributes["aria-expanded"], String(open), `${file} annonce son état`);
      assert.equal(toggle.querySelector("span").textContent, open ? "Masquer" : "Afficher");
      assert.equal(content.attributes["aria-hidden"], String(!open));
      assert.equal(content.inert, !open, `${file} adapte l’accès clavier`);
      assert.equal(panel.className.split(/\s+/).includes("is-open"), open);
      assert.equal(panel.className.split(/\s+/).includes("is-collapsed"), !open);
    }
  }
}

console.log(`Affinités vérifiées : ${portraitsByHash.size} images, ${biographyFiles.length} fiches avec accès à l’arbre, dont ${biographiesWithoutRelations} sans relation renseignée.`);
