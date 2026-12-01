import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const root = new URL('../', import.meta.url);
const source = readFileSync(new URL('scripts/character-chronicles.js', root), 'utf8');
class Template {
  constructor(slug) { this.content = { cloneNode: () => ({ story: slug }) }; }
}

function fixture({ count = 4, missing = -1, search = '', character = 'Lou', sectionPresent = true, moved = false, history = false } = {}) {
  const templates = new Map();
  const cards = Array.from({ length: count }, (_, index) => {
    const slug = `recit-${index}`;
    const item = { hidden: true };
    if (index !== missing) templates.set(`chronique-${slug}`, new Template(slug));
    return {
      href: `https://example.test/pages/personnages/lou?bio=complete&chronique=${slug}`,
      hidden: true,
      item,
      closest: selector => selector === '.character-chronicle-item' ? item : null,
      dataset: { participants: 'Lou · Kerubim Crépin' },
      querySelector: selector => selector === 'strong'
        ? { textContent: `Récit ${index}` }
        : { src: 'https://example.test/assets/mini.webp', dataset: { heroSrc: '../../assets/grand.webp' } },
    };
  });
  const attributes = new Map();
  const button = {
    hidden: true,
    setAttribute: (key, value) => attributes.set(key, value),
    getAttribute: key => attributes.get(key),
    addEventListener: (event, callback) => { button[event] = callback; },
  };
  const section = {
    id: 'chroniques', dataset: { characterName: character }, hidden: false,
    querySelectorAll: () => cards, querySelector: () => button,
  };
  if (moved) Object.assign(section.dataset, { movedChronicles: 'recit-1', workHref: '../histoire/dofus-aux-tresors-kerubim' });
  const bio = { replaceChildren: content => { bio.content = content; } };
  const hero = { style: { setProperty(key, value) { this[key] = value; } } };
  const back = {};
  const historyPanel = history ? Object.assign(bio, { querySelector: () => back, append: node => { bio.back = node; } }) : null;
  const location = { search, pathname: history ? '/pages/histoire/dofus-aux-tresors-kerubim' : '/pages/personnages/lou', replace: href => { location.redirect = href; } };
  const title = { textContent: character };
  const subtitle = { textContent: 'Biographie' };
  const classes = new Set();
  const document = {
    readyState: 'complete', baseURI: 'https://example.test/pages/personnages/lou',
    body: { classList: { add: value => classes.add(value) } },
    querySelector: selector => ({
      '.character-chronicles': sectionPresent ? section : null,
      '.hero-name': title, '.bio-text': history ? null : bio, '.character-hero-bg': history ? null : hero,
      '.history-detail-panel': historyPanel, '.history-detail-hero': hero,
      '.bio-panel > .back-link': back,
      '.krosmoz-reading-heading': { setAttribute() {} },
    })[selector],
    querySelectorAll: selector => selector.startsWith('.hero-name') ? [title] : [subtitle],
    getElementById: id => templates.get(id),
  };
  vm.runInNewContext(source, {
    document, URL, URLSearchParams, HTMLTemplateElement: Template,
    window: { location },
  });
  return { section, cards, button, bio, hero, back, title, subtitle, document, classes, templates, location };
}

assert.doesNotThrow(() => fixture({ sectionPresent: false }));
assert.equal(fixture({ count: 0 }).section.hidden, true);
for (const count of [1, 2, 3, 4]) {
  const result = fixture({ count });
  assert.equal(result.cards.filter(card => !card.hidden).length, count);
  assert.equal(result.button.hidden, true);
}
const expandable = fixture({ count: 6 });
assert.equal(expandable.cards.filter(card => !card.hidden).length, 4);
assert.equal(expandable.cards.filter(card => !card.item.hidden).length, 4);
assert.equal(expandable.button.hidden, false);
expandable.button.click();
assert.equal(expandable.cards.filter(card => !card.hidden).length, 6);
assert.equal(expandable.cards.filter(card => !card.item.hidden).length, 6);
assert.equal(expandable.button.getAttribute('aria-expanded'), 'true');
expandable.button.click();
assert.equal(expandable.cards.filter(card => !card.hidden).length, 4);
assert.equal(expandable.cards.filter(card => !card.item.hidden).length, 4);
assert.equal(fixture({ missing: 2 }).cards[2].hidden, true);

