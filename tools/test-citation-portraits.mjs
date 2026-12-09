import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";

const source = fs.readFileSync("scripts/citation-dle.js", "utf8");
const helpers = source.slice(source.indexOf("const slugFromHref ="), source.indexOf("const questionForDay ="));
const loadCharacters = source.slice(source.indexOf("function loadCharacters()"), source.indexOf("function renderSuggestions("));
const context = { window: {} };
vm.createContext(context);
vm.runInContext(fs.readFileSync("data/search/search-data.js", "utf8"), context);
vm.runInContext(`let characters = [];\n${helpers}\n${loadCharacters}\nloadCharacters();`, context);
const characters = vm.runInContext("characters.map(character => ({ ...character, image: portraitForSlug(character.slug) }))", context);

assert.ok(characters.length > 0);
assert.equal(characters.some(character => character.slug === "personnages"), false, "Le catalogue ne doit pas être proposé comme personnage");
assert.equal(characters.length, context.window.KROSMOZ_SEARCH_DATA.filter(entry => entry.type === "Personnage").length - 1);
assert.equal(characters.find(character => character.slug === "actator")?.image, "/assets/personnages/actator-portrait-hd.webp");

function assertImageExists(image, name) {
  const pathname = new URL(image, "https://univers-krosmoz.fr").pathname;
  assert.ok(fs.existsSync(`.${decodeURIComponent(pathname)}`), `Portrait manquant pour ${name} : ${image}`);
}
for (const character of characters) assertImageExists(character.image, character.name);

// Le même résolveur sert aux résultats, à la victoire et à l'image de partage.
const questions = JSON.parse(fs.readFileSync("data/repliques/repliques.json", "utf8"));
for (const slug of new Set(questions.map(question => question.slug))) {
  const image = vm.runInContext(`portraitForSlug(${JSON.stringify(slug)})`, context);
  assertImageExists(image, slug);
}

console.log(`Citation DLE : ${characters.length} portraits disponibles, cibles vérifiées et catalogue exclu.`);
