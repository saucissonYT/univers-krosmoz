const QUESTIONS_URL = "../../data/repliques/repliques.json";
const STORAGE_PREFIX = "citation-dle:fr";
const DLE_GAME_KEY = "citation";
const HINT_UNLOCK_ATTEMPTS = 3;
const AUDIO_UNLOCK_ATTEMPTS = 5;

const quoteText = document.querySelector("#quote-text");
const hintText = document.querySelector("#hint-text");
const hintBox = document.querySelector("#hint-box");
const hintButton = document.querySelector("#hint-button");
const hintCounter = document.querySelector("#hint-counter");
const audioButton = document.querySelector("#audio-button");
const audioCounter = document.querySelector("#audio-counter");
const audioBox = document.querySelector("#audio-box");
const questionAudio = document.querySelector("#question-audio");
const searchInput = document.querySelector("#character-search");
const guessButton = document.querySelector("#guess-button");
const suggestionsEl = document.querySelector("#suggestions");
const messageEl = document.querySelector("#dle-message");
const foundCountEl = document.querySelector("#dle-found-count");
const wrongGuessesEl = document.querySelector("#wrong-guesses");
const yesterdayCharacterLink = document.querySelector("#dle-yesterday-character");
const resultButton = document.querySelector("#dle-result-button");
const testToggle = document.querySelector("#citation-test-toggle");
const testPanel = document.querySelector("#citation-test-panel");
const testCount = document.querySelector("#citation-test-count");
const testPrev = document.querySelector("#citation-test-prev");
const testNext = document.querySelector("#citation-test-next");
const testRandom = document.querySelector("#citation-test-random");
const testPosition = document.querySelector("#citation-test-position");
const testId = document.querySelector("#citation-test-id");
const testQuote = document.querySelector("#citation-test-quote");
const testSource = document.querySelector("#citation-test-source");
const testHintButton = document.querySelector("#citation-test-hint-button");
const testAudioButton = document.querySelector("#citation-test-audio-button");
const testHint = document.querySelector("#citation-test-hint");
const testAudioBox = document.querySelector("#citation-test-audio-box");
const testAudio = document.querySelector("#citation-test-audio");
const testAudioStatus = document.querySelector("#citation-test-audio-status");
const testSearch = document.querySelector("#citation-test-search");
const testSuggestions = document.querySelector("#citation-test-suggestions");
const testGuess = document.querySelector("#citation-test-guess");
const testMessage = document.querySelector("#citation-test-message");
const testGrid = document.querySelector("#citation-test-grid");
const testReviewProgress = document.querySelector("#citation-test-review-progress");
const testMarkGood = document.querySelector("#citation-test-mark-good");
const testMarkBad = document.querySelector("#citation-test-mark-bad");
const testResetReview = document.querySelector("#citation-test-reset-review");

const winModal = document.querySelector("#dle-win-modal");
const winKicker = document.querySelector("#dle-win-kicker");
const winImage = document.querySelector("#dle-win-image");
const winName = document.querySelector("#dle-win-name");
const winAttempts = document.querySelector("#dle-win-attempts");
const winStats = document.querySelector("#dle-win-stats");
const winQuote = document.querySelector("#dle-win-quote");
const winSource = document.querySelector("#dle-win-source");
const winAudio = document.querySelector("#dle-win-audio");
const winShare = document.querySelector("#dle-win-share");
const shareStatus = document.querySelector("#dle-share-status");
const nextCountdown = document.querySelector("#dle-next-countdown");
const winLink = document.querySelector("#dle-win-link");
const winClose = document.querySelector("#dle-win-close");
const shareModal = document.querySelector("#dle-share-modal");
const closeShareButtons = document.querySelectorAll("[data-close-dle-share]");
const generatedShareImage = document.querySelector("#dle-generated-share-image");
const downloadShareCardButton = document.querySelector("#dle-download-share-card");
const shareModalStatus = document.querySelector("#dle-share-modal-status");

