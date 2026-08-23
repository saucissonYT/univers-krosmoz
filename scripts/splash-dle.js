const TODAY_URL = "/api/splash-dle-today";
const CATALOG_URL = "/api/splash-dle-catalog";
const STORAGE_PREFIX = "krosmoz-dle:splash:fr";
const DLE_GAME_KEY = "splash";
const SPLASH_LEVEL_COUNT = 10;

const $ = selector => document.querySelector(selector);
const searchInput = $("#character-search");
const guessButton = $("#guess-button");
const suggestionsEl = $("#suggestions");
const messageEl = $("#dle-message");
const imageEl = $("#splash-image");
const frameEl = $("#splash-frame");
const levelEl = $("#splash-level");
const guessesEl = $("#splash-guesses");
const foundCountEl = $("#dle-found-count");
const resultButton = $("#dle-result-button");
const yesterdayLink = $("#dle-yesterday-character");
const winModal = $("#dle-win-modal");
const winImage = $("#dle-win-image");
const winName = $("#dle-win-name");
const winAttempts = $("#dle-win-attempts");
const winLink = $("#dle-win-link");
const winClose = $("#dle-win-close");
const winShare = $("#dle-win-share");
const shareStatus = $("#dle-share-status");
const shareModal = $("#dle-share-modal");
const closeShareButtons = document.querySelectorAll("[data-close-dle-share]");
const generatedShareImage = $("#dle-generated-share-image");
const downloadShareCardButton = $("#dle-download-share-card");
const copyShareTextButton = $("#dle-copy-share-text");
const nativeShareButton = $("#dle-native-share");
const shareModalStatus = $("#dle-share-modal-status");
const nextCountdown = $("#dle-next-countdown");

let characters = [];
let splashes = [];
let target = null;
let targetCharacter = null;
let selectedSlug = null;
let guessedSlugs = [];

const engine = window.KROSMOZ.dleEngine;
const dayKey = window.KROSMOZ.helpers.dayKey;
const normalize = engine.normalize;
const countdown = engine.createCountdown(nextCountdown);
const wins = engine.createWins({ gameKey: DLE_GAME_KEY, foundCountEl, voterKey: "krosmoz-dle:fr:voter" });
const shareText = () => {
  const attempts = guessedSlugs.length;
  const number = engine.challengeNumber(dayKey());
  return `KrosmozDLE #${number} — Splash : ${attempts} essai${attempts > 1 ? "s" : ""}\nunivers-krosmoz.fr`;
};

async function createShareCard() {
  if (document.fonts?.ready) await document.fonts.ready;
  const canvas = document.createElement("canvas"); canvas.width = 1200; canvas.height = 630;
  const context = canvas.getContext("2d"); const attempts = guessedSlugs.length; const number = engine.challengeNumber(dayKey());
  const background = await engine.canvas.loadShareImage("/assets/jeux/assets-dle/splash-chronologies.webp").catch(() => null);
  context.fillStyle = "#07070e"; context.fillRect(0, 0, canvas.width, canvas.height);
  if (background) engine.canvas.drawCoverImage(context, background, 0, 0, canvas.width, canvas.height);
  context.fillStyle = "rgba(3,4,8,.84)"; context.fillRect(0, 0, canvas.width, canvas.height);
  engine.canvas.roundedPath(context, 58, 48, 1084, 534, 18); context.fillStyle = "rgba(7,8,14,.72)"; context.fill(); context.strokeStyle = "rgba(232,201,122,.55)"; context.lineWidth = 2; context.stroke();
  context.fillStyle = "#e8c97a"; context.font = "700 20px Cinzel, Georgia, serif"; context.fillText(`KROSMOZDLE #${number}`, 96, 118);
  context.fillStyle = "#fff7df"; context.font = "700 68px Cinzel Decorative, Cinzel, Georgia, serif"; context.fillText("SPLASH", 96, 220);
  context.fillStyle = "#2ecfb0"; context.font = "700 34px Cinzel, Georgia, serif"; context.fillText(`TROUVÉ EN ${attempts} ESSAI${attempts > 1 ? "S" : ""}`, 96, 292);
  context.fillStyle = "rgba(245,234,216,.62)"; context.font = "24px IM Fell English, Georgia, serif"; context.fillText("Défi quotidien du Krosmoz", 96, 390);
  context.fillStyle = "#e8c97a"; context.font = "700 20px Cinzel, Georgia, serif"; context.fillText("univers-krosmoz.fr", 96, 548);
  return new Promise((resolve) => canvas.toBlob(resolve, "image/png", .95));
}

