/* Limites en mémoire, bornées même lorsque les identifiants changent. */
const MAX_ENTRIES = 10_000;

function boundedEntries(now, maxEntries) {
  const entries = new Map();
  let nextPruneAt = 0;
  return {
    get(key) { return entries.get(key); },
    set(key, item) {
      const time = now();
      if (time >= nextPruneAt) {
        for (const [storedKey, value] of entries) {
          if (value.expiresAt <= time) entries.delete(storedKey);
        }
        nextPruneAt = time + 1000;
      }
      // Ne pas évincer une limite active : changer de clé ne doit pas la réinitialiser.
      if (!entries.has(key) && entries.size >= maxEntries) return false;
      entries.set(key, item);
      return true;
    }
  };
}

export function createRateLimiter({ windowMs, maxActions, minimumDelayMs = 0, now = Date.now, maxEntries = MAX_ENTRIES }) {
  const entries = boundedEntries(now, maxEntries);
  return function isLimited(key) {
    const time = now();
    let item = entries.get(key);
    if (!item || item.expiresAt <= time) {
      item = { count: 0, expiresAt: time + windowMs, lastAt: -Infinity };
    }
    if (item.count >= maxActions || time - item.lastAt < minimumDelayMs) return true;
    item.count++;
    item.lastAt = time;
    return !entries.set(key, item);
  };
}

// Réserve de jetons : les petites rafales sont tolérées, puis le quota se recharge
// progressivement. Pas de double rafale autorisée à la frontière d'une minute.
export function createBurstLimiter({ capacity, refillPerSecond, now = Date.now, maxEntries = MAX_ENTRIES }) {
  const entries = boundedEntries(now, maxEntries);
  const lifetime = capacity / refillPerSecond * 1000;
  return function isLimited(key) {
    const time = now();
    const item = entries.get(key) || { tokens: capacity, lastAt: time };
    const tokens = Math.min(capacity, item.tokens + Math.max(0, time - item.lastAt) * refillPerSecond / 1000);
    if (tokens < 1) return true;
    return !entries.set(key, { tokens: tokens - 1, lastAt: time, expiresAt: time + lifetime });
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
