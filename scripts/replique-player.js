// Lecteur commun au jeu et à sa configuration. Les originaux ne sont jamais réécrits.
(() => {
  const app = globalThis.KROSMOZ = globalThis.KROSMOZ || {};
  const states = new WeakMap();
  let context = null;
  const safeNumber = (value, fallback) => Number.isFinite(Number(value)) ? Number(value) : fallback;
  const encodedPath = (path) => String(path || '').split('/').map(encodeURIComponent).join('/');

  function ensureGain(audio, state) {
    const AudioContext = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (!AudioContext) {
      audio.volume = Math.min(1, Math.pow(10, state.gainDB / 20));
      return;
    }
    context = context || new AudioContext();
    if (!state.source) {
      state.source = context.createMediaElementSource(audio);
      state.gain = context.createGain();
      state.source.connect(state.gain);
      state.gain.connect(context.destination);
    }
    audio.volume = 1;
    state.gain.gain.value = Math.pow(10, state.gainDB / 20);
    if (context.state === 'suspended') context.resume().catch(() => {});
  }

  function seek(audio, position) {
    try { audio.currentTime = position; } catch { /* Métadonnées pas encore disponibles. */ }
  }

  function scheduleCutoff(audio, state) {
    clearTimeout(state.timer);
    if (audio.paused || state.end === null) return;
    const remaining = state.end - audio.currentTime;
    if (remaining <= 0.005) {
      audio.pause();
      seek(audio, state.end);
      return;
    }
    state.timer = setTimeout(() => scheduleCutoff(audio, state), remaining / (audio.playbackRate || 1) * 1000);
  }

  function configure(audio, quote) {
    if (!audio) return null;
    let state = states.get(audio);
    if (!state) {
      state = { start: 0, end: null, gainDB: 0, timer: null, source: null, gain: null };
      states.set(audio, state);
      audio.addEventListener('loadedmetadata', () => seek(audio, state.start));
      audio.addEventListener('play', () => {
        ensureGain(audio, state);
        if (audio.currentTime < state.start || (state.end !== null && audio.currentTime >= state.end - 0.005)) seek(audio, state.start);
        scheduleCutoff(audio, state);
      });
      audio.addEventListener('pause', () => clearTimeout(state.timer));
      audio.addEventListener('ended', () => clearTimeout(state.timer));
      audio.addEventListener('ratechange', () => scheduleCutoff(audio, state));
      audio.addEventListener('timeupdate', () => {
        if (audio.currentTime < state.start) seek(audio, state.start);
        if (state.end !== null && audio.currentTime >= state.end) {
          audio.pause();
          seek(audio, state.end);
        }
      });
      audio.addEventListener('seeking', () => {
        if (audio.currentTime < state.start) seek(audio, state.start);
        if (state.end !== null && audio.currentTime > state.end) seek(audio, state.end);
        scheduleCutoff(audio, state);
      });
    }
    audio.pause();
    clearTimeout(state.timer);
    state.start = Math.max(0, safeNumber(quote?.audioStart, 0));
    const end = quote?.audioEnd == null ? null : safeNumber(quote.audioEnd, null);
    state.end = end !== null && end > state.start ? end : null;
    state.gainDB = Math.max(-60, Math.min(24, safeNumber(quote?.playbackGainDB, 0)));
    if (state.gain) state.gain.gain.value = Math.pow(10, state.gainDB / 20);
    audio.preload = 'metadata';
    audio.loop = false;
    audio.src = encodedPath(quote?.audio);
    seek(audio, state.start);
    return audio;
  }

  function play(audio, quote) {
    if (quote) configure(audio, quote);
    const state = states.get(audio);
    if (!state) return Promise.reject(new Error('Audio non configuré.'));
    ensureGain(audio, state);
    if (audio.currentTime < state.start || (state.end !== null && audio.currentTime >= state.end - 0.005)) seek(audio, state.start);
    return audio.play();
  }

  app.repliquePlayer = { configure, play };
})();
