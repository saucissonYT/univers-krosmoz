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
let allQuestions = [];
let characters = [];
let target = null;
let selectedSlug = "";
let guessedSlugs = new Set();
let hintUsed = false;
let audioUsed = false;
let finished = false;
let latestWinStats = null;
let unreadableSavedState = false;

const engine = window.KROSMOZ.dleEngine;
const sessionDay = window.KROSMOZ.helpers.dayKey();
const dayKey = () => sessionDay;
const previousDayKey = window.KROSMOZ.helpers.previousDayKey;
const normalize = engine.normalize;
const countdown = engine.createCountdown(nextCountdown, sessionDay);
const wins = engine.createWins({ sessionDay, gameKey: DLE_GAME_KEY, foundCountEl, voterKey: `${STORAGE_PREFIX}:voter` });
const stats = engine.createStats({
  sessionDay,
  prefix: STORAGE_PREFIX,
  statsVersion: "v1",
  bestLabel: "Meilleur essai",
  getTargetSlug: () => target?.slug || "",
  getDayExtra: () => ({ targetId: target?.id || "" })
});
const { storageKey } = stats;

// Certains portraits ne suivent pas le chemin historique cartes/<slug>.webp.
const PORTRAIT_FILES = {
  "tortue-brutale": "tortue-brutale-portrait.webp",
  "kanigroo": "kanigroo.webp",
  "crocosec": "crocosec.webp",
  "maitre-nabur": "chroniques/la-ceinture-ding-dong-hero.webp",
  "capucine": "capucine.webp",
  "chabichou": "chabichou.webp",
  "grivas": "grivas.webp",
  "kara": "kara.jpg",
  "tess": "tess.jpg",
  "blitz": "blitz.jpg",
  "actator": "actator-portrait-hd.webp",
  "deserboss": "deserboss-portrait-hd-v3.webp",
  "jactance-alamogorda": "jactance-alamogorda-portrait-hd.webp",
  "mandhal": "mandhal-portrait-hd.webp",
  "nausea": "nausea-portrait-hd.webp",
  "riglesse": "riglesse-portrait-hd.webp",
  "sybannak": "sybannak-portrait-hd.webp",
  "tendynite": "tendynite-portrait-hd.webp",
  "pantins-de-nox": "pantins-de-nox-hd-v2.webp",
  "gonard": "gonard-hd.png",
  "bechamel": "bechamel.png",
  "shedar-sheran-sharm": "shedar-sheran-sharm.webp",
  "welsh-sheran-sharm": "welsh-sheran-sharm.webp",
  "annette-sheran-sharm": "annette-sheran-sharm.webp",
  "barak-zar": "barak-zar.png",
  "mou": "mou.webp",
  "canelle-sheran-sharm": "canelle-sheran-sharm.webp",
  "zabel-sheran-sharm": "zabel-sheran-sharm.webp",
  "marmiton": "marmiton.png",
  "soeurs-grimalkine": "soeurs-grimalkine.png?v=a6aa0c8fbf",
  "djaul": "cartes/djaul-2026.webp"
};
const portraitForSlug = (slug) => `/assets/personnages/${PORTRAIT_FILES[slug] || `cartes/${slug}.webp`}`;

const questionForDay = key => window.KROSMOZ.repliqueRules.selectDailyQuote(questions, key, engine.selectDailyItem);

const questionByStoredTarget = (dayStats) => {
  if (!dayStats || typeof dayStats !== "object") return null;
  if (dayStats.targetId) {
    const byId = allQuestions.find((question) => question.id === dayStats.targetId);
    if (byId) return byId;
  }
  if (dayStats.target) {
    const bySlug = allQuestions.find((question) => question.slug === dayStats.target);
    if (bySlug) return bySlug;
  }
  return null;
};

const readSavedState = () => {
  try {
    const saved = JSON.parse(globalThis.KROSMOZ.safeStorage.getItem(storageKey()) || "null");
    return saved && typeof saved === "object" ? saved : null;
  } catch { unreadableSavedState = true; return null; }
};

