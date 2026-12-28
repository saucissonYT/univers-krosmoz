import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import { execFileSync } from 'node:child_process';
import { applyConfirmedGroups, confirmedGroupMembers, confirmedGroupsFor, excludedGroupMembers, characterClassMatches } from './confirmed-character-groups.mjs';

assert.ok(characterClassMatches('iop gardien-des-mois', 'gardien-des-mois'));
assert.ok(characterClassMatches('Énutrof, Gardien des mois', 'gardien-des-mois'));
assert.ok(characterClassMatches('dragon-eliatrope', 'dragon'));
assert.ok(characterClassMatches('dragon-eliatrope', 'eliatrope'));
assert.ok(!characterClassMatches('eliotrope', 'eliatrope'));
assert.ok(!characterClassMatches('gardien-des-moisin', 'gardien-des-mois'));

const root = fileURLToPath(new URL('../', import.meta.url));
const fixture = fs.mkdtempSync(path.join(os.tmpdir(), 'krosmoz-groupes-'));
const read = file => fs.readFileSync(path.join(fixture, file), 'utf8');
const write = (file, value) => fs.writeFileSync(path.join(fixture, file), value, 'utf8');
try {
  for (const dir of ['pages/personnages', 'pages/groupes']) fs.cpSync(path.join(root, dir), path.join(fixture, dir), { recursive: true });
  for (const file of ['data/krosmoz-dle.json', 'data/personnages/character-links.json', 'data/search/search-data.js']) {
    fs.mkdirSync(path.dirname(path.join(fixture, file)), { recursive: true });
    fs.copyFileSync(path.join(root, file), path.join(fixture, file));
  }
  fs.mkdirSync(path.join(fixture, 'assets/personnages/membres'), { recursive: true });
  for (const slug of new Set(Object.values(confirmedGroupMembers).flat())) write(`assets/personnages/membres/${slug}.webp`, 'portrait de test');

  // Reproduire le défaut multi-classe et une appartenance éditoriale manquante,
  // même lorsque les fichiers réels ont déjà été corrigés.
  const indexFile = 'pages/personnages/personnages.html';
  let index = read(indexFile);
  for (const [slug, group] of [['sumens', 'gardiens-des-mois'], ['adamai', 'conseil-des-six'], ['atone', 'fratrie-des-oublies']]) {
    const re = new RegExp(`(<a class="character-card" href="/pages/personnages/${slug}"[^>]*>)`);
    index = index.replace(re, tag => {
      const groups = tag.match(/data-group="([^"]*)"/)[1].split(' ');
      const labels = tag.match(/data-group-label="([^"]*)"/)[1].split('||');
      const position = groups.indexOf(group);
      assert.notEqual(position, -1);
      groups.splice(position, 1);
      labels.splice(position, 1);
      return tag.replace(/data-group="[^"]*"/, `data-group="${groups.join(' ')}"`)
        .replace(/data-group-label="[^"]*"/, `data-group-label="${labels.join('||')}"`);
    });
  }
  // Réintroduire une confusion entre une apparition dans la série et la compagnie.
  index = index.replace(/<a class="character-card" href="\/pages\/personnages\/cire-momore"[^>]*>/,
    tag => tag.replace('data-group="" data-group-label=""', 'data-group="lancedur" data-group-label="Lance Dur"'));
  write(indexFile, index);
  const company = 'pages/groupes/lancedur.html';
  write(company, read(company).replace(/<div class="region-characters-grid"[^>]*>/,
    '$&<a class="character-card region-character-card" href="../personnages/cire-momore">Cire Momore</a>'));
  const travelers = 'pages/groupes/voyageurs-dimensionnels.html';
  write(travelers, read(travelers).replace(/<a class="character-card[^>]*href="\.\.\/personnages\/echo"[^>]*>[\s\S]*?<\/a>/, ''));

  const uncertain = ['pandora', 'major-qiu', 'jiva', 'bilby', 'mylaise', 'bordegann', 'galanthe', 'roi-beldarion', 'rotalstrom'];
  const preserved = new Map(uncertain.map(slug => [slug, read(`pages/personnages/${slug}.html`)]));
  const memberPortrait = read(travelers).match(/<img[^>]*alt="Major Qiu"[^>]*>/)?.[0];
  const lexiconMembers = read(travelers).match(/<ul class="group-lexicon-members"[\s\S]*?<\/ul>/)?.[0];
  const before = read(indexFile);
  const preview = applyConfirmedGroups(fixture, { check: true });
  assert.ok(preview.files.length > 0);
  assert.equal(read(indexFile), before, 'Le contrôle ne doit rien écrire');
  const result = applyConfirmedGroups(fixture);
  assert.equal(result.characters, new Set([...Object.values(confirmedGroupMembers).flat(), ...Object.values(excludedGroupMembers).flat()]).size);

  const dle = JSON.parse(read('data/krosmoz-dle.json'));
  const related = JSON.parse(read('data/personnages/character-links.json')).relatedCharacters;
  const context = { window: {} };
  vm.runInNewContext(read('data/search/search-data.js'), context);
  for (const slug of new Set(Object.values(confirmedGroupMembers).flat())) {
    const tag = read(indexFile).match(new RegExp(`<a class="character-card" href="/pages/personnages/${slug}"[^>]*>`))?.[0];
    const groups = tag.match(/data-group="([^"]*)"/)[1].split(' ');
    const labels = tag.match(/data-group-label="([^"]*)"/)[1].split('||');
    for (const group of confirmedGroupsFor(slug)) assert.ok(groups.includes(group), `${slug} : ${group}`);
    assert.equal(new Set(groups).size, groups.length, `Pas de doublon : ${slug}`);
    const fiche = read(`pages/personnages/${slug}.html`);
    const field = fiche.match(/info-label">Groupe<\/div>\s*<div class="info-value">([\s\S]*?)<\/div>/)[1];
    const links = [...field.matchAll(/<a\b[^>]*href="([^"]+)"[^>]*>([^<]+)<\/a>/g)];
    assert.equal(links.length, groups.length, slug);
    for (const [i, id] of groups.entries()) {
      const href = fs.existsSync(path.join(fixture, 'pages/groupes', id + '.html'))
        ? '../groupes/' + id : '/personnages?group=' + id;
      assert.equal(links[i][1], href, slug);
      assert.equal(links[i][2].localeCompare(labels[i], 'fr', { sensitivity: 'base' }), 0, slug);
    }
    const row = dle.find(row => row.slug === slug);
    if (row) assert.deepEqual(row.groupe, labels);
    const linked = related.find(row => row.href === slug);
    if (linked) assert.deepEqual(linked.groups, labels);
    const searched = context.window.KROSMOZ_SEARCH_DATA.find(row => row.href.endsWith('/' + slug));
    if (searched) for (const label of labels) assert.ok(searched.keywords.includes(label));
  }
  for (const [slug, original] of preserved) assert.equal(read(`pages/personnages/${slug}.html`), original, `Cas réservé intact : ${slug}`);
  assert.match(read('pages/personnages/major-qiu.html'), /groupes\/veilleurs/, 'Ne pas trancher le groupe incertain de Qiu');
  assert.match(read('pages/personnages/adamai.html'), /Ancienne appartenance/);
  assert.match(read('pages/personnages/bethel-akarna.html'), /href="\.\.\/groupes\/trepamorts"/);
  assert.doesNotMatch(read('pages/personnages/bethel-akarna.html'), /\/personnages\?group=trepamorts/);
  assert.match(read('pages/personnages/mandhal.html'), /\/personnages\?group=bande-de-taures/);
  assert.equal(read(travelers).match(/<img[^>]*alt="Major Qiu"[^>]*>/)?.[0], memberPortrait, 'Préserver le portrait et sa version');
  assert.equal(read(travelers).match(/<ul class="group-lexicon-members"[\s\S]*?<\/ul>/)?.[0], lexiconMembers, 'Préserver les membres du lexique');
  assert.equal((read(travelers).match(/<a class="character-card[^"]*" href="\.\.\/personnages\/echo"/g) || []).length, 1);
  assert.match(read(travelers), /href="\.\.\/personnages\/echo">Explorancienne<\/a>/);
  assert.deepEqual(applyConfirmedGroups(fixture, { check: true }).files, [], 'Une seconde génération ne doit rien modifier');
  const stableIndex = read(indexFile);
  execFileSync(process.execPath, [path.join(root, 'tools/apply-character-groups.mjs')], { cwd: fixture });
  assert.equal(read(indexFile), stableIndex, 'La commande par défaut doit être ciblée et idempotente');
  for (const [slug, original] of preserved) assert.equal(read(`pages/personnages/${slug}.html`), original);
  // Vérifier le catalogue en service avant de tester sa reconstruction dans la copie.
  const membersByGroup = new Map();
  const labelsBySlug = new Map([...stableIndex.matchAll(/<a class="character-card" href="\/pages\/personnages\/([^"]+)"[^>]*data-group="([^"]*)" data-group-label="([^"]*)"/g)]
    .map(([, slug, ids, value]) => {
      const labels = value.split('||').filter(Boolean);
      const groups = ids.split(' ').filter(Boolean);
      assert.equal(labels.length, groups.length, `Un libellé par groupe : ${slug}`);
      assert.ok(labels.every(label => !label.includes(',') && !/^aucun groupe/i.test(label)), slug);
      for (const id of groups) {
        if (!membersByGroup.has(id)) membersByGroup.set(id, new Set());
        membersByGroup.get(id).add(slug);
      }
      const field = read(`pages/personnages/${slug}.html`).match(/info-label">Groupe<\/div>\s*<div class="info-value">([\s\S]*?)<\/div>/)[1];
      const text = field.replace(/<[^>]*>/g, '').replace(' (ancienne apprentie)', '').trim();
      assert.equal(text.localeCompare(labels.join(', ') || 'Aucun groupe', 'fr', { sensitivity: 'base' }), 0, `Fiche : ${slug}`);
      return [slug, labels];
    }));
  assert.ok(labelsBySlug.size >= dle.length);
  // Le panneau de gauche retient le premier groupe qui possède d'autres membres.
  const expectedPanels = {
    'Les Shushus': ['naima', 'infectious', 'pashups'],
    'Les Sacrieurs': ['silas'],
    'Les Iops': ['jeanjean'],
    'Les Sadidas': ['pedili', 'swen-flowa'],
    'Les Eniripsas': ['brumenie', 'elexter'],
    'Les Roublards': ['robber-smisse'],
    'Les Enutrofs': ['atilah-stroud'],
    'Les Flaqueux': ['aureal', 'chinopet', 'jackapal'],
    'Les Monstres': ['manitou-zoth'],
    'Milieu du Boufbowl': ['shura', 'ekmo'],
  };
  for (const [label, slugs] of Object.entries(expectedPanels)) {
    for (const slug of slugs) {
      const peers = related.filter(row => row.href !== slug);
      const group = labelsBySlug.get(slug).find(name => peers.some(row => row.groups.includes(name)));
      assert.equal(group, label, `Panneau de groupe de ${slug}`);
      assert.ok(peers.filter(row => row.groups.includes(group)).length >= 3, `Trois portraits pour ${slug}`);
    }
  }
  assert.deepEqual(labelsBySlug.get('shak-shaka'), []);
  assert.deepEqual(labelsBySlug.get('manitou-zoth'), ['Les Monstres']);
  assert.deepEqual(labelsBySlug.get('ekmo'), ['Milieu du Boufbowl']);
  assert.deepEqual(labelsBySlug.get('monsieur-m'), ['Les Brâkmariens', 'Milieu du Boufbowl']);
  for (const slug of ['khan-karkass', 'ruel-stroud']) assert.ok(membersByGroup.get('milieu-du-boufbowl').has(slug));
  assert.deepEqual(labelsBySlug.get('prince-de-brakmar'), ['Les Srams', 'Les Brâkmariens']);
  for (const slug of ['bechamel', 'marmiton', 'welsh-sheran-sharm', 'mou', 'chabichou']) {
    assert.ok(membersByGroup.get('habitants-de-brassica').has(slug));
  }
  assert.ok(membersByGroup.get('armee-de-nox').has('igole'));
  assert.ok(membersByGroup.get('compagnons-de-kerubim').has('kerubim-crepin'));
  assert.ok(!membersByGroup.get('brak-n-black').has('tendynite'));
  for (const id of ['milieu-du-boufbowl', 'armee-de-nox', 'armee-de-bonta', 'compagnons-de-kerubim', 'brak-n-black', 'trepamorts']) {
    assert.ok(read(indexFile).includes('href="/pages/groupes/' + id + '"'), id);
    assert.ok(read('pages/groupes/' + id + '-biographie.html').includes('href="' + id + '"'), id);
  }
  assert.equal(related.find(row => row.href === 'ekmo').classLabel, 'Inconnu');
  assert.doesNotMatch(read('pages/personnages/ekmo.html'), /sacrieur/i);
  assert.doesNotMatch(context.window.KROSMOZ_SEARCH_DATA.find(row => row.href.endsWith('/ekmo')).keywords, /sacrieur/i);
  assert.ok(membersByGroup.get('sacrieurs').has('kriss-la-krass'));
  for (const id of ['siamwa-lekama', 'boufrogs-noirs', 'scorbutes', 'zoths']) {
    assert.ok(!membersByGroup.has(id), `Catégorie retirée : ${id}`);
  }
  assert.equal((stableIndex.match(/class="[^"]*p2-group-card" href="\/pages\/groupes\/flaqueux"/g) || []).length, 1);
  assert.match(read('pages/groupes/flaqueux-biographie.html'), /href="flaqueux"/);
  assert.deepEqual([...membersByGroup.get('flaqueux')].sort(), ['aureal', 'chinopet', 'jackapal', 'percimol']);
  for (const slug of membersByGroup.get('flaqueux')) {
    assert.ok(read(`pages/personnages/${slug}.html`).includes('href="../groupes/flaqueux"'), `Lien des Flaqueux sur ${slug}`);
  }
  for (const [id, excluded] of Object.entries(excludedGroupMembers)) {
    for (const slug of excluded) assert.ok(!membersByGroup.get(id)?.has(slug), `${slug} ne fait pas partie de ${id}`);
  }
  for (const id of ['trepasseurs', 'culte-ogrest', 'bestiale']) {
    const page = read(`pages/groupes/${id}.html`);
    const cards = [...page.matchAll(/<a [^>]*data-related-character[^>]*href="\.\.\/personnages\/([^"]+)"/g)];
    assert.deepEqual(cards.map(match => match[1]).sort(), [...excludedGroupMembers[id]].sort());
    assert.doesNotMatch(page, /Membres de ce groupe/);
  }
  assert.match(read('pages/personnages/cire-momore.html'), /info-label">Apparitions[\s\S]*?>Lance Dur<\/a>/);
  assert.doesNotMatch(read('pages/personnages/volkaragnar.html'), /Ancienne appartenance à la Fratrie/);
  assert.deepEqual(labelsBySlug.get('mandhal'), ['Bande de Taures', 'Les Monstres']);
  assert.deepEqual(labelsBySlug.get('pym-eoliath'), ['Les Sacrieurs']);
  assert.equal(membersByGroup.get('demons-heures').size, 24);
  for (const [id, members] of membersByGroup) {
    const file = `pages/groupes/${id}.html`;
    if (!fs.existsSync(path.join(fixture, file))) continue;
    const grid = [...read(file).matchAll(/<a\b[^>]*class="character-card[^"]*"[^>]*href="[^"]*\/personnages\/([^"?#]+)"/g)];
    assert.deepEqual(grid.map(match => match[1]).sort(), [...members].sort(), `Membres du groupe : ${id}`);
  }
  for (const row of dle) {
    const expected = row.slug === 'brouce-boulgoure' ? [] : labelsBySlug.get(row.slug);
    assert.deepEqual(row.groupe, expected, `Affiliations DLE : ${row.slug}`);
  }
  assert.deepEqual(new Set(related.map(row => row.href)), new Set(labelsBySlug.keys()), 'Toutes les fiches sont disponibles dans le catalogue');
  for (const row of related) assert.deepEqual(row.groups, labelsBySlug.get(row.href), `Fiches liées : ${row.href}`);
  assert.deepEqual(labelsBySlug.get('cornu-mollu'), ['Les Iops', 'Les Sadidas', 'L’Armée des Morts-Croisés']);
  assert.deepEqual(labelsBySlug.get('lupa'), ['Les Sacrieurs', 'La Fratrie des Oubliés']);
  execFileSync(process.execPath, [path.join(root, 'tools/build-krosmoz-dle-data.mjs')], { cwd: fixture });
  const rebuilt = JSON.parse(read('data/krosmoz-dle.json'));
  for (const catalog of [dle, rebuilt]) {
    assert.ok(catalog.find(row => row.slug === 'prince-de-brakmar').groupLinks.some(link => link.href === '/pages/groupes/brakmariens'));
    for (const slug of membersByGroup.get('flaqueux')) {
      assert.ok(catalog.find(row => row.slug === slug).groupLinks.some(link => link.href === '/pages/groupes/flaqueux'));
    }
    const ekmo = catalog.find(row => row.slug === 'ekmo');
    assert.equal(ekmo.classe, 'Inconnu');
    assert.ok(!ekmo.groupLinks.some(link => link.href.endsWith('/sacrieurs')));
  }
  assert.equal(rebuilt.length, labelsBySlug.size);
  const previous = new Map(dle.map(row => [row.slug, row]));
  for (const row of rebuilt) {
    assert.deepEqual(row.groupe, labelsBySlug.get(row.slug), `Groupes après reconstruction : ${row.slug}`);
    assert.ok(!row.classe.includes('�'), `Classe lisible : ${row.slug}`);
    const original = previous.get(row.slug);
    for (const key of ['region', 'status', 'hint', 'hintStatus', 'availableFrom', 'apparitions', 'appearanceLinks']) {
      assert.deepEqual(row[key], original[key], `Champ ${key} conservé : ${row.slug}`);
    }
    assert.ok(!('univers' in row), `Ancienne colonne absente : ${row.slug}`);
  }
  console.log('Groupes : classes composées, synchronisation, liens, conservation des cas réservés et idempotence validés.');
} finally {
  // Répertoire de test créé par ce script sous le répertoire temporaire système.
  fs.rmSync(fixture, { recursive: true, force: true });
}
