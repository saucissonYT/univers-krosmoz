const DATA_URL = "../../data/krosmoz-dle.json";
const UNKNOWN = "Inconnu";
const STORAGE_PREFIX = "krosmoz-dle:fr";
const DLE_GAME_KEY = "classique";
const RESULT_ICONS = {
  correct: "../../assets/jeux/assets-dle/krosmozdle-check-vert.webp",
  wrong: "../../assets/jeux/assets-dle/krosmozdle-croix-rouge.webp"
};

const searchInput = document.querySelector("#character-search");
const guessButton = document.querySelector("#guess-button");
const suggestionsEl = document.querySelector("#suggestions");
const guessesEl = document.querySelector("#guesses");
const emptyEl = document.querySelector("#dle-empty");
const messageEl = document.querySelector("#dle-message");
const foundCountEl = document.querySelector("#dle-found-count");
const yesterdayCharacterLink = document.querySelector("#dle-yesterday-character");
const resultButton = document.querySelector("#dle-result-button");

const winModal = document.querySelector("#dle-win-modal");
const winImage = document.querySelector("#dle-win-image");
const winName = document.querySelector("#dle-win-name");
const winAttempts = document.querySelector("#dle-win-attempts");
const winStats = document.querySelector("#dle-win-stats");
const winShare = document.querySelector("#dle-win-share");
const shareStatus = document.querySelector("#dle-share-status");
const nextCountdown = document.querySelector("#dle-next-countdown");
const winLink = document.querySelector("#dle-win-link");
const winClose = document.querySelector("#dle-win-close");
const shareModal = document.querySelector("#dle-share-modal");
const closeShareButtons = document.querySelectorAll("[data-close-dle-share]");
const generatedShareImage = document.querySelector("#dle-generated-share-image");
const downloadShareCardButton = document.querySelector("#dle-download-share-card");
const copyShareTextButton = document.querySelector("#dle-copy-share-text");
const nativeShareButton = document.querySelector("#dle-native-share");
const shareModalStatus = document.querySelector("#dle-share-modal-status");

let characters = [];
let target = null;
let selectedSlug = null;
let guessedSlugs = new Set();
let latestWinCharacter = null;
let latestWinStats = null;

const engine = window.KROSMOZ.dleEngine;
const dayKey = window.KROSMOZ.helpers.dayKey;
const normalize = engine.normalize;
const dailyIndex = (length) => engine.characterIndexForDay(dayKey(), length);
const countdown = engine.createCountdown(nextCountdown);
const wins = engine.createWins({ gameKey: DLE_GAME_KEY, foundCountEl, voterKey: `${STORAGE_PREFIX}:voter` });
const stats = engine.createStats({
  prefix: STORAGE_PREFIX,
  statsVersion: "v2",
  bestLabel: "Meilleur score",
  getTargetSlug: () => target?.slug || "",
  getDayExtra: () => ({})
});
const { storageKey } = stats;

const asArray = (value) => Array.isArray(value) ? value : [value].filter(Boolean);

const isUnknown = (value) => {
  if (Array.isArray(value)) return value.length === 0 || value.every(isUnknown);
  const n = normalize(String(value ?? ""));
  return !n || n === "inconnu" || n === "inconnue" || n === "aucune information";
};

const sameSet = (a, b) => {
  const aa = [...new Set(asArray(a).map(normalize).filter(Boolean))].sort();
  const bb = [...new Set(asArray(b).map(normalize).filter(Boolean))].sort();
  return aa.length === bb.length && aa.every((v, i) => v === bb[i]);
};

const intersects = (a, b) => {
  const aa = new Set(asArray(a).map(normalize).filter(Boolean));
  return asArray(b).map(normalize).some((v) => aa.has(v));
};

const statusFor = (guessValue, targetValue, multi = false) => {
  const guessUnknown = isUnknown(guessValue);
  const targetUnknown = isUnknown(targetValue);

  if (guessUnknown && targetUnknown) return "correct";
  if (guessUnknown || targetUnknown) return "wrong";

  if (multi) {
    if (sameSet(guessValue, targetValue)) return "correct";
    if (intersects(guessValue, targetValue)) return "partial";
    return "wrong";
  }

  return normalize(String(guessValue)) === normalize(String(targetValue))
    ? "correct"
    : "wrong";
};

const displayValue = (value) => {
  if (Array.isArray(value)) return value.length ? value.join(", ") : UNKNOWN;
  return value || UNKNOWN;
};

const characterArticle = (character) =>
  normalize(character?.sexe) === "femme" ? "la" : "le";

