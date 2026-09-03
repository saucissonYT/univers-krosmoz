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

  const nextParisMidnight = () => {
    const currentKey = dayKey();
    let candidate = new Date(Date.now() + 30_000);

    while (dayKey(candidate) === currentKey) {
      candidate = new Date(candidate.getTime() + 30_000);
    }

    let low = new Date(candidate.getTime() - 30_000);
    let high = candidate;

    while (high.getTime() - low.getTime() > 1000) {
      const middle = new Date((low.getTime() + high.getTime()) / 2);
      if (dayKey(middle) === currentKey) {
        low = middle;
      } else {
        high = middle;
      }
    }

    return high;
  };

  const formatCountdown = (milliseconds) => {
    const totalSeconds = Math.max(0, Math.ceil(milliseconds / 1000));
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;
    return `${hours} h ${String(minutes).padStart(2, "0")} min ${String(seconds).padStart(2, "0")} s`;
  };

  const createCountdown = (element) => {
    let timer = 0;

    const update = () => {
      if (!element) return;
      element.textContent = formatCountdown(nextParisMidnight().getTime() - Date.now());
    };

    const start = () => {
      update();
      window.clearInterval(timer);
      timer = window.setInterval(update, 1000);
    };

    const stop = () => window.clearInterval(timer);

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

  const selectDailyItem = (pool, key, options = {}) => {
    const items = Array.isArray(pool) ? pool.filter(Boolean) : [];
    if (!items.length) return null;
    if (items.length <= 1) return items[0];

    const {
      namespace = "dle",
      minGapDays = 10,
      getId = (item) => item?.id || item?.slug || item?.characterSlug || ""
    } = options;
    const safeGap = Math.max(0, Number.parseInt(minGapDays, 10) || 0);
    const itemId = (item) => String(getId(item) || "").trim();
    const previousKeys = [];
    let cursor = key;
    for (let offset = 0; offset < safeGap; offset += 1) {
      cursor = previousDayKey(cursor);
      previousKeys.unshift(cursor);
    }

    const recentIds = [];
    const chooseForKey = (selectionKey) => {
      const blocked = new Set(safeGap ? recentIds.slice(-safeGap) : []);
      const start = baseDailyIndex(selectionKey, items.length, namespace);
      const step = selectionStep(items.length, `${namespace}:${selectionKey}:walk`);

      for (let offset = 0; offset < items.length; offset += 1) {
        const candidate = items[(start + offset * step) % items.length];
        const candidateId = itemId(candidate);
        if (!candidateId || !blocked.has(candidateId)) {
          return candidate;
        }
      }

      return items[start];
    };

    for (const previousKey of previousKeys) {
      const previous = chooseForKey(previousKey);
      const previousId = itemId(previous);
      if (previousId) recentIds.push(previousId);
    }

    return chooseForKey(key);
  };

  const createWins = ({ gameKey, foundCountEl, voterKey }) => {
    const getVoterId = () => {
      try {
        const existing = localStorage.getItem(voterKey);
        if (existing) return existing;

        const generated = window.crypto && typeof window.crypto.randomUUID === "function"
          ? window.crypto.randomUUID()
          : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}-${Math.random().toString(36).slice(2)}`;
        localStorage.setItem(voterKey, generated);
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
      foundCountEl.textContent = `${formattedCount} personnes ont déjà trouvé aujourd'hui !`;
    };

    const refreshFoundCount = async () => {
      if (!foundCountEl) return;
      try {
        const params = new URLSearchParams({ game: gameKey });
        const response = await fetch(`/api/dle-wins?${params.toString()}`, { cache: "no-store" });
        if (!response.ok) throw new Error("dle_wins_state_failed");
        const payload = await response.json();
        setFoundCount(Number.parseInt(payload.count || 0, 10) || 0);
      } catch {
        setFoundCount(Number.NaN);
      }
    };

    const sendWin = async (targetSlug, attempts) => {
      const voterId = getVoterId();
      if (!voterId) return;

      try {
        const response = await fetch("/api/dle-wins", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            game: gameKey,
            voterId,
            target: targetSlug,
            attempts
          })
        });
        const payload = await response.json().catch(() => ({}));
        const count = Number.parseInt(payload.count, 10);
        if (Number.isFinite(count)) {
          setFoundCount(count);
        } else if (!response.ok) {
          await refreshFoundCount();
        }
      } catch {
        await refreshFoundCount();
      }
    };

    return { getVoterId, setFoundCount, refreshFoundCount, sendWin };
  };

  const createStats = ({ prefix, statsVersion, bestLabel, getTargetSlug, getDayExtra }) => {
    const storageKey = () => `${prefix}:${dayKey()}`;
    const statsKey = () => `${prefix}:stats:${statsVersion}`;

    const defaultStats = () => ({
      days: {}
    });

    const loadStats = () => {
      try {
        const stats = JSON.parse(localStorage.getItem(statsKey()) || "null");
        if (!stats || typeof stats !== "object" || !stats.days || typeof stats.days !== "object") {
          return defaultStats();
        }
        return stats;
      } catch {
        localStorage.removeItem(statsKey());
        return defaultStats();
      }
    };

    const saveStats = (stats) => {
      localStorage.setItem(statsKey(), JSON.stringify(stats));
    };

    const recordPlayed = () => {
      const stats = loadStats();
      const key = dayKey();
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
      const key = dayKey();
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
      let cursor = dayKey();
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

    const setStatus = (message) => {
      if (shareStatus) shareStatus.textContent = message;
      if (shareModalStatus) shareModalStatus.textContent = message;
    };

    const reset = () => {
      if (generatedShareUrl) {
        URL.revokeObjectURL(generatedShareUrl);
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
      shareModal.hidden = false;
      document.body.classList.add("dle-share-modal-open");
      setStatus("Création de la fiche...");
      await ensureShareCard();
      shareModal.querySelector("button")?.focus();
    };

    const closeShareModal = () => {
      if (!shareModal) return;
      shareModal.hidden = true;
      document.body.classList.remove("dle-share-modal-open");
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
          document.body.append(textarea);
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
      const text = shareText();
      const blob = await ensureShareCard();

      if (shareImageOnly) {
        if (blob && navigator.clipboard?.write && typeof ClipboardItem === "function") {
          try {
            await navigator.clipboard.write([
              new ClipboardItem({ [blob.type || "image/png"]: blob })
            ]);
            setStatus("Image copiée dans le presse-papier.");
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

  const createWinModal = ({ winModal, winClose, winCloseButtons, countdown, share }) => {
    let lastFocusedElement = null;
    const closeButtons =
      winCloseButtons && winCloseButtons.length ? [...winCloseButtons] : [winClose].filter(Boolean);

    const show = (fill) => {
      if (!winModal) return;
      share?.reset();
      fill();
      lastFocusedElement =
        document.activeElement instanceof HTMLElement
          ? document.activeElement
          : null;
      winModal.hidden = false;
      document.body.classList.add("dle-modal-open");
      closeButtons[0]?.focus();
    };

    const close = () => {
      if (!winModal) return;
      winModal.hidden = true;
      document.body.classList.remove("dle-modal-open");
      countdown?.stop();
      lastFocusedElement?.focus();
      lastFocusedElement = null;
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
    canvas
  };
})();
