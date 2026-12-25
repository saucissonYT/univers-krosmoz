import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import { characterChoices, readCharacterFiches } from "../lib/server/character-fiches.mjs";

const source = fs.readFileSync("scripts/citation-dle.js", "utf8");
const helpers = source.slice(source.indexOf("const PORTRAIT_FILES ="), source.indexOf("const questionForDay ="));
const loadCharacters = source.slice(source.indexOf("async function loadCharacters()"), source.indexOf("function renderSuggestions("));
const choices = characterChoices(await readCharacterFiches());
const context = vm.createContext({
  window: { KROSMOZ: { helpers: {} } },
  fetch: async url => {
    assert.equal(url, "/api/dle-characters");
    return { ok: true, json: async () => ({ characters: choices }) };
  }
});
vm.runInContext(fs.readFileSync("scripts/dle-engine.js", "utf8"), context);
context.engine = context.window.KROSMOZ.dleEngine;
await vm.runInContext(`let characters = [];\n${helpers}\n${loadCharacters}\nloadCharacters();`, context);
const characters = vm.runInContext("characters.map(character => ({ ...character, image: portraitForSlug(character.slug) }))", context);

assert.ok(characters.length > 0);
assert.equal(characters.some(character => character.slug === "personnages"), false, "Le catalogue ne doit pas être proposé comme personnage");
assert.equal(characters.length, choices.length);
assert.equal(characters.find(character => character.slug === "actator")?.image, "/assets/personnages/actator-portrait-hd.webp");
for (const [slug, file] of Object.entries({
  bellodana: "cartes/crops/d/bellodana.webp",
  razeriane: "cartes/crops/d/razeriane.webp",
  "jactance-alamogorda": "jactance-alamogorda-portrait-hd.webp",
  tendynite: "tendynite-portrait-hd.webp"
})) {
  assert.equal(characters.find(character => character.slug === slug)?.image, `/assets/personnages/${file}`);
}
assert.equal(context.engine.portraitForCharacter("yugo", "original.webp"), "original.webp");

function assertImageExists(image, name) {
  const pathname = new URL(image, "https://univers-krosmoz.fr").pathname;
  assert.ok(fs.existsSync(`.${decodeURIComponent(pathname)}`), `Portrait manquant pour ${name} : ${image}`);
}
for (const character of characters) assertImageExists(character.image, character.name);

// Les portraits servent aux propositions et à la victoire. La carte de partage reste anonyme.
const questions = JSON.parse(fs.readFileSync("data/repliques/repliques.json", "utf8"));
for (const slug of new Set(questions.map(question => question.slug))) {
  assert.ok(characters.some(character => character.slug === slug), `Cible introuvable : ${slug}`);
  const image = vm.runInContext(`portraitForSlug(${JSON.stringify(slug)})`, context);
  assertImageExists(image, slug);
}

console.log(`Citation DLE : ${characters.length} portraits disponibles, cibles vérifiées et catalogue exclu.`);
