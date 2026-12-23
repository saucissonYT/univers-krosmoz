const DATA_URL = "../../data/krosmoz-dle.json";
const TARGET_URL = "/api/dle-target";
const CATALOG_URL = "/api/classique-catalog";
const SESSION_URL = "/api/classique-session";
const HINT_UNLOCK_ERRORS = 5;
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
const hintSection = document.querySelector("#classic-hint-section");
const hintTools = document.querySelector("#classic-hint-tools");
const hintButton = document.querySelector("#classic-hint-button");
const hintLabel = document.querySelector("#classic-hint-label");
const hintCounter = document.querySelector("#classic-hint-counter");
const hintHelp = document.querySelector("#classic-hint-help");
const hintBox = document.querySelector("#classic-hint-box");
const hintText = document.querySelector("#classic-hint-text");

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
let hintUsed = false;
let yesterdayTarget = null;
let unreadableSavedState = false;
let legacyCharacters = [];
let legacyThrough = "";
let legacyComparisons = false;
const guessSnapshots = new Map();

const engine = window.KROSMOZ.dleEngine;
const sessionDay = window.KROSMOZ.helpers.dayKey();
const dayKey = () => sessionDay;
const normalize = engine.normalize;
const isPlayableCharacter = (character) => (character.status || "actif") === "actif" && character.playable !== false
  && (!character.availableFrom || character.availableFrom <= sessionDay);
const answerCharacters = () => legacyComparisons && legacyCharacters.length ? legacyCharacters : characters;
const guessableCharacters = () => answerCharacters().filter(character => isPlayableCharacter(character) || character.slug === target?.slug || guessedSlugs.has(character.slug));
const characterBySlug = (slug) => guessSnapshots.get(slug) || (target?.slug === slug ? target : answerCharacters().find(character => character.slug === slug));
const dailyCharacter = (key) => engine.selectDailyItem(characters.filter(isPlayableCharacter), key, {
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
  getDayExtra: () => ({ hintUsed })
});
const { storageKey } = stats;
const targetStorageKey = () => `${storageKey()}:target`;

const validSnapshot = (character) => character && typeof character === "object"
  && /^[a-z0-9-]{1,80}$/.test(character.slug || "") && typeof character.nom === "string" && character.nom.trim()
  ? normalizeEntry({ ...character, apparitions: character.apparitions || character.univers || [] }) : null;
const wrongAttemptCount = () => [...guessedSlugs].filter(slug => slug !== target?.slug).length;
const hasHint = () => target?.hintStatus === "actif" && typeof target.hint === "string" && target.hint.trim();
function updateHintAvailability() {
  if (!hintButton) return;
  const errors = wrongAttemptCount();
  const solved = guessedSlugs.has(target?.slug);
  const available = Boolean(hasHint());
  const revealed = available && hintUsed;
  const locked = errors < HINT_UNLOCK_ERRORS;

  if (hintSection) hintSection.hidden = solved && !revealed;
  if (hintTools) hintTools.hidden = revealed || solved;
  hintButton.disabled = !available || solved || revealed || locked;
  hintButton.setAttribute("aria-expanded", String(revealed));
  if (hintLabel) hintLabel.textContent = available ? "Afficher l’indice" : "Indice indisponible";
  if (hintCounter) {
    hintCounter.hidden = !available;
    hintCounter.textContent = `${Math.min(errors, HINT_UNLOCK_ERRORS)}/${HINT_UNLOCK_ERRORS}`;
  }
  if (hintHelp) hintHelp.hidden = !available;
  if (hintText) hintText.textContent = revealed ? target.hint : "";
  if (hintBox) hintBox.hidden = !revealed;
}
function revealHint() {
  if (!hasHint() || hintUsed || guessedSlugs.has(target?.slug) || wrongAttemptCount() < HINT_UNLOCK_ERRORS) return;
  hintUsed = true;
  updateHintAvailability();
  hintBox?.focus({ preventScroll: true });
  stats.recordPlayed();
  saveState();
}

const asArray = (value) => Array.isArray(value) ? value : [value].filter(Boolean);

