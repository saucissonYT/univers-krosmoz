/*
  Personnages - bascule personnages / groupes façon bestiaire + recherche par nom.
  Site développé par phomsay pour zaki. Contact Discord : @phomsay671.
  Dev web : phomsay. Admin : sauci. Recherche et édition : Zaki & B.
*/

(function () {
  const MODE_LABELS = {
    personnages: {
      searchPlaceholder: "NOM DE PERSONNAGE",
      gridLabel: "Liste des personnages"
    },
    groupes: {
      searchPlaceholder: "NOM DE GROUPE",
      gridLabel: "Liste des groupes"
    }
  };

  const tabs = Array.from(document.querySelectorAll("[data-p2-mode]"));
  const grids = Array.from(document.querySelectorAll("[data-p2-grid]"));
  const searchInput = document.getElementById("p2-search");
  const filtersContainer = document.querySelector("[data-p2-filters]");
  const filterControls = Array.from(document.querySelectorAll("[data-p2-filter]"));
  const azSortButton = document.querySelector("[data-p2-sort='az']");
  const trendSortButton = document.querySelector("[data-p2-sort='trend']");
  const emptyState = document.querySelector("[data-p2-empty]");
  if (!tabs.length || !grids.length || !searchInput || !emptyState) return;

  let activeMode = "personnages";
  let sortMode = "initial";
  let isTransitioning = false;
  const FLIP_MS = 380;
  const reduceMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const initBackToTop = () => {
    let backToTop = document.querySelector(".back-to-top");
    if (!backToTop) {
      backToTop = document.createElement("button");
      backToTop.className = "back-to-top";
      backToTop.type = "button";
      backToTop.setAttribute("aria-label", "Revenir en haut de la page");
      backToTop.title = "Revenir en haut";

      const label = document.createElement("span");
      label.setAttribute("aria-hidden", "true");
      label.textContent = "↑";
      backToTop.append(label);
      document.body.append(backToTop);
    }

    const syncBackToTop = () => {
      backToTop.classList.toggle("is-visible", window.scrollY > 420);
    };

    window.addEventListener("scroll", syncBackToTop, { passive: true });
    backToTop.addEventListener("click", () => {
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
    syncBackToTop();
  };

  const normalize = (value) => String(value || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[’']/g, " ")
    .replace(/[^a-z0-9\s-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  const gridForMode = (mode) => grids.find((grid) => grid.dataset.p2Grid === mode);
  const tabForMode = (mode) => tabs.find((tab) => tab.dataset.p2Mode === mode);
  const pageLikePathForCard = (card) => {
    const mode = card.closest("[data-p2-grid]")?.dataset.p2Grid || "";
    const pathname = new URL(card.getAttribute("href") || "", window.location.href).pathname
      .replace(/\.html$/i, "")
      .replace(/\/+$/g, "");
    if (!/^\/pages\/(?:personnages|groupes)\/[a-z0-9-]+$/i.test(pathname)) {
      return "";
    }
    return mode === "groupes" ? `${pathname}-biographie` : pathname;
  };

  const cardName = (card) => {
    const title = card.querySelector(".character-card-copy strong");
    const name = title ? title.textContent : card.textContent;
    return normalize(`${name} ${card.dataset.searchAliases || ""}`);
  };

  const cardSortName = (card) => {
    const title = card.querySelector(".character-card-copy strong");
    return title ? title.textContent.trim() : card.textContent.trim();
  };

  const cardPopularity = (card) => Number.parseInt(card.dataset.popularityCount || "0", 10) || 0;

  const filterLabels = (card, key) => (card.dataset[`${key}Label`] || "")
    .split("||").map((label) => label.trim()).filter(Boolean);
  const matchesFilter = (card, key, value) => !value
    || filterLabels(card, key).some((label) => normalize(label) === value);
  const matchesFilters = (card, exceptKey) => filterControls.every((control) =>
    control.dataset.p2Filter === exceptKey
    || matchesFilter(card, control.dataset.p2Filter, control.dataset.value));

  const closeFilters = (exceptControl) => {
    filterControls.forEach((control) => {
      if (control === exceptControl) return;
      control.classList.remove("is-open");
      control.querySelector("button").setAttribute("aria-expanded", "false");
    });
  };

  const initFilters = () => {
    const cards = Array.from(gridForMode("personnages")?.querySelectorAll(".character-card") || []);
    // Les groupes sans page dédiée renvoient à leur filtre par identifiant.
    const groupId = new URLSearchParams(window.location.search).get("group");
    const source = groupId && cards.find(card => card.dataset.group?.split(" ").includes(groupId));
    const groupLabel = source && filterLabels(source, "group")[source.dataset.group.split(" ").indexOf(groupId)];
    filterControls.forEach((control) => {
      const key = control.dataset.p2Filter;
      const toggle = control.querySelector(".character-filter-toggle");
      const menu = control.querySelector(".character-filter-menu");
      if (key === "group" && groupLabel) control.dataset.value = normalize(groupLabel);
      const values = new Map();
      cards.forEach((card) => filterLabels(card, key).forEach((label) => {
        const value = normalize(label);
        if (value) values.set(value, label);
      }));
      const entries = [["", toggle.querySelector("strong").textContent], ...Array.from(values)
        .sort((a, b) => a[1].localeCompare(b[1], "fr", { sensitivity: "base" }))];
      entries.forEach(([value, label]) => {
        const item = document.createElement("button");
        item.type = "button";
        item.className = "character-filter-item nav-menu-item";
        item.dataset.value = value;
        item.textContent = label;
        const active = value === control.dataset.value;
        if (active) toggle.querySelector("strong").textContent = label;
        item.classList.toggle("active", active);
        item.setAttribute("aria-pressed", String(active));
        item.addEventListener("click", () => {
          control.dataset.value = value;
          toggle.querySelector("strong").textContent = label;
          menu.querySelectorAll("button").forEach((option) => {
            const selected = option === item;
            option.classList.toggle("active", selected);
            option.setAttribute("aria-pressed", String(selected));
          });
          closeFilters();
          toggle.focus();
          applySearch();
        });
        menu.append(item);
      });
      toggle.addEventListener("click", () => {
        const open = !control.classList.contains("is-open");
        closeFilters(control);
        control.classList.toggle("is-open", open);
        toggle.setAttribute("aria-expanded", String(open));
      });
      control.addEventListener("keydown", (event) => {
        if (event.key !== "Escape") return;
        closeFilters();
        toggle.focus();
      });
      control.addEventListener("focusout", (event) => {
        if (!control.contains(event.relatedTarget)) {
          control.classList.remove("is-open");
          toggle.setAttribute("aria-expanded", "false");
        }
      });
    });
    document.addEventListener("click", (event) => {
      if (!filtersContainer?.contains(event.target)) closeFilters();
    });
  };

  const ensureOriginalOrder = () => {
    grids.forEach((grid) => {
      Array.from(grid.querySelectorAll(".character-card")).forEach((card, index) => {
        card.dataset.originalOrder = card.dataset.originalOrder || String(index);
        if (!card.querySelector(".popularity-heart-badge")) {
          const badge = document.createElement("span");
          badge.className = "popularity-heart-badge";
          badge.setAttribute("aria-label", "0 coeur reçu");
          badge.textContent = "♥ 0";
          card.append(badge);
        }
      });
    });
    window.KROSMOZ?.hydratePageLikeBadges?.(
      grids.flatMap((grid) => Array.from(grid.querySelectorAll(".character-card"))),
      pageLikePathForCard
    );
  };

  const applySort = () => {
    const grid = gridForMode(activeMode);
    if (!grid) return;
    const cards = Array.from(grid.querySelectorAll(".character-card"));
    cards.sort((first, second) => {
      if (sortMode === "az") {
        return cardSortName(first).localeCompare(cardSortName(second), "fr", {
          sensitivity: "base",
          ignorePunctuation: true,
        });
      }
      if (sortMode === "trend") {
        return cardPopularity(second) - cardPopularity(first)
          || cardSortName(first).localeCompare(cardSortName(second), "fr", {
            sensitivity: "base",
            ignorePunctuation: true,
          });
      }
      return Number(first.dataset.originalOrder || 0) - Number(second.dataset.originalOrder || 0);
    });
    grid.append(...cards);
  };

  const updateSortButtons = () => {
    if (azSortButton) {
      azSortButton.classList.toggle("is-active", sortMode === "az");
      azSortButton.setAttribute("aria-pressed", String(sortMode === "az"));
    }
    if (trendSortButton) {
      trendSortButton.classList.toggle("is-active", sortMode === "trend");
      trendSortButton.setAttribute("aria-pressed", String(sortMode === "trend"));
    }
  };

  const applyRandomTabImage = (mode) => {
    const grid = gridForMode(mode);
    const tab = tabForMode(mode);
    if (!grid || !tab) return;
    const cards = Array.from(grid.querySelectorAll("img[src]"));
    if (!cards.length) return;
    const random = cards[Math.floor(Math.random() * cards.length)];
    tab.style.setProperty("--p2-tab-image", `url("${random.getAttribute("src")}")`);
  };

  const applySearch = () => {
    const grid = gridForMode(activeMode);
    if (!grid) return;
    const query = normalize(searchInput.value);
    const useFilters = activeMode === "personnages";
    if (filtersContainer) filtersContainer.hidden = !useFilters;
    if (!useFilters) closeFilters();
    applySort();
    const cards = Array.from(grid.querySelectorAll(".character-card"));
    let visibleCount = 0;

    cards.forEach((card) => {
      const isVisible = (!query || cardName(card).includes(query))
        && (!useFilters || matchesFilters(card));
      card.hidden = !isVisible;
      if (isVisible) visibleCount += 1;
    });

    emptyState.hidden = visibleCount !== 0;
    if (useFilters) {
      filterControls.forEach((control) => {
        const key = control.dataset.p2Filter;
        const candidates = cards.filter((card) => (!query || cardName(card).includes(query))
          && matchesFilters(card, key));
        control.querySelectorAll(".character-filter-item").forEach((item) => {
          item.disabled = !!item.dataset.value && item.dataset.value !== control.dataset.value
            && !candidates.some((card) => matchesFilter(card, key, item.dataset.value));
        });
      });
    }
  };

  const BG_IMAGE_URL = new URL("../../assets/personnages/backgrounds/bg-personnages.webp", location.href).href;

  const clearTransforms = (grid) => {
    Array.from(grid.querySelectorAll(".character-card")).forEach((card) => {
      card.getAnimations().forEach((anim) => anim.cancel());
      card.style.transform = "";
      card.style.opacity = "";
    });
  };

  const flipVisibleCards = (grid, fromDeg, toDeg, duration) => {
    const viewportBottom = window.innerHeight;
    const cards = Array.from(grid.querySelectorAll(".character-card")).filter((card) => {
      const rect = card.getBoundingClientRect();
      return rect.bottom > 0 && rect.top < viewportBottom;
    });
    cards.forEach((card) => {
      card.animate(
        [
          { transform: `rotateY(${fromDeg}deg)`, opacity: fromDeg === 0 ? 1 : 0.001 },
          { transform: `rotateY(${toDeg}deg)`, opacity: 1 }
        ],
        { duration, easing: "linear", fill: "forwards" }
      );
    });
  };

  const setMode = (mode, options = {}) => {
    if (!MODE_LABELS[mode]) return;
    if (mode === activeMode) {
      tabs.forEach((tab) => {
        const isActive = tab.dataset.p2Mode === mode;
        tab.classList.toggle("is-active", isActive);
        tab.setAttribute("aria-current", isActive ? "page" : "false");
      });
      grids.forEach((grid) => {
        grid.hidden = grid.dataset.p2Grid !== mode;
      });
      searchInput.placeholder = MODE_LABELS[mode].searchPlaceholder;
      searchInput.setAttribute("aria-label", MODE_LABELS[mode].searchPlaceholder);
      applySearch();
      return;
    }
    if (isTransitioning) {
      grids.forEach(clearTransforms);
      isTransitioning = false;
    }
    const previousMode = activeMode;
    activeMode = mode;

    tabs.forEach((tab) => {
      const isActive = tab.dataset.p2Mode === mode;
      tab.classList.toggle("is-active", isActive);
      tab.setAttribute("aria-current", isActive ? "page" : "false");
    });

    const currentGrid = gridForMode(previousMode);
    const nextGrid = gridForMode(mode);
    if (!currentGrid || !nextGrid) return;

    const animate = options.animate !== false && !reduceMotion();
    const duration = FLIP_MS;

    const applyNext = ({ animateCards = animate, keepTransitioning = false } = {}) => {
      currentGrid.hidden = true;
      clearTransforms(currentGrid);
      nextGrid.hidden = false;
      nextGrid.setAttribute("aria-label", MODE_LABELS[mode].gridLabel);
      if (animateCards) {
        flipVisibleCards(nextGrid, -90, 0, duration);
        window.setTimeout(() => {
          clearTransforms(nextGrid);
          isTransitioning = false;
        }, duration + 60);
      } else if (!keepTransitioning) {
        isTransitioning = false;
      }

      searchInput.placeholder = MODE_LABELS[mode].searchPlaceholder;
      searchInput.setAttribute("aria-label", MODE_LABELS[mode].searchPlaceholder);
      applySearch();

      if (options.updateHistory !== false && window.history?.pushState) {
        window.history.pushState(null, "", `#${mode}`);
      }
    };

    if (!animate) {
      applyNext({ animateCards: false });
      return;
    }

    if (typeof CascadeTransition !== "undefined") {
      isTransitioning = true;
      CascadeTransition.run({
        bgImageUrl: BG_IMAGE_URL,
        applySwap: () => {
          applyNext({ animateCards: false, keepTransitioning: true });
        },
        done: () => { isTransitioning = false; }
      });
      return;
    }

    isTransitioning = true;
    flipVisibleCards(currentGrid, 0, 90, duration);
    window.setTimeout(applyNext, duration);
  };

  tabs.forEach((tab) => {
    tab.addEventListener("click", (event) => {
      event.preventDefault();
      setMode(tab.dataset.p2Mode);
    });
  });

  document.addEventListener("click", (event) => {
    const link = event.target?.closest?.(".top-nav a[href]");
    if (!link || event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;

    let targetUrl;
    try {
      targetUrl = new URL(link.getAttribute("href"), window.location.href);
    } catch {
      return;
    }

    const isCharactersIndex = targetUrl.pathname === "/personnages" || targetUrl.pathname === "/pages/personnages/personnages";
    if (!isCharactersIndex) return;

    event.preventDefault();
    const mode = targetUrl.hash === "#groupes" ? "groupes" : "personnages";
    setMode(mode, { updateHistory: false });

    if (window.history?.pushState) {
      const nextUrl = mode === "groupes" ? "/personnages#groupes" : "/personnages";
      window.history.pushState(null, "", nextUrl);
    }
  });

  searchInput.addEventListener("input", applySearch);
  if (azSortButton) {
    azSortButton.addEventListener("click", () => {
      sortMode = sortMode === "az" ? "initial" : "az";
      updateSortButtons();
      applySearch();
    });
  }
  if (trendSortButton) {
    trendSortButton.addEventListener("click", () => {
      sortMode = sortMode === "trend" ? "initial" : "trend";
      updateSortButtons();
      applySearch();
    });
  }
  window.addEventListener("krosmoz:page-like-counts-ready", () => {
    if (sortMode === "trend") {
      applySearch();
    }
  });

  window.addEventListener("hashchange", () => {
    const hashMode = window.location.hash.replace("#", "");
    const mode = MODE_LABELS[hashMode] ? hashMode : "personnages";
    setMode(mode, { updateHistory: false });
  });

  ensureOriginalOrder();
  initFilters();

  const initialMode = window.location.hash.replace("#", "");
  if (MODE_LABELS[initialMode]) {
    setMode(initialMode, { animate: false, updateHistory: false });
  } else {
    setMode("personnages", { animate: false, updateHistory: false });
  }

  applyRandomTabImage("personnages");
  applyRandomTabImage("groupes");
  initBackToTop();
})();