let questions = [];
let characters = [];
let target = null;
let selectedSlug = "";
let guessedSlugs = new Set();
let hintUsed = false;
let audioUsed = false;
let finished = false;
let latestWinStats = null;
let testIndex = 0;
let testSelectedSlug = "";
let testGuessedSlugs = new Set();
let testHintUsed = false;
let testAudioUsed = false;
let testOrder = [];
let testOrderPosition = 0;
let testReview = {};
const TEST_REVIEW_STORAGE_KEY = `${STORAGE_PREFIX}:test-review:v1`;

const engine = window.KROSMOZ.dleEngine;
const dayKey = window.KROSMOZ.helpers.dayKey;
const previousDayKey = window.KROSMOZ.helpers.previousDayKey;
const normalize = engine.normalize;
const questionIndexForDay = engine.simpleDayIndex;
const countdown = engine.createCountdown(nextCountdown);
const wins = engine.createWins({ gameKey: DLE_GAME_KEY, foundCountEl, voterKey: `${STORAGE_PREFIX}:voter` });
const stats = engine.createStats({
  prefix: STORAGE_PREFIX,
  statsVersion: "v1",
  bestLabel: "Meilleur essai",
  getTargetSlug: () => target?.slug || "",
  getDayExtra: () => ({ targetId: target?.id || "" })
});
const { storageKey } = stats;

const slugFromHref = (href = "") => {
  const clean = href.split("?")[0].split("#")[0];
  return clean.split("/").filter(Boolean).pop() || "";
};

const portraitForSlug = (slug) => `/assets/personnages/cartes/${slug}.webp`;

const questionsAvailableForDay = (key) => {
  const eligible = questions.filter((question) => !question.availableFrom || question.availableFrom <= key);
  return eligible.length ? eligible : questions;
};

const questionForDay = (key) => {
  const pool = questionsAvailableForDay(key);
  return pool[questionIndexForDay(key, pool.length)] || null;
};

const questionByStoredTarget = (dayStats) => {
  if (!dayStats || typeof dayStats !== "object") return null;
  if (dayStats.targetId) {
    const byId = questions.find((question) => question.id === dayStats.targetId);
    if (byId) return byId;
  }
  if (dayStats.target) {
    const bySlug = questions.find((question) => question.slug === dayStats.target);
    if (bySlug) return bySlug;
  }
  return null;
};

const targetForToday = () => {
  const statsData = stats.loadStats();
  const stored = questionByStoredTarget(statsData.days?.[dayKey()]);
  return stored || questionForDay(dayKey());
};

const sourceText = (question) => {
  const parts = [question.series].filter(Boolean);

  if (question.media === "OAV") {
    parts.push("OAV");
  } else if (question.season !== null && question.season !== undefined) {
    parts.push(`Saison ${question.season}`);
  }

  if (question.episode !== null && question.episode !== undefined) {
    parts.push(`Épisode ${question.episode}`);
  }

  return parts.join(" · ");
};

const characterLink = (slug) => {
  const fromSearch = characters.find((character) => character.slug === slug);
  return fromSearch?.href || `/pages/personnages/${slug}`;
};

const characterName = (slug) => {
  const fromSearch = characters.find((character) => character.slug === slug);
  return fromSearch?.name || target?.character || slug;
};

const targetCharacter = () => ({
  slug: target.slug,
  name: characterName(target.slug),
  href: characterLink(target.slug),
  image: portraitForSlug(target.slug)
});

const wrongAttemptCount = () => {
  if (!target) return guessedSlugs.size;
  return [...guessedSlugs].filter((slug) => slug !== target.slug).length;
};

const clueCounterText = (count, threshold) => `${Math.min(count, threshold)}/${threshold}`;