// Une classe composée compte pour chaque composante, sans découper les
// libellés de plusieurs mots comme « Gardien des mois ».
const classValues = (value) => asArray(value)
  .flatMap(label => label.split(/[,/]/))
  .map(label => label.trim())
  .filter(Boolean)
  .flatMap(label => normalize(label) === "dragon eliatrope" ? label.split(/\s+/) : [label]);

const groupValues = (value) => asArray(value)
  .flatMap(label => label.split(/,|\|\|/))
  .map(label => label.trim())
  .filter(label => label && !/^(?:aucun groupe(?: connu)?|inconnue?|non precisee?)$/.test(normalize(label)));

const displayGroups = (groups) => groups.length ? groups.join(", ") : "Aucun groupe";

const normalizeEntry = (character) => {
  character.classe = classValues(character.classe);
  character.groupe = groupValues(character.groupe);
  return character;
};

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
  const yesterday = yesterdayTarget || dailyCharacter(window.KROSMOZ.helpers.previousDayKey(dayKey()));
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

  const matches = guessableCharacters()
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

function makeGroupCell(character, status) {
  const cell = makeCell("", status);
  const groups = asArray(character.groupe).filter(Boolean);
  if (!groups.length) { cell.textContent = displayGroups(groups); return cell; }
  const content = document.createElement('span');
  content.className='classic-group-values';
  for (const [index,name] of groups.entries()) {
    if (index) content.append(document.createTextNode(", "));
    const group = (character.groupLinks || []).find(entry => normalize(entry.name) === normalize(name));
    const groupHref = typeof group?.href === "string" && /^\/pages\/groupes\/[a-z0-9-]+(?:\.html)?(?:#[^\s]*)?$/.test(group.href) ? group.href : null;
    const ficheHref = typeof character.lien === "string" && /^\/pages\/personnages\/[a-z0-9-]+(?:\.html)?$/.test(character.lien) ? character.lien : null;
    if (groupHref || ficheHref) {
      const link = document.createElement("a"); link.textContent = name; link.href = groupHref || ficheHref;
      link.className = "classic-group-link"; link.target = "_blank"; link.rel = "noopener";
      link.title = groupHref ? `Voir le groupe ${name}` : "Voir le groupe dans la fiche du personnage";
      content.append(link);
    } else content.append(document.createTextNode(name));
  }
  cell.append(content);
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
  statusFor(character.classe, target.classe, true),
  statusFor(character.groupe, target.groupe, true),
  statusFor(character.region, target.region, true),
  statusFor(character.apparitions, target.apparitions, true)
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
    .map(characterBySlug)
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
    .map(characterBySlug)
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
    ["Groupe", displayGroups(character.groupe)],
    ["Région", displayValue(character.region)],
    ["Apparitions", displayValue(character.apparitions)]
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
  if (character.slug === target.slug) character = target;

  guessedSlugs.add(character.slug);
  guessSnapshots.set(character.slug, structuredClone(character));
  emptyEl.hidden = true;
  if (persist) stats.recordPlayed();
  updateHintAvailability();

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

  const statuses = guessStatuses(character);
  row.appendChild(withRevealDelay(makeCell(displayValue(character.sexe), statuses[0]), 0));
  row.appendChild(withRevealDelay(makeCell(displayValue(character.classe), statuses[1]), 0.5));
  row.appendChild(withRevealDelay(makeGroupCell(character, statuses[2]), 1));
  row.appendChild(withRevealDelay(makeCell(displayValue(character.region), statuses[3]), 1.5));
  row.appendChild(withRevealDelay(makeCell(displayValue(character.apparitions), statuses[4]), 2));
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
    targetSnapshot: target,
    yesterdaySnapshot: yesterdayTarget,
    guesses: [...guessedSlugs],
    guessSnapshots: [...guessSnapshots.values()],
    hintUsed,
    legacyComparisons
  }));
  if (target?.slug) {
    globalThis.KROSMOZ.safeStorage.setItem(targetStorageKey(), target.slug);
  }
}

