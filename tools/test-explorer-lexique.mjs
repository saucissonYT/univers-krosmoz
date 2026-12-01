import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import vm from 'node:vm';

const context = { window: {} };
vm.createContext(context);
vm.runInContext(readFileSync('data/lexique/entries.js', 'utf8'), context);
const entries = context.window.KROSMOZ_LEXICON_ENTRIES;
context.baseEntries = entries;
context.chronicleEntries = [];
const common = readFileSync('scripts/site-common.js', 'utf8');
const normalizeSearch = vm.runInNewContext(common.slice(
  common.indexOf('  const sharedNormalize ='), common.indexOf('  window.KROSMOZ.helpers =')
) + 'sharedNormalizeSearch;');
context.window.KROSMOZ = { helpers: { normalizeSearch } };
const lexicon = readFileSync('scripts/lexique.js', 'utf8');
const slugifyLexiconEntry = vm.runInContext(lexicon.slice(
  lexicon.indexOf('  const normalizeSearch ='), lexicon.indexOf('  const renderEntries =')
) + 'slugifyLexiconEntry;', context);
const source = readFileSync('scripts/explorer.js', 'utf8');
const section = (start, end) => {
  const from = source.indexOf(start);
  const to = source.indexOf(end, from);
  assert(from >= 0 && to > from, start);
  return source.slice(from, to);
};
const { lexiqueEntries, lexiqueCard, lexiqueBackground } = vm.runInContext(
  section('  const escapeHtml =', '  const sections =')
  + section('  const lexiqueCategory =', '  const galerieImages =')
  + section('  const lexiqueCard =', '  const galerieCard =')
  + '({ lexiqueEntries, lexiqueCard, lexiqueBackground })', context
);

for (const entry of entries) {
  const href = lexiqueCard(entry).match(/href="([^"]+)"/)[1];
  assert.equal(href, `/pages/lexique#${entry.id || slugifyLexiconEntry(entry.title)}`, entry.title);
  if (entry.image) assert(existsSync('.' + entry.image), `${entry.title} : ${entry.image}`);
  if (['monstres', 'objets', 'armes'].includes(entry.category)) {
    assert(!lexiqueCard(entry, true).includes('explorer-lexique-featured'), entry.title);
  }
}
assert(lexiqueCard(entries.find(entry => entry.title === 'Rakoopeur')).includes('href="/pages/lexique#rakoopeur"'));
for (const [title, image] of [
  ['Blops', '/assets/bestiaire/monstres/blop.webp'],
  ['Craqueleur', '/assets/bestiaire/monstres/craqueleur.webp'],
  ['Blop Multicolore Royal', '/assets/bestiaire/boss/blop-multicolore-royal.webp'],
  ['Craqueleur Légendaire', '/assets/bestiaire/boss/craqueleur-legendaire.webp'],
  ['Bonta', '/assets/regions/bonta/bonta.webp']
]) {
  const entry = entries.find(item => item.title === title);
  assert.equal(lexiqueBackground(entry), image, title);
  assert.equal(lexiqueBackground({ ...entry, description: 'Sufokia, mer, forêt et Wakfu' }), image);
}
assert(lexiqueCard({ title: 'Sans illustration', category: 'lieux' }).includes('--lexique-bg: none'));
for (let i = 0; i < 25; i++) {
  const selected = lexiqueEntries();
  assert.equal(selected.length, 5);
  assert.equal(new Set(selected).size, 5);
  assert(!['monstres', 'objets', 'armes'].includes(selected[0].category));
  assert.equal(new Set(selected.map(entry => entry.category)).size, 5);
  assert(selected.every(entry => entry.image));
}
context.window.KROSMOZ_LEXICON_ENTRIES = entries.filter(entry => ['monstres', 'objets', 'armes'].includes(entry.category));
const restricted = lexiqueEntries();
assert.equal(restricted.length, 3);
assert.equal(new Set(restricted.map(entry => entry.category)).size, 3);
assert(restricted.every(entry => !lexiqueCard(entry, true).includes('explorer-lexique-featured')));
context.window.KROSMOZ_LEXICON_ENTRIES = entries.filter(entry => entry.category === 'lieux');
assert.equal(lexiqueEntries().length, 1);
context.window.KROSMOZ_LEXICON_ENTRIES = entries.filter(entry => !entry.image);
assert.equal(lexiqueEntries().length, 0);
context.window.KROSMOZ_LEXICON_ENTRIES = [];
assert.equal(lexiqueEntries().length, 0);
console.log('Lexique : uniquement des fiches illustrées, une par catégorie, aucun monstre ni objet dans la grande fiche.');
