/*
  Site développé par phomsay pour zaki.
  Contact Discord : @phomsay671.
  Dev web : phomsay. Admin : sauci.
  Recherche et édition : Zaki & B.
*/

(function () {
  window.KROSMOZ = window.KROSMOZ || {};

  // Moteur partagé du bestiaire et des artefacts : feuilletage, index "chasseur",
  // popup de fiche, recherche, filtres et bascule de mode, paramétrés par page.
  window.KROSMOZ.bestiaryEngine = (config) => {
    const cfg = {
      modeLabels: null,
      entryExtra: null,
      popup: {
        eras: null,
        panelTitle: () => "",
        fitSummary: false
      },
      search: {
        loadAllModes: false,
        field: "search",
        raceSafe: false,
        showFirstMatch: false,
        resultLabel: (count) => `${count}`
      },
      transition: {
        async: false,
        flipTarget: null,
        outDelay: 260,
        inDelay: 540
      },
      syncLayoutOnModeSwitch: false,
      syncUrlOnDetailSwitch: false,
      legalNoticeLift: false,
      ...config
    };

    const spread = document.querySelector("[data-bestiary-spread]");
    if (!spread) return;

    let pages = Array.from(spread.querySelectorAll("[data-bestiary-page]"));
    const initialPages = pages;
    const turnButtons = Array.from(spread.querySelectorAll("[data-bestiary-turn]"));
    const searchInputs = Array.from(document.querySelectorAll("[data-bestiary-search]"));
    const searchInput = searchInputs.find((input) => input.closest(".bestiary-book-search")) || searchInputs[0] || null;
    const filter = document.querySelector("[data-bestiary-filter]");
    const filterToggle = filter?.querySelector(".bestiary-filter-toggle");
    const filterLabel = filterToggle?.querySelector("strong");
    const filterMenu = filter?.querySelector(".bestiary-filter-menu");
    const filterCount = document.querySelector("[data-bestiary-filter-count]");
    const hunter = document.querySelector("[data-bestiary-hunter]");
    const hunterList = document.querySelector("[data-bestiary-hunter-list]");
    const tileImages = window.KROSMOZ.helpers.createImageLoader();
    const hunterDetail = document.querySelector("[data-bestiary-hunter-detail]");
    const hunterImage = document.querySelector("[data-bestiary-hunter-image]");
    const hunterNumber = document.querySelector("[data-bestiary-hunter-number]");
    const hunterTitle = document.querySelector("[data-bestiary-hunter-title]");
    const hunterKicker = document.querySelector("[data-bestiary-hunter-kicker]");
    const hunterNature = document.querySelector("[data-bestiary-hunter-nature]");
    const hunterSummary = document.querySelector("[data-bestiary-hunter-summary]");
    const hunterOpen = document.querySelector("[data-bestiary-hunter-open]");
    const hunterPrev = document.querySelector("[data-bestiary-hunter-prev]");
    const hunterNext = document.querySelector("[data-bestiary-hunter-next]");
    const hunterPageLabel = document.querySelector("[data-bestiary-hunter-page-label]");
    const hunterControls = hunterPageLabel?.closest(".bestiary-hunter-index-controls");
    const modeOptionLinks = Array.from(document.querySelectorAll(".bestiary-side-tab-link"));
    const parchmentUrl = "/assets/bestiaire/parcho-page-v1.webp?v=20260605-single";
    const hunterPageSize = 999;
    const mobileMedia = window.matchMedia("(max-width: 920px)");
    let spreadStart = 0;
    let focusedSide = "left";
    let selectedHunterIndex = 0;
    let hunterIndexPage = 0;
    let filteredEntries = null;
    let isModeSwitching = false;
    let searchRequestId = 0;

    const initialMode = cfg.getInitialMode(hunter);
    let selectedMode = initialMode;
    const collectionPath = new URL(document.baseURI).pathname;
    const collectionTitle = document.title;
    const canonical = document.querySelector('link[rel="canonical"]');
    const collectionCanonical = canonical?.href;
    const entryPath = (entry) => `${collectionPath}/${entry.urlSlug}`;
    let displayedUrl = "";

    const hunterClose = hunterDetail ? document.createElement("button") : null;
    if (hunterClose) {
      hunterClose.type = "button";
      hunterClose.className = "bestiary-hunter-close";
      hunterClose.setAttribute("aria-label", cfg.gridLabel);
      hunterClose.textContent = "Retour";
      hunterDetail.prepend(hunterClose);
    }

    const lockHunterTileScroll = () => {
      [
        hunterList,
        hunterList?.closest(".bestiary-hunter-list-page"),
        hunterList?.closest(".bestiary-hunter-book"),
        hunter,
        hunter?.closest(".bestiary-main")
      ].forEach((element) => {
        if (!element) return;
        element.style.setProperty("height", "auto", "important");
        element.style.setProperty("max-height", "none", "important");
        element.style.removeProperty("overflow");
        element.style.setProperty("overflow", "visible", "important");
        element.style.setProperty("overflow-x", "visible", "important");
        element.style.setProperty("overflow-y", "visible", "important");
        element.style.setProperty("scrollbar-width", "none", "important");
        element.style.setProperty("-ms-overflow-style", "none", "important");
      });
    };
    lockHunterTileScroll();

    pages.forEach((page) => {
      page.style.setProperty("--bestiary-parchment", `url("${parchmentUrl}")`);
    });

    const getMaxSpreadStart = () => Math.max(0, pages.length - 2);
    const clampSpreadStart = (index) => Math.min(Math.max(0, index), getMaxSpreadStart());

    const normalize = (value) => (value || "")
      .toString()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, " ")
      .trim();

    const getEntrySlug = (value) => normalize(value).replace(/\s+/g, "-");
    const isFallbackImage = (src) => /(?:^|[\\/])notfound\.png(?:[?#]|$)/i.test(String(src || ""));
    const isEditableTarget = (target) => {
      if (!(target instanceof Element)) return false;
      return Boolean(target.closest("input, textarea, select, [contenteditable]:not([contenteditable='false'])"));
    };

    const toRoman = window.KROSMOZ.helpers.toRoman;

    const splitSentences = window.KROSMOZ.helpers.splitSentences;

    const getOnePageParagraphs = (paragraphs) => {
      const candidateSentences = paragraphs
        .map((paragraph) => splitSentences(paragraph)[0])
        .filter(Boolean);

      if (!candidateSentences.length) return [];

      const selected = [];
      let totalLength = 0;
      const maxLength = 780;

      candidateSentences.forEach((sentence) => {
        if (selected.length >= 3) return;
        const nextLength = totalLength + sentence.length;
        if (selected.length < 2 || nextLength <= maxLength) {
          selected.push(sentence);
          totalLength = nextLength;
        }
      });

      if (selected.length < 2) {
        const extraSentence = splitSentences(paragraphs[0] || "")[1];
        if (extraSentence && totalLength + extraSentence.length <= maxLength) {
          selected.push(extraSentence);
        }
      }

      return selected.length <= 1 ? selected : [selected[0], selected.slice(1).join(" ")];
    };

    const getPopupParagraphs = (paragraphs) => {
      const sentences = [];
      for (const paragraph of paragraphs) {
        for (const sentence of splitSentences(paragraph)) {
          sentences.push(sentence);
          if (sentences.length >= 3) break;
        }
        if (sentences.length >= 3) break;
      }
      const excerpt = [];
      let length = 0;
      for (const sentence of sentences) {
        if (excerpt.length && length + sentence.length > 560) break;
        excerpt.push(sentence);
        length += sentence.length;
      }
      return excerpt.length ? [excerpt.join(" ")] : [];
    };

    const fitSummaryToBox = (container) => {
      if (!container) return;
      const paragraph = container.querySelector("p");
      if (!paragraph) return;
      let text = paragraph.textContent;
      let guard = 0;
      while (container.scrollHeight > container.clientHeight + 1 && guard < 40) {
        text = text.replace(/\s+\S*$/, "");
        paragraph.textContent = text;
        guard += 1;
      }
    };

    const modeEntries = new Map();

    const buildEntries = (pageNodes, mode = selectedMode) => {
      const builtEntries = pageNodes.map((page, index) => {
        const heading = page.querySelector("h2");
        const title = heading?.textContent?.trim() || `Fiche ${index + 1}`;
        const anchor = heading?.id || "";
        const slug = getEntrySlug(title);
        const kicker = page.querySelector(".bestiary-kicker")?.textContent?.trim() || "";
        const image = page.querySelector(".bestiary-illustration img");
        const paragraphs = Array.from(page.querySelectorAll(".bestiary-scroll p"))
          .map((paragraph) => paragraph.textContent?.trim())
          .filter(Boolean);
        return {
          index,
          page,
          title,
          kicker,
          number: "",
          imageSrc: image?.getAttribute("src") || "",
          imageAlt: image?.getAttribute("alt") || title,
          isFallbackImage: isFallbackImage(image?.getAttribute("src") || ""),
          paragraphs,
          compactParagraphs: getOnePageParagraphs(paragraphs),
          popupParagraphs: getPopupParagraphs(paragraphs),
          slug,
          anchor,
          // Les identifiants restent stables si le libellé ou l'ordre des fiches change.
          urlSlug: anchor.replace(/^item-/, "").replace(/-title$/, "") || slug,
          mode,
          titleSearch: normalize(title),
          search: normalize(`${title} ${kicker} ${page.textContent || ""}`),
          ...(cfg.entryExtra ? cfg.entryExtra({ page, image, mode, title, kicker }) : {})
        };
      }).sort((a, b) => a.title.localeCompare(b.title, "fr", { sensitivity: "base" }));

      builtEntries.forEach((entry, index) => {
        entry.index = index;
        entry.number = toRoman(index + 1);
        entry.page.querySelector(".bestiary-page-number")?.replaceChildren(document.createTextNode(entry.number));
      });

      return {
        entries: builtEntries,
        pages: builtEntries.map((entry) => entry.page)
      };
    };

    cfg.initialModeData(initialPages, initialMode).forEach(({ mode, pages: modePages }) => {
      modeEntries.set(mode, buildEntries(modePages, mode));
    });
    let entries = modeEntries.get(selectedMode).entries;
    pages = modeEntries.get(selectedMode).pages;

    const syncLayoutMode = () => {
      if (hunter) hunter.hidden = false;
      spread.hidden = true;
      spread.setAttribute("aria-hidden", "true");
      spread.setAttribute("inert", "");
      lockHunterTileScroll();
    };

    const loadModeData = async (mode) => {
      if (modeEntries.has(mode)) return modeEntries.get(mode);

      const template = document.querySelector(`[data-bestiary-mode-template="${mode}"]`);
      if (template) {
        const templatePages = Array.from(template.querySelectorAll("[data-bestiary-page]"));
        const built = buildEntries(templatePages, mode);
        modeEntries.set(mode, built);
        return built;
      }

      if (typeof cfg.modeUrl !== "function") {
        throw new Error(`Aucun template ou fallback réseau pour le mode ${mode}`);
      }

      const url = cfg.modeUrl(mode);
      const response = await fetch(url, { credentials: "same-origin" });
      if (!response.ok) throw new Error(`Impossible de charger ${url}`);

      const html = await response.text();
      const doc = new DOMParser().parseFromString(html, "text/html");
      const remotePages = Array.from(doc.querySelectorAll("[data-bestiary-page]"));
      const built = buildEntries(remotePages, mode);
      modeEntries.set(mode, built);
      return built;
    };

    const syncUrl = (path, hash = "", push = false) => {
      const nextUrl = `${path}${window.location.search}${hash}`;
      if (push) {
        window.history.pushState({ bestiaryPopup: true }, "", nextUrl);
      } else if (nextUrl !== window.location.pathname + window.location.search + window.location.hash) {
        window.history.replaceState(window.history.state, "", nextUrl);
      }
      displayedUrl = window.location.href;
    };

    const syncModeUrl = (mode) => syncUrl(collectionPath, cfg.urlHash(mode));

    const setActiveModeTab = () => {
      hunter?.setAttribute("data-bestiary-mode", selectedMode);
      modeOptionLinks.forEach((link) => {
        const mode = cfg.getModeFromLink(link);
        const isActive = mode === selectedMode;
        link.classList.toggle("is-active", isActive);
        link.setAttribute("aria-current", isActive ? "page" : "false");
      });
    };

    const applyRandomModeTabImage = (mode) => {
      const modeData = modeEntries.get(mode);
      if (!modeData?.entries?.length) return;

      const tab = modeOptionLinks.find((link) => cfg.getModeFromLink(link) === mode);
      const imageLayer = tab?.querySelector(".bestiary-side-tab-image");
      if (!imageLayer) return;

      const tileEntries = modeData.entries.filter((entry) => !entry.isFallbackImage);
      if (!tileEntries.length) return;
      const randomEntry = tileEntries[Math.floor(Math.random() * tileEntries.length)];
      imageLayer.style.setProperty("--bestiary-tab-image", `url("${randomEntry.thumbnailSrc || randomEntry.imageSrc}")`);
    };

    const applyRandomModeTabImages = () => {
      modeOptionLinks.forEach((link) => {
        applyRandomModeTabImage(cfg.getModeFromLink(link));
      });
    };

    const applyModeEntries = (mode, options = {}) => {
      const modeData = modeEntries.get(mode);
      if (!modeData) return;

      selectedMode = mode;
      entries = modeData.entries;
      pages = modeData.pages;
      spreadStart = 0;
      focusedSide = "left";
      hunterIndexPage = 0;
      if (cfg.modeLabels) {
        const labels = cfg.modeLabels[selectedMode];
        if (hunterList) hunterList.setAttribute("aria-label", labels.list);
        if (hunterPrev) hunterPrev.setAttribute("aria-label", labels.previous);
        if (hunterNext) hunterNext.setAttribute("aria-label", labels.next);
      }
      setActiveModeTab();
      if (!options.preserveFilterState) {
        resetFilterState();
      }
      populateFilterMenu();
      renderSpread();
      if (!options.light) {
        renderHunterPage();
        updateHunterDetail(0);
        closeHunterDetail();
        if (cfg.syncLayoutOnModeSwitch) syncLayoutMode();
      }
      if (options.syncUrl) syncModeUrl(mode);
      return true;
    };

    const setActiveHunterItem = (index, mode = selectedMode) => {
      hunterList?.querySelectorAll(".bestiary-hunter-item").forEach((item) => {
        const isActive = Number(item.dataset.index) === index && (item.dataset.mode || selectedMode) === mode;
        item.classList.toggle("active", isActive);
        item.setAttribute("aria-current", String(isActive));
      });
    };

    // Le catalogue conserve les entrées sans image pour qu'elles restent consultables ;
    // le style de tuile réduit leur placeholder sans modifier la fiche détaillée.
    const getVisibleEntries = () => filteredEntries || entries;

    const getHunterPageCount = () => Math.max(1, Math.ceil(getVisibleEntries().length / hunterPageSize));

    const updateHunterControls = () => {
      const pageCount = getHunterPageCount();
      if (hunterControls) hunterControls.hidden = pageCount <= 1;
      if (hunterPageLabel) hunterPageLabel.textContent = `${hunterIndexPage + 1} / ${pageCount}`;
      if (hunterPrev) hunterPrev.disabled = hunterIndexPage === 0;
      if (hunterNext) hunterNext.disabled = hunterIndexPage >= pageCount - 1;
    };

    let staggerFrame = 0;
    const applyHunterStagger = () => {
      if (!hunterList) return;
      cancelAnimationFrame(staggerFrame);
      staggerFrame = requestAnimationFrame(() => {
        const listPage = hunterList.closest(".bestiary-hunter-list-page");
        const legalNotice = cfg.legalNoticeLift ? document.querySelector(".krosmoz-legal-notice") : null;
        const items = Array.from(hunterList.querySelectorAll(".bestiary-hunter-item"));
        lockHunterTileScroll();
        hunterList.style.removeProperty("margin-bottom");
        listPage?.style.removeProperty("margin-bottom");
        legalNotice?.style.removeProperty("margin-top");
        items.forEach((item) => {
          item.classList.remove("is-staggered-row");
          item.style.removeProperty("--tile-row-y");
          item.style.removeProperty("--tile-row-x");
          item.style.removeProperty("--tile-grid-column");
          item.style.removeProperty("--tile-grid-row");
          delete item.dataset.staggerRow;
        });
        if (filteredEntries !== null) {
          return;
        }
        if (!mobileMedia.matches) {
          items.forEach((item, index) => {
            const cycleIndex = index % 15;
            const cycleRow = Math.floor(index / 15) * 2;
            const isIndentedRow = cycleIndex >= 8;
            const rowIndex = cycleRow + (isIndentedRow ? 2 : 1);
            const columnIndex = isIndentedRow ? (cycleIndex - 8) * 2 + 2 : cycleIndex * 2 + 1;

            item.style.setProperty("--tile-grid-column", `${columnIndex} / span 2`);
            item.style.setProperty("--tile-grid-row", String(rowIndex));
            item.style.setProperty("--tile-row-x", "0px");
          });
          return;
        }
        if (items.length < 2) return;

        let currentTop = null;
        let rowIndex = -1;
        const rowPull = 44;
        const rowCounts = [];
        items.forEach((item) => {
          const top = item.offsetTop;
          if (currentTop === null || Math.abs(top - currentTop) > 4) {
            currentTop = top;
            rowIndex += 1;
            rowCounts[rowIndex] = 0;
          }
          rowCounts[rowIndex] += 1;
          item.dataset.staggerRow = String(rowIndex);
          item.style.setProperty("--tile-row-y", `${rowIndex * -rowPull}px`);
        });

        if ((rowCounts[0] || 0) <= 1) return;
        items.forEach((item) => {
          const row = Number(item.dataset.staggerRow || 0);
          item.classList.toggle("is-staggered-row", row % 2 === 1);
        });

        if (!cfg.legalNoticeLift) return;

        const listRect = hunterList.getBoundingClientRect();
        const lastVisualBottom = items.reduce((bottom, item) => {
          return Math.max(bottom, item.getBoundingClientRect().bottom);
        }, listRect.top);
        const visualGap = Math.max(0, Math.ceil(listRect.bottom - lastVisualBottom));
        if (visualGap) {
          hunterList.style.marginBottom = `-${visualGap}px`;
          listPage?.style.setProperty("margin-bottom", `-${visualGap}px`);
        }

        requestAnimationFrame(() => {
          const refreshedLegalNotice = document.querySelector(".krosmoz-legal-notice");
          if (!refreshedLegalNotice) return;

          const refreshedLastVisualBottom = items.reduce((bottom, item) => {
            return Math.max(bottom, item.getBoundingClientRect().bottom);
          }, hunterList.getBoundingClientRect().top);
          const legalTop = refreshedLegalNotice.getBoundingClientRect().top;
          const desiredGap = 18;
          const legalLift = Math.max(0, Math.ceil(legalTop - refreshedLastVisualBottom - desiredGap));

          if (legalLift) {
            refreshedLegalNotice.style.setProperty("margin-top", `-${legalLift}px`, "important");
          }
        });
      });
    };

    const renderHunterPage = (nextSelectedIndex) => {
      if (!hunterList) return;

      document.body.classList.toggle("is-bestiary-searching", filteredEntries !== null);
      const pageCount = getHunterPageCount();
      hunterIndexPage = Math.min(Math.max(0, hunterIndexPage), pageCount - 1);
      const start = hunterIndexPage * hunterPageSize;
      const visibleEntries = getVisibleEntries().slice(start, start + hunterPageSize);

      tileImages.clear();
      hunterList.replaceChildren();
      visibleEntries.forEach((entry, position) => {
        const item = document.createElement("a");
        item.className = "bestiary-hunter-item";
        item.href = entryPath(entry);
        item.setAttribute("aria-haspopup", "dialog");
        item.dataset.index = String(entry.index);
        item.dataset.mode = entry.mode || selectedMode;

        const frame = document.createElement("span");
        frame.className = "bestiary-hunter-tile-frame";
        frame.setAttribute("aria-hidden", "true");

        const fill = document.createElement("span");
        fill.className = "bestiary-hunter-tile-fill";
        fill.setAttribute("aria-hidden", "true");

        const medallion = document.createElement("span");
        medallion.className = "bestiary-hunter-medallion";
        medallion.dataset.creature = entry.slug;

        const image = document.createElement("img");
        if (entry.isFallbackImage) image.classList.add("is-not-found");
        image.alt = "";
        image.decoding = "async";
        image.addEventListener("error", function handleImageError() {
          if (entry.thumbnailSrc && image.getAttribute("src") === entry.thumbnailSrc) {
            image.src = entry.imageSrc;
            return;
          }
          image.removeEventListener("error", handleImageError);
          image.classList.add("is-not-found");
          image.src = "/assets/artefacts/notfound.webp";
        });
        tileImages.load(image, entry.thumbnailSrc || entry.imageSrc, position < 6);
        medallion.appendChild(image);

        const copy = document.createElement("span");
        copy.className = "bestiary-hunter-item-copy";

        const title = document.createElement("strong");
        title.textContent = entry.title;

        const leader = document.createElement("span");
        leader.className = "bestiary-hunter-leader";
        leader.setAttribute("aria-hidden", "true");

        const pageNumber = document.createElement("span");
        pageNumber.className = "bestiary-hunter-page-number";
        pageNumber.textContent = entry.number;

        copy.append(title, leader, pageNumber);
        item.append(frame, fill, medallion, copy);
        hunterList.appendChild(item);
      });

      updateHunterControls();
      applyHunterStagger();

      if (typeof nextSelectedIndex === "number") {
        const selectedEntry = getVisibleEntries().find((entry) => entry.index === nextSelectedIndex) || entries[nextSelectedIndex];
        setActiveHunterItem(nextSelectedIndex, selectedEntry?.mode || selectedMode);
      }
    };

    const closeHunterDetail = () => {
      hunter?.classList.remove("is-detail-open");
      if (hunterDetail) hunterDetail.hidden = true;
    };

    const popup = document.querySelector("[data-bestiary-hunter-popup]");
    const popupImage = document.querySelector("[data-bestiary-hunter-popup-image]");
    const popupEras = document.querySelector("[data-bestiary-hunter-popup-eras]");
    const popupKicker = document.querySelector("[data-bestiary-hunter-popup-kicker]");
    const popupTitle = document.querySelector("[data-bestiary-hunter-popup-title]");
    const popupSummary = document.querySelector("[data-bestiary-hunter-popup-summary]");
    const popupBackdrop = document.querySelector("[data-bestiary-hunter-popup-backdrop]");
    const popupPrev = document.querySelector("[data-bestiary-hunter-popup-prev]");
    const popupNext = document.querySelector("[data-bestiary-hunter-popup-next]");
    const popupLocation = document.querySelector("[data-bestiary-hunter-popup-location]");
    const popupEraText = document.querySelector("[data-bestiary-hunter-popup-era-text]");
    const popupNature = document.querySelector("[data-bestiary-hunter-popup-nature]");
    const popupCategory = document.querySelector("[data-bestiary-hunter-popup-category]");
    const popupPanelTitle = document.querySelector("[data-bestiary-hunter-popup-panel-title]");
    const popupCloseButtons = Array.from(document.querySelectorAll("button[data-bestiary-hunter-popup-close]"));
    const popupCard = popup?.querySelector(".bestiary-hunter-popup-card");
    const popupVarieties = document.querySelector("[data-bestiary-hunter-popup-varieties]");
    const popupVarietiesOpen = document.querySelector("[data-bestiary-hunter-popup-varieties-open]");
    const popupVarietiesBack = popupVarieties?.querySelector("[data-bestiary-varieties-back]");
    const popupVarietiesTitle = popupVarieties?.querySelector("[data-bestiary-varieties-title]");
    const popupVarietiesGrid = popupVarieties?.querySelector("[data-bestiary-varieties-grid]");
    let currentVarieties = null;
    let focusedElementBeforePopup = null;
    const popupBackgroundInertState = new Map();

    const getPopupBackgroundElements = () => [
      document.querySelector("header[data-site-header]"),
      document.querySelector(".bestiary-filter-band"),
      document.querySelector(".bestiary-main"),
      document.querySelector(".krosmoz-legal-notice")
    ].filter(Boolean);

    const setPopupBackgroundInert = (isInert) => {
      if (isInert) {
        getPopupBackgroundElements().forEach((element) => {
          if (!popupBackgroundInertState.has(element)) {
            popupBackgroundInertState.set(element, element.hasAttribute("inert"));
          }
          element.setAttribute("inert", "");
        });
        return;
      }

      popupBackgroundInertState.forEach((hadInert, element) => {
        if (!hadInert) element.removeAttribute("inert");
      });
      popupBackgroundInertState.clear();
    };

    const getPopupFocusableElements = () => {
      if (!popup) return [];
      return Array.from(popup.querySelectorAll([
        "a[href]",
        "button:not([disabled])",
        "input:not([disabled])",
        "select:not([disabled])",
        "textarea:not([disabled])",
        "[tabindex]:not([tabindex='-1'])"
      ].join(","))).filter((element) => {
        return !element.hidden
          && element.offsetParent !== null
          && !element.closest("[hidden], [aria-hidden='true']");
      });
    };

    const focusPopupStart = () => {
      const closeButton = popupCloseButtons.find((button) => !button.disabled && button.offsetParent !== null);
      const firstFocusable = closeButton || getPopupFocusableElements()[0];
      firstFocusable?.focus({ preventScroll: true });
    };

    const trapPopupFocus = (event) => {
      if (popup?.hidden || event.key !== "Tab") return;
      const focusableElements = getPopupFocusableElements();
      if (!focusableElements.length) {
        event.preventDefault();
        return;
      }

      const firstElement = focusableElements[0];
      const lastElement = focusableElements[focusableElements.length - 1];
      const activeElement = document.activeElement;

      if (!focusableElements.includes(activeElement)) {
        event.preventDefault();
        firstElement.focus({ preventScroll: true });
        return;
      }

      if (event.shiftKey && activeElement === firstElement) {
        event.preventDefault();
        lastElement.focus({ preventScroll: true });
      } else if (!event.shiftKey && activeElement === lastElement) {
        event.preventDefault();
        firstElement.focus({ preventScroll: true });
      }
    };

    const closeVarietiesView = (options = {}) => {
      if (!popupVarieties || !popupCard) return;
      popupVarieties.hidden = true;
      popupVarieties.setAttribute("aria-hidden", "true");
      popupCard.classList.remove("is-varieties-open");
      if (options.restoreFocus) popupVarietiesOpen?.focus({ preventScroll: true });
    };

    const openVarietiesView = (selectedName = "") => {
      if (!popupVarieties || !popupCard || !currentVarieties) return;
      if (popupVarietiesTitle) popupVarietiesTitle.textContent = currentVarieties.title;
      let selectedItem = null;
      if (popupVarietiesGrid) {
        popupVarietiesGrid.replaceChildren();
        currentVarieties.items.forEach((item) => {
          const itemElement = document.createElement("li");
          itemElement.className = "bestiary-variety-item";
          if (item.name === selectedName) {
            itemElement.classList.add("is-search-target");
            itemElement.tabIndex = -1;
            selectedItem = itemElement;
          }
          const image = document.createElement("img");
          image.src = item.image;
          image.alt = item.name;
          image.loading = "lazy";
          image.decoding = "async";
          const label = document.createElement("span");
          label.textContent = item.name;
          itemElement.append(image, label);
          popupVarietiesGrid.appendChild(itemElement);
        });
      }
      popupCard.classList.add("is-varieties-open");
      popupVarieties.hidden = false;
      popupVarieties.removeAttribute("aria-hidden");
      if (selectedItem) {
        requestAnimationFrame(() => {
          selectedItem.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "nearest" });
          selectedItem.focus({ preventScroll: true });
        });
      } else {
        popupVarietiesBack?.focus();
      }
    };

    const appendSuggestions = (entry) => {
      const pool = modeEntries.get(entry.mode).entries.filter(item => item.imageSrc);
      const seen = new Set([entry.urlSlug]);
      const images = new Set([entry.imageSrc]);
      const section = document.createElement("section");
      section.className = "bestiary-suggestions";
      const heading = document.createElement("h3");
      heading.textContent = "Explorer le bestiaire";
      const grid = document.createElement("div");
      grid.className = "bestiary-suggestions-grid";
      while (pool.length && grid.childElementCount < 4) {
        const [item] = pool.splice(Math.floor(Math.random() * pool.length), 1);
        if (seen.has(item.urlSlug) || images.has(item.imageSrc)) continue;
        seen.add(item.urlSlug);
        images.add(item.imageSrc);
        const link = document.createElement("a");
        link.href = entryPath(item);
        const image = document.createElement("img");
        image.alt = "";
        image.loading = "lazy";
        image.decoding = "async";
        image.src = item.imageSrc;
        const label = document.createElement("span");
        label.textContent = item.title;
        link.append(image, label);
        link.addEventListener("click", event => {
          if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
          event.preventDefault();
          updateHunterDetail(item.index, { mode: item.mode });
          openBestiaryPopup(item);
        });
        grid.append(link);
      }
      if (!grid.childElementCount) return;
      section.append(heading, grid);
      popupSummary.append(section);
    };

    const openBestiaryPopup = (entry, { fromGrid = false } = {}) => {
      if (!popup || !entry) return;
      // Une seule étape dans l'historique pour la fenêtre, même après feuilletage.
      if (fromGrid) syncModeUrl(entry.mode);
      syncUrl(entryPath(entry), "", fromGrid);
      document.title = `${entry.title} | ${collectionTitle}`;
      if (canonical) canonical.href = new URL(entryPath(entry), collectionCanonical).href;
      if (popup.hidden && document.activeElement instanceof Element && !popup.contains(document.activeElement)) {
        focusedElementBeforePopup = document.activeElement;
      }
      closeVarietiesView();
      if (cfg.popup.varieties && popupVarietiesOpen) {
        const varietiesItems = cfg.popup.varieties.getFor(entry);
        const hasVarieties = Array.isArray(varietiesItems) && varietiesItems.length > 0;
        currentVarieties = hasVarieties
          ? { title: cfg.popup.varieties.title(entry), items: varietiesItems }
          : null;
        popupVarietiesOpen.hidden = !hasVarieties;
      }
      if (popupImage) {
        popupImage.src = entry.imageSrc;
        popupImage.alt = entry.imageAlt;
      }
      if (cfg.popup.eras && popupEras) {
        popupEras.replaceChildren();
        cfg.popup.eras.badges(entry.era).forEach((era) => {
          const img = document.createElement("img");
          img.src = cfg.popup.eras.images[era] || cfg.popup.eras.images.dofus;
          img.alt = cfg.popup.eras.labels[era] || "";
          img.loading = "lazy";
          img.decoding = "async";
          if (cfg.popup.eras.tooltip) {
            const href = cfg.popup.eras.links?.[era];
            const badge = document.createElement(href ? "a" : "button");
            if (href) badge.href = href;
            else badge.type = "button";
            badge.className = "bestiary-era-badge";
            badge.setAttribute("aria-label", img.alt);
            const tooltip = document.createElement("span");
            tooltip.className = "bestiary-era-tooltip";
            tooltip.id = `bestiary-era-tooltip-${era}`;
            tooltip.setAttribute("role", "tooltip");
            tooltip.textContent = cfg.popup.eras.tooltip(entry, img.alt);
            badge.setAttribute("aria-describedby", tooltip.id);
            img.alt = "";
            badge.append(img, tooltip);
            popupEras.appendChild(badge);
          } else {
            img.title = img.alt;
            popupEras.appendChild(img);
          }
        });
      }
      if (popupLocation) popupLocation.textContent = entry.location || "Monde des Douze";
      if (popupKicker) popupKicker.textContent = entry.kicker;
      if (popupTitle) popupTitle.textContent = entry.title;
      if (cfg.popup.eras && popupEraText) {
        const eras = cfg.popup.eras.badges(entry.era);
        popupEraText.textContent =
          eras.length === 2 && eras.includes("dofus") && eras.includes("wakfu") && cfg.popup.eras.labels.dofus === "Ère des Dofus"
            ? "Ère des Dofus & de Wakfu"
            : eras.map((era) => cfg.popup.eras.labels[era]).filter(Boolean).join(" · ") || "Ère des Dofus";
      }
      if (popupPanelTitle) popupPanelTitle.textContent = cfg.popup.panelTitle(entry);
      if (popupNature) popupNature.textContent = entry.kicker || "Artefact";
      if (popupCategory) popupCategory.textContent = entry.category || "Relique";
      if (popupSummary) {
        popupSummary.replaceChildren();
        const paragraphs = entry.popupParagraphs.length
          ? entry.popupParagraphs
          : entry.compactParagraphs.length
            ? entry.compactParagraphs
            : [entry.kicker].filter(Boolean);
        paragraphs.forEach((text) => {
          const paragraph = document.createElement("p");
          paragraph.textContent = text;
          popupSummary.appendChild(paragraph);
        });
        if (cfg.popup.suggestions) {
          appendSuggestions(entry);
          popupSummary.scrollTop = 0;
          popupCard.scrollTop = 0;
        }
      }
      popup.hidden = false;
      popup.removeAttribute("aria-hidden");
      popup.removeAttribute("inert");
      popup.dataset.openedAt = String(Date.now());
      setPopupBackgroundInert(true);
      document.body.classList.add("is-bestiary-popup-open");
      if (cfg.popup.fitSummary) fitSummaryToBox(popupSummary);
      if (popupPrev) popupPrev.disabled = selectedHunterIndex <= 0;
      if (popupNext) popupNext.disabled = selectedHunterIndex >= entries.length - 1;
      requestAnimationFrame(focusPopupStart);
    };

    const closeBestiaryPopup = () => {
      if (!popup || popup.hidden) return;
      document.title = collectionTitle;
      if (canonical) canonical.href = collectionCanonical;
      closeVarietiesView();
      popup.hidden = true;
      popup.setAttribute("aria-hidden", "true");
      popup.setAttribute("inert", "");
      setPopupBackgroundInert(false);
      document.body.classList.remove("is-bestiary-popup-open");
      if (focusedElementBeforePopup?.isConnected) {
        focusedElementBeforePopup.focus({ preventScroll: true });
      }
      focusedElementBeforePopup = null;
    };

    const dismissBestiaryPopup = () => {
      if (!popup || popup.hidden) return;
      closeBestiaryPopup();
      // Un lien direct n'a pas forcément de grille dans l'historique de l'onglet.
      if (window.history.state?.bestiaryPopup) window.history.back();
      else syncModeUrl(selectedMode);
    };

    popupCloseButtons.forEach((button) => {
      button.addEventListener("click", (event) => {
        event.stopPropagation();
        dismissBestiaryPopup();
      });
    });

    popupBackdrop?.addEventListener("click", (event) => {
      if (event.target !== popupBackdrop) return;
      const openedAt = Number(popup?.dataset.openedAt || 0);
      if (Date.now() - openedAt < 400) return;
      dismissBestiaryPopup();
    });

    popupVarietiesOpen?.addEventListener("click", (event) => {
      event.stopPropagation();
      openVarietiesView();
    });

    popupVarietiesBack?.addEventListener("click", (event) => {
      event.stopPropagation();
      closeVarietiesView({ restoreFocus: true });
    });

    const openAdjacentEntry = (delta) => {
      const target = Math.min(Math.max(0, selectedHunterIndex + delta), entries.length - 1);
      if (target === selectedHunterIndex) return;
      updateHunterDetail(target, { mode: selectedMode });
      openBestiaryPopup(entries[target]);
    };

    popupPrev?.addEventListener("click", (event) => {
      event.stopPropagation();
      openAdjacentEntry(-1);
    });

    popupNext?.addEventListener("click", (event) => {
      event.stopPropagation();
      openAdjacentEntry(1);
    });

    const updateHunterDetail = (index, options = {}) => {
      if (options.mode && options.mode !== selectedMode) {
        applyModeEntries(options.mode, {
          preserveFilterState: true,
          light: true,
          syncUrl: cfg.syncUrlOnDetailSwitch
        });
      }

      const entry = entries[Math.min(Math.max(0, index), entries.length - 1)];
      if (!entry || !hunterDetail) return;

      selectedHunterIndex = entry.index;
      const targetHunterPage = Math.floor(entry.index / hunterPageSize);
      if (targetHunterPage !== hunterIndexPage || !hunterList?.children.length) {
        hunterIndexPage = targetHunterPage;
        renderHunterPage(entry.index);
      }

      if (hunterImage) {
        hunterImage.src = entry.imageSrc;
        hunterImage.alt = entry.imageAlt;
        hunterImage.dataset.creature = entry.slug;
      }
      if (hunterNumber) hunterNumber.textContent = `Page ${entry.number}`;
      if (hunterTitle) hunterTitle.textContent = entry.title;
      if (hunterKicker) hunterKicker.textContent = entry.kicker;
      if (hunterNature) hunterNature.textContent = entry.kicker || cfg.natureFallback;
      const panelSide = options.side || (entry.index % 2 === 0 ? "left" : "right");
      hunterDetail.classList.toggle("is-copy-left", panelSide === "left");
      hunterDetail.classList.toggle("is-copy-right", panelSide !== "left");
      if (hunterSummary) {
        hunterSummary.replaceChildren();
        const paragraphs = entry.compactParagraphs.length ? entry.compactParagraphs : [entry.kicker].filter(Boolean);
        paragraphs.forEach((text) => {
          const paragraph = document.createElement("p");
          paragraph.textContent = text;
          hunterSummary.appendChild(paragraph);
        });
      }
      hunterDetail.scrollTop = 0;
      if (hunterSummary) hunterSummary.scrollTop = 0;
      setActiveHunterItem(entry.index, entry.mode || selectedMode);
      if (options.open) {
        hunterDetail.hidden = false;
        hunter?.classList.add("is-detail-open");
      }
    };

    const renderSpread = () => {
      pages.forEach((page, index) => {
        const side = index === spreadStart ? "left" : index === spreadStart + 1 ? "right" : "";
        page.hidden = !side;
        page.classList.toggle("is-focused", side === focusedSide);

        if (side) {
          page.dataset.bestiaryPage = side;
        } else {
          page.removeAttribute("data-bestiary-page");
        }
      });

      spread.classList.toggle("is-focused-left", focusedSide === "left");
      spread.classList.toggle("is-focused-right", focusedSide === "right");
    };

    const setFilterLabel = (label) => {
      if (filterLabel) filterLabel.textContent = label || "Toutes";
    };

    const setActiveFilterItem = (value) => {
      filterMenu?.querySelectorAll(".bestiary-filter-item").forEach((item) => {
        const isActive = item.dataset.value === value;
        item.classList.toggle("active", isActive);
        item.setAttribute("aria-pressed", String(isActive));
      });
    };

    const updateCount = (text) => {
      if (filterCount) filterCount.textContent = text || "";
    };

    const resetFilterState = () => {
      if (cfg.search.raceSafe) searchRequestId += 1;
      searchInputs.forEach((input) => {
        input.value = "";
      });
      filteredEntries = null;
      document.body.classList.remove("is-bestiary-searching");
      setFilterLabel("Toutes");
      setActiveFilterItem("");
      updateCount("");
    };

    const focusSide = (side) => {
      focusedSide = side === "right" ? "right" : "left";
      renderSpread();
    };

    const showEntry = (index, options = {}) => {
      const targetIndex = Math.min(Math.max(0, index), pages.length - 1);
      spreadStart = clampSpreadStart(targetIndex);
      focusedSide = targetIndex === spreadStart ? "left" : "right";
      renderSpread();
      updateHunterDetail(targetIndex);

      if (!options.keepFilterLabel) {
        const entry = entries[targetIndex];
        setFilterLabel(entry?.title || "Toutes");
        setActiveFilterItem(String(targetIndex));
      }
    };

    const turnSpread = (side) => {
      if (window.matchMedia("(max-width: 920px)").matches) {
        const currentIndex = spreadStart + (focusedSide === "right" ? 1 : 0);
        const direction = side === "right" ? 1 : -1;
        showEntry(currentIndex + direction, { keepFilterLabel: true });
        return;
      }

      const maxStart = getMaxSpreadStart();

      if (side === "right" && spreadStart < maxStart) {
        spreadStart += 1;
        focusedSide = "right";
        renderSpread();
        return;
      }

      if (side === "left" && spreadStart > 0) {
        spreadStart -= 1;
        focusedSide = "left";
        renderSpread();
        return;
      }

      focusSide(side);
    };

    const closeFilterMenu = () => {
      filter?.classList.remove("is-open");
      filterToggle?.setAttribute("aria-expanded", "false");
    };

    const openFilterMenu = () => {
      filter?.classList.add("is-open");
      filterToggle?.setAttribute("aria-expanded", "true");
    };

    const populateFilterMenu = () => {
      if (!filterMenu) return;

      filterMenu.replaceChildren();

      const createItem = (label, value) => {
        const item = document.createElement("button");
        item.className = "bestiary-filter-item";
        item.type = "button";
        item.role = "menuitem";
        item.dataset.value = value;
        item.textContent = label;
        return item;
      };

      filterMenu.appendChild(createItem("Toutes", ""));
      entries.forEach((entry) => {
        filterMenu.appendChild(createItem(entry.title, String(entry.index)));
      });

      setActiveFilterItem("");
    };

    const populateHunterList = () => {
      if (!hunterList) return;

      renderHunterPage();
      closeHunterDetail();
    };

    const applySearch = async () => {
      const requestId = cfg.search.raceSafe ? ++searchRequestId : 0;
      const query = normalize(searchInput?.value || "");

      if (!query) {
        filteredEntries = null;
        hunterIndexPage = 0;
        document.body.classList.remove("is-bestiary-searching");
        setFilterLabel("Toutes");
        setActiveFilterItem("");
        updateCount("");
        renderHunterPage();
        if (cfg.search.showFirstMatch) {
          showEntry(0, { keepFilterLabel: true });
        } else {
          closeHunterDetail();
        }
        return;
      }

      let allModeData;
      if (cfg.search.loadAllModes) {
        allModeData = await Promise.all(
          cfg.modes.map((mode) => loadModeData(mode))
        ).catch(() => [modeEntries.get(selectedMode)]);
        if (requestId !== searchRequestId) return;
      } else {
        allModeData = Array.from(modeEntries.values());
      }

      const matches = allModeData
        .filter(Boolean)
        .flatMap((modeData) => modeData.entries)
        .filter((entry) => entry[cfg.search.field].includes(query));

      if (!matches.length) {
        filteredEntries = [];
        hunterIndexPage = 0;
        setFilterLabel("Toutes");
        setActiveFilterItem("");
        updateCount("Aucun resultat");
        renderHunterPage();
        closeHunterDetail();
        return;
      }

      filteredEntries = matches;
      hunterIndexPage = 0;

      if (cfg.search.showFirstMatch) {
        const firstMatch = matches[0];
        renderHunterPage(firstMatch.index);
        updateHunterDetail(firstMatch.index, { mode: firstMatch.mode });
        updateCount(cfg.search.resultLabel(matches.length));
      } else {
        setFilterLabel("Toutes");
        setActiveFilterItem("");
        updateCount(cfg.search.resultLabel(matches.length));
        renderHunterPage();
        closeHunterDetail();
      }
    };

    const syncSearchInputs = (source) => {
      const value = source?.value || "";
      searchInputs.forEach((input) => {
        if (input !== source) {
          input.value = value;
        }
      });
    };

    const FLIP_CLASSES = [
      "is-bestiary-tab-transitioning",
      "is-bestiary-game-switching",
      "is-bestiary-flipping-to-dofus",
      "is-bestiary-flipping-to-wakfu",
      "is-bestiary-flip-out",
      "is-bestiary-flip-in-prep",
      "is-bestiary-flip-in"
    ];

    const setupTabTransition = () => {
      const tabs = modeOptionLinks;
      if (!tabs.length || !hunterList) return;

      const triggerModeTab = (mode) => {
        const tab = tabs.find((link) => cfg.getModeFromLink(link) === mode);
        if (tab) tab.click();
      };

      document.addEventListener("click", (event) => {
        const link = event.target?.closest?.(".top-nav a[href]");
        if (!link || event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;

        let targetUrl;
        try {
          targetUrl = new URL(link.href);
        } catch {
          return;
        }

        const isBestiaryIndex = targetUrl.pathname === "/bestiaire" || targetUrl.pathname === "/pages/bestiaire/bestiaire";
        const isArtifactIndex = targetUrl.pathname === "/artefacts" || targetUrl.pathname === "/pages/artefacts/artefacts";
        if (!isBestiaryIndex && !isArtifactIndex) return;

        const nextMode = isArtifactIndex
          ? (targetUrl.hash === "#objets" ? "objets" : "reliques")
          : (cfg.modeFromHash?.(targetUrl.hash) || "monsters");
        if (!cfg.modes.includes(nextMode)) return;

        event.preventDefault();
        triggerModeTab(nextMode);
      });

      const finishTransition = () => {
        document.body.classList.remove(...FLIP_CLASSES);
        isModeSwitching = false;
        applyHunterStagger();
      };

      tabs.forEach((tab) => {
        tab.addEventListener("click", async (event) => {
          const targetUrl = tab.getAttribute("href");
          if (!targetUrl) return;

          event.preventDefault();
          const nextMode = cfg.getModeFromLink(tab);
          if (isModeSwitching || document.body.classList.contains("is-bestiary-tab-transitioning")) return;
          if (nextMode === selectedMode) {
            syncModeUrl(selectedMode);
            return;
          }

          closeBestiaryPopup();
          closeHunterDetail();
          closeFilterMenu();

          if (cfg.transition.async) {
            tab.setAttribute("aria-busy", "true");
            isModeSwitching = true;
            try {
              await loadModeData(nextMode);
            } catch (error) {
              isModeSwitching = false;
              window.location.href = targetUrl;
              return;
            } finally {
              tab.removeAttribute("aria-busy");
            }
          }

          if (cfg.transitionBgUrl && typeof CascadeTransition !== "undefined") {
            isModeSwitching = true;
            CascadeTransition.run({
              bgImageUrl: cfg.transitionBgUrl,
              applySwap: () => {
                applyModeEntries(nextMode, { syncUrl: true });
              },
              done: () => {
                isModeSwitching = false;
                applyHunterStagger();
              }
            });
            return;
          }

          const flipTarget = cfg.transition.flipTarget ? cfg.transition.flipTarget(nextMode) : "";
          const extra = flipTarget ? ["is-bestiary-game-switching", `is-bestiary-flipping-to-${flipTarget}`] : [];
          isModeSwitching = true;

          if (flipTarget) {
            Array.from(hunterList.querySelectorAll(".bestiary-hunter-item")).forEach((item) => {
              item.style.setProperty("--tab-flip-delay", "0ms");
            });
          }

          document.body.classList.remove(...FLIP_CLASSES);
          void document.body.offsetWidth;
          document.body.classList.add("is-bestiary-tab-transitioning", ...extra, "is-bestiary-flip-out");

          if (!flipTarget) {
            window.setTimeout(finishTransition, cfg.transition.inDelay);
          }

          window.setTimeout(() => {
            document.body.classList.remove("is-bestiary-flip-out");
            document.body.classList.add("is-bestiary-flip-in-prep");
            requestAnimationFrame(() => {
              applyModeEntries(nextMode, { syncUrl: true });
              if (flipTarget) {
                Array.from(hunterList.querySelectorAll(".bestiary-hunter-item")).forEach((item) => {
                  item.style.setProperty("--tab-flip-delay", "0ms");
                });
              }
              requestAnimationFrame(() => {
                if (flipTarget) {
                  document.body.classList.remove(
                    "is-bestiary-game-switching",
                    "is-bestiary-flipping-to-dofus",
                    "is-bestiary-flipping-to-wakfu",
                    "is-bestiary-flip-in"
                  );
                  document.body.classList.remove("is-bestiary-flip-in-prep");
                  document.body.classList.add(
                    "is-bestiary-game-switching",
                    flipTarget === "wakfu" ? "is-bestiary-flipping-to-dofus" : "is-bestiary-flipping-to-wakfu",
                    "is-bestiary-flip-in"
                  );
                  window.setTimeout(finishTransition, cfg.transition.inDelay);
                } else {
                  document.body.classList.remove("is-bestiary-flip-in-prep");
                  document.body.classList.add("is-bestiary-flip-in");
                }
              });
            });
          }, cfg.transition.outDelay);
        });
      });
    };

    turnButtons.forEach((button) => {
      button.addEventListener("click", () => {
        resetFilterState();
        turnSpread(button.dataset.bestiaryTurn);
      });
    });

    window.addEventListener("keydown", (event) => {
      if (event.defaultPrevented || isEditableTarget(event.target) || !popup?.hidden) return;
      if (event.key === "ArrowLeft") {
        resetFilterState();
        turnSpread("left");
      } else if (event.key === "ArrowRight") {
        resetFilterState();
        turnSpread("right");
      }
    });

    const findEntry = async (matches) => {
      for (const mode of cfg.modes) {
        const data = modeEntries.get(mode) || await loadModeData(mode).catch(() => null);
        const entry = data?.entries.find(matches);
        if (entry) return entry;
      }
    };

    const restoreLocation = async () => {
      const { href, pathname, hash } = window.location;
      // Une navigation dans l'historique peut déclencher popstate puis hashchange.
      if (displayedUrl === href) return;
      displayedUrl = href;
      closeBestiaryPopup();

      const pathSlug = pathname.startsWith(`${collectionPath}/`) ? pathname.slice(collectionPath.length + 1) : "";
      const hashMode = cfg.modeFromHash(hash);
      const mode = hashMode || cfg.modes[0];
      if (pathSlug || (hash && !hashMode)) {
        let slug;
        try {
          slug = decodeURIComponent(pathSlug || hash.slice(1)).trim();
        } catch {
          slug = "";
        }
        const titleSlug = !pathSlug && getEntrySlug(slug);
        const entry = slug && await findEntry((item) => item.urlSlug === slug
          || (!pathSlug && (item.slug === titleSlug || item.anchor === slug)));
        if (window.location.href !== href) return;
        if (entry) {
          if (entry.mode !== selectedMode) applyModeEntries(entry.mode);
          updateHunterDetail(entry.index);
          openBestiaryPopup(entry);
          return;
        }
        if (!pathSlug) return;
      }

      if (mode !== selectedMode) {
        const data = await loadModeData(mode).catch(() => null);
        if (!data || window.location.href !== href) return;
        applyModeEntries(mode);
      }
      if (pathSlug) syncModeUrl(mode);
    };

    populateFilterMenu();
    populateHunterList();
    setActiveModeTab();
    setupTabTransition();
    const initialLocation = restoreLocation();
    if (cfg.searchSection) {
      window.KROSMOZ.helpers.registerSearchTarget(cfg.searchSection, async ({ title, variety }) => {
        // Depuis une autre page, l'URL a déjà ouvert la fiche. Seule la variété reste à afficher.
        await initialLocation;
        if (popup?.hidden || entries[selectedHunterIndex]?.title !== title) {
          const entry = await findEntry(item => item.title === title);
          if (!entry) return;
          if (entry.mode !== selectedMode || filteredEntries || searchInput?.value) applyModeEntries(entry.mode);
          updateHunterDetail(entry.index);
          openBestiaryPopup(entry, { fromGrid: true });
        }
        if (variety) openVarietiesView(variety);
      });
    }
    window.addEventListener("popstate", restoreLocation);
    window.addEventListener("hashchange", restoreLocation);

    if (filterToggle && filter) {
      filterToggle.addEventListener("click", (event) => {
        event.preventDefault();
        if (filter.classList.contains("is-open")) {
          closeFilterMenu();
        } else {
          openFilterMenu();
        }
      });
    }

    filterMenu?.addEventListener("click", (event) => {
      const item = event.target.closest(".bestiary-filter-item");
      if (!item) return;

      const value = item.dataset.value || "";
      searchInputs.forEach((input) => {
        input.value = "";
      });
      updateCount("");

      if (!value) {
        setFilterLabel("Toutes");
        setActiveFilterItem("");
        showEntry(0, { keepFilterLabel: true });
      } else {
        showEntry(Number(value));
      }

      closeFilterMenu();
    });

    hunterList?.addEventListener("click", (event) => {
      const item = event.target.closest(".bestiary-hunter-item");
      if (!item || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      const itemCenter = item.getBoundingClientRect().left + item.getBoundingClientRect().width / 2;
      const side = itemCenter > window.innerWidth / 2 ? "left" : "right";
      closeHunterDetail();
      updateHunterDetail(Number(item.dataset.index || 0), { mode: item.dataset.mode, side });
      openBestiaryPopup(entries[selectedHunterIndex], { fromGrid: true });
    });

    hunterClose?.addEventListener("click", closeHunterDetail);

    hunterPrev?.addEventListener("click", () => {
      if (hunterIndexPage <= 0) return;
      hunterIndexPage -= 1;
      const nextIndex = hunterIndexPage * hunterPageSize;
      renderHunterPage(nextIndex);
      updateHunterDetail(nextIndex);
    });

    hunterNext?.addEventListener("click", () => {
      if (hunterIndexPage >= getHunterPageCount() - 1) return;
      hunterIndexPage += 1;
      const nextIndex = hunterIndexPage * hunterPageSize;
      renderHunterPage(nextIndex);
      updateHunterDetail(nextIndex);
    });

    hunterOpen?.addEventListener("click", (event) => {
      event.preventDefault();
    });

    searchInputs.forEach((input) => {
      input.addEventListener("input", (event) => {
        syncSearchInputs(event.currentTarget);
        applySearch();
      });
    });

    document.addEventListener("click", (event) => {
      if (!event.target.closest("[data-bestiary-filter]")) closeFilterMenu();
    });

    document.addEventListener("keydown", (event) => {
      trapPopupFocus(event);
      if (event.defaultPrevented) return;

      if (event.key === "Escape") {
        if (popupVarieties && !popupVarieties.hidden) {
          closeVarietiesView({ restoreFocus: true });
        } else {
          dismissBestiaryPopup();
          closeHunterDetail();
          closeFilterMenu();
        }
        return;
      }
      if (!popup?.hidden && (event.key === "ArrowLeft" || event.key === "ArrowRight")) {
        event.preventDefault();
        openAdjacentEntry(event.key === "ArrowLeft" ? -1 : 1);
      }
    });

    window.addEventListener("resize", applyHunterStagger);
    window.addEventListener("load", () => {
      lockHunterTileScroll();
      applyHunterStagger();
    });

    renderSpread();
    syncLayoutMode();
    applyRandomModeTabImages();
    cfg.modes.forEach((mode) => {
      if (!modeEntries.has(mode)) {
        loadModeData(mode)
          .then(() => applyRandomModeTabImage(mode))
          .catch(() => {});
      }
    });
    setTimeout(() => {
      lockHunterTileScroll();
      applyHunterStagger();
    }, 0);
    mobileMedia.addEventListener("change", syncLayoutMode);
  };
})();