function readSavedState() {
  try {
    return JSON.parse(globalThis.KROSMOZ.safeStorage.getItem(storageKey()) || "null");
  } catch {
    unreadableSavedState = true;
    return null;
  }
}

function loadState() {
  try {
    const saved = readSavedState();
    if (unreadableSavedState) return false;
    const guesses = Array.isArray(saved) ? saved : saved?.guesses;
    if (saved == null) return true;
    if (!Array.isArray(guesses)) {
      messageEl.textContent = "La sauvegarde précédente est conservée mais son format doit être vérifié.";
      return false;
    }
    hintUsed = Boolean(saved.hintUsed);
    for (const snapshot of Array.isArray(saved.guessSnapshots) ? saved.guessSnapshots : []) {
      const character = validSnapshot(snapshot);
      if (character) guessSnapshots.set(character.slug, character);
    }
    for (const slug of guesses) {
      if (typeof slug !== "string" || !/^[a-z0-9-]{1,80}$/.test(slug)) throw new Error("invalid_saved_guess");
      const character = characterBySlug(slug) || { slug, nom: slug, image: "", sexe: UNKNOWN, classe: UNKNOWN, groupe: [], region: [], apparitions: [] };
      renderGuess(character, false);
    }
    updateHintAvailability();
    return true;
  } catch {
    messageEl.textContent = "La sauvegarde précédente est conservée mais ses essais doivent être vérifiés.";
    return false;
  }
}

function getSavedTarget() {
  const saved = readSavedState();
  if (unreadableSavedState) throw new Error("La sauvegarde précédente est illisible et a été conservée.");
  yesterdayTarget = validSnapshot(saved?.yesterdaySnapshot);
  legacyComparisons = Boolean(saved?.legacyComparisons);
  const snapshot = validSnapshot(saved?.targetSnapshot);
  if (snapshot) return snapshot;
  const previousCharacter = slug => {
    if (legacyThrough && sessionDay <= legacyThrough) {
      const legacy = legacyCharacters.find(entry => entry.slug === slug);
      if (legacy) { legacyComparisons = true; return legacy; }
    }
    return characters.find(entry => entry.slug === slug);
  };
  if (saved?.target) {
    const character = previousCharacter(saved.target);
    if (character) return character;
    throw new Error("Le personnage de la partie commencée est absent du catalogue ; la sauvegarde est conservée.");
  }
  const savedTarget = globalThis.KROSMOZ.safeStorage.getItem(targetStorageKey());
  if (savedTarget) {
    const character = previousCharacter(savedTarget);
    if (character) return character;
    throw new Error("Le personnage déjà ouvert est absent du catalogue ; la sauvegarde est conservée.");
  }

  const savedStatsTarget = stats.loadStats()?.days?.[dayKey()]?.target;
  if (savedStatsTarget) {
    const character = previousCharacter(savedStatsTarget);
    if (character) return character;
    throw new Error("Le personnage enregistré dans les statistiques est absent du catalogue ; les statistiques sont conservées.");
  }

  return null;
}

