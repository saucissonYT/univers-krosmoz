import { applySplashFrame, splashImageSource, validSplashLevels } from "./splash-framing.js?v=c15f613191";

const CATALOG_URL = "/api/splash-dle-catalog";
const STORAGE_PREFIX = "krosmoz-dle:splash:fr";
const DLE_GAME_KEY = "splash";
const SPLASH_LEVEL_COUNT = 10;
const MAX_VISIBLE_GUESSES = 10;

const $ = selector => document.querySelector(selector);
const searchInput = $("#character-search");
const guessButton = $("#guess-button");
const suggestionsEl = $("#suggestions");
const messageEl = $("#dle-message");
const imageEl = $("#splash-image");
const levelEl = $("#splash-level");
const splashHint = $("#splash-hint");
const guessesEl = $("#splash-guesses");
const foundCountEl = $("#dle-found-count");
const yesterdayLink = $("#dle-yesterday-character");
const resultButton = $("#dle-result-button");
const winModal = $("#dle-win-modal");
const winImage = $("#dle-win-image");
const winName = $("#dle-win-name");
const winAttempts = $("#dle-win-attempts");
const winStats = $("#dle-win-stats");
const winLink = $("#dle-win-link");
const winShare = $("#dle-win-share");
const winClose = $("#dle-win-close");
const nextCountdown = $("#dle-next-countdown");
const shareModal = $("#dle-share-modal");
const shareModalStatus = $("#dle-share-modal-status");
const generatedShareImage = $("#dle-generated-share-image");
const shareStatus = $("#dle-share-status");
const downloadShareCardButton = $("#dle-download-share-card");
const copyShareTextButton = $("#dle-copy-share-text");
const nativeShareButton = $("#dle-native-share");
const closeShareButtons = document.querySelectorAll("[data-close-dle-share]");

let characters = [];
let guessableCharacters = [];
let splashes = [];
let target = null;
let targetCharacter = null;
let selectedSlug = null;
let guessedSlugs = [];
let latestWinStats = null;

const engine = window.KROSMOZ.dleEngine;
const sessionDay = window.KROSMOZ.helpers.dayKey();
const dayKey = () => sessionDay;
const previousDayKey = window.KROSMOZ.helpers.previousDayKey;
const normalize = engine.normalize;
const countdown = engine.createCountdown(nextCountdown, sessionDay);
const wins = engine.createWins({ sessionDay, gameKey: DLE_GAME_KEY, foundCountEl, voterKey: "krosmoz-dle:fr:voter" });
const stats = engine.createStats({
  sessionDay,
  prefix: STORAGE_PREFIX,
  statsVersion: "v2",
  bestLabel: "Meilleur score",
  getTargetSlug: () => targetCharacter?.slug || "",
  getDayExtra: () => ({})
});
const storageKey = () => `${STORAGE_PREFIX}:${dayKey()}`;
const getCharacter = slug => characters.find(character => character.slug === slug) || null;
const hasTenSplashLevels = splash => validSplashLevels(splash?.levels) || (Array.isArray(splash?.levelImages) && splash.levelImages.length === SPLASH_LEVEL_COUNT);

const shareText = () => {
  const attempts = guessedSlugs.length;
  return [
    `J'ai trouvé le personnage #splashdle en ${attempts} tentative${attempts > 1 ? "s" : ""} ⚔️`,
    "univers-krosmoz.fr"
  ].filter(Boolean).join("\n");
};