const renderYesterdayCharacter = () => {
  if (!yesterdayCharacterLink || !characters.length) return;
  const yesterday = characters[engine.characterIndexForDay(window.KROSMOZ.helpers.previousDayKey(dayKey()), characters.length)];
  if (!yesterday) return;

  yesterdayCharacterLink.textContent = yesterday.nom;
  yesterdayCharacterLink.href = yesterday.lien || "#";
};

function renderSuggestions(query) {
  const q = normalize(query);
  if (!q) {
    suggestionsEl.classList.remove("open");
    suggestionsEl.innerHTML = "";
    return;
  }

  const matches = characters
    .filter((character) => !guessedSlugs.has(character.slug))
    .filter((character) => normalize(character.nom).includes(q))
    .slice(0, 8);

  suggestionsEl.innerHTML = "";

  for (const character of matches) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "dle-suggestion";
    button.setAttribute("role", "option");
    const image = document.createElement("img");
    image.src = character.image;
    image.alt = "";
    image.loading = "lazy";

    const text = document.createElement("span");

    const name = document.createElement("strong");
    name.textContent = character.nom;

    const characterClass = document.createElement("small");
    characterClass.textContent = displayValue(character.classe);

    text.append(name, characterClass);
    button.append(image, text);
    button.addEventListener("click", () => {
      selectedSlug = character.slug;
      searchInput.value = character.nom;
      suggestionsEl.classList.remove("open");
      searchInput.focus();
    });
    suggestionsEl.appendChild(button);
  }

  suggestionsEl.classList.toggle("open", matches.length > 0);
}

function makeCell(text, status) {
  const cell = document.createElement("div");
  cell.className = `dle-cell ${status}`;
  cell.textContent = text;
  return cell;
}

function withRevealDelay(element, delay) {
  element.style.setProperty("--dle-reveal-delay", `${delay}s`);
  return element;
}

function makeResultCell(isCorrect) {
  const cell = document.createElement("div");
  cell.className = "dle-result";

  const icon = document.createElement("img");
  icon.src = isCorrect ? RESULT_ICONS.correct : RESULT_ICONS.wrong;
  icon.alt = isCorrect ? "Bon personnage" : "Mauvais personnage";
  icon.loading = "lazy";

  cell.append(icon);
  return cell;
}

const guessStatuses = (character) => [
  statusFor(character.sexe, target.sexe),
  statusFor(character.classe, target.classe),
  statusFor(character.groupe, target.groupe, true),
  statusFor(character.region, target.region, true),
  statusFor(character.univers, target.univers, true)
];

const shareText = () => {
  const attempts = guessedSlugs.size;
  const number = engine.challengeNumber(dayKey());
  const symbols = { correct: "●", partial: "◐", wrong: "○" };
  const rows = [...guessedSlugs]
    .reverse()
    .map((slug) => characters.find((character) => character.slug === slug))
    .filter(Boolean)
    .map((character) => guessStatuses(character).map((status) => symbols[status] || symbols.wrong).join(" "));
  return [
    `KrosmozDLE #${number} — Classique`,
    `${attempts} essai${attempts > 1 ? "s" : ""}`,
    "",
    ...rows,
    "",
    "● exact · ◐ partiel · ○ faux",
    "univers-krosmoz.fr"
  ].join("\n");
};

function drawShareGrid(context, x, y, width, height) {
  const allRows = [...guessedSlugs]
    .map((slug) => characters.find((character) => character.slug === slug))
    .filter(Boolean);
  const rows = allRows.slice(-30).reverse();
  const colors = { correct: "#3a8665", partial: "#b47a31", wrong: "#8a4149" };
  const columns = 5;
  const gap = rows.length > 18 ? 3 : 6;
  const cell = Math.max(9, Math.min(27, Math.floor(Math.min(
    (width - gap * (columns - 1)) / columns,
    (height - gap * Math.max(0, rows.length - 1)) / Math.max(1, rows.length)
  ))));
  const gridWidth = columns * cell + gap * (columns - 1);
  const gridHeight = rows.length * cell + gap * Math.max(0, rows.length - 1);
  const gridX = x + Math.max(0, (width - gridWidth) / 2);
  const gridY = y + Math.max(0, (height - gridHeight) / 2);
  rows.forEach((character, rowIndex) => {
    guessStatuses(character).forEach((status, colIndex) => {
      const px = gridX + colIndex * (cell + gap);
      const py = gridY + rowIndex * (cell + gap);
      context.fillStyle = colors[status] || colors.wrong;
      engine.canvas.roundedPath(context, px, py, cell, cell, Math.max(2, cell * .12));
      context.fill();
      context.strokeStyle = "rgba(255,247,223,.18)";
      context.lineWidth = 1;
      context.stroke();
    });
  });
}

