// Les catalogues publics proviennent des fichiers du déploiement. Garder une
// seule version par lecteur et laisser les éditions locales se propager vite.
// Les sessions des joueurs et les cibles quotidiennes restent dans SQLite.
export function cacheCatalog(build, {
  ttlMs = process.env.NODE_ENV === 'production' || process.env.RAILWAY_ENVIRONMENT_ID ? 3_600_000 : 15_000,
  now = Date.now
} = {}) {
  let current;
  return function read(key) {
    const time = now();
    if (current && current.key === key && (current.pending || time < current.expires)) {
      return current.value;
    }
    // Un chargement synchrone qui échoue ne doit pas polluer le cache.
    const value = build(key);
    const entry = { key, value, expires: time + ttlMs, pending: value instanceof Promise };
    current = entry;
    if (entry.pending) {
      // Les appels simultanés attendent la même lecture. Une erreur permet
      // un nouvel essai sans invalider une version plus récente.
      value.then(() => {
        entry.pending = false;
        entry.expires = now() + ttlMs;
      }, () => {
        if (current === entry) current = undefined;
      });
    }
    return value;
  };
}