async function createShareCard() {
  if (document.fonts?.ready) await document.fonts.ready;

  const canvas = document.createElement("canvas");
  canvas.width = 1200;
  canvas.height = 630;
  const context = canvas.getContext("2d");
  const number = engine.challengeNumber(dayKey());
  const attempts = guessedSlugs.length;
  const revealedImage = splashImageSource(target, SPLASH_LEVEL_COUNT - 1) || imageEl?.src || "";
  const splash = revealedImage ? await engine.canvas.loadShareImage(revealedImage).catch(() => null) : null;
  const background = await engine.canvas.loadShareImage("/assets/jeux/assets-dle/splash-chronologies.webp").catch(() => null);
  const logo = await engine.canvas.loadShareImage("/assets/logo-krosmoz.webp").catch(() => null);

  context.fillStyle = "#07070e";
  context.fillRect(0, 0, canvas.width, canvas.height);

  if (background) {
    engine.canvas.drawCoverImage(context, background, 0, 0, canvas.width, canvas.height);
    context.fillStyle = "rgba(3,4,8,.62)";
    context.fillRect(0, 0, canvas.width, canvas.height);
  }

  engine.canvas.roundedPath(context, 58, 48, 1084, 534, 18);
  context.fillStyle = "rgba(7,8,14,.74)";
  context.fill();
  context.strokeStyle = "rgba(232,201,122,.62)";
  context.lineWidth = 2;
  context.stroke();

  context.textAlign = "left";
  context.textBaseline = "alphabetic";
  context.fillStyle = "#e8c97a";
  context.font = "700 20px Cinzel, Georgia, serif";
  context.fillText(`SPLASHDLE #${number}`, 96, 112);

  context.fillStyle = "#fff7df";
  context.font = "700 64px Cinzel Decorative, Cinzel, Georgia, serif";
  context.fillText("SPLASH", 96, 198);

  context.fillStyle = "rgba(245,234,216,.82)";
  context.font = "700 28px Cinzel, Georgia, serif";
  context.fillText("J'ai trouvé le personnage", 96, 270);

  context.fillStyle = "#e8c97a";
  context.font = "700 34px Cinzel, Georgia, serif";
  context.fillText(`#splashdle`, 96, 334);

  context.fillStyle = "#fff7df";
  context.font = "700 30px Cinzel, Georgia, serif";
  context.fillText(`en ${attempts} tentative${attempts > 1 ? "s" : ""} ⚔️`, 96, 394);

  if (splash) {
    const imageX = 705;
    const imageY = 104;
    const imageW = 340;
    const imageH = 384;
    const pixelImage = document.createElement("canvas");
    pixelImage.width = 22;
    pixelImage.height = 25;
    const pixelImageContext = pixelImage.getContext("2d");
    engine.canvas.drawCoverImage(pixelImageContext, splash, 0, 0, pixelImage.width, pixelImage.height);
    context.save();
    engine.canvas.roundedPath(context, imageX, imageY, imageW, imageH, 14);
    context.clip();
    context.imageSmoothingEnabled = false;
    context.drawImage(pixelImage, imageX, imageY, imageW, imageH);
    context.imageSmoothingEnabled = true;
    context.restore();
    engine.canvas.roundedPath(context, imageX, imageY, imageW, imageH, 14);
    context.strokeStyle = "rgba(232,201,122,.82)";
    context.lineWidth = 4;
    context.stroke();
  }

  const logoSize = 28;
  const footerX = 96;
  const footerY = 536;
  if (logo) {
    context.save();
    context.beginPath();
    context.arc(footerX + logoSize / 2, footerY - logoSize / 2 + 5, logoSize / 2, 0, Math.PI * 2);
    context.clip();
    engine.canvas.drawCoverImage(context, logo, footerX, footerY - logoSize + 5, logoSize, logoSize);
    context.restore();
  }
  context.fillStyle = "#e8c97a";
  context.font = "700 22px Cinzel, Georgia, serif";
  context.fillText("univers-krosmoz.fr", footerX + logoSize + 12, footerY);

  return new Promise(resolve => canvas.toBlob(resolve, "image/png", .95));
}

const share = engine.createShareModal({
  createShareCard,
  shareText,
  downloadName: () => `splash-dle-${dayKey()}.png`,
  shareImageOnly: true,
  elements: {
    shareModal,
    shareModalStatus,
    generatedShareImage,
    shareStatus,
    downloadShareCardButton,
    copyShareTextButton,
    nativeShareButton,
    closeShareButtons
  }
});
const win = engine.createWinModal({ winModal, winClose, countdown, share });

function refreshFoundCount() {
  return wins.refreshFoundCount();
}

function sendWin() {
  if (!targetCharacter) return;
  return wins.sendWin(targetCharacter.slug, guessedSlugs.length);
}

function setSplashImage(step) {
  splashHint.hidden = step === SPLASH_LEVEL_COUNT - 1;
  imageEl.classList.remove("is-loaded");
  const reveal = () => imageEl.classList.add("is-loaded");
  imageEl.addEventListener("load", reveal, { once: true });
  applySplashFrame(imageEl, target, step);
  if (imageEl.complete && imageEl.naturalWidth > 0) reveal();
}

function updateZoom(forcedStep = null) {
  const step = forcedStep === null
    ? Math.min(guessedSlugs.length, SPLASH_LEVEL_COUNT - 1)
    : Math.max(0, Math.min(SPLASH_LEVEL_COUNT - 1, forcedStep));
  setSplashImage(step);
  levelEl.textContent = `Zoom ${step + 1} / ${SPLASH_LEVEL_COUNT}`;
  return step;
}

