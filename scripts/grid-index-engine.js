/*
  Site développé par phomsay pour zaki.
  Contact Discord : @phomsay671.
  Dev web : phomsay. Admin : sauci.
  Recherche et édition : Zaki & B.
*/

(function () {
  window.KROSMOZ = window.KROSMOZ || {};

  // Moteur des index en grille : recherche, tri alphabétique, filtres et
  // redistribution des cartes, paramétré par page via regions-index.js.
  window.KROSMOZ.gridIndexEngine = (config) => {
    const cfg = {
      searchId: "",
      sortSelector: "",
      filterSelector: "",
      filterDatasetKey: "filter",
      gridSelector: "",
      cardSelector: "",
      cardNameSelector: "",
      emptyMessageSelector: null,
      initialFilter: "all",
      filterAllValue: "all",
      resetSearchOnFilter: false,
      popularitySortSelector: "",
      // Hooks optionnels propres à chaque page.
      getCardFilterTokens: (card) => [],
      matchesFilter: (card, filter, query) => filter === cfg.filterAllValue || cfg.getCardFilterTokens(card).includes(filter),
      getSearchHaystack: (card) => cfg.getCardName(card),
      sortInitialKey: (card) => Number(card.dataset.originalOrder),
      getPopularity: (card) => Number(card.dataset.popularityHearts || 0),
      buildGrid: null,          // (cards) => void — prépare le DOM (sections, données)
      redistribute: null,       // (cards) => void — répartit les cartes dans le DOM
      onSearchChange: null,     // (query, visibleCount) => void
      ...config
    };

    cfg.getCardName = (card) => card.querySelector(cfg.cardNameSelector)?.textContent?.trim() || "";

    const searchInput = document.getElementById(cfg.searchId);
    const sortButton = document.querySelector(cfg.sortSelector);
    const popularitySortButton = cfg.popularitySortSelector ? document.querySelector(cfg.popularitySortSelector) : null;
    const filterButtons = Array.from(document.querySelectorAll(cfg.filterSelector));
    const grid = document.querySelector(cfg.gridSelector);
    const emptyMessage = cfg.emptyMessageSelector ? document.querySelector(cfg.emptyMessageSelector) : null;

    if (!searchInput || !sortButton || !grid) return;

    const cards = Array.from(grid.querySelectorAll(cfg.cardSelector));
    let sortMode = "initial";
    let activeFilter = cfg.initialFilter;

    cards.forEach((card, index) => {
      card.dataset.originalOrder = String(index);
    });

    if (cfg.buildGrid) {
      cfg.buildGrid(cards);
    }

    const normalizeSearch = (value) => window.KROSMOZ?.helpers?.normalize?.(value) ?? String(value || "");

    const refresh = () => {
      const query = normalizeSearch(searchInput.value);

      let visibleCount = 0;
      cards.forEach((card) => {
        const matchesSearch = !query || normalizeSearch(cfg.getSearchHaystack(card)).includes(query);
        const matchesFilter = cfg.matchesFilter(card, activeFilter, query);
        const isVisible = matchesSearch && matchesFilter;
        card.hidden = !isVisible;
        if (isVisible) visibleCount += 1;
      });

      if (emptyMessage) emptyMessage.hidden = visibleCount !== 0;
      if (cfg.onSearchChange) cfg.onSearchChange(query, visibleCount);

      const sortedCards = [...cards].sort((first, second) => {
        if (sortMode === "az") {
          return cfg.getCardName(first).localeCompare(cfg.getCardName(second), "fr", {
            sensitivity: "base",
            ignorePunctuation: true,
          });
        }

        if (sortMode === "popularity") {
          const popularityDelta = cfg.getPopularity(second) - cfg.getPopularity(first);
          if (popularityDelta !== 0) return popularityDelta;
          return cfg.getCardName(first).localeCompare(cfg.getCardName(second), "fr", {
            sensitivity: "base",
            ignorePunctuation: true,
          });
        }

        return cfg.sortInitialKey(first) - cfg.sortInitialKey(second);
      });

      if (cfg.redistribute) {
        cfg.redistribute(sortedCards, query, activeFilter);
      } else {
        grid.append(...sortedCards);
      }
    };

    let isFilterTransitioning = false;

    const setActiveFilter = (filter, button) => {
      if (isFilterTransitioning) return;
      if (filter === activeFilter) return;

      activeFilter = filter;
      if (cfg.resetSearchOnFilter) {
        searchInput.value = "";
      }
      filterButtons.forEach((entry) => {
        const isActive = entry === button;
        entry.classList.toggle("is-active", isActive);
        entry.setAttribute("aria-pressed", String(isActive));
      });
      if (cfg.onFilterChange) cfg.onFilterChange(activeFilter, button);

      if (cfg.transitionBgUrl && typeof CascadeTransition !== "undefined") {
        isFilterTransitioning = true;
        CascadeTransition.run({
          bgImageUrl: cfg.transitionBgUrl,
          applySwap: () => { refresh(); },
          done: () => { isFilterTransitioning = false; }
        });
      } else {
        refresh();
      }
    };

    searchInput.addEventListener("input", refresh);
    sortButton.addEventListener("click", () => {
      sortMode = sortMode === "az" ? "initial" : "az";
      sortButton.classList.toggle("is-active", sortMode === "az");
      sortButton.setAttribute("aria-pressed", String(sortMode === "az"));
      if (popularitySortButton) {
        popularitySortButton.classList.remove("is-active");
        popularitySortButton.setAttribute("aria-pressed", "false");
      }
      refresh();
    });
    sortButton.setAttribute("aria-pressed", "false");
    if (popularitySortButton) {
      popularitySortButton.addEventListener("click", () => {
        sortMode = sortMode === "popularity" ? "initial" : "popularity";
        popularitySortButton.classList.toggle("is-active", sortMode === "popularity");
        popularitySortButton.setAttribute("aria-pressed", String(sortMode === "popularity"));
        sortButton.classList.remove("is-active");
        sortButton.setAttribute("aria-pressed", "false");
        refresh();
      });
    }

    filterButtons.forEach((button) => {
      button.setAttribute("aria-pressed", button.dataset[cfg.filterDatasetKey] === activeFilter ? "true" : "false");
      button.addEventListener("click", () => {
        setActiveFilter(button.dataset[cfg.filterDatasetKey] || cfg.initialFilter, button);
      });
    });

    refresh();
  };
})();
