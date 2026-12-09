const DATA_URL = "../../data/krosmoz-dle.json";
const TARGET_URL = "/api/dle-target";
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
const winCloseButtons = document.querySelectorAll("[data-close-dle-win]");
const shareModal = document.querySelector("#dle-share-modal");
const closeShareButtons = document.querySelectorAll("[data-close-dle-share]");
const generatedShareImage = document.querySelector("#dle-generated-share-image");
const downloadShareCardButton = document.querySelector("#dle-download-share-card");
const nativeShareButton = document.querySelector("#dle-native-share");
const shareModalStatus = document.querySelector("#dle-share-modal-status");

let characters = [];
let target = null;
let selectedSlug = null;
let guessedSlugs = new Set();
let latestWinCharacter = null;
let latestWinStats = null;

const engine = window.KROSMOZ.dleEngine;
const sessionDay = window.KROSMOZ.helpers.dayKey();
const dayKey = () => sessionDay;
const normalize = engine.normalize;
const dailyCharacter = (key) => engine.selectDailyItem(characters, key, {
  namespace: DLE_GAME_KEY,
  minGapDays: 10,
  getId: (character) => character.slug
});
const countdown = engine.createCountdown(nextCountdown, sessionDay);
const wins = engine.createWins({ sessionDay, gameKey: DLE_GAME_KEY, foundCountEl, voterKey: `${STORAGE_PREFIX}:voter` });
const stats = engine.createStats({
  sessionDay,
  prefix: STORAGE_PREFIX,
  statsVersion: "v2",
  bestLabel: "Meilleur score",
  getTargetSlug: () => target?.slug || "",
  getDayExtra: () => ({})
});
const { storageKey } = stats;
const targetStorageKey = () => `${storageKey()}:target`;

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
  const yesterday = dailyCharacter(window.KROSMOZ.helpers.previousDayKey(dayKey()));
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

const statusSquare = (status) => {
  if (status === "correct") return "🟩";
  if (status === "partial") return "🟧";
  return "🟥";
};

const SHARE_CARD_WIDTH = 520;
const SHARE_CARD_HEIGHT = 790;
const SHARE_CARD_BOTTOM_PADDING = 34;
const SHARE_GRID_CELL = 38;
const SHARE_GRID_GAP = 10;
const SHARE_GRID_ROW_GAP = 8;
const SHARE_GRID_START_Y = 236;

const shareText = () => {
  const attempts = guessedSlugs.size;
  const rows = [...guessedSlugs]
    .map((slug) => characters.find((character) => character.slug === slug))
    .filter(Boolean)
    .map((character) => guessStatuses(character).map(statusSquare).join(""))
    .join("\n");

  return [
    `J'ai trouvé le personnage #krosmozdle en mode classique en ${attempts} coup${attempts > 1 ? "s" : ""} ⚔️`,
    "",
    rows,
    "",
    window.location.href.split("#")[0]
  ].join("\n");
};

const shareGridRows = () => [...guessedSlugs]
    .map((slug) => characters.find((character) => character.slug === slug))
    .filter(Boolean)
    .map((character) => guessStatuses(character));

function drawCenteredLines(context, lines, x, y, lineHeight) {
  lines.forEach((line, index) => {
    context.fillText(line, x, y + index * lineHeight);
  });
}

function drawShareOrnaments(context, cardHeight) {
  const border = 4;

  context.save();
  context.fillStyle = "#d8b45f";
  context.fillRect(0, 0, SHARE_CARD_WIDTH, border);
  context.fillRect(0, cardHeight - border, SHARE_CARD_WIDTH, border);
  context.fillRect(0, 0, border, cardHeight);
  context.fillRect(SHARE_CARD_WIDTH - border, 0, border, cardHeight);
  context.restore();
}