async function createShareCard() {
  if (document.fonts?.ready) await document.fonts.ready;
  const canvas = document.createElement("canvas"); canvas.width = 1200; canvas.height = 630;
  const context = canvas.getContext("2d"); const attempts = guessedSlugs.size; const number = engine.challengeNumber(dayKey());
  const background = await engine.canvas.loadShareImage("/assets/jeux/assets-dle/classique.webp").catch(() => null);
  context.fillStyle = "#07070e"; context.fillRect(0, 0, canvas.width, canvas.height);
  if (background) engine.canvas.drawCoverImage(context, background, 0, 0, canvas.width, canvas.height);
  context.fillStyle = "rgba(3,4,8,.84)"; context.fillRect(0, 0, canvas.width, canvas.height);
  engine.canvas.roundedPath(context, 58, 48, 1084, 534, 18); context.fillStyle = "rgba(7,8,14,.78)"; context.fill();
  context.strokeStyle = "rgba(232,201,122,.55)"; context.lineWidth = 2; context.stroke();
  context.fillStyle = "#e8c97a"; context.font = "700 20px Cinzel, Georgia, serif"; context.fillText(`KROSMOZDLE #${number}`, 96, 112);
  context.fillStyle = "#fff7df"; context.font = "700 58px Cinzel Decorative, Cinzel, Georgia, serif"; context.fillText("CLASSIQUE", 96, 190);
  context.fillStyle = "#2ecfb0"; context.font = "700 30px Cinzel, Georgia, serif"; context.fillText(`TROUVÉ EN ${attempts} ESSAI${attempts > 1 ? "S" : ""}`, 96, 248);
  engine.canvas.roundedPath(context, 655, 82, 450, 438, 14); context.fillStyle = "rgba(2,3,7,.42)"; context.fill(); context.strokeStyle = "rgba(232,201,122,.20)"; context.stroke();
  drawShareGrid(context, 690, 108, 380, 386);
  context.fillStyle = "#e8c97a"; context.font = "700 20px Cinzel, Georgia, serif"; context.fillText("univers-krosmoz.fr", 96, 548);
  return new Promise((resolve) => canvas.toBlob(resolve, "image/png", .95));
}