const share = engine.createShareModal({
  createShareCard,
  shareText,
  downloadName: () => `splash-dle-${dayKey()}.png`,
  elements: { shareModal, shareModalStatus, generatedShareImage, shareStatus, downloadShareCardButton, copyShareTextButton, nativeShareButton, closeShareButtons }
});
const win = engine.createWinModal({ winModal, winClose, countdown, share });
const storageKey = () => `${STORAGE_PREFIX}:${dayKey()}`;
const getCharacter = slug => characters.find(character => character.slug === slug) || null;
const hasTenSplashLevels = splash => Array.isArray(splash?.levelImages) && splash.levelImages.length === SPLASH_LEVEL_COUNT;

function revealSplashImage() {
  frameEl?.classList.remove("is-image-pending");
}

imageEl?.addEventListener("load", revealSplashImage);
imageEl?.addEventListener("error", revealSplashImage);

function refreshFoundCount() {
  return wins.refreshFoundCount();
}

function sendWin() {
  if (!targetCharacter) return;
  return wins.sendWin(targetCharacter.slug, guessedSlugs.length);
}

function updateZoom(forcedStep = null) {
  const step = forcedStep === null
    ? Math.min(guessedSlugs.length, SPLASH_LEVEL_COUNT - 1)
    : Math.max(0, Math.min(SPLASH_LEVEL_COUNT - 1, forcedStep));
  imageEl.src = target.levelImages[step];
  levelEl.textContent = `Zoom ${step + 1} / ${SPLASH_LEVEL_COUNT}`;
}

function saveState(won = false) {
  localStorage.setItem(storageKey(), JSON.stringify({ guesses: guessedSlugs, won }));
}

function renderGuess(character, correct) {
  const row = document.createElement("div");
  row.className = `splash-guess ${correct ? "is-correct" : "is-wrong"}`;
  const img = document.createElement("img");
  img.src = character.portrait;
  img.alt = "";
  const name = document.createElement("strong");
  name.textContent = character.nom;
  const result = document.createElement("span");
  result.textContent = correct ? "✓ Trouvé" : "✕ Raté";
  row.append(img, name, result);
  guessesEl.prepend(row);
}

function renderSuggestions(query) {
  const q = normalize(query);
  suggestionsEl.replaceChildren();
  if (!q) {
    suggestionsEl.classList.remove("open");
    return;
  }

  const used = new Set(guessedSlugs);
  const matches = characters.filter(character => !used.has(character.slug) && normalize(character.nom).includes(q)).slice(0, 8);
  for (const character of matches) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "dle-suggestion";
    button.setAttribute("role", "option");
    const text = document.createElement("span");
    const strong = document.createElement("strong");
    strong.textContent = character.nom;
    const small = document.createElement("small");
    small.textContent = "Personnage du Krosmoz";
    text.append(strong, small);
    button.append(text);
    button.addEventListener("click", () => {
      selectedSlug = character.slug;
      searchInput.value = character.nom;
      suggestionsEl.classList.remove("open");
      searchInput.focus();
    });
    suggestionsEl.append(button);
  }
  suggestionsEl.classList.toggle("open", matches.length > 0);
}

