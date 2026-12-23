import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';
import { handleHomeMeryde } from '../lib/server/home-meryde.mjs';

const source = await readFile(new URL('../scripts/home-meryde.js', import.meta.url), 'utf8');
const catalog = await readFile(new URL('../data/almanax/merydes.json', import.meta.url), 'utf8');
const records = JSON.parse(catalog);
const expected = day => {
  const entry = records.find(r => r.date === day)
    || records.find(r => r.date && r.date.slice(5) === day.slice(5))
    || records.find(r => r.date === day.slice(5));
  if (!entry) return null;
  const { meryde, description, image } = entry;
  return { meryde, description, image };
};

async function request(date, method = 'GET') {
  const req = { method, headers: {} };
  let status, raw;
  const res = {
    req, writeHead(code) { status = code; },
    end(buffer) { raw = buffer; }
  };
  const url = new URL('http://localhost/api/meryde');
  if (date) url.searchParams.set('date', date);
  await handleHomeMeryde(req, res, url);
  return { status, body: JSON.parse(raw), bytes: raw.length };
}

for (const date of ['', '2026-02-29', '2026-13-01', '2026-2-01', '2026-04-31', '01-01']) {
  assert.equal((await request(date)).status, 400);
}
assert.equal((await request('2026-01-01', 'POST')).status, 405);

// Recouvrir toutes les entrées datées et le repli sur une autre année bissextile.
const dates = new Set(records.map(r => r.date).filter(date => /^\d{4}-\d{2}-\d{2}$/.test(date)));
for (let d = 0; d < 366; d++) dates.add(new Date(Date.UTC(2028, 0, d + 1)).toISOString().slice(0, 10));
await Promise.all([...dates].map(async date => {
  const { status, body } = await request(date);
  assert.equal(status, 200);
  assert.deepEqual(body, { ok: true, date, record: expected(date) }, date);
}));

const day = '2026-12-22';
const { body, bytes } = await request(day);
assert.ok(bytes * 100 < Buffer.byteLength(catalog));
for (const mode of ['api', '404', 'html', 'panne', 'mauvaise-date']) {
  let init, card;
  const calls = [];
  vm.runInNewContext(source, {
    Date: class {
      getFullYear() { return 2026; }
      getMonth() { return 11; }
      getDate() { return 22; }
    },
    window: { matchMedia: () => ({ matches: false }) },
    document: {
      readyState: 'loading',
      addEventListener(type, cb) { if (type === 'DOMContentLoaded') init = cb; },
      createElement: () => ({ classList: { add() {}, remove() {} }, setAttribute() {}, querySelector() {}, addEventListener() {} }),
      body: { append(el) { card = el; } }
    },
    fetch: async path => {
      calls.push(path);
      if (path === 'data/almanax/merydes.json') return { ok: true, json: () => records };
      if (mode === '404') return { ok: false };
      if (mode === 'html') return { ok: true, json() { throw new SyntaxError('HTML'); } };
      if (mode === 'panne') throw new Error('Hors service');
      return { ok: true, json: () => mode === 'mauvaise-date' ? { ...body, date: '2026-12-21' } : body };
    }
  });
  await init();
  assert.deepEqual(calls, ['api/meryde?date=' + day, ...(mode === 'api' ? [] : ['data/almanax/merydes.json'])]);
  assert.ok(card.innerHTML.includes(body.record.description));
  assert.ok(card.innerHTML.includes(body.record.image.replace(/^(\.\.\/)+/, '')));
}
console.log(`Méryde du jour : ${dates.size} dates, affichage local et replis vérifiés. ${bytes} octets au lieu de ${Buffer.byteLength(catalog)} le ${day}.`);
