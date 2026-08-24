/*
  Fabrique unique de rate-limiting en mémoire.

  Trois usages en partagent le comportement, avec des fenêtres et des quotas
  différents :
  - contact        : 5 envois max par heure et par IP ;
  - page-likes     : 20 actions max par minute, délai min 1,2 s entre deux ;
  - dle-wins       : 20 actions max par minute, délai min 1,2 s entre deux.

  Le nettoyage des entrées expirées est paresseux et plafonné (10 000 clés).
*/

const MAX_ENTRIES = 10_000;

export function createRateLimiter({ windowMs, maxActions, minimumDelayMs = 0 }) {
  const entries = new Map();

  function prune(now) {
    if (entries.size <= MAX_ENTRIES) {
      return;
    }
    for (const [key, item] of entries) {
      if (item.resetAt < now) {
        entries.delete(key);
      }
    }
  }

  return function isLimited(key) {
    const now = Date.now();
    const item = entries.get(key) || { count: 0, resetAt: now + windowMs, lastAt: 0 };

    if (item.resetAt < now) {
      item.count = 0;
      item.resetAt = now + windowMs;
    }

    const tooSoon = minimumDelayMs > 0 && now - item.lastAt < minimumDelayMs;
    item.count += 1;
    item.lastAt = now;
    entries.set(key, item);

    prune(now);

    return tooSoon || item.count > maxActions;
  };
}

export const isContactRateLimited = createRateLimiter({
  windowMs: 60 * 60 * 1000,
  maxActions: 5
});

export const isPageLikeRateLimited = createRateLimiter({
  windowMs: 60 * 1000,
  maxActions: 20,
  minimumDelayMs: 1200
});

export const isDleWinRateLimited = createRateLimiter({
  windowMs: 60 * 1000,
  maxActions: 20,
  minimumDelayMs: 1200
});

export const isKrosmozFightingProgressRateLimited = createRateLimiter({
  windowMs: 60 * 1000,
  maxActions: 60,
  minimumDelayMs: 250
});
