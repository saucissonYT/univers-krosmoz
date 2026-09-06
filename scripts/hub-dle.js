(async () => {
  "use strict";

  const helpers = window.KROSMOZ?.helpers;
  const engine = window.KROSMOZ?.dleEngine;
  const day = helpers?.dayKey ? helpers.dayKey() : new Date().toISOString().slice(0, 10);
  const readJson = (key) => { try { return JSON.parse(globalThis.KROSMOZ.safeStorage.getItem(key) || "null"); } catch { return null; } };

  const gameState = {
    classique() {
      const stats = readJson("krosmoz-dle:fr:stats:v2");
      const won = Boolean(stats?.days?.[day]?.won);
      const state = readJson(`krosmoz-dle:fr:${day}`);
      const guesses = Array.isArray(state) ? state : Array.isArray(state?.guesses) ? state.guesses : [];
      const targetSlug = state && !Array.isArray(state)
        ? state.target || globalThis.KROSMOZ.safeStorage.getItem(`krosmoz-dle:fr:${day}:target`) || stats?.days?.[day]?.target || ""
        : globalThis.KROSMOZ.safeStorage.getItem(`krosmoz-dle:fr:${day}:target`) || stats?.days?.[day]?.target || "";
      return { complete: won, attempts: guesses.length, guesses, targetSlug };
    },
    citation() {
      const state = readJson(`citation-dle:fr:${day}`);
      const stats = readJson("citation-dle:fr:stats:v1");
      const complete = Boolean(state?.won || stats?.days?.[day]?.won);
      const guesses = Array.isArray(state?.guessedSlugs) ? state.guessedSlugs : [];
      return { complete, attempts: guesses.length };
    },
    splash() {
      const state = readJson(`krosmoz-dle:splash:fr:${day}`);
      const stats = readJson("krosmoz-dle:splash:fr:stats:v2");
      const dayStats = stats?.days?.[day] || {};
      const guesses = Array.isArray(state?.guesses) ? state.guesses : [];
      const attempts = guesses.length || dayStats.attempts || 0;
      return {
        complete: Boolean(state?.won || dayStats.won),
        won: Boolean(state?.won || dayStats.won),
        attempts,
        guesses,
        targetSlug: state?.targetSlug || dayStats.target || "",
        splashId: state?.splashId || ""
      };
    },
    quiz() {
      const statuses = {};
      ["facile", "moyen", "difficile"].forEach((difficulty) => {
        const result = readJson(`univers-krosmoz:quiz-dle:v2:${day}:${difficulty}`);
        statuses[difficulty] = result ? (result.correct ? "Réussi" : "Raté") : "À faire";
      });
      return { complete: Object.values(statuses).every((value) => value !== "À faire"), statuses };
    }
  };

  const states = Object.fromEntries(Object.entries(gameState).map(([key, getter]) => [key, getter()]));

  const resolveSplashCompletion = async () => {
    const splash = states.splash;
    if (!splash?.won || !engine?.selectDailyItem) return;

    try {
      const response = await fetch("/api/splash-dle-catalog", { cache: "no-store" });
      if (!response.ok) return;

      const catalog = await response.json();
      const splashes = Array.isArray(catalog.splashes) ? catalog.splashes : [];
      const playable = splashes.filter((entry) =>
        entry?.characterSlug &&
        entry.status !== "inactif" &&
        Array.isArray(entry.levelImages) &&
        entry.levelImages.length === 10
      );
      if (!playable.length) return;

      const target = engine.selectDailyItem(playable, day, {
        namespace: "splash",
        minGapDays: 10,
        getId: (entry) => entry.id || entry.characterSlug
      });
      splash.complete = Boolean(
        target?.characterSlug &&
        splash.targetSlug === target.characterSlug &&
        (!splash.guesses.length || splash.guesses.includes(target.characterSlug))
      );
    } catch {
      splash.complete = Boolean(splash.won);
    }
  };

  await resolveSplashCompletion();

  document.querySelectorAll("[data-dle-game]").forEach((card) => {
    const complete = Boolean(states[card.dataset.dleGame]?.complete);
    card.classList.toggle("is-wakfu-complete", complete);
    const badge = card.querySelector("[data-dle-success-badge]");
    if (badge) badge.hidden = !complete;
  });

  const allComplete = Object.values(states).every((state) => state.complete);
  const shareSection = document.querySelector("[data-dle-global-share]");
  if (shareSection) shareSection.hidden = !allComplete;
  if (!allComplete || !engine) return;

  const modal = document.querySelector("[data-dle-global-share-modal]");
  const image = document.querySelector("[data-dle-global-share-image]");
  const status = document.querySelector("[data-dle-global-share-status]");
  const openButton = document.querySelector("[data-dle-global-share-open]");
  const closeButtons = document.querySelectorAll("[data-dle-global-share-close]");
  const nativeButton = document.querySelector("[data-dle-global-native]");
  const number = engine.challengeNumber(day);
  let blob = null;
  let objectUrl = "";

  const loadClassicGrid = async () => {
    try {
      const response = await fetch("/data/krosmoz-dle.json"); if (!response.ok) return []; const characters = await response.json(); if (!Array.isArray(characters) || !characters.length) return [];
      const bySlug = new Map(characters.map((character) => [character.slug, character]));
      const target = bySlug.get(states.classique.targetSlug) || characters[engine.characterIndexForDay(day, characters.length)];
      const normalize = engine.normalize; const asArray = (value) => Array.isArray(value) ? value : [value].filter(Boolean);
      const statusFor = (actual, expected, partial = false) => { const left = [...new Set(asArray(actual).map(normalize).filter(Boolean))]; const right = [...new Set(asArray(expected).map(normalize).filter(Boolean))]; if (left.length === right.length && left.every((value) => right.includes(value))) return "correct"; if (partial && left.some((value) => right.includes(value))) return "partial"; return "wrong"; };
      return states.classique.guesses.map((slug) => bySlug.get(slug)).filter(Boolean).map((character) => [statusFor(character.sexe, target.sexe), statusFor(character.classe, target.classe), statusFor(character.groupe, target.groupe, true), statusFor(character.region, target.region, true), statusFor(character.univers, target.univers, true)]);
    } catch { return []; }
  };

  const createCard = async () => {
    if (blob) return blob; if (document.fonts?.ready) await document.fonts.ready; const canvas = document.createElement("canvas"); canvas.width = 1200; canvas.height = 630; const ctx = canvas.getContext("2d"); const classicGrid = await loadClassicGrid();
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
    blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/png", .95)); if (objectUrl) URL.revokeObjectURL(objectUrl); objectUrl = URL.createObjectURL(blob); if (image) { image.classList.remove("is-ready"); image.src = objectUrl; try { if (image.decode) await image.decode(); } catch {} image.classList.add("is-ready"); } return blob;
  };

  const copyImage = async () => {
    const card = await createCard();
    if (!card || !navigator.clipboard?.write || typeof ClipboardItem !== "function") {
      status.textContent = "Copie d'image indisponible sur ce navigateur.";
      return false;
    }
    try {
      await navigator.clipboard.write([
        new ClipboardItem({ [card.type || "image/png"]: card })
      ]);
      status.textContent = "Image copiée dans le presse-papiers.";
      return true;
    } catch {
      status.textContent = "Impossible de copier l'image.";
      return false;
    }
  };
  const open = async () => { status.textContent = "Préparation du résultat…"; const card = await createCard(); if (!card) { status.textContent = "Le résultat n’a pas pu être généré."; return; } modal.hidden = false; document.body.classList.add("dle-hub-share-open"); status.textContent = ""; modal.querySelector("button")?.focus(); };
  const close = () => { modal.hidden = true; document.body.classList.remove("dle-hub-share-open"); };
  openButton?.addEventListener("click", open); closeButtons.forEach((button) => button.addEventListener("click", close));
  nativeButton?.addEventListener("click", copyImage);
  document.addEventListener("keydown", (event) => { if (event.key === "Escape" && modal && !modal.hidden) close(); });

})();
