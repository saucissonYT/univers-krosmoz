/*
  Site développé par phomsay pour zaki.
  Contact Discord : @phomsay671.
  Dev web : phomsay. Admin : sauci.
  Recherche et édition : Zaki & B.
*/

(function () {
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

  const LOCATION_KEYWORDS = [
    "Plaines d'Amakna",
    "Forêt d'Amakna",
    "Montagne des Craqueleurs",
    "Montagne des Bworks",
    "Montagne de la Gragne",
    "Massif de Cania",
    "Pics de Cania",
    "Plaines de Cania",
    "Village de Gisgoul",
    "Île de Moon",
    "Île des Wabbits",
    "Île d'Otomaï",
    "Île de Groblak",
    "Île des Poissons-Lunes",
    "Île de la Valmeuse",
    "Île de Sakaï",
    "Marais d'Ah Min",
    "Marais des Limbes",
    "Vallée de GreenGrove",
    "Abysses de Sufokia",
    "Monde des Douze",
    "Amakna",
    "Astrub",
    "Bonta",
    "Brâkmar",
    "Sufokia",
    "Tainéla",
    "Frigost",
    "Saharach",
    "Pandala",
    "Cania",
    "Gisgoul",
    "Otomaï",
    "Ombrage",
    "Ladrône",
    "Trouée d'Eni",
    "Donjon",
    "Cavernes",
    "Caverne",
    "Grotte",
    "Grottes",
    "Souterrains",
    "Mines",
    "Marais",
    "Cimetière",
    "Cimetières",
    "Tourbière",
    "Désert",
    "Plaines",
    "Plaine",
    "Forêt",
    "Forêts",
    "Campagnes",
    "Champs",
    "Montagne",
    "Village",
    "Villages",
    "Rivage",
    "Rivages",
    "Côtes",
    "Littoral",
    "Lac",
    "Rivière",
    "Abysses",
    "Océan",
    "Vallée",
    "Égouts"
  ];

  const GENERIC_LOCATION = "Monde des Douze";

  const getEntryLocation = (page) => {
    const explicit = page.dataset.bestiaryLocation?.trim();
    if (explicit) return explicit;

    const text = page.textContent ? page.textContent.replace(/\s+/g, " ") : "";
    if (!text) return GENERIC_LOCATION;

    const keywords = [...LOCATION_KEYWORDS].sort((a, b) => b.length - a.length);
    const sentences = text.split(/(?<=[.!?…])\s+/).map((sentence) => sentence.trim()).filter(Boolean);

    let generic = "";
    for (const sentence of sentences) {
      const matches = [];
      for (const keyword of keywords) {
        if (keyword === GENERIC_LOCATION) continue;
        if (matches.some((match) => match.includes(keyword))) continue;
        const pattern = new RegExp(`\\b${keyword.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i");
        if (pattern.test(sentence)) {
          matches.push(keyword);
          if (matches.length >= 2) break;
        }
      }
      if (matches.length) {
        return matches[0] + (matches[1] ? `, ${matches[1]}` : "");
      }
      if (!generic && new RegExp(`\\b${GENERIC_LOCATION}\\b`, "i").test(sentence)) {
        generic = GENERIC_LOCATION;
      }
    }

    return generic || GENERIC_LOCATION;
  };

  const FAMILY_VARIETIES = {
    abraknyde: {
      title: "Les Abraknydes",
      items: [
        { name: "Abrasif le décapant", image: "/assets/bestiaire/varietes/abrasif-le-decapant.webp" },
        { name: "Abribus le Protecteur", image: "/assets/bestiaire/varietes/abribus-le-protecteur.webp" },
        { name: "Abraknyde Dominant", image: "/assets/bestiaire/varietes/abraknyde-dominant.webp" },
        { name: "Abraknyde Ancestral", image: "/assets/bestiaire/varietes/abraknyde-ancestral.webp" },
        { name: "Abragland", image: "/assets/bestiaire/varietes/abragland.webp" },
        { name: "Tronknyde Sombre", image: "/assets/bestiaire/varietes/tronknyde-sombre.webp" },
        { name: "Abraknyde Sombre", image: "/assets/bestiaire/varietes/abraknyde-sombre.webp" },
        { name: "Abraknyde Sombre Dominant", image: "/assets/bestiaire/varietes/abraknyde-sombre-dominant.webp" }
      ]
    },
    arakne: {
      title: "Les Araknes",
      items: [
        { name: "Petite Arakne", image: "/assets/bestiaire/varietes/petite-arakne.webp" },
        { name: "Arakne Poilue", image: "/assets/bestiaire/varietes/arakne-poilue.webp" },
        { name: "Abrakne Kadabrakne la Magicienne", image: "/assets/bestiaire/varietes/abrakne-kadabrakne-la-magicienne.webp" },
        { name: "Arakne Dominant", image: "/assets/bestiaire/varietes/arakne-dominant.webp" },
        { name: "Arakne Majeur", image: "/assets/bestiaire/varietes/arakne-majeur.webp" },
        { name: "Arakne Majeur Dofus", image: "/assets/bestiaire/varietes/arakne-majeur-dofus.webp" },
        { name: "Araknotron", image: "/assets/bestiaire/varietes/araknotron.webp" },
        { name: "Arakne Dofus", image: "/assets/bestiaire/varietes/arakne-dofus.webp" },
        { name: "Arapex", image: "/assets/bestiaire/varietes/arapex.webp" },
        { name: "Arakmutée", image: "/assets/bestiaire/varietes/arakmutee.webp" },
        { name: "Arakne Céleste", image: "/assets/bestiaire/varietes/arakne-celeste.webp" },
        { name: "Araknelle", image: "/assets/bestiaire/varietes/araknelle.webp" }
      ]
    }
  };

  window.KROSMOZ.bestiaryEngine({
    modes: ["monsters", "boss"],
    getInitialMode: (hunter) => (hunter?.dataset.bestiaryMode === "boss" ? "boss" : "monsters"),
    initialModeData: (allPages, initialMode) => [{ mode: initialMode, pages: allPages }],
    modeFromHash: (hash) => (hash === "#boss" ? "boss" : ""),
    urlHash: (mode) => (mode === "boss" ? "#boss" : ""),
    getModeFromLink: (link) => (/#boss(?:$|[?#])/.test(link.getAttribute("href") || "") ? "boss" : "monsters"),
    modeLabels: {
      monsters: {
        list: "Index des créatures",
        previous: "Monstres précédents",
        next: "Monstres suivants"
      },
      boss: {
        list: "Index des boss",
        previous: "Boss précédents",
        next: "Boss suivants"
      }
    },
    gridLabel: "Retour à la grille du bestiaire",
    natureFallback: "Créature du Monde des Douze",
    entryExtra: ({ page, mode }) => ({
      era: page.dataset.bestiaryEra || "dofus",
      location: getEntryLocation(page),
      family: page.dataset.bestiaryFamily || ""
    }),
    popup: {
      eras: {
        images: {
          dofus: "/assets/bestiaire/era-dofus.webp",
          wakfu: "/assets/bestiaire/era-wakfu.webp"
        },
        labels: {
          dofus: "Ère des Dofus",
          wakfu: "Ère de Wakfu"
        },
        badges: (era) => {
          if (era === "both") return ["dofus", "wakfu"];
          return [era || "dofus"];
        }
      },
      varieties: {
        title: (entry) => FAMILY_VARIETIES[entry.family]?.title || "Variétés",
        getFor: (entry) => FAMILY_VARIETIES[entry.family]?.items || null
      },
      panelTitle: (entry) => (entry.mode === "boss" ? "Fiche boss" : "Fiche monstre"),
      fitSummary: true
    },
    search: {
      loadAllModes: true,
      field: "titleSearch",
      raceSafe: true,
      showFirstMatch: false,
      resultLabel: (count) => (count === 0 ? "Aucun résultat" : count === 1 ? "1 résultat" : `${count} résultats`)
    },
    transition: {
      async: true,
      flipTarget: (mode) => (mode === "boss" ? "wakfu" : "dofus"),
      outDelay: 420,
      inDelay: 420
    },
    transitionBgUrl: new URL("../../assets/bestiaire/backgrounds/bg-bestiaire.webp", location.href).href,
    syncLayoutOnModeSwitch: true,
    syncUrlOnDetailSwitch: true,
    legalNoticeLift: true
  });

  initBackToTop();
})();
