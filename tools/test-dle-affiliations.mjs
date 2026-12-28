import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const read = file => fs.readFileSync(new URL('../' + file, import.meta.url), 'utf8');
const catalog = JSON.parse(read('data/krosmoz-dle.json'));
const noop = () => {};
const flips = [];
const victories = [];
const element = () => ({
  children: [], style: { setProperty: noop }, addEventListener: noop,
  setAttribute: noop, removeAttribute: noop, classList: { remove: noop },
  getAnimations() {
    const flip = Promise.withResolvers();
    flips.push(flip);
    return [{ animationName: 'dle-cell-flip', finished: flip.promise }];
  },
  append(...items) { this.children.push(...items); },
  appendChild(item) { this.children.push(item); },
  prepend(item) { this.children.unshift(item); }
});
const board = element();
const KROSMOZ = {
  helpers: { dayKey: () => '2026-12-12', previousDayKey: () => '2026-12-11' },
  safeStorage: { getItem: key => key.endsWith(':target') ? 'cornu-mollu' : null, setItem: noop, removeItem: noop },
  dleEngine: {
    normalize: s => s.normalize('NFD').replace(/\p{M}/gu, '').trim().toLowerCase(),
    selectDailyItem: rows => rows[0], createCountdown: () => ({ start: noop }),
    createWins: () => ({ refreshFoundCount: noop, sendWin: (_, attempts) => victories.push(attempts) }),
    createWinModal: () => ({ bind: noop, show: fill => fill() }), createShareModal: () => ({ bind: noop })
  }
};
const sandbox = vm.createContext({
  window: { KROSMOZ }, KROSMOZ, structuredClone,
  document: {
    querySelector: id => id === '#dle-yesterday-character' ? null : id === '#guesses' ? board : element(),
    querySelectorAll: () => [], addEventListener: noop, createElement: element,
    createTextNode: text => ({ textContent: text })
  },
  fetch: async url => {
    if (url === '/api/classique-catalog') return { ok: true, json: async () => ({ characters: structuredClone(catalog) }) };
    assert.equal(url, '/api/classique-session?day=2026-12-12');
    return { ok: true, json: async () => ({ day: '2026-12-12', target: catalog[0] }) };
  },
  console: { error: error => { throw error; } }
});
const run = source => vm.runInContext(source, sandbox);
const stubs = KROSMOZ.dleEngine;
KROSMOZ.helpers.normalizeSearch = stubs.normalize;
run(read('scripts/dle-engine.js'));
Object.assign(KROSMOZ.dleEngine, stubs);
await run(read('scripts/krosmoz-dle.js'));
const { classValues, groupValues, statusFor } = KROSMOZ.dleEngine.classic;
const { guessStatuses, displayGroups, renderGuess, target } =
  run('({ guessStatuses, displayGroups, renderGuess, target })');