function updateClueAvailability() {
  const attempts = wrongAttemptCount();
  const hintUnlocked = attempts >= HINT_UNLOCK_ATTEMPTS;
  const audioUnlocked = attempts >= AUDIO_UNLOCK_ATTEMPTS;

  if (hintCounter) {
    hintCounter.textContent = clueCounterText(attempts, HINT_UNLOCK_ATTEMPTS);
  }

  if (audioCounter) {
    audioCounter.textContent = clueCounterText(attempts, AUDIO_UNLOCK_ATTEMPTS);
  }

  if (hintButton) {
    hintButton.disabled = finished || hintUsed || !hintUnlocked;
    hintButton.classList.toggle("is-locked", !hintUnlocked && !hintUsed && !finished);
    hintButton.title = hintUnlocked
      ? "Afficher l'indice média"
      : `Indice disponible après ${HINT_UNLOCK_ATTEMPTS} essais.`;
  }

  if (audioButton) {
    audioButton.disabled = finished || audioUsed || !audioUnlocked;
    audioButton.classList.toggle("is-locked", !audioUnlocked && !audioUsed && !finished);
    audioButton.title = audioUnlocked
      ? "Écouter la citation"
      : `Citation audio disponible après ${AUDIO_UNLOCK_ATTEMPTS} essais.`;
  }
}

function loadCharacters() {
  const raw = Array.isArray(window.KROSMOZ_SEARCH_DATA)
    ? window.KROSMOZ_SEARCH_DATA
    : [];

  characters = raw
    .filter((entry) => entry && entry.type === "Personnage")
    .map((entry) => ({
      name: entry.title,
      href: `/${String(entry.href || "").replace(/^\/+/, "")}`,
      slug: slugFromHref(entry.href)
    }))
    .filter((entry) => entry.name && entry.slug)
    .sort((a, b) => a.name.localeCompare(b.name, "fr"));
}

function renderSuggestions(query) {
  const q = normalize(query);
  if (!q || finished) {
    suggestionsEl.classList.remove("open");
    suggestionsEl.innerHTML = "";
    return;
  }

  const matches = characters
    .filter((character) => !guessedSlugs.has(character.slug))
    .filter((character) => normalize(character.name).includes(q))
    .slice(0, 8);

  suggestionsEl.innerHTML = "";

  for (const character of matches) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "dle-suggestion";
    button.setAttribute("role", "option");

    const image = document.createElement("img");
    image.src = portraitForSlug(character.slug);
    image.alt = "";
    image.loading = "lazy";

    const text = document.createElement("span");
    const name = document.createElement("strong");
    name.textContent = character.name;
    const type = document.createElement("small");
    type.textContent = "Personnage";

    text.append(name, type);
    button.append(image, text);
    button.addEventListener("click", () => {
      selectedSlug = character.slug;
      searchInput.value = character.name;
      suggestionsEl.classList.remove("open");
      searchInput.focus();
    });
    suggestionsEl.appendChild(button);
  }

  suggestionsEl.classList.toggle("open", matches.length > 0);
}

function isCorrectGuess(character) {
  if (!character || !target) return false;
  if (character.slug === target.slug) return true;
  const value = normalize(character.name);
  return (target.aliases || []).some((alias) => normalize(alias) === value);
}

function addWrongGuess(character, persist = true) {
  if (!character || guessedSlugs.has(character.slug)) return;

  guessedSlugs.add(character.slug);
  const tile = document.createElement("span");
  tile.className = "citation-guess";
  tile.title = character.name;

  const image = document.createElement("img");
  image.src = portraitForSlug(character.slug);
  image.alt = "";
  image.loading = "lazy";

  const name = document.createElement("strong");
  name.textContent = character.name;

  tile.append(image, name);
  wrongGuessesEl.append(tile);

  if (persist) {
    stats.recordPlayed();
    updateClueAvailability();
    saveState();
  }
}

function revealHint() {
  if (finished || hintUsed) return;
  if (wrongAttemptCount() < HINT_UNLOCK_ATTEMPTS) return;

  hintUsed = true;
  hintText.textContent = target.hint;
  hintBox.hidden = false;
  updateClueAvailability();
  stats.recordPlayed();
  saveState();
}

async function revealAudioHint() {
  if (finished) return;
  if (wrongAttemptCount() < AUDIO_UNLOCK_ATTEMPTS) return;

  if (!audioUsed) {
    audioUsed = true;
    audioBox.hidden = false;
    updateClueAvailability();
    stats.recordPlayed();
    saveState();
  }

  questionAudio.src = target.audio;

  try {
    await questionAudio.play();
  } catch {
    // Le lecteur reste visible si la lecture automatique est bloquée.
  }
}

