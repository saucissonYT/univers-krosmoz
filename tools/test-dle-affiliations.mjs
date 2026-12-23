import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const read = file => fs.readFileSync(new URL('../' + file, import.meta.url), 'utf8');
const catalog = JSON.parse(read('data/krosmoz-dle.json'));
const noop = () => {};
const element = () => ({
  children: [], style: { setProperty: noop }, addEventListener: noop,
  setAttribute: noop, classList: { remove: noop },
  append(...items) { this.children.push(...items); },
  appendChild(item) { this.children.push(item); },
  prepend(item) { this.children.unshift(item); }
});
const board = element();
const KROSMOZ = {
  helpers: { dayKey: () => '2026-12-12' },
  safeStorage: { getItem: key => key.endsWith(':target') ? 'cornu-mollu' : null, setItem: noop, removeItem: noop },
  dleEngine: {
    normalize: s => s.normalize('NFD').replace(/\p{M}/gu, '').trim().toLowerCase(),
    selectDailyItem: rows => rows[0], createCountdown: noop,
    createStats: () => ({ storageKey: () => 'test' }),
    createWins: () => ({ refreshFoundCount: noop }),
    createWinModal: () => ({ bind: noop }), createShareModal: () => ({ bind: noop })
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
assert.equal(run('wrongAttemptCount()'), 3, 'Un doublon ne débloque pas l’indice');
for (const slug of ['yugo', 'nox']) {
  assert.ok(hint.disabled);
  renderGuess(guessBySlug(slug), false);
}
assert.equal(run('wrongAttemptCount()'), 5);
assert.equal(hint.disabled, false);
console.log('DLE : sauvegarde, classes, affiliations, couleurs, partage et indice à cinq erreurs distinctes validés.');
