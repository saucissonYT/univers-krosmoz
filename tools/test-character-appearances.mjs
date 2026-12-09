import assert from 'node:assert/strict';
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = new URL('../', import.meta.url);
const read = file => fs.readFileSync(new URL(file, root), 'utf8');
const data = JSON.parse(read('data/personnages/character-appearances.json'));
assert.deepEqual(data.categories.map(c => c.label), [
  'Dofus (Jeux)', 'Dofus (Livres)', 'Wakfu (Jeux)', 'Wakfu (Livres)',
  'Waven', 'Wakfu la série', 'Dofus le film', 'Dofus aux trésors de Kerubim',
  'Lance Dur', 'Bestiale', 'Welsh & Shedar', 'Savara',
]);
const ids = slug => data.characters[slug].appearances.map(a => a.category);
assert.deepEqual(ids('savara'), ['savara'], 'Savara reste une exception explicite.');
assert.equal(data.characters.savara.appearances[0].href, '../histoire/savara');
assert.deepEqual(ids('yugo'), ['wakfu-games', 'wakfu-books', 'waven', 'wakfu-series']);
assert.deepEqual(ids('nogord-l-ezarale'), ['wakfu-games'], 'Un boss de Wakfu ne devient pas un personnage du jeu Dofus.');
assert.deepEqual(ids('ala-babi'), ['dofus-books'], 'Un personnage du manga ne devient pas un PNJ du MMO.');
assert.deepEqual(ids('crocosec'), ['kerubim']);
assert.ok(ids('lupa').includes('dofus-books'));
for (const slug of ['kali', 'lacrima', 'lupa', 'otomai', 'poo', 'sipho', 'toxine']) {
  assert.ok(ids(slug).includes('dofus-books'), `Classement d’Ogrest conservé : ${slug}`);
  assert.ok(ids(slug).includes('wakfu-books'), `Autres livres Wakfu non exclus faute de preuve : ${slug}`);
}
assert.ok(ids('joris-jurgen').includes('welsh-shedar'));
assert.ok(ids('ogrest').includes('wakfu-games'));
assert.ok(!ids('grivas').includes('dofus-games'), 'Le nom du site source ne détermine pas une apparition dans un jeu.');
assert.ok(!ids('nimoda').includes('waven'), 'Une époque ne prouve pas une apparition dans le jeu.');
for (const [slug, category] of [
  ['nox', 'dofus-games'], ['oropo', 'dofus-games'], ['qilby', 'dofus-games'],
  ['toross-mordal', 'wakfu-games'], ['ruel-stroud', 'wakfu-games'], ['bordegann', 'wakfu-games'],
  ['khan-karkass', 'wakfu-games'], ['efrim', 'waven'], ['lancedur', 'waven'], ['igole', 'wakfu-games'],
  ['lotie', 'wakfu-books'], ['nausea', 'wakfu-books'], ['cire-momore', 'waven'],
]) assert.ok(ids(slug).includes(category), `Présence sourcée : ${slug}/${category}`);
assert.ok(!ids('sipho').includes('dofus-games'), 'Une récompense future ne vaut pas une apparition publiée.');
for (const [slug, category] of [
  ['galanthe', 'wakfu-books'], ['chevalier-feuille', 'wakfu-games'], ['reines-de-bonta', 'dofus-film'],
  ['demon-i', 'dofus-games'], ['demon-i', 'dofus-books'], ['bellodana', 'dofus-games'],
  ['balance-krosmique', 'dofus-games'], ['bordegann', 'waven'], ['ogrest', 'waven'],
  ['katar', 'wakfu-series'], ['medoroziam', 'wakfu-series'],
]) assert.ok(ids(slug).includes(category), `Une absence de confirmation ne supprime pas l’existant : ${slug}/${category}`);
assert.equal(data.characters.galanthe.profileClass, 'IOP');
assert.equal(data.characters.gonard.profileClass, 'MONSTRE');
assert.equal(data.characters.mou.profileClass, 'ÉCAFLIP');
assert.equal(data.characters.atone.sex, 'Inconnu', 'Asexué ne doit pas être inféré sans preuve.');
assert.equal(data.characters['chevalier-tenebres'].sex, 'Homme', 'Ténèbre est identifié parmi les cinq frères dans le récit du tome 3.');
assert.equal(data.characters['elaine-encre-noir'].sex, 'Inconnu', 'Une fiche collective ne reçoit pas le sexe d’un seul membre.');
for (const slug of Object.keys(data.characters)) {
  const html = read(`pages/personnages/${slug}.html`);
  const panel = html.match(/<aside class="info-panel"[^>]*>([\s\S]*?)<\/aside>/)?.[1];
  assert.ok(panel, `Panneau présent : ${slug}`);
  const labels = [...panel.matchAll(/class="info-label">([^<]+)<\/div>/g)].map(m => m[1]);
  assert.deepEqual(labels, ['Classe', 'Sexe', 'Rôle', 'Groupe', 'Apparitions'], `Cinq champs ordonnés : ${slug}`);
  const character = data.characters[slug];
  for (const note of character.appearanceReviewNotes ?? []) {
    if (note.status === 'retablie') assert.ok(ids(slug).includes(note.category), `Apparition conservée malgré le doute : ${slug}/${note.category}`);
  }
  for (const correction of character.confirmedAppearanceCorrections ?? []) {
    assert.ok(correction.evidence.length && correction.reason, `Correction documentée : ${slug}`);
    assert.ok(!ids(slug).includes(correction.category), `Correction précise maintenue : ${slug}/${correction.category}`);
    if (correction.replacement) assert.ok(ids(slug).includes(correction.replacement), `Reclassement sans perte : ${slug}`);
  }
  assert.ok(['Homme', 'Femme', 'Inconnu'].includes(character.sex), `Sexe valide : ${slug}`);
  assert.ok(character.sexEvidence.length && character.review.comparison, `Traçabilité de la revue : ${slug}`);
  assert.ok(panel.includes(`<div class="info-label">Sexe</div><div class="info-value">${character.sex}</div>`));
  if (!character.appearances.length) {
    assert.ok(character.reviewNote && character.unconfirmedAppearances.length, `Absence documentée : ${slug}`);
    assert.match(panel, /Apparitions<\/div>\s*<div class="info-value">Non précisé<\/div>/);
  }
  for (const appearance of character.appearances) {
    assert.ok(!(appearance.category === 'wakfu-books' && appearance.href.includes('/ogrest-')), `Classement d’Ogrest : ${slug}`);
    assert.ok(!character.unconfirmedAppearances?.some(a => a.category === appearance.category), `Pas de réserve contradictoire : ${slug}`);
  }
  assert.ok(!/<img\b/.test(panel), `Pas de portrait ajouté : ${slug}`);
  assert.ok(!panel.includes('universe='), `Liens vers les œuvres : ${slug}`);
  const links = [...panel.matchAll(/class="character-filter-link character-appearance-link" href="([^"]+)">([^<]+)<\/a>/g)];
  assert.equal(links.length, data.characters[slug].appearances.length, `Toutes les apparitions sont cliquables : ${slug}`);
}
const dle = JSON.parse(read('data/krosmoz-dle.json'));
const categoryLabels = Object.fromEntries(data.categories.map(category => [category.id, category.label]));
for (const character of dle) {
  const profile = data.characters[character.slug];
  if (!profile) continue; // Le DLE conserve aussi des entrées du lexique.
  assert.equal(character.sexe, profile.sex, `Sexe DLE cohérent : ${character.slug}`);
  assert.deepEqual(character.univers, profile.appearances.map(a => categoryLabels[a.category]), `Apparitions DLE cohérentes : ${character.slug}`);
  if (profile.profileClass) assert.equal(character.classe, profile.profileClass);
}
execFileSync(process.execPath, [fileURLToPath(new URL('./generate-character-appearances.mjs', import.meta.url)), '--check'], { stdio: 'inherit' });
console.log('Apparitions : catégories, cas de régression et panneaux validés.');
