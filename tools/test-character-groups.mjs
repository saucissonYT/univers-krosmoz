import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import { execFileSync } from 'node:child_process';
import { applyConfirmedGroups, confirmedGroupMembers, confirmedGroupsFor, characterClassMatches } from './confirmed-character-groups.mjs';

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
  for (const [slug, group, label] of [['sumens', 'enutrofs', 'Les Enutrofs'], ['adamai', 'dragons', 'Les Dragons']]) {
    const re = new RegExp(`(<a class="character-card" href="/pages/personnages/${slug}"[^>]*>)`);
    index = index.replace(re, tag => tag.replace(/data-group="[^"]*"/, `data-group="${group}"`).replace(/data-group-label="[^"]*"/, `data-group-label="${label}"`));
  }
  write(indexFile, index);
  const travelers = 'pages/groupes/voyageurs-dimensionnels.html';
  write(travelers, read(travelers).replace(/<a class="character-card[^>]*href="\.\.\/personnages\/echo"[^>]*>[\s\S]*?<\/a>/, ''));

  const uncertain = ['pandora', 'atone', 'bouillon', 'mou', 'rotalstrom'];
  const preserved = new Map(uncertain.map(slug => [slug, read(`pages/personnages/${slug}.html`)]));
  const memberPortrait = read(travelers).match(/<img[^>]*alt="Major Qiu"[^>]*>/)?.[0];
  const lexiconMembers = read(travelers).match(/<ul class="group-lexicon-members"[\s\S]*?<\/ul>/)?.[0];
  const before = read(indexFile);
  const preview = applyConfirmedGroups(fixture, { check: true });
  assert.ok(preview.files.length > 0);
  assert.equal(read(indexFile), before, 'Le contrôle ne doit rien écrire');
  const result = applyConfirmedGroups(fixture);
  assert.equal(result.characters, new Set(Object.values(confirmedGroupMembers).flat()).size);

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
    for (const label of labels) assert.ok(fiche.includes(`>${label}</a>`), `${slug} : ${label}`);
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
  assert.match(read('pages/personnages/bethel-akarna.html'), /\/personnages\?group=trepamorts/);
  assert.doesNotMatch(read('pages/personnages/bethel-akarna.html'), /href="\.\.\/groupes\/trepamorts"/);
  assert.equal(read(travelers).match(/<img[^>]*alt="Major Qiu"[^>]*>/)?.[0], memberPortrait, 'Préserver le portrait et sa version');
  assert.equal(read(travelers).match(/<ul class="group-lexicon-members"[\s\S]*?<\/ul>/)?.[0], lexiconMembers, 'Préserver les membres du lexique');
  assert.equal((read(travelers).match(/href="\.\.\/personnages\/echo"/g) || []).length, 1);
  assert.deepEqual(applyConfirmedGroups(fixture, { check: true }).files, [], 'Une seconde génération ne doit rien modifier');
  const stableIndex = read(indexFile);
  execFileSync(process.execPath, [path.join(root, 'tools/apply-character-groups.mjs')], { cwd: fixture });
  assert.equal(read(indexFile), stableIndex, 'La commande par défaut doit être ciblée et idempotente');
  for (const [slug, original] of preserved) assert.equal(read(`pages/personnages/${slug}.html`), original);
  console.log('Groupes : classes composées, synchronisation, liens, conservation des cas réservés et idempotence validés.');
} finally {
  // Répertoire de test créé par ce script sous le répertoire temporaire système.
  fs.rmSync(fixture, { recursive: true, force: true });
}
