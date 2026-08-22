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

  /* ─── Génération des cartes ─── */
  const buildCard = (work) => {
    const a = document.createElement('a');
    a.className = 'work-card';
    // Chaque fiche ouvre son hub (comme les fiches des pages Régions/Personnages).
    a.href = 'oeuvre-detail.html?work=' + encodeURIComponent(work.slug || '');
    a.dataset.workTitle = (work.title || '').toLowerCase();
    a.dataset.workType = work.type || '';

    const img = document.createElement('img');
    img.src = work.image || '';
    img.alt = work.title || '';
    img.loading = 'lazy';
    img.decoding = 'async';
    a.append(img);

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
    return a;
  };

  /* ─── Remplissage des grilles ─── */
  const populateGrids = (works) => {
    Object.keys(CATEGORY_MAP).forEach((cat) => {
      const grid = document.querySelector('[data-works-grid="' + cat + '"]');
      if (!grid) return;
      grid.innerHTML = '';
      works.filter(CATEGORY_MAP[cat]).forEach((work) => {
        grid.append(buildCard(work));
      });
    });
  };

  /* ─── Recherche par nom d'œuvre (comme Bestiaire / Personnages) ─── */
  const applySearch = () => {
    const input = document.getElementById('works-search');
    const empty = document.querySelector('[data-works-empty]');
    if (!input || !empty) return;
    const q = input.value.trim().toLowerCase();
    const visibleGrid = document.querySelector('[data-works-grid]:not([hidden])');
    let shown = 0;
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
  };

  // Lancer l'init
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => setTimeout(init, 150));
  } else {
    setTimeout(init, 150);
  }
})();