function renderQuestion() {
  quoteText.textContent = target.quote;
  hintText.textContent = target.hint;
  questionAudio.src = target.audio;
  updateClueAvailability();
}

function renderYesterdayCharacter() {
  if (!yesterdayCharacterLink || !questions.length) return;
  const yesterdayKey = previousDayKey(dayKey());
  const statsData = stats.loadStats();
  const yesterday = questionByStoredTarget(statsData.days?.[yesterdayKey]) || questionForDay(yesterdayKey);
  if (!yesterday) return;

  yesterdayCharacterLink.textContent = yesterday.character || characterName(yesterday.slug);
  yesterdayCharacterLink.href = characterLink(yesterday.slug);
}

function setFinishedUi() {
  searchInput.disabled = true;
  guessButton.disabled = true;
  hintButton.disabled = true;
  audioButton.disabled = true;
  suggestionsEl.classList.remove("open");
}

function saveState() {
  localStorage.setItem(storageKey(), JSON.stringify({
    guessedSlugs: [...guessedSlugs],
    finished,
    targetId: target?.id || "",
    targetSlug: target?.slug || ""
  }));
}

function loadState() {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey()) || "null");
    if (!saved || typeof saved !== "object") return;

    if (saved.targetId && saved.targetId !== target?.id) {
      localStorage.removeItem(storageKey());
      return;
    }

    finished = Boolean(saved.finished);

    for (const slug of Array.isArray(saved.guessedSlugs) ? saved.guessedSlugs : []) {
      const character = characters.find((item) => item.slug === slug);
      if (slug === target.slug) {
        guessedSlugs.add(slug);
      } else if (character) {
        addWrongGuess(character, false);
      }
    }

    updateClueAvailability();

    if (finished) {
      const statsData = stats.computedStats();
      latestWinStats = statsData;
      resultButton.hidden = false;
      messageEl.textContent = "Déjà trouvé aujourd'hui.";
      setFinishedUi();
    }
  } catch {
    localStorage.removeItem(storageKey());
  }
}

function submitGuess() {
  if (finished) return;

  const typed = normalize(searchInput.value);
  let character = selectedSlug
    ? characters.find((item) => item.slug === selectedSlug)
    : null;

  if (!character || normalize(character.name) !== typed) {
    character = characters.find((item) => normalize(item.name) === typed);
  }

  if (!character) {
    messageEl.textContent = "Choisis un personnage dans la liste.";
    return;
  }

  if (guessedSlugs.has(character.slug)) {
    messageEl.textContent = "Tu as déjà essayé ce personnage.";
    return;
  }

  if (isCorrectGuess(character)) {
    finishGame(true);
    selectedSlug = "";
    searchInput.value = "";
    return;
  }

  addWrongGuess(character);
  messageEl.textContent = `${character.name} : ce n'est pas la bonne réponse.`;
  selectedSlug = "";
  searchInput.value = "";
  suggestionsEl.classList.remove("open");
  searchInput.focus();
}

function finishGame(won) {
  if (finished) return;

  const character = targetCharacter();
  const attempts = guessedSlugs.size + (won ? 1 : 0);

  if (won) {
    finished = true;
    guessedSlugs.add(character.slug);
    const recordedStats = stats.recordWin(attempts);
    const statsData = stats.computedStats(recordedStats);
    latestWinStats = statsData;
    wins.sendWin(character.slug, attempts);
    messageEl.textContent = "Trouvé ! Le personnage de la citation du jour était : ";
    const link = document.createElement("a");
    link.href = character.href;
    link.textContent = character.name;
    messageEl.append(link, ".");
    resultButton.hidden = false;
    setFinishedUi();
    saveState();
    showWin(character, statsData);
    return;
  }
}

function showWin(character = targetCharacter(), statsData = stats.computedStats()) {
  win.show(() => {
    winKicker.textContent = "Personnage trouvé";
    winImage.src = character.image;
    winImage.alt = character.name;
    winName.textContent = character.name;
    winAttempts.textContent = `${guessedSlugs.size} tentative${guessedSlugs.size > 1 ? "s" : ""}`;
    stats.renderStatsList(winStats, statsData);
    winQuote.textContent = target.quote;
    winSource.textContent = sourceText(target);
    winAudio.src = target.audio;
    winLink.href = character.href;
    if (shareStatus) shareStatus.textContent = "";
    countdown.start();
  });
}

