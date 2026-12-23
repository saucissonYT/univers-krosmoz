import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { cacheCatalog } from './catalog-cache.mjs';
import { root } from './config.mjs';
import { sendJson } from './http.mjs';

const readIndex = cacheCatalog(async () => {
  const records = JSON.parse(await readFile(join(root, 'data/almanax/merydes.json'), 'utf8'));
  const byDate = new Map();
  const datedByMonthDay = new Map();
  for (const { date, meryde, description, image } of records) {
    if (!date) continue;
    const card = { meryde, description, image };
    if (!byDate.has(date)) byDate.set(date, card);
    const monthDay = date.slice(5);
    if (monthDay && !datedByMonthDay.has(monthDay)) datedByMonthDay.set(monthDay, card);
  }
  // Même priorité que l'Almanax : date exacte, première année connue,
  // puis entrée générique MM-JJ. Ne pas trier les occurrences précédentes.
  return date => byDate.get(date) ?? datedByMonthDay.get(date.slice(5)) ?? byDate.get(date.slice(5)) ?? null;
});

export async function handleHomeMeryde(request, response, url) {
  if (request.method !== 'GET') return sendJson(response, 405, { ok: false });
  const date = url.searchParams.get('date');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !new Date(date + 'T00:00:00Z').toJSON()?.startsWith(date)) {
    return sendJson(response, 400, { ok: false, message: 'Date invalide.' });
  }
  const lookup = await readIndex();
  return sendJson(response, 200, { ok: true, date, record: lookup(date) });
}
