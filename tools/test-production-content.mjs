import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { isLocalMapPath } from '../lib/server/static-access.mjs';

const tracked = execFileSync('git', ['ls-files', '-z'], { encoding: 'utf8' }).split('\0').filter(Boolean);
assert.deepEqual(tracked.filter(file => isLocalMapPath('/' + file) || file === 'tools/test-cartes.mjs'), [],
  'La carte et l’atlas doivent rester hors du dépôt publié.');
assert.doesNotMatch(readFileSync('scripts/site-common.js', 'utf8'), /label:\s*["'](?:cartes?|atlas)["']/i,
  'La navbar ne doit jamais proposer la carte ou l’atlas.');
for (const file of ['_redirects', 'sitemap.xml']) {
  assert.doesNotMatch(readFileSync(file, 'utf8'), /(?:\/|["'])(?:pages\/)?(?:cartes?|atlas|carte-interactive)(?:\.html)?(?:[\s"'<#?]|$)/im,
    `Lien public vers la carte interdit : ${file}`);
}
const search = readFileSync('data/search/search-data.js', 'utf8');
for (const name of ['SECTIONS', 'LINKS', 'DATA']) {
  const table = search.match(new RegExp(`window\\.KROSMOZ_SEARCH_${name}\\s*=\\s*(\\[[\\s\\S]*?\\])\\s*;`));
  assert.ok(table, `Table de recherche introuvable : ${name}`);
  // Les titres peuvent commencer par « Cartes », seules les destinations comptent.
  JSON.parse(table[1], (key, value) => {
    if (key === 'href') {
      const { pathname } = new URL(value, 'https://univers-krosmoz.fr/');
      assert.ok(!isLocalMapPath(pathname), `Lien public vers la carte interdit : ${name} - ${value}`);
    }
    return value;
  });
}
console.log('Publication vérifiée : carte et atlas exclus, aucune entrée dans la navbar.');