function closeWin() {
  win.close();
}

const shareText = () => [
  `Citation Dle ${dayKey()}`,
  target ? `Personnage trouvé : ${targetCharacter().name}` : "",
  `Tentatives : ${guessedSlugs.size}`,
  "",
  `"${target?.quote || ""}"`,
  "",
  window.location.href.split("#")[0]
].join("\n");

async function createShareCard() {
  if (document.fonts?.ready) {
    await document.fonts.ready;
  }

  const canvas = document.createElement("canvas");
  canvas.width = 1200;
  canvas.height = 630;
  const context = canvas.getContext("2d");
  const character = targetCharacter();
  const logo = await engine.canvas.loadShareImage("../../assets/logo-krosmoz.webp").catch(() => null);
  const background = await engine.canvas.loadShareImage("../../assets/jeux/assets-dle/krosmoz-dle-background.webp").catch(() => null);
  const characterImage = await engine.canvas.loadShareImage(character.image).catch(() => null);

  if (background) {
    engine.canvas.drawCoverImage(context, background, 0, 0, canvas.width, canvas.height);
  } else {
    context.fillStyle = "#07070e";
    context.fillRect(0, 0, canvas.width, canvas.height);
  }

  context.fillStyle = "rgba(3,4,8,0.78)";
  context.fillRect(0, 0, canvas.width, canvas.height);

  engine.canvas.roundedPath(context, 54, 54, 1092, 522, 18);
  const gradient = context.createLinearGradient(54, 54, 1146, 576);
  gradient.addColorStop(0, "#080811");
  gradient.addColorStop(0.55, "#0c1517");
  gradient.addColorStop(1, "#12100b");
  context.fillStyle = gradient;
  context.fill();
  context.strokeStyle = "rgba(232,201,122,0.42)";
  context.lineWidth = 2;
  context.stroke();

  context.fillStyle = "#e8c97a";
  context.font = "700 23px Cinzel, Georgia, serif";
  context.fillText("FICHE DE RÉSULTAT", 94, 112);

  context.fillStyle = "#fff7df";
  context.font = "700 68px Cinzel Decorative, Cinzel, Georgia, serif";
  context.fillText("CITATION DLE", 94, 185);

  context.fillStyle = "#2ecfb0";
  context.font = "700 24px Cinzel, Georgia, serif";
  context.fillText(`TROUVÉ EN ${guessedSlugs.size} TENTATIVE${guessedSlugs.size > 1 ? "S" : ""}`, 94, 224);

  context.save();
  engine.canvas.roundedPath(context, 94, 264, 250, 250, 12);
  context.clip();
  if (characterImage) {
    engine.canvas.drawCoverImage(context, characterImage, 94, 264, 250, 250);
  } else {
    context.fillStyle = "rgba(255,247,223,0.055)";
    context.fillRect(94, 264, 250, 250);
  }
  context.restore();
  context.strokeStyle = "rgba(232,201,122,0.52)";
  engine.canvas.roundedPath(context, 94, 264, 250, 250, 12);
  context.stroke();

  context.fillStyle = "#fff7df";
  context.font = "700 42px Cinzel Decorative, Cinzel, Georgia, serif";
  context.fillText(character.name.toUpperCase(), 390, 306);

  context.fillStyle = "rgba(245,234,216,0.78)";
  context.font = "28px IM Fell English, Georgia, serif";
  const lines = engine.canvas.getCanvasTextLines(context, `“${target.quote}”`, 680, 4);
  lines.forEach((line, index) => {
    context.fillText(line, 390, 370 + index * 38);
  });

  context.fillStyle = "#e8c97a";
  context.font = "700 18px Cinzel, Georgia, serif";
  context.fillText(sourceText(target).toUpperCase(), 390, 542);

  const siteLabel = "univers-krosmoz.fr";
  context.font = "700 21px Cinzel, Georgia, serif";
  const logoSize = 24;
  if (logo) {
    context.save();
    context.beginPath();
    context.arc(94 + logoSize / 2, 548 - logoSize / 2 + 3, logoSize / 2, 0, Math.PI * 2);
    context.clip();
    engine.canvas.drawCoverImage(context, logo, 94, 548 - logoSize + 3, logoSize, logoSize);
    context.restore();
  }
  context.fillStyle = "#e8c97a";
  context.fillText(siteLabel, 94 + logoSize + 10, 548);

  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), "image/png", 0.95);
  });
}

