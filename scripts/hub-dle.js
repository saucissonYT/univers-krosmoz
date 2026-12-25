(() => {
  "use strict";

  const helpers = window.KROSMOZ?.helpers;
  const engine = window.KROSMOZ?.dleEngine;
  const currentDay = () => helpers?.dayKey ? helpers.dayKey() : new Date().toISOString().slice(0, 10);
  let day = currentDay();
  const readJson = (key) => { try { return JSON.parse(globalThis.KROSMOZ.safeStorage.getItem(key) || "null"); } catch { return null; } };

  const gameState = {
    classique() {
      const stats = readJson("krosmoz-dle:fr:stats:v2");
      const won = Boolean(stats?.days?.[day]?.won);
      const state = readJson(`krosmoz-dle:fr:${day}`);
      const guesses = Array.isArray(state) ? state : Array.isArray(state?.guesses) ? state.guesses : [];
      const targetSlug = state?.targetSnapshot?.slug || state?.target ||
        globalThis.KROSMOZ.safeStorage.getItem(`krosmoz-dle:fr:${day}:target`) || stats?.days?.[day]?.target || guesses.at(-1);
      const snapshots = Array.isArray(state?.guessSnapshots) ? state.guessSnapshots : [];
      return { complete: won, attempts: guesses.length || stats?.days?.[day]?.attempts || 0,
        guesses, targetSlug, snapshots, targetSnapshot: state?.targetSnapshot };
    },
    citation() {
      const state = readJson(`citation-dle:fr:${day}`);
      const stats = readJson("citation-dle:fr:stats:v1");
      const complete = Boolean(state?.finished || state?.won || stats?.days?.[day]?.won);
      const guesses = Array.isArray(state?.guessedSlugs) ? state.guessedSlugs : [];
      return { complete, attempts: guesses.length || stats?.days?.[day]?.attempts || 0 };
    },
    splash() {
      const state = readJson(`krosmoz-dle:splash:fr:${day}`);
      const stats = readJson("krosmoz-dle:splash:fr:stats:v2");
      const dayStats = stats?.days?.[day] || {};
      const guesses = Array.isArray(state?.guesses) ? state.guesses : [];
      const attempts = guesses.length || dayStats.attempts || 0;
      // Respecter la partie réellement jouée, y compris les cadrages personnalisés.
      return { complete: Boolean(state?.won || dayStats.won), attempts };
    },
    quiz() {
      const statuses = {};
      ["facile", "moyen", "difficile"].forEach((difficulty) => {
        const result = readJson(`univers-krosmoz:quiz-dle:v2:${day}:${difficulty}`);
        statuses[difficulty] = result?.questionId ? (result.correct ? "Réussi" : "Raté") : "À faire";
      });
      return { complete: Object.values(statuses).every((value) => value !== "À faire"), statuses };
    }
  };

  const states = {};
  const shareSection = document.querySelector("[data-dle-global-share]");
  const refreshResults = () => {
    for (const [mode, read] of Object.entries(gameState)) states[mode] = read();
    document.querySelectorAll("[data-dle-game]").forEach((card) => {
      const complete = Boolean(states[card.dataset.dleGame]?.complete);
      card.classList.toggle("is-wakfu-complete", complete);
      const badge = card.querySelector("[data-dle-success-badge]");
      if (badge) badge.hidden = !complete;
    });
    if (shareSection) shareSection.hidden = !Object.values(states).every(state => state.complete);
  };
  refreshResults();
  if (!engine) return;

  const help = engine.createDialog(document.querySelector("[data-howto-modal]"), "howto-open");
  document.querySelectorAll("[data-howto-open]").forEach(button => button.addEventListener("click", help.open));
  document.querySelectorAll("[data-howto-close]").forEach(button => button.addEventListener("click", help.close));

  const modal = document.querySelector("[data-dle-global-share-modal]");
  const dialog = engine.createDialog(modal, "dle-hub-share-open");
  const image = document.querySelector("[data-dle-global-share-image]");
  const status = document.querySelector("[data-dle-global-share-status]");
  const openButton = document.querySelector("[data-dle-global-share-open]");
  const closeButtons = document.querySelectorAll("[data-dle-global-share-close]");
  const nativeButton = document.querySelector("[data-dle-global-native]");
  // La carte existe dès le début du rendu, même si le PNG n'est pas encore prêt.
  let shareCard = null;

  // Le hub peut être resté ouvert dans un autre onglet ou restauré par le bouton Retour.
  const syncResults = () => {
    const previousDay = day;
    const previous = shareCard && JSON.stringify(states);
    day = currentDay();
    refreshResults();
    if (shareCard && (previousDay !== day || previous !== JSON.stringify(states))) {
      dialog.close();
      if (shareCard.url) URL.revokeObjectURL(shareCard.url);
      shareCard = null;
      image?.removeAttribute("src");
      image?.classList.remove("is-ready");
      status.textContent = "";
    }
  };
  window.addEventListener("pageshow", event => { if (event.persisted) syncResults(); });
  document.addEventListener("visibilitychange", () => { if (!document.hidden) syncResults(); });
  window.addEventListener("storage", event => {
    if (!event.key || /^(krosmoz-dle:|citation-dle:|univers-krosmoz:quiz-dle:)/.test(event.key)) syncResults();
  });

  const loadClassicGrid = async () => {
    const { guesses, targetSlug, snapshots, targetSnapshot } = states.classique;
    if (!targetSlug || !guesses.length) return [];
    try {
      const bySlug = new Map();
      for (const entry of [...snapshots, targetSnapshot]) {
        if (entry?.slug) bySlug.set(entry.slug, entry);
      }
      // Les anciennes sauvegardes ne contiennent que les identifiants.
      if (!bySlug.has(targetSlug) || guesses.some(slug => !bySlug.has(slug))) {
        const response = await fetch("/data/krosmoz-dle.json", { cache: "no-store" });
        if (!response.ok) return [];
        for (const entry of await response.json()) {
          if (!bySlug.has(entry.slug)) bySlug.set(entry.slug, entry);
        }
      }
      const { normalizeEntry, guessStatuses } = engine.classic;
      if (!bySlug.has(targetSlug)) return [];
      const target = normalizeEntry(bySlug.get(targetSlug));
      return guesses.map(slug => bySlug.get(slug)).filter(Boolean)
        .map(character => guessStatuses(normalizeEntry(character), target));
    } catch { return []; }
  };

  const createCard = async () => {
    const number = engine.challengeNumber(day);
    if (document.fonts?.ready) await document.fonts.ready;
    const canvas = document.createElement("canvas");
    canvas.width = 1200;
    canvas.height = 630;
    const ctx = canvas.getContext("2d");
    const classicGrid = await loadClassicGrid();
    const background = await engine.canvas.loadShareImage("/assets/jeux/dle.webp").catch(() => null); ctx.fillStyle = "#07070e"; ctx.fillRect(0, 0, canvas.width, canvas.height); if (background) engine.canvas.drawCoverImage(ctx, background, 0, 0, canvas.width, canvas.height); ctx.fillStyle = "rgba(3,4,8,.87)"; ctx.fillRect(0, 0, canvas.width, canvas.height);
    engine.canvas.roundedPath(ctx, 54, 42, 1092, 546, 18); ctx.fillStyle = "rgba(7,8,14,.78)"; ctx.fill(); ctx.strokeStyle = "rgba(232,201,122,.58)"; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = "#e8c97a"; ctx.font = "700 19px Cinzel, Georgia, serif"; ctx.fillText(`KROSMOZDLE #${number}`, 94, 92);
    ctx.fillStyle = "#fff7df"; ctx.font = "700 46px Cinzel Decorative, Cinzel, Georgia, serif"; ctx.fillText("RÉSULTATS DU JOUR", 94, 150);
    ctx.fillStyle = "rgba(245,234,216,.60)"; ctx.font = "700 14px Cinzel, Georgia, serif"; ctx.fillText("CLASSIQUE", 96, 218);
    ctx.fillStyle = "#fff7df"; ctx.font = "700 22px Cinzel, Georgia, serif"; ctx.fillText(`${states.classique.attempts} ESSAI${states.classique.attempts > 1 ? "S" : ""}`, 96, 250);
    const gridColors = { correct: "#3a8665", partial: "#b47a31", wrong: "#8a4149" };
    const rows = classicGrid.slice(-16).reverse(); const gap = rows.length > 11 ? 3 : 5; const cell = Math.max(11, Math.min(22, Math.floor((238 - gap * Math.max(0, rows.length - 1)) / Math.max(1, rows.length))));
    rows.forEach((row, rowIndex) => row.forEach((cellState, colIndex) => { const x = 96 + colIndex * (cell + 6); const y = 272 + rowIndex * (cell + gap); ctx.fillStyle = gridColors[cellState] || gridColors.wrong; engine.canvas.roundedPath(ctx, x, y, cell, cell, 3); ctx.fill(); ctx.strokeStyle = "rgba(255,247,223,.16)"; ctx.stroke(); }));
    [["CITATION", states.citation.attempts,360], ["SPLASH", states.splash.attempts,360]].forEach(([label, attempts, x], index) => { const y = 302 + index * 104; ctx.fillStyle = "rgba(245,234,216,.60)"; ctx.font = "700 14px Cinzel, Georgia, serif"; ctx.fillText(label, x, y); ctx.fillStyle = "#fff7df"; ctx.font = "700 22px Cinzel, Georgia, serif"; ctx.fillText(`${attempts} ESSAI${attempts > 1 ? "S" : ""}`, x, y + 34); });
    engine.canvas.roundedPath(ctx, 620, 214, 480, 302, 14); ctx.fillStyle = "rgba(2,3,7,.30)"; ctx.fill(); ctx.strokeStyle = "rgba(232,201,122,.18)"; ctx.stroke(); ctx.fillStyle = "#e8c97a"; ctx.font = "700 16px Cinzel, Georgia, serif"; ctx.fillText("QUIZ", 660, 258);
    [["FACILE", states.quiz.statuses.facile], ["MOYEN", states.quiz.statuses.moyen], ["DIFFICILE", states.quiz.statuses.difficile]].forEach(([label,value],i) => { const y=326+i*66; ctx.fillStyle="rgba(245,234,216,.62)"; ctx.font="700 15px Cinzel, Georgia, serif"; ctx.fillText(label, 660, y); ctx.fillStyle=value==="Réussi"?"#2ecfb0":value==="Raté"?"#c96870":"rgba(245,234,216,.50)"; ctx.font="700 20px Cinzel, Georgia, serif"; ctx.fillText(value.toUpperCase(), 870, y); });
    ctx.fillStyle = "#e8c97a"; ctx.font = "700 18px Cinzel, Georgia, serif"; ctx.fillText("univers-krosmoz.fr", 660, 490);
    return new Promise(resolve => canvas.toBlob(resolve, "image/png"));
  };

  const copyImage = async () => {
    syncResults();
    const card = shareCard;
    if (!card?.blob) return false;
    if (!navigator.clipboard?.write || typeof ClipboardItem !== "function") {
      status.textContent = "Copie d'image indisponible sur ce navigateur.";
      return false;
    }
    try {
      await navigator.clipboard.write([
        new ClipboardItem({ [card.blob.type || "image/png"]: card.blob })
      ]);
      if (shareCard === card) status.textContent = "Image copiée dans le presse-papiers.";
      return true;
    } catch {
      if (shareCard === card) status.textContent = "Impossible de copier l'image.";
      return false;
    }
  };
  const open = async () => {
    syncResults();
    if (!shareSection || shareSection.hidden) return;
    if (shareCard) {
      if (shareCard.blob) {
        status.textContent = "";
        dialog.open();
      }
      return;
    }
    const card = { blob: null, url: "" };
    shareCard = card;
    status.textContent = "Préparation du résultat…";
    const blob = await createCard().catch(() => null);
    if (shareCard !== card) return;
    if (!blob) {
      shareCard = null;
      status.textContent = "Le résultat n’a pas pu être généré.";
      return;
    }
    if (image) {
      card.url = URL.createObjectURL(blob);
      image.src = card.url;
      try { await image.decode?.(); } catch { /* L'image peut encore être affichée. */ }
    }
    syncResults();
    if (shareCard !== card) return;
    card.blob = blob;
    image?.classList.add("is-ready");
    status.textContent = "";
    dialog.open();
  };
  openButton?.addEventListener("click", open);
  closeButtons.forEach(button => button.addEventListener("click", dialog.close));
  nativeButton?.addEventListener("click", copyImage);

})();