const reading = fixture({ search: '?bio=complete&chronique=recit-1' });
assert.equal(reading.title.textContent, 'Récit 1');
assert.equal(reading.subtitle.textContent, 'Lou · Kerubim Crépin');
assert.equal(reading.document.title, 'Récit 1 — Lou | Univers Krosmoz');
assert.equal(reading.bio.content.story, 'recit-1');
assert.equal(reading.hero.style.backgroundImage, 'url("https://example.test/assets/grand.webp")');
assert.equal(reading.back.href, '/pages/personnages/lou#chroniques');
assert.equal(reading.back.textContent, 'Retour aux chroniques de Lou');
assert.ok(reading.classes.has('character-chronicle-reading'));
const workReading = fixture({ history: true, search: '?bio=complete&chronique=recit-1' });
assert.equal(workReading.bio.content.story, 'recit-1');
assert.equal(workReading.hero.style['--hero-image'], 'url("https://example.test/assets/grand.webp")');
assert.equal(workReading.back.href, '/pages/histoire/dofus-aux-tresors-kerubim#chroniques');
assert.equal(workReading.bio.back, workReading.back);
assert.equal(workReading.section.hidden, true);
assert.ok(workReading.classes.has('history-chronicle-reading'));
assert.equal(fixture({ moved: true, count: 0 }).section.hidden, false);
assert.equal(fixture({ moved: true, search: '?bio=complete&chronique=recit-1' }).location.redirect,
  'https://example.test/pages/histoire/dofus-aux-tresors-kerubim?bio=complete&chronique=recit-1');
assert.equal(fixture({ moved: true, search: '?bio=complete&chronique=inconnu' }).location.redirect, undefined);
for (const search of ['', '?bio=complete', '?bio=complete&chronique=inconnu', '?chronique=recit-0']) {
  const result = fixture({ search });
  assert.equal(result.bio.content, undefined);
  assert.equal(result.title.textContent, 'Lou');
}

// Le système commun de votes reconnaît les récits de tout personnage.
const common = readFileSync(new URL('scripts/site-common.js', root), 'utf8');
const start = common.indexOf('  const getPageLikeTarget = () => {');
const end = common.indexOf('  const hydratePageLikeBadges', start);
function voteTarget(search, pathname = '/pages/personnages/lou') {
  return vm.runInNewContext(common.slice(start, end) + '\ngetPageLikeTarget();', {
    currentPath: pathname, URLSearchParams, HTMLTemplateElement: Template,
    window: { location: { search } },
    document: {
      getElementById: id => reading.templates.get(id),
      body: { classList: { contains: () => false } }, querySelector: () => ({}),
    },
  });
}
assert.equal(voteTarget('?bio=complete&chronique=recit-1'), null);
assert.equal(voteTarget('?bio=complete&chronique=recit-1', '/pages/personnages/kerubim-crepin'), null);
assert.equal(voteTarget('?bio=complete').mode, 'vote');
assert.equal(voteTarget('?bio=complete&chronique=inconnu').mode, 'vote');
assert.equal(voteTarget('').mode, 'summary');

// Vérification des récits réellement publiés et de leurs ressources locales.
const pageUrl = new URL('pages/personnages/kerubim-crepin.html', root);
const html = readFileSync(pageUrl, 'utf8');
assert.ok(!html.includes('chronique-de-test'));
assert.ok(html.includes('data-character-name="Kerubim Crépin"'));
const slugs = [...html.matchAll(/href="\?bio=complete&amp;chronique=([^"]+)"/g)].map(match => match[1]);
const catalogue = JSON.parse(readFileSync(new URL('data/chroniques/catalogue.json', root), 'utf8'));
assert.deepEqual(slugs.sort(), catalogue.chronicles.filter(story => story.participants.includes('kerubim-crepin') && story.work?.slug !== 'dofus-aux-tresors-kerubim').map(story => story.slug).sort());
for (const slug of slugs) assert.ok(html.includes(`<template id="chronique-${slug}">`));
for (const [, resource] of html.matchAll(/(?:src|data-hero-src|href)="([^"?#]+\.(?:js|css|webp))(?:\?[^" ]*)?"/g)) {
  if (!resource.startsWith('http')) assert.ok(existsSync(fileURLToPath(new URL(resource, pageUrl))), resource);
}
console.log('Chroniques : pagination, lecture multi-personnages, bannières, votes et contenus publiés vérifiés.');
