/*
  Bascule HISTOIRE ⇄ ŒUVRES dans la même page, avec la transition cascade du
  site (damier d'hexagones qui couvre puis se dissout) — exactement comme les
  onglets des index Personnages / Régions / Œuvres.

  Les deux frises coexistent dans la page (conteneurs #timeline et
  #works-timeline, chacun construit par chronologie.js / chronologie-oeuvres.js) :
  la bascule n'échange que leur visibilité derrière la cascade. Aucune
  navigation, donc aucune coupure possible au changement de page.

  Site développé par phomsay pour zaki.
  Contact Discord : @phomsay671. Dev web : phomsay. Admin : sauci.
  Recherche et édition : Zaki & B.
*/

(function () {
  'use strict';

  const MODES = {
    historique: {
      url: '/pages/chronologies/chronologie-historique',
      containerId: 'timeline',
      placeholder: "Nom de l'événement"
    },
    oeuvres: {
      url: '/pages/chronologies/chronologie-oeuvres',
      containerId: 'works-timeline',
      placeholder: "Nom de l'œuvre"
    }
  };

  // Fond FIXE de la cascade (même image que la config cascadeBg des frises).
  // ?v=2 : nouvelle image CHRONOLOGIES (évite le cache navigateur).
  const CASCADE_BG = '../../assets/chronologie/cascade-bg.webp?v=2';

  const modeFromHref = (href) => ((href || '').includes('chronologie-oeuvres') ? 'oeuvres' : 'historique');
  const modeFromPath = () => (location.pathname.includes('chronologie-oeuvres') ? 'oeuvres' : 'historique');

  const body = document.body;
  let currentMode = body.dataset.chronologieMode === 'oeuvres' ? 'oeuvres' : 'historique';
  const input = document.querySelector('.timeline-search-input');

  // Applique l'état visuel du mode courant : conteneur visible, placeholder
  // de recherche, tuile hexagonale active.
  const applyMode = (mode) => {
    body.dataset.chronologieMode = mode;

    Object.keys(MODES).forEach((m) => {
      const el = document.getElementById(MODES[m].containerId);
      if (el) el.hidden = m !== mode;
    });

    if (input) input.placeholder = MODES[mode].placeholder;

    document.querySelectorAll('.timeline-tile').forEach((tile) => {
      tile.classList.toggle('is-active', modeFromHref(tile.getAttribute('href')) === mode);
    });
  };

  // Étend le fond d'ère (l'ambiance qui change selon l'ère de la position
  // courante) depuis le haut de la frise jusqu'au bas réel de la page. Quand
  // les mentions légales existent, elles servent de repère; sur /chronologies/
  // elles sont masquées, donc on retombe sur le bas du document/viewport.
  const extendEraBackground = () => {
    const legal = document.querySelector('.krosmoz-legal-notice');
    const visibleTl = Array.from(document.querySelectorAll('.krosmoz-timeline'))
      .find((el) => el.offsetParent !== null);
    if (!visibleTl) return;

    const top = visibleTl.getBoundingClientRect().top + window.scrollY;
    const fallbackEnd = Math.max(
      document.documentElement.scrollHeight || 0,
      document.body.scrollHeight || 0,
      window.scrollY + window.innerHeight
    );
    const end = legal
      ? legal.getBoundingClientRect().bottom + window.scrollY
      : fallbackEnd;
    const height = Math.max(0, end - top);

    document.querySelectorAll('.timeline-era-bg').forEach((bg) => {
      bg.style.top = '0';
      bg.style.bottom = 'auto';
      bg.style.height = height + 'px';
    });
  };

  // Bascule de mode : la cascade couvre l'écran, on échange la visibilité des
  // frises derrière, puis la cascade se dissout. Sur mobile / reduced-motion,
  // l'échange est direct (comme la cascade du site).
  const switchMode = (mode) => {
    if (mode === currentMode) return;

    const doSwap = () => {
      applyMode(mode);
      currentMode = mode;
      // Recalcule la barre de scroll / le fond d'ère de la frise devenue visible.
      window.dispatchEvent(new Event('resize'));
      extendEraBackground();
    };

    const desktop = window.matchMedia && window.matchMedia('(min-width: 721px)').matches;
    const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (window.CascadeTransition && window.CascadeTransition.run && desktop && !reduce) {
      window.CascadeTransition.run({
        bgImageUrl: CASCADE_BG,
        // Cadre l'image sur l'écran (pas de sur-zoom) pour la chronologie.
        viewportCover: true,
        applySwap: doSwap
      });
    } else {
      doSwap();
    }

    try {
      history.pushState(null, '', MODES[mode].url);
    } catch (err) {
      /* environnement restreint : l'URL reste inchangée */
    }
  };

  const chronologyModeLink = (target) => {
    if (!target || !target.closest) return null;
    return target.closest(
      '.timeline-tile, .top-nav a[href*="chronologie-historique"], .top-nav a[href*="chronologie-oeuvres"]'
    );
  };

  // Clic délégué sur les tuiles hexagonales et les liens de la navbar
  // Chronologie (survit aux reconstructions du moteur et du header).
  document.addEventListener('click', (e) => {
    const link = chronologyModeLink(e.target);
    if (!link) return;
    if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    switchMode(modeFromHref(link.getAttribute('href') || link.href));
  });

  // Boutons précédent/suivant du navigateur : on resynchronise le mode depuis l'URL.
  window.addEventListener('popstate', () => {
    const mode = modeFromPath();
    if (mode !== currentMode) {
      applyMode(mode);
      currentMode = mode;
      window.dispatchEvent(new Event('resize'));
      extendEraBackground();
    }
  });

  // Le bas de page (bouton de contribution, mentions légales) est injecté par
  // legal-notice.js : on recalcule l'extension une fois tout chargé, puis à
  // chaque redimensionnement.
  window.addEventListener('resize', extendEraBackground);
  window.addEventListener('load', extendEraBackground);

  applyMode(currentMode);
  extendEraBackground();
})();
