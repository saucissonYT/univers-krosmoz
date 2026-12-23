import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { root } from './config.mjs';
import { getParisDayKey, sendJson } from './http.mjs';
import { cacheCatalog } from './catalog-cache.mjs';
import '../../scripts/quiz-questions.js';

const { questionsFromCsv, uniqueQuestions } = globalThis.KROSMOZ.quizQuestions;

// Une seule lecture partagée pour aujourd'hui et hier. La version d'une
// question dépend du jour demandé, même pendant le passage de minuit.
const readQuiz = cacheCatalog(async () => {
  const [csv, versions] = await Promise.all([
    readFile(join(root, 'data/games/krosmoz-quiz.csv'), 'utf8'),
    readFile(join(root, 'data/games/quizdle-versions.json'), 'utf8').then(JSON.parse)
  ]);
  const rows = questionsFromCsv(csv);
  const byDay = new Map();
  return day => {
    if (!byDay.has(day)) {
      const earlier = new Map(versions.filter(row => day < row.from).map(row => [row.question.id, row.question]));
      byDay.set(day, uniqueQuestions(rows
        .map(row => earlier.get(row.id) || row)
        .filter(row => !row.availableFrom || row.availableFrom <= day)));
    }
    return byDay.get(day);
  };
});

export async function handleQuizCatalogue(req, res, url) {
  if (req.method !== 'GET') return sendJson(res, 405, { ok: false, message: 'Lecture uniquement.' });
  const today = getParisDayKey();
  const yesterday = new Date(Date.parse(`${today}T00:00:00Z`) - 86_400_000).toISOString().slice(0, 10);
  const day = url.searchParams.get('day') || today;
  if (day !== today && day !== yesterday) return sendJson(res, 400, { ok: false, message: 'Date invalide.' });

  try {
    const questionsFor = await readQuiz(today);
    const questions = questionsFor(day);
    return sendJson(res, 200, { ok: true, day, questions });
  } catch {
    return sendJson(res, 503, { ok: false, message: 'Catalogue indisponible.' });
  }
}
