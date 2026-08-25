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
const shareModal = document.querySelector("#dle-share-modal");
const closeShareButtons = document.querySelectorAll("[data-close-dle-share]");
const generatedShareImage = document.querySelector("#dle-generated-share-image");
const downloadShareCardButton = document.querySelector("#dle-download-share-card");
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

const statusSquare = (status) => {
  if (status === "correct") return "🟩";
  if (status === "partial") return "🟧";
  return "🟥";
};

const shareText = () => {
  const attempts = guessedSlugs.size;
  const rows = [...guessedSlugs]
    .map((slug) => characters.find((character) => character.slug === slug))
    .filter(Boolean)
    .map((character) => guessStatuses(character).map(statusSquare).join(""))
    .join("\n");

  return [
    `Krosmoz classique ${dayKey()}`,
    target ? `Personnage trouvé : ${target.nom}` : "",
    `Trouvé en ${attempts} tentative${attempts > 1 ? "s" : ""}`,
    "",
    rows,
    "",
    window.location.href.split("#")[0]
  ].join("\n");
};

function drawShareGrid(context) {
  const rows = [...guessedSlugs]
    .map((slug) => characters.find((character) => character.slug === slug))
    .filter(Boolean)
    .slice(-9);
  const colors = {
    correct: "#2f7558",
    partial: "#9b692d",
    wrong: "#783941"
  };
  const labels = ["Sexe", "Classe", "Affiliation", "Région", "Univers"];
  const startX = 104;
  const startY = 275;
  const cell = 36;
  const gap = 10;

  context.fillStyle = "#e8c97a";
  context.font = "700 18px Cinzel, Georgia, serif";
  context.fillText("GRILLE D'INDICES", startX, 236);

  context.fillStyle = "rgba(245,234,216,0.64)";
  context.font = "700 12px Cinzel, Georgia, serif";
  labels.forEach((label, index) => {
    context.save();
    context.translate(startX + index * (cell + gap) + cell / 2, 260);
    context.rotate(-Math.PI / 5);
    context.textAlign = "center";
    context.fillText(label.toUpperCase(), 0, 0);
    context.restore();
  });

  rows.forEach((character, rowIndex) => {
    guessStatuses(character).forEach((status, colIndex) => {
      const x = startX + colIndex * (cell + gap);
      const y = startY + rowIndex * (cell + 8);
      context.fillStyle = colors[status] || colors.wrong;
      engine.canvas.roundedPath(context, x, y, cell, cell, 4);
      context.fill();
      context.strokeStyle = "rgba(255,247,223,0.22)";
      context.stroke();
    });
  });

  if (rows.length === 0) {
    context.fillStyle = "rgba(245,234,216,0.72)";
    context.font = "20px Crimson Text, Georgia, serif";
    context.fillText("Aucune tentative à afficher.", startX, startY + 16);
  }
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
    ["Univers", displayValue(character.univers)]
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
  canvas.width = 1200;
  canvas.height = 630;
  const context = canvas.getContext("2d");
  const attempts = guessedSlugs.size;
  const logo = await engine.canvas.loadShareImage("../../assets/logo-krosmoz.webp").catch(() => null);
  const background = await engine.canvas.loadShareImage("../../assets/regions/krosmoz/krosmoz.webp").catch(() => null);
  const characterImage = target ? await engine.canvas.loadShareImage(target.image).catch(() => null) : null;

  if (background) {
    engine.canvas.drawCoverImage(context, background, 0, 0, canvas.width, canvas.height);
  } else {
    context.fillStyle = "#07070e";
    context.fillRect(0, 0, canvas.width, canvas.height);
  }

  context.fillStyle = "rgba(3,4,8,0.78)";
  context.fillRect(0, 0, canvas.width, canvas.height);

  const cardX = 54;
  const cardY = 54;
  const cardWidth = 1092;
  const cardHeight = 522;
  const gradient = context.createLinearGradient(cardX, cardY, cardX + cardWidth, cardY + cardHeight);
  gradient.addColorStop(0, "#080811");
  gradient.addColorStop(0.55, "#0c1517");
  gradient.addColorStop(1, "#12100b");

  engine.canvas.roundedPath(context, cardX, cardY, cardWidth, cardHeight, 18);
  context.fillStyle = gradient;
  context.fill();
  context.strokeStyle = "rgba(232,201,122,0.42)";
  context.lineWidth = 2;
  context.stroke();

  context.fillStyle = "#e8c97a";
  context.font = "700 23px Cinzel, Georgia, serif";
  context.fillText("FICHE DE RÉSULTAT", 94, 112);

  context.fillStyle = "#fff7df";
  engine.canvas.fitCanvasFont(context, "KROSMOZ DLE", 650, 72, 48, "Cinzel Decorative, Cinzel, Georgia, serif");
  context.fillText("KROSMOZ DLE", 94, 185);

  context.fillStyle = "#2ecfb0";
  context.font = "700 24px Cinzel, Georgia, serif";
  context.fillText(`TROUVÉ EN ${attempts} TENTATIVE${attempts > 1 ? "S" : ""}`, 94, 224);

  if (target) {
    drawCharacterInfo(context, target, characterImage);
  }

  const siteLabel = "univers-krosmoz.fr";
  context.font = "700 21px Cinzel, Georgia, serif";
  const siteWidth = context.measureText(siteLabel).width;
  const logoSize = 24;
  const siteX = 94;
  const siteY = 542;
  if (logo) {
    context.save();
    context.beginPath();
    context.arc(siteX + logoSize / 2, siteY - logoSize / 2 + 3, logoSize / 2, 0, Math.PI * 2);
    context.clip();
    engine.canvas.drawCoverImage(context, logo, siteX, siteY - logoSize + 3, logoSize, logoSize);
    context.restore();
  }
  context.fillStyle = "#e8c97a";
  context.fillText(siteLabel, siteX + logoSize + 10, siteY);

  context.strokeStyle = "rgba(232,201,122,0.42)";
  context.beginPath();
  context.moveTo(siteX + logoSize + siteWidth + 34, siteY - 8);
  context.lineTo(1065, siteY - 8);
  context.stroke();

  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), "image/png", 0.95);
  });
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

    // Une partie restaurée est déjà enregistrée : ne renvoie pas la victoire.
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
  localStorage.setItem(storageKey(), JSON.stringify({
    target: target?.slug || "",
    guesses: [...guessedSlugs]
  }));
  if (target?.slug) {
    localStorage.setItem(targetStorageKey(), target.slug);
  }
}

