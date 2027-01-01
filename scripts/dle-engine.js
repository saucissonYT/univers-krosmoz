/*
  Site développé par phomsay pour zaki.
  Contact Discord : @phomsay671.
  Dev web : phomsay. Admin : sauci.
  Recherche et édition : Zaki & B.
*/

(function () {
  window.KROSMOZ = window.KROSMOZ || {};

  const helpers = window.KROSMOZ.helpers;
  const dayKey = helpers.dayKey;
  const previousDayKey = helpers.previousDayKey;
  const indexForKey = helpers.indexForKey;

  const normalize = (value = "") =>
    window.KROSMOZ?.helpers?.normalizeSearch?.(value) ?? String(value);

  // Les alias servent uniquement à la saisie. Chaque essai garde le slug de la fiche.
  const searchAliases = new Map([
    ["gruffon", ["Gruffon"].map(normalize)],
    ["balthazar", ["Balthazar"].map(normalize)],
    ["lancedur", ["Lancedur"].map(normalize)],
    ["uk-not-allag", ["Uk Not Allag"].map(normalize)],
    ["monsieur-m", ["Maryline"].map(normalize)],
    ["canelle-sheran-sharm", ["Canelle", "Canelle Sheran Sharm"].map(normalize)],
    ["zabel-sheran-sharm", ["Zabel", "Zabel Sheran Sharm"].map(normalize)]
  ]);
  const searchName = character => normalize(character.nom ?? character.name);
  const matchesCharacterSearch = (character, query) =>
    searchName(character).includes(query) || !!searchAliases.get(character.slug)?.some(alias => alias.includes(query));

  const resolveCharacterInput = (choices, input, selectedSlug) => {
    const typed = normalize(input);
    if (!typed) return null;
    const selected = selectedSlug && choices.find(character => character.slug === selectedSlug);
    if (selected && searchName(selected) === typed) return selected;
    return choices.find(character => searchName(character) === typed)
      ?? choices.find(character => searchAliases.get(character.slug)?.includes(typed));
  };

  // Les illustrations de groupe restent sur les fiches et dans les énigmes Splash.
  const individualPortraits = new Map([
    ["bellodana", "/assets/personnages/cartes/crops/d/bellodana.webp"],
    ["razeriane", "/assets/personnages/cartes/crops/d/razeriane.webp"],
    ["jactance-alamogorda", "/assets/personnages/jactance-alamogorda-portrait-hd.webp"],
    ["tendynite", "/assets/personnages/tendynite-portrait-hd.webp"]
  ]);
  const portraitForCharacter = (slug, fallback) => individualPortraits.get(slug) ?? fallback;

  // La grille du Classique et le partage global comparent les mêmes données.
  const classic = (() => {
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

    const normalizeEntry = (character) => {
      character.classe = classValues(character.classe);
      character.groupe = groupValues(character.groupe);
      character.apparitions ??= character.univers || [];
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

    const guessStatuses = (character, target) => [
      statusFor(character.sexe, target.sexe),
      statusFor(character.classe, target.classe, true),
      statusFor(character.groupe, target.groupe, true),
      statusFor(character.region, target.region, true),
      statusFor(character.apparitions, target.apparitions, true)
    ];

    return { normalizeEntry, guessStatuses, classValues, groupValues, statusFor };
  })();

  const nextParisMidnight = (now = Date.now(), currentKey = dayKey(new Date(now))) => {
    // Recherche binaire à la seconde, même pour les journées de 23 ou 25 heures.
    let low = Math.floor(now / 1000);
    let high = low + 27 * 3600;
    while (high - low > 1) {
      const middle = Math.floor((low + high) / 2);
      if (dayKey(new Date(middle * 1000)) === currentKey) low = middle;
      else high = middle;
    }
    return new Date(high * 1000);
  };

  const formatCountdown = (milliseconds) => {
    const totalSeconds = Math.max(0, Math.ceil(milliseconds / 1000));
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;
    return `${hours} h ${String(minutes).padStart(2, "0")} min ${String(seconds).padStart(2, "0")} s`;
  };

  const createCountdown = (element, sessionDay = dayKey()) => {
    let timer = 0;
    let deadline = 0;
    let checkedAt = 0;
    let sessionMatches = true;
    const update = () => {
      if (!element || document.visibilityState === "hidden") return;
      const now = Date.now();
      if (!deadline || now < checkedAt) {
        checkedAt = now;
        const currentKey = dayKey(new Date(now));
        sessionMatches = currentKey === sessionDay;
        deadline = nextParisMidnight(now, currentKey).getTime();
      }
      if (!sessionMatches || now >= deadline) {
        if (!element.querySelector("a")) {
          element.textContent = "Nouveau défi disponible : ";
          const link = document.createElement("a");
          link.href = window.location.href;
          link.textContent = "ouvrir le défi du jour";
          element.append(link);
        }
        return;
      }
      element.textContent = formatCountdown(deadline - now);
    };
    const onVisibilityChange = () => {
      if (document.visibilityState !== "hidden") {
        deadline = 0;
        update();
      }
    };
    const stop = () => {
      window.clearInterval(timer);
      timer = 0;
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
    const start = () => {
      stop();
      if (!element) return;
      deadline = 0;
      update();
      document.addEventListener("visibilitychange", onVisibilityChange);
      timer = window.setInterval(update, 1000);
    };
    return { update, start, stop };
  };

  const characterIndexForDay = (key, length) => {
    const currentIndex = indexForKey(key, length);
    if (length <= 1) return currentIndex;

    const previousKey = previousDayKey(key);
    const previousIndex = indexForKey(previousKey, length);
    const previousPreviousIndex = indexForKey(previousDayKey(previousKey), length);
    const previousDisplayedIndex = previousIndex !== previousPreviousIndex
      ? previousIndex
      : (previousIndex + 1) % length;

    if (currentIndex !== previousDisplayedIndex) {
      return currentIndex;
    }

    return (currentIndex + 1) % length;
  };

  const simpleDayIndex = (key, length) => {
    const currentIndex = indexForKey(key, length);
    const previousIndex = indexForKey(previousDayKey(key), length);

    if (currentIndex !== previousIndex) {
      return currentIndex;
    }

    return (currentIndex + 1) % length;
  };

  const hashString = (value) => {
    let hash = 2166136261;
    for (const ch of String(value || "")) {
      hash ^= ch.charCodeAt(0);
      hash = Math.imul(hash, 16777619);
    }
    return hash >>> 0;
  };

  const gcd = (a, b) => {
    let left = Math.abs(a);
    let right = Math.abs(b);
    while (right) {
      [left, right] = [right, left % right];
    }
    return left || 1;
  };

  const selectionStep = (length, namespace) => {
    if (length <= 1) return 1;
    let step = hashString(`${namespace}:step`) % length || 1;
    while (gcd(step, length) !== 1) {
      step = (step % length) + 1;
    }
    return step;
  };

  const baseDailyIndex = (key, length, namespace) => {
    if (!Number.isInteger(length) || length <= 0) return 0;
    const start = hashString(`${namespace}:${key}:start`) % length;
    return (start + selectionStep(length, namespace)) % length;
  };

  // Un calendrier continu depuis une date fixe : chaque jour réutilise l'historique réel du calcul.
  // Le cache est borné et ne change pas le résultat après un redémarrage.
  const dailyCalendars = new Map();
  const dailyGapDays = 50;
  const dailyEpoch = Date.UTC(1970, 0, 1);
  const dailyMilliseconds = 86400000;
  const selectDailyItem = (pool, key, options = {}) => {
    const { namespace = "dle", minGapDays = dailyGapDays, previousTargets = [], onPreviousOccurrences,
      getId = (item) => item?.id || item?.slug || item?.characterSlug || "" } = options;
    const byId = new Map();
    for (const item of Array.isArray(pool) ? pool : []) {
      if (!item) continue;
      const id = String(getId(item) || "").trim();
      if (id && !byId.has(id)) byId.set(id, item);
    }
    const ids = [...byId.keys()].sort();
    if (!ids.length) return null;
    const timestamp = Date.parse(key + "T00:00:00Z");
    if (!Number.isFinite(timestamp) || new Date(timestamp).toISOString().slice(0, 10) !== key || timestamp < dailyEpoch) {
      throw new Error("invalid_daily_date");
    }
    const dayIndex = Math.floor((timestamp - dailyEpoch) / dailyMilliseconds);
    const gap = Math.max(0, Number.parseInt(minGapDays, 10) || 0);
    const availability = ids.map((id) => String(byId.get(id).availableFrom || ""));
    const overrides = new Map(previousTargets.filter((entry) => entry.day <= key && byId.has(entry.target)).map((entry) => [entry.day, entry.target]));
    const signature = JSON.stringify([namespace, gap, ids, availability, [...overrides].sort()]);
    let calendar = dailyCalendars.get(signature);
    if (!calendar) {
      if (dailyCalendars.size >= 8) dailyCalendars.delete(dailyCalendars.keys().next().value);
      calendar = { selected: [], lastSeen: new Map() };
      dailyCalendars.set(signature, calendar);
    }
    for (let day = calendar.selected.length; day <= dayIndex; day++) {
      const date = new Date(dailyEpoch + day * dailyMilliseconds).toISOString().slice(0, 10);
      const eligible = ids.filter((id, index) => !availability[index] || availability[index] <= date);
      if (!eligible.length) { calendar.selected.push(null); continue; }
      const start = baseDailyIndex(date, eligible.length, namespace);
      const step = selectionStep(eligible.length, namespace + ":" + date + ":walk");
      let chosen = null;
      let oldest = Infinity;
      for (let offset = 0; offset < eligible.length; offset++) {
        const id = eligible[(start + offset * step) % eligible.length];
        const last = calendar.lastSeen.get(id) ?? -Infinity;
        // Une cible tirée le jour J reste exclue de J+1 à J+gap inclus.
        if (day - last > gap) { chosen = id; break; }
        // Catalogue trop petit : retenir la cible absente depuis le plus longtemps.
        if (last < oldest) { oldest = last; chosen = id; }
      }
      if (overrides.has(date) && eligible.includes(overrides.get(date))) chosen = overrides.get(date);
      calendar.selected.push(chosen);
      calendar.lastSeen.set(chosen, day);
    }
    const selectedId = calendar.selected[dayIndex];
    if (selectedId && typeof onPreviousOccurrences === "function") {
      const occurrences = [];
      for (let day = 0; day < dayIndex; day++) {
        if (calendar.selected[day] === selectedId) {
          occurrences.push(new Date(dailyEpoch + day * dailyMilliseconds).toISOString().slice(0, 10));
        }
      }
      onPreviousOccurrences(occurrences);
    }
    return byId.get(selectedId) || null;
  };

  const createWins = ({ gameKey, foundCountEl, voterKey, sessionDay = dayKey() }) => {
    const getVoterId = () => {
      try {
        const existing = globalThis.KROSMOZ.safeStorage.getItem(voterKey);
        if (existing) return existing;

        const generated = window.crypto && typeof window.crypto.randomUUID === "function"
          ? window.crypto.randomUUID()
          : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}-${Math.random().toString(36).slice(2)}`;
        globalThis.KROSMOZ.safeStorage.setItem(voterKey, generated);
        return generated;
      } catch {
        return "";
      }
    };

    const setFoundCount = (count) => {
      if (!foundCountEl) return;
      const formattedCount = Number.isFinite(count)
        ? new Intl.NumberFormat("fr-FR").format(Math.max(0, count))
        : "--";
      const subject = count === 1 ? "personne a" : "personnes ont";
      foundCountEl.textContent = `${formattedCount} ${subject} déjà trouvé pour ce défi !`;
    };

    const refreshFoundCount = async () => {
      if (!foundCountEl) return;
      try {
        const params = new URLSearchParams({ game: gameKey, day: sessionDay });
        const response = await fetch(`/api/dle-wins?${params.toString()}`, { cache: "no-store" });
        if (!response.ok) throw new Error("dle_wins_state_failed");
        const payload = await response.json();
        setFoundCount(Number.parseInt(payload.count || 0, 10) || 0);
      } catch {
        setFoundCount(Number.NaN);
      }
    };

    const sendWin = async (targetSlug, attempts, displayAfter) => {
      const voterId = getVoterId();
      if (!voterId) return;

      try {
        const response = await fetch("/api/dle-wins", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            game: gameKey,
            day: sessionDay,
            voterId,
            target: targetSlug,
            attempts
          })
        });
        const payload = await response.json().catch(() => ({}));
        const count = Number.parseInt(payload.count, 10);
        // Le compteur public ne doit pas dévoiler une victoire pendant l'animation.
        if (displayAfter) await displayAfter;
        if (Number.isFinite(count)) {
          setFoundCount(count);
        } else if (!response.ok) {
          await refreshFoundCount();
        }
      } catch {
        if (displayAfter) await displayAfter;
        await refreshFoundCount();
      }
    };

    return { getVoterId, setFoundCount, refreshFoundCount, sendWin };
  };

  const createStats = ({ prefix, statsVersion, bestLabel, getTargetSlug, getDayExtra, sessionDay = dayKey() }) => {
    const storageKey = () => `${prefix}:${sessionDay}`;
    const statsKey = () => `${prefix}:stats:${statsVersion}`;

    const defaultStats = () => ({
      days: {}
    });

    const loadStats = () => {
      try {
        const stats = JSON.parse(globalThis.KROSMOZ.safeStorage.getItem(statsKey()) || "null");
        if (!stats || typeof stats !== "object" || !stats.days || typeof stats.days !== "object") {
          return defaultStats();
        }
        return stats;
      } catch {
        globalThis.KROSMOZ.safeStorage.removeItem(statsKey());
        return defaultStats();
      }
    };

    const saveStats = (stats) => {
      globalThis.KROSMOZ.safeStorage.setItem(statsKey(), JSON.stringify(stats));
    };

    const recordPlayed = () => {
      const stats = loadStats();
      const key = sessionDay;
      stats.days[key] = {
        ...(stats.days[key] || {}),
        played: true,
        target: getTargetSlug() || "",
        ...(getDayExtra ? getDayExtra() : {})
      };
      saveStats(stats);
    };

    const recordWin = (attempts) => {
      const stats = loadStats();
      const key = sessionDay;
      const current = stats.days[key] || {};
      stats.days[key] = {
        ...current,
        played: true,
        won: true,
        attempts,
        target: getTargetSlug() || current.target || "",
        ...(getDayExtra ? getDayExtra() : {})
      };
      saveStats(stats);
      return stats;
    };

    const computedStats = (stats = loadStats()) => {
      const days = Object.entries(stats.days || {});
      const played = days.filter(([, day]) => day?.played).length;
      const wins = days
        .filter(([, day]) => day?.won && Number.isFinite(day.attempts))
        .map(([key, day]) => ({ key, attempts: day.attempts || 0 }));
      const won = wins.length;
      const best = wins.length ? Math.min(...wins.map((win) => win.attempts)) : 0;
      const average = wins.length
        ? wins.reduce((total, win) => total + win.attempts, 0) / wins.length
        : 0;

      let streak = 0;
      let cursor = sessionDay;
      while (stats.days?.[cursor]?.won) {
        streak += 1;
        cursor = previousDayKey(cursor);
      }

      return { played, won, best, average, streak };
    };

    const winStatsValues = (stats) => [
      ["Série actuelle", stats.streak],
      [bestLabel, stats.best ? `${stats.best}` : "-"],
      ["Moyenne", stats.average ? stats.average.toFixed(1).replace(".", ",") : "-"],
      ["Parties jouées", stats.played],
      ["Parties gagnées", stats.won]
    ];

    const renderStatsList = (container, stats) => {
      if (!container) return;

      container.innerHTML = "";
      for (const [label, value] of winStatsValues(stats)) {
        const item = document.createElement("div");
        const term = document.createElement("dt");
        const description = document.createElement("dd");
        term.textContent = label;
        description.textContent = value;
        item.append(term, description);
        container.append(item);
      }
    };

    return {
      storageKey,
      statsKey,
      defaultStats,
      loadStats,
      saveStats,
      recordPlayed,
      recordWin,
      computedStats,
      winStatsValues,
      renderStatsList
    };
  };

  const canvas = {
    loadShareImage: (src) => new Promise((resolve, reject) => {
      const image = new Image();
      image.decoding = "async";
      image.onload = () => resolve(image);
      image.onerror = reject;
      image.src = src;
    }),

    roundedPath(context, x, y, width, height, radius) {
      const r = Math.min(radius, width / 2, height / 2);
      context.beginPath();
      context.moveTo(x + r, y);
      context.lineTo(x + width - r, y);
      context.quadraticCurveTo(x + width, y, x + width, y + r);
      context.lineTo(x + width, y + height - r);
      context.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
      context.lineTo(x + r, y + height);
      context.quadraticCurveTo(x, y + height, x, y + height - r);
      context.lineTo(x, y + r);
      context.quadraticCurveTo(x, y, x + r, y);
      context.closePath();
    },

    drawCoverImage(context, image, x, y, width, height) {
      const scale = Math.max(width / image.naturalWidth, height / image.naturalHeight);
      const drawWidth = image.naturalWidth * scale;
      const drawHeight = image.naturalHeight * scale;
      context.drawImage(image, x + (width - drawWidth) / 2, y + (height - drawHeight) / 2, drawWidth, drawHeight);
    },

    fitCanvasFont(context, text, maxWidth, initialSize, minSize, family) {
      let size = initialSize;
      while (size >= minSize) {
        context.font = `700 ${size}px ${family}`;
        if (context.measureText(text).width <= maxWidth) return size;
        size -= 2;
      }
      return minSize;
    },

    getCanvasTextLines(context, text, maxWidth, maxLines = 2, fallback = "Inconnu") {
      const words = String(text || "").split(/\s+/).filter(Boolean);
      const lines = [];
      let currentLine = "";

      for (const word of words) {
        const nextLine = currentLine ? `${currentLine} ${word}` : word;
        if (context.measureText(nextLine).width <= maxWidth) {
          currentLine = nextLine;
        } else {
          if (currentLine) lines.push(currentLine);
          currentLine = word;
        }

        if (lines.length === maxLines) break;
      }

      if (currentLine && lines.length < maxLines) lines.push(currentLine);
      return lines.length ? lines : [fallback];
    },

    drawCanvasTextLines(context, lines, x, y, lineHeight) {
      lines.forEach((line, index) => {
        context.fillText(line, x, y + index * lineHeight);
      });
    }
  };

  const challengeNumber = (key, firstDay = "2026-08-22") => {
    const parse = (value) => {
      const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(value || ""));
      if (!match) return null;
      return Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
    };
    const current = parse(key);
    const start = parse(firstDay);
    if (current === null || start === null) return 1;
    return Math.max(1, Math.floor((current - start) / 86400000) + 1);
  };

  const dialogStack = [];
  const inertState = new Map();
  const syncDialogBackground = () => {
    for (const [element, inert] of inertState) element.inert = inert;
    inertState.clear();
    let branch = dialogStack.at(-1)?.wrapper;
    while (branch && branch !== document.body) {
      for (const sibling of branch.parentElement?.children || []) {
        if (sibling === branch) continue;
        inertState.set(sibling, sibling.inert);
        sibling.inert = true;
      }
      branch = branch.parentElement;
    }
  };
  const dialogControls = (element) => [...element.querySelectorAll('a[href], button, input, select, textarea, audio[controls], [tabindex], [contenteditable="true"]')]
    .filter((item) => item.tabIndex >= 0 && !item.matches(":disabled") && !item.closest("[hidden], [inert]") && item.getClientRects().length);
  const focusDialog = (entry) => {
    const target = dialogControls(entry.element)[0];
    if (target) target.focus();
    else {
      entry.element.setAttribute("tabindex", "-1");
      entry.element.focus();
    }
  };
  const handleDialogKey = (event) => {
    const entry = dialogStack.at(-1);
    if (!entry) return;
    if (event.key === "Escape") {
      event.preventDefault();
      event.stopImmediatePropagation();
      entry.close();
    } else if (event.key === "Tab") {
      const controls = dialogControls(entry.element);
      const index = controls.indexOf(document.activeElement);
      if (!controls.length || index < 0 || (event.shiftKey ? index === 0 : index === controls.length - 1)) {
        event.preventDefault();
        if (controls.length) controls[event.shiftKey ? controls.length - 1 : 0].focus();
        else focusDialog(entry);
      }
    }
  };
  const containDialogFocus = (event) => {
    const entry = dialogStack.at(-1);
    if (entry && !entry.element.contains(event.target)) focusDialog(entry);
  };
  const createDialog = (wrapper, bodyClass, onClose) => {
    let entry;
    const close = () => {
      if (!entry) return;
      const index = dialogStack.indexOf(entry);
      const wasTop = index === dialogStack.length - 1;
      dialogStack.splice(index, 1);
      wrapper.hidden = true;
      document.body.classList.remove(bodyClass);
      syncDialogBackground();
      if (entry.tabindex === null) entry.element.removeAttribute("tabindex");
      else entry.element.setAttribute("tabindex", entry.tabindex);
      const previous = entry.previous;
      entry = null;
      if (!dialogStack.length) {
        document.removeEventListener("keydown", handleDialogKey, true);
        document.removeEventListener("focusin", containDialogFocus, true);
      }
      if (wasTop) {
        if (previous?.isConnected && !previous.closest("[hidden], [inert]") && !previous.matches(":disabled")) previous.focus();
        else if (dialogStack.length) focusDialog(dialogStack.at(-1));
      }
      onClose?.();
    };
    const open = () => {
      if (!wrapper || entry) return;
      const element = wrapper.querySelector('[role="dialog"]') || wrapper;
      entry = { wrapper, element, previous: document.activeElement, tabindex: element.getAttribute("tabindex"), close };
      wrapper.hidden = false;
      document.body.classList.add(bodyClass);
      dialogStack.push(entry);
      syncDialogBackground();
      document.addEventListener("keydown", handleDialogKey, true);
      document.addEventListener("focusin", containDialogFocus, true);
      focusDialog(entry);
    };
    return { open, close };
  };

  const createShareModal = ({ createShareCard, shareText, downloadName, shareImageOnly = false, elements }) => {
    const {
      shareModal,
      shareModalStatus,
      generatedShareImage,
      shareStatus,
      downloadShareCardButton,
      copyShareTextButton,
      nativeShareButton,
      closeShareButtons
    } = elements;
    let generatedShareBlob = null;
    let generatedShareUrl = "";
    const dialog = createDialog(shareModal, "dle-share-modal-open");

    const setStatus = (message) => {
      if (shareStatus) shareStatus.textContent = message;
      if (shareModalStatus) shareModalStatus.textContent = message;
    };

    const reset = () => {
      if (generatedShareUrl) {
        URL.revokeObjectURL(generatedShareUrl);
        generatedShareImage?.removeAttribute("src");
      }
      generatedShareBlob = null;
      generatedShareUrl = "";
    };

    const ensureShareCard = async () => {
      if (generatedShareBlob && generatedShareUrl) return generatedShareBlob;
      setStatus("Création de la fiche...");

      try {
        generatedShareBlob = await createShareCard();
        if (!generatedShareBlob) throw new Error("empty_share_card");
        generatedShareUrl = URL.createObjectURL(generatedShareBlob);
        if (generatedShareImage) generatedShareImage.src = generatedShareUrl;
        setStatus("Fiche prête.");
        return generatedShareBlob;
      } catch {
        setStatus("La fiche n’a pas pu être générée.");
        return null;
      }
    };

    const openShareModal = async () => {
      if (!shareModal) return;
      dialog.open();
      if (generatedShareBlob && generatedShareUrl) {
        setStatus("Fiche prête.");
        return;
      }
      await ensureShareCard();
    };

    const closeShareModal = () => {
      if (!shareModal) return;
      dialog.close();
    };

    const downloadShareCard = () => {
      if (!generatedShareBlob) return;
      const url = URL.createObjectURL(generatedShareBlob);
      const link = document.createElement("a");
      link.href = url;
      link.download = downloadName();
      link.click();
      URL.revokeObjectURL(url);
    };

    const copyShareText = async () => {
      try {
        const text = shareText();
        if (navigator.clipboard) {
          await navigator.clipboard.writeText(text);
        } else {
          const textarea = document.createElement("textarea");
          textarea.value = text;
          textarea.setAttribute("readonly", "");
          textarea.style.position = "fixed";
          textarea.style.top = "-999px";
          (shareModal && !shareModal.hidden ? shareModal.querySelector('[role="dialog"]') || shareModal : document.body).append(textarea);
          textarea.select();
          document.execCommand("copy");
          textarea.remove();
        }
        setStatus("Résultat copié.");
        return true;
      } catch {
        setStatus("Impossible de copier le résultat.");
        return false;
      }
    };

    const nativeShare = async () => {
      const blob = await ensureShareCard();

      if (shareImageOnly) {
        if (blob && navigator.clipboard?.write && typeof ClipboardItem === "function") {
          try {
            await navigator.clipboard.write([
              new ClipboardItem({ [blob.type || "image/png"]: blob })
            ]);
            setStatus("Image copiée !");
            return true;
          } catch {
            setStatus("Impossible de copier l'image.");
            return false;
          }
        }

        setStatus("La copie d'image n'est pas disponible sur ce navigateur.");
        return false;
      }

      if (navigator.share) {
        const text = shareText();
        if (blob && typeof File === "function") {
          const file = new File([blob], downloadName(), { type: blob.type || "image/png" });
          const imageShareData = {
            title: "Krosmozdle",
            text,
            files: [file]
          };

          if (!navigator.canShare || navigator.canShare(imageShareData)) {
            try {
              await navigator.share(imageShareData);
              setStatus("Image partagée.");
              return true;
            } catch (error) {
              if (error?.name === "AbortError") return false;
            }
          }
        }

        try {
          await navigator.share({ text });
          setStatus("Résultat partagé.");
          return true;
        } catch (error) {
          if (error?.name === "AbortError") return false;
        }
      }
      return copyShareText();
    };

    const bind = () => {
      closeShareButtons.forEach((button) => button.addEventListener("click", closeShareModal));
      downloadShareCardButton?.addEventListener("click", async () => {
        const blob = await ensureShareCard();
        if (blob) {
          downloadShareCard();
          setStatus("Fiche téléchargée.");
        }
      });
      copyShareTextButton?.addEventListener("click", copyShareText);
      nativeShareButton?.addEventListener("click", nativeShare);
      document.addEventListener("keydown", (event) => {
        if (event.key === "Escape" && shareModal && !shareModal.hidden) {
          closeShareModal();
        }
      });
    };

    return {
      reset,
      ensureShareCard,
      openShareModal,
      closeShareModal,
      downloadShareCard,
      copyShareText,
      nativeShare,
      bind
    };
  };

  const createWinModal = ({ winModal, winClose, winCloseButtons, countdown, share, onClose }) => {
    const dialog = createDialog(winModal, "dle-modal-open", () => {
      countdown?.stop();
      onClose?.();
    });
    const closeButtons =
      winCloseButtons && winCloseButtons.length ? [...winCloseButtons] : [winClose].filter(Boolean);

    const show = (fill) => {
      if (!winModal) return;
      share?.reset();
      fill();
      dialog.open();
    };

    const close = () => {
      if (!winModal) return;
      dialog.close();
    };

    const bind = () => {
      closeButtons.forEach(button => button.addEventListener("click", close));
      winModal?.addEventListener("click", (event) => {
        if (event.target.classList.contains("dle-win-backdrop")) {
          close();
        }
      });
      document.addEventListener("keydown", (event) => {
        if (event.key === "Escape" && winModal && !winModal.hidden) {
          close();
        }
      });
    };

    return { show, close, bind };
  };

  window.KROSMOZ.dleEngine = {
    normalize,
    matchesCharacterSearch,
    resolveCharacterInput,
    portraitForCharacter,
    classic,
    nextParisMidnight,
    formatCountdown,
    characterIndexForDay,
    simpleDayIndex,
    selectDailyItem,
    challengeNumber,
    createCountdown,
    createWins,
    createStats,
    createShareModal,
    createWinModal,
    createDialog,
    canvas
  };
})();