function drawShareGrid(context, rows, hiddenRows) {
  context.save();
  context.textAlign = "left";

  const colors = {
    correct: "#44c90e",
    partial: "#f26d0d",
    wrong: "#ee1717"
  };
  const cell = SHARE_GRID_CELL;
  const gap = SHARE_GRID_GAP;
  const rowGap = SHARE_GRID_ROW_GAP;
  const columns = 5;
  const gridWidth = columns * cell + (columns - 1) * gap;
  const startX = (SHARE_CARD_WIDTH - gridWidth) / 2;
  const startY = SHARE_GRID_START_Y;

  rows.forEach((statuses, rowIndex) => {
    statuses.forEach((status, colIndex) => {
      const x = startX + colIndex * (cell + gap);
      const y = startY + rowIndex * (cell + rowGap);
      context.fillStyle = colors[status] || colors.wrong;
      context.fillRect(x, y, cell, cell);
      context.lineWidth = 4;
      context.strokeStyle = "#060912";
      context.strokeRect(x, y, cell, cell);
    });
  });

  if (hiddenRows > 0) {
    const plusY = startY + rows.length * (cell + rowGap) + 34;
    const badgeSize = 34;
    const text = `${hiddenRows} de plus`;
    context.font = "700 32px Georgia, serif";
    const totalWidth = 38 + badgeSize + 14 + context.measureText(text).width;
    let x = (SHARE_CARD_WIDTH - totalWidth) / 2;

    context.fillStyle = "#f5ead8";
    context.font = "700 44px Georgia, serif";
    context.fillText("+", x, plusY);
    x += 52;

    context.fillStyle = "#248ee8";
    context.fillRect(x, plusY - badgeSize + 5, badgeSize, badgeSize);
    context.lineWidth = 3;
    context.strokeStyle = "#060912";
    context.strokeRect(x, plusY - badgeSize + 5, badgeSize, badgeSize);

    context.fillStyle = "#fff7df";
    context.font = "700 20px Georgia, serif";
    context.textAlign = "center";
    context.fillText(String(hiddenRows), x + badgeSize / 2, plusY - 5);
    context.textAlign = "left";
    x += badgeSize + 18;

    context.fillStyle = "#fff7df";
    context.font = "700 32px Georgia, serif";
    context.fillText(text, x, plusY);

    context.restore();
    return plusY;
  }

  context.restore();
  return startY + rows.length * (cell + rowGap);
}

function drawCharacterInfo(context, character, image) {
  const portraitX = 104;
  const portraitY = 236;
  const portraitSize = 250;

  context.save();
  engine.canvas.roundedPath(context, portraitX, portraitY, portraitSize, portraitSize, 12);
  context.clip();
  if (image) {
    engine.canvas.drawCoverImage(context, image, portraitX, portraitY, portraitSize, portraitSize);
  } else {
    context.fillStyle = "rgba(255,247,223,0.055)";
    context.fillRect(portraitX, portraitY, portraitSize, portraitSize);
  }
  context.restore();

  context.strokeStyle = "rgba(232,201,122,0.52)";
  context.lineWidth = 2;
  engine.canvas.roundedPath(context, portraitX, portraitY, portraitSize, portraitSize, 12);
  context.stroke();

  const panelX = 408;
  const panelY = 214;
  const panelWidth = 660;
  const panelHeight = 296;
  engine.canvas.roundedPath(context, panelX, panelY, panelWidth, panelHeight, 14);
  context.fillStyle = "rgba(8,8,16,0.74)";
  context.fill();
  context.strokeStyle = "rgba(46,207,176,0.22)";
  context.stroke();

  context.fillStyle = "#fff7df";
  const name = character.nom.toUpperCase();
  const nameSize = engine.canvas.fitCanvasFont(context, name, 590, 58, 34, "Cinzel Decorative, Cinzel, Georgia, serif");
  context.font = `700 ${nameSize}px Cinzel Decorative, Cinzel, Georgia, serif`;
  context.fillText(name, panelX + 34, panelY + 72);

  const infoItems = [
    ["Sexe", displayValue(character.sexe)],
    ["Classe", displayValue(character.classe)],
    ["Affiliation", displayValue(character.groupe)],
    ["Région", displayValue(character.region)],
    ["Apparition", displayValue(character.univers)]
  ];

  infoItems.forEach(([label, value], index) => {
    const x = panelX + 34 + (index % 2) * 310;
    const y = panelY + 128 + Math.floor(index / 2) * 58;
    context.fillStyle = "rgba(245,234,216,0.62)";
    context.font = "700 14px Cinzel, Georgia, serif";
    context.fillText(label.toUpperCase(), x, y);
    context.fillStyle = "#fff7df";
    context.font = "700 18px Cinzel, Georgia, serif";
    engine.canvas.drawCanvasTextLines(context, engine.canvas.getCanvasTextLines(context, value, 260, 2), x, y + 24, 20);
  });
}