function saveState(won = false) {
  globalThis.KROSMOZ.safeStorage.setItem(storageKey(), JSON.stringify({
    guesses: guessedSlugs,
    won,
    targetSlug: targetCharacter?.slug || null,
    splashId: target?.id || null,
    targetSnapshot: target
  }));
}

function renderGuess(character, correct) {
  const row = document.createElement("div");
  row.className = `splash-guess ${correct ? "is-correct" : "is-wrong"}`;
  const img = document.createElement("img");
  img.src = engine.portraitForCharacter(character.slug, character.portrait);
  img.alt = "";
  const name = document.createElement("strong");
  name.textContent = character.nom;
  const result = document.createElement("span");
  result.textContent = correct ? "✓ Trouvé" : "✕ Raté";
  row.append(img, name, result);
  guessesEl.prepend(row);
  while (guessesEl.children.length > MAX_VISIBLE_GUESSES) {
    guessesEl.lastElementChild.remove();
  }
}

function renderSuggestions(query) {
  const q = normalize(query);
  suggestionsEl.replaceChildren();
  if (!q) {
    suggestionsEl.classList.remove("open");
    return;
  }

  const used = new Set(guessedSlugs);
  const matches = guessableCharacters.filter(character => !used.has(character.slug) && normalize(character.nom).includes(q)).slice(0, 8);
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

function enableResultButton(statsData = stats.computedStats()) {
  latestWinStats = statsData;
  document.body.classList.add("is-splash-found");
  if (resultButton) resultButton.hidden = false;
}

function showWin(statsData = latestWinStats || stats.computedStats()) {
  if (!targetCharacter) return;
  win.show(() => {
    setSplashImage(SPLASH_LEVEL_COUNT - 1);
    levelEl.textContent = "Image révélée";
    winImage.src = splashImageSource(target, SPLASH_LEVEL_COUNT - 1);
    winImage.alt = targetCharacter.nom;
    winName.textContent = targetCharacter.nom;
    winAttempts.textContent = `${guessedSlugs.length} tentative${guessedSlugs.length > 1 ? "s" : ""}`;
    stats.renderStatsList(winStats, statsData);
    winLink.href = targetCharacter.lien || "#";
    countdown.start();
  });
}

function submitGuess() {
  if (guessButton.disabled) return;
  if (!targetCharacter) {
    messageEl.textContent = "Ce Splash n'est pas encore lié à un personnage.";
    return;
  }

  const typed = normalize(searchInput.value);
  let character = selectedSlug ? guessableCharacters.find(candidate => candidate.slug === selectedSlug) : null;
  if (!character || normalize(character.nom) !== typed) character = guessableCharacters.find(candidate => normalize(candidate.nom) === typed);
  if (!character) {
    messageEl.textContent = "Choisis un personnage dans la liste.";
    return;
  }
  if (guessedSlugs.includes(character.slug)) {
    messageEl.textContent = "Tu as déjà essayé ce personnage.";
    return;
  }

  guessedSlugs.push(character.slug);
  stats.recordPlayed();
  const correct = character.slug === targetCharacter.slug;
  renderGuess(character, correct);
  selectedSlug = null;
  searchInput.value = "";
  suggestionsEl.classList.remove("open");
  const step = updateZoom();

  if (correct) {
    messageEl.textContent = `Trouvé ! Le personnage du jour était ${targetCharacter.nom}.`;
    saveState(true);
    searchInput.disabled = true;
    guessButton.disabled = true;
    const recordedStats = stats.recordWin(guessedSlugs.length);
    const statsData = stats.computedStats(recordedStats);
    enableResultButton(statsData);
    sendWin();
    showWin(statsData);
  } else {
    messageEl.textContent = step === SPLASH_LEVEL_COUNT - 1
      ? "Raté ! L’image est déjà entièrement révélée."
      : "Raté - l'image vient de dézoomer un peu.";
    saveState(false);
  }
}

function loadState() {
  try {
    const state = JSON.parse(globalThis.KROSMOZ.safeStorage.getItem(storageKey()) || "null");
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
      setSplashImage(SPLASH_LEVEL_COUNT - 1);
      levelEl.textContent = "Image révélée";

      // Compatibilité avec les victoires enregistrées avant l'ajout des stats Splash.
      const storedStats = stats.loadStats();
      const todayStats = storedStats.days?.[dayKey()];
      const statsData = todayStats?.won
        ? stats.computedStats(storedStats)
        : stats.computedStats(stats.recordWin(guessedSlugs.length));
      enableResultButton(statsData);
      saveState(true);
      showWin(statsData);
    }
  } catch {
    messageEl.textContent = "La sauvegarde précédente a été conservée ; sa lecture a échoué.";
  }
}

