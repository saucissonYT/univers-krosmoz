// Règles partagées entre le jeu, l'éditeur et le serveur.
(() => {
  const scope = globalThis.KROSMOZ = globalThis.KROSMOZ || {};
  const problems = (q) => {
    const errors = [];
    if (!q || typeof q !== 'object') return ['Entrée invalide'];
    if (!String(q.id || '').trim()) errors.push('Identifiant manquant');
    if (!/^[a-z0-9-]+$/.test(q.slug || '')) errors.push('Personnage à associer');
    if (!String(q.quote || '').trim()) errors.push('Transcription à vérifier');
    if (!String(q.series || q.workLabel || '').trim()) errors.push('Œuvre à vérifier');
    if (!/^\/assets\/audio\/[^?#\\]+\.(ogg|mp3|wav|m4a|webm)$/i.test(q.audio || '') || String(q.audio || '').split('/').some(p=>p==='..' || p==='.') || /%|[\x00-\x1f]/.test(q.audio || '')) errors.push('Chemin audio invalide');
    const start = Number(q.audioStart || 0), end = q.audioEnd == null ? null : Number(q.audioEnd);
    if (!Number.isFinite(start) || start < 0 || (end !== null && (!Number.isFinite(end) || end <= start))) errors.push('Bornes audio invalides');
    if (q.playbackGainDB != null && (!Number.isFinite(Number(q.playbackGainDB)) || Number(q.playbackGainDB) < -60 || Number(q.playbackGainDB) > 24)) errors.push('Gain audio invalide');
    return errors;
  };
  const isPlayable = (q) => (q?.status || 'actif') === 'actif' && problems(q).length === 0;

  function chooseQuote(quotes, slug, day, previousId) {
    const available = quotes.filter(quote => !quote.availableFrom || quote.availableFrom <= day);
    const choices = available.length > 1 ? available.filter(quote => quote.id !== previousId) : available;
    if (!choices.length) return null;
    let hash = 2166136261;
    for (const char of `citation-replique:${slug}:${day}`) {
      hash ^= char.charCodeAt(0);
      hash = Math.imul(hash, 16777619);
    }
    return choices[(hash >>> 0) % choices.length];
  }

  function selectDailyQuote(pool, day, selectDailyItem, history = []) {
    const speakers = new Map();
    for (const quote of pool) {
      const availableFrom = quote.availableFrom || '';
      let speaker = speakers.get(quote.slug);
      if (!speaker) {
        speaker = { slug: quote.slug, availableFrom, quotes: [] };
        speakers.set(quote.slug, speaker);
      }
      if (availableFrom < speaker.availableFrom) speaker.availableFrom = availableFrom;
      speaker.quotes.push(quote);
    }

    const previousTargets = [];
    const lastBySpeaker = new Map();
    for (const played of history) {
      if (!speakers.has(played.slug) || played.day >= day) continue;
      previousTargets.push({ day: played.day, target: played.slug });
      const latest = lastBySpeaker.get(played.slug);
      if (!latest || latest.day < played.day) lastBySpeaker.set(played.slug, played);
    }

    let previousOccurrences = [];
    const speaker = selectDailyItem([...speakers.values()], day, {
      namespace: 'citation-personnage',
      minGapDays: 10,
      getId: item => item.slug,
      previousTargets,
      onPreviousOccurrences: dates => { previousOccurrences = dates; }
    });
    if (!speaker) return null;

    const quotes = speaker.quotes.sort((a, b) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
    const recorded = lastBySpeaker.get(speaker.slug);
    let lastId = recorded?.id;
    if (!recorded && quotes.length > 1) {
      // Sans partie enregistrée pour ce personnage, le calendrier permet de
      // retrouver la dernière réplique du tirage local sans état navigateur.
      for (const previousDay of previousOccurrences) lastId = chooseQuote(quotes, speaker.slug, previousDay, lastId)?.id;
    }
    return chooseQuote(quotes, speaker.slug, day, lastId);
  }

  scope.repliqueRules = { problems, isPlayable, selectDailyQuote };
})();
