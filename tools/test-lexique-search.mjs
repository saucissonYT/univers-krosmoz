import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import vm from 'node:vm';

const source = readFileSync('scripts/global-search.js', 'utf8');
const common = readFileSync('scripts/site-common.js', 'utf8');
const lexicon = readFileSync('scripts/lexique.js', 'utf8');
const data = readFileSync('data/lexique/entries.js', 'utf8');
const chronicleData = readFileSync('data/lexique/chronicle-entries.js', 'utf8');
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
vm.runInNewContext(chronicleData, dataContext);
const baseEntries = dataContext.window.KROSMOZ_LEXICON_ENTRIES;
const chronicleEntries = dataContext.window.KROSMOZ_CHRONICLE_LEXICON_ENTRIES;
// Une fiche commune au lexique et aux chroniques (ex. Mage Ax) n'a qu'une ancre.
const { slugifyLexiconEntry } = setup();
const entryId = entry => entry.id || slugifyLexiconEntry(entry.title);
const baseIds = new Set(baseEntries.map(entryId));
const entries = [...baseEntries, ...chronicleEntries.filter(entry => !baseIds.has(entryId(entry)))];
for (const entry of baseEntries) {
  if (entry.image) assert(existsSync('.' + entry.image), `${entry.title} : ${entry.image}`);
}

function setup({ preloaded = false, fail = false } = {}) {
  const scripts = [];
  const context = vm.createContext({
    URL,
    baseEntries,
    chronicleEntries,
    pages: new URL('https://example.test/krosmoz/pages/'),
    siteRoot: new URL('https://example.test/krosmoz/'),
    seedEntries: [{ title: 'Accueil', type: 'Page', href: '', summary: 'Accueil' }],
    window: {
      KROSMOZ: { helpers: { normalizeSearch } },
      KROSMOZ_SEARCH_DATA: [],
      ...(preloaded ? {
        KROSMOZ_LEXICON_ENTRIES: baseEntries,
        KROSMOZ_CHRONICLE_LEXICON_ENTRIES: chronicleEntries
      } : {})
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
          const isChronicle = url.pathname.endsWith('/chronicle-entries.js');
          assert.equal(url.pathname, `/krosmoz/data/lexique/${isChronicle ? 'chronicle-' : ''}entries.js`);
          if (fail === true || fail === (isChronicle ? 'chronicles' : 'base')) return script.events.error();
          vm.runInContext(isChronicle ? chronicleData : data, context);
          script.events.load();
        }
      }
    }
  });
  const api = vm.runInContext(
    extract(source, '  const normalizeText =', '  const mountGlobalSearch =')
    + '({ buildLexiconEntries, loadIndex, normalize });', context
  );
  const local = vm.runInContext(
    extract(lexicon, '  const normalizeSearch =', '  const renderEntries =')
    + '({ slugifyLexiconEntry, buildSearchText, lexiconDescription, resolveEntryId, redirectFormerCharacter });', context
  );
  return { ...api, ...local, scripts, context };
}

for (const preloaded of [false, true]) {
  const api = setup({ preloaded });
  const results = await api.buildLexiconEntries();
  assert.equal(results.length, entries.length);
  assert.equal(api.scripts.length, preloaded ? 0 : 2);
  for (const [index, entry] of entries.entries()) {
    const result = results[index];
    const url = new URL(result.href);
    assert.equal(result.title, entry.title);
    assert.equal(result.type, `Lexique - ${entry.type}`);
    assert.equal(url.pathname, '/krosmoz/pages/lexique');
    assert.equal(url.searchParams.get('q'), entry.title);
    assert.equal(url.hash.slice(1), entry.id || api.slugifyLexiconEntry(entry.title));
    assert(result.searchText.includes(api.normalize(entry.description)), entry.title);
    assert(api.buildSearchText(entry).includes(normalizeSearch(entry.title)), entry.title);
    assert.equal(api.lexiconDescription(entry, ''), entry.description || '');
    for (const label of Object.values(entry.links || {})) {
      assert(result.searchText.includes(api.normalize(label)), label);
      assert(api.buildSearchText(entry).includes(normalizeSearch(label)), label);
    }
    for (const alias of entry.aliases || []) {
      const query = normalizeSearch(alias);
      if (!normalizeSearch(entry.title).includes(query)) {
        assert(normalizeSearch(api.lexiconDescription(entry, query)).includes(query), alias);
      }
      assert(result.searchText.includes(api.normalize(alias)), alias);
      assert(api.buildSearchText(entry).includes(normalizeSearch(alias)), alias);
      assert.equal(api.resolveEntryId(alias), entry.id || api.slugifyLexiconEntry(entry.title), alias);
    }
  }
}