const share = engine.createShareModal({
  createShareCard,
  shareText,
  downloadName: () => `krosmoz-dle-${dayKey()}.png`,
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

const renderWinStats = (statsData) => {
  stats.renderStatsList(winStats, statsData);
};

const enableResultButton = (character, statsData) => {
  latestWinCharacter = character;
  latestWinStats = statsData;
  if (resultButton) resultButton.hidden = false;
};

function renderGuess(character, persist = true) {
  if (!target || guessedSlugs.has(character.slug)) return;

  guessedSlugs.add(character.slug);
  emptyEl.hidden = true;
  if (persist) stats.recordPlayed();

  const row = document.createElement("div");
  row.className = persist ? "dle-row is-revealing" : "dle-row";

  const characterCell = document.createElement("div");
  characterCell.className = "dle-cell dle-character";
  const portraitFrame = document.createElement("span");
  portraitFrame.className = "dle-character-portrait";
  portraitFrame.title = character.nom;
  const portrait = document.createElement("img");
  portrait.src = character.image;
  portrait.alt = character.nom;
  portrait.loading = "lazy";
  portraitFrame.append(portrait);

  const characterName = document.createElement("strong");
  characterName.textContent = character.nom;

  portraitFrame.append(characterName);
  characterCell.append(portraitFrame);
  row.appendChild(characterCell);

  row.appendChild(withRevealDelay(makeCell(displayValue(character.sexe), statusFor(character.sexe, target.sexe)), 0));
  row.appendChild(withRevealDelay(makeCell(displayValue(character.classe), statusFor(character.classe, target.classe)), 0.5));
  row.appendChild(withRevealDelay(makeCell(displayValue(character.groupe), statusFor(character.groupe, target.groupe, true)), 1));
  row.appendChild(withRevealDelay(makeCell(displayValue(character.region), statusFor(character.region, target.region, true)), 1.5));
  row.appendChild(withRevealDelay(makeCell(displayValue(character.univers), statusFor(character.univers, target.univers, true)), 2));
  const resultCell = withRevealDelay(makeResultCell(character.slug === target.slug), 2.5);
  row.appendChild(resultCell);

  guessesEl.prepend(row);

  if (persist) saveState();

  if (character.slug === target.slug) {
    searchInput.disabled = true;
    guessButton.disabled = true;
    suggestionsEl.classList.remove("open");

    const renderSolvedState = (statsData) => {
      messageEl.textContent = "Trouvé ! Le personnage du jour était : ";
      const targetLink = document.createElement("a");
      targetLink.href = target.lien || "#";
      targetLink.textContent = target.nom;
      messageEl.append(targetLink, ".");
      enableResultButton(character, statsData);
    };

    // Une partie restaurée est déjà enregistrée : on réaffiche seulement
    // son état et le bouton Résultat, sans renvoyer la victoire ni rouvrir la modale.
    if (!persist) {
      renderSolvedState(stats.computedStats());
      return;
    }

    const recordedStats = stats.recordWin(guessedSlugs.size);
    const statsData = stats.computedStats(recordedStats);
    wins.sendWin(character.slug, guessedSlugs.size);

    const revealWin = () => {
      renderSolvedState(statsData);
      showWin(character, statsData);
    };

    const animation = getComputedStyle(resultCell).animationName;
    if (animation === "none") {
      revealWin();
    } else {
      let revealed = false;
      const finishReveal = () => {
        if (revealed) return;
        revealed = true;
        revealWin();
      };
      resultCell.addEventListener("animationend", finishReveal, { once: true });
      window.setTimeout(finishReveal, 3600);
    }
  } else {
    messageEl.textContent = "";
  }
}

function showWin(character, statsData = stats.computedStats()) {
  win.show(() => {
    winImage.src = character.image;
    winImage.alt = character.nom;
    winName.textContent = character.nom;
    if (winAttempts) {
      const attempts = guessedSlugs.size;
      winAttempts.textContent = `${attempts} tentative${attempts > 1 ? "s" : ""}`;
    }
    renderWinStats(statsData);
    if (shareStatus) shareStatus.textContent = "";
    winLink.href = character.lien;
    countdown.start();
  });
}

function closeWin() {
  win.close();
}

winShare?.addEventListener("click", () => share.openShareModal());
resultButton?.addEventListener("click", () => {
  if (latestWinCharacter) {
    showWin(latestWinCharacter, latestWinStats || stats.computedStats());
  }
});
win.bind();
share.bind();

function saveState() {
  localStorage.setItem(storageKey(), JSON.stringify([...guessedSlugs]));
}

function loadState() {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey()) || "[]");
    if (!Array.isArray(saved)) return;
    for (const slug of saved) {
      const character = characters.find((c) => c.slug === slug);
      if (character) renderGuess(character, false);
    }
  } catch {
    localStorage.removeItem(storageKey());
  }
}

function submitGuess() {
  const typed = normalize(searchInput.value);
  let character = selectedSlug
    ? characters.find((c) => c.slug === selectedSlug)
    : null;

  if (!character || normalize(character.nom) !== typed) {
    character = characters.find((c) => normalize(c.nom) === typed);
  }

  if (!character) {
    messageEl.textContent = "Choisis un personnage dans la liste.";
    return;
  }

  if (guessedSlugs.has(character.slug)) {
    messageEl.textContent = "Tu as déjà essayé ce personnage.";
    return;
  }

  renderGuess(character);
  selectedSlug = null;
  searchInput.value = "";
  suggestionsEl.classList.remove("open");
}

async function init() {
  try {
    const response = await fetch(DATA_URL, { cache: "no-store" });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    characters = await response.json();

    if (!Array.isArray(characters) || characters.length === 0) {
      throw new Error("Base de personnages vide");
    }

    characters.sort((a, b) => a.nom.localeCompare(b.nom, "fr"));
    target = characters[dailyIndex(characters.length)];
    renderYesterdayCharacter();
    wins.refreshFoundCount();

    searchInput.addEventListener("input", () => {
      selectedSlug = null;
      renderSuggestions(searchInput.value);
    });

    searchInput.addEventListener("keydown", (event) => {
      if (event.key === "Enter") submitGuess();
      if (event.key === "Escape") suggestionsEl.classList.remove("open");
    });

    guessButton.addEventListener("click", submitGuess);

    document.addEventListener("click", (event) => {
      if (!event.target.closest(".dle-search-input")) {
        suggestionsEl.classList.remove("open");
      }
    });

    loadState();
  } catch (error) {
    console.error(error);
    messageEl.textContent = "Impossible de charger les personnages. Regénère la base puis recharge la page.";
  }
}

init();
