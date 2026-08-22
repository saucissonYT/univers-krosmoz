/*
  Site développé par phomsay pour zaki.
  Contact Discord : @phomsay671.
  Dev web : phomsay. Admin : sauci.
  Recherche et édition : Zaki & B.
*/

(async function () {
  const DAY_QUESTIONS = 1;
  const STORAGE_PREFIX = "univers-krosmoz:quiz-dle:v1:";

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

      if (char === '"') {
        quoted = true;
      } else if (char === ",") {
        row.push(value);
        value = "";
      } else if (char === "\n") {
        row.push(value);
        rows.push(row);
        row = [];
        value = "";
      } else if (char !== "\r") {
        value += char;
      }
    }

    if (value || row.length) {
      row.push(value);
      rows.push(row);
    }

    return rows.filter((item) => item.some((cell) => cell.trim() !== ""));
  };

  const questionsFromCsv = (text) => {
    const rows = parseCsv(text);
    const headers = (rows[0] || []).map((header, index) => (
      index === 0 ? header.replace(/^\uFEFF/, "") : header
    ));
    const correctLetters = ["A", "B", "C", "D"];

    return rows.slice(1).map((row) => {
      const record = {};
      headers.forEach((header, index) => {
        record[header] = row[index] || "";
      });

      return {
        id: record.id.trim(),
        category: record.category.trim(),
        difficulty: record.difficulty.trim(),
        question: record.question.trim(),
        answers: [
          record.answer_a.trim(),
          record.answer_b.trim(),
          record.answer_c.trim(),
          record.answer_d.trim()
        ],
        correct: correctLetters.indexOf(record.correct_answer.trim().toUpperCase()),
        explanation: record.explanation.trim(),
        source: record.source.trim()
      };
    }).filter((question) => (
      question.id &&
      question.category &&
      question.difficulty &&
      question.question &&
      question.answers.every(Boolean) &&
      question.correct >= 0
    ));
  };

  const loadQuestions = async () => {
    const response = await fetch(`../../data/games/krosmoz-quiz.csv?v=${Date.now()}`, { cache: "no-store" });
    if (!response.ok) {
      throw new Error("CSV introuvable");
    }
    return questionsFromCsv(await response.text());
  };

  const forbiddenQuestionText = /\b(site|page|navigation|menu|section|support|allskreen|launcher|france\.tv)\b/i;

  // ---- déduplication ----
  const normalizeKey = (value) => String(value || "")
    .trim()
    .replace(/[’']/g, "'")
    .replace(/^(l'|la |le |les |des |du |de l')/i, "")
    .replace(/\s+/g, " ")
    .toLocaleLowerCase("fr");

  const questionKey = (question) => normalizeKey(question.question);

  const conceptKey = (question) => {
    const correctAnswer = question.answers[question.correct];
    const sourceGroup = String(question.source || "")
      .replace(/[?#].*$/, "")
      .split("/")
      .pop()
      .replace(/\.[a-z0-9]+$/i, "");

    if (question.category === "Chronologie") {
      return `${question.category}:${normalizeKey(correctAnswer)}:${sourceGroup || questionKey(question)}`;
    }
    return `${question.category}:${normalizeKey(correctAnswer)}`;
  };

  const uniqueQuestions = (items) => {
    const seenQuestions = new Set();
    const seenConcepts = new Set();
    return items.filter((question) => {
      const key = questionKey(question);
      const concept = conceptKey(question);
      if (seenQuestions.has(key) || seenConcepts.has(concept)) return false;
      seenQuestions.add(key);
      seenConcepts.add(concept);
      return true;
    });
  };

  // ---- jour + graine déterministe ----
  const getParisDayKey = () => {
    const parts = new Intl.DateTimeFormat("fr-FR", {
      timeZone: "Europe/Paris",
      year: "numeric",
      month: "2-digit",
      day: "2-digit"
    }).formatToParts(new Date());
    const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
    return `${values.year}-${values.month}-${values.day}`;
  };

  const getNextMidnightMs = () => {
    const parisNow = new Date(new Date().toLocaleString("en-US", { timeZone: "Europe/Paris" }));
    const next = new Date(Date.UTC(parisNow.getUTCFullYear(), parisNow.getUTCMonth(), parisNow.getUTCDate() + 1));
    return next.getTime() - parisNow.getTime();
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

  // ---- DOM ----
  const panel = document.querySelector("[data-quiz-panel]");
  const questionTitle = document.querySelector("[data-question-title]");
  const answerList = document.querySelector("[data-answer-list]");
  const feedback = document.querySelector("[data-feedback]");
  const feedbackTitle = document.querySelector("[data-feedback-title]");
  const feedbackText = document.querySelector("[data-feedback-text]");
  const nextButton = document.querySelector("[data-next-question]");
  const foundCount = document.querySelector("[data-found-count]");
  const countdownEl = document.querySelector("[data-next-countdown]");

  const resultModal = document.querySelector("[data-quiz-result]");
  const closeResultButtons = document.querySelectorAll("[data-close-quiz-result]");
  const resultTitle = document.querySelector("[data-result-title]");
  const resultCopy = document.querySelector("[data-result-copy]");
  const resultScore = document.querySelector("[data-result-score]");
  const resultBreakdown = document.querySelector("[data-result-breakdown]");
  const copyResultButton = document.querySelector("[data-copy-result]");
  const downloadResultButton = document.querySelector("[data-download-result]");
  const cardStatus = document.querySelector("[data-card-status]");

  let quiz = [];
  let currentIndex = 0;
  let score = 0;
  let answered = false;
  let breakdown = {};
  let finalResult = null;
  let finished = false;

  const dayKey = getParisDayKey();
  const storageKey = `${STORAGE_PREFIX}${dayKey}`;

  const show = (element, visible) => {
    if (element) element.hidden = !visible;
  };

  const titleForPercent = (percent) => {
    if (percent >= 85) return "Gardien du savoir";
    if (percent >= 60) return "Aventurier bien renseigné";
    if (percent >= 35) return "Explorateur en apprentissage";
    return "Nouvelle âme incarnée";
  };

  const copyForPercent = (percent) => {
    if (percent >= 85) return "Vous naviguez dans le Krosmoz avec une très belle maîtrise.";
    if (percent >= 60) return "Vous avez déjà de solides repères, avec quelques zones à revisiter.";
    if (percent >= 35) return "Les bases sont là, et quelques grands repères du Krosmoz restent à consolider.";
    return "Le Krosmoz est vaste, c'est une bonne excuse pour reprendre l'aventure depuis ses origines.";
  };

  const formatCountdown = (ms) => {
    const totalSeconds = Math.max(0, Math.floor(ms / 1000));
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;
    return `${hours} h ${String(minutes).padStart(2, "0")} min ${String(seconds).padStart(2, "0")} s`;
  };

  const renderCountdown = () => {
    countdownEl.textContent = formatCountdown(getNextMidnightMs());
  };

  const buildDailyQuiz = (pool) => {
    const selectionRandom = mulberry32(hashString(`quiz-dle:${dayKey}:questions`));
    const selected = seededShuffle(pool, selectionRandom).slice(0, Math.min(DAY_QUESTIONS, pool.length));

    return selected.map((question) => {
      const answerRandom = mulberry32(hashString(`quiz-dle:${dayKey}:${question.id}:answers`));
      const order = seededShuffle([0, 1, 2, 3], answerRandom);
      return {
        ...question,
        shuffledAnswers: order.map((originalIndex) => ({
          text: question.answers[originalIndex],
          correct: originalIndex === question.correct
        }))
      };
    });
  };

  const loadSavedResult = () => {
    try {
      const raw = localStorage.getItem(storageKey);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed.score === "number" ? parsed : null;
    } catch {
      return null;
    }
  };

  const saveResult = (result) => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(result));
    } catch {
      // Stockage indisponible : on ignore.
    }
  };

  const openResultModal = () => {
    if (!resultModal) return;
    resultModal.hidden = false;
    document.body.classList.add("is-quiz-dle-result-open");
    const closeButton = resultModal.querySelector(".quiz-dle-result-close");
    if (closeButton) closeButton.focus();
  };

  const closeResultModal = () => {
    if (!resultModal) return;
    resultModal.hidden = true;
    document.body.classList.remove("is-quiz-dle-result-open");
  };

  const computeResult = () => ({
    day: dayKey,
    score,
    total: quiz.length,
    percent: Math.round((score / quiz.length) * 100),
    title: titleForPercent(Math.round((score / quiz.length) * 100)),
    breakdown
  });

  const renderResultView = () => {
    resultTitle.textContent = finalResult.title;
    resultCopy.textContent = copyForPercent(finalResult.percent);
    resultScore.textContent = `${finalResult.score} bonnes réponses sur ${finalResult.total} - ${finalResult.percent}%`;

    resultBreakdown.replaceChildren();
    Object.entries(finalResult.breakdown || {}).forEach(([category, item]) => {
      const row = document.createElement("p");
      row.innerHTML = `<span></span><strong></strong>`;
      row.querySelector("span").textContent = category;
      row.querySelector("strong").textContent = `${item.correct} / ${item.total}`;
      resultBreakdown.append(row);
    });

    finished = true;
    openResultModal();
  };

  const renderResult = () => {
    finalResult = computeResult();
    saveResult(finalResult);
    renderResultView();
  };

  const renderQuestion = () => {
    const question = quiz[currentIndex];
    answered = false;

    questionTitle.textContent = question.question;
    nextButton.disabled = true;
    nextButton.textContent = currentIndex === quiz.length - 1 ? "Voir le résultat" : "Question suivante";
    show(feedback, false);
    feedbackTitle.textContent = "";
    feedbackText.textContent = "";
    answerList.replaceChildren();

    question.shuffledAnswers.forEach((answer, index) => {
      const button = document.createElement("button");
      button.className = "quiz-dle-answer";
      button.type = "button";
      button.dataset.correct = String(answer.correct);
      button.innerHTML = `<span></span><strong></strong>`;
      button.querySelector("span").textContent = String.fromCharCode(65 + index);
      button.querySelector("strong").textContent = answer.text;
      button.addEventListener("click", () => selectAnswer(button, answer.correct));
      answerList.append(button);
    });
  };

  const selectAnswer = (button, isCorrect) => {
    if (answered || finished) return;
    answered = true;

    const question = quiz[currentIndex];
    breakdown[question.category].total += 1;
    if (isCorrect) {
      score += 1;
      breakdown[question.category].correct += 1;
    }

    [...answerList.querySelectorAll("button")].forEach((answerButton) => {
      answerButton.disabled = true;
      const correct = answerButton.dataset.correct === "true";
      answerButton.classList.toggle("is-correct", correct);
      answerButton.classList.toggle("is-wrong", answerButton === button && !correct);
    });

    feedbackTitle.textContent = isCorrect ? "Bonne réponse" : "Pas cette fois";
    feedbackText.textContent = question.explanation;
    show(feedback, true);

    nextButton.disabled = false;
  };

  const beginQuiz = () => {
    currentIndex = 0;
    score = 0;
    answered = false;
    finished = false;
    breakdown = {};
    quiz.forEach((question) => {
      breakdown[question.category] = { correct: 0, total: 0 };
    });

    closeResultModal();
    show(panel, true);
    renderQuestion();
  };

  const nextQuestion = () => {
    if (currentIndex >= quiz.length - 1) {
      renderResult();
      return;
    }
    currentIndex += 1;
    renderQuestion();
  };

  const copyResult = async () => {
    if (!finalResult) return;
    const text = `Quizdle du ${finalResult.day} - ${finalResult.score}/${finalResult.total} - ${finalResult.title}`;
    try {
      await navigator.clipboard.writeText(text);
      cardStatus.textContent = "Résultat copié.";
    } catch {
      cardStatus.textContent = text;
    }
  };

  const downloadResult = () => {
    if (!finalResult) return;
    const canvas = document.createElement("canvas");
    canvas.width = 1200;
    canvas.height = 675;
    const ctx = canvas.getContext("2d");
    const image = new Image();
    image.onload = () => {
      ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
      ctx.fillStyle = "rgba(5, 6, 12, 0.62)";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.strokeStyle = "rgba(232, 201, 122, 0.72)";
      ctx.lineWidth = 4;
      ctx.strokeRect(54, 54, canvas.width - 108, canvas.height - 108);
      ctx.textAlign = "center";
      ctx.fillStyle = "#e8c97a";
      ctx.font = "700 30px Cinzel, serif";
      ctx.fillText("QUIZDLE", canvas.width / 2, 150);
      ctx.fillStyle = "#fff7df";
      ctx.font = "700 76px Cinzel, serif";
      ctx.fillText(finalResult.title.toUpperCase(), canvas.width / 2, 300);
      ctx.fillStyle = "#e8c97a";
      ctx.font = "700 42px Cinzel, serif";
      ctx.fillText(`${finalResult.score} / ${finalResult.total} - ${finalResult.percent}%`, canvas.width / 2, 390);
      ctx.fillStyle = "#f3ead9";
      ctx.font = "32px Georgia, serif";
      ctx.fillText(`Quiz du ${finalResult.day}`, canvas.width / 2, 480);
      const link = document.createElement("a");
      link.href = canvas.toDataURL("image/png");
      link.download = "quiz-dle-resultat.png";
      link.click();
    };
    image.src = "../../assets/jeux/quizz.webp";
  };

  // ---- initialisation ----
  let loadedQuestions = [];
  try {
    loadedQuestions = await loadQuestions();
  } catch {
    loadedQuestions = [];
  }

  const questions = uniqueQuestions(
    loadedQuestions
      .filter((question) => question.category !== "Medias")
      .filter((question) => !forbiddenQuestionText.test(`${question.question} ${question.explanation}`))
  );

  if (!questions.length) {
    questionTitle.textContent = "La base de questions n'a pas pu être chargée.";
    show(panel, true);
    return;
  }

  quiz = buildDailyQuiz(questions);

  // Compteur « X personnes ont déjà joué » (lecture seule, tolérant aux erreurs).
  try {
    const response = await fetch("/api/dle-wins?game=quiz-dle", { cache: "no-store" });
    if (response.ok) {
      const data = await response.json();
      const count = Number(data.count) || 0;
      if (count > 0) {
        foundCount.textContent = `${count} personne${count > 1 ? "s" : ""} ont déjà joué aujourd'hui !`;
      } else {
        foundCount.textContent = "Sois le premier à jouer aujourd'hui !";
      }
    }
  } catch {
    foundCount.textContent = "Un nouveau quiz chaque jour à minuit.";
  }

  nextButton.addEventListener("click", nextQuestion);
  closeResultButtons.forEach((button) => button.addEventListener("click", closeResultModal));
  copyResultButton.addEventListener("click", copyResult);
  downloadResultButton.addEventListener("click", downloadResult);
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && resultModal && !resultModal.hidden) {
      closeResultModal();
    }
  });

  // Affichage direct de la question du jour, réponses en dessous.
  beginQuiz();
  const saved = loadSavedResult();
  if (saved) {
    finalResult = saved;
    renderResultView();
  }

  renderCountdown();
  setInterval(renderCountdown, 1000);
}());
