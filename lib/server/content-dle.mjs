import { readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { root } from './config.mjs';
import { selectDailyItem } from './dle-target.mjs';
import { readSplashDleCatalog } from './splash.mjs';
import { getParisDayKey, sendJson } from './http.mjs';
import { isLocalContentFile } from './content-files.mjs';
import '../../scripts/replique-rules.js';

const transitionMarker = 'content_dle_legacy_transition_v1';
const createTargets = `CREATE TABLE IF NOT EXISTS content_dle_targets (
  game TEXT NOT NULL, day TEXT NOT NULL, target TEXT NOT NULL, snapshot TEXT NOT NULL,
  PRIMARY KEY(game,day))`;
const insertTarget = 'INSERT OR IGNORE INTO content_dle_targets(game,day,target,snapshot) VALUES(?,?,?,?)';
const previousDay = day => new Date(Date.parse(`${day}T00:00:00Z`) - 86_400_000).toISOString().slice(0, 10);

export async function initializeLegacyContentTransition(db, { today = getParisDayKey(), baseRoot = root } = {}) {
  db.exec(createTargets);
  if (db.prepare('SELECT value FROM meta WHERE key=?').get(transitionMarker)) return;
  const legacy = JSON.parse(await readFile(join(baseRoot, 'data/dle/legacy-content-targets.json'), 'utf8'));
  const snapshots = [];
  for (const game of ['citation', 'splash']) {
    for (const day of [previousDay(today), today]) {
      // Reconstituer uniquement les deux anciens défis avec leur règle d’origine.
      const target = selectDailyItem(legacy[game], day, {
        namespace: game, minGapDays: 10, getId: row => row.id || row.characterSlug
      });
      if (!target) throw new Error(`Le défi ${game} antérieur à la transition est introuvable.`);
      snapshots.push([game, day, target.id, JSON.stringify(target)]);
    }
  }
  db.transaction(() => {
    const marked = db.prepare('INSERT OR IGNORE INTO meta(key,value) VALUES(?,?)').run(transitionMarker, today);
    if (!marked.changes) return;
    const statement = db.prepare(insertTarget);
    for (const snapshot of snapshots) statement.run(...snapshot);
  })();
}

export async function resolveContentTarget(db, game, day) {
  if (!['citation', 'splash'].includes(game)) throw new Error('invalid_content_game');
  db.exec(createTargets);
  const saved = db.prepare('SELECT snapshot FROM content_dle_targets WHERE game=? AND day=?').get(game, day);
  if (saved) return JSON.parse(saved.snapshot);
  const pool = game === 'citation'
    ? JSON.parse(await readFile(join(root, 'data/repliques/repliques.json'), 'utf8')).filter(q => globalThis.KROSMOZ.repliqueRules.isPlayable(q)
      && isLocalContentFile(q.audio, root)
      && existsSync(join(root,'pages/personnages',q.slug+'.html')))
    : (await readSplashDleCatalog()).splashes.filter(s => s.playable);
  let target;
  if (game === 'citation') {
    const history = db.prepare(`SELECT day, target AS id,
      CASE WHEN json_valid(snapshot) THEN json_extract(snapshot, '$.slug') END AS slug
      FROM content_dle_targets WHERE game=? AND day<? ORDER BY day`).all(game, day);
    target = globalThis.KROSMOZ.repliqueRules.selectDailyQuote(pool, day, selectDailyItem, history);
  } else {
    const previousTargets = db.prepare('SELECT day,target FROM content_dle_targets WHERE game=? AND day<=? ORDER BY day').all(game, day);
    target = selectDailyItem(pool, day, { namespace: game, previousTargets,
      getId: q => q.id || q.characterSlug });
  }
  if (!target) throw new Error('Aucun contenu jouable');
  db.prepare(insertTarget).run(game, day, target.id, JSON.stringify(target));
  return JSON.parse(db.prepare('SELECT snapshot FROM content_dle_targets WHERE game=? AND day=?').get(game, day).snapshot);
}

export async function handleContentTarget(request, response, url, db) {
  if (request.method !== 'GET') return sendJson(response, 405, { ok:false, message:'Lecture uniquement.' });
  const today = getParisDayKey();
  const yesterday = previousDay(today);
  const day = url.searchParams.get('day') || today;
  const game = url.searchParams.get('game');
  if (!['citation','splash'].includes(game) || ![today,yesterday].includes(day)) return sendJson(response, 400, {ok:false,message:'Jeu ou date invalide.'});
  try { sendJson(response, 200, {ok:true,day,target:await resolveContentTarget(db,game,day)}); }
  catch { sendJson(response,503,{ok:false,message:'Aucun contenu jouable disponible.'}); }
}
