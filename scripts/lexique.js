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
  const pages = new URL("../pages/", document.currentScript.src);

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

  const decodeFragment = fragment => {
    try { return decodeURIComponent(fragment); } catch { return ""; }
  };
  const resolveEntryId = fragment => {
    const decoded = decodeFragment(fragment);
    return entriesById.has(decoded) ? decoded : entryTargets.get(targetKey(decoded)) || null;
  };

  // Le serveur ne reçoit pas les ancres des anciens liens vers le lexique.
  const formerCharacters = new Map([
    "atilah-stroud", "brumenie", "chinopet", "ekmo", "elexter", "infectious",
    "jackapal", "jeanjean", "naima", "pashups", "pedili", "robber-smisse",
    "shak-shaka", "shura", "silas", "swen-flowa", "major-qiu", "chene-mou",
    "corbeau-noir", "dragon-cochon", "moon", "nogord-l-ezarale", "roi-nidas", "wa-wabbit", "tiama"
  ].map(slug => [targetKey(slug), slug]));
  formerCharacters.set(targetKey("Nogord l'Ézarélé"), "nogord-l-ezarale");
  formerCharacters.set(targetKey("Atilah"), "atilah-stroud");
  formerCharacters.set(targetKey("Ekmo le Boucher"), "ekmo");

  const redirectFormerCharacter = () => {
    const fragment = window.location.hash.slice(1);
    if (!fragment || resolveEntryId(fragment)) return false;
    const slug = formerCharacters.get(targetKey(decodeFragment(fragment)));
    if (!slug) return false;
    window.location.replace(new URL("personnages/" + slug, pages).href);
    return true;
  };

  const buildSearchText = (entry) => normalizeSearch([
    entry.title,
    ...(entry.aliases || []),
    entry.type,
    entry.description,
    ...Object.values(entry.links || {})
  ].join(" "));

  const lexiconDescription = (entry, query) => {
    const text = entry.description || "";
    if (!query || !entry.aliases?.length || normalizeSearch(entry.title).includes(query)
      || normalizeSearch(text).includes(query)) return text;
    const alias = entry.aliases.find(name => normalizeSearch(name).includes(query));
    return alias ? [text, "Autre nom", alias].filter(Boolean).join(" · ") : text;
  };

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
      article.append(head);
      if (entry.image && entry.imageCaption) {
        const preview = document.createElement("a");
        preview.className = "lexicon-illustration";
        preview.href = new URL(".." + entry.image, pages).href;
        preview.target = "_blank";
        preview.rel = "noopener";
        preview.title = "Ouvrir l’illustration dans un nouvel onglet";

        const image = document.createElement("img");
        image.loading = "lazy";
        image.decoding = "async";
        image.alt = "";
        image.src = preview.href;

        const caption = document.createElement("span");
        caption.textContent = entry.imageCaption;
        preview.append(image, caption);
        article.append(preview);
      }
      article.append(description);
      appendLinks(article, entry);
      fragment.append(article);
    });

    list.replaceChildren(fragment);
  };

  // Une relation entre deux notices se déclare une seule fois.
  const neighbours = new Map();
  const connect = (from, to) => {
    if (!neighbours.has(from)) neighbours.set(from, new Set());
    neighbours.get(from).add(to);
  };
  for (const [id, entry] of entriesById) {
    for (const other of entry.related || []) {
      if (other === id || !entriesById.has(other)) continue;
      connect(id, other);
      connect(other, id);
    }
  }

  const linkedPage = new URLSearchParams(location.search).get("lie");
  const linkedEntries = linkedPage ? entriesData.filter(entry => Object.hasOwn(entry.links || {}, linkedPage)) : [];
  let selectedLabel = linkedEntries[0]?.links[linkedPage];
  if (selectedLabel) {
    const categories = new Set(linkedEntries.map(entry => entry.category));
    selectCategory(categories.size === 1 ? linkedEntries[0].category : "all");
    const scope = document.querySelector(".lexicon-scope");
    scope.querySelector("strong").textContent = selectedLabel;
    scope.hidden = false;
  }

  const clearScope = () => {
    if (!selectedLabel) return;
    selectedLabel = null;
    document.querySelector(".lexicon-scope").hidden = true;
    const url = new URL(location.href);
    url.searchParams.delete("lie");
    history.replaceState(null, "", url);
  };

  const appendLinks = (article, entry) => {
    const links = document.createElement("div");
    links.className = "lexicon-links";
    const add = (href, text, title) => {
      const link = document.createElement("a");
      link.href = href;
      // Garder le texte et les marques dans un même bloc du lien flex.
      const label = document.createElement("span");
      label.textContent = text;
      link.append(label);
      link.title = title + text;
      links.append(link);
    };
    for (const [path, label] of Object.entries(entry.links || {})) {
      if (!/^(histoire|regions|personnages|groupes)\/[a-z0-9-]+$/.test(path)) continue;
      const url = new URL(path, pages);
      if (path.startsWith("histoire/")) url.searchParams.set("lecture", "1");
      add(url.href, label, "Lire la fiche de ");
    }
    for (const neighbour of neighbours.get(article.id) || []) {
      // Un renvoi hors de la sélection doit permettre de revenir au filtre précédent.
      const prefix = selectedLabel || location.search ? new URL("lexique", pages).href : "";
      add(prefix + "#" + neighbour, entriesById.get(neighbour).title, "Dans le lexique · ");
    }
    if (links.childElementCount) article.append(links);
  };

  if (redirectFormerCharacter()) return;
  renderEntries();

  const entries = Array.from(document.querySelectorAll(".lexicon-entry"));
  const letters = Array.from(document.querySelectorAll(".lexicon-letter"));

  const refreshLexicon = (revealTarget = false) => {
    if (revealTarget === true) clearScope();
    const query = normalizeSearch((searchInput?.value || "").trim());
    // Accepter aussi « d Ogrest » et « l Ézarélé » sans modifier les noms ni les ancres.
    const joined = query.replace(/\b([dl]) (?=[a-z])/g, "$1");

    entries.forEach((entry) => {
      const matchesFilter = activeCategory === "all" || entry.dataset.category === activeCategory;
      const matchesSearch = !query || entry.dataset.search.includes(query)
        || (joined !== query && entry.dataset.search.includes(joined));
      const matchesPage = !selectedLabel || Object.hasOwn(entriesById.get(entry.id).links || {}, linkedPage);
      entry.hidden = !(matchesPage && matchesFilter && matchesSearch);
      if (!entry.hidden) {
        const { highlightSearch } = window.KROSMOZ.helpers;
        const description = entry.querySelector("p");
        if (description && (query || description.childElementCount)) {
          highlightSearch(description, lexiconDescription(entriesById.get(entry.id), query), [query]);
        }
        for (const label of entry.querySelectorAll(".lexicon-links a > span")) {
          if (query || label.childElementCount) highlightSearch(label, label.textContent, [query]);
        }
      }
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
    indexLetters.forEach(button => {
      button.disabled = !letters.some(letter => !letter.hidden && letter.dataset.letter === button.dataset.letterTarget);
    });
    document.querySelector(".lexicon-empty").hidden = entries.some(entry => !entry.hidden);
  };

  for (const option of options) {
    option.addEventListener("click", () => {
      clearScope();
      selectCategory(option.dataset.value);
      category.open = false;
      category.querySelector("summary").focus({ preventScroll: true });
      refreshLexicon();
    });
  }

  indexLetters.forEach((button) => {
    button.addEventListener("click", () => {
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
      refreshLexicon(true);
    }
    indexLetters.forEach((item) => item.classList.toggle("active", item.dataset.letterTarget === target.dataset.letter));
    target.scrollIntoView({ behavior: "instant", block: "center" });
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
  window.addEventListener("hashchange", () => {
    if (!redirectFormerCharacter()) scrollToTargetEntry();
  });
  if (window.location.hash) {
    // Laisser le navigateur terminer son défilement natif vers l’ancre avant
    // de centrer la notice avec les dimensions définitives des polices.
    window.addEventListener("load", async () => {
      await document.fonts.ready;
      requestAnimationFrame(() => requestAnimationFrame(scrollToTargetEntry));
    }, { once: true });
  }
}());