const share = engine.createShareModal({
  createShareCard,
  shareText,
  downloadName: () => `citation-dle-${dayKey()}.png`,
  elements: {
    shareModal,
    shareModalStatus,
    generatedShareImage,
    shareStatus,
    downloadShareCardButton,
    closeShareButtons
  }
});
const win = engine.createWinModal({ winModal, winClose, countdown, share });

winShare?.addEventListener("click", async () => {
  await share.copyShareText();
  await share.openShareModal();
});
resultButton?.addEventListener("click", () => {
  if (target) showWin(targetCharacter(), latestWinStats || stats.computedStats());
});
win.bind();
share.bind();

function testQuestion() {
  return questions[testIndex] || null;
}

function shuffledTestOrder(length) {
  const order = Array.from({ length }, (_, index) => index);
  for (let i = order.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  return order;
}

function loadTestReview() {
  testReview = {};
  try {
    localStorage.removeItem(TEST_REVIEW_STORAGE_KEY);
  } catch {}
}

function saveTestReview() {
  // Le suivi du mode test reste volontairement limité à la session courante.
}

function questionReviewKey(question, index) {
  return question?.id || `question-${index + 1}`;
}

function renderTestReviewGrid() {
  if (!testGrid) return;
  testGrid.innerHTML = "";

  let reviewed = 0;
  questions.forEach((question, index) => {
    const key = questionReviewKey(question, index);
    const status = testReview[key];
    if (status === "good" || status === "bad") reviewed += 1;

    const button = document.createElement("button");
    button.type = "button";
    button.className = "citation-test-grid-item";
    if (status === "good") button.classList.add("is-good");
    if (status === "bad") button.classList.add("is-bad");
    if (index === testIndex) button.classList.add("is-current");
    button.setAttribute("aria-label", `Tester la réplique ${index + 1}${status === "good" ? ", validée" : status === "bad" ? ", problème signalé" : ""}`);
    button.setAttribute("aria-pressed", String(index === testIndex));

    const number = document.createElement("strong");
    number.textContent = String(index + 1).padStart(2, "0");
    const state = document.createElement("span");
    state.textContent = status === "good" ? "✓" : status === "bad" ? "✕" : "·";
    button.append(number, state);
    button.addEventListener("click", () => setTestIndex(index, { syncOrder: true }));
    testGrid.append(button);
  });

  if (testReviewProgress) {
    testReviewProgress.textContent = `${reviewed} / ${questions.length} vérifiée${reviewed > 1 ? "s" : ""}`;
  }
}

function markCurrentTestQuestion(status) {
  const question = testQuestion();
  if (!question) return;
  testReview[questionReviewKey(question, testIndex)] = status;
  saveTestReview();
  renderTestReviewGrid();
}

function resetTestReview() {
  if (!window.confirm("Réinitialiser tous les carrés verts et rouges du mode test ?")) return;
  testReview = {};
  saveTestReview();
  renderTestReviewGrid();
}

function updateTestClueAvailability() {
  if (testHintButton) {
    testHintButton.disabled = testHintUsed;
    testHintButton.textContent = testHintUsed ? "Indice média affiché" : "Afficher l’indice média";
  }

  if (testAudioButton) {
    testAudioButton.disabled = testAudioUsed;
    testAudioButton.textContent = testAudioUsed ? "Audio lancé" : "Écouter l’audio";
  }
}

function clearTestAttempt() {
  testSelectedSlug = "";
  testGuessedSlugs = new Set();
  testHintUsed = false;
  testAudioUsed = false;
  if (testSearch) testSearch.value = "";
  if (testSuggestions) {
    testSuggestions.innerHTML = "";
    testSuggestions.classList.remove("open");
  }
  if (testMessage) {
    testMessage.textContent = "";
    testMessage.classList.remove("is-correct");
  }
  if (testHint) testHint.hidden = true;
  if (testAudioBox) testAudioBox.hidden = true;
  if (testAudio) {
    testAudio.pause();
    testAudio.removeAttribute("src");
    testAudio.load();
  }
  if (testAudioStatus) testAudioStatus.textContent = "";
  updateTestClueAvailability();
}

function renderTestQuestion() {
  const question = testQuestion();
  if (!question) return;
  clearTestAttempt();

  if (testCount) testCount.textContent = `${questions.length} réplique${questions.length > 1 ? "s" : ""}`;
  if (testPosition) testPosition.textContent = `Test ${testOrderPosition + 1} / ${questions.length}`;
  if (testId) testId.textContent = `Réplique ${String(testIndex + 1).padStart(2, "0")}`;
  if (testQuote) testQuote.textContent = `“${question.quote || ""}”`;
  if (testSource) testSource.textContent = "Indice et audio disponibles au clic · aucune information technique affichée.";
  renderTestReviewGrid();
}

function setTestIndex(nextIndex, { syncOrder = false } = {}) {
  if (!questions.length) return;
  testIndex = (nextIndex + questions.length) % questions.length;
  if (syncOrder) {
    const position = testOrder.indexOf(testIndex);
    if (position >= 0) testOrderPosition = position;
  }
  renderTestQuestion();
}

function moveInTestOrder(delta) {
  if (!testOrder.length) return;
  testOrderPosition = (testOrderPosition + delta + testOrder.length) % testOrder.length;
  setTestIndex(testOrder[testOrderPosition]);
}

function renderTestSuggestions(query) {
  if (!testSuggestions) return;
  const q = normalize(query);
  if (!q) {
    testSuggestions.innerHTML = "";
    testSuggestions.classList.remove("open");
    return;
  }

  const matches = characters
    .filter((character) => normalize(character.name).includes(q))
    .slice(0, 8);

  testSuggestions.innerHTML = "";
  for (const character of matches) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "dle-suggestion";
    button.setAttribute("role", "option");

    const image = document.createElement("img");
    image.src = portraitForSlug(character.slug);
    image.alt = "";
    image.loading = "lazy";

    const text = document.createElement("span");
    const name = document.createElement("strong");
    name.textContent = character.name;
    const type = document.createElement("small");
    type.textContent = "Personnage";
    text.append(name, type);
    button.append(image, text);

    button.addEventListener("click", () => {
      testSelectedSlug = character.slug;
      testSearch.value = character.name;
      testSuggestions.classList.remove("open");
      testSearch.focus();
    });
    testSuggestions.append(button);
  }
  testSuggestions.classList.toggle("open", matches.length > 0);
}

