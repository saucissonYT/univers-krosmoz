/*
  Oeuvres — onglets Animation / Jeux / Webtoon avec fiches style personnages.
  Site développé par phomsay pour zaki. Contact Discord : @phomsay671.
*/

(function () {
  'use strict';

  /* ─── Catégorisation ─── */
  const CATEGORY_MAP = {
    animation: (w) => w.type === 'Série / film',
    jeux:      (w) => w.type === 'Game' || w.type === 'MMO',
    webtoon:   (w) => w.type === 'Webtoon' || w.type === 'Manga'
  };

  // Fond utilisé par la transition : le background de la page (banner).
  const PAGE_BG = '../../assets/oeuvres/oeuvres-bg.jpg';
  let sortMode = 'initial';

  const simulatedHeartsFor = (key) => {
    let hash = 2166136261;
    for (const char of String(key || "")) {
      hash ^= char.charCodeAt(0);
      hash = Math.imul(hash, 16777619);
    }
    return 35 + (Math.abs(hash) % 965);
  };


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

  /* ─── Génération des cartes ─── */
  const buildCard = (work) => {
    const a = document.createElement('a');
    a.className = 'work-card';
    // Chaque fiche ouvre son hub (comme les fiches des pages Régions/Personnages).
    a.href = 'oeuvre-detail.html?work=' + encodeURIComponent(work.slug || '');
    a.dataset.workTitle = (work.title || '').toLowerCase();
    a.dataset.workType = work.type || '';
    a.dataset.workSlug = work.slug || '';
    a.dataset.originalOrder = String(work.__originalOrder || 0);
    a.dataset.popularityHearts = String(simulatedHeartsFor('work:' + (work.slug || work.title || '')));
    applyCropVariables(a, work);

    const media = document.createElement('span');
    media.className = 'work-card-media';
    media.setAttribute('aria-hidden', 'true');

    const img = document.createElement('img');
    img.src = work.image || '';
    img.alt = work.title || '';
    img.loading = 'lazy';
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
    badge.setAttribute('aria-label', a.dataset.popularityHearts + ' coeurs reçus');
    badge.textContent = '♥ ' + a.dataset.popularityHearts;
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
  };

  const sortVisibleGrid = () => {
    const visibleGrid = document.querySelector('[data-works-grid]:not([hidden])');
    if (!visibleGrid) return;
    const cards = Array.from(visibleGrid.querySelectorAll('.work-card'));
    cards.sort((first, second) => {
      if (sortMode === 'az') {
        return (first.dataset.workTitle || '').localeCompare(second.dataset.workTitle || '', 'fr', {
          sensitivity: 'base',
          ignorePunctuation: true
        });
      }
      if (sortMode === 'popularity') {
        const popularityDelta = Number(second.dataset.popularityHearts || 0) - Number(first.dataset.popularityHearts || 0);
        if (popularityDelta !== 0) return popularityDelta;
        return (first.dataset.workTitle || '').localeCompare(second.dataset.workTitle || '', 'fr', {
          sensitivity: 'base',
          ignorePunctuation: true
        });
      }
      return Number(first.dataset.originalOrder || 0) - Number(second.dataset.originalOrder || 0);
    });
    visibleGrid.append(...cards);
  };

  const updateSortButtons = () => {
    const azSortButton = document.querySelector('[data-works-sort="az"]');
    const popularitySortButton = document.querySelector('[data-works-sort="popularity"]');
    if (azSortButton) {
      azSortButton.classList.toggle('is-active', sortMode === 'az');
      azSortButton.setAttribute('aria-pressed', String(sortMode === 'az'));
    }
    if (popularitySortButton) {
      popularitySortButton.classList.toggle('is-active', sortMode === 'popularity');
      popularitySortButton.setAttribute('aria-pressed', String(sortMode === 'popularity'));
    }
  };

  /* ─── Recherche par nom d'œuvre (comme Bestiaire / Personnages) ─── */
  const applySearch = () => {
    const input = document.getElementById('works-search');
    const empty = document.querySelector('[data-works-empty]');
    if (!input || !empty) return;
    const q = input.value.trim().toLowerCase();
    const visibleGrid = document.querySelector('[data-works-grid]:not([hidden])');
    let shown = 0;
    sortVisibleGrid();
    if (visibleGrid) {
      visibleGrid.querySelectorAll('.work-card').forEach((card) => {
        const match = !q || (card.dataset.workTitle || '').includes(q);
        card.hidden = !match;
        if (match) shown++;
      });
    }
    empty.hidden = shown !== 0;
  };

  /* ─── Illustration aléatoire par tuile (même fonctionnement que Personnages / Bestiaire) ─── */
  const applyRandomTabImage = (mode) => {
    const grid = document.querySelector('[data-works-grid="' + mode + '"]');
    const tab = document.querySelector('[data-works-mode="' + mode + '"] .p2-tab-image');
    if (!grid || !tab) return;
    const images = Array.from(grid.querySelectorAll('img[src]')).filter((img) => (img.getAttribute('src') || '').trim());
    if (!images.length) return;
    const random = images[Math.floor(Math.random() * images.length)];
    tab.style.setProperty('--p2-tab-image', 'url("' + random.getAttribute('src') + '")');
  };

  /* ─── Switch d'onglet ─── */
  let currentMode = 'animation';

  const switchTab = (mode) => {
    if (mode === currentMode) return;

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
    });
    currentMode = mode;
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
        switchTab(tab.dataset.worksMode);
      });
    });

    // Activer le premier onglet
    const firstTab = document.querySelector('[data-works-mode="animation"]');
    if (firstTab) firstTab.classList.add('is-active');
    currentMode = 'animation';

    // Recherche par nom d'œuvre
    const searchInput = document.getElementById('works-search');
    if (searchInput) searchInput.addEventListener('input', applySearch);
    const azSortButton = document.querySelector('[data-works-sort="az"]');
    const popularitySortButton = document.querySelector('[data-works-sort="popularity"]');
    if (azSortButton) {
      azSortButton.addEventListener('click', () => {
        sortMode = sortMode === 'az' ? 'initial' : 'az';
        updateSortButtons();
        applySearch();
      });
    }
    if (popularitySortButton) {
      popularitySortButton.addEventListener('click', () => {
        sortMode = sortMode === 'popularity' ? 'initial' : 'popularity';
        updateSortButtons();
        applySearch();
      });
    }
  };

  // Lancer l'init
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => setTimeout(init, 150));
  } else {
    setTimeout(init, 150);
  }
})();
