import { resolveClassicSession } from './classic-session.mjs';
import { resolveContentTarget } from './content-dle.mjs';

export async function expectedWinTarget(db, game, day) {
  if (game === 'classique') return resolveClassicSession(db, day).target.slug;
  if (game === 'quiz-dle') return 'quiz-dle';
  if (!['citation', 'splash'].includes(game)) throw new Error('invalid_dle_game');
  const snapshot = await resolveContentTarget(db, game, day);
  return game === 'citation' ? snapshot.slug : snapshot.characterSlug;
}