function submitTestGuess() {
  const question = testQuestion();
  if (!question || !testSearch || !testMessage) return;
  const typed = normalize(testSearch.value);
  let character = testSelectedSlug ? characters.find((item) => item.slug === testSelectedSlug) : null;
  if (!character || normalize(character.name) !== typed) {
    character = characters.find((item) => normalize(item.name) === typed);
  }
  if (!character) {
    testMessage.textContent = "Choisis un personnage dans la liste.";
    testMessage.classList.remove("is-correct");
    return;
  }

  const correct = character.slug === question.slug || (question.aliases || []).some((alias) => normalize(alias) === normalize(character.name));
  if (correct) {
    testMessage.textContent = "Trouvé ! Bonne réponse.";
    testMessage.classList.add("is-correct");
  } else {
    testGuessedSlugs.add(character.slug);
    testMessage.textContent = `${character.name} : ce n'est pas la bonne réponse.`;
    testMessage.classList.remove("is-correct");
    updateTestClueAvailability();
  }
  testSelectedSlug = "";
  testSearch.value = "";
  testSuggestions?.classList.remove("open");
}

function showTestHint() {
  const question = testQuestion();
  if (!question || !testHint || testHintUsed) return;
  testHintUsed = true;
  testHint.textContent = question.hint || "Média non renseigné.";
  testHint.hidden = false;
  updateTestClueAvailability();
}

