/*
  Site développé par phomsay pour zaki.
  Contact Discord : @phomsay671.
  Dev web : phomsay. Admin : sauci.
  Recherche et édition : Zaki & B.
*/

(function () {
  window.KROSMOZ = window.KROSMOZ || {};

  // Moteur partagé des frises chronologiques (chronologie-historique et
  // chronologie des œuvres) : sections d'ère, alternance gauche/droite,
  // filtres par ère, fond synchronisé au scroll - paramétré via la config.
  window.KROSMOZ.timelineEngine = (config) => {
    // Note : la révélation d'arrivée de la cascade est gérée inline dans le
    // HTML des deux pages (#timeline-arrival) pour exister dès le premier
    // paint - voir la fin de la transition dans chronologie-historique.html.
    const cfg = {
      containerId: "",
      data: [],
      // "vertical" (par défaut) ou "horizontal-scroll" pour la frise à cartes images.
      layout: "vertical",
      // Enchâssé sous .krosmoz-timeline pour le mode horizontal-scroll.
      horizontalHeader: null, // { kicker, title, description }
      // Libellés et classes CSS des sections d'ère (partagés par les deux frises).
      eraLabels: {
        primitif: { label: "Ère Primitive", cls: "primitif" },
        dofus: { label: "Âge des Dofus", cls: "dofus" },
        wakfu: { label: "Ère du Wakfu", cls: "wakfu" },
        waven: { label: "Ère du Waven", cls: "waven" }
      },
      eraBgClass: {
        primitif: "era-bg-primitif",
        dofus: "era-bg-dofus",
        wakfu: "era-bg-wakfu",
        waven: "era-bg-waven"
      },
      // Fond FIXE utilisé par la transition cascade (au lieu du fond d'ère
      // changeant). Défini par page via la config; l'image vit dans assets.
      cascadeBg: "",
      // Logos affichés au début de chaque segment d'ère sur la barre de scroll.
      eraLogos: {
        primitif: "../../assets/ui/logo-primitif.webp",
        dofus: "../../assets/chronologie/logo-dofus.webp",
        wakfu: "../../assets/ui/logo-wakfu.webp",
        waven: "../../assets/ui/logo-waven.webp"
      },
      animationDelayMs: 40,
      readUrlParam: false,
      navFilterSelector: null,
      // (item, index, { shouldAutoExpand, escapeHtml }) =>
      //   { html, contentTag, contentAttrs, contentClass, onClick } | null
      // Renvoie la carte complète (contenu + ouverture/clôture du lien éventuel).
      renderCard: () => null,
      ...config
    };

    const escapeHtml = (value) => window.KROSMOZ?.helpers?.escapeHtml?.(value) ?? String(value ?? "");

    let currentFilter = "all";
    let currentSearch = "";
    let allEraTitleAnchors = [];
    let scrollFramePending = false;
    let cursorEvents;

    // Un événement correspond à la recherche si son nom, son aperçu ou sa
    // date contient le terme saisi.
    const normalizeQuery = (text) => text.normalize("NFD").replace(/\p{M}/gu, "")
      .toLowerCase().replace(/œ/g, "oe").replace(/[^a-z0-9]+/g, " ").trim();
    function itemMatchesSearch(item, term) {
      const haystack = [item.title, item.preview, item.date, item.keywords].join(" ");
      return normalizeQuery(haystack).includes(normalizeQuery(term));
    }

    // Active le bon fond visuel selon l'ère sélectionnée.
    function setActiveBackground(filter, root = document) {
      const bgMap = {
        primitif: root.querySelector(".bg-primitif"),
        dofus: root.querySelector(".bg-dofus"),
        wakfu: root.querySelector(".bg-wakfu"),
        waven: root.querySelector(".bg-waven")
      };

      const active = bgMap[filter === "all" ? "primitif" : filter];
      if (active?.classList.contains("active")) return;
      Object.values(bgMap).forEach(bg => bg?.classList.toggle("active", bg === active));
      // Garder les fonds déjà affichés pour le fondu entre deux ères.
      active?.classList.add("loaded");
    }

    // En vue "Toutes les ères", le fond change en fonction de la position réelle dans la page.
    function syncBackgroundWithScroll() {
      if (currentFilter !== "all" || allEraTitleAnchors.length === 0) {
        return;
      }

      const bottomThreshold = 24;
      const reachedBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - bottomThreshold;

      if (reachedBottom) {
        setActiveBackground(allEraTitleAnchors[allEraTitleAnchors.length - 1].dataset.era);
        return;
      }

      const activationLine = window.innerHeight * 0.35;
      let activeEra = allEraTitleAnchors[0].dataset.era;

      allEraTitleAnchors.forEach((anchor) => {
        if (anchor.getBoundingClientRect().top <= activationLine) {
          activeEra = anchor.dataset.era;
        }
      });

      setActiveBackground(activeEra);
    }

    function requestScrollBackgroundSync() {
      // Évite de recalculer le fond à chaque événement scroll natif; un calcul par frame suffit.
      if (scrollFramePending) {
        return;
      }

      scrollFramePending = true;
      window.requestAnimationFrame(() => {
        scrollFramePending = false;
        syncBackgroundWithScroll();
      });
    }

    // ── Frise horizontale à cartes images (.krosmoz-timeline) ──
    function buildHorizontalTimeline(filter) {
      const tl = document.getElementById(cfg.containerId);
      if (!tl) return;
      cursorEvents?.abort();
      cursorEvents = new AbortController();
      tl.innerHTML = "";

      // Wrapper .krosmoz-timeline
      const wrapper = document.createElement("div");
      wrapper.className = "krosmoz-timeline";

      // Calque de fond d'ambiance qui change selon l'ère de la position
      // courante (crois-fondu entre les images des quatre ères).
      const eraBg = document.createElement("div");
      eraBg.className = "timeline-era-bg";
      eraBg.setAttribute("aria-hidden", "true");
      eraBg.innerHTML =
        `<div id="bg-primitif" class="bg-img bg-primitif"></div>` +
        `<div id="bg-dofus" class="bg-img bg-dofus"></div>` +
        `<div id="bg-wakfu" class="bg-img bg-wakfu"></div>` +
        `<div id="bg-waven" class="bg-img bg-waven"></div>`;
      wrapper.appendChild(eraBg);

      // En-tête optionnel
      if (cfg.horizontalHeader) {
        const hdr = document.createElement("div");
        hdr.className = "timeline-header";
        let headerHtml = "";
        if (cfg.horizontalHeader.kicker) {
          headerHtml += `<span class="timeline-kicker">${escapeHtml(cfg.horizontalHeader.kicker)}</span>`;
        }
        headerHtml += `<div class="timeline-heading"><h2>${escapeHtml(cfg.horizontalHeader.title || "")}</h2></div>`;
        if (cfg.horizontalHeader.description) {
          headerHtml += `<p>${escapeHtml(cfg.horizontalHeader.description)}</p>`;
        }

        // Tuiles de navigation hexagonales sous le titre (HISTOIRE / ŒUVRES),
        // dans le style des onglets de l'index Œuvres.
        if (cfg.horizontalHeader.tiles && cfg.horizontalHeader.tiles.length) {
          headerHtml += `<div class="timeline-tiles">` +
            cfg.horizontalHeader.tiles.map((tile) =>
              `<a class="timeline-tile" href="${escapeHtml(tile.href)}" aria-label="${escapeHtml(tile.aria || tile.title)}" data-transition-image="${escapeHtml(tile.image)}" style="--timeline-tile-image: url('${escapeHtml(tile.image)}')">` +
                `<span class="timeline-tile-icon" aria-hidden="true"></span>` +
                `<span class="timeline-tile-image" aria-hidden="true"></span>` +
                `<span class="timeline-tile-label">${escapeHtml(tile.title)}</span>` +
              `</a>`
            ).join("") + `</div>`;
        }

        hdr.innerHTML = headerHtml;
        wrapper.appendChild(hdr);
      }

      // Zone de scroll
      const scroll = document.createElement("div");
      scroll.className = "timeline-scroll";

      const track = document.createElement("div");
      track.className = "timeline-track";

      let idx = 0;
      const visibleEras = [];
      cfg.data.forEach((item) => {
        if (filter !== "all" && item.era !== filter) return;
        if (currentSearch && !itemMatchesSearch(item, currentSearch)) return;
        visibleEras.push(item.era);

        const eraLabel = cfg.eraLabels[item.era]?.label || item.era;
        const imageUrl = (item.image || "").replace("assets/oeuvres/bestiale.webp", "assets/ui/bestiale.webp");

        // Contenu par défaut (timeline-era + titre + aperçu) compatible avec le CSS .krosmoz-timeline.
        let contentHtml =
          `<div class="timeline-content">` +
            `<span class="timeline-era">${escapeHtml(eraLabel)}</span>` +
            `<h3>${escapeHtml(item.title || "")}</h3>` +
            `<p>${escapeHtml(item.preview || "")}</p>` +
          `</div>`;

        // Rendu personnalisé éventuel (liens, badges…). En mode horizontal,
        // renderCard doit renvoyer le bloc .timeline-content complet (wrapper compris).
        const card = cfg.renderCard(item, idx, { shouldAutoExpand: filter !== "all", escapeHtml, layout: cfg.layout });
        let cardTag = "div";
        let cardAttrs = "";
        if (card && card.html) {
          contentHtml = card.html;
        }
        if (card && card.href) {
          cardTag = "a";
          cardAttrs = ` href="${escapeHtml(card.href)}"`;
          if (card.ariaLabel) {
            cardAttrs += ` aria-label="${escapeHtml(card.ariaLabel)}"`;
          }
          if (card.external) {
            cardAttrs += ` target="_blank" rel="noopener noreferrer"`;
          }
        }
        if (item.timelineCropX) {
          cardAttrs += ` style="--tl-crop-x: ${escapeHtml(item.timelineCropX)}"`;
        }

        const el = document.createElement("div");
        el.className = "timeline-item";
        el.innerHTML =
          `<div class="timeline-date">${escapeHtml(item.date || "")}</div>` +
          `<${cardTag} class="timeline-card"${cardAttrs}>` +
            (imageUrl ? `<img src="${escapeHtml(imageUrl)}" alt="" loading="lazy" decoding="async">` : "") +
            `<div class="timeline-overlay"></div>` +
            contentHtml +
          `</${cardTag}>` +
          `<div class="timeline-node"></div>`;

        track.appendChild(el);
        idx++;
      });

      // Message si la recherche ne donne aucun résultat.
      if (idx === 0 && currentSearch) {
        const empty = document.createElement("p");
        empty.className = "timeline-empty";
        empty.textContent = `Aucun résultat ne correspond à « ${currentSearch} ».`;
        scroll.appendChild(empty);
      }

      if (idx > 0) {
        const endStop = document.createElement("div");
        endStop.className = "timeline-end-stop";
        endStop.setAttribute("aria-hidden", "true");
        track.appendChild(endStop);
      }

      scroll.appendChild(track);
      wrapper.appendChild(scroll);
      setActiveBackground(visibleEras[0] || filter, eraBg);
      tl.appendChild(wrapper);

      allEraTitleAnchors = [];

      setupTimelineCursor(tl, visibleEras);

      // NOTE - La bascule HISTOIRE ⇄ ŒUVRES est gérée par
      // scripts/chronologies-mode.js (changement de mode dans la même page,
      // derrière la cascade du site), via un écouteur délégué sur
      // .timeline-tile. Le moteur ne fait que construire les tuiles.
    }

    // ── Recherche du bandeau ──
    // Le champ de recherche (.timeline-search-input) du bandeau en haut de
    // page filtre la frise en direct, comme sur les index Œuvres / Régions.
    function setupTimelineSearch() {
      document.querySelectorAll(".timeline-search-input").forEach((input) => {
        input.value = currentSearch;
        input.addEventListener("input", (e) => {
          currentSearch = e.target.value.trim().toLowerCase();
          buildTimeline(currentFilter);
        });
      });
    }

    // ── Barre de scroll « marcheur » ──
    // La barre de scroll native est masquée : à sa place, une ligne
    // pointillée segmentée par ère (couleurs de chaque âge) court sous la
    // frise, et le personnage (assets/chronologie/curseur.webp) sert de
    // poignée. On peut le saisir - ou cliquer sur la barre - pour se
    // déplacer dans la chronologie.
    function setupTimelineCursor(tl, visibleEras) {
      const scroll = tl.querySelector(".timeline-scroll");
      const track = tl.querySelector(".timeline-track");
      if (!scroll || !track) return;

      const items = track.querySelectorAll(".timeline-item");
      if (items.length < 2) return;

      let bar = tl.querySelector(".timeline-scrollbar");
      if (!bar) {
        bar = document.createElement("div");
        bar.className = "timeline-scrollbar";
        bar.innerHTML =
          `<div class="timeline-scrollbar-line"></div>` +
          `<div class="timeline-cursor"><img src="../../assets/ui/curseur.webp" alt="" draggable="false"></div>`;
        scroll.parentElement.appendChild(bar);
      }

      // Segments pointillés par ère, proportionnels au nombre d'événements.
      const counts = {};
      visibleEras.forEach((era) => { counts[era] = (counts[era] || 0) + 1; });
      scroll.dataset.krosmozEraCounts = JSON.stringify(counts);
      bar.querySelector(".timeline-scrollbar-line").innerHTML =
        Object.keys(counts)
          .map((era) => `<span class="tl-seg tl-seg-${era}" style="flex:${counts[era]} 1 0"></span>`)
          .join("");

      // Logos d'ère placés au début de chaque segment, en dehors du masque
      // de fondu de la ligne pointillée pour rester parfaitement visibles.
      const totalItems = visibleEras.length;
      let cumulative = 0;
      Object.keys(counts).forEach((era) => {
        const logo = cfg.eraLogos && cfg.eraLogos[era];
        if (!logo) return;
        const startPct = (cumulative / totalItems) * 100;
        cumulative += counts[era];
        const img = document.createElement("img");
        img.className = "tl-logo";
        img.src = logo;
        img.alt = "";
        img.setAttribute("aria-hidden", "true");
        img.setAttribute("draggable", "false");
        img.style.left = `${startPct}%`;
        bar.appendChild(img);
      });

      const cursor = bar.querySelector(".timeline-cursor");
      const lineWidth = () => bar.clientWidth;
      const cursorWidth = () => cursor.offsetWidth;
      const isDesktopTimeline = () => window.matchMedia("(min-width: 769px)").matches;
      const activeTimelineByMode = () => {
        const modeContainerId = document.body.dataset.chronologieMode === "oeuvres" ? "works-timeline" : "timeline";
        return document.getElementById(modeContainerId)?.querySelector(".krosmoz-timeline")
          || Array.from(document.querySelectorAll(".krosmoz-timeline"))
            .find((el) => !el.closest("[hidden]") && window.getComputedStyle(el).display !== "none");
      };

      // Positionne le marcheur sur la barre en proportion du scroll.
      const update = () => {
        const maxScroll = scroll.scrollWidth - scroll.clientWidth;
        const progress = maxScroll > 0 ? scroll.scrollLeft / maxScroll : 0;
        const x = progress * Math.max(0, lineWidth() - cursorWidth());

        cursor.style.setProperty("--cursor-x", `${x}px`);
        bar.style.opacity = maxScroll > 0 ? "1" : "0";
      };

      scroll.addEventListener("scroll", update, { passive: true });
      window.addEventListener("resize", update, { signal: cursorEvents.signal });

      // Le fond de la frise suit l'ère de la position courante : au fil du
      // scroll horizontal, on active le fond de l'ère dont le segment
      // contient la position du personnage.
      const updateEraBg = () => {
        const maxScroll = scroll.scrollWidth - scroll.clientWidth;
        const progress = maxScroll > 0 ? scroll.scrollLeft / maxScroll : 0;
        const keys = Object.keys(counts);
        let acc = 0;
        let era = keys[0];
        for (const k of keys) {
          if (progress <= acc + counts[k] / totalItems) {
            era = k;
            break;
          }
          acc += counts[k] / totalItems;
        }
        setActiveBackground(era, tl);
      };

      const updateVisibleTimelineEraBg = () => {
        const activeTimeline = activeTimelineByMode();
        const activeScroll = activeTimeline?.querySelector(".timeline-scroll");
        if (!activeTimeline || !activeScroll) return;

        let activeCounts = {};
        try {
          activeCounts = JSON.parse(activeScroll.dataset.krosmozEraCounts || "{}");
        } catch (err) {
          activeCounts = {};
        }

        const activeKeys = Object.keys(activeCounts);
        const activeTotal = activeKeys.reduce((sum, key) => sum + activeCounts[key], 0);
        if (!activeKeys.length || activeTotal <= 0) return;

        const maxScroll = activeScroll.scrollWidth - activeScroll.clientWidth;
        const progress = maxScroll > 0 ? activeScroll.scrollLeft / maxScroll : 0;
        let acc = 0;
        let era = activeKeys[0];

        for (const key of activeKeys) {
          if (progress <= acc + activeCounts[key] / activeTotal) {
            era = key;
            break;
          }
          acc += activeCounts[key] / activeTotal;
        }

        setActiveBackground(era, activeTimeline);
      };
      window.__krosmozUpdateVisibleTimelineEraBg = updateVisibleTimelineEraBg;

      scroll.addEventListener("scroll", updateEraBg, { passive: true });
      window.addEventListener("resize", updateEraBg, { signal: cursorEvents.signal });
      updateEraBg();
      scroll._krosmozTimelineUpdate = () => {
        update();
        updateEraBg();
      };

      // Saisir le personnage - ou cliquer n'importe où sur la barre -
      // déplace la frise : le curseur suit le pointeur.
      let dragging = false;
      const barRect = () => bar.getBoundingClientRect();

      const jumpTo = (clientX) => {
        const maxScroll = scroll.scrollWidth - scroll.clientWidth;
        const usable = Math.max(1, lineWidth() - cursorWidth());
        const progress = (clientX - barRect().left - cursorWidth() / 2) / usable;
        scroll.scrollLeft = Math.max(0, Math.min(1, progress)) * maxScroll;
        // Met à jour immédiatement le curseur (certains environnements
        // ne déclenchent pas l'événement scroll sur un set programmatique).
        update();
      };

      bar.addEventListener("pointerdown", (e) => {
        dragging = true;
        e.preventDefault();
        try {
          bar.setPointerCapture(e.pointerId);
        } catch (err) {
          /* pointeur synthétique ou déjà relâché : on continue sans capture */
        }
        cursor.classList.add("is-dragging");
        jumpTo(e.clientX);
      });

      bar.addEventListener("pointermove", (e) => {
        if (!dragging) return;
        jumpTo(e.clientX);
      });

      const stopDrag = () => {
        dragging = false;
        cursor.classList.remove("is-dragging");
      };

      bar.addEventListener("pointerup", stopDrag);
      bar.addEventListener("pointercancel", stopDrag);

      // Sur desktop, la page est fixe : la molette sert donc à avancer dans
      // la frise visible, même quand HISTOIRE et ŒUVRES cohabitent dans le DOM.
      window.__krosmozScrollVisibleTimelineBy = (delta, deltaMode = 0) => {
        if (!isDesktopTimeline()) return false;

        const activeTimeline = activeTimelineByMode();
        const activeScroll = activeTimeline?.querySelector(".timeline-scroll");
        if (!activeScroll) return false;

        const maxScroll = activeScroll.scrollWidth - activeScroll.clientWidth;
        if (maxScroll <= 0) return false;

        const unit = deltaMode === 1 ? 36 : deltaMode === 2 ? activeScroll.clientWidth : 1;
        const currentLeft = activeScroll.scrollLeft;
        let nextLeft = Math.max(0, Math.min(maxScroll, currentLeft + delta * unit));

        if (nextLeft === currentLeft && delta !== 0) {
          nextLeft = Math.max(0, Math.min(maxScroll, currentLeft - delta * unit));
        }

        if (nextLeft === currentLeft) return false;

        activeScroll.scrollLeft = nextLeft;
        if (typeof activeScroll._krosmozTimelineUpdate === "function") {
          activeScroll._krosmozTimelineUpdate();
        } else {
          updateVisibleTimelineEraBg();
        }
        return true;
      };

      if (!window.__krosmozTimelineWheelBound) {
        window.__krosmozTimelineWheelBound = true;
        window.addEventListener("wheel", (e) => {
          const dominantDelta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
          if (typeof window.__krosmozScrollVisibleTimelineBy === "function"
            && window.__krosmozScrollVisibleTimelineBy(dominantDelta, e.deltaMode)) {
            e.preventDefault();
          }
        }, { passive: false });
      }

      update();
    }

    // ── Frise verticale classique ──
    function buildVerticalTimeline(filter) {
      const tl = document.getElementById(cfg.containerId);
      tl.innerHTML = "";
      setActiveBackground(filter);
      const shouldAutoExpand = filter !== "all";
      let currentEra = null;
      let eraWrap = null;
      let idx = 0;

      cfg.data.forEach((item) => {
        if (filter !== "all" && item.era !== filter) return;

        if (item.era !== currentEra) {
          // À chaque changement d'ère, on ajoute un titre puis un wrapper pour regrouper ses événements.
          currentEra = item.era;

          const titleWrap = document.createElement("div");
          titleWrap.className = "era-title-wrap";
          titleWrap.dataset.era = item.era;
          titleWrap.innerHTML = `<span class="era-title ${escapeHtml(cfg.eraLabels[item.era].cls)}">${escapeHtml(cfg.eraLabels[item.era].label)}</span>`;
          tl.appendChild(titleWrap);

          eraWrap = document.createElement("div");
          eraWrap.className = `era-bg ${cfg.eraBgClass[item.era]}`;
          tl.appendChild(eraWrap);
        }

        const eventIndex = idx;
        const isOdd = eventIndex % 2 === 0;
        const div = document.createElement("div");
        div.className = `event ${item.era}`;
        div.style.animationDelay = eventIndex * cfg.animationDelayMs + "ms";

        const card = cfg.renderCard(item, eventIndex, { shouldAutoExpand, escapeHtml });
        const dot = `<div class="event-dot ${item.era}${item.major ? " major" : ""}"></div>`;

        if (isOdd) {
          div.innerHTML = `
            ${card.html}
            <div class="event-dot-col">${dot}</div>
            <div class="event-empty"></div>`;
        } else {
          div.innerHTML = `
            <div class="event-empty"></div>
            <div class="event-dot-col">${dot}</div>
            ${card.html}`;
        }

        if (typeof card.onClick === "function") {
          div.querySelector(".event-content")?.addEventListener("click", card.onClick);
        }

        eraWrap.appendChild(div);
        idx++;
      });

      if (filter === "all" && cfg.data.length > 0) {
        // Petite extension en bas pour laisser le dernier fond respirer jusqu'au bas de page.
        const tail = document.createElement("div");
        tail.className = "timeline-tail";
        tl.appendChild(tail);
      }

      allEraTitleAnchors = Array.from(document.querySelectorAll(".era-title-wrap[data-era]"));
      requestScrollBackgroundSync();
    }

    // ── Dispatch ──
    function buildTimeline(filter) {
      currentFilter = filter;
      const tl = document.getElementById(cfg.containerId);
      if (!tl) return;

      if (cfg.layout === "horizontal-scroll") {
        buildHorizontalTimeline(filter);
      } else {
        buildVerticalTimeline(filter);
      }

      tl.dispatchEvent(new CustomEvent("krosmoz:timeline-rendered", {
        bubbles: true,
        detail: {
          containerId: cfg.containerId,
          filter,
          layout: cfg.layout
        }
      }));
    }

    // Synchronise l'état visuel des boutons avec le filtre actuellement appliqué.
    function setActiveEraButton(filter) {
      document.querySelectorAll(".era-btn").forEach((btn) => {
        btn.classList.toggle("active", btn.dataset.filter === filter);
      });
    }

    function setFilter(filter) {
      setActiveEraButton(filter);
      buildTimeline(filter);
    }

    document.querySelectorAll(".era-btn").forEach((btn) => {
      btn.addEventListener("click", () => setFilter(btn.dataset.filter));
    });

    if (cfg.navFilterSelector) {
      document.querySelectorAll(cfg.navFilterSelector).forEach((btn) => {
        btn.addEventListener("click", () => setFilter(btn.dataset.navFilter));
      });
    }

    window.addEventListener("scroll", requestScrollBackgroundSync, { passive: true });
    window.addEventListener("resize", requestScrollBackgroundSync);

    // Lecture du paramètre d'URL au chargement de la page.
    const initialFilter = (() => {
      if (!cfg.readUrlParam) return "all";
      const era = new URLSearchParams(window.location.search).get("era");
      return cfg.eraLabels[era] ? era : "all";
    })();

    setActiveEraButton(initialFilter);
    buildTimeline(initialFilter);
    setupTimelineSearch();
  };
})();
