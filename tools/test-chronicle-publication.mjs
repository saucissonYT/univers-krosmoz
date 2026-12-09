import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import { Writable } from 'node:stream';
import { finished } from 'node:stream/promises';
import { serveStatic } from '../lib/server/static.mjs';
import { buildPublication, compareChronicles, participantHref, linkStory, workHref, renderWorkSource, groupedWorkSlug } from './generate-character-chronicles.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const read = file => readFileSync(resolve(root, file), 'utf8');
const catalogue = JSON.parse(read('data/chroniques/catalogue.json'));
assert.deepEqual([
  'quête DOFUS', 'épisode 10', 'épisodes 37 et 45', 'épisode 2', 'épisodes 27 à 29'
].map(source => ({source})).sort(compareChronicles).map(story => story.source), [
  'épisode 2', 'épisode 10', 'épisodes 27 à 29', 'épisodes 37 et 45', 'quête DOFUS'
]);
const hasPage = id => existsSync(resolve(root, `pages/personnages/${id}.html`));
// Le support des œuvres reste testé même lorsqu'aucun épisode de Kerubim n'est publié.
const series = {
  source: 'série DOFUS, Aux trésors de Kerubim, épisode 2',
  work: { slug: groupedWorkSlug, title: 'Aux trésors de Kerubim' },
};
assert.equal(workHref(series, () => true), '../histoire/dofus-aux-tresors-kerubim');
assert.equal(workHref(series, () => false), null);
assert.equal(workHref(catalogue.chronicles[0], () => true), null);
assert.ok(renderWorkSource(series, workHref(series, () => true)).includes('<a href="../histoire/dofus-aux-tresors-kerubim">Aux trésors de Kerubim</a>'));
assert.equal(renderWorkSource(series, null), series.source);
for (const [file, generated] of buildPublication(root)) {
  assert.equal(read(file), generated, `Publication désynchronisée : ${file}`);
}

const gralahad = catalogue.participants.gralahad;
assert.equal(participantHref('gralahad', gralahad, () => false), '../lexique/lexique#gralahad');
assert.equal(participantHref('gralahad', gralahad, () => true), 'gralahad');
assert.equal(participantHref('luis', catalogue.participants.luis, hasPage), 'luis');
assert.throws(() => participantHref('inconnu', {name:'Inconnu'}, () => false), /Définition courte/);

const miniature = { gralahad, luis: catalogue.participants.luis };
const linked = linkStory('<p>Gralahad voit <a href="luis">Luis</a>. Gralahad repart. Luis attend.</p><details>Gralahad</details>',
  ['gralahad','luis'], miniature, { gralahad:'../lexique/lexique#gralahad', luis:'luis' });
assert.equal((linked.match(/href="..\/lexique\/lexique#gralahad"/g) || []).length, 1);
assert.equal((linked.match(/href="luis"/g) || []).length, 1);
assert.ok(linked.endsWith('<details>Gralahad</details>'));

const templates = new Map();
for (const [id] of Object.entries(catalogue.participants).filter(([id]) => hasPage(id))) {
  const html = read(`pages/personnages/${id}.html`);
  const selected = catalogue.chronicles.filter(story => story.participants.includes(id) && story.work?.slug !== groupedWorkSlug);
  const expected = selected.map(story => story.slug).sort();
  const relocated = catalogue.chronicles.filter(story => story.participants.includes(id) && story.work?.slug === groupedWorkSlug);
  if (relocated.length) {
    assert.ok(html.includes(`href="../histoire/${groupedWorkSlug}#chroniques"`));
    const moved = html.match(/data-moved-chronicles="([^"]+)"/)[1].split(' ');
    assert.deepEqual(moved.sort(), relocated.map(story => story.slug).sort());
  }
  const actual = [...html.matchAll(/<template id="chronique-([^"]+)">/g)].map(match => match[1]).sort();
  assert.deepEqual(actual, expected, `Chroniques attribuées à ${id}`);
  assert.equal((html.match(/id="chroniques"/g) || []).length, 1);
  assert.equal((html.match(/scripts\/character-chronicles\.js/g) || []).length, 1);
  const section = html.split('<section class="character-chronicles"')[1].split('</section>')[0];
  const cardOrder = [...section.matchAll(/href="\?bio=complete&amp;chronique=([^"]+)"/g)].map(match => match[1]);
  assert.deepEqual(cardOrder, selected
    .sort(compareChronicles).map(story => story.slug), `Ordre des épisodes sur la fiche ${id}`);
  let anchorDepth = 0;
  for (const [tag] of section.matchAll(/<\/?a(?:\s[^>]*|)>/g)) {
    anchorDepth += tag.startsWith('</') ? -1 : 1;
    assert.ok(anchorDepth >= 0 && anchorDepth <= 1, 'Les liens vers une œuvre ne doivent pas être imbriqués dans les liens vers les récits');
  }
  assert.equal(anchorDepth, 0);
  for (const slug of actual) {
    const text = html.split(`<template id="chronique-${slug}">`)[1].split('</template>')[0].trim().replace(/\r\n/g, '\n');
    if (templates.has(slug)) assert.equal(text, templates.get(slug), `Récit divergent : ${slug}`);
    templates.set(slug, text);
    const sources = text.split('<details class="bio-sources">')[1];
    assert.ok((sources.match(/<li>/g) || []).length <= 2);
    assert.ok(!/otakia|fandom|wikia|wikipedia/i.test(sources));
    for (const [, href] of text.matchAll(/href="([^"]+)"/g)) {
      if (/^https?:/.test(href)) continue;
      const target = href.split('#')[0];
      assert.ok(existsSync(resolve(root, 'pages/personnages', target + '.html')), `Lien absent : ${href}`);
    }
  }
}
assert.ok(templates.get('shushu-et-lulu').includes('<a href="../lexique/lexique#gralahad">Gralahad</a>'));
assert.ok(templates.get('shushu-et-lulu').includes('<a href="luis">Luis</a>'));

