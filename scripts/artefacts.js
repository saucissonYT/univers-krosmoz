/*
  Site développé par phomsay pour zaki.
  Contact Discord : @phomsay671.
  Dev web : phomsay. Admin : sauci.
  Recherche et édition : Zaki & B.
*/

(function () {
  const NOT_FOUND_IMAGE = "../../assets/artefacts/notfound.webp";
  const IMAGE_VERSIONS = {
    "objets/aiguille-d-outre-temps.webp": "20260822-wakfu-objets",
    "objets/cape-de-charon.webp": "20260822-wakfu-objets",
    "objets/caphasard.webp": "20260822-wakfu-objets",
    "objets/cartes-d-ush.webp": "20260822-wakfu-objets",
    "objets/ceinture-des-ombres.webp": "20260821-ceinture-ombres",
    "objets/dagues-sives.webp": "20260822-wakfu-objets",
    "objets/dathura-souvenir.webp": "20260822-wakfu-objets",
    "objets/epaulettes-du-dark-vlad.webp": "20260822-wakfu-objets",
    "objets/espadon-de-tal-kasha.webp": "20260822-wakfu-objets",
    "objets/houppelande-de-nox.webp": "20260822-wakfu-objets",
    "objets/kel-dwa.webp": "20260822-wakfu-objets",
    "objets/lame-de-toross.webp": "20260822-wakfu-objets",
    "objets/mangelame.webp": "20260822-wakfu-objets",
    "objets/memento-mori.webp": "20260822-wakfu-objets",
    "objets/sangles-sanglantes.webp": "20260822-wakfu-objets",
    "objets/sceau-fulgurant.webp": "20260822-wakfu-objets"
  };

  const IMAGE_PATH_OVERRIDES = {
    "souvenir de dathura": "objets/dathura-souvenir.webp"
  };

  const normalize = (value) => String(value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

  const canonicalName = (value) => normalize(value).replace(/^(?:le|la|les|l)\s+/, "");
  const localImagePath = (item) => {
    const category = item?.type === "a" ? "reliques" : "objets";
    const normalizedName = canonicalName(item?.name);
    const slug = normalizedName.replace(/\s+/g, "-");
    const path = IMAGE_PATH_OVERRIDES[normalizedName] || `${category}/${slug}.webp`;
    const version = IMAGE_VERSIONS[path];
    return `../../assets/artefacts/${path}${version ? `?v=${version}` : ""}`;
  };

  const resolveItems = async (items) => {
    const resolved = [];
    let nextIndex = 0;

    const worker = async () => {
      while (nextIndex < items.length) {
        const index = nextIndex;
        nextIndex += 1;
        const source = items[index];
        resolved.push({
          ...source,
          imageUrl: localImagePath(source)
        });
      }
    };

    await Promise.all(Array.from({ length: Math.min(8, items.length) }, worker));
    return resolved;
  };

  const createParagraph = (text) => {
    const paragraph = document.createElement("p");
    String(text || "").split(/(\*\*[^*]+\*\*)/g).forEach((part) => {
      if (!part) return;
      if (part.startsWith("**") && part.endsWith("**")) {
        const strong = document.createElement("strong");
        strong.textContent = part.slice(2, -2);
        paragraph.appendChild(strong);
        return;
      }
      paragraph.appendChild(document.createTextNode(part));
    });
    return paragraph;
  };

  const appendLore = (scroll, lore) => {
    const paragraphs = Array.isArray(lore) ? lore : [lore];
    paragraphs.forEach((paragraph) => scroll.appendChild(createParagraph(paragraph)));
  };

  const appendResolvedItems = (items) => {
    const spread = document.querySelector("[data-bestiary-spread]");
    if (!spread) return;

    const existingNames = new Set(
      Array.from(spread.querySelectorAll("[data-bestiary-page] h2"), (heading) => canonicalName(heading.textContent))
    );

    items.forEach((item) => {
      const key = canonicalName(item.name);
      if (!key || existingNames.has(key)) return;
      existingNames.add(key);

      const category = item.type === "a" ? "reliques" : "objets";
      const titleId = `item-${key.replace(/\s+/g, "-")}-title`;
      const article = document.createElement("article");
      article.className = "bestiary-page-card";
      article.dataset.artifactCategory = category;
      article.dataset.bestiaryPage = "right";
      article.setAttribute("aria-labelledby", titleId);

      const pageNumber = document.createElement("div");
      pageNumber.className = "bestiary-page-number";
      pageNumber.textContent = "";

      const figure = document.createElement("figure");
      figure.className = "bestiary-illustration";
      const image = document.createElement("img");
      image.alt = item.name;
      image.loading = "lazy";
      image.decoding = "async";
      image.onerror = () => {
        const fallback = new URL(NOT_FOUND_IMAGE, document.baseURI).href;
        if (image.src !== fallback) image.src = fallback;
      };
      image.src = item.imageUrl;
      figure.appendChild(image);

      const copy = document.createElement("div");
      copy.className = "bestiary-copy";
      const kicker = document.createElement("p");
      kicker.className = "bestiary-kicker";
      kicker.textContent = item.nature || (category === "reliques"
        ? (normalize(item.name).startsWith("dofus") ? "Dofus" : "Relique")
        : "Objet");
      const title = document.createElement("h2");
      title.id = titleId;
      title.textContent = item.name;
      const rule = document.createElement("div");
      rule.className = "bestiary-rule";
      rule.setAttribute("aria-hidden", "true");
      const scroll = document.createElement("div");
      scroll.className = "bestiary-scroll";
      appendLore(scroll, item.lore);
      copy.append(kicker, title, rule, scroll);
      article.append(pageNumber, figure, copy);
      spread.appendChild(article);
    });
  };

  const initialize = async () => {
    const sourceItems = [
      ...(Array.isArray(window.KROSMOZ_ARTEFACT_ITEMS) ? window.KROSMOZ_ARTEFACT_ITEMS : []),
      ...(Array.isArray(window.KROSMOZ_WAKFU_ARTEFACT_ITEMS) ? window.KROSMOZ_WAKFU_ARTEFACT_ITEMS : [])
    ].reduce((unique, item) => {
      const key = canonicalName(item.name);
      if (key && !unique.some((entry) => canonicalName(entry.name) === key)) unique.push(item);
      return unique;
    }, []);

    try {
      const resolvedItems = await resolveItems(sourceItems);
      appendResolvedItems(resolvedItems);
    } catch {
      // Les fiches déjà présentes restent utilisables si l’API est indisponible.
    }

    window.KROSMOZ.bestiaryEngine({
      modes: ["reliques", "objets"],
      getInitialMode: () => (window.location.hash === "#objets" ? "objets" : "reliques"),
      initialModeData: (allPages) => [
        { mode: "reliques", pages: allPages.filter((page) => page.dataset.artifactCategory !== "objets") },
        { mode: "objets", pages: allPages.filter((page) => page.dataset.artifactCategory === "objets") }
      ],
      modeFromHash: (hash) => (hash === "#objets" ? "objets" : (hash === "#reliques" ? "reliques" : "")),
      urlHash: (mode) => (mode === "objets" ? "#objets" : ""),
      getModeFromLink: (link) => link.dataset.artifactMode || "reliques",
      gridLabel: "Retour a la grille des artefacts",
      natureFallback: "Artefact du Krosmoz",
      entryExtra: ({ page, image }) => ({
        thumbnailSrc: image?.getAttribute("srcset")?.match(/(\S+)\s+640w\b/)?.[1],
        category: page.dataset.artifactCategory === "objets" ? "Objet" : "Relique"
      }),
      popup: {
        appendRelated: (container, entry) => {
          const forms = [
            ["dom-de-pin", "Dom de Pin"],
            ["dofus-sylvestre", "Dofus Sylvestre"],
            ["dofus-verdoyant", "Dofus Verdoyant"]
          ];
          if (!forms.some(([slug]) => slug === entry.urlSlug)) return;
          const line = document.createElement("p");
          line.append("Autres formes · ");
          for (const [slug, title] of forms) {
            if (slug === entry.urlSlug) continue;
            const link = document.createElement("a");
            link.href = "/artefacts/" + slug;
            link.textContent = title;
            if (line.childElementCount) line.append(" · ");
            line.append(link);
          }
          container.append(line);
        },
        eras: null,
        panelTitle: (entry) => (entry.mode === "objets" ? "Fiche objet" : "Fiche relique"),
        fitSummary: false
      },
      search: {
        loadAllModes: false,
        field: "search",
        raceSafe: false,
        showFirstMatch: true,
        resultLabel: (count) => (count === 0 ? "Aucun resultat" : count === 1 ? "1 fiche" : `${count} fiches`)
      },
      transition: {
        async: false,
        flipTarget: null,
        outDelay: 260,
        inDelay: 540
      },
      transitionBgUrl: new URL("../../assets/artefacts/background-artefacts-desature.webp", location.href).href,
      syncLayoutOnModeSwitch: false,
      syncUrlOnDetailSwitch: false,
      legalNoticeLift: false
    });
  };

  initialize();
})();
