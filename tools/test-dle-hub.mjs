import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import vm from "node:vm";

let day = "2026-12-24";
const quizKey = `univers-krosmoz:quiz-dle:v2:${day}:facile`;
const results = {
  "krosmoz-dle:fr:stats:v2": { days: { [day]: { won: true, attempts: 2 } } },
  [`citation-dle:fr:${day}`]: { won: true, guessedSlugs: ["a"] },
  [`krosmoz-dle:splash:fr:${day}`]: { won: true, guesses: ["b"] }
};
for (const difficulty of ["facile", "moyen", "difficile"]) {
  results[`univers-krosmoz:quiz-dle:v2:${day}:${difficulty}`] = { questionId: "q067", correct: true };
}

const noop = () => {};
const events = {};
const listen = (name, fn) => { events[name] = fn; };
const section = {}, modal = { hidden: true }, image = { classList: { add: noop, remove: noop },
  removeAttribute(name) { delete this[name]; } };
const elements = {
  "[data-dle-global-share]": section,
  "[data-dle-global-share-modal]": modal,
  "[data-dle-global-share-image]": image,
  "[data-dle-global-share-status]": {},
  "[data-dle-global-share-open]": { addEventListener: (_, fn) => { events.open = fn; } },
  "[data-dle-global-native]": { addEventListener: (_, fn) => { events.copy = fn; } }
};
const renders = [], revoked = [], copies = [];
const document = {
  addEventListener: listen,
  querySelector: selector => elements[selector],
  querySelectorAll: () => [],
  createElement: () => ({
    getContext: () => ({ fill: noop, stroke: noop, fillText: noop, fillRect: noop }),
    toBlob: callback => renders.push(callback)
  })
};
const context = {
  document, addEventListener: listen,
  KROSMOZ: {
    helpers: { dayKey: () => day },
    safeStorage: { getItem: key => JSON.stringify(results[key]) },
    dleEngine: {
      challengeNumber: () => 1,
      createDialog: el => ({ open: () => { el.hidden = false; }, close: () => { el.hidden = true; } }),
      canvas: { loadShareImage: async () => null, roundedPath: noop }
    }
  },
  URL: { createObjectURL: blob => blob.id, revokeObjectURL: url => revoked.push(url) },
  ClipboardItem: class { constructor(data) { this.blob = data["image/png"]; } },
  navigator: { clipboard: { write: async ([item]) => copies.push(item.blob.id) } }
};
context.window = context;
vm.runInNewContext(await readFile(new URL("../scripts/hub-dle.js", import.meta.url), "utf8"), context);

// Suspendre l'encodage du PNG pour contrôler l'ordre de fin de deux rendus.
async function beginRender() {
  const done = events.open();
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(renders.length, 1);
  const finish = renders.shift();
  return async id => { finish({ id, type: "image/png" }); await done; };
}
assert.equal(section.hidden, false);
const obsolete = await beginRender();
delete results[quizKey];
events.storage({ key: quizKey });
assert.equal(section.hidden, true);
await obsolete("incomplet");
assert.equal(modal.hidden, true);
assert.equal(image.src, undefined);

results[quizKey] = { questionId: "q067", correct: false };
events.storage({ key: quizKey });
const first = await beginRender();
results[quizKey].correct = true;
events.storage({ key: quizKey });
const last = await beginRender();
await last("actuel");
await first("ancien");
assert.equal(modal.hidden, false);
assert.equal(image.src, "actuel");
await events.copy();
assert.deepEqual(copies, ["actuel"]);

// Le retour au premier plan un autre jour doit libérer le PNG mis en cache.
day = "2026-12-25";
events.visibilitychange();
assert.equal(section.hidden, true);
assert.equal(modal.hidden, true);
assert.equal(image.src, undefined);
assert.deepEqual(revoked, ["actuel"]);
await events.copy();
assert.deepEqual(copies, ["actuel"]);
console.log("Hub DLE vérifié : synchronisation entre onglets, rendus concurrents, copie et changement de jour.");