// Les épisodes sont publiés une seule fois sur la fiche de la série, avec des liens adaptés.
const workHtml = read(`pages/histoire/${groupedWorkSlug}.html`);
const episodes = catalogue.chronicles.filter(story => story.work?.slug === groupedWorkSlug).sort(compareChronicles);
assert.deepEqual([...workHtml.matchAll(/href="\?bio=complete&amp;chronique=([^"]+)"/g)].map(match => match[1]), episodes.map(story => story.slug));
assert.equal((workHtml.match(/<template id="chronique-/g) || []).length, episodes.length);
for (const story of episodes) {
  assert.ok(!templates.has(story.slug), `Récit encore présent dans une fiche personnage : ${story.slug}`);
  const text = workHtml.split(`<template id="chronique-${story.slug}">`)[1].split('</template>')[0];
  for (const [, href] of text.matchAll(/href="([^"]+)"/g)) {
    if (/^https?:/.test(href)) continue;
    assert.ok(existsSync(resolve(root, 'pages/histoire', href.split('#')[0] + '.html')), `Lien déplacé absent : ${href}`);
  }
}

const lexiconContext = {window:{}};
vm.runInNewContext(read('data/lexique/chronicle-entries.js'), lexiconContext);
const entries = lexiconContext.window.KROSMOZ_CHRONICLE_LEXICON_ENTRIES;
assert.equal(entries.find(entry => entry.id === 'gralahad').description, catalogue.participants.gralahad.lexicon.description);
assert.equal(entries.length, Object.keys(catalogue.participants).filter(id => !hasPage(id)).length);
const ids = new Set(entries.map(entry => entry.id));
// Les récits peuvent également viser une entrée du lexique général.
vm.runInNewContext(read('data/lexique/entries.js'), lexiconContext);
for (const entry of lexiconContext.window.KROSMOZ_LEXICON_ENTRIES) {
  ids.add(entry.id || entry.title.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, ''));
}
for (const text of templates.values()) {
  for (const [, id] of text.matchAll(/href="..\/lexique\/lexique#([^"]+)"/g)) assert.ok(ids.has(id), `Entrée de lexique absente : ${id}`);
}

// Une arrivée par ancre rend l'entrée visible même après un filtre de recherche.
const lexiconScript = read('scripts/lexique.js');
const from = lexiconScript.indexOf('  const scrollToTargetEntry = () => {');
const to = lexiconScript.indexOf('  if (backToTop)', from);
let scrolled = false;
let selectedCategory = 'personnages';
const target = {hidden:true, dataset:{letter:'G'}, classList:{contains:name=>name==='lexicon-entry'}, scrollIntoView:options=>{scrolled=options.block==='center';}};
const searchInput = {value:'autre mot'};
vm.runInNewContext(lexiconScript.slice(from, to) + '\nscrollToTargetEntry();', {
  window:{location:{hash:'#gralahad'}}, document:{getElementById:id=>id==='gralahad'?target:null},
  resolveEntryId:id=>id==='gralahad'?'gralahad':'',
  searchInput, selectCategory:value=>{selectedCategory=value;}, indexLetters:[], refreshLexicon:()=>{target.hidden=false;},
});
assert.equal(searchInput.value, '');
assert.equal(selectedCategory, 'all');
assert.equal(target.hidden, false);
assert.equal(scrolled, true);
// Le fichier complémentaire doit être public ; le catalogue d'édition reste privé.
for (const [url, expected] of [['/data/lexique/chronicle-entries.js',200], ['/data/chroniques/catalogue.json',404]]) {
  let status;
  const request = {url,method:'HEAD',headers:{host:'univers-krosmoz.fr'},socket:{remoteAddress:'203.0.113.42'}};
  const response = new Writable({write(chunk, encoding, callback){callback();}});
  response.req = request;
  response.writeHead = code => {status=code;};
  await serveStatic(request, response);
  await finished(response);
  assert.equal(status, expected, url);
}
console.log('Publication partagée, liens fiche/lexique, ancres et deux sources maximum : vérifiés.');
