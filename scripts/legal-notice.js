/*
  Site développé par phomsay pour zaki.
  Contact Discord : @phomsay671.
  Dev web : phomsay. Admin : sauci.
  Recherche et édition : Zaki & B.
*/



(function () {
  const sharedScript = document.currentScript;
  const rootUrl = sharedScript ? new URL("../", sharedScript.src) : new URL("./", window.location.href);
  const globalSearchUrl = sharedScript ? new URL("global-search.js?v=ce2c641b2d", sharedScript.src).href : "";
  const searchDataUrl = sharedScript ? new URL("../data/search/search-data.js?v=525c3ad307", sharedScript.src).href : "";
  const mobileMapLockQuery = "(max-width: 1024px), (pointer: coarse) and (max-width: 1180px)";

  const isMobileMapLocked = () => window.matchMedia(mobileMapLockQuery).matches;

  const isMapPathname = (pathname) => pathname.toLowerCase().includes("/__section-cartes-supprimee__/");

  const isMapHref = (href) => {
    if (!href) {
      return false;
    }

    try {
      return isMapPathname(new URL(href, window.location.href).pathname);
    } catch (error) {
      return href.toLowerCase().includes("__section-cartes-supprimee__/");
    }
  };

  const noticeLines = [
    "Univers Krosmoz est un site cr\u00e9\u00e9 par des passionn\u00e9s pour c\u00e9l\u00e9brer l\u2019univers du Krosmoz et les projets d'animations et d'\u00e9ditions d\u2019Ankama.",
    "Toutes les \u0153uvres du Krosmoz et leurs contenus associ\u00e9s demeurent la propri\u00e9t\u00e9 d\u2019Ankama.",
    "Ce site est enti\u00e8rement non-officiel et n'est pas li\u00e9 \u00e0 Ankama."
  ];

  const createSocialLinks = (className) => {
    const socials = document.createElement("div");
    socials.className = className;

    const sharedSocials = (window.KROSMOZ && window.KROSMOZ.socialLinks) || [];
    sharedSocials.forEach((social) => {
      const link = document.createElement("a");
      link.className = "krosmoz-social-link";
      link.href = social.href;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.setAttribute("aria-label", social.label);
      link.title = social.label;
      link.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${social.path}"></path></svg>`;
      socials.append(link);
    });

    return socials;
  };

  const loadGlobalSearch = () => {
    if (!globalSearchUrl || document.querySelector('script[data-krosmoz-global-search]')) {
      return;
    }

    const loadSearchScript = () => {
      if (document.querySelector('script[data-krosmoz-global-search]')) {
        return;
      }

      const script = document.createElement("script");
      script.src = globalSearchUrl;
      script.defer = true;
      script.dataset.krosmozGlobalSearch = "true";
      document.body.append(script);
    };

    if (searchDataUrl && !document.querySelector('script[data-krosmoz-search-data]')) {
      const dataScript = document.createElement("script");
      dataScript.src = searchDataUrl;
      dataScript.defer = true;
      dataScript.dataset.krosmozSearchData = "true";
      dataScript.addEventListener("load", loadSearchScript, { once: true });
      dataScript.addEventListener("error", loadSearchScript, { once: true });
      document.body.append(dataScript);
      return;
    }

    loadSearchScript();
  };

  const shouldMountShareButton = () => {
    const path = window.location.pathname.toLowerCase();
    const page = path.split("/").pop() || "";

    if (path.includes("/pages/personnages/")) {
      return page !== "personnages";
    }

    if (
      path.includes("/__section-cartes-supprimee__/section-supprimee") &&
      ["wakfu", "dofus"].includes(new URLSearchParams(window.location.search).get("era"))
    ) {
      return false;
    }

    return (
      path.includes("/pages/chronologies/") ||
      path.includes("/pages/almanax/") ||
      path.includes("/pages/histoire/") ||
      path.includes("/__section-cartes-supprimee__/")
    );
  };

  const getContactHref = () => {
    const path = window.location.pathname.toLowerCase();

    if (path.includes("/pages/contact/")) {
      return "contact";
    }

    if (
      path.includes("/pages/personnages/") ||
      path.includes("/pages/histoire/") ||
      path.includes("/pages/chronologies/") ||
      path.includes("/pages/almanax/") ||
      path.includes("/pages/regions/") ||
      path.includes("/pages/lexique/") ||
      path.includes("/pages/media/") ||
      path.includes("/pages/jeux/") ||
      path.includes("/__section-cartes-supprimee__/")
    ) {
      return "../contact/contact";
    }

    return "pages/contact/contact";
  };

  const createContributionLink = () => {
    const link = document.createElement("a");
    link.className = "krosmoz-contribution-link";
    link.href = getContactHref();
    link.textContent = "Contribuez au contenu";
    return link;
  };

  let mobileMapNoticeTimer;

  const showMobileMapNotice = () => {
    let notice = document.querySelector(".krosmoz-mobile-map-notice");
    if (!notice) {
      notice = document.createElement("div");
      notice.className = "krosmoz-mobile-map-notice";
      notice.setAttribute("role", "status");
      notice.setAttribute("aria-live", "polite");
      notice.textContent = "Les cartes interactives sont disponibles uniquement sur ordinateur.";
      document.body.append(notice);
    }

    notice.classList.add("is-visible");
    window.clearTimeout(mobileMapNoticeTimer);
    mobileMapNoticeTimer = window.setTimeout(() => {
      notice.classList.remove("is-visible");
    }, 2800);
  };

  const mountMobileMapBlocker = () => {
    if (!isMapPathname(window.location.pathname) || !isMobileMapLocked()) {
      document.body.classList.remove("is-mobile-map-page-blocked");
      document.querySelector(".krosmoz-mobile-map-blocker-main")?.remove();
      return;
    }

    document.body.classList.add("is-mobile-map-page-blocked");

    if (document.querySelector(".krosmoz-mobile-map-blocker-main")) {
      return;
    }

    const isNestedPage = window.location.pathname.toLowerCase().includes("/__section-cartes-supprimee__/");
    const homeHref = isNestedPage ? "../" : "./";
    const blocker = document.createElement("main");
    blocker.className = "krosmoz-mobile-map-blocker-main";
    blocker.innerHTML = `
      <section class="krosmoz-mobile-map-blocker" aria-labelledby="krosmoz-mobile-map-title">
        <span class="krosmoz-mobile-map-eyebrow">Cartes verrouillées sur mobile</span>
        <h1 id="krosmoz-mobile-map-title">Cette section est disponible sur ordinateur.</h1>
        <p>Les cartes interactives demandent une surface d'affichage plus large pour rester lisibles et confortables.</p>
        <a class="krosmoz-mobile-map-action" href="${homeHref}">Retour à l'accueil</a>
      </section>
    `;

    const header = document.querySelector("header");
    if (header) {
      header.after(blocker);
    } else {
      document.body.prepend(blocker);
    }
  };

  const updateMobileMapLock = () => {
    const locked = isMobileMapLocked();
    document.documentElement.classList.toggle("is-mobile-map-locked", locked);

    document.querySelectorAll("a[href]").forEach((link) => {
      const pointsToMap = isMapHref(link.getAttribute("href"));
      if (locked && pointsToMap) {
        link.setAttribute("data-krosmoz-map-locked", "true");
      } else {
        link.removeAttribute("data-krosmoz-map-locked");
      }

      const homeBand = link.closest(".home-band-maps");
      if (homeBand) {
        homeBand.classList.toggle("is-mobile-map-hidden", locked && pointsToMap);
      }

      if (!pointsToMap) {
        return;
      }

      if (locked) {
        if (!link.dataset.krosmozPreviousTabindex) {
          link.dataset.krosmozPreviousTabindex = link.getAttribute("tabindex") || "";
        }
        link.setAttribute("tabindex", "-1");
        link.setAttribute("aria-hidden", "true");
      } else {
        const previousTabindex = link.dataset.krosmozPreviousTabindex || "";
        if (previousTabindex) {
          link.setAttribute("tabindex", previousTabindex);
        } else {
          link.removeAttribute("tabindex");
        }
        link.removeAttribute("aria-hidden");
        delete link.dataset.krosmozPreviousTabindex;
      }
    });

    mountMobileMapBlocker();
  };

  const mountContributionLink = () => {
    if (document.querySelector(".krosmoz-contribution-link")) {
      return;
    }

    const path = window.location.pathname.toLowerCase();
    const page = path.split("/").pop() || "";
    const link = createContributionLink();

    if (path.includes("/pages/personnages/") && page !== "personnages") {
      const characterMain = document.querySelector(".character-main");
      if (characterMain) {
        // Les panneaux de recommandations sont ajoutés dynamiquement dans
        // characterMain : les actions doivent rester dans cette même zone,
        // après les images et avant le footer.
        characterMain.append(link);
      }
      return;
    }

    if (path.includes("/pages/histoire/")) {
      if (page === "histoire-krosmoz") {
        return;
      }

      const detailMain = document.querySelector(".history-detail-main");
      if (detailMain) {
        detailMain.append(link);
        return;
      }

      const detailSide = document.querySelector(".history-detail-side");
      if (detailSide) {
        detailSide.append(link);
        return;
      }

      const historyHero = document.querySelector(".history-hero");
      const historyDescription = historyHero ? historyHero.querySelector("p:last-of-type") : null;
      if (historyDescription) {
        historyDescription.before(link);
      } else if (historyHero) {
        historyHero.append(link);
      }
      return;
    }

    if (path.includes("/pages/chronologies/") || path.includes("/pages/almanax/")) {
      const main = document.querySelector("main");
      if (main) {
        main.append(link);
      }
      return;
    }

    if (path.includes("/pages/lexique/")) {
      const lexiconMain = document.querySelector(".lexicon-main");
      if (lexiconMain) {
        lexiconMain.prepend(link);
      }
    }
  };

  const getShareUrl = () => {
    const canonical = document.querySelector('link[rel="canonical"]');
    const canonicalUrl = canonical ? canonical.href : "";

    if (window.location.protocol === "http:" || window.location.protocol === "https:") {
      return `${window.location.origin}${window.location.pathname}${window.location.search}`;
    }

    if (canonicalUrl && window.location.search) {
      return `${canonicalUrl.split("?")[0]}${window.location.search}`;
    }

    return canonicalUrl || window.location.href.split("#")[0];
  };

  const copyText = async (text) => {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return;
    }

    const input = document.createElement("textarea");
    input.value = text;
    input.setAttribute("readonly", "");
    input.style.position = "fixed";
    input.style.top = "-9999px";
    input.style.opacity = "0";
    document.body.append(input);
    input.select();
    document.execCommand("copy");
    input.remove();
  };

  const createShareButton = () => {
    const share = document.createElement("section");
    share.className = "krosmoz-page-share";
    share.setAttribute("aria-label", "Partager cette page");

    const button = document.createElement("button");
    button.className = "krosmoz-share-button";
    button.type = "button";
    button.setAttribute("aria-label", "Partager cette page");
    button.title = "Partager";
    button.innerHTML = `
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M18 16.1c-1 0-1.9.4-2.5 1.1L8.9 13.4c.1-.4.1-.7 0-1.1l6.5-3.8A3.2 3.2 0 1 0 14.3 7l-6.5 3.8a3.2 3.2 0 1 0 0 4.2l6.6 3.9A3.2 3.2 0 1 0 18 16.1Z"/>
      </svg>
    `;

    const status = document.createElement("span");
    status.className = "krosmoz-share-status";
    status.setAttribute("aria-live", "polite");

    let resetTimer;
    button.addEventListener("click", async () => {
      clearTimeout(resetTimer);
      try {
        await copyText(getShareUrl());
        status.textContent = "Lien copie !";
        button.classList.add("is-copied");
      } catch (error) {
        status.textContent = "Copie impossible";
        button.classList.remove("is-copied");
      }

      resetTimer = window.setTimeout(() => {
        status.textContent = "";
        button.classList.remove("is-copied");
      }, 2400);
    });

    share.append(button, status);
    return share;
  };

  const mountShareButton = () => {
    if (!shouldMountShareButton() || document.querySelector(".krosmoz-page-share")) {
      return;
    }

    const share = createShareButton();
    const path = window.location.pathname.toLowerCase();

    const contribution = document.querySelector(".krosmoz-contribution-link");
    if (contribution) {
      const actions = document.createElement("div");
      actions.className = "krosmoz-page-actions";
      contribution.before(actions);
      actions.append(contribution, share);
      return;
    }

    if (path.includes("/pages/histoire/")) {
      const detailMain = document.querySelector(".history-detail-main");
      if (detailMain) {
        detailMain.append(share);
        return;
      }

      const storyEnding = document.querySelector(".story-ending");
      if (storyEnding) {
        storyEnding.prepend(share);
        return;
      }
    }

    document.body.append(share);
  };

  const mountNotice = () => {
    const existingNotice = document.querySelector(".krosmoz-legal-notice");

    const notice = existingNotice || document.createElement("div");
    if (!existingNotice) {
      notice.className = "krosmoz-legal-notice";
      notice.setAttribute("aria-label", noticeLines.join(" "));
    }

    if (document.querySelector(".map-section")) {
      document.body.classList.add("krosmoz-map-page");
    }

    if (document.querySelector(".character-main")) {
      document.body.classList.add("krosmoz-character-detail-page");
    }

    if (document.querySelector(".region-detail-main")) {
      document.body.classList.add("krosmoz-region-detail-page");
    }

    if (document.querySelector(".history-detail-main")) {
      document.body.classList.add("krosmoz-history-detail-page");
    }

    const pagePath = window.location.pathname.toLowerCase();
    const isChronologyPage = pagePath.includes("/pages/chronologies/")
      || pagePath.includes("/chronologies/")
      || document.body.hasAttribute("data-chronologie-mode")
      || document.body.classList.contains("oeuvres-index-page")
      || document.body.classList.contains("oeuvre-detail-page");

    if (isChronologyPage) {
      document.body.classList.add("krosmoz-chronology-page");
    }

    const text = document.createElement("div");
    text.className = "krosmoz-legal-text";
    text.style.setProperty("text-transform", "none", "important");
    text.style.setProperty("font-family", '\"Crimson Text\", Georgia, serif', "important");
    text.style.setProperty("font-style", "normal", "important");
    text.style.setProperty("font-variant", "normal", "important");
    text.style.setProperty("letter-spacing", "0", "important");

    noticeLines.forEach((line, index) => {
      if (index > 0) {
        text.append(document.createElement("br"));
      }
      const lineText = document.createElement("span");
      lineText.style.setProperty("text-transform", "none", "important");
      lineText.style.setProperty("font-family", '\"Crimson Text\", Georgia, serif', "important");
      lineText.style.setProperty("font-style", "normal", "important");
      lineText.style.setProperty("font-variant", "normal", "important");
      lineText.style.setProperty("letter-spacing", "0", "important");
      lineText.textContent = line;
      text.append(lineText);
    });

    const aboutLinks = document.createElement("div");
    aboutLinks.className = "krosmoz-legal-links";
    aboutLinks.style.setProperty("text-transform", "none", "important");

    const aboutLink = document.createElement("a");
    aboutLink.className = "krosmoz-about-link";
    aboutLink.href = "/pages/about/a-propos";
    aboutLink.setAttribute("aria-label", "À propos du site et sources");
    aboutLink.style.setProperty("text-transform", "none", "important");
    aboutLink.innerHTML = '<span class="krosmoz-about-icon" aria-hidden="true"></span><span>À propos</span>';
    aboutLinks.append(aboutLink);

    const topbar = document.querySelector(".site-topbar");
    const mediaMenu = topbar ? Array.from(topbar.querySelectorAll(".nav-dropdown")).find((dropdown) => {
      const button = dropdown.querySelector(".nav-link");
      return button && /(?:m[eé]dias|autres)/i.test(button.textContent || "");
    }) : null;
    const mediaMenuList = mediaMenu ? mediaMenu.querySelector(".nav-menu") : null;
    if (mediaMenuList && !mediaMenuList.querySelector('a[href*="galerie"]')) {
      const galleryLink = document.createElement("a");
      galleryLink.className = "nav-menu-item";
      galleryLink.href = "/pages/media/galerie";
      galleryLink.textContent = "Galerie";
      mediaMenuList.prepend(galleryLink);
    }
    if (topbar && !topbar.querySelector(".krosmoz-top-social-links")) {
      topbar.append(createSocialLinks("krosmoz-top-social-links"));
    }
    if (topbar && !topbar.querySelector(":scope > .krosmoz-header-contact")) {
      const contactLink = topbar.querySelector('.top-nav a[href$="contact"], .top-nav a[href*="pages/contact/contact"]');
      const socials = topbar.querySelector(".krosmoz-top-social-links");
      const almanax = topbar.querySelector(":scope > .krosmoz-almanax-link");
      if (contactLink) {
        contactLink.classList.add("krosmoz-header-contact");
        topbar.append(contactLink);
        if (almanax) {
          contactLink.after(almanax);
        }
        if (socials) {
          (almanax || contactLink).after(socials);
        }
      } else if (socials && almanax) {
        topbar.insertBefore(almanax, socials);
      } else if (socials) {
        topbar.append(socials);
      }
    }

    const relocateSocialLinks = () => {
      const mobileQuery = window.matchMedia("(max-width: 1024px)");
      const move = () => {
        document.querySelectorAll("[data-site-header]").forEach((header) => {
          const headerTopbar = header.querySelector(".site-topbar");
          const topNav = headerTopbar?.querySelector(".top-nav");
          const socials = headerTopbar?.querySelector(".krosmoz-top-social-links") || topNav?.querySelector(".krosmoz-top-social-links");
          if (!headerTopbar || !topNav || !socials) return;
          if (mobileQuery.matches && socials.parentElement !== topNav) {
            topNav.append(socials);
          } else if (!mobileQuery.matches && socials.parentElement === topNav) {
            headerTopbar.append(socials);
          }
        });
      };
      move();
      mobileQuery.addEventListener?.("change", move);
    };
    relocateSocialLinks();

    mountContributionLink();
    mountShareButton();
    updateMobileMapLock();
    loadGlobalSearch();

    if (document.body.classList.contains("krosmoz-chronology-page")) {
      existingNotice?.remove();
      window.dispatchEvent(new Event("resize"));
      return;
    }

    if (!existingNotice) {
      notice.append(text, aboutLinks);

      const historyDetailMain = document.querySelector(".history-detail-main");
      const noticeTarget = document.querySelector(".region-detail-main, .character-main");
      if (historyDetailMain) {
        historyDetailMain.after(notice);
      } else if (noticeTarget) {
        noticeTarget.append(notice);

        // Les panneaux des fiches personnages sont ajoutés après le chargement
        // initial (les données viennent de character-links.json). Maintenir le
        // footer en dernière position évite qu'il se retrouve avant ces panneaux.
        if (noticeTarget.matches(".character-main")) {
          const keepCharacterEndingLast = () => {
            const actions = noticeTarget.querySelector(":scope > .krosmoz-page-actions");
            const noticeIsMounted = notice.parentElement === noticeTarget;
            if (actions && noticeIsMounted && (actions.nextElementSibling !== notice || noticeTarget.lastElementChild !== notice)) {
              noticeTarget.append(actions, notice);
              return;
            }
            if (noticeIsMounted && noticeTarget.lastElementChild !== notice) {
              noticeTarget.append(notice);
            }
          };
          keepCharacterEndingLast();
          const noticePositionObserver = new MutationObserver(keepCharacterEndingLast);
          noticePositionObserver.observe(noticeTarget, { childList: true });
          window.addEventListener("pagehide", () => noticePositionObserver.disconnect(), { once: true });
        }
      } else {
        document.body.append(notice);
      }
    } else if (!notice.querySelector(".krosmoz-about-link")) {
      notice.append(aboutLinks);
    }

  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", mountNotice, { once: true });
  } else {
    mountNotice();
  }

  document.addEventListener("click", (event) => {
    const link = event.target.closest ? event.target.closest("a[href]") : null;
    if (!link || !isMobileMapLocked() || !isMapHref(link.getAttribute("href"))) {
      return;
    }

    event.preventDefault();
    event.stopImmediatePropagation();
    showMobileMapNotice();
  }, true);

  window.addEventListener("resize", updateMobileMapLock);
  window.addEventListener("orientationchange", updateMobileMapLock);
}());
