/*
  Site développé par phomsay pour zaki.
  Contact Discord : @phomsay671.
  Dev web : phomsay. Admin : sauci.
  Recherche et édition : Zaki & B.
*/

(function () {
  const searchInput = document.getElementById("lexicon-search-input");
  const category = document.getElementById("lexicon-category");
  const options = Array.from(category.querySelectorAll('button[data-value]'));
  const currentLabel = category.querySelector('strong');
  let activeCategory = "all";

  const selectCategory = (value) => {
    activeCategory = value;
    for (const option of options) {
      const selected = option.dataset.value === value;
      option.setAttribute("aria-pressed", String(selected));
      if (selected) currentLabel.textContent = option.textContent;
    }
  };

  const list = document.querySelector("[data-lexicon-list]");
  const indexLetters = Array.from(document.querySelectorAll("[data-letter-target]"));
  const backToTop = document.querySelector(".back-to-top");
  const baseEntries = Array.isArray(window.KROSMOZ_LEXICON_ENTRIES) ? window.KROSMOZ_LEXICON_ENTRIES : [];
  const chronicleEntries = Array.isArray(window.KROSMOZ_CHRONICLE_LEXICON_ENTRIES) ? window.KROSMOZ_CHRONICLE_LEXICON_ENTRIES : [];

  const normalizeSearch = (value) => window.KROSMOZ?.helpers?.normalizeSearch?.(value) ?? String(value || "");

  const slugifyLexiconEntry = (value) => normalizeSearch(value)
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

  const entriesById = new Map(baseEntries.map(entry => [entry.id || slugifyLexiconEntry(entry.title), entry]));
  chronicleEntries.forEach(entry => {
    const id = entry.id || slugifyLexiconEntry(entry.title);
    if (!entriesById.has(id)) entriesById.set(id, entry);
  });
  const entriesData = Array.from(entriesById.values())
    .sort((a, b) => a.title.localeCompare(b.title, "fr", { sensitivity: "base" }));

  // Accepte aussi les anciennes ancres et les variantes accentuées des noms.
  const entryTargets = new Map();
  const targetKey = value => slugifyLexiconEntry(value).replace(/-/g, "");
  entriesData.forEach(entry => {
    const id = entry.id || slugifyLexiconEntry(entry.title);
    [id, entry.title, ...(entry.aliases || [])].forEach(name => entryTargets.set(targetKey(name), id));
  });

  const resolveEntryId = fragment => {
    let decoded;
    try { decoded = decodeURIComponent(fragment); } catch { return null; }
    return entriesById.has(decoded) ? decoded : entryTargets.get(targetKey(decoded)) || null;
  };

  const buildSearchText = (entry) => normalizeSearch([
    entry.title,
    ...(entry.aliases || []),
    entry.type,
    entry.description
  ].join(" "));

  const renderEntries = () => {
    if (!list) {
      return;
    }

    const fragment = document.createDocumentFragment();
    let currentLetter = "";

    entriesData.forEach((entry) => {
      const entryLetter = normalizeSearch(entry.title).charAt(0).toUpperCase();
      if (entryLetter && entryLetter !== currentLetter) {
        currentLetter = entryLetter;
        const letter = document.createElement("div");
        letter.className = "lexicon-letter";
        letter.dataset.letter = currentLetter;
        letter.textContent = currentLetter;
        fragment.append(letter);
      }

      const article = document.createElement("article");
      article.className = "lexicon-entry";
      article.dataset.category = entry.category || "";
      article.dataset.letter = currentLetter;
      article.dataset.search = buildSearchText(entry);

      const slug = entry.id || slugifyLexiconEntry(entry.title);
      if (slug) {
        article.id = slug;
      }

      const head = document.createElement("div");
      head.className = "lexicon-entry-head";

      const type = document.createElement("span");
      type.className = "lexicon-entry-type";
      type.textContent = entry.type || entry.category || "";

      const title = document.createElement("h2");
      title.textContent = entry.title || "";

      const description = document.createElement("p");
      description.textContent = entry.description || "";

      head.append(type, title);
      article.append(head, description);
      fragment.append(article);
    });

    list.replaceChildren(fragment);
  };

  renderEntries();

  const entries = Array.from(document.querySelectorAll(".lexicon-entry"));
  const letters = Array.from(document.querySelectorAll(".lexicon-letter"));

  indexLetters.forEach((button) => {
    const hasSection = Boolean(document.querySelector(`.lexicon-letter[data-letter="${button.dataset.letterTarget}"]`));
    button.disabled = !hasSection;
  });

  const refreshLexicon = () => {
    const query = normalizeSearch((searchInput?.value || "").trim());

    entries.forEach((entry) => {
      const matchesFilter = activeCategory === "all" || entry.dataset.category === activeCategory;
      const matchesSearch = !query || normalizeSearch(entry.dataset.search).includes(query);
      entry.hidden = !(matchesFilter && matchesSearch);
    });

    letters.forEach((letter) => {
      let sibling = letter.nextElementSibling;
      let hasVisibleEntry = false;

      while (sibling && !sibling.classList.contains("lexicon-letter")) {
        if (sibling.classList.contains("lexicon-entry") && !sibling.hidden) {
          hasVisibleEntry = true;
          break;
        }

        sibling = sibling.nextElementSibling;
      }

      letter.hidden = !hasVisibleEntry;
    });
  };

  for (const option of options) {
    option.addEventListener("click", () => {
      selectCategory(option.dataset.value);
      category.open = false;
      category.querySelector("summary").focus({ preventScroll: true });
      refreshLexicon();
    });
  }

  indexLetters.forEach((button) => {
    button.addEventListener("click", () => {
      if (searchInput) {
        searchInput.value = "";
      }

      selectCategory("all");
      refreshLexicon();

      const target = document.querySelector(`.lexicon-letter[data-letter="${button.dataset.letterTarget}"]`);
      if (!target) {
        return;
      }

      target.scrollIntoView({ behavior: "smooth", block: "start" });
      indexLetters.forEach((item) => item.classList.remove("active"));
      button.classList.add("active");
    });
  });

  if (searchInput) {
    searchInput.addEventListener("input", refreshLexicon);

    const initialQuery = new URLSearchParams(window.location.search).get("q");
    if (initialQuery) {
      searchInput.value = initialQuery;
    }
  }

  const scrollToTargetEntry = () => {
    const targetId = resolveEntryId(window.location.hash.slice(1));
    if (!targetId) {
      return;
    }

    const target = document.getElementById(targetId);
    if (!target || !target.classList.contains("lexicon-entry")) {
      return;
    }

    if (target.hidden) {
      if (searchInput) searchInput.value = "";
      selectCategory("all");
      refreshLexicon();
    }
    indexLetters.forEach((item) => item.classList.toggle("active", item.dataset.letterTarget === target.dataset.letter));
    target.scrollIntoView({ behavior: "smooth", block: "center" });
  };

  if (backToTop) {
    window.addEventListener("scroll", () => {
      backToTop.classList.toggle("is-visible", window.scrollY > 520);
    }, { passive: true });

    backToTop.addEventListener("click", () => {
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  }

  refreshLexicon();
  window.addEventListener("hashchange", scrollToTargetEntry);
  window.setTimeout(scrollToTargetEntry, 80);
}());