async function createShareCard() {
  if (document.fonts?.ready) {
    await document.fonts.ready;
  }

  const canvas = document.createElement("canvas");
  canvas.width = SHARE_CARD_WIDTH;
  canvas.height = SHARE_CARD_HEIGHT;
  const context = canvas.getContext("2d");
  const attempts = guessedSlugs.size;
  const logo = await engine.canvas.loadShareImage("../../assets/logo-krosmoz.webp").catch(() => null);

  context.fillStyle = "#070b14";
  context.fillRect(0, 0, canvas.width, canvas.height);

  context.fillStyle = "#fff7df";
  context.textAlign = "center";
  context.textBaseline = "alphabetic";
  context.font = "700 30px Georgia, serif";
  drawCenteredLines(context, [
    "j'ai trouvé le personnage",
    "#krosmozdle en mode classique",
    `en ${attempts} coup${attempts > 1 ? "s" : ""} ⚔️`
  ], SHARE_CARD_WIDTH / 2, 104, 42);

  const rows = shareGridRows();
  const maxVisibleRows = 6;
  const visibleRows = rows.slice(-maxVisibleRows).reverse();
  const hiddenRows = Math.max(0, rows.length - visibleRows.length);
  const gridEndY = drawShareGrid(context, visibleRows, hiddenRows);

  const footerY = Math.min(gridEndY + 58, SHARE_CARD_HEIGHT - 48);
  const siteLabel = "univers-krosmoz.fr";
  const logoSize = 34;
  context.font = "700 30px Georgia, serif";
  const footerWidth = logoSize + 12 + context.measureText(siteLabel).width;
  const footerX = (SHARE_CARD_WIDTH - footerWidth) / 2;

  if (logo) {
    context.save();
    context.beginPath();
    context.arc(footerX + logoSize / 2, footerY - logoSize / 2 + 5, logoSize / 2, 0, Math.PI * 2);
    context.clip();
    engine.canvas.drawCoverImage(context, logo, footerX, footerY - logoSize + 5, logoSize, logoSize);
    context.restore();
  }

  context.textAlign = "left";
  context.fillStyle = "#d8b45f";
  context.fillText(siteLabel, footerX + logoSize + 12, footerY);
  context.textAlign = "left";

  const croppedHeight = Math.min(SHARE_CARD_HEIGHT, Math.ceil(footerY + SHARE_CARD_BOTTOM_PADDING));
  drawShareOrnaments(context, croppedHeight);

  const croppedCanvas = document.createElement("canvas");
  croppedCanvas.width = SHARE_CARD_WIDTH;
  croppedCanvas.height = croppedHeight;
  croppedCanvas.getContext("2d").drawImage(canvas, 0, 0);

  return new Promise((resolve) => {
    croppedCanvas.toBlob((blob) => resolve(blob), "image/png", 0.95);
  });
}