function showWin() {
  if (!targetCharacter) return;
  if (resultButton) resultButton.hidden = false;
  win.show(() => {
    imageEl.src = target.levelImages[SPLASH_LEVEL_COUNT - 1];
    levelEl.textContent = "Image révélée";
    winImage.src = target.levelImages[SPLASH_LEVEL_COUNT - 1];
    winImage.alt = targetCharacter.nom;
    winName.textContent = targetCharacter.nom;
    winAttempts.textContent = `${guessedSlugs.length} tentative${guessedSlugs.length > 1 ? "s" : ""}`;
    winLink.href = targetCharacter.lien || "#";
    countdown.start();
  });
}

winShare?.addEventListener("click", () => share.openShareModal());
share.bind();
resultButton?.addEventListener("click", () => {
  if (targetCharacter) showWin();
});

function submitGuess() {
  if (!targetCharacter) {
    messageEl.textContent = "Ce Splash n'est pas encore lié à un personnage.";
    return;
  }

  const typed = normalize(searchInput.value);
  let character = selectedSlug ? characters.find(candidate => candidate.slug === selectedSlug) : null;
  if (!character || normalize(character.nom) !== typed) character = characters.find(candidate => normalize(candidate.nom) === typed);
  if (!character) {
    messageEl.textContent = "Choisis un personnage dans la liste.";
    return;
  }
  if (guessedSlugs.includes(character.slug)) {
    messageEl.textContent = "Tu as déjà essayé ce personnage.";
    return;
  }

  guessedSlugs.push(character.slug);
  const correct = character.slug === targetCharacter.slug;
  renderGuess(character, correct);
  selectedSlug = null;
  searchInput.value = "";
  suggestionsEl.classList.remove("open");
  updateZoom();

  if (correct) {
    messageEl.textContent = `Trouvé ! Le personnage du jour était ${targetCharacter.nom}.`;
    saveState(true);
    searchInput.disabled = true;
    guessButton.disabled = true;
    sendWin();
    showWin();
  } else {
    messageEl.textContent = "Raté — l'image vient de dézoomer un peu.";
    saveState(false);
  }
}

function loadState() {
  try {
    const state = JSON.parse(localStorage.getItem(storageKey()) || "null");
    if (!state || !Array.isArray(state.guesses)) return;
    guessedSlugs = state.guesses.filter(slug => characters.some(character => character.slug === slug));
    for (const slug of guessedSlugs) {
      const character = getCharacter(slug);
      renderGuess(character, character.slug === targetCharacter?.slug);
    }
    updateZoom();
    if (state.won && guessedSlugs.includes(targetCharacter?.slug)) {
      searchInput.disabled = true;
      guessButton.disabled = true;
      messageEl.textContent = `Déjà trouvé aujourd'hui : ${targetCharacter.nom}.`;
      imageEl.src = target.levelImages[SPLASH_LEVEL_COUNT - 1];
      levelEl.textContent = "Image révélée";
      if (resultButton) resultButton.hidden = false;
    }
  } catch {
    localStorage.removeItem(storageKey());
  }
}

async function init() {
  try {
    const dailyResponse = await fetch(TODAY_URL, { cache: "no-store" });
    if (!dailyResponse.ok) throw new Error(`HTTP ${dailyResponse.status}`);
    const daily = await dailyResponse.json();
    characters = Array.isArray(daily.characters) ? daily.characters : [];
    characters.sort((a, b) => a.nom.localeCompare(b.nom, "fr"));
    target = daily.target || null;
    targetCharacter = getCharacter(target?.characterSlug);
    if (!target || !targetCharacter || !hasTenSplashLevels(target)) throw new Error("Splash quotidien invalide");

    // Affiche le premier niveau immediatement : le navigateur lance le chargement
    // des que le Splash du jour est connu, sans masquer l image derriere un loader.
    imageEl.src = target.levelImages[0];

    // Precharge discretement les niveaux suivants pour rendre les dezooms
    // presque instantanes apres les premieres tentatives.
    for (const src of target.levelImages.slice(1)) {
      const preload = new Image();
      preload.decoding = "async";
      preload.src = src;
    }

    const yesterdayCharacter = daily.yesterday?.character || null;
    yesterdayLink.textContent = yesterdayCharacter?.nom || "--";
    yesterdayLink.href = yesterdayCharacter?.lien || "#";

    refreshFoundCount();
    win.bind();
    searchInput.addEventListener("input", () => {
      selectedSlug = null;
      renderSuggestions(searchInput.value);
    });
    searchInput.addEventListener("keydown", event => {
      if (event.key === "Enter") submitGuess();
      if (event.key === "Escape") suggestionsEl.classList.remove("open");
    });
    guessButton.addEventListener("click", submitGuess);
    document.addEventListener("click", event => {
      if (!event.target.closest(".dle-search-input")) suggestionsEl.classList.remove("open");
    });
    loadState();
  } catch (error) {
    console.error(error);
    messageEl.textContent = "Impossible de charger le Splash Dle.";
  }
}