async function init() {
  try {
    const catalogResponse = await fetch(CATALOG_URL, { cache: "no-store" });
    if (!catalogResponse.ok) throw new Error(`HTTP ${catalogResponse.status}`);
    const catalog = await catalogResponse.json();
    characters = Array.isArray(catalog.characters) ? catalog.characters : [];
    splashes = Array.isArray(catalog.splashes) ? catalog.splashes : [];
    characters.sort((a, b) => a.nom.localeCompare(b.nom, "fr"));
    guessableCharacters = characters.filter(({ slug, lien, missingFiche }) => !missingFiche && lien === `/pages/personnages/${slug}`);

    const playable = splashes.filter(splash => splash.playable ?? (splash.characterSlug && splash.status === "actif" && hasTenSplashLevels(splash)));
    let savedState = null;
    try { savedState = JSON.parse(globalThis.KROSMOZ.safeStorage.getItem(storageKey()) || "null"); } catch { throw new Error("La sauvegarde précédente est illisible et a été conservée."); }
    const savedTarget = savedState?.targetSnapshot?.id && getCharacter(savedState.targetSnapshot.characterSlug)
      ? savedState.targetSnapshot
      : splashes.find(splash => splash.id === savedState?.splashId && getCharacter(splash.characterSlug));
    if (savedState?.splashId && !savedTarget) throw new Error("L’illustration de la partie commencée est absente. La sauvegarde est conservée.");
    // Une coupure sur la requête d’hier ne doit pas annuler le défi du jour.
    const fetchTarget = async day => {
      try {
        const response = await fetch(`/api/content-dle-target?game=splash&day=${encodeURIComponent(day)}`, { cache: "no-store" });
        if (!response.ok) return null;
        const data = await response.json();
        return data.ok && data.day === day ? data.target : null;
      } catch {
        return null;
      }
    };
    const yesterdayKey = previousDayKey(dayKey());
    const yesterdayRequest = fetchTarget(yesterdayKey);
    const serverTarget = await fetchTarget(dayKey());
    const preservedTarget = !savedState?.targetSnapshot && savedTarget?.id === serverTarget?.id ? serverTarget : savedTarget;
    target = preservedTarget || serverTarget || engine.selectDailyItem(playable, dayKey(), {
      namespace: DLE_GAME_KEY,
      getId: (splash) => splash.id || splash.characterSlug
    });
    if (!target) throw new Error("Aucun Splash jouable");
    targetCharacter = getCharacter(target.characterSlug);

    setSplashImage(0);

    yesterdayRequest.then(serverYesterday => {
      const yesterday = serverYesterday || engine.selectDailyItem(playable, yesterdayKey, {
        namespace: DLE_GAME_KEY,
        getId: (splash) => splash.id || splash.characterSlug
      });
      const yesterdayCharacter = getCharacter(yesterday?.characterSlug);
      yesterdayLink.textContent = yesterdayCharacter?.nom || "--";
      yesterdayLink.href = yesterdayCharacter?.lien || "#";
    });

    refreshFoundCount();
    share.bind();
    win.bind();
    winShare?.addEventListener("click", () => share.openShareModal());
    searchInput.addEventListener("input", () => {
      selectedSlug = null;
      renderSuggestions(searchInput.value);
    });
    searchInput.addEventListener("keydown", event => {
      if (event.key === "Enter" && !event.isComposing) {
        // Le dialogue prend le focus pendant la validation. Ne pas activer son bouton Fermer.
        event.preventDefault();
        submitGuess();
      }
      if (event.key === "Escape") suggestionsEl.classList.remove("open");
    });
    guessButton.addEventListener("click", submitGuess);
    document.addEventListener("click", event => {
      if (!event.target.closest(".dle-search-input")) suggestionsEl.classList.remove("open");
    });
    loadState();
    // Épingler l'image dès l'ouverture sans compter une partie avant le premier essai.
    if (!savedState?.targetSnapshot) saveState(Boolean(savedState?.won));
  } catch (error) {
    console.error(error);
    messageEl.textContent = `Impossible de charger le Splash DLE. ${error.message}`;
  }
}

resultButton?.addEventListener("click", () => showWin());

init();