assert.equal(target.slug, 'cornu-mollu');
assert.deepEqual([...target.classe], ['SADIDA', 'IOP']);
for (const [slug, expected] of [['chevalier-justice', 'partial'], ['amalia-sheran-sharm', 'partial'], ['cleophee', 'wrong']]) {
  const guess = run('characters').find(c => c.slug === slug);
  const statuses = guessStatuses(guess);
  renderGuess(guess, false);
  for (const column of [1, 2]) {
    assert.equal(statuses[column], expected, `Partage : ${slug}, colonne ${column}`);
    assert.equal(board.children[0].children[column + 1].className, 'dle-cell ' + expected, `Grille : ${slug}`);
  }
}
assert.equal(statusFor(classValues('Iop, Sadida'), target.classe, true), 'correct');
assert.equal(statusFor(classValues('Iop'), classValues('Iop, Gardien des mois'), true), 'partial');
assert.equal(statusFor(classValues('Dragon'), classValues('Dragon Éliatrope'), true), 'partial');
assert.equal(statusFor(classValues('Éliotrope'), classValues('Dragon Éliatrope'), true), 'wrong');
for (const empty of [[], ['Aucun groupe'], ['AUCUN GROUPE CONNU'], ['Non précisé'], ['Inconnu']]) {
  const groups = groupValues(empty);
  assert.equal(displayGroups(groups), 'Aucun groupe');
  assert.equal(statusFor(groups, [], true), 'correct');
  assert.equal(statusFor(groups, target.groupe, true), 'wrong');
}
assert.equal(statusFor(groupValues(['Les Iops, Les Sadidas']), target.groupe, true), 'partial');
assert.equal(statusFor([...target.groupe].reverse(), target.groupe, true), 'correct');
// Même cinquième case dans la grille et le récapitulatif, y compris pour les anciennes parties.
const classic = KROSMOZ.dleEngine.classic;
const { matchesCharacterSearch, resolveCharacterInput } = KROSMOZ.dleEngine;
const monsieur = catalog.find(c => c.slug === 'monsieur-m');
for (const person of [monsieur, { slug: monsieur.slug, name: monsieur.nom }]) {
  for (const query of ['mary', 'marylin', 'maryline']) assert.ok(matchesCharacterSearch(person, query));
  assert.equal(resolveCharacterInput([person], '  MARYLINE '), person);
  assert.equal(resolveCharacterInput([person], 'Monsieur M'), person);
  for (const partial of ['Mary', 'Marylin', 'Mister M']) assert.ok(!resolveCharacterInput([person], partial));
}
assert.deepEqual(catalog.filter(c => matchesCharacterSearch(c, 'mary')), [monsieur]);
assert.ok(!resolveCharacterInput(catalog.filter(c => c !== monsieur), 'Maryline'));
for (const slug of ['maude', 'kriss-la-krass', 'khan-karkass', 'ruel-stroud']) {
  assert.equal(classic.guessStatuses(catalog.find(c => c.slug === slug), monsieur)[2], 'partial', slug);
}
const example = classic.normalizeEntry({ apparitions: ['Wakfu', 'Waven'] });
for (const [entry, expected] of [
  [{ apparitions: ['Dofus'], univers: ['Wakfu'] }, 'wrong'],
  [{ apparitions: ['Wakfu'] }, 'partial'],
  [{ univers: ['Waven', 'Wakfu'] }, 'correct']
]) {
  assert.equal(classic.guessStatuses(classic.normalizeEntry(entry), example)[4], expected);
}
const hint = run('hintButton');
const guessBySlug = slug => run('characters').find(c => c.slug === slug);
renderGuess(guessBySlug('cleophee'), false);
assert.equal(run('hintCounter.textContent'), '3/5', 'Un doublon ne débloque pas l’indice');
renderGuess(guessBySlug('yugo'), false);
assert.ok(hint.disabled);
const fifth = renderGuess(guessBySlug('nox'));
assert.equal(run('hintCounter.textContent'), '5/5');
assert.equal(hint.disabled, false);
assert.ok(!run('hintTools.inert'));
assert.equal(board.children[0].children[3].textContent, displayGroups(guessBySlug('nox').groupe));

// Le sixième essai gagne avant la fin du cinquième. Le septième est ignoré.
const result = renderGuess(target);
run('searchInput').value = guessBySlug('qilby').nom;
run('submitGuess()');
assert.equal(board.children.length, 6);
assert.deepEqual(victories, [6]);
assert.equal(run('hintCounter.textContent'), '5/5');
flips[0].resolve();
await fifth;
assert.equal(run('hintBox.hidden'), true);
assert.equal(run('latestWinCharacter'), null);
assert.ok(!run('guessButton.disabled'));
assert.equal(run('searchInput.value'), guessBySlug('qilby').nom);
flips[1].resolve();
await result;
assert.equal(run('hintUsed'), false);
assert.equal(run('hintBox.hidden || winClue.hidden'), false);
assert.equal(run('hintText.textContent'), target.hint);
assert.equal(run('winClueText.textContent'), target.hint);
assert.equal(run('guessButton.disabled && searchInput.disabled'), true);
assert.equal(run('winAttempts.textContent'), '6 tentatives');
console.log('DLE : affiliations, couleurs, partage, indice et animations simultanées validés.');
