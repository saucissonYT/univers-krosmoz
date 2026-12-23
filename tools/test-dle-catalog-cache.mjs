import assert from 'node:assert/strict';
import Database from 'better-sqlite3';
import { cacheCatalog } from '../lib/server/catalog-cache.mjs';
import { getClassicCatalog, handleClassicCatalog } from '../lib/server/classic-catalog.mjs';
import { resolveClassicSession } from '../lib/server/classic-session.mjs';
import { handleQuizCatalogue } from '../lib/server/quiz-catalogue.mjs';
import { getParisDayKey } from '../lib/server/http.mjs';

// Aucun port réseau, aucune base locale. Horloge indépendante du jour du test.
let clock = 0;
const options = { ttlMs: 10, now: () => clock };
let count = 0;
const sync = cacheCatalog(() => {
  if (++count === 1) throw new Error('incomplet');
  return count;
}, options);
assert.throws(() => sync('lundi'), /incomplet/);
assert.equal(sync('lundi'), 2);
assert.equal(sync('lundi'), 2);
assert.equal(sync('mardi'), 3, 'La nouvelle journée invalide la précédente');
clock += 10;
assert.equal(sync('mardi'), 4, 'Relire les sources à expiration');

const pending = [];
const read = cacheCatalog(() => new Promise((resolve, reject) => {
  pending.push({ resolve, reject });
}), options);
const first = read('lundi');
clock += 20;
assert.equal(read('lundi'), first, 'Même promesse pendant une lecture lente');
pending[0].reject(new Error('interrompu'));
await assert.rejects(first, /interrompu/);
const retry = read('lundi');
assert.notEqual(first, retry);
const next = read('mardi');
pending[1].reject(new Error('ancien'));
await assert.rejects(retry, /ancien/);
assert.equal(read('mardi'), next, 'Une erreur tardive ne supprime pas la nouvelle version');
pending[2].resolve('complet');
assert.equal(await read('mardi'), 'complet');
assert.equal(pending.length, 3);

// Les lecteurs capturent Date.now à l'import. Décaler Splash pour reproduire
// une première visite juste avant le renouvellement des fiches.
const originalNow = Date.now;
const ttl = process.env.NODE_ENV === 'production' || process.env.RAILWAY_ENVIRONMENT_ID ? 3_600_000 : 15_000;
clock = 0;
Date.now = () => clock;
try {
  const { readCharacterFiches } = await import('../lib/server/character-fiches.mjs');
  const { readSplashDleCatalog } = await import('../lib/server/splash.mjs');
  const fiches = readCharacterFiches();
  assert.equal(fiches, readCharacterFiches());
  const index = await fiches;
  clock = ttl - 1;
  const splash = readSplashDleCatalog();
  assert.equal(splash, readSplashDleCatalog());
  const catalog = await splash;
  assert.equal(catalog.audit.characters, index.characters.length);
  assert.equal(catalog.audit.index, index.index);
  assert.equal(await readCharacterFiches(), index);
  assert.equal(await readSplashDleCatalog(), catalog);

  clock = ttl + 1;
  const refreshed = readCharacterFiches();
  const nextSplash = readSplashDleCatalog();
  assert.notEqual(refreshed, fiches);
  assert.ok(nextSplash !== splash, 'Le renouvellement des fiches invalide immédiatement Splash');
  assert.equal(readSplashDleCatalog(), nextSplash);
  const [newIndex, newCatalog] = await Promise.all([refreshed, nextSplash]);
  assert.equal(newCatalog.audit.index, newIndex.index);
  assert.equal(await readSplashDleCatalog(), newCatalog);
} finally {
  Date.now = originalNow;
}

const request = async (handler, query = '') => {
  let status, body;
  const req = { method: 'GET', headers: {} };
  const res = {
    req, writeHead(code) { status = code; },
    end(buffer) { body = JSON.parse(buffer.toString()); }
  };
  await handler(req, res, new URL('http://localhost/' + query));
  return { status, body };
};
const today = getParisDayKey();
const yesterday = new Date(Date.parse(today + 'T00:00:00Z') - 86_400_000).toISOString().slice(0, 10);
const current = getClassicCatalog();
assert.equal(getClassicCatalog(), current);
const response = await request(handleClassicCatalog);
assert.equal(response.status, 200);
assert.equal(response.body.legacyThrough, today);
assert.deepEqual(response.body.characters, current.characters);
const db = new Database(':memory:');
try {
  db.exec('CREATE TABLE dle_targets (game TEXT, day TEXT, target TEXT NOT NULL, PRIMARY KEY (game, day))');
  const session = resolveClassicSession(db, today);
  const saved = resolveClassicSession(db, today, { baseRoot: 'fiches-inexistantes' });
  assert.equal(saved.preserved, true);
  assert.deepEqual(saved.target, session.target);
  assert.deepEqual(saved.characters, session.characters);
  const workshop = { characters: [{ ...session.target, slug: 'test', playable: true, availableFrom: '' }] };
  const custom = resolveClassicSession(db, yesterday, { workshop, allowLegacy: false });
  assert.equal(custom.target.slug, 'test');
  assert.equal(getClassicCatalog(), current, 'Un atelier de test ne remplace jamais le catalogue partagé');
} finally {
  db.close();
}

const [a, b] = await Promise.all([today, yesterday].map(day => request(handleQuizCatalogue, '?day=' + day)));
assert.equal(a.body.day, today);
assert.equal(b.body.day, yesterday);
assert.ok(a.body.questions.length && b.body.questions.length);
assert.ok(b.body.questions.every(q => !q.availableFrom || q.availableFrom <= yesterday));
assert.deepEqual(await request(handleQuizCatalogue), a);
assert.equal((await request(handleQuizCatalogue, '?day=autre')).status, 400);
console.log('Catalogues DLE vérifiés : lectures partagées, expiration, reprise sur erreur, jours distincts et sessions préservées.');
