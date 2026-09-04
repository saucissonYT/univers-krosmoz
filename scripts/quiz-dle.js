/*
  Site développé par phomsay pour zaki.
  Contact Discord : @phomsay671.
  Dev web : phomsay. Admin : sauci.
  Recherche et édition : Zaki & B.
*/

(async function () {
  const DIFFICULTIES = ["facile", "moyen", "difficile"];
  const STORAGE_PREFIX = "univers-krosmoz:quiz-dle:v2:";
  const PLAYER_KEY = "univers-krosmoz:dle:voter-id";
  const engine = window.KROSMOZ.dleEngine;

  // ---- CSV ----
  const parseCsv = (text) => {
    const rows = [];
    let row = [];
    let value = "";
    let quoted = false;

    for (let index = 0; index < text.length; index += 1) {
      const char = text[index];
      const next = text[index + 1];
      if (quoted) {
        if (char === '"' && next === '"') {
          value += '"';
          index += 1;
        } else if (char === '"') {
          quoted = false;
        } else {
          value += char;
        }
        continue;
      }
      if (char === '"') quoted = true;
      else if (char === ",") {
        row.push(value);
        value = "";
      } else if (char === "\n") {
        row.push(value);
        rows.push(row);
        row = [];
        value = "";
      } else if (char !== "\r") value += char;
    }
    if (value || row.length) {
      row.push(value);
      rows.push(row);
    }
    return rows.filter((item) => item.some((cell) => cell.trim() !== ""));
  };

  const normalizeSource = (href) => {
    const value = String(href || "").trim();
    if (!value) return "";
    if (!value.startsWith("/")) return value;
    const [pathAndQuery, hash = ""] = value.split("#", 2);
    const [path, query = ""] = pathAndQuery.split("?", 2);
    const normalizedPath = path.length > 1 ? path.replace(/\/+$/, "") : path;
    return `${normalizedPath}${query ? `?${query}` : ""}${hash ? `#${hash}` : ""}`;
  };

  const questionsFromCsv = (text) => {
    const rows = parseCsv(text);
    const headers = (rows[0] || []).map((header, index) => (
      index === 0 ? header.replace(/^\uFEFF/, "") : header
    ));
    const letters = ["A", "B", "C", "D"];
    return rows.slice(1).map((row) => {
      const record = {};
      headers.forEach((header, index) => { record[header] = row[index] || ""; });
      return {
        id: record.id.trim(),
        category: record.category.trim(),
        difficulty: record.difficulty.trim().toLowerCase(),
        question: record.question.trim(),
        answers: [record.answer_a, record.answer_b, record.answer_c, record.answer_d].map((item) => item.trim()),
        correct: letters.indexOf(record.correct_answer.trim().toUpperCase()),
        explanation: record.explanation.trim(),
        source: normalizeSource(record.source)
      };
    }).filter((question) => (
      question.id && question.category && DIFFICULTIES.includes(question.difficulty) && question.question &&
      question.answers.every(Boolean) && question.correct >= 0
    ));
  };

  const loadQuestions = async () => {
    const response = await fetch(`../../data/games/krosmoz-quiz.csv?v=${Date.now()}`, { cache: "no-store" });
    if (!response.ok) throw new Error("CSV introuvable");
    return questionsFromCsv(await response.text());
  };

  const normalizeKey = (value) => String(value || "").trim().replace(/[’']/g, "'").replace(/\s+/g, " ").toLocaleLowerCase("fr");
  const uniqueQuestions = (items) => {
    const ids = new Set();
    const texts = new Set();
    return items.filter((question) => {
      const id = normalizeKey(question.id);
      const text = normalizeKey(question.question);
      if (ids.has(id) || texts.has(text)) return false;
      ids.add(id);
      texts.add(text);
      return true;
    });
  };

  // ---- graine quotidienne ----
  const getParisDayKey = (date = new Date()) => {
    const parts = new Intl.DateTimeFormat("fr-FR", {
      timeZone: "Europe/Paris", year: "numeric", month: "2-digit", day: "2-digit"
    }).formatToParts(date);
    const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
    return `${values.year}-${values.month}-${values.day}`;
  };

  const getNextMidnightMs = () => {
    const currentKey = getParisDayKey();
    let candidate = new Date(Date.now() + 30_000);

    while (getParisDayKey(candidate) === currentKey) {
      candidate = new Date(candidate.getTime() + 30_000);
    }

    let low = new Date(candidate.getTime() - 30_000);
    let high = candidate;

    while (high.getTime() - low.getTime() > 1000) {
      const middle = new Date((low.getTime() + high.getTime()) / 2);
      if (getParisDayKey(middle) === currentKey) {
        low = middle;
      } else {
        high = middle;
      }
    }

    return high.getTime() - Date.now();
  };

  const hashString = (value) => {
    let hash = 2166136261;
    for (let index = 0; index < value.length; index += 1) {
      hash ^= value.charCodeAt(index);
      hash = Math.imul(hash, 16777619);
    }
    return hash >>> 0;
  };

  const mulberry32 = (seed) => {
    let state = seed >>> 0;
    return () => {
      state += 0x6D2B79F5;
      let result = state;
      result = Math.imul(result ^ (result >>> 15), result | 1);
      result ^= result + Math.imul(result ^ (result >>> 7), result | 61);
      return ((result ^ (result >>> 14)) >>> 0) / 4294967296;
    };
  };

  const seededShuffle = (items, random) => {
    const copy = [...items];
    for (let index = copy.length - 1; index > 0; index -= 1) {
      const swapIndex = Math.floor(random() * (index + 1));
      [copy[index], copy[swapIndex]] = [copy[swapIndex], copy[index]];
    }
    return copy;
  };

  const randomShuffle = (items) => {
    const copy = [...items];
    for (let index = copy.length - 1; index > 0; index -= 1) {
      const swapIndex = Math.floor(Math.random() * (index + 1));
      [copy[index], copy[swapIndex]] = [copy[swapIndex], copy[index]];
    }
    return copy;
  };

  const selectDailyQuestion = (pool, dayKey, difficulty) => {
    return engine.selectDailyItem(pool, dayKey, {
      namespace: `quiz-dle:${difficulty}`,
      minGapDays: 10,
      getId: (question) => question.id || question.question
    });
  };

  const buildDailyChallenges = (questions, dayKey) => {
    const result = {};
    DIFFICULTIES.forEach((difficulty) => {
      const pool = questions.filter((question) => question.difficulty === difficulty);
      if (!pool.length) return;
      const question = selectDailyQuestion(pool, dayKey, difficulty);
      const answerRandom = mulberry32(hashString(`quiz-dle:${dayKey}:${difficulty}:${question.id}:answers`));
      const order = seededShuffle([0, 1, 2, 3], answerRandom);
      result[difficulty] = {
        ...question,
        shuffledAnswers: order.map((originalIndex) => ({
          text: question.answers[originalIndex],
          originalIndex,
          correct: originalIndex === question.correct
        }))
      };
    });
    return result;
  };

  // ---- sources vérifiées / libellés ----
  const artifactSourceLabels = {
    eliacube: "Voir l’Éliacube",
    eliasphere: "Voir l’Éliasphère",
    "dofus-emeraude": "Voir le Dofus Émeraude",
    "dofus-ocre": "Voir le Dofus Ocre",
    dolmanax: "Voir le Dolmanax",
    "dofus-des-veilleurs": "Voir le Dofus des Veilleurs",
    "dofus-tachete": "Voir le Dofus Tacheté",
    "dofus-des-glaces": "Voir le Dofus des Glaces"
  };

  const sourceLabel = (href) => {
    const value = String(href || "");
    const hash = value.includes("#") ? decodeURIComponent(value.split("#").pop()).toLowerCase() : "";
    if (value.includes("/artefacts/") && artifactSourceLabels[hash]) return artifactSourceLabels[hash];
    if (value.includes("/almanax/")) return "Voir l’Almanax";
    if (value.includes("/personnages/")) return "Voir la fiche du personnage";
    if (value.includes("/regions/")) return "Voir la région";
    if (value.includes("/groupes/")) return "Voir le groupe";
    if (value.includes("/chronologies/")) return "Voir la chronologie";
    if (value.includes("/histoire/")) return "Voir l'histoire";
    if (value.includes("/artefacts/")) return "Voir les artefacts";
    if (value.includes("/lexique/")) return "Voir le lexique";
    return "Voir la source";
  };

  const setSourceLink = (anchor, href) => {
    if (!anchor) return;
    const normalized = normalizeSource(href);
    if (!normalized) {
      anchor.hidden = true;
      anchor.removeAttribute("href");
      return;
    }
    anchor.href = normalized;
    anchor.textContent = sourceLabel(normalized);
    anchor.hidden = false;
  };

  // ---- DOM ----
  const difficultyPanel = document.querySelector("[data-difficulty-panel]");
  const difficultyButtons = [...document.querySelectorAll("[data-difficulty-choice]")];
  const game = document.querySelector("[data-quiz-game]");
  const panel = document.querySelector("[data-quiz-panel]");
  const questionTitle = document.querySelector("[data-question-title]");
  const answerList = document.querySelector("[data-answer-list]");
  const feedback = document.querySelector("[data-feedback]");
  const feedbackTitle = document.querySelector("[data-feedback-title]");
  const feedbackText = document.querySelector("[data-feedback-text]");
  const feedbackSource = document.querySelector("[data-feedback-source]");
  const feedbackNextDifficulty = document.querySelector("[data-feedback-next-quiz-difficulty]");
  const backDifficulties = document.querySelector("[data-back-difficulties]");
  const gameDifficulty = document.querySelector("[data-game-difficulty]");
  const gameCategory = document.querySelector("[data-game-category]");
  const foundCount = document.querySelector("[data-found-count]");
  const countdown = document.querySelector("[data-next-countdown]");

  const resultModal = document.querySelector("[data-quiz-result]");
  const resultTitle = document.querySelector("[data-result-title]");
  const resultKicker = document.querySelector("[data-result-kicker]");
  const resultSeal = document.querySelector("[data-result-seal]");
  const resultAnswer = document.querySelector("[data-result-answer]");
  const resultExplanation = document.querySelector("[data-result-explanation]");
  const resultSource = document.querySelector("[data-result-source]");
  const resultNextDifficulty = document.querySelector("[data-next-quiz-difficulty]");
  const resultNextGame = document.querySelector(".quiz-dle-next-game");
  const resultCountdown = document.querySelector("[data-result-countdown]");
  const closeResultButtons = document.querySelectorAll("[data-close-quiz-result]");
  const openShareButton = document.querySelector("[data-open-quiz-share]");
  const summaryShareSection = document.querySelector("[data-quiz-summary-share]");
  const summaryShareButton = document.querySelector("[data-open-quiz-summary-share]");
  const shareModal = document.querySelector("#dle-share-modal");
  const closeShareButtons = document.querySelectorAll("[data-close-dle-share]");
  const generatedShareImage = document.querySelector("#dle-generated-share-image");
  const downloadShareCardButton = document.querySelector("#dle-download-share-card");
  const copyShareTextButton = document.querySelector("#dle-copy-share-text");
  const nativeShareButton = document.querySelector("#dle-native-share");
  const shareModalStatus = document.querySelector("#dle-share-modal-status");
  const cardStatus = document.querySelector("[data-card-status]");

  let questions = [];
  let challenges = {};
  let currentDifficulty = "";
  let currentQuestion = null;
  let currentAnswered = false;
  let currentResult = null;
  const dayKey = getParisDayKey();

  const show = (element, visible) => { if (element) element.hidden = !visible; };
  const difficultyName = (value) => value ? `${value.charAt(0).toUpperCase()}${value.slice(1)}` : "";
  const nextDifficultyAfter = (difficulty) => {
    const index = DIFFICULTIES.indexOf(difficulty);
    return index >= 0 && index < DIFFICULTIES.length - 1 ? DIFFICULTIES[index + 1] : "";
  };
  const setNextDifficultyButton = (button, difficulty) => {
    if (!button) return;
    const nextDifficulty = nextDifficultyAfter(difficulty);
    button.hidden = !nextDifficulty;
    button.dataset.nextDifficulty = nextDifficulty;
    button.parentElement?.classList.toggle("has-next-difficulty", Boolean(nextDifficulty));
    if (nextDifficulty) {
      button.textContent = "Difficulté suivante";
      button.setAttribute("aria-label", `Passer à la difficulté ${difficultyName(nextDifficulty)}`);
    } else {
      button.removeAttribute("aria-label");
    }
  };
  const resultStorageKey = (difficulty) => `${STORAGE_PREFIX}${dayKey}:${difficulty}`;

  const loadSavedResult = (difficulty) => {
    try {
      const raw = localStorage.getItem(resultStorageKey(difficulty));
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      return parsed && parsed.questionId ? parsed : null;
    } catch { return null; }
  };

  const saveResult = (difficulty, result) => {
    try { localStorage.setItem(resultStorageKey(difficulty), JSON.stringify(result)); } catch { /* ignore */ }
  };

  const renderDifficultyCards = () => {
    difficultyButtons.forEach((button) => {
      const difficulty = button.dataset.difficultyChoice;
      const saved = loadSavedResult(difficulty);
      const status = document.querySelector(`[data-difficulty-status="${difficulty}"]`);
      button.classList.toggle("is-complete", Boolean(saved));
      if (status) status.textContent = saved ? (saved.correct ? "✓ Réussi" : "✕ Raté") : "À jouer";
    });
    const completed = DIFFICULTIES.every((difficulty) => Boolean(loadSavedResult(difficulty)));
    if (summaryShareSection) summaryShareSection.hidden = !completed;
  };

  const completedResults = () => DIFFICULTIES.map((difficulty) => loadSavedResult(difficulty));
  const buildDailyResult = () => {
    const results = completedResults();
    if (results.some((result) => !result)) return null;
    return {
      difficulty: "difficile",
      showDailySummary: true,
      allSucceeded: results.every((result) => result.correct === true),
      summary: Object.fromEntries(DIFFICULTIES.map((difficulty, index) => [difficulty, results[index].correct]))
    };
  };

  const renderCountdown = () => {
    const totalSeconds = Math.max(0, Math.ceil(getNextMidnightMs() / 1000));
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;
    const value = `${hours} h ${String(minutes).padStart(2, "0")} min ${String(seconds).padStart(2, "0")} s`;
    if (countdown) countdown.textContent = value;
    if (resultCountdown) resultCountdown.textContent = value;
  };

  const openResultModal = (result) => {
    if (!resultModal || !result) return;
    currentResult = result;
    const completion = Boolean(result.showDailySummary || result.showDailySuccess);
    const nextDifficulty = completion ? "" : nextDifficultyAfter(result.difficulty);
    if (completion) {
      const allSucceeded = result.allSucceeded ?? true;
      resultKicker.textContent = allSucceeded ? "Trois défis réussis" : "Trois défis terminés";
      resultSeal.textContent = "✓";
      resultSeal.classList.toggle("is-wrong", !allSucceeded);
      resultTitle.textContent = allSucceeded ? "Quiz du jour réussi !" : "Quiz du jour terminé";
      resultAnswer.textContent = DIFFICULTIES
        .map((difficulty) => `${difficultyName(difficulty)} : ${result.summary?.[difficulty] ? "Réussi" : "Raté"}`)
        .join(" · ");
      resultExplanation.textContent = allSucceeded
        ? "Les trois difficultés du jour sont validées."
        : "Les trois difficultés du jour ont été jouées.";
      setSourceLink(resultSource, "");
    } else {
      resultKicker.textContent = `Défi ${difficultyName(result.difficulty)}`;
      resultSeal.textContent = result.correct ? "✓" : "✕";
      resultSeal.classList.toggle("is-wrong", !result.correct);
      resultTitle.textContent = result.correct ? "Bonne réponse !" : "Pas cette fois";
      resultAnswer.textContent = `Réponse : ${result.correctAnswer}`;
      resultExplanation.textContent = result.explanation;
      setSourceLink(resultSource, result.source);
    }
    if (resultNextDifficulty) {
      setNextDifficultyButton(resultNextDifficulty, nextDifficulty ? result.difficulty : "");
    }
    if (resultNextGame) {
      resultNextGame.hidden = !completion && ["facile", "moyen"].includes(result.difficulty);
    }
    cardStatus.textContent = "";
    resultModal.hidden = false;
    document.body.classList.add("is-quiz-dle-result-open");
    resultModal.querySelector(".quiz-dle-result-close")?.focus();
  };

  const closeResultModal = () => {
    if (!resultModal) return;
    resultModal.hidden = true;
    document.body.classList.remove("is-quiz-dle-result-open");
  };

  const goToNextDifficulty = (button) => {
    const nextDifficulty = button?.dataset.nextDifficulty;
    if (!nextDifficulty) return;
    closeResultModal();
    chooseDifficulty(nextDifficulty);
  };

  const showDifficultyChoice = () => {
    currentDifficulty = "";
    currentQuestion = null;
    currentAnswered = false;
    show(game, false);
    show(difficultyPanel, true);
    renderDifficultyCards();
    difficultyPanel?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const renderQuestion = (question) => {
    currentQuestion = question;
    currentAnswered = false;
    gameDifficulty.textContent = difficultyName(question.difficulty);
    gameDifficulty.dataset.level = question.difficulty;
    gameCategory.textContent = question.category;
    questionTitle.textContent = question.question;
    answerList.replaceChildren();
    feedback.hidden = true;
    feedbackTitle.textContent = "";
    feedbackText.textContent = "";
    setSourceLink(feedbackSource, "");
    setNextDifficultyButton(feedbackNextDifficulty, "");

    question.shuffledAnswers.forEach((answer, index) => {
      const button = document.createElement("button");
      button.className = "quiz-dle-answer";
      button.type = "button";
      button.dataset.correct = String(answer.correct);
      button.innerHTML = "<span></span><strong></strong>";
      button.querySelector("span").textContent = String.fromCharCode(65 + index);
      button.querySelector("strong").textContent = answer.text;
      button.addEventListener("click", () => answerQuestion(button, answer.correct));
      answerList.append(button);
    });
  };

  const chooseDifficulty = (difficulty) => {
    const question = challenges[difficulty];
    if (!question) return;
    currentDifficulty = difficulty;
    const saved = loadSavedResult(difficulty);
    if (saved) {
      openResultModal(saved);
      return;
    }
    show(difficultyPanel, false);
    show(game, true);
    renderQuestion(question);
    game?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const getVoterId = () => {
    try {
      const stored = localStorage.getItem(PLAYER_KEY);
      if (stored) return stored;
      const generated = window.crypto?.randomUUID ? window.crypto.randomUUID() : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
      localStorage.setItem(PLAYER_KEY, generated);
      return generated;
    } catch { return ""; }
  };

  const refreshFoundCount = async () => {
    try {
      const response = await fetch("/api/dle-wins?game=quiz-dle", { cache: "no-store" });
      if (!response.ok) throw new Error("count");
      const data = await response.json();
      const count = Number.parseInt(data.count || 0, 10) || 0;
      foundCount.textContent = count ? `${count} personne${count > 1 ? "s" : ""} ont déjà joué aujourd'hui !` : "Soyez le premier à jouer aujourd'hui !";
    } catch {
      foundCount.textContent = "";
    }
  };

  const sendDailyPlay = async () => {
    const marker = `${STORAGE_PREFIX}${dayKey}:play-sent`;
    try {
      if (localStorage.getItem(marker)) return;
      const voterId = getVoterId();
      if (!voterId) return;
      const response = await fetch("/api/dle-wins", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ game: "quiz-dle", voterId, target: "quiz-dle", attempts: 1 })
      });
      if (response.ok) {
        localStorage.setItem(marker, "1");
        const data = await response.json().catch(() => ({}));
        const count = Number.parseInt(data.count, 10);
        if (Number.isFinite(count)) foundCount.textContent = `${count} personne${count > 1 ? "s" : ""} ont déjà joué aujourd'hui !`;
      }
    } catch { /* compteur facultatif */ }
  };

  const answerQuestion = (button, isCorrect) => {
    if (currentAnswered || !currentQuestion) return;
    currentAnswered = true;
    [...answerList.querySelectorAll("button")].forEach((answerButton) => {
      answerButton.disabled = true;
      const correct = answerButton.dataset.correct === "true";
      answerButton.classList.toggle("is-correct", correct);
      answerButton.classList.toggle("is-wrong", answerButton === button && !correct);
    });

    feedbackTitle.textContent = isCorrect ? "Bonne réponse" : `Réponse correcte : ${currentQuestion.answers[currentQuestion.correct]}`;
    feedbackText.textContent = currentQuestion.explanation;
    setSourceLink(feedbackSource, currentQuestion.source);
    setNextDifficultyButton(feedbackNextDifficulty, currentDifficulty);
    feedback.hidden = false;

    const result = {
      day: dayKey,
      difficulty: currentDifficulty,
      questionId: currentQuestion.id,
      category: currentQuestion.category,
      correct: Boolean(isCorrect),
      correctAnswer: currentQuestion.answers[currentQuestion.correct],
      explanation: currentQuestion.explanation,
      source: currentQuestion.source
    };
    saveResult(currentDifficulty, result);
    share.reset();
    renderDifficultyCards();
    sendDailyPlay();
    const dailyResult = buildDailyResult();
    window.setTimeout(() => openResultModal(dailyResult || result), 260);
  };

  const quizStatuses = () => Object.fromEntries(DIFFICULTIES.map((difficulty) => {
    const result = loadSavedResult(difficulty);
    return [difficulty, result ? (result.correct ? "Réussi" : "Raté") : "À faire"];
  }));

  const shareText = () => {
    const number = window.KROSMOZ.dleEngine.challengeNumber(dayKey);
    const statuses = quizStatuses();
    return [
      `KrosmozDLE #${number} — Quiz`,
      `Facile : ${statuses.facile}`,
      `Moyen : ${statuses.moyen}`,
      `Difficile : ${statuses.difficile}`,
      "univers-krosmoz.fr"
    ].join("\n");
  };

  const createShareCard = async () => {
    if (document.fonts?.ready) await document.fonts.ready;
    const canvas = document.createElement("canvas"); canvas.width = 1200; canvas.height = 630;
    const context = canvas.getContext("2d"); const number = engine.challengeNumber(dayKey); const statuses = quizStatuses();
    const portraits = [
      "/assets/jeux/assets-dle/quiz-dle/facile-tristepin.webp",
      "/assets/jeux/assets-dle/quiz-dle/moyen-evangelyne.webp",
      "/assets/jeux/assets-dle/quiz-dle/difficile-qilby.webp"
    ];
    const portrait = await engine.canvas.loadShareImage(portraits[Math.floor(Math.random() * portraits.length)]).catch(() => null);
    const logo = await engine.canvas.loadShareImage("/assets/logo-krosmoz.webp").catch(() => null);
    const background = await engine.canvas.loadShareImage("/assets/jeux/quizz.webp").catch(() => null);
    context.fillStyle = "#07070e"; context.fillRect(0, 0, canvas.width, canvas.height); if (background) engine.canvas.drawCoverImage(context, background, 0, 0, canvas.width, canvas.height);
    context.fillStyle = "rgba(3,4,8,.86)"; context.fillRect(0, 0, canvas.width, canvas.height); engine.canvas.roundedPath(context, 58, 48, 1084, 534, 18); context.fillStyle = "rgba(7,8,14,.74)"; context.fill(); context.strokeStyle = "rgba(232,201,122,.55)"; context.lineWidth = 2; context.stroke();
    if (portrait) {
      const x = 760;
      const y = 122;
      const width = 300;
      const height = 384;
      context.save();
      engine.canvas.roundedPath(context, x, y, width, height, 14);
      context.clip();
      context.fillStyle = "rgba(3,4,8,.55)";
      context.fillRect(x, y, width, height);
      engine.canvas.drawCoverImage(context, portrait, x, y, width, height);
      context.fillStyle = "rgba(3,4,8,.14)";
      context.fillRect(x, y, width, height);
      context.restore();
      engine.canvas.roundedPath(context, x, y, width, height, 14);
      context.strokeStyle = "rgba(232,201,122,.78)";
      context.lineWidth = 4;
      context.stroke();
      engine.canvas.roundedPath(context, x + 10, y + 10, width - 20, height - 20, 10);
      context.strokeStyle = "rgba(255,247,223,.18)";
      context.lineWidth = 1;
      context.stroke();
    }
    context.fillStyle = "#e8c97a"; context.font = "700 20px Cinzel, Georgia, serif"; context.fillText(`KROSMOZDLE #${number}`, 96, 112);
    context.fillStyle = "#fff7df"; context.font = "700 64px Cinzel Decorative, Cinzel, Georgia, serif"; context.fillText("QUIZDLE", 96, 198);
    [["FACILE", statuses.facile], ["MOYEN", statuses.moyen], ["DIFFICILE", statuses.difficile]].forEach(([label, value], index) => {
      const y = 290 + index * 76; engine.canvas.roundedPath(context, 96, y - 38, 610, 58, 9); context.fillStyle = "rgba(3,4,8,.42)"; context.fill(); context.strokeStyle = "rgba(232,201,122,.16)"; context.stroke();
      context.fillStyle = "rgba(245,234,216,.72)"; context.font = "700 18px Cinzel, Georgia, serif"; context.fillText(label, 126, y);
      context.fillStyle = value === "Réussi" ? "#2ecfb0" : value === "Raté" ? "#c96870" : "rgba(245,234,216,.50)"; context.font = "700 24px Cinzel, Georgia, serif"; context.fillText(value.toUpperCase(), 470, y);
    });
    const logoSize = 26;
    const footerX = 96;
    const footerY = 548;
    if (logo) {
      context.save();
      context.beginPath();
      context.arc(footerX + logoSize / 2, footerY - logoSize / 2 + 5, logoSize / 2, 0, Math.PI * 2);
      context.clip();
      engine.canvas.drawCoverImage(context, logo, footerX, footerY - logoSize + 5, logoSize, logoSize);
      context.restore();
    }
    context.fillStyle = "#e8c97a"; context.font = "700 20px Cinzel, Georgia, serif"; context.fillText("univers-krosmoz.fr", footerX + logoSize + 10, footerY);
    return new Promise((resolve) => canvas.toBlob(resolve, "image/png", .95));
  };

  const share = window.KROSMOZ.dleEngine.createShareModal({
    createShareCard, shareText, downloadName: () => `quiz-dle-${dayKey}.png`,
    shareImageOnly: true,
    elements: { shareModal, shareModalStatus, generatedShareImage, shareStatus: cardStatus, downloadShareCardButton, copyShareTextButton, nativeShareButton, closeShareButtons }
  });
  share.bind();
  summaryShareButton?.addEventListener("click", () => {
    const dailyResult = buildDailyResult();
    if (dailyResult) openResultModal(dailyResult);
  });

  // ---- initialisation ----
  try {
    questions = uniqueQuestions(await loadQuestions());
  } catch {
    questions = [];
  }

  if (!questions.length) {
    difficultyPanel.innerHTML = '<p class="quiz-dle-load-error">La base de questions n\'a pas pu être chargée.</p>';
    return;
  }

  challenges = buildDailyChallenges(questions, dayKey);
  difficultyButtons.forEach((button) => button.addEventListener("click", () => chooseDifficulty(button.dataset.difficultyChoice)));
  backDifficulties?.addEventListener("click", showDifficultyChoice);
  closeResultButtons.forEach((button) => button.addEventListener("click", closeResultModal));
  openShareButton?.addEventListener("click", () => share.openShareModal());
  resultNextDifficulty?.addEventListener("click", () => goToNextDifficulty(resultNextDifficulty));
  feedbackNextDifficulty?.addEventListener("click", () => goToNextDifficulty(feedbackNextDifficulty));

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && resultModal && !resultModal.hidden) closeResultModal();
  });

  renderDifficultyCards();
  const dailyResult = buildDailyResult();
  if (dailyResult) window.setTimeout(() => openResultModal(dailyResult), 260);
  renderCountdown();
  window.setInterval(renderCountdown, 1000);
  refreshFoundCount();
})();