async function resolveDailyTarget(candidate) {
  const savedTarget = getSavedTarget();
  if (savedTarget) {
    if (!yesterdayTarget) {
      try {
        const response=await fetch(`${SESSION_URL}?day=${encodeURIComponent(sessionDay)}`,{cache:'no-store'});
        if(response.ok){const data=await response.json();if(data.ok!==false && data.day===sessionDay)yesterdayTarget=validSnapshot(data.yesterday);}
      } catch { /* L'absence du nom d'hier ne bloque jamais une reprise locale. */ }
    }
    return savedTarget;
  }

  let response;
  try {
    response = await fetch(`${SESSION_URL}?day=${encodeURIComponent(sessionDay)}`, { cache: "no-store" });
  } catch {
    messageEl.textContent = "Serveur indisponible : défi calculé depuis le catalogue local.";
    return candidate;
  }
  if (response.status !== 404) {
    if (!response.ok) throw new Error(`Fournisseur quotidien indisponible (HTTP ${response.status}).`);
    const data = await response.json();
    const lockedTarget = validSnapshot(data.target);
    if (data.ok === false || data.day !== sessionDay || !lockedTarget) throw new Error("Réponse du défi quotidien invalide ; aucune partie précédente n’a été modifiée.");
    yesterdayTarget = validSnapshot(data.yesterday);
    if (Array.isArray(data.characters) && data.characters.length) characters = data.characters.map(normalizeEntry);
    if (data.preserved) messageEl.textContent = "Le défi déjà ouvert est conservé. Les nouveaux réglages serviront aux prochains défis.";
    return lockedTarget;
  }
  // Compatibilité avec un ancien serveur, puis un hébergement statique.
  const legacyResponse = await fetch(`${TARGET_URL}?game=${DLE_GAME_KEY}`, { cache: "no-store" }).catch(() => null);
  if (legacyResponse?.ok) {
    const data = await legacyResponse.json();
    if (data.day !== sessionDay) throw new Error("La date de la partie a changé ; la sauvegarde précédente est conservée.");
    const lockedTarget = characters.find(character => character.slug === data.target);
    if (lockedTarget) return lockedTarget;
  } else if (legacyResponse && legacyResponse.status !== 404) {
    throw new Error(`Fournisseur quotidien indisponible (HTTP ${legacyResponse.status}).`);
  }
  messageEl.textContent = "Mode statique : défi calculé depuis le catalogue disponible.";
  return candidate;
}

function submitGuess() {
  const typed = normalize(searchInput.value);
  if (!target || guessedSlugs.has(target.slug)) return;
  const choices = guessableCharacters();
  let character = selectedSlug
    ? choices.find((c) => c.slug === selectedSlug)
    : null;

  if (!character || normalize(character.nom) !== typed) {
    character = choices.find((c) => normalize(c.nom) === typed);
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
    let response = await fetch(CATALOG_URL, { cache: "no-store" }).catch(() => null);
    if (!response || response.status === 404) {
      response = await fetch(DATA_URL, { cache: "no-store" });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      characters = await response.json();
    } else {
      if (!response.ok) throw new Error(`Catalogue indisponible (HTTP ${response.status}).`);
      const catalog = await response.json();
      characters = catalog.characters;
      legacyCharacters = Array.isArray(catalog.legacyCharacters) ? catalog.legacyCharacters : [];
      legacyThrough = typeof catalog.legacyThrough === "string" ? catalog.legacyThrough : "";
    }

    if (!Array.isArray(characters) || characters.length === 0) {
      throw new Error("Base de personnages vide");
    }

    characters.forEach(normalizeEntry);
    legacyCharacters.forEach(normalizeEntry);
    characters.sort((a, b) => a.nom.localeCompare(b.nom, "fr"));
    target = await resolveDailyTarget(dailyCharacter(dayKey()));
    if (!target) throw new Error("Aucun personnage validé n’est disponible pour cette date.");
    if (!characters.some(character => character.slug === target.slug)) characters.push(target);
    renderYesterdayCharacter();
    wins.refreshFoundCount();

    searchInput.addEventListener("input", () => {
      selectedSlug = null;
      renderSuggestions(searchInput.value);
    });

    searchInput.addEventListener("keydown", (event) => {
      if (event.key === "Enter") {
        event.preventDefault();
        submitGuess();
      }
      if (event.key === "Escape") suggestionsEl.classList.remove("open");
    });

    guessButton.addEventListener("click", submitGuess);
    hintButton?.addEventListener("click", revealHint);

    document.addEventListener("click", (event) => {
      if (!event.target.closest(".dle-search-input")) {
        suggestionsEl.classList.remove("open");
      }
    });

    if (loadState()) saveState();
    else {
      searchInput.disabled = true;
      guessButton.disabled = true;
      if (hintButton) hintButton.disabled = true;
      return;
    }
    updateHintAvailability();
  } catch (error) {
    console.error(error);
    messageEl.textContent = `Impossible de charger le Classique DLE. ${error.message}`;
  }
}

init();