async function playTestAudio() {
  const question = testQuestion();
  if (!question || !testAudio || !testAudioBox || testAudioUsed) return;
  testAudioUsed = true;
  testAudioBox.hidden = false;
  testAudio.src = question.audio || "";
  if (testAudioStatus) testAudioStatus.textContent = question.audio ? "Audio de la réplique débloqué." : "Audio indisponible pour cette réplique.";
  updateTestClueAvailability();
  if (!question.audio) return;
  try {
    await testAudio.play();
  } catch {
    if (testAudioStatus) testAudioStatus.textContent = "Audio débloqué, mais la lecture automatique est bloquée ou le fichier est introuvable.";
  }
}

function toggleTestPanel() {
  if (!testPanel || !testToggle) return;
  const opening = testPanel.hidden;
  testPanel.hidden = !opening;
  testToggle.setAttribute("aria-expanded", String(opening));
  testToggle.textContent = opening ? "Masquer le mode test" : "Mode test des répliques";
  if (opening) {
    if (!testOrder.length) {
      testOrder = shuffledTestOrder(questions.length);
      testOrderPosition = 0;
      testIndex = testOrder[0] || 0;
    }
    renderTestQuestion();
    testPanel.scrollIntoView({ behavior: "smooth", block: "start" });
  }
}

async function init() {
  try {
    const response = await fetch(QUESTIONS_URL, { cache: "no-store" });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    questions = await response.json();

    if (!Array.isArray(questions) || questions.length === 0) {
      throw new Error("Aucune citation disponible");
    }

    loadCharacters();
    target = targetForToday();
    renderQuestion();
    renderYesterdayCharacter();
    wins.refreshFoundCount();

    searchInput.addEventListener("input", () => {
      selectedSlug = "";
      renderSuggestions(searchInput.value);
    });

    searchInput.addEventListener("keydown", (event) => {
      if (event.key === "Enter") submitGuess();
      if (event.key === "Escape") suggestionsEl.classList.remove("open");
    });

    guessButton.addEventListener("click", submitGuess);
    hintButton.addEventListener("click", revealHint);
    audioButton.addEventListener("click", revealAudioHint);
    loadTestReview();
    testOrder = shuffledTestOrder(questions.length);
    testOrderPosition = 0;
    testIndex = testOrder[0] || 0;
    renderTestReviewGrid();

    testToggle?.addEventListener("click", toggleTestPanel);
    testPrev?.addEventListener("click", () => moveInTestOrder(-1));
    testNext?.addEventListener("click", () => moveInTestOrder(1));
    testRandom?.addEventListener("click", () => {
      if (questions.length < 2) return renderTestQuestion();
      let next = testIndex;
      while (next === testIndex) next = Math.floor(Math.random() * questions.length);
      setTestIndex(next, { syncOrder: true });
    });
    testMarkGood?.addEventListener("click", () => markCurrentTestQuestion("good"));
    testMarkBad?.addEventListener("click", () => markCurrentTestQuestion("bad"));
    testResetReview?.addEventListener("click", resetTestReview);
    testHintButton?.addEventListener("click", showTestHint);
    testAudioButton?.addEventListener("click", playTestAudio);
    testGuess?.addEventListener("click", submitTestGuess);
    testSearch?.addEventListener("input", () => {
      testSelectedSlug = "";
      renderTestSuggestions(testSearch.value);
    });
    testSearch?.addEventListener("keydown", (event) => {
      if (event.key === "Enter") submitTestGuess();
      if (event.key === "Escape") testSuggestions?.classList.remove("open");
    });

    document.addEventListener("click", (event) => {
      if (!event.target.closest(".dle-search-input")) {
        suggestionsEl.classList.remove("open");
      }
      if (!event.target.closest(".citation-test-search-input")) {
        testSuggestions?.classList.remove("open");
      }
    });

    loadState();
  } catch (error) {
    console.error(error);
    messageEl.textContent = "Impossible de charger Citation Dle.";
  }
}

init();