init();

// ----- Mode test Splash Dle (validation locale, indépendant du défi quotidien) -----
(() => {
  const toggle = document.querySelector("[data-splash-test-toggle]");
  const panel = document.querySelector("[data-splash-test-panel]");
  if (!toggle || !panel) return;

  const grid = panel.querySelector("[data-splash-test-grid]");
  const canvas = panel.querySelector("[data-splash-test-canvas]");
  const context = canvas?.getContext("2d");
  const indexEl = panel.querySelector("[data-splash-test-index]");
  const nameEl = panel.querySelector("[data-splash-test-name]");
  const linkEl = panel.querySelector("[data-splash-test-link]");
  const newBadgeEl = panel.querySelector("[data-splash-test-new]");
  const levelEl = panel.querySelector("[data-splash-test-level]");
  const progressEl = panel.querySelector("[data-splash-test-progress]");
  const prev = panel.querySelector("[data-splash-test-prev]");
  const next = panel.querySelector("[data-splash-test-next]");
  const random = panel.querySelector("[data-splash-test-random]");
  const zoomPrev = panel.querySelector("[data-splash-test-zoom-prev]");
  const zoomNext = panel.querySelector("[data-splash-test-zoom-next]");
  const ok = panel.querySelector("[data-splash-test-ok]");
  const bad = panel.querySelector("[data-splash-test-bad]");
  const reset = panel.querySelector("[data-splash-test-reset]");
  const focusEditor = panel.querySelector("[data-splash-test-focus-editor]");
  const focusImage = panel.querySelector("[data-splash-test-focus-image]");
  const focusCursor = panel.querySelector("[data-splash-test-focus-cursor]");
  const focusValues = panel.querySelector("[data-splash-test-focus-values]");
  const focusOrigin = panel.querySelector("[data-splash-test-focus-origin]");
  const focusSave = panel.querySelector("[data-splash-test-focus-save]");
  const focusCopy = panel.querySelector("[data-splash-test-focus-copy]");
  const focusStatus = panel.querySelector("[data-splash-test-focus-status]");
  const TEST_STORAGE_KEY = "krosmoz-dle:splash:test:checks:v1";
  const TEST_FOCUS_KEY = "krosmoz-dle:splash:test:focus:v1";
  const ZOOM_STEPS = [10, 9, 8, 7, 6, 5, 4, 3, 2, 1];

  let testItems = [];
  let testIndex = 0;
  let testZoom = 0;
  let checks = {};
  let savedFocus = {};
  let workingFocus = { x: 50, y: 50 };
  let draggingFocus = false;
  let previewSource = null;
  let previewSourceUrl = "";

  const clampPercent = value => Math.max(0, Math.min(100, Number(value) || 0));
  const loadChecks = () => {
    try { checks = JSON.parse(localStorage.getItem(TEST_STORAGE_KEY) || "{}") || {}; }
    catch { checks = {}; }
  };
  const saveChecks = () => localStorage.setItem(TEST_STORAGE_KEY, JSON.stringify(checks));
  const loadSavedFocus = () => {
    try { savedFocus = JSON.parse(localStorage.getItem(TEST_FOCUS_KEY) || "{}") || {}; }
    catch { savedFocus = {}; }
  };
  const persistSavedFocus = () => localStorage.setItem(TEST_FOCUS_KEY, JSON.stringify(savedFocus));
  const current = () => testItems[testIndex] || null;
  const originalFocus = item => ({
    x: clampPercent(item?.focusX ?? 50),
    y: clampPercent(item?.focusY ?? 50)
  });
  const storedFocus = item => {
    const stored = savedFocus[item?.id];
    return stored ? { x: clampPercent(stored.x), y: clampPercent(stored.y) } : originalFocus(item);
  };

  const renderProgress = () => {
    const checked = testItems.filter(item => checks[item.id] === "ok" || checks[item.id] === "bad").length;
    progressEl.textContent = `${checked} / ${testItems.length} vérifiés`;
  };
  const refreshGridClasses = () => {
    grid.querySelectorAll(".splash-test-cell").forEach((cell, idx) => {
      const item = testItems[idx];
      cell.classList.toggle("is-current", idx === testIndex);
      cell.classList.toggle("is-ok", checks[item?.id] === "ok");
      cell.classList.toggle("is-bad", checks[item?.id] === "bad");
      cell.classList.toggle("has-focus-save", Boolean(savedFocus[item?.id]));
      cell.classList.toggle("is-new", item?.isNew === true);
    });
    renderProgress();
  };

  const displayedImageRect = () => {
    const rect = focusEditor?.getBoundingClientRect();
    if (!rect || !rect.width || !rect.height) return null;
    const naturalWidth = focusImage?.naturalWidth || 16;
    const naturalHeight = focusImage?.naturalHeight || 9;
    const imageAspect = naturalWidth / naturalHeight;
    const boxAspect = rect.width / rect.height;
    if (imageAspect >= boxAspect) {
      const width = rect.width;
      const height = width / imageAspect;
      return { rect, left: 0, top: (rect.height - height) / 2, width, height };
    }
    const height = rect.height;
    const width = height * imageAspect;
    return { rect, left: (rect.width - width) / 2, top: 0, width, height };
  };
  const positionCursor = () => {
    const displayed = displayedImageRect();
    if (!displayed || !focusCursor) return;
    focusCursor.style.left = `${displayed.left + displayed.width * workingFocus.x / 100}px`;
    focusCursor.style.top = `${displayed.top + displayed.height * workingFocus.y / 100}px`;
    focusValues.textContent = `X ${workingFocus.x.toFixed(2)} % · Y ${workingFocus.y.toFixed(2)} %`;
  };
  const drawPreview = () => {
    if (!context || !canvas || !previewSource?.complete || !previewSource.naturalWidth) return;
    const width = previewSource.naturalWidth;
    const height = previewSource.naturalHeight;
    const zoom = ZOOM_STEPS[Math.max(0, Math.min(ZOOM_STEPS.length - 1, testZoom))];
    const maxSquare = Math.min(width, height);
    const size = Math.max(1, maxSquare / zoom);
    const centerX = width * workingFocus.x / 100;
    const centerY = height * workingFocus.y / 100;
    const left = Math.max(0, Math.min(width - size, centerX - size / 2));
    const top = Math.max(0, Math.min(height - size, centerY - size / 2));
    context.clearRect(0, 0, canvas.width, canvas.height);
    context.drawImage(previewSource, left, top, size, size, 0, 0, canvas.width, canvas.height);
  };
  const loadPreviewSource = item => {
    if (!item?.image) return;
    if (previewSourceUrl === item.image && previewSource?.complete) {
      drawPreview();
      return;
    }
    previewSourceUrl = item.image;
    previewSource = new Image();
    previewSource.onload = drawPreview;
    previewSource.src = item.image;
  };
  const renderFocus = item => {
    if (!item) return;
    focusImage.src = item.image;
    positionCursor();
    drawPreview();
  };
  const setWorkingFocus = (x, y) => {
    workingFocus = { x: clampPercent(x), y: clampPercent(y) };
    positionCursor();
    drawPreview();
    focusStatus.textContent = "Position modifiée — clique sur « Enregistrer ce cadrage » pour la conserver.";
    focusStatus.className = "splash-test-focus-status is-working";
  };

  const renderTest = () => {
    const item = current();
    if (!item) return;
    testZoom = Math.max(0, Math.min(SPLASH_LEVEL_COUNT - 1, testZoom));
    const character = getCharacter(item.characterSlug);
    indexEl.textContent = `${testIndex + 1} / ${testItems.length}`;
    nameEl.textContent = character?.nom || item.characterSlug || item.id;
    linkEl.href = character?.lien || "#";
    linkEl.hidden = !character?.lien;
    if (newBadgeEl) newBadgeEl.hidden = item.isNew !== true;
    levelEl.textContent = `Zoom ${testZoom + 1} / ${SPLASH_LEVEL_COUNT}`;
    workingFocus = storedFocus(item);
    focusStatus.textContent = savedFocus[item.id]
      ? "Cadrage personnalisé sauvegardé dans ce navigateur."
      : "Cadrage d'origine du projet.";
    focusStatus.className = savedFocus[item.id]
      ? "splash-test-focus-status is-saved"
      : "splash-test-focus-status";
    loadPreviewSource(item);
    renderFocus(item);
    refreshGridClasses();
  };
  const select = index => {
    if (!testItems.length) return;
    testIndex = (index + testItems.length) % testItems.length;
    testZoom = 0;
    renderTest();
  };
  const mark = value => {
    const item = current();
    if (!item) return;
    checks[item.id] = value;
    saveChecks();
    refreshGridClasses();
  };
  const buildGrid = () => {
    grid.replaceChildren();
    testItems.forEach((item, idx) => {
      const character = getCharacter(item.characterSlug);
      const cell = document.createElement("button");
      cell.type = "button";
      cell.className = "splash-test-cell";
      cell.textContent = String(idx + 1).padStart(3, "0");
      cell.title = `${character?.nom || item.characterSlug || item.id}${item.isNew ? " — NOUVEAU, cadrage à vérifier" : ""}`;
      cell.classList.toggle("is-new", item.isNew === true);
      cell.addEventListener("click", () => select(idx));
      grid.appendChild(cell);
    });
  };
  const prepare = () => {
    if (testItems.length) return true;
    if (!Array.isArray(splashes) || !splashes.length || !Array.isArray(characters) || !characters.length) return false;
    testItems = splashes
      .filter(splash => splash.characterSlug && splash.status !== "inactif" && splash.image)
      .slice()
      .sort((a, b) => {
        const an = getCharacter(a.characterSlug)?.nom || a.characterSlug;
        const bn = getCharacter(b.characterSlug)?.nom || b.characterSlug;
        return an.localeCompare(bn, "fr");
      });
    loadChecks();
    loadSavedFocus();
    buildGrid();
    renderTest();
    return true;
  };
  const updateFocusFromPointer = event => {
    const displayed = displayedImageRect();
    if (!displayed) return;
    const localX = event.clientX - displayed.rect.left - displayed.left;
    const localY = event.clientY - displayed.rect.top - displayed.top;
    setWorkingFocus(localX / displayed.width * 100, localY / displayed.height * 100);
  };
  const copyFocusChanges = async () => {
    const payload = Object.fromEntries(Object.entries(savedFocus).map(([id, value]) => [id, {
      focusX: Math.round(clampPercent(value.x) * 100) / 100,
      focusY: Math.round(clampPercent(value.y) * 100) / 100
    }]));
    const text = JSON.stringify(payload, null, 2);
    try {
      await navigator.clipboard.writeText(text);
      focusStatus.textContent = `${Object.keys(payload).length} cadrage(s) copié(s). Tu pourras me les envoyer pour générer le patch définitif.`;
      focusStatus.className = "splash-test-focus-status is-saved";
    } catch {
      window.prompt("Copie les cadrages modifiés :", text);
    }
  };

  let catalogLoading = null;
  const ensureTestCatalog = async () => {
    if (Array.isArray(splashes) && splashes.length) return true;
    if (!catalogLoading) {
      catalogLoading = fetch(CATALOG_URL, { cache: "no-store" })
        .then((response) => {
          if (!response.ok) throw new Error(`HTTP ${response.status}`);
          return response.json();
        })
        .then((catalog) => {
          splashes = Array.isArray(catalog.splashes) ? catalog.splashes : [];
          if (Array.isArray(catalog.characters) && catalog.characters.length) {
            characters = catalog.characters;
            characters.sort((a, b) => a.nom.localeCompare(b.nom, "fr"));
          }
          return splashes.length > 0;
        })
        .catch((error) => {
          catalogLoading = null;
          console.error(error);
          return false;
        });
    }
    return catalogLoading;
  };

  toggle.addEventListener("click", async () => {
    const opening = panel.hidden;
    panel.hidden = !opening;
    toggle.setAttribute("aria-expanded", String(opening));
    toggle.textContent = opening ? "Masquer le mode test" : "Mode test des Splash";
    if (opening) {
      const ready = await ensureTestCatalog();
      if (ready) prepare();
      panel.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  });
  prev?.addEventListener("click", () => select(testIndex - 1));
  next?.addEventListener("click", () => select(testIndex + 1));
  random?.addEventListener("click", () => select(Math.floor(Math.random() * Math.max(1, testItems.length))));
  zoomPrev?.addEventListener("click", () => { testZoom = Math.max(0, testZoom - 1); levelEl.textContent = `Zoom ${testZoom + 1} / ${SPLASH_LEVEL_COUNT}`; drawPreview(); });
  zoomNext?.addEventListener("click", () => { testZoom = Math.min(SPLASH_LEVEL_COUNT - 1, testZoom + 1); levelEl.textContent = `Zoom ${testZoom + 1} / ${SPLASH_LEVEL_COUNT}`; drawPreview(); });
  ok?.addEventListener("click", () => mark("ok"));
  bad?.addEventListener("click", () => mark("bad"));
  focusImage?.addEventListener("load", positionCursor);
  window.addEventListener("resize", () => { if (!panel.hidden) positionCursor(); });
  focusEditor?.addEventListener("pointerdown", event => {
    draggingFocus = true;
    focusEditor.setPointerCapture?.(event.pointerId);
    updateFocusFromPointer(event);
  });
  focusEditor?.addEventListener("pointermove", event => { if (draggingFocus) updateFocusFromPointer(event); });
  const stopDragging = event => {
    draggingFocus = false;
    try { focusEditor?.releasePointerCapture?.(event.pointerId); } catch {}
  };
  focusEditor?.addEventListener("pointerup", stopDragging);
  focusEditor?.addEventListener("pointercancel", stopDragging);
  focusOrigin?.addEventListener("click", () => {
    const item = current();
    if (!item) return;
    const focus = originalFocus(item);
    setWorkingFocus(focus.x, focus.y);
  });
  focusSave?.addEventListener("click", () => {
    const item = current();
    if (!item) return;
    savedFocus[item.id] = { x: workingFocus.x, y: workingFocus.y };
    persistSavedFocus();
    focusStatus.textContent = "✓ Cadrage sauvegardé dans ce navigateur.";
    focusStatus.className = "splash-test-focus-status is-saved";
    refreshGridClasses();
  });
  focusCopy?.addEventListener("click", copyFocusChanges);
  reset?.addEventListener("click", () => {
    if (!window.confirm("Réinitialiser toutes les validations du mode test Splash ?")) return;
    checks = {};
    localStorage.removeItem(TEST_STORAGE_KEY);
    refreshGridClasses();
  });
})();
