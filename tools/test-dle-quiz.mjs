import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import vm from "node:vm";
import "../scripts/quiz-questions.js";

const read = file => readFile(new URL("../" + file, import.meta.url), "utf8");
const { DIFFICULTIES, normalizeSource, questionsFromCsv } = globalThis.KROSMOZ.quizQuestions;
const source = await read("scripts/quiz-dle.js");
const section = (start, end) => source.slice(source.indexOf(start), source.indexOf(end, source.indexOf(start)));
const { nextDifficultyAfter, setSourceLink } = vm.runInNewContext([
  section("const artifactSourceLabels =", "const difficultyPanel ="),
  section("const nextDifficultyAfter =", "const setNextDifficultyButton ="),
  "({ nextDifficultyAfter, setSourceLink })"
].join("\n"), { DIFFICULTIES, normalizeSource });

// La navigation suit l’ordre des niveaux, indépendamment des parties déjà jouées.
assert.equal(nextDifficultyAfter("facile"), "moyen");
assert.equal(nextDifficultyAfter("moyen"), "difficile");
assert.equal(nextDifficultyAfter("difficile"), "");
assert.equal(nextDifficultyAfter(""), "");

// Vérifier les fiches actuelles et les anciens fragments encore en sauvegarde.
const artifacts = await read("pages/artefacts/artefacts.html");
const artifactData = {};
vm.runInNewContext(await read("data/artefacts-items.js"), { window: artifactData });
vm.runInNewContext(await read("data/artefacts-wakfu-items.js"), { window: artifactData });
const artifactSlug = (value) => String(value || "")
  .normalize("NFD")
  .replace(/[\u0300-\u036f]/g, "")
  .toLowerCase()
  .replace(/[^a-z0-9]+/g, " ")
  .trim()
  .replace(/^(?:le|la|les|l)\s+/, "")
  .replace(/\s+/g, "-");
const artifactSlugs = new Set([
  ...[...artifacts.matchAll(/<h2 id="([^"]+)-title"/g)].map(([, slug]) => slug),
  ...(artifactData.KROSMOZ_ARTEFACT_ITEMS || []).map((item) => artifactSlug(item.name)),
  ...(artifactData.KROSMOZ_WAKFU_ARTEFACT_ITEMS || []).map((item) => artifactSlug(item.name))
]);
const questions = questionsFromCsv(await read("data/games/krosmoz-quiz.csv"))
  .filter(q => q.source.includes("/artefacts/"));
assert.ok(questions.some(q => q.source === "/artefacts/un-kama"), "Fiche du kama absente du Quiz");
for (const question of questions) {
  const link = {};
  setSourceLink(link, question.source);
  const slug = question.source.split("?")[0].split("/").pop();
  assert.ok(artifactSlugs.has(slug), question.id);
  assert.equal(link.href, question.source, question.id);

  for (const fragment of [slug, `${slug}-title`]) {
    const saved = {};
    setSourceLink(saved, `/pages/artefacts/artefacts#${fragment}`);
    assert.equal(saved.href, link.href, question.id);
    assert.equal(saved.textContent, link.textContent, question.id);
  }
}
const category = {};
setSourceLink(category, "/pages/artefacts/artefacts#objets");
assert.equal(category.href, "/pages/artefacts/artefacts#objets");
console.log("Quiz DLE vérifié pour la progression d’origine et les liens des artefacts.");
