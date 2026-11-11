import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const source = readFileSync('scripts/global-search.js', 'utf8');
const common = readFileSync('scripts/site-common.js', 'utf8');
const lexicon = readFileSync('scripts/lexique.js', 'utf8');
const data = readFileSync('data/lexique/entries.js', 'utf8');
const extract = (text, start, end) => {
  const from = text.indexOf(start);
  const to = text.indexOf(end, from);
  assert(from >= 0 && to > from, start);
  return text.slice(from, to);
};
const normalizeSearch = vm.runInNewContext(
  extract(common, '  const sharedNormalize =', '  window.KROSMOZ.helpers =') + 'sharedNormalizeSearch;'
);
const dataContext = { window: {} };
vm.runInNewContext(data, dataContext);
const entries = dataContext.window.KROSMOZ_LEXICON_ENTRIES;

function setup({ preloaded = false, fail = false } = {}) {
  const scripts = [];
  const context = vm.createContext({
    URL,
    siteRoot: new URL('https://example.test/krosmoz/'),
    seedEntries: [{ title: 'Accueil', type: 'Page', href: '', summary: 'Accueil' }],
    window: {
      KROSMOZ: { helpers: { normalizeSearch } },
      KROSMOZ_SEARCH_DATA: [],
      ...(preloaded ? { KROSMOZ_LEXICON_ENTRIES: entries } : {})
    },
    fetch: async () => { throw new Error('Aucune page HTML nécessaire pour le lexique'); },
    document: {
      createElement(tag) {
        assert.equal(tag, 'script');
        return { events: {}, addEventListener(name, callback) { this.events[name] = callback; } };
      },
      head: {
        append(script) {
          scripts.push(script);
          const url = new URL(script.src);
          assert.equal(url.pathname, '/krosmoz/data/lexique/entries.js');
          if (fail) return script.events.error();
          vm.runInContext(data, context);
          script.events.load();
        }
      }
    }
  });
  const api = vm.runInContext(
    extract(source, '  const normalize =', '  const createSearchStyle =')
    + '({ buildLexiconEntries, loadIndex });', context
  );
  const local = vm.runInContext(
    extract(lexicon, '  const normalizeSearch =', '  const renderEntries =')
    + '({ slugifyLexiconEntry, buildSearchText });', context
  );
  return { ...api, ...local, scripts };
}

for (const preloaded of [false, true]) {
  const api = setup({ preloaded });
  const results = await api.buildLexiconEntries();
  assert.equal(results.length, entries.length);
  assert.equal(api.scripts.length, preloaded ? 0 : 1);
  for (const [index, entry] of entries.entries()) {
    const result = results[index];
    const url = new URL(result.href);
    assert.equal(result.title, entry.title);
    assert.equal(result.type, `Lexique - ${entry.type}`);
    assert.equal(url.pathname, '/krosmoz/pages/lexique');
    assert.equal(url.searchParams.get('q'), entry.title);
    assert.equal(url.hash.slice(1), api.slugifyLexiconEntry(entry.title));
    assert(result.searchText.includes(normalizeSearch(entry.description)), entry.title);
    assert(api.buildSearchText(entry).includes(normalizeSearch(entry.title)), entry.title);
  }
}

const loaded = setup();
const index = await loaded.loadIndex();
assert.equal(index.filter(entry => entry.type.startsWith('Lexique - ')).length, entries.length);
assert.equal(await loaded.loadIndex(), index);
assert.equal(loaded.scripts.length, 1);

const failed = setup({ fail: true });
await assert.rejects(failed.buildLexiconEntries(), /Impossible de charger le lexique/);
const fallback = await setup({ fail: true }).loadIndex();
assert.equal(fallback.length, 1);
assert.equal(fallback[0].title, 'Accueil');

// L'arrivée sur un mot sélectionne sa lettre et révèle une entrée masquée.
const scrollCalls = [];
const toggles = [];
const targetEntry = {
  hidden: false,
  dataset: { letter: 'R' },
  classList: { contains: value => value === 'lexicon-entry' },
  scrollIntoView: options => scrollCalls.push(options)
};
const searchInput = { value: '' };
let refreshCount = 0;
const navigation = vm.createContext({
  window: { location: { hash: '#rakoopeur' } },
  document: { getElementById: id => id === 'rakoopeur' ? targetEntry : null },
  searchInput,
  filters: ['all', 'lieux'].map(filter => ({
    dataset: { filter }, classList: { toggle: (name, active) => toggles.push([filter, active]) }
  })),
  indexLetters: ['A', 'R'].map(letter => ({
    dataset: { letterTarget: letter }, classList: { toggle: (name, active) => toggles.push([letter, active]) }
  })),
  refreshLexicon: () => { refreshCount++; targetEntry.hidden = false; }
});
const scrollToTargetEntry = vm.runInContext(
  extract(lexicon, '  const scrollToTargetEntry =', '  if (backToTop)') + 'scrollToTargetEntry;', navigation
);
scrollToTargetEntry();
assert.equal(scrollCalls.length, 1);
assert.equal(scrollCalls[0].block, 'center');
assert.deepEqual(toggles, [['A', false], ['R', true]]);
assert.equal(refreshCount, 0);
targetEntry.hidden = true;
searchInput.value = 'Bonta';
scrollToTargetEntry();
assert.equal(searchInput.value, '');
assert.equal(targetEntry.hidden, false);
assert.equal(refreshCount, 1);
assert.deepEqual(toggles.slice(2, 4), [['all', true], ['lieux', false]]);
navigation.window.location.hash = '#inconnu';
scrollToTargetEntry();
assert.equal(scrollCalls.length, 2);

console.log(`Recherche du lexique : ${entries.length} fiches, descriptions complètes, liens et chargement vérifiés.`);
