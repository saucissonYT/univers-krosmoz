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
const levelEl = $("#splash-level");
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
const winClose = $("#dle-win-close");
const nextCountdown = $("#dle-next-countdown");

let characters = [];
let splashes = [];
let target = null;
let targetCharacter = null;
let selectedSlug = null;
let guessedSlugs = [];
let latestWinStats = null;

const engine = window.KROSMOZ.dleEngine;
const dayKey = window.KROSMOZ.helpers.dayKey;
const previousDayKey = window.KROSMOZ.helpers.previousDayKey;
const normalize = engine.normalize;
const characterIndexForDay = engine.simpleDayIndex;
const countdown = engine.createCountdown(nextCountdown);
const wins = engine.createWins({ gameKey: DLE_GAME_KEY, foundCountEl, voterKey: "krosmoz-dle:fr:voter" });
const stats = engine.createStats({
  prefix: STORAGE_PREFIX,
  statsVersion: "v2",
  bestLabel: "Meilleur score",
  getTargetSlug: () => targetCharacter?.slug || "",
  getDayExtra: () => ({})
});
const win = engine.createWinModal({ winModal, winClose, countdown });
const storageKey = () => `${STORAGE_PREFIX}:${dayKey()}`;
const getCharacter = slug => characters.find(character => character.slug === slug) || null;
const hasTenSplashLevels = splash => Array.isArray(splash?.levelImages) && splash.levelImages.length === SPLASH_LEVEL_COUNT;

function refreshFoundCount() {
  return wins.refreshFoundCount();
}

function sendWin() {
  if (!targetCharacter) return;
  return wins.sendWin(targetCharacter.slug, guessedSlugs.length);
}

function setSplashImage(src) {
  imageEl.classList.remove("is-loaded");
  const reveal = () => imageEl.classList.add("is-loaded");
  imageEl.addEventListener("load", reveal, { once: true });
  imageEl.src = src;
  if (imageEl.complete && imageEl.naturalWidth > 0) reveal();
}

function updateZoom(forcedStep = null) {
  const step = forcedStep === null
    ? Math.min(guessedSlugs.length, SPLASH_LEVEL_COUNT - 1)
    : Math.max(0, Math.min(SPLASH_LEVEL_COUNT - 1, forcedStep));
  setSplashImage(target.levelImages[step]);
  levelEl.textContent = `Zoom ${step + 1} / ${SPLASH_LEVEL_COUNT}`;
}

function saveState(won = false) {
  localStorage.setItem(storageKey(), JSON.stringify({
    guesses: guessedSlugs,
    won,
    targetSlug: targetCharacter?.slug || null,
    splashId: target?.id || null
  }));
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

function enableResultButton(statsData = stats.computedStats()) {
  latestWinStats = statsData;
  if (resultButton) resultButton.hidden = false;
}

function showWin(statsData = latestWinStats || stats.computedStats()) {
  if (!targetCharacter) return;
  win.show(() => {
    setSplashImage(target.levelImages[SPLASH_LEVEL_COUNT - 1]);
    levelEl.textContent = "Image révélée";
    winImage.src = target.levelImages[SPLASH_LEVEL_COUNT - 1];
    winImage.alt = targetCharacter.nom;
    winName.textContent = targetCharacter.nom;
    winAttempts.textContent = `${guessedSlugs.length} tentative${guessedSlugs.length > 1 ? "s" : ""}`;
    stats.renderStatsList(winStats, statsData);
    winLink.href = targetCharacter.lien || "#";
    countdown.start();
  });
}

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
  stats.recordPlayed();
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
    const recordedStats = stats.recordWin(guessedSlugs.length);
    const statsData = stats.computedStats(recordedStats);
    enableResultButton(statsData);
    sendWin();
    showWin(statsData);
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
      setSplashImage(target.levelImages[SPLASH_LEVEL_COUNT - 1]);
      levelEl.textContent = "Image révélée";

      // Compatibilité avec les victoires enregistrées avant l'ajout des stats Splash.
      const storedStats = stats.loadStats();
      const todayStats = storedStats.days?.[dayKey()];
      const statsData = todayStats?.won
        ? stats.computedStats(storedStats)
        : stats.computedStats(stats.recordWin(guessedSlugs.length));
      enableResultButton(statsData);
      saveState(true);
    }
  } catch {
    localStorage.removeItem(storageKey());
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

    const playable = splashes.filter(splash => splash.characterSlug && splash.status !== "inactif" && hasTenSplashLevels(splash));
    if (!playable.length) throw new Error("Aucun Splash jouable");
    target = playable[characterIndexForDay(dayKey(), playable.length)];
    targetCharacter = getCharacter(target.characterSlug);

    setSplashImage(target.levelImages[0]);

    const yesterday = playable[characterIndexForDay(previousDayKey(dayKey()), playable.length)];
    const yesterdayCharacter = getCharacter(yesterday.characterSlug);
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

resultButton?.addEventListener("click", () => showWin());

init();
