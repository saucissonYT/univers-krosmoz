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
assert.ok(ids('lupa').includes('wakfu-books'));
assert.ok(ids('joris-jurgen').includes('welsh-shedar'));
assert.ok(ids('ogrest').includes('wakfu-games'));
assert.ok(!ids('grivas').includes('dofus-games'), 'Le nom du site source ne détermine pas une apparition dans un jeu.');
assert.ok(!ids('nimoda').includes('waven'), 'Une époque ne prouve pas une apparition dans le jeu.');
for (const slug of Object.keys(data.characters)) {
  const html = read(`pages/personnages/${slug}.html`);
  const panel = html.match(/<aside class="info-panel"[^>]*>([\s\S]*?)<\/aside>/)?.[1];
  assert.ok(panel, `Panneau présent : ${slug}`);
  const labels = [...panel.matchAll(/class="info-label">([^<]+)<\/div>/g)].map(m => m[1]);
  assert.deepEqual(labels, ['Classe', 'Rôle', 'Groupe', 'Apparitions'], `Quatre champs ordonnés : ${slug}`);
  assert.ok(!/<img\b/.test(panel), `Pas de portrait ajouté : ${slug}`);
  assert.ok(!panel.includes('universe='), `Liens vers les œuvres : ${slug}`);
  const links = [...panel.matchAll(/class="character-filter-link character-appearance-link" href="([^"]+)">([^<]+)<\/a>/g)];
  assert.equal(links.length, data.characters[slug].appearances.length, `Toutes les apparitions sont cliquables : ${slug}`);
}
execFileSync(process.execPath, [fileURLToPath(new URL('./generate-character-appearances.mjs', import.meta.url)), '--check'], { stdio: 'inherit' });
console.log('Apparitions : catégories, cas de régression et panneaux validés.');