const snapshotTarget = (snapshot) => snapshot && typeof snapshot === "object"
  && String(snapshot.id || "").trim() && /^[a-z0-9-]+$/.test(snapshot.slug || "")
  && String(snapshot.quote || "").trim() && /^\/assets\/audio\//.test(snapshot.audio || "")
  ? snapshot : null;

const targetForToday = async () => {
  const saved = readSavedState();
  if (unreadableSavedState) throw new Error("La sauvegarde précédente est illisible et a été conservée.");
  const snapshot = snapshotTarget(saved?.targetSnapshot);
  if (snapshot) return snapshot;
  const stateTarget = questionByStoredTarget({ targetId: saved?.targetId, target: saved?.targetSlug });
  if (stateTarget) return stateTarget;
  if (saved?.targetId) throw new Error("La citation de la partie commencée est absente du catalogue. La sauvegarde est conservée.");
  const statsData = stats.loadStats();
  const stored = questionByStoredTarget(statsData.days?.[dayKey()]);
  if (stored) return stored;

  let response;
  try {
    response = await fetch(`/api/content-dle-target?game=citation&day=${encodeURIComponent(sessionDay)}`, { cache: "no-store" });
  } catch {
    messageEl.textContent = "Serveur indisponible : défi calculé localement, susceptible de différer d’un catalogue ancien.";
    return questionForDay(dayKey());
  }
  if (response.status === 404 || response.status === 503) {
    messageEl.textContent = "Mode local : le défi suit le catalogue disponible dans ce navigateur.";
    return questionForDay(dayKey());
  }
  if (!response.ok) throw new Error(`Fournisseur quotidien indisponible (HTTP ${response.status}).`);
  const data = await response.json();
  const dailyTarget = snapshotTarget(data.target);
  if (!data.ok || data.day !== sessionDay || !dailyTarget) throw new Error("Réponse du défi quotidien invalide.");
  return dailyTarget;
};

const mediaLabel = (question) => {
  const title = question.workLabel?.trim();
  if (title) return title;
  const parts = [question.series];
  if (question.media === "OAV") parts.push("OAV");
  else if (Number(question.season) > 0) parts.push(`Saison ${question.season}`);
  return parts.filter(Boolean).join(" · ");
};

