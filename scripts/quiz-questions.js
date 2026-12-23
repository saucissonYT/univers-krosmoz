// Lecture commune du catalogue pour le jeu et l’atelier Quizdle.
(() => {
  const DIFFICULTIES = ["facile", "moyen", "difficile"];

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
      const availableFrom = record.available_from?.trim();
      return {
        id: record.id.trim(),
        category: record.category.trim(),
        difficulty: record.difficulty.trim().toLowerCase(),
        question: record.question.trim(),
        answers: [record.answer_a, record.answer_b, record.answer_c, record.answer_d].map((item) => item.trim()),
        correct: letters.indexOf(record.correct_answer.trim().toUpperCase()),
        explanation: record.explanation.trim(),
        source: normalizeSource(record.source),
        ...(availableFrom ? { availableFrom } : {})
      };
    }).filter((question) => (
      question.id && question.category && DIFFICULTIES.includes(question.difficulty) && question.question &&
      question.answers.every(Boolean) && question.correct >= 0 &&
      (!question.availableFrom || isQuizDate(question.availableFrom))
    ));
  };

  function isQuizDate(day) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return false;
    const date = new Date(`${day}T00:00:00Z`);
    return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === day;
  }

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

  const scope = globalThis.KROSMOZ = globalThis.KROSMOZ || {};
  scope.quizQuestions = { DIFFICULTIES, normalizeSource, normalizeKey, questionsFromCsv, uniqueQuestions };
})();
