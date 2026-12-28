/*
  Site développé par phomsay pour zaki.
  Contact Discord : @phomsay671.
  Dev web : phomsay. Admin : sauci.
  Recherche et édition : Zaki & B.
*/

(function () {
  const regionTiers = [
    {
      id: "plans",
      title: "Plans du Krosmoz",
      subtitle: "Structures majeures du Krosmoz",
      regions: [
        "krosmoz",
        "plan-materiel",
        "ether",
        "arbre-vagabonds",
        "inglorium",
        "incarnam",
        "externam",
        "necromonde",
        "shukrute",
      ],
    },
    {
      id: "dimensions",
      title: "Dimensions",
      subtitle: "Royaumes divins et lieux hors du monde",
      regions: [
        "xelorium",
        "hormonde",
        "ecaflipus",
        "srambad",
        "osavora",
        "enutrosor",
        "dimension-obscure",
        "dimension-oropo",
        "gelaxieme-dimension",
        "pyramide-ocre",
      ],
    },
    {
      id: "monde",
      title: "Monde des Douze",
      subtitle: "Continents, cités, îles et archipels",
      regions: [
        "monde-des-douze",
        "mont-zinit",
        "frigost",
        "royaume-chuchoku",
        "cania",
        "bibliotemple",
        "bonta",
        "foire-du-trool",
        "brakmar",
        "katrepat",
        "ile-aux-moines",
        "sufokia",
        "abysses-sufokia",
        "bilbyza",
        "pandala",
        "pandalousie",
        "amakna",
        "domaine-sauvage",
        "kolizeum",
        "royaume-sadida",
        "montagnes-koalaks",
        "kelba",
        "astrub",
        "brassica",
        "mer-dasse",
        "la-source",
        "ile-des-bellaphones",
        "ile-des-brumes",
        "ile-de-rok",
        "ile-wabbits",
        "vulkania",
        "ile-nowel",
        "crocuzko",
        "ile-minotoror",
        "ile-otomai",
        "nimotopia",
        "saharach",
        "archipel-valonia",
        "ereboria",
        "ile-moon",
      ],
    },
  ];
  const tierByRegion = new Map(regionTiers.flatMap((tier) => tier.regions.map((region) => [region, tier.id])));
  const orderByRegion = new Map(regionTiers.flatMap((tier) => tier.regions.map((region, index) => [region, index])));
  const tierIds = new Set(regionTiers.map((tier) => tier.id));
  const tierFromHash = () => {
    const hash = String(window.location.hash || "").replace(/^#/, "");
    if (hash === "plan") return "plans";
    if (hash === "dimension") return "dimensions";
    return tierIds.has(hash) ? hash : "plans";
  };
  let tierElements = new Map();

  const syncTierButtons = (tier) => {
    document.querySelectorAll("[data-region-tier-filter]").forEach((button) => {
      const isActive = button.dataset.regionTierFilter === tier;
      button.classList.toggle("is-active", isActive);
      button.setAttribute("aria-pressed", String(isActive));
    });
  };

  const ensurePopularityBadge = (card) => {
    if (card.querySelector(".popularity-heart-badge")) return;
    const badge = document.createElement("span");
    badge.className = "popularity-heart-badge";
    badge.setAttribute("aria-label", "0 coeur reçu");
    badge.textContent = "♥ 0";
    card.append(badge);
  };

  window.KROSMOZ.gridIndexEngine({
    searchId: "region-search",
    sortSelector: "[data-region-sort]",
    filterSelector: "[data-region-tier-filter]",
    filterDatasetKey: "regionTierFilter",
    gridSelector: ".regions-grid",
    cardSelector: ".region-card",
    cardNameSelector: ".region-card-copy strong",
    initialFilter: tierFromHash(),
    resetSearchOnFilter: true,
    matchesFilter: (card, filter, query) => query ? true : (card.dataset.regionTier || "monde") === filter,
    sortInitialKey: (card) => Number(card.dataset.regionOrder),
    buildGrid: (cards) => {
      cards.forEach((card) => {
        const href = String(card.getAttribute("href") || "");
        const regionKey = href.split("/").filter(Boolean).pop() || href;
        card.dataset.regionTier = tierByRegion.get(regionKey) || "monde";
        card.dataset.regionOrder = String(orderByRegion.get(regionKey) ?? Number(card.dataset.originalOrder));
        ensurePopularityBadge(card);
      });
      window.KROSMOZ?.hydratePageLikeBadges?.(cards, (card) => {
        const pathname = new URL(card.getAttribute("href") || "", window.location.href).pathname
          .replace(/\.html$/i, "")
          .replace(/\/+$/g, "");
        return /^\/pages\/regions\/[a-z0-9-]+$/i.test(pathname) ? `${pathname}-biographie` : "";
      });

      const tierFilterButtons = Array.from(document.querySelectorAll("[data-region-tier-filter]"));
      tierFilterButtons.forEach((button) => {
        const tierCards = cards.filter((card) => (card.dataset.regionTier || "monde") === button.dataset.regionTierFilter);
        const randomCard = tierCards[Math.floor(Math.random() * tierCards.length)];
        const randomImage = randomCard?.querySelector("img");
        const tabImage = button.querySelector(".region-category-tab-image");
        if (!randomImage || !tabImage) return;

        tabImage.style.setProperty("--region-tab-image", `url("${randomImage.getAttribute("src")}")`);
        tabImage.setAttribute("aria-label", randomImage.getAttribute("alt") || "");
      });

      const grid = document.querySelector(".regions-grid");
      grid.replaceChildren();
      tierElements = new Map();
      regionTiers.forEach((tier) => {
        const section = document.createElement("section");
        section.className = "region-tier";
        section.dataset.regionTier = tier.id;
        section.setAttribute("aria-label", tier.title);

        const list = document.createElement("div");
        list.className = "region-tier-list";

        section.append(list);
        grid.append(section);
        tierElements.set(tier.id, { section, list });
      });
    },
    redistribute: (sortedCards, query, activeFilter) => {
      const isSearching = Boolean(query);

      tierElements.forEach(({ list }) => {
        list.replaceChildren();
      });

      sortedCards.forEach((card) => {
        const targetTier = isSearching ? activeFilter : (card.dataset.regionTier || "monde");
        const tierElement = tierElements.get(targetTier) || tierElements.get("monde");
        tierElement?.list.append(card);
      });

      tierElements.forEach(({ section, list }) => {
        const hasVisibleCard = Array.from(list.children).some((card) => !card.hidden);
        section.hidden = !hasVisibleCard;
      });
    },
    transitionBgUrl: new URL("../../assets/regions/bg-regions.webp", location.href).href,
    onSearchChange: (query, visibleCount) => {
      const isSearching = Boolean(query);
      document.body.classList.toggle("is-regions-searching", isSearching);
      document.body.classList.toggle("is-regions-searching-many", isSearching && visibleCount >= 5);
    },
  });

  const activateTierFromHash = () => {
    const tier = tierFromHash();
    const button = document.querySelector(`[data-region-tier-filter="${tier}"]`);
    syncTierButtons(tier);
    if (button) button.click();
  };

  document.querySelectorAll("[data-region-tier-filter]").forEach((button) => {
    button.addEventListener("click", () => {
      const tier = button.dataset.regionTierFilter || "plans";
      if (!tierIds.has(tier) || window.location.hash === `#${tier}`) return;
      window.history?.replaceState?.(null, "", `#${tier}`);
    });
  });

  window.addEventListener("hashchange", activateTierFromHash);
  syncTierButtons(tierFromHash());
})();