const sourceText = (question) => {
  const label = mediaLabel(question);
  const episode = Number(question.episode);
  return Number.isInteger(episode) && episode > 0 ? `${label} · Épisode ${episode}` : label;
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

async function loadCharacters() {
  let choices;
  try {
    const response = await fetch('/api/dle-characters', { cache: 'no-store' });
    if (response.ok) {
      const catalogue = await response.json();
      if (Array.isArray(catalogue.characters)) choices = catalogue.characters;
    }
  } catch { /* L’index Personnages reste utilisable avec un hébergement statique. */ }
  if (!choices) {
    const response = await fetch('/pages/personnages/personnages.html', { cache: 'no-store' });
    if (!response.ok) throw new Error('Index Personnages inaccessible.');
    const index = new DOMParser().parseFromString(await response.text(), 'text/html');
    choices = Array.from(index.querySelectorAll('[data-p2-grid="personnages"] a.character-card')).flatMap(card => {
      const href = card.getAttribute('href') || '';
      const match = href.match(/^\/pages\/personnages\/([a-z0-9-]+)(?:\.html)?\/?(?:[?#].*)?$/);
      const nom = card.querySelector('strong')?.textContent?.trim();
      return match && nom ? [{ slug: match[1], nom, lien: `/pages/personnages/${match[1]}` }] : [];
    });
  }
  const entries = choices.map(({ slug, nom, lien }) => [slug, { slug, name: nom, href: lien }]);
  characters = [...new Map(entries).values()].sort((a, b) => a.name.localeCompare(b.name, 'fr'));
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

  try {
    await window.KROSMOZ.repliquePlayer.play(questionAudio);
  } catch {
    // Le lecteur reste visible si la lecture automatique est bloquée.
  }
}

function renderQuestion() {
  quoteText.textContent = target.quote;
  hintText.textContent = target.hint?.trim() || mediaLabel(target);
  window.KROSMOZ.repliquePlayer.configure(questionAudio, target);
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
  document.body.classList.add("is-citation-found");
  searchInput.disabled = true;
  guessButton.disabled = true;
  hintButton.disabled = true;
  audioButton.disabled = true;
  suggestionsEl.classList.remove("open");
}

function saveState() {
  globalThis.KROSMOZ.safeStorage.setItem(storageKey(), JSON.stringify({
    guessedSlugs: [...guessedSlugs],
    finished,
    targetId: target?.id || "",
    targetSlug: target?.slug || "",
    targetSnapshot: target,
    hintUsed,
    audioUsed
  }));
}

function loadState() {
  try {
    const saved = readSavedState();
    if (!saved || typeof saved !== "object") return;

    if (saved.targetId && saved.targetId !== target?.id) {
      messageEl.textContent = "La sauvegarde précédente est conservée, mais sa citation doit être vérifiée.";
      return;
    }

    finished = Boolean(saved.finished);
    hintUsed = Boolean(saved.hintUsed);
    audioUsed = Boolean(saved.audioUsed);
    hintBox.hidden = !hintUsed;
    audioBox.hidden = !audioUsed;

    for (const slug of Array.isArray(saved.guessedSlugs) ? saved.guessedSlugs : []) {
      const character = characters.find((item) => item.slug === slug);
      if (slug === target.slug) {
        guessedSlugs.add(slug);
      } else if (character) {
        addWrongGuess(character, false);
      } else {
        addWrongGuess({ slug, name: slug }, false);
      }
    }

    updateClueAvailability();

    if (finished) {
      const statsData = stats.computedStats();
      latestWinStats = statsData;
      resultButton.hidden = false;
      messageEl.textContent = "Déjà trouvé aujourd'hui.";
      setFinishedUi();
      showWin(targetCharacter(), statsData);
    }
  } catch {
    messageEl.textContent = "La sauvegarde n’a pas pu être relue. Elle a été conservée dans ce navigateur.";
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
    window.KROSMOZ.repliquePlayer.configure(winAudio, target);
    winLink.href = character.href;
    if (shareStatus) shareStatus.textContent = "";
    countdown.start();
  });
}

function closeWin() {
  win.close();
}

const shareText = () => [
  `Citation DLE ${dayKey()}`,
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
  context.fillText(sourceText(target).toUpperCase(), 390, 542, 680);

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

async function init() {
  try {
    const [response] = await Promise.all([
      fetch(QUESTIONS_URL, { cache: "no-store" }),
      loadCharacters()
    ]);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    allQuestions = await response.json();

    if (!Array.isArray(allQuestions) || allQuestions.length === 0) {
      throw new Error("Aucune citation disponible");
    }
    questions = allQuestions.filter(window.KROSMOZ.repliqueRules.isPlayable);
    target = await targetForToday();
    if (!target) throw new Error("Aucune citation active pour cette date.");
    renderQuestion();
    renderYesterdayCharacter();
    wins.refreshFoundCount();

    searchInput.addEventListener("input", () => {
      selectedSlug = "";
      renderSuggestions(searchInput.value);
    });

    searchInput.addEventListener("keydown", (event) => {
      if (event.key === "Enter" && !event.isComposing) {
        // Le dialogue prend le focus pendant la validation. Ne pas activer son bouton Fermer.
        event.preventDefault();
        submitGuess();
      }
      if (event.key === "Escape") suggestionsEl.classList.remove("open");
    });

    guessButton.addEventListener("click", submitGuess);
    hintButton.addEventListener("click", revealHint);
    audioButton.addEventListener("click", revealAudioHint);

    document.addEventListener("click", (event) => {
      if (!event.target.closest(".dle-search-input")) {
        suggestionsEl.classList.remove("open");
      }
    });

    loadState();
    saveState();
  } catch (error) {
    console.error(error);
    messageEl.textContent = `Impossible de charger Citation DLE. ${error.message}`;
  }
}

init();
