/*
  Site développé par phomsay pour zaki.
  Contact Discord : @phomsay671.
  Dev web : phomsay. Admin : sauci.
  Recherche et édition : Zaki & B.
*/

(function () {
  window.KROSMOZ = window.KROSMOZ || {};

  // Moteur partagé des fiches de détail (groupes et régions) : résumé "Biographie",
  // navigation précédent/suivant dans le hero, grille de membres et suggestions,
  // paramétré par page via la configuration fournie par group-detail-overview.js
  // et region-detail-overview.js.
  window.KROSMOZ.detailOverviewEngine = (config) => {
    const cfg = {
      pageClass: "",
      directorySegment: "",
      fallbackTitle: "cet élément",
      membersTitle: "",
      membersLimit: 3,
      entityLabel: "Élément",
      items: [],
      shuffleSuggestions: true,
      suggestionsTitle: "Explorer d'autres éléments",
      suggestionsId: "element-suggestions-title",
      suggestionsLimit: 4,
      indexHref: "index",      indexLabel: "Retour à l'index",
      ...config
    };

    // Exposer les items pour biography-suggestions.js
    if (cfg.directorySegment === 'regions') window.KROSMOZ.regionItems = cfg.items;
    if (cfg.directorySegment === 'groupes') window.KROSMOZ.groupItems = cfg.items;

    const body = document.body;
    if (!body.classList.contains(cfg.pageClass)) return;

    const article = document.querySelector(".region-detail-panel");
    if (!article || article.querySelector(".region-overview-summary")) return;

    const title = document.querySelector(".region-hero-name")?.textContent?.trim() || cfg.fallbackTitle;
    const pathname = window.location.pathname;
    const currentSlug = (pathname.split("/").pop() || "").replace(/\.html$/, "");
    const isDirectoryPage = pathname.includes(`/pages/${cfg.directorySegment}/`);
    const pageBase = isDirectoryPage ? "" : `/pages/${cfg.directorySegment}/`;
    const assetBase = isDirectoryPage ? `../../assets/${cfg.directorySegment}/` : `/assets/${cfg.directorySegment}/`;
    const biographyHref = `${pageBase}${currentSlug}-biographie`;
    const paragraphs = Array.from(article.children).filter((child) => child.tagName === "P");
    const summaryParagraphs = paragraphs.slice(0, 2);

    const charactersTitle = article.querySelector(".region-characters-section h2");
    if (charactersTitle) charactersTitle.textContent = cfg.membersTitle;

    const memberGrid = article.querySelector(".region-characters-grid");
    if (memberGrid) {
      // Supprimer les éléments orphelins (<strong>, <span>) éjectés par les <a> imbriqués
      Array.from(memberGrid.children).forEach((child) => {
        if (child.tagName === "STRONG" || child.tagName === "SPAN") {
          child.remove();
        }
      });
      const cards = Array.from(memberGrid.querySelectorAll(".region-character-card"));
      // Reconstruire proprement chaque carte - supprime les anciens styles
      // personnages.css (position:absolute, min-height, etc.) et crée une
      // structure propre : <a> > img + copy, sans <a> imbriqué.
      cards.forEach((card) => {
        var img = card.querySelector("img");
        var href = card.getAttribute("href") || "#";
        var name = (img && img.alt && img.alt.trim()) || "";
        if (!name) {
          name = href.split("/").pop().replace(/-/g, " ");
        }
        var classLabel = card.dataset.classLabel || "";
        var imgSrc = img ? img.getAttribute("src") : "";
        var imgAlt = img ? (img.alt || name) : name;
        // Retirer la classe character-card (empêche le CSS de base personnages.css
        // de s'appliquer : position:absolute, min-height:360px, etc.)
        card.classList.remove('character-card');
        // Reconstruire le innerHTML complet (img d'abord, puis copy)
        card.innerHTML =
          '<span class="character-card-ring">' +
            '<img src="' + (imgSrc || '') + '" alt="' + imgAlt + '" loading="lazy" decoding="async">' +
          '</span>' +
          '<span class="character-card-copy">' +
            '<strong>' + name + '</strong>' +
            (classLabel ? '<span>' + classLabel + '</span>' : '') +
          '</span>';
      });
      const shuffledCards = cards
        .map((card) => ({ card, seed: Math.random() }))
        .sort((first, second) => first.seed - second.seed)
        .map(({ card }) => card);
      memberGrid.append(...shuffledCards);
      shuffledCards.forEach((card, index) => {
        card.hidden = index >= cfg.membersLimit;
      });
    }

    const summary = document.createElement("section");
    summary.className = "region-overview-summary";
    summary.setAttribute("aria-label", `Résumé de ${title}`);

    const kicker = document.createElement("p");
    kicker.className = "character-overview-kicker";
    kicker.textContent = "RÉSUMÉ";
    summary.appendChild(kicker);

    const copy = document.createElement("div");
    copy.className = "region-overview-copy";
    summaryParagraphs.forEach((paragraph) => copy.appendChild(paragraph));
    summary.appendChild(copy);

    const biographyLink = document.createElement("a");
    biographyLink.className = "character-biography-link region-biography-link";
    biographyLink.href = biographyHref;
    biographyLink.textContent = "Lire la biographie complete";
    summary.appendChild(biographyLink);

    article.prepend(summary);
    const pageLike = article.querySelector(":scope > .page-like");
    if (pageLike) {
      summary.appendChild(pageLike);
    }

    const items = cfg.items;
    const currentIndex = items.findIndex((item) => item.slug === currentSlug);
    const hero = document.querySelector(".region-hero");
    if (hero && currentIndex !== -1 && !hero.querySelector(".region-hero-nav") && items.length > 1) {
      const previousItem = items[(currentIndex - 1 + items.length) % items.length];
      const nextItem = items[(currentIndex + 1) % items.length];

      const previousLink = document.createElement("a");
      previousLink.className = "region-hero-nav region-hero-nav-prev";
      previousLink.href = `${pageBase}${previousItem.slug}`;
      previousLink.setAttribute("aria-label", `${cfg.entityLabel} précédent : ${previousItem.name}`);
      previousLink.title = previousItem.name;
      previousLink.innerHTML = '<span aria-hidden="true">&laquo;</span>';

      const nextLink = document.createElement("a");
      nextLink.className = "region-hero-nav region-hero-nav-next";
      nextLink.href = `${pageBase}${nextItem.slug}`;
      nextLink.setAttribute("aria-label", `${cfg.entityLabel} suivant : ${nextItem.name}`);
      nextLink.title = nextItem.name;
      nextLink.innerHTML = '<span aria-hidden="true">&raquo;</span>';

      const firstHeroChild = hero.firstElementChild;
      hero.insertBefore(previousLink, firstHeroChild);
      hero.insertBefore(nextLink, firstHeroChild);
    }

    if (items.length > 1) {
      const suggestions = document.createElement("section");
      suggestions.className = "character-cross-group-panel region-suggestions-section";
      suggestions.setAttribute("aria-labelledby", cfg.suggestionsId);
      suggestions.innerHTML = `
        <h2 class="character-cross-group-title" id="${cfg.suggestionsId}">${cfg.suggestionsTitle}</h2>
        <div class="character-cross-group-list region-suggestions-grid"></div>
      `;

      const suggestionsGrid = suggestions.querySelector(".region-suggestions-grid");
      let suggestionItems = items.filter((item) => item.slug !== currentSlug);
      if (cfg.shuffleSuggestions) {
        suggestionItems = suggestionItems.sort(() => Math.random() - 0.5);
      }
      suggestionItems
        .slice(0, Number(cfg.suggestionsLimit || 4))
        .forEach((item) => {
          const link = document.createElement("a");
          link.className = "character-cross-group-card region-suggestion-card";
          link.href = `${pageBase}${item.slug}`;
          link.innerHTML = `
            <img src="${assetBase}${item.image}" alt="">
            <span class="character-cross-group-copy">
              <strong>${item.name}</strong>
            </span>
          `;
          suggestionsGrid.appendChild(link);
        });

      article.appendChild(suggestions);
    }

    if (!article.querySelector(".region-index-back-link")) {
      const indexLink = document.createElement("a");
      indexLink.className = "region-back-link region-index-back-link";
      indexLink.href = `${pageBase}${cfg.indexHref}`;
      indexLink.textContent = cfg.indexLabel;
      article.appendChild(indexLink);
    }
  };
})();