const share = engine.createShareModal({
  createShareCard,
  shareText,
  downloadName: () => `krosmoz-dle-${dayKey()}.png`,
  shareImageOnly: true,
  elements: {
    shareModal,
    shareModalStatus,
    generatedShareImage,
    shareStatus,
    downloadShareCardButton,
    nativeShareButton,
    closeShareButtons
  }
});
const win = engine.createWinModal({ winModal, winClose, winCloseButtons, countdown, share });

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

    // Une partie restaurée est déjà enregistrée : ne renvoie pas la victoire.
    if (!persist) {
      const statsData = stats.computedStats();
      renderSolvedState(statsData);
      showWin(character, statsData);
      return;
    }

    const recordedStats = stats.recordWin(guessedSlugs.size);
    const statsData = stats.computedStats(recordedStats);
    wins.sendWin(character.slug, guessedSlugs.size);

    const revealWin = () => {
      renderSolvedState(statsData);
      showWin(character, statsData);
    };

    // Attend la fin de la dernière animation verte avant la modale.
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
  globalThis.KROSMOZ.safeStorage.setItem(storageKey(), JSON.stringify({
    target: target?.slug || "",
    guesses: [...guessedSlugs]
  }));
  if (target?.slug) {
    globalThis.KROSMOZ.safeStorage.setItem(targetStorageKey(), target.slug);
  }
}

function loadState() {
  try {
    const saved = JSON.parse(globalThis.KROSMOZ.safeStorage.getItem(storageKey()) || "[]");
    const guesses = Array.isArray(saved) ? saved : saved?.guesses;
    if (!Array.isArray(guesses)) return;
    if (!target && saved?.target) {
      target = characters.find((character) => character.slug === saved.target) || null;
    }
    for (const slug of guesses) {
      const character = characters.find((c) => c.slug === slug);
      if (character) renderGuess(character, false);
    }
  } catch {
    globalThis.KROSMOZ.safeStorage.removeItem(storageKey());
    globalThis.KROSMOZ.safeStorage.removeItem(targetStorageKey());
  }
}

function getSavedTarget() {
  const savedTarget = globalThis.KROSMOZ.safeStorage.getItem(targetStorageKey());
  if (savedTarget) {
    const character = characters.find((entry) => entry.slug === savedTarget);
    if (character) return character;
  }

  try {
    const saved = JSON.parse(globalThis.KROSMOZ.safeStorage.getItem(storageKey()) || "null");
    if (saved && !Array.isArray(saved) && saved.target) {
      const character = characters.find((entry) => entry.slug === saved.target);
      if (character) return character;
    }
  } catch {
    globalThis.KROSMOZ.safeStorage.removeItem(storageKey());
  }

  const savedStatsTarget = stats.loadStats()?.days?.[dayKey()]?.target;
  if (savedStatsTarget) {
    const character = characters.find((entry) => entry.slug === savedStatsTarget);
    if (character) return character;
  }

  return null;
}

async function resolveDailyTarget(candidate) {
  const savedTarget = getSavedTarget();
  if (savedTarget) return savedTarget;

  try {
    const params = new URLSearchParams({
      game: DLE_GAME_KEY
    });
    const response = await fetch(`${TARGET_URL}?${params.toString()}`, { cache: "no-store" });
    if (!response.ok) throw new Error("dle_target_failed");

    const data = await response.json();
    if (data.day !== sessionDay) {
      window.location.reload();
      throw new Error("dle_session_changed");
    }
    const lockedTarget = characters.find((character) => character.slug === data?.target);
    if (lockedTarget) {
      globalThis.KROSMOZ.safeStorage.setItem(targetStorageKey(), lockedTarget.slug);
      return lockedTarget;
    }
  } catch (error) {
    if (error.message === "dle_session_changed") throw error;
    // Le mode statique doit rester jouable : on garde la cible calculée localement.
  }

  globalThis.KROSMOZ.safeStorage.setItem(targetStorageKey(), candidate.slug);
  return candidate;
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
    target = await resolveDailyTarget(dailyCharacter(dayKey()));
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
