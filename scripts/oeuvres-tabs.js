/*
  Œuvres — onglets du catalogue avec fiches style personnages.
  Site développé par phomsay pour zaki. Contact Discord : @phomsay671.
*/

(function () {
  'use strict';

  /* ─── Catégorisation ─── */
  const CATEGORY_MAP = {
    animation: (w) => w.type === 'Série / film',
    jeux:      (w) => w.type === 'Game' || w.type === 'MMO',
    webtoon:   (w) => w.type === 'Webtoon' || w.type === 'Manga',
    bd:        (w) => w.type === 'BD' || w.type === 'Comics',
    romans:    (w) => w.type === 'Roman' || w.type === 'Livre-jeu'
  };

  // Fond utilisé par la transition : le background de la page (banner).
  const PAGE_BG = '../../assets/ui/bg-oeuvres.webp';
  let sortMode = 'initial';

  /* ─── Cadrage responsive des visuels ─── */
  const applyCropVariables = (card, work) => {
    const store = window.KROSMOZ_WORK_CROPS;
    const entry = store && store.works ? store.works[work.slug] : null;
    if (!entry) return;

    const setCrop = (name, crop) => {
      if (!crop) return;
      const x = Number.isFinite(Number(crop.x)) ? Number(crop.x) : 50;
      const y = Number.isFinite(Number(crop.y)) ? Number(crop.y) : 50;
      const scale = Number.isFinite(Number(crop.scale)) ? Number(crop.scale) : 1;
      const safeY = Math.max(0, Math.min(100, y));
      const minScaleForY = 1 + (Math.abs(safeY - 50) / 50) * 0.30;
      const safeScale = Math.max(minScaleForY, Math.max(1, Math.min(1.3, scale)));
      const panY = (50 - safeY) * (safeScale - 1);
      card.style.setProperty(`--crop-${name}-x`, `${Math.max(0, Math.min(100, x))}%`);
      card.style.setProperty(`--crop-${name}-y`, `${safeY}%`);
      card.style.setProperty(`--crop-${name}-scale`, String(safeScale));
      card.style.setProperty(`--crop-${name}-pan-y`, `${panY}%`);
    };

    setCrop('default', entry.default);
    setCrop('mobile', entry.mobile);
    setCrop('tablet', entry.tablet);
    setCrop('desktop', entry.desktop);
    setCrop('wide', entry.wide);
  };

  const normalizeSearch = (text) => text.normalize('NFD').replace(/\p{M}/gu, '')
    .toLowerCase().replace(/œ/g, 'oe').replace(/[^a-z0-9]+/g, ' ').trim();

  /* ─── Génération des cartes ─── */
  const covers = window.KROSMOZ.helpers.createImageLoader();
  const buildCard = (work) => {
    const a = document.createElement('a');
    a.className = 'work-card';
    a.href = work.catalogueHref;
    a.dataset.workTitle = (work.title || '').toLowerCase();
    a.dataset.search = normalizeSearch([work.title, work.type, work.keywords].join(' '));
    a.dataset.workType = work.type || '';
    a.dataset.workSlug = work.slug || '';
    a.dataset.originalOrder = String(work.__originalOrder || 0);
    applyCropVariables(a, work);

    const media = document.createElement('span');
    media.className = 'work-card-media';
    media.setAttribute('aria-hidden', 'true');

    const img = document.createElement('img');
    const url = work.image?.replace('assets/oeuvres/bestiale.webp', 'assets/ui/bestiale.webp');
    if (url) {
      img.dataset.cover = url;
      covers.load(img, url);
    }
    img.alt = work.title || '';
    img.decoding = 'async';
    media.append(img);
    a.append(media);

    const shade = document.createElement('span');
    shade.className = 'work-card-shade';
    shade.setAttribute('aria-hidden', 'true');
    a.append(shade);

    const copy = document.createElement('span');
    copy.className = 'work-card-copy';

    const strong = document.createElement('strong');
    strong.textContent = work.title || '';
    copy.append(strong);

    const typeSpan = document.createElement('span');
    typeSpan.textContent = work.type || '';
    copy.append(typeSpan);
    a.append(copy);

    const badge = document.createElement('span');
    badge.className = 'popularity-heart-badge';
    badge.setAttribute('aria-label', '0 coeur reçu');
    badge.textContent = '♥ 0';
    a.append(badge);

    return a;
  };

  /* ─── Remplissage des grilles ─── */
  const populateGrids = (works) => {
    Object.keys(CATEGORY_MAP).forEach((cat) => {
      const grid = document.querySelector('[data-works-grid="' + cat + '"]');
      if (!grid) return;
      grid.innerHTML = '';
      works.filter(CATEGORY_MAP[cat]).forEach((work, index) => {
        work.__originalOrder = index;
        grid.append(buildCard(work));
      });
    });

    window.KROSMOZ?.hydratePageLikeBadges?.(
      document.querySelectorAll('.work-card'),
      (card) => {
        const slug = String(card.dataset.workSlug || '').trim().toLowerCase();
        return /^[a-z0-9-]{1,80}$/.test(slug) ? `/pages/chronologies/oeuvre/${slug}` : '';
      }
    );
  };

  const sortVisibleGrid = () => {
    const visibleGrid = document.querySelector('[data-works-grid]:not([hidden])');
    if (!visibleGrid) return;
    const cards = Array.from(visibleGrid.querySelectorAll('.work-card'));
    const compareTitles = (first, second) => (first.dataset.workTitle || '').localeCompare(second.dataset.workTitle || '', 'fr', {
      sensitivity: 'base',
      ignorePunctuation: true
    });
    const cardPopularity = (card) => Number.parseInt(card.dataset.popularityCount || '0', 10) || 0;

    cards.sort((first, second) => {
      if (sortMode === 'az') {
        return compareTitles(first, second);
      }
      if (sortMode === 'trend') {
        return cardPopularity(second) - cardPopularity(first) || compareTitles(first, second);
      }
      return Number(first.dataset.originalOrder || 0) - Number(second.dataset.originalOrder || 0);
    });
    visibleGrid.append(...cards);
  };

  const updateSortButtons = () => {
    document.querySelectorAll('[data-works-sort]').forEach((button) => {
      const isActive = button.dataset.worksSort === sortMode;
      button.classList.toggle('is-active', isActive);
      button.setAttribute('aria-pressed', String(isActive));
    });
  };

  /* ─── Recherche par nom d'œuvre (comme Bestiaire / Personnages) ─── */
  const applySearch = () => {
    const input = document.getElementById('works-search');
    const empty = document.querySelector('[data-works-empty]');
    if (!input || !empty) return;
    const terms = normalizeSearch(input.value).split(' ');
    const matches = (card) => terms.every((term) => card.dataset.search.includes(term));
    const visibleGrid = document.querySelector('[data-works-grid]:not([hidden])');
    let shown = 0;
    sortVisibleGrid();
    if (visibleGrid) {
      visibleGrid.querySelectorAll('.work-card').forEach((card) => {
        const match = matches(card);
        card.hidden = !match;
        if (match) shown++;
      });
    }
    empty.hidden = shown !== 0;
    if (!shown) {
      const alternatives = Array.from(document.querySelectorAll('[data-works-grid][hidden]'))
        .filter((grid) => Array.from(grid.children).some(matches));
      empty.textContent = alternatives.length ? 'Résultats dans ' : 'Aucun résultat ne correspond à votre recherche.';
      alternatives.forEach((grid, index) => {
        const link = document.createElement('a');
        link.href = '#' + grid.dataset.worksGrid;
        link.textContent = grid.getAttribute('aria-label');
        if (index) empty.append(' · ');
        empty.append(link);
      });
    }
  };

  /* ─── Illustration aléatoire par tuile (même fonctionnement que Personnages / Bestiaire) ─── */
  const applyRandomTabImage = (mode) => {
    const grid = document.querySelector('[data-works-grid="' + mode + '"]');
    const tab = document.querySelector('[data-works-mode="' + mode + '"] .p2-tab-image');
    if (!grid || !tab) return;
    const images = grid.querySelectorAll('img[data-cover]');
    if (!images.length) return;
    const random = images[Math.floor(Math.random() * images.length)];
    tab.style.setProperty('--p2-tab-image', 'url("' + random.dataset.cover + '")');
  };

  /* ─── Switch d'onglet ─── */
  let currentMode = 'animation';
  const modeFromHash = () => {
    const hash = String(window.location.hash || '').replace(/^#/, '');
    return Object.hasOwn(CATEGORY_MAP, hash) ? hash : 'animation';
  };

  const switchTab = (mode, options = {}) => {
    if (!CATEGORY_MAP[mode]) return;
    if (mode === currentMode) {
      if (options.updateHash) window.history.replaceState(null, '', '#' + mode);
      return;
    }

    const oldGrid = document.querySelector('[data-works-grid="' + currentMode + '"]');
    const newGrid = document.querySelector('[data-works-grid="' + mode + '"]');
    if (!oldGrid || !newGrid) return;

    const doSwap = () => {
      oldGrid.hidden = true;
      newGrid.hidden = false;
      applySearch();
    };

    // Cascade si disponible, sinon swap direct
    if (window.CascadeTransition && window.CascadeTransition.run) {
      window.CascadeTransition.run({
        bgImageUrl: PAGE_BG,
        applySwap: doSwap
      });
    } else {
      doSwap();
    }

    // Mettre à jour les onglets actifs
    document.querySelectorAll('[data-works-mode]').forEach((t) => {
      t.classList.toggle('is-active', t.dataset.worksMode === mode);
      t.setAttribute('aria-current', t.dataset.worksMode === mode ? 'true' : 'false');
    });
    currentMode = mode;
    if (options.updateHash) window.history.replaceState(null, '', '#' + mode);
  };

  /* ─── Init ─── */
  const init = () => {
    const works = window.KROSMOZ_WORKS;
    if (!works || !works.length) {
      setTimeout(init, 200);
      return;
    }

    populateGrids(works);

    // Illustration aléatoire par tuile
    Object.keys(CATEGORY_MAP).forEach(applyRandomTabImage);

    // Attacher les listeners sur chaque onglet
    document.querySelectorAll('[data-works-mode]').forEach((tab) => {
      tab.addEventListener('click', (e) => {
        e.preventDefault();
        switchTab(tab.dataset.worksMode, { updateHash: true });
      });
    });

    // Activer l'onglet demandé par l'ancre, ou Animation par défaut.
    const initialMode = modeFromHash();
    document.querySelectorAll('[data-works-grid]').forEach((grid) => {
      grid.hidden = grid.dataset.worksGrid !== initialMode;
    });
    document.querySelectorAll('[data-works-mode]').forEach((tab) => {
      tab.classList.toggle('is-active', tab.dataset.worksMode === initialMode);
      tab.setAttribute('aria-current', tab.dataset.worksMode === initialMode ? 'true' : 'false');
    });
    currentMode = initialMode;

    // Recherche par nom d'œuvre
    const searchInput = document.getElementById('works-search');
    if (searchInput) searchInput.addEventListener('input', applySearch);
    if (searchInput?.value) applySearch();
    document.querySelectorAll('[data-works-sort]').forEach((button) => {
      button.addEventListener('click', () => {
        const nextSortMode = button.dataset.worksSort || 'initial';
        sortMode = sortMode === nextSortMode ? 'initial' : nextSortMode;
        updateSortButtons();
        applySearch();
      });
    });
    window.addEventListener('krosmoz:page-like-counts-ready', () => {
      if (sortMode === 'trend') applySearch();
    });
    window.addEventListener('hashchange', () => {
      switchTab(modeFromHash());
    });
  };

  // Lancer l'init
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
