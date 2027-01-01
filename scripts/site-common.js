/*
  Site développé par phomsay pour zaki.
  Contact Discord : @phomsay671.
  Dev web : phomsay. Admin : sauci.
  Recherche et édition : Zaki & B.
*/

(function () {
  const ANALYTICS_ID = "G-ENCHQ15LHS";
  const PAGE_LIKE_REFRESH_INTERVAL_MS = 0;
  const PAGE_LIKE_ACTION_COOLDOWN_MS = 1500;

  const stripFileName = (pathname) => pathname.replace(/[^/]*$/, "");
  const currentPath = new URL(window.location.href).pathname;
  const basePath = stripFileName(currentPath);
  const rootUrl = new URL(document.currentScript ? "../" : "./", document.currentScript ? document.currentScript.src : window.location.href);

  const isLocalPreview = ["localhost", "127.0.0.1", "[::1]"].includes(location.hostname);
  const overviewPath = "/pages/chronologies/oeuvre-detail";

  // En développement, un serveur démarré avant la mise à jour du catalogue
  // peut encore renvoyer 404 pour une œuvre disponible dans le navigateur.
  async function resolveOverview(url) {
    if (isLocalPreview) {
      const response = await fetch(url, { method: "HEAD" }).catch(() => null);
      if (response?.status === 404) {
        url.searchParams.set("apercu", url.searchParams.get("work"));
        url.searchParams.delete("work");
      }
    }
    return url.href;
  }

  // Les anciennes adresses des livres étaient aussi des liens de présentation.
  // Une demande explicite de lecture ou un lien vers un passage garde le récit.
  if (document.body?.classList.contains("history-work-page")
      && new URLSearchParams(location.search).get("lecture") !== "1"
      && !document.getElementById(location.hash.slice(1))) {
    const slug = currentPath.split("/").pop().replace(/\.html$/i, "");
    const overview = new URL(overviewPath, rootUrl);
    overview.searchParams.set("work", slug);
    document.documentElement.hidden = true;
    resolveOverview(overview).then((href) => location.replace(href));
    return;
  }

  if (isLocalPreview) {
    document.addEventListener("click", (event) => {
      if (event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const link = event.target.closest("a[href]");
      if (!link || link.target || link.origin !== location.origin || link.pathname !== overviewPath) return;
      const url = new URL(link.href);
      if (!url.searchParams.has("work")) return;
      event.preventDefault();
      resolveOverview(url).then((href) => location.assign(href));
    });
  }

  const links = [
    {
      label: "Chronologie",
      href: "pages/chronologies/chronologie-historique",
      match: ["/pages/chronologies/chronologie-historique", "/pages/chronologies/chronologie-oeuvres", "/pages/histoire/"],
      items: [
        { label: "Récit", href: "pages/histoire/histoire-krosmoz" },
        { label: "Histoire", href: "pages/chronologies/chronologie-historique" },
        { label: "Œuvres", href: "pages/chronologies/chronologie-oeuvres" }
      ]
    },
    {
      label: "Œuvres",
      href: "pages/chronologies/oeuvres",
      match: ["/pages/chronologies/oeuvres", "/pages/chronologies/oeuvre-detail"],
      items: [
        { label: "Animation", href: "pages/chronologies/oeuvres#animation" },
        { label: "Jeux", href: "pages/chronologies/oeuvres#jeux" },
        { label: "Webtoon", href: "pages/chronologies/oeuvres#webtoon" },
        { label: "BD & comics", href: "pages/chronologies/oeuvres#bd" },
        { label: "Romans & livres-jeux", href: "pages/chronologies/oeuvres#romans" }
      ]
    },
    {
      label: "Encyclopédie",
      href: "personnages",
      match: ["/personnages", "/pages/personnages", "/bestiaire", "/artefacts", "/pages/artefacts/"],
      items: [
        { label: "Personnages", href: "personnages" },
        { label: "Groupes", href: "personnages#groupes" },
        { label: "Monstres", href: "bestiaire" },
        { label: "Boss", href: "bestiaire#boss" },
        { label: "Créatures", href: "bestiaire#creatures" },
        { label: "Reliques", href: "artefacts#reliques" },
        { label: "Objets", href: "artefacts#objets" }
      ]
    },
    {
      label: "Régions",
      href: "pages/regions",
      match: "/pages/regions",
      items: [
        { label: "Plans", href: "pages/regions#plans" },
        { label: "Dimensions", href: "pages/regions#dimensions" },
        { label: "Mondes", href: "pages/regions#monde" }
      ]
    },
    {
      label: "Autres",
      match: ["/lexique", "/pages/lexique", "/pages/media/galerie", "/jeux", "/pages/media/arbre-affinites"],
      items: [
        { label: "Lexique", href: "lexique" },
        { label: "Galerie", href: "pages/media/galerie" },
        { label: "Jeux", href: "jeux" },
        { label: "Arbre des affinités", href: "pages/media/arbre-affinites" }
      ]
    },
    { label: "Contactez-nous", href: "contact", match: ["/contact", "/pages/contact/"] }
  ];

  const socialLinks = [
    {
      label: "YouTube",
      href: "https://www.youtube.com/@ZakiWakfu",
      path: "M21.6 7.2a3 3 0 0 0-2.1-2.1C17.7 4.6 12 4.6 12 4.6s-5.7 0-7.5.5a3 3 0 0 0-2.1 2.1A31.2 31.2 0 0 0 2 12a31.2 31.2 0 0 0 .4 4.8 3 3 0 0 0 2.1 2.1c1.8.5 7.5.5 7.5.5s5.7 0 7.5-.5a3 3 0 0 0 2.1-2.1A31.2 31.2 0 0 0 22 12a31.2 31.2 0 0 0-.4-4.8ZM10 15.4V8.6l5.7 3.4L10 15.4Z"
    },
    {
      label: "Discord",
      href: "https://discord.gg/5Hcf5MZjPP",
      path: "M19.5 5.4A16.2 16.2 0 0 0 15.4 4l-.5 1.1a14.7 14.7 0 0 0-5.8 0L8.6 4a16.2 16.2 0 0 0-4.1 1.4C2 9.1 1.4 12.7 1.7 16.2A16.5 16.5 0 0 0 6.7 19l1.1-1.8a10.6 10.6 0 0 1-1.7-.8l.4-.3a11.7 11.7 0 0 0 11 0l.4.3a10.6 10.6 0 0 1-1.7.8l1.1 1.8a16.5 16.5 0 0 0 5-2.8c.4-4-.6-7.6-2.8-10.8ZM8.8 14.1c-.9 0-1.6-.8-1.6-1.8s.7-1.8 1.6-1.8 1.6.8 1.6 1.8-.7 1.8-1.6 1.8Zm6.4 0c-.9 0-1.6-.8-1.6-1.8s.7-1.8 1.6-1.8 1.6.8 1.6 1.8-.7 1.8-1.6 1.8Z"
    },
    {
      label: "X",
      href: "https://x.com/UniversKrosmoz",
      path: "M14.4 10.2 22.1 1h-1.8l-6.7 8-5.4-8H2l8.1 12L2 23h1.8l7.1-8.5 5.7 8.5H22l-7.6-12.8Zm-2.5 3-1-.1L4.4 2.4h2.9l5.3 8.8 1 .1 6.8 10.4h-2.9l-5.6-8.5Z"
    },
    {
      label: "Instagram",
      href: "https://www.instagram.com/universkrosmoz/",
      path: "M8 2h8a6 6 0 0 1 6 6v8a6 6 0 0 1-6 6H8a6 6 0 0 1-6-6V8a6 6 0 0 1 6-6Zm0 2a4 4 0 0 0-4 4v8a4 4 0 0 0 4 4h8a4 4 0 0 0 4-4V8a4 4 0 0 0-4-4H8Zm4 3a5 5 0 1 1 0 10 5 5 0 1 1 0-10Zm0 2a3 3 0 1 0 0 6 3 3 0 1 0 0-6Zm5.3-3.5a1.2 1.2 0 1 1 0 2.4 1.2 1.2 0 1 1 0-2.4Z"
    }
  ];

  window.KROSMOZ = window.KROSMOZ || {};
  window.KROSMOZ.socialLinks = socialLinks;
  if (isLocalPreview && currentPath === overviewPath) {
    window.KROSMOZ.previewWork = new URLSearchParams(location.search).get("apercu");
  }

  const sharedSplitSentences = (text) => {
    const normalizedText = (text || "").replace(/\s+/g, " ").trim();
    if (!normalizedText) return [];
    return normalizedText.match(/[^.!?…]+(?:[.!?…]+|$)/g)
      ?.map((sentence) => sentence.trim())
      .filter(Boolean) || [normalizedText];
  };

  const sharedToRoman = (value) => {
    const numerals = [
      ["M", 1000],
      ["CM", 900],
      ["D", 500],
      ["CD", 400],
      ["C", 100],
      ["XC", 90],
      ["L", 50],
      ["XL", 40],
      ["X", 10],
      ["IX", 9],
      ["V", 5],
      ["IV", 4],
      ["I", 1]
    ];

    let remaining = value;
    let result = "";

    numerals.forEach(([symbol, number]) => {
      while (remaining >= number) {
        result += symbol;
        remaining -= number;
      }
    });

    return result;
  };

  const sharedParisDateFormatter = new Intl.DateTimeFormat("fr-FR", {
      timeZone: "Europe/Paris",
      year: "numeric",
      month: "2-digit",
      day: "2-digit"
    });

  const sharedParisDateParts = (date = new Date()) => {
    const parts = sharedParisDateFormatter.formatToParts(date);
    return Object.fromEntries(parts.map((part) => [part.type, part.value]));
  };

  const sharedDayKey = (date = new Date()) => {
    const parts = sharedParisDateParts(date);
    return `${parts.year}-${parts.month}-${parts.day}`;
  };

  const sharedPreviousDayKey = (key) => {
    const [year, month, day] = key.split("-").map(Number);
    const previous = new Date(Date.UTC(year, month - 1, day - 1));
    return `${previous.getUTCFullYear()}-${String(previous.getUTCMonth() + 1).padStart(2, "0")}-${String(previous.getUTCDate()).padStart(2, "0")}`;
  };

  const sharedIndexForKey = (key, length) => {
    let hash = 2166136261;

    for (const ch of key) {
      hash ^= ch.charCodeAt(0);
      hash = Math.imul(hash, 16777619);
    }

    return Math.abs(hash) % length;
  };

  const sharedEscapeHtml = (value) => String(value ?? "").replace(/[&<>"']/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    "\"": "&quot;",
    "'": "&#39;"
  }[char]));

  const sharedNormalize = (value) => String(value ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase("fr")
    .trim();

  // Variante robuste pour la recherche et le matching (DLE, lexique, galerie…) :
  // supprime aussi les apostrophes et aplatit les espaces multiples.
  const sharedNormalizeSearch = (value) => sharedNormalize(value)
    .replace(/[’']/g, "")
    .replace(/\s+/g, " ")
    .trim();

  // Les indices de recherche ignorent les accents et les apostrophes.
  // Retrouver les caractères d'origine pour ne pas altérer le texte affiché.
  const highlightSearch = (element, value, terms) => {
    const text = value.trim();
    const normalized = sharedNormalizeSearch(text).replace(/œ/g, "oe");
    const ranges = [];
    for (const term of new Set(terms.map(value => value.replace(/œ/g, "oe")))) {
      if (!term) continue;
      let start = normalized.indexOf(term);
      while (start !== -1) {
        ranges.push([start, start + term.length]);
        start = normalized.indexOf(term, start + term.length);
      }
    }
    if (!ranges.length) {
      if (element.childElementCount || element.textContent !== value) element.textContent = value;
      return;
    }

    const chars = [];
    for (const match of text.matchAll(/\s+|[^’'\u0300-\u036f][\u0300-\u036f]*/g)) {
      chars.push(match);
      // Les deux positions de « oe » désignent le même caractère affiché.
      if (/^[œŒ]/.test(match[0])) chars.push(match);
    }
    const parts = [];
    let cursor = 0;
    for (const [start, end] of ranges.sort((a, b) => a[0] - b[0] || b[1] - a[1])) {
      const first = chars[start];
      const last = chars[end - 1];
      if (!first || !last) continue;
      const stop = last.index + last[0].length;
      if (stop <= cursor) continue;
      if (first.index > cursor) parts.push(text.slice(cursor, first.index));
      const mark = document.createElement("mark");
      mark.className = "search-match";
      mark.textContent = text.slice(Math.max(first.index, cursor), stop);
      parts.push(mark);
      cursor = stop;
    }
    if (cursor < text.length) parts.push(text.slice(cursor));
    element.replaceChildren(...parts);
  };

  // Limiter les longues grilles à la zone visible et aux prochaines lignes.
  // Un observateur par liste permet de libérer les anciennes cartes au filtrage.
  const createImageLoader = (assign = (image, url) => { image.src = url; }) => {
    const pending = new WeakMap();
    const observer = typeof IntersectionObserver === "function"
      ? new IntersectionObserver((entries) => {
          for (const entry of entries) {
            if (!entry.isIntersecting) continue;
            const image = entry.target;
            observer.unobserve(image);
            const url = pending.get(image);
            pending.delete(image);
            if (url && image.isConnected) assign(image, url, entry);
          }
        }, { rootMargin: "350px 0px" })
      : null;
    return {
      load(image, url, immediate = false) {
        if (!url) return;
        if (!observer || immediate) {
          assign(image, url);
          return;
        }
        pending.set(image, url);
        observer.observe(image);
      },
      clear() {
        observer?.disconnect();
        observer?.takeRecords();
      }
    };
  };

  // La recherche, la galerie et les fiches réutilisent la même requête sur une page.
  let characterIndex;
  const loadCharacterIndex = () => {
    if (!characterIndex) {
      characterIndex = fetch(new URL("data/personnages/character-links.json", rootUrl))
        .then(response => {
          if (!response.ok) throw new Error("Index des personnages indisponible");
          return response.json();
        })
        .catch(error => {
          characterIndex = null;
          throw error;
        });
    }
    return characterIndex;
  };

  // La sélection ne sert qu'au prochain affichage de la rubrique dans cet onglet.
  const searchSelectionKey = "krosmoz:search-selection";
  let searchPage;
  const registerSearchTarget = (section, open) => {
    searchPage = { section, open };
    let selection;
    try {
      const saved = window.sessionStorage.getItem(searchSelectionKey);
      if (!saved) return;
      window.sessionStorage.removeItem(searchSelectionKey);
      selection = JSON.parse(saved);
    } catch {
      return;
    }
    if (selection?.section === section && selection.hash === window.location.hash
      && selection.expires > Date.now() && typeof selection.title === "string") {
      open(selection);
    }
  };

  const selectSearchTarget = (selection, onStorageError) => {
    if (searchPage?.section === selection.section) {
      searchPage.open(selection);
      return true;
    }
    try {
      window.sessionStorage.setItem(searchSelectionKey, JSON.stringify({
        ...selection, expires: Date.now() + 60000
      }));
    } catch {
      // Sans stockage, conserver le lien de rubrique ou utiliser le lien du fournisseur.
      onStorageError?.();
    }
    return false;
  };

  window.KROSMOZ.helpers = {
    registerSearchTarget,
    selectSearchTarget,
    loadCharacterIndex,
    createImageLoader,
    splitSentences: sharedSplitSentences,
    toRoman: sharedToRoman,
    parisDateParts: sharedParisDateParts,
    dayKey: sharedDayKey,
    previousDayKey: sharedPreviousDayKey,
    indexForKey: sharedIndexForKey,
    escapeHtml: sharedEscapeHtml,
    normalize: sharedNormalize,
    normalizeSearch: sharedNormalizeSearch,
    highlightSearch
  };
  const relativeFromPage = (sitePath) => {
    const target = new URL(sitePath, rootUrl);
    const targetPath = `${target.pathname}${target.search}${target.hash}`;
    if (target.pathname === "/" && target.hash) return targetPath;
    return target.pathname.startsWith(basePath)
      ? `${target.pathname.slice(basePath.length)}${target.search}${target.hash}`
      : targetPath;
  };

  const ensureFavicons = () => {
    const faviconLinks = [
      {
        selector: "link[rel~=\"icon\"][sizes=\"any\"]",
        attributes: {
          rel: "icon",
          href: relativeFromPage("favicon.ico"),
          sizes: "any"
        }
      },
      {
        selector: "link[rel~=\"icon\"][sizes=\"32x32\"]",
        attributes: {
          rel: "icon",
          type: "image/png",
          sizes: "32x32",
          href: relativeFromPage("assets/favicon-32.png")
        }
      },
      {
        selector: "link[rel=\"apple-touch-icon\"]",
        attributes: {
          rel: "apple-touch-icon",
          sizes: "180x180",
          href: relativeFromPage("assets/apple-touch-icon.png")
        }
      }
    ];

    faviconLinks.forEach(({ selector, attributes }) => {
      if (document.head.querySelector(selector)) {
        return;
      }

      const link = document.createElement("link");
      Object.entries(attributes).forEach(([name, value]) => {
        link.setAttribute(name, value);
      });
      document.head.append(link);
    });
  };

  const ensureNavbarFont = () => {
    if (document.head.querySelector("style[data-navbar-font-lock]")) {
      return;
    }

    const style = document.createElement("style");
    style.dataset.navbarFontLock = "true";
    style.textContent = `
      .site-topbar .brand,
      .site-topbar .top-nav .nav-link,
      .site-topbar .nav-menu-item,
      .site-topbar .mobile-nav-toggle {
        font-family: 'Cinzel Decorative', 'Cinzel', Georgia, serif !important;
      }
    `;
    document.head.append(style);
  };

  const ensureMobileDropdownNav = () => {
    if (document.head.querySelector("style[data-mobile-dropdown-nav]")) {
      return;
    }

    const style = document.createElement("style");
    style.dataset.mobileDropdownNav = "true";
    style.textContent = `
      @media (max-width: 1480px) {
        .site-topbar {
          overflow: visible !important;
        }

        .site-topbar .top-nav {
          position: fixed !important;
          top: calc(var(--krosmoz-mobile-topbar-height, 54px) + 0.45rem) !important;
          right: 0.65rem !important;
          bottom: auto !important;
          left: auto !important;
          z-index: 10020 !important;
          width: 148px !important;
          min-width: 148px !important;
          max-width: 148px !important;
          max-height: calc(100dvh - var(--krosmoz-mobile-topbar-height, 54px) - 1rem) !important;
          display: grid !important;
          align-content: start !important;
          justify-items: end !important;
          gap: 0.12rem !important;
          padding: 0.45rem !important;
          box-sizing: border-box !important;
          border: 1px solid rgba(201, 168, 76, 0.22) !important;
          background: rgba(12, 12, 18, 0.97) !important;
          box-shadow: 0 18px 45px rgba(0, 0, 0, 0.38) !important;
          -webkit-mask: none !important;
          mask: none !important;
          overflow-x: hidden !important;
          overflow-y: auto !important;
          scrollbar-width: thin !important;
          opacity: 0 !important;
          visibility: hidden !important;
          pointer-events: none !important;
          transform: translateY(-8px) scale(0.98) !important;
          transform-origin: top right !important;
          transition: opacity 0.2s ease, transform 0.2s ease, visibility 0.2s ease !important;
        }

        .site-topbar .top-nav::after {
          display: none !important;
        }

        .site-topbar.is-mobile-nav-open .top-nav {
          opacity: 1 !important;
          visibility: visible !important;
          pointer-events: auto !important;
          transform: translateY(0) scale(1) !important;
        }

        .site-topbar .top-nav .nav-link {
          width: 100% !important;
          min-width: 0 !important;
          min-height: 42px !important;
          justify-content: flex-end !important;
          padding: 0.72rem 0.78rem !important;
          color: #f3efe4 !important;
          font-size: 0.72rem !important;
          letter-spacing: 0.08em !important;
          line-height: 1.2 !important;
          text-align: right !important;
          white-space: nowrap !important;
          box-sizing: border-box !important;
          background: transparent !important;
          border: 0 !important;
        }

        .site-topbar .top-nav .nav-link::after {
          left: 0.82rem !important;
          right: 0.82rem !important;
          width: auto !important;
          bottom: 0.38rem !important;
        }

        .site-topbar .top-nav .nav-caret {
          order: -1 !important;
          margin-left: 0 !important;
          margin-right: 0.55rem !important;
        }

        .site-topbar .top-nav .nav-menu {
          position: static !important;
          display: none !important;
          width: 100% !important;
          justify-self: end !important;
          min-width: 0 !important;
          margin: 0.1rem 0 0.28rem !important;
          padding: 0.2rem !important;
          border: 1px solid rgba(201, 168, 76, 0.14) !important;
          background: rgba(5, 5, 10, 0.42) !important;
          box-shadow: none !important;
          opacity: 1 !important;
          visibility: visible !important;
          transform: none !important;
        }

        .site-topbar .top-nav .nav-dropdown:hover .nav-menu,
        .site-topbar .top-nav .nav-dropdown:focus-within .nav-menu {
          display: grid !important;
        }

        .site-topbar .top-nav .nav-menu-item {
          padding: 0.66rem 0.72rem !important;
          color: rgba(246, 242, 231, 0.78) !important;
          font-size: 0.68rem !important;
          letter-spacing: 0.08em !important;
          line-height: 1.2 !important;
          text-align: right !important;
          white-space: nowrap !important;
          box-sizing: border-box !important;
        }

        .site-topbar .top-nav > a[href$="contact"],
        .site-topbar .top-nav > a[href$="pages/contact/contact"] {
          margin-left: 0 !important;
        }

        .site-topbar .top-nav .krosmoz-top-social-links,
        .site-topbar.is-mobile-nav-open > .krosmoz-top-social-links {
          width: 100% !important;
          display: flex !important;
          justify-content: flex-end !important;
          align-items: center !important;
          gap: 0.26rem !important;
          margin: 0.38rem 0 0 !important;
          padding: 0.42rem 0.12rem 0.04rem !important;
          border-top: 1px solid rgba(201, 168, 76, 0.18) !important;
          box-sizing: border-box !important;
        }

        .site-topbar .top-nav .krosmoz-social-link,
        .site-topbar.is-mobile-nav-open > .krosmoz-top-social-links .krosmoz-social-link {
          width: 24px !important;
          height: 24px !important;
          border: 0 !important;
          background: transparent !important;
        }

        .site-topbar .top-nav .krosmoz-social-link svg,
        .site-topbar.is-mobile-nav-open > .krosmoz-top-social-links .krosmoz-social-link svg {
          width: 14px !important;
          height: 14px !important;
        }
      }
    `;
    document.head.append(style);
  };

  const isActive = (entry) => {
    const matches = Array.isArray(entry.match) ? entry.match : [entry.match];
    return matches.some((match) => currentPath.includes(match));
  };

  const renderNavItem = (entry) => {
    if (entry.items) {
      const active = isActive(entry) ? " active" : "";
      const label = `${entry.label} <span class="nav-caret" aria-hidden="true">&#9662;</span>`;
      const trigger = entry.href
        ? `<a class="nav-link${active}" href="${relativeFromPage(entry.href)}">${label}</a>`
        : `<button type="button" class="nav-link${active}">${label}</button>`;
      return `
      <div class="nav-item nav-dropdown">
        ${trigger}
        <div class="nav-menu">
          ${entry.items.map((item) => `<a class="nav-menu-item" href="${relativeFromPage(item.href)}">${item.label}</a>`).join("")}
        </div>
      </div>`;
    }

    const active = isActive(entry) ? " active" : "";
    if (entry.href === "contact") {
      return `<a class="nav-link nav-contact${active}" href="${relativeFromPage(entry.href)}" aria-label="${entry.label}"><img src="${relativeFromPage("assets/icons/navbar-contact.svg")}" width="18" height="18" alt=""><span class="navbar-tooltip" aria-hidden="true">Contactez-nous</span></a>`;
    }
    return `<a class="nav-link${active}" href="${relativeFromPage(entry.href)}">${entry.label}</a>`;
  };

  const renderSocialLink = (entry) => `
      <a class="krosmoz-social-link" href="${entry.href}" target="_blank" rel="noopener noreferrer" aria-label="${entry.label}" title="${entry.label}">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="${entry.path}"></path></svg>
      </a>`;

  const KROSMOZ_MONTHS = [
    "Javian",
    "Flovor",
    "Martalo",
    "Aperirel",
    "Maisial",
    "Juinssidor",
    "Joullier",
    "Fraouctor",
    "Septange",
    "Octolliard",
    "Novamaire",
    "Descendre"
  ];

  const getAlmanaxDateLabel = () => {
    const parts = sharedParisDateParts();
    const monthIndex = Math.max(0, Math.min(KROSMOZ_MONTHS.length - 1, Number(parts.month) - 1));
    return `${Number(parts.day)} ${KROSMOZ_MONTHS[monthIndex]}`;
  };

  const renderAlmanaxLink = () => {
    const almanaxDateLabel = getAlmanaxDateLabel();
    const almanaxDayKey = sharedDayKey();
    return `
    <a class="krosmoz-almanax-link" href="${relativeFromPage("almanax")}" aria-label="Almanax du ${almanaxDateLabel}" title="Almanax du ${almanaxDateLabel}">
      <span class="brand-almanax-symbol" aria-hidden="true"></span>
      <span class="krosmoz-almanax-copy">
        <span class="krosmoz-almanax-label">Almanax</span>
        <time class="krosmoz-almanax-date" datetime="${almanaxDayKey}">${almanaxDateLabel}</time>
      </span>
    </a>`;
  };

  const mountHeader = () => {
    document.querySelectorAll("[data-site-header]").forEach((header) => {
      if (header.dataset.ready === "true") {
        return;
      }

      header.dataset.ready = "true";
      header.innerHTML = `
  <div class="site-topbar">
    <div class="brand-shell">
      <a class="brand" href="/" aria-label="Univers Krosmoz">
        <img src="${relativeFromPage("assets/ui/logo-krosmoz.webp")}" alt="">
        <span>Univers Krosmoz</span>
      </a>
    </div>
    <button class="mobile-nav-toggle" type="button" aria-expanded="false" aria-label="Afficher le menu"><span>Menu</span><span class="mobile-nav-icon" aria-hidden="true"></span></button>
    <nav class="top-nav" aria-label="Navigation principale">
      ${links.map(renderNavItem).join("")}
    </nav>
    ${renderAlmanaxLink()}
    <div class="krosmoz-top-social-links" aria-label="Réseaux sociaux">
      ${socialLinks.map(renderSocialLink).join("")}
    </div>
  </div>`;

      const topbar = header.querySelector(".site-topbar");
      const mobileToggle = header.querySelector(".mobile-nav-toggle");
      const topNav = header.querySelector(".top-nav");
      if (topbar && mobileToggle && topNav) {
        const navId = `site-nav-${Math.random().toString(36).slice(2)}`;
        topNav.id = navId;
        mobileToggle.setAttribute("aria-controls", navId);
      }

    });

    // Les chroniques fixent leur titre sur document avant que l’événement ne remonte à window.
    if (new URLSearchParams(location.search).has("chronique") && document.readyState !== "complete") {
      window.addEventListener("DOMContentLoaded", mountAnalytics, { once: true });
    } else {
      mountAnalytics();
    }
  };

  const mountAnalytics = () => {
    if (typeof window.gtag === "function" && document.querySelector(`script[src*="${ANALYTICS_ID}"]`)) {
      return;
    }

    const canonicalHref = document.querySelector('link[rel="canonical"]')?.href || window.location.href;
    const analyticsUrl = new URL(canonicalHref, window.location.href);
    if (window.location.search && !analyticsUrl.search) {
      analyticsUrl.search = window.location.search;
    }
    const analyticsPath = `${analyticsUrl.pathname}${analyticsUrl.search}`;

    if (!document.querySelector(`script[src*="${ANALYTICS_ID}"]`)) {
      const script = document.createElement("script");
      script.async = true;
      script.src = `https://www.googletagmanager.com/gtag/js?id=${ANALYTICS_ID}`;
      document.head.append(script);
    }

    window.dataLayer = window.dataLayer || [];
    window.gtag = function gtag() {
      window.dataLayer.push(arguments);
    };
    window.gtag("js", new Date());
    window.gtag("config", ANALYTICS_ID, {
      page_location: analyticsUrl.href,
      page_path: analyticsPath,
      page_title: document.title
    });
  };

  const getPageLikeVoterId = () => {
    const key = "krosmoz-page-like-voter";
    try {
      const existing = window.localStorage.getItem(key);
      if (existing) {
        return existing;
      }

      const generated = window.crypto && typeof window.crypto.randomUUID === "function"
        ? window.crypto.randomUUID()
        : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}-${Math.random().toString(36).slice(2)}`;
      window.localStorage.setItem(key, generated);
      return generated;
    } catch {
      return "";
    }
  };

  const getPageLikeTarget = () => {
    const path = currentPath.replace(/\.html$/i, "").replace(/\/+$/g, "");
    const characterMatch = path.match(/^\/pages\/personnages\/([a-z0-9-]+)$/i);
    const pageParams = new URLSearchParams(window.location.search);
    const isCharacterBiography = pageParams.get("bio") === "complete";
    // Un récit publié ne doit pas proposer un vote pour la biographie du personnage.
    const chronicleSlug = pageParams.get("chronique");
    const chronicleTemplate = chronicleSlug && document.getElementById(`chronique-${chronicleSlug}`);
    if (characterMatch && isCharacterBiography && chronicleTemplate instanceof HTMLTemplateElement) {
      return null;
    }
    const regionOverviewMatch = path.match(/^\/pages\/regions\/([a-z0-9-]+)$/i);
    const groupOverviewMatch = path.match(/^\/pages\/groupes\/([a-z0-9-]+)$/i);
    const workOverviewMatch = path.match(/^\/pages\/chronologies\/oeuvre-detail$/i);
    const workSlug = pageParams.get("work") || window.KROSMOZ?.previewWork || "";
    const isCharacterPage = Boolean(characterMatch) && characterMatch[1] !== "personnages";
    const isRegionBiography = document.body.classList.contains("region-biography-page")
      && /^\/pages\/regions\/[a-z0-9-]+-biographie$/i.test(path);
    const isGroupBiography = document.body.classList.contains("group-biography-page")
      && /^\/pages\/groupes\/[a-z0-9-]+-biographie$/i.test(path);
    const isRegionOverview = document.body.classList.contains("region-overview-page")
      && Boolean(regionOverviewMatch)
      && regionOverviewMatch[1] !== "regions";
    const isGroupOverview = document.body.classList.contains("group-overview-page")
      && Boolean(groupOverviewMatch)
      && groupOverviewMatch[1] !== "groupes";
    const isWorkOverview = document.body.classList.contains("work-overview-page")
      && Boolean(workOverviewMatch)
      && /^[a-z0-9-]{1,80}$/.test(workSlug);

    if (!isCharacterPage && !isRegionBiography && !isGroupBiography && !isRegionOverview && !isGroupOverview && !isWorkOverview) {
      return null;
    }

    const panel = isCharacterPage
      ? document.querySelector(".bio-panel")
      : document.querySelector(".region-detail-panel");

    if (!panel) {
      return null;
    }

    if (isCharacterPage && characterMatch && !isCharacterBiography) {
      return {
        mode: "summary",
        page: path,
        panel,
        biographyHref: `${path}?bio=complete`
      };
    }

    if (isRegionOverview && regionOverviewMatch) {
      return {
        mode: "summary",
        page: `/pages/regions/${regionOverviewMatch[1]}-biographie`,
        panel,
        biographyHref: `${regionOverviewMatch[1]}-biographie`
      };
    }

    if (isGroupOverview && groupOverviewMatch) {
      return {
        mode: "summary",
        page: `/pages/groupes/${groupOverviewMatch[1]}-biographie`,
        panel,
        biographyHref: `${groupOverviewMatch[1]}-biographie`
      };
    }

    if (isWorkOverview) {
      return {
        mode: "vote",
        page: `/pages/chronologies/oeuvre/${workSlug.toLowerCase()}`,
        panel,
        biographyHref: ""
      };
    }

    return { mode: "vote", page: path, panel };
  };

  const hydratePageLikeBadges = (cards, resolvePage) => {
    if (!cards || typeof resolvePage !== "function") {
      return;
    }

    const entries = Array.from(cards)
      .map((card) => {
        const badge = card.querySelector(".popularity-heart-badge");
        const page = resolvePage(card);
        return badge && page ? { badge, page } : null;
      })
      .filter(Boolean);

    const pages = [...new Set(entries.map((entry) => entry.page))];
    if (!pages.length) {
      return;
    }

    fetch("/api/page-like-counts", {
      method: "POST",
      cache: "no-store",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ pages })
    })
      .then((response) => (response.ok ? response.json() : Promise.reject(new Error("like_counts_failed"))))
      .then((payload) => {
        const counts = payload && payload.counts ? payload.counts : {};
        entries.forEach(({ badge, page }) => {
          const count = Math.max(0, Number.parseInt(counts[page] || 0, 10) || 0);
          const card = badge.closest(".character-card");
          if (card) {
            card.dataset.popularityCount = String(count);
          }
          badge.textContent = `\u2665 ${count.toLocaleString("fr-FR")}`;
          badge.setAttribute("aria-label", `${count.toLocaleString("fr-FR")} ${count > 1 ? "coeurs reçus" : "coeur reçu"}`);
        });
        window.dispatchEvent(new CustomEvent("krosmoz:page-like-counts-ready"));
      })
      .catch(() => {});
  };

  window.KROSMOZ = window.KROSMOZ || {};
  window.KROSMOZ.hydratePageLikeBadges = hydratePageLikeBadges;

  const updatePageLikeView = (root, status, count) => {
    const button = root.querySelector("[data-page-like-button]");
    const buttonText = root.querySelector("[data-page-like-button-text]");
    const countNode = root.querySelector("[data-page-like-count]");
    const countLabel = root.querySelector("[data-page-like-count-label]");
    const note = root.querySelector("[data-page-like-note]");
    const safeCount = Number.isFinite(count) ? Math.max(0, count) : 0;

    root.classList.toggle("is-active", status === "active");
    root.classList.toggle("is-cancelled", status === "cancelled");
    root.classList.toggle("is-unavailable", status === "unavailable");

    if (countNode) {
      countNode.textContent = safeCount.toLocaleString("fr-FR");
    }
    if (countLabel) {
      countLabel.textContent = safeCount > 1 ? "c\u0153urs" : "c\u0153ur";
    }

    if (!button || !buttonText) {
      return;
    }

    const setNote = (text) => {
      if (note) {
        note.textContent = text;
      }
    };

    button.disabled = status === "unavailable" || status === "loading";
    button.setAttribute("aria-pressed", status === "active" ? "true" : "false");

    if (status === "active") {
      buttonText.textContent = "Retirer mon c\u0153ur";
      setNote("Votre c\u0153ur est compt\u00e9. Cliquez de nouveau pour annuler votre vote.");
    } else if (status === "cancelled") {
      buttonText.textContent = "J'aime cette page";
      setNote("Votre vote est annul\u00e9. Vous pouvez remettre votre c\u0153ur quand vous voulez.");
    } else if (status === "unavailable") {
      buttonText.textContent = "Vote indisponible";
      setNote("Le vote n'est pas disponible pour le moment.");
    } else if (status === "loading") {
      buttonText.textContent = "Chargement";
      setNote("V\u00e9rification du vote en cours.");
    } else {
      buttonText.textContent = "J'aime cette page";
      setNote("");
    }
  };

  const mountPageLike = () => {
    const target = getPageLikeTarget();
    if (!target || target.panel.querySelector("[data-page-like]")) {
      return;
    }

    const voterId = target.mode === "vote" ? getPageLikeVoterId() : "";
    if (target.mode === "vote" && !voterId) {
      return;
    }

    const root = document.createElement("section");
    document.body.classList.add("has-page-like");
    root.className = target.mode === "summary" ? "page-like page-like-summary" : "page-like";
    root.dataset.pageLike = "";
    root.innerHTML = target.mode === "summary"
      ? `
      <p class="page-like-total"><span class="page-like-heart" aria-hidden="true">\u2665</span> <strong data-page-like-count>0</strong> <span data-page-like-count-label>c\u0153ur</span></p>
      <p class="page-like-note" data-page-like-note><a href="${target.biographyHref}">Lire la biographie</a> pour voter.</p>`
      : `
      <p class="page-like-title">Vous avez aim\u00e9 cette page ?</p>
      <button class="page-like-button" type="button" data-page-like-button aria-pressed="false">
        <span class="page-like-heart" aria-hidden="true">\u2665</span>
        <span data-page-like-button-text>J'aime cette page</span>
      </button>
      <p class="page-like-total"><strong data-page-like-count>0</strong> <span data-page-like-count-label>c\u0153ur</span></p>`;

    const backLink = Array.from(target.panel.children).find((child) => child.matches(".back-link, .region-back-link"));
    if (backLink) {
      target.panel.insertBefore(root, backLink);
    } else {
      target.panel.append(root);
    }

    const button = root.querySelector("[data-page-like-button]");
    let currentStatus = "loading";
    let currentCount = 0;
    let refreshTimer = 0;
    let refreshInFlight = false;
    let pageLikeRequestId = 0;
    let actionCooldownTimer = 0;
    let isActionCoolingDown = false;
    if (target.mode === "vote") {
      updatePageLikeView(root, currentStatus, currentCount);
    }

    const refresh = (payload) => {
      currentStatus = payload.status || "none";
      currentCount = Number.parseInt(payload.count || 0, 10) || 0;
      updatePageLikeView(root, target.mode === "summary" ? "summary" : currentStatus, currentCount);
      if (button && isActionCoolingDown) {
        button.disabled = true;
      }
    };

    const requestLikeState = () => {
      const params = target.mode === "summary"
        ? new URLSearchParams({ page: target.page })
        : new URLSearchParams({ page: target.page, voterId });
      return fetch(`/api/page-likes?${params.toString()}`, { cache: "no-store" })
        .then((response) => (response.ok ? response.json() : Promise.reject(new Error("like_state_failed"))));
    };

    const sendLikeAction = (action) => fetch("/api/page-likes", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ page: target.page, voterId, action })
    }).then(async (response) => {
      const payload = await response.json().catch(() => ({}));
      if (response.ok) {
        return payload;
      }

      const error = new Error("like_action_failed");
      error.payload = payload;
      throw error;
    });

    const startActionCooldown = () => {
      if (!button || !PAGE_LIKE_ACTION_COOLDOWN_MS) {
        return;
      }

      isActionCoolingDown = true;
      button.disabled = true;
      window.clearTimeout(actionCooldownTimer);
      actionCooldownTimer = window.setTimeout(() => {
        isActionCoolingDown = false;
        updatePageLikeView(root, currentStatus, currentCount);
      }, PAGE_LIKE_ACTION_COOLDOWN_MS);
    };

    const refreshLikeState = () => {
      if (refreshInFlight) {
        return Promise.resolve();
      }

      const requestId = ++pageLikeRequestId;
      refreshInFlight = true;
      return requestLikeState()
        .then((payload) => {
          if (requestId === pageLikeRequestId) {
            refresh(payload);
          }
        })
        .catch(() => {
          if (target.mode === "vote" && currentStatus === "loading") {
            updatePageLikeView(root, "unavailable", currentCount);
          }
        })
        .finally(() => {
          refreshInFlight = false;
        });
    };

    const startAutoRefresh = () => {
      if (!refreshTimer && PAGE_LIKE_REFRESH_INTERVAL_MS) {
        refreshTimer = window.setInterval(() => {
          if (document.visibilityState === "visible") {
            refreshLikeState();
          }
        }, PAGE_LIKE_REFRESH_INTERVAL_MS);
      }

      document.addEventListener("visibilitychange", () => {
        if (document.visibilityState === "visible") {
          refreshLikeState();
        }
      });
    };

    refreshLikeState();
    startAutoRefresh();

    if (button && target.mode === "vote") {
      button.addEventListener("click", () => {
        if (currentStatus === "loading" || isActionCoolingDown) {
          return;
        }

        const action = currentStatus === "active" ? "unlike" : "like";
        pageLikeRequestId += 1;
        updatePageLikeView(root, "loading", currentCount);
        sendLikeAction(action)
          .then(refresh)
          .catch((error) => {
            if (error && error.payload && Number.isFinite(Number.parseInt(error.payload.count, 10))) {
              refresh(error.payload);
            } else {
              updatePageLikeView(root, "unavailable", currentCount);
            }
          })
          .finally(startActionCooldown);
      });
    }
  };

  const initNavigationPeek = () => {
    const header = document.querySelector('header[data-site-header]');
    if (!header) return;
    let navigation = header.closest('[data-navigation-group]');
    if (!navigation) {
      const band = header.nextElementSibling;
      navigation = document.createElement('div');
      header.before(navigation);
      navigation.append(header);
      if (band?.hasAttribute('data-navigation-band')) navigation.append(band);
    }
    navigation.classList.add('site-navigation-peek');

    // Le repère réserve la place du bandeau quand il revient au-dessus du contenu.
    const spacer = document.createElement('div');
    spacer.hidden = true;
    spacer.setAttribute('aria-hidden', 'true');
    navigation.before(spacer);
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let visible = false;
    let fade = null;

    const release = () => {
      fade?.cancel();
      fade = null;
      visible = false;
      navigation.classList.remove('is-peeking');
      spacer.hidden = true;
    };

    const show = () => {
      if (visible || header.inert) return;
      if (spacer.hidden) {
        const bounds = navigation.getBoundingClientRect();
        if (bounds.bottom > 0) return;
        spacer.style.height = bounds.height + 'px';
        spacer.hidden = false;
        navigation.classList.add('is-peeking');
      }
      visible = true;
      if (fade) fade.reverse();
      else if (!reducedMotion.matches) {
        fade = navigation.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 140, easing: 'ease-in-out' });
        fade.onfinish = () => { if (!visible) release(); else fade = null; };
      }
    };

    const hide = () => {
      if (!visible) return;
      visible = false;
      if (reducedMotion.matches) release();
      else if (fade) fade.reverse();
      else {
        fade = navigation.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 140, easing: 'ease-in-out' });
        fade.onfinish = () => { if (!visible) release(); else fade = null; };
      }
    };

    document.addEventListener('pointermove', (event) => {
      if (event.pointerType !== 'mouse') return;
      if (event.clientY <= navigation.offsetHeight || navigation.contains(event.target)) show();
      else if (!navigation.matches(':has(:focus-visible)')) hide();
    }, { passive: true });

    navigation.addEventListener('focusin', show);
    navigation.addEventListener('focusout', (event) => {
      if (!navigation.contains(event.relatedTarget) && !navigation.matches(':hover')) hide();
    });
    document.documentElement.addEventListener('pointerleave', hide);
    const onPageScroll = () => {
      if (spacer.hidden) return;
      if (spacer.getBoundingClientRect().top >= 0) release();
      else hide();
    };
    window.addEventListener('scroll', onPageScroll, { passive: true });
    document.body.addEventListener('scroll', onPageScroll, { passive: true });
    window.addEventListener('resize', release);

  };

  const initMobileNavigation = () => {
    document.querySelectorAll(".site-topbar").forEach((topbar) => {
      const toggle = topbar.querySelector(".mobile-nav-toggle");
      const nav = topbar.querySelector(".top-nav");

      if (!toggle || !nav || toggle.dataset.mobileNavReady === "true") {
        return;
      }

      toggle.dataset.mobileNavReady = "true";

      const mobileQuery = window.matchMedia("(max-width: 1480px)");
      const header = topbar.closest("header");
      let lastScrollY = window.scrollY || 0;
      let scrollFrame = 0;

      const syncTopbarHeight = () => {
        if (!mobileQuery.matches) {
          header?.classList.remove("krosmoz-mobile-nav-shell");
          topbar.classList.remove("is-mobile-scroll-ready", "is-mobile-scroll-hidden", "is-mobile-scroll-visible");
          topbar.style.removeProperty("--krosmoz-mobile-topbar-height");
          return;
        }

        const height = Math.ceil(topbar.getBoundingClientRect().height);
        header?.classList.add("krosmoz-mobile-nav-shell");
        topbar.style.setProperty("--krosmoz-mobile-topbar-height", `${height}px`);
        topbar.classList.add("is-mobile-scroll-ready");
      };

      const setScrollVisibility = () => {
        if (!mobileQuery.matches) {
          syncTopbarHeight();
          lastScrollY = window.scrollY || 0;
          return;
        }

        const currentScrollY = Math.max(0, window.scrollY || document.documentElement.scrollTop || 0);
        const isMenuOpen = topbar.classList.contains("is-mobile-nav-open");
        topbar.classList.add("is-mobile-scroll-visible");
        topbar.classList.remove("is-mobile-scroll-hidden");

        lastScrollY = currentScrollY;
      };

      const requestScrollVisibility = () => {
        if (scrollFrame) {
          return;
        }

        scrollFrame = window.requestAnimationFrame(() => {
          scrollFrame = 0;
          setScrollVisibility();
        });
      };

      const setOpen = (isOpen) => {
        topbar.classList.toggle("is-mobile-nav-open", isOpen);
        toggle.setAttribute("aria-expanded", String(isOpen));
        toggle.setAttribute("aria-label", isOpen ? "Masquer le menu" : "Afficher le menu");
        if (mobileQuery.matches) {
          nav.style.setProperty("width", "148px", "important");
          nav.style.setProperty("min-width", "148px", "important");
          nav.style.setProperty("max-width", "148px", "important");
          nav.style.setProperty("left", "auto", "important");
          nav.style.setProperty("right", "0.65rem", "important");
        } else {
          nav.style.removeProperty("width");
          nav.style.removeProperty("min-width");
          nav.style.removeProperty("max-width");
          nav.style.removeProperty("left");
          nav.style.removeProperty("right");
        }
        if (isOpen) {
          topbar.classList.add("is-mobile-scroll-visible");
          topbar.classList.remove("is-mobile-scroll-hidden");
        }
        window.requestAnimationFrame(syncTopbarHeight);
      };

      syncTopbarHeight();
      setScrollVisibility();
      setOpen(false);

      toggle.addEventListener("click", () => {
        setOpen(!topbar.classList.contains("is-mobile-nav-open"));
      });

      nav.addEventListener("click", (event) => {
        if (event.target.closest("a")) {
          setOpen(false);
        }
      });

      document.addEventListener("click", (event) => {
        if (!topbar.contains(event.target)) {
          setOpen(false);
        }
      });

      document.addEventListener("keydown", (event) => {
        if (event.key === "Escape") {
          setOpen(false);
        }
      });

      window.addEventListener("scroll", requestScrollVisibility, { passive: true });
      window.addEventListener("resize", () => {
        syncTopbarHeight();
        setScrollVisibility();
      });
      window.addEventListener("orientationchange", () => {
        window.setTimeout(() => {
          syncTopbarHeight();
          setScrollVisibility();
        }, 160);
      });
    });
  };

  const trackTrendingVisit = () => {
    try {
      if (window.navigator && window.navigator.webdriver === true) {
        return;
      }

      if (document.visibilityState === "prerender") {
        return;
      }

      let visitorId = "";
      try {
        visitorId = window.localStorage.getItem("krosmoz_visitor") || "";
        if (!visitorId) {
          if (window.crypto && typeof window.crypto.randomUUID === "function") {
            visitorId = window.crypto.randomUUID();
          } else {
            visitorId = `v-${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}-${Math.random().toString(36).slice(2)}`;
          }
          window.localStorage.setItem("krosmoz_visitor", visitorId);
        }
      } catch {
        visitorId = "";
      }

      if (!visitorId) {
        return;
      }

      const send = () => {
        try {
          window.fetch("/api/trending/visit", {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ page: window.location.pathname, visitorId }),
            keepalive: true
          }).catch(() => {});
        } catch {
          // Le suivi ne doit jamais gêner la navigation.
        }
      };

      if (document.readyState === "complete") {
        window.setTimeout(send, 0);
      } else {
        window.addEventListener("load", () => window.setTimeout(send, 0), { once: true });
      }
    } catch {
      // Ignore toute erreur de tracking.
    }
  };

  const clampReadingProgress = (value) => Math.min(1, Math.max(0, value));

  const getTextContent = (element) => (element ? element.textContent.trim() : "");

  const getReadingPageConfig = () => {
    const url = new URL(window.location.href);
    const isFullCharacterBio = url.searchParams.get("bio") === "complete";
    if (isFullCharacterBio) {
      const hero = document.querySelector(".character-hero");
      const panel = document.querySelector(".bio-panel");
      const text = panel ? panel.querySelector(".bio-text") : null;
      if (hero && panel && text) {
        return {
          kind: "biography",
          title: getTextContent(hero.querySelector(".hero-name")),
          subtitle: getTextContent(hero.querySelector(".hero-subtitle")),
          host: document.querySelector(".character-main"),
          panel,
          text,
        };
      }
    }

    if (document.body.classList.contains("region-biography-page")) {
      const hero = document.querySelector(".region-hero");
      const panel = document.querySelector(".region-detail-panel");
      const text = panel ? panel.querySelector(".region-biography-text") : null;
      if (hero && panel && text) {
        return {
          kind: "biography",
          title: getTextContent(hero.querySelector(".region-hero-name")),
          subtitle: getTextContent(hero.querySelector(".region-hero-subtitle")),
          host: document.querySelector(".region-detail-main"),
          panel,
          text,
        };
      }
    }

    const historyHero = document.querySelector(".history-detail-hero");
    const historyPanel = document.querySelector(".history-detail-panel");
    if (historyHero && historyPanel) {
      const firstParagraph = historyPanel.querySelector("p");
      if (firstParagraph) {
        return {
          kind: "work",
          title: getTextContent(historyHero.querySelector(".hero-name")),
          subtitle: getTextContent(historyHero.querySelector(".hero-subtitle")),
          host: document.querySelector(".history-detail-main"),
          panel: historyPanel,
          text: firstParagraph
        };
      }
    }

    return null;
  };

  const mountReadingHeading = (config) => {
    if (!config || !config.title || !config.panel || !config.text) return;
    if (config.panel.querySelector(".krosmoz-reading-heading")) return;
    const host = config.host || config.panel;
    host.classList.add("krosmoz-reading-host");

    const heading = document.createElement("section");
    heading.className = "krosmoz-reading-heading";
    heading.setAttribute("aria-label", config.kind === "work" ? "Titre de l'œuvre" : "Titre de la biographie");

    const title = document.createElement("h2");
    title.textContent = config.title;

    const subtitle = document.createElement("p");
    subtitle.className = "krosmoz-reading-subtitle";
    subtitle.textContent = config.subtitle || "";

    heading.appendChild(title);
    if (config.subtitle) {
      heading.appendChild(subtitle);
    }

    if (host !== config.panel && host.contains(config.panel)) {
      host.insertBefore(heading, config.panel);
    } else {
      const insertionTarget = config.text.parentElement === config.panel
        ? config.text
        : Array.from(config.panel.children).find((child) => child.contains(config.text));

      if (insertionTarget) {
        config.panel.insertBefore(heading, insertionTarget);
      } else {
        config.panel.prepend(heading);
      }
    }
  };

  const mountReadingProgress = (config) => {
    if (!config || !config.panel) return;
    if (document.querySelector(".krosmoz-reading-progress")) return;

    const progress = document.createElement("div");
    progress.className = "krosmoz-reading-progress";
    progress.setAttribute("aria-hidden", "true");
    const progressTitle = sharedEscapeHtml(config.title);
    const progressSubtitle = sharedEscapeHtml(config.subtitle || "");
    progress.innerHTML = [
      `<span class="krosmoz-reading-progress-title">${progressTitle}</span>`,
      progressSubtitle ? `<span class="krosmoz-reading-progress-subtitle">${progressSubtitle}</span>` : "",
      '<span class="krosmoz-reading-progress-track"><span class="krosmoz-reading-progress-fill"></span></span>'
    ].join("");
    document.body.appendChild(progress);

    let ticking = false;

    const update = () => {
      ticking = false;
      const pageY = window.scrollY || document.documentElement.scrollTop || 0;
      const panelRect = config.panel.getBoundingClientRect();
      const panelTop = panelRect.top + pageY;
      const start = panelTop - Math.min(window.innerHeight * 0.38, 280);
      const end = panelTop + config.panel.scrollHeight - Math.max(window.innerHeight * 0.62, 360);
      const distance = Math.max(1, end - start);
      const ratio = clampReadingProgress((pageY - start) / distance);

      progress.style.setProperty("--krosmoz-reading-progress", ratio.toFixed(4));
      progress.classList.toggle("is-visible", pageY > 2);
    };

    const requestUpdate = () => {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(update);
    };

    window.addEventListener("scroll", requestUpdate, { passive: true });
    window.addEventListener("resize", requestUpdate);
    update();
  };

  const mountBiographyReadingEnhancements = () => {
    const config = getReadingPageConfig();
    if (!config) return;
    mountReadingHeading(config);
    mountReadingProgress(config);
  };

  // Les fiches et les œuvres partagent le même accès au lexique contextualisé.
  const mountLexiconShortcut = async (summary, page) => {
    if (!summary) return;
    try {
      const { default: counts } = await import("./lexicon-linked-pages.js?v=9062a126f4");
      const count = counts[page];
      if (!count) return;
      const url = new URL("pages/lexique", rootUrl);
      url.searchParams.set("lie", page);
      const link = document.createElement("a");
      link.className = "lexicon-shortcut";
      link.href = url.href;
      link.textContent = count === 1 ? "1 notice liée dans le lexique" : count + " notices liées dans le lexique";
      summary.insertBefore(link, summary.querySelector(":scope > .history-back-link, :scope > .page-like"));
    } catch {
      // Une fiche reste lisible même si l’index des liens est indisponible.
    }
  };
  window.KROSMOZ.mountLexiconShortcut = mountLexiconShortcut;
  window.addEventListener("DOMContentLoaded", () => {
    if (currentPath === overviewPath) return; // Le résumé de l’œuvre est créé après le chargement.
    const summary = document.querySelector(".region-overview-summary, .character-overview-summary, .history-detail-panel");
    mountLexiconShortcut(summary, currentPath.split("/pages/").pop().replace(/\.html$/, ""));
  }, { once: true });

  /* ─── Correction globale des deux O consécutifs (Cinzel Decorative) ───
     Dans Cinzel Decorative, les glyphes O pendent et se chevauchent dans les
     paires comme Moon, WEBTOON ou GRIDOO. On enveloppe ces paires pour les
     rendre avec Cinzel standard, sans toucher au reste du titre. */
  const OO_PAIR = /([Oo])([Oo])/g;
  const OO_PAIR_CHECK = /([Oo])([Oo])/;

  const applyOOLetterGap = (root) => {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const targets = [];
    while (walker.nextNode()) {
      const text = walker.currentNode;
      const value = text.nodeValue || "";
      if (!OO_PAIR_CHECK.test(value)) continue;
      const parent = text.parentElement;
      if (!parent) continue;
      if (parent.closest(".krosmoz-oo-gap, .meryde-o-gap")) continue;
      if (parent.namespaceURI === "http://www.w3.org/2000/svg") continue;
      const tag = parent.tagName;
      if (tag === "SCRIPT" || tag === "STYLE" || tag === "NOSCRIPT" || tag === "TEXTAREA" || tag === "CODE") continue;
      const forcedDecorativeText = parent.closest(
        ".about-page .source-card h3, .about-page .about-section-heading h2, .about-page .about-hero h1"
      );
      let font = "";
      try {
        font = window.getComputedStyle(parent).fontFamily || "";
      } catch {
        continue;
      }
      if (!forcedDecorativeText && !/Cinzel Decorative/i.test(font)) continue;
      targets.push(text);
    }

    targets.forEach((text) => {
      const parent = text.parentElement;
      const value = text.nodeValue || "";
      OO_PAIR.lastIndex = 0;
      if (!OO_PAIR.test(value)) return;
      OO_PAIR.lastIndex = 0;
      const frag = document.createDocumentFragment();
      let lastIndex = 0;
      let match;
      while ((match = OO_PAIR.exec(value)) !== null) {
        if (match.index > lastIndex) {
          frag.appendChild(document.createTextNode(value.slice(lastIndex, match.index)));
        }
        const span = document.createElement("span");
        span.className = "krosmoz-oo-gap";
        span.textContent = match[0];
        frag.appendChild(span);
        lastIndex = match.index + match[0].length;
      }
      if (lastIndex < value.length) {
        frag.appendChild(document.createTextNode(value.slice(lastIndex)));
      }
      parent.replaceChild(frag, text);
    });
  };

  const runOOLetterGap = () => {
    if (!document.body) return;
    applyOOLetterGap(document.body);
  };

  const scheduleOOLetterGap = () => {
    window.setTimeout(runOOLetterGap, 0);
    window.setTimeout(runOOLetterGap, 250);
    window.setTimeout(runOOLetterGap, 800);
  };

  let ooGapObserver = null;
  let ooGapTimer = 0;
  const mountOOLetterGap = () => {
    scheduleOOLetterGap();
    ooGapObserver = new MutationObserver(() => {
      window.clearTimeout(ooGapTimer);
      ooGapTimer = window.setTimeout(runOOLetterGap, 120);
    });
    ooGapObserver.observe(document.body, { childList: true, subtree: true });
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", mountOOLetterGap, { once: true });
  } else {
    mountOOLetterGap();
  }

  ensureFavicons();
  ensureNavbarFont();
  ensureMobileDropdownNav();
  mountHeader();
  initMobileNavigation();
  initNavigationPeek();
  mountPageLike();
  mountBiographyReadingEnhancements();
  trackTrendingVisit();
}());