function loadState() {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey()) || "[]");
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
    localStorage.removeItem(storageKey());
    localStorage.removeItem(targetStorageKey());
  }
}

function getSavedTarget() {
  const savedTarget = localStorage.getItem(targetStorageKey());
  if (savedTarget) {
    const character = characters.find((entry) => entry.slug === savedTarget);
    if (character) return character;
  }

  try {
    const saved = JSON.parse(localStorage.getItem(storageKey()) || "null");
    if (saved && !Array.isArray(saved) && saved.target) {
      const character = characters.find((entry) => entry.slug === saved.target);
      if (character) return character;
    }
  } catch {
    localStorage.removeItem(storageKey());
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
      game: DLE_GAME_KEY,
      candidate: candidate.slug
    });
    const response = await fetch(`${TARGET_URL}?${params.toString()}`, { cache: "no-store" });
    if (!response.ok) throw new Error("dle_target_failed");

    const data = await response.json();
    const lockedTarget = characters.find((character) => character.slug === data?.target);
    if (lockedTarget) {
      localStorage.setItem(targetStorageKey(), lockedTarget.slug);
      return lockedTarget;
    }
  } catch {
    // Le mode statique doit rester jouable : on garde la cible calculée localement.
  }

  localStorage.setItem(targetStorageKey(), candidate.slug);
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
    target = await resolveDailyTarget(characters[dailyIndex(characters.length)]);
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