const loaded = setup();
const byId = new Map(entries.map(entry => [entryId(entry), entry]));
const linked = (from, to) => byId.get(from)?.related?.includes(to) || byId.get(to)?.related?.includes(from);
assert(linked('eratz-le-revendicateur', 'edasse-le-trouble-fete'));
// Une fiche personnage reste l'unique destination de son nom dans la recherche.
const searchContext = { window: {} };
vm.runInNewContext(readFileSync('data/search/search-data.js', 'utf8'), searchContext);
const profiles = searchContext.window.KROSMOZ_SEARCH_DATA.filter(item =>
  item.href.startsWith('pages/personnages/') && item.type === 'Personnage');
assert(profiles.length > 0);
for (const {title} of profiles) {
  assert(!byId.has(slugifyLexiconEntry(title)), `Notice en double pour ${title}`);
}
const oldAnchor = fragment => {
  let destination = null;
  loaded.context.window.location = { hash: '#' + fragment, replace: url => { destination = url; } };
  loaded.redirectFormerCharacter();
  return destination;
};
for (const [anchor, slug] of [
  ['jackapal', 'jackapal'], ['silas', 'silas'], ['Na%C3%AFma', 'naima'],
  ['atilah', 'atilah-stroud'], ['ekmo-le-boucher', 'ekmo'], ['major-qiu', 'major-qiu'],
  ['chene-mou', 'chene-mou'], ['corbeau-noir', 'corbeau-noir'], ['dragon-cochon', 'dragon-cochon'],
  ['moon', 'moon'], ['nogord-lezarele', 'nogord-l-ezarale'], ['roi-nidas', 'roi-nidas'], ['wa-wabbit', 'wa-wabbit']
]) {
  assert.equal(oldAnchor(anchor), 'https://example.test/krosmoz/pages/personnages/' + slug);
  assert(profiles.some(profile => profile.href === 'pages/personnages/' + slug), slug);
}
for (const anchor of ['loutonis', 'oskar-khas', 'furye', 'ile-de-moon', '%invalide', 'inconnu']) {
  assert.equal(oldAnchor(anchor), null, anchor);
}
for (const [notice, slug] of [
  ['mufasa', 'naima'], ['elina', 'silas'], ['gregretine', 'brumenie'],
  ['otcho', 'ekmo'], ['boufbowl', 'atilah-stroud'], ['loutonis', 'pedili'], ['loutonis', 'jeanjean']
]) {
  assert(byId.get(notice).links['personnages/' + slug], `${notice} → ${slug}`);
}
assert(linked('crocatzin', 'dofus-ebene'));
assert.equal(loaded.resolveEntryId('Michelène Tordsabots'), 'mimi-la-merveilleuse');
assert.equal(loaded.resolveEntryId('Explorancienne'), 'lexplorancienne');
assert(byId.get('lexplorancienne').links['personnages/echo']);
assert(byId.get('capitaine-lily').links['regions/ile-wabbits']);
assert(!byId.get('capitaine-lily').links['personnages/lily']);
assert(!byId.get('baal-stroud').links['personnages/kara']);
assert(!byId.get('mori-arty').links['personnages/arty']);
assert(!linked('gromulet', 'mimi'));
assert(!linked('mimi-la-merveilleuse', 'mimi-l-arakne'));

// Un raccourci peut viser une tribu ou plusieurs catégories à la fois.
const scopedCategory = (page, entriesData = entries) => vm.runInNewContext(
  extract(lexicon, '  let activeCategory =', '  const list =') +
  extract(lexicon, '  const linkedPage =', '  const clearScope =') + 'activeCategory;',
  {
    URLSearchParams, entriesData, location: { search: '?lie=' + encodeURIComponent(page) },
    document: { querySelector: () => ({ querySelector: () => ({}) }) },
    options: []
  }
);
assert.equal(scopedCategory('personnages/manitou-zoth'), 'monstres');
assert.equal(scopedCategory('personnages/nomekop'), 'personnages');
assert.equal(scopedCategory('regions/test', ['monstres', 'personnages'].map(category =>
  ({ category, links: { 'regions/test': 'Test' } }))), 'all');

const index = await loaded.loadIndex();
assert.equal(index.filter(entry => entry.type.startsWith('Lexique - ')).length, entries.length);
assert.equal(await loaded.loadIndex(), index);
assert.equal(loaded.scripts.length, 2);
assert.equal(new Set(index.map(entry => entry.href)).size, index.length);
for (const [fail, expected] of [['base', chronicleEntries], ['chronicles', baseEntries]]) {
  assert.equal((await setup({ fail }).buildLexiconEntries()).length, expected.length);
}
const duplicate = setup({ preloaded: true });
duplicate.context.window.KROSMOZ_CHRONICLE_LEXICON_ENTRIES = [...chronicleEntries, baseEntries[0]];
assert.equal((await duplicate.buildLexiconEntries()).length, entries.length);

// Toutes les ancres publiées, y compris les anciennes variantes, restent accessibles.
let checkedLinks = 0;
const files = directory => readdirSync(directory, { withFileTypes: true }).flatMap(item =>
  item.isDirectory() ? files(`${directory}/${item.name}`) : [`${directory}/${item.name}`]);
for (const file of files('pages').filter(file => file.endsWith('.html'))) {
  const html = readFileSync(file, 'utf8');
  for (const match of html.matchAll(/href=["'][^"']*lexique(?:\/lexique)?(?:\.html)?(?:\?[^"'#]*)?#([^"']+)["']/g)) {
    assert(loaded.resolveEntryId(match[1]), `${file} : #${match[1]}`);
    checkedLinks++;
  }
}
for (const [fragment, expected] of [
  ['boufbawl', 'boufbowl'], ['trooll', 'trool'], ['archipel-de-vulkania', 'vulkania'],
  ['forgelances', 'forgelance'], ['huppermages', 'huppermage'],
  ['%C3%A9liatropes', 'eliatropes'], ['%C3%AEle-d-otomai', 'ile-dotomai'],
  ['vaal-enthia', 'vaal-enthia'], ['%invalide', null]
]) assert.equal(loaded.resolveEntryId(fragment), expected, fragment);
for (const entry of entries) {
  assert.equal(entry.letter, normalizeSearch(entry.title).charAt(0).toUpperCase(), entry.title);
}
assert.equal(entries.filter(entry => entry.title === 'Grunob').length, 1);
assert.equal(entries.find(entry => entry.title === 'Grunob').image, '/assets/bestiaire/boss/grunob.webp');

const failed = setup({ fail: true });
await assert.rejects(failed.buildLexiconEntries(), /Impossible de charger le lexique/);
const fallback = await setup({ fail: true }).loadIndex();
assert.equal(fallback.length, 1);
assert.equal(fallback[0].title, 'Accueil');

// L'arrivée sur un mot sélectionne sa lettre et révèle une entrée masquée.
const scrollCalls = [];
const toggles = [];
const categorySelections = [];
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
  selectCategory: value => categorySelections.push(value),
  indexLetters: ['A', 'R'].map(letter => ({
    dataset: { letterTarget: letter }, classList: { toggle: (name, active) => toggles.push([letter, active]) }
  })),
  refreshLexicon: () => { refreshCount++; targetEntry.hidden = false; },
  resolveEntryId: loaded.resolveEntryId
});
const scrollToTargetEntry = vm.runInContext(
  extract(lexicon, '  const scrollToTargetEntry =', '  if (backToTop)') + 'scrollToTargetEntry;', navigation
);
scrollToTargetEntry();
assert.equal(scrollCalls.length, 1);
assert.equal(scrollCalls[0].block, 'center');
assert.deepEqual(toggles, [['A', false], ['R', true]]);
assert.equal(refreshCount, 0);
assert.deepEqual(categorySelections, []);
targetEntry.hidden = true;
searchInput.value = 'Bonta';
scrollToTargetEntry();
assert.equal(searchInput.value, '');
assert.equal(targetEntry.hidden, false);
assert.equal(refreshCount, 1);
assert.deepEqual(categorySelections, ['all']);
assert.deepEqual(toggles.slice(2, 4), [['A', false], ['R', true]]);
navigation.window.location.hash = '#inconnu';
scrollToTargetEntry();
assert.equal(scrollCalls.length, 2);

console.log(`Recherche du lexique : ${entries.length} fiches, ${checkedLinks} liens publiés, variantes et chargement partiel vérifiés.`);
