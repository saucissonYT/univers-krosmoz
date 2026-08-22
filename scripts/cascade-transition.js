// Cascade transition — damier hexagonal réutilisable sur tout le site.
// Utilisé par personnages, régions, bestiaire, artefacts.
//
// Utilisation :
//   CascadeTransition.run({
//     bgImageUrl: "/assets/...",
//     applySwap:  () => { ...changer le contenu... },
//     done:       () => { ...nettoyage... }
//   });
//
// Règles :
//   Desktop uniquement (largeur ≥ 721 px). En mobile ou prefers-reduced-motion,
//   applySwap est appelé immédiatement sans animation.
//   Le voile sombre s'intensifie pendant la couverture et s'estompe pendant
//   la révélation pour éviter tout flash entre les deux pages.
//
// Site développé par phomsay pour zaki.
// Contact Discord : @phomsay671. Dev web : phomsay. Admin : sauci.
// Recherche et édition : Zaki & B.



(function () {
  "use strict";

  if (window.CascadeTransition) return; // déjà chargé

  /* ===========================
     CONSTANTES DE GÉOMÉTRIE
     =========================== */

  const CASCADE_STEP_MS = 22;   // délai entre colonnes (balayage gauche → droite)
  const COVER_MS        = 240;  // durée d'apparition d'un hexagone (fermeture)
  const REVEAL_MS       = 320;  // durée de disparition d'un hexagone (révélation)

  // Hexagones pointe en haut, rayon circumradius r.
  const HEX_R       = 104;
  const HEX_W       = Math.sqrt(3) * HEX_R;          // largeur boîte
  const HEX_H       = 2 * HEX_R;                     // hauteur boîte
  const HEX_STEP_X  = HEX_W;                         // pas horizontal
  const HEX_STEP_Y  = HEX_H * 0.75;                  // pas vertical
  const HEX_OFFSET  = HEX_STEP_X / 2;                // décalage demi-colonne

  /* ===========================
     DÉTECTEURS
     =========================== */

  const isDesktop = () => window.matchMedia("(min-width: 721px)").matches;
  const prefersReducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ===========================
     GÉOMÉTRIE COVER
     =========================== */

  const computeCover = (gridW, gridH, imgW, imgH) => {
    const scale  = Math.max(gridW / imgW, gridH / imgH);
    const fullW  = imgW * scale;
    const fullH  = imgH * scale;
    return {
      fullW,
      fullH,
      offsetX: (fullW - gridW) / 2,
      offsetY: (fullH - gridH) / 2
    };
  };

  /* ===========================
     PRÉCHARGEMENT IMAGE
     =========================== */

  const imageCache = new Map();

  const preloadImage = (url) => {
    if (!url) return Promise.resolve(null);
    if (imageCache.has(url)) return Promise.resolve(imageCache.get(url));
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => { imageCache.set(url, img); resolve(img); };
      img.onerror = () => resolve(null);
      img.src = url;
    });
  };

  /* ===========================
     CONSTRUCTION DU VOILE
     =========================== */

  const buildOverlay = (bgImageUrl, img, viewportCover) => {
    const vw = window.innerWidth;
    const vh = window.innerHeight;

    const overlay = document.createElement("div");
    overlay.className = "cascade-overlay";
    overlay.setAttribute("aria-hidden", "true");

    const cols  = Math.ceil((vw + 2 * HEX_STEP_X) / HEX_STEP_X) + 2;
    const rows  = Math.ceil((vh + 2 * HEX_STEP_Y) / HEX_STEP_Y) + 2;
    const startX = -HEX_STEP_X;
    const startY = -HEX_STEP_Y;

    // Cover par défaut sur toute la grille (les tuiles de bordure ont une
    // tranche valide). Avec viewportCover, on cadre l'image sur l'ÉCRAN :
    // pas de sur-zoom, l'image s'affiche comme prévu (les tuiles hors écran
    // sont invisibles, clipées par l'overflow du voile).
    const cover = (img && img.complete && img.naturalWidth > 0)
      ? computeCover(
          viewportCover ? vw : cols * HEX_STEP_X,
          viewportCover ? vh : rows * HEX_STEP_Y,
          img.naturalWidth,
          img.naturalHeight
        )
      : null;

    const veilGradient = "linear-gradient(180deg, rgba(2,3,8,0.75), rgba(2,3,8,0.88))";
    const tiles = [];

    for (let row = 0; row < rows; row += 1) {
      const offsetXHalf = row % 2 ? HEX_OFFSET : 0;
      for (let col = 0; col < cols; col += 1) {
        const tile = document.createElement("span");
        tile.className = "cascade-tile";

        const x = startX + col * HEX_STEP_X + offsetXHalf;
        const y = startY + row * HEX_STEP_Y;

        tile.style.setProperty("--hex-left", `${x}px`);
        tile.style.setProperty("--hex-top",  `${y}px`);
        tile.style.setProperty("--hex-w",    `${HEX_W}px`);
        tile.style.setProperty("--hex-h",    `${HEX_H}px`);

        if (cover) {
          tile.style.setProperty("--bg-w", `${cover.fullW}px`);
          tile.style.setProperty("--bg-h", `${cover.fullH}px`);
          // Cadrage de l'image : en mode viewportCover, l'image est cadrée sur
          // l'ÉCRAN (l'origine est le viewport, x/y absolus). Sinon, sur la
          // grille d'hexagones (l'origine est startX/startY). Mélanger les
          // deux décalait l'image de 180 px vers la gauche et laissait une
          // bande SANS IMAGE sur le bord droit de l'écran (visible en
          // desktop 16:9 où échelle = 1).
          const originX = viewportCover ? 0 : startX;
          const originY = viewportCover ? 0 : startY;
          tile.style.setProperty("--bg-x", `${-(cover.offsetX + x - originX)}px`);
          tile.style.setProperty("--bg-y", `${-(cover.offsetY + y - originY)}px`);
        }

        // Fond : voile sombre + image (si disponible).
        if (bgImageUrl) {
          tile.style.background =
            `${veilGradient}, url("${bgImageUrl}") ` +
            `var(--bg-x, 0px) var(--bg-y, 0px) / var(--bg-w, 100%) var(--bg-h, 100%) no-repeat`;
        } else {
          tile.style.background = veilGradient;
        }

        overlay.appendChild(tile);
        tiles.push(tile);
      }
    }

    document.body.appendChild(overlay);
    return { overlay, tiles, cols };
  };

  /* ===========================
     ANIMATIONS
     =========================== */

  const animateTiles = (tiles, cols, keyframes, duration) => {
    const anims = [];
    let maxDelay = 0;
    tiles.forEach((tile, i) => {
      const delay = (i % cols) * CASCADE_STEP_MS;
      anims.push(tile.animate(keyframes, {
        duration,
        delay,
        easing: "cubic-bezier(0.4, 0, 0.2, 1)",
        fill: "forwards"
      }));
      maxDelay = Math.max(maxDelay, delay);
    });
    // Renvoie les animations (pour attendre leur fin réelle) et la durée estimée.
    return { anims, total: maxDelay + duration };
  };

  // Révélation UNIFORME : toutes les tuiles partagent la même durée et la
  // même magnitude (un micro-décalage constant, pas de glitch aléatoire).
  const revealTiles = (tiles, cols) => {
    let total = 0;
    tiles.forEach((tile, i) => {
      const delay = (i % cols) * CASCADE_STEP_MS;
      const dur   = REVEAL_MS;

      tile.animate([
        { opacity: 1, transform: "translate(0px, 0px) scale(1)" },
        { opacity: 0, transform: "translate(0px, 0px) scale(1)" }
      ], { duration: dur, delay, easing: "cubic-bezier(0.4, 0, 0.2, 1)", fill: "forwards" });

      total = Math.max(total, delay + dur);
    });
    return total;
  };

  /* ===========================
     ORCHESTRATION
     =========================== */

  const runTransition = ({ bgImageUrl, applySwap, done, viewportCover }) => {
    if (typeof applySwap !== "function") return;
    done = done || (() => {});

    // Pas d'animation si mobile ou reduced-motion.
    if (!isDesktop() || prefersReducedMotion()) {
      applySwap();
      done();
      return;
    }

    // Verrouille le scroll de la page pendant la transition : la scrollbar
    // native est peinte par le navigateur AU-DESSUS de tout contenu (même un
    // overlay fixed z-index 1400) — la seule façon garantie de la faire
    // disparaître pendant la couverture est de retirer le scroll lui-même.
    // L'overflow est restauré à la fin de la transition (même en cas
    // d'erreur via le try/finally du nettoyage).
    const root = document.documentElement;
    const prevOverflow = root.style.overflow;
    root.style.overflow = "hidden";

    preloadImage(bgImageUrl).then((img) => {
      const { overlay, tiles, cols } = buildOverlay(bgImageUrl, img, viewportCover);

      // 1. COUVERTURE : hexagones apparaissent G→D, voile sombre s'intensifie.
      const { anims: coverAnims, total: coverTotal } = animateTiles(tiles, cols, [
        { opacity: 0 },
        { opacity: 1 }
      ], COVER_MS);

      overlay.animate([
        { backgroundColor: "rgba(11, 13, 22, 0)" },
        { backgroundColor: "rgba(11, 13, 22, 1)" }
      ], { duration: coverTotal, easing: "linear", fill: "forwards" });

      // 2. SWAP puis RÉVÉLATION.
      // On attend la FIN RÉELLE de la couverture (et non un simple timer) :
      // si l'animation lag sous charge, un timer naviguerait trop tôt et
      // couperait la transition au milieu. Filet : +600ms si jamais une
      // animation était annulée.
      const coverDone = Promise.all(coverAnims.map((a) => a.finished.catch(() => {})));
      const fallback = new Promise((resolve) => window.setTimeout(resolve, coverTotal + 600));

      Promise.race([coverDone, fallback]).then(() => {
        applySwap();

        const revealTotal = revealTiles(tiles, cols);

        overlay.animate([
          { backgroundColor: "rgba(11, 13, 22, 1)" },
          { backgroundColor: "rgba(11, 13, 22, 0)" }
        ], { duration: revealTotal, easing: "linear", fill: "forwards" });

        window.setTimeout(() => {
          overlay.remove();
          root.style.overflow = prevOverflow;
          done();
        }, revealTotal + 30);
      });
    }).catch(() => {
      // Filet de sécurité : en cas d'échec du préchargement, on restaure le
      // scroll et on applique quand même le swap.
      root.style.overflow = prevOverflow;
      applySwap();
      done();
    });
  };

  /* ===========================
     API PUBLIQUE
     =========================== */

  window.CascadeTransition = {
    run: runTransition,
    // Expose les constantes pour les pages qui en ont besoin.
    HEX_R,
    HEX_W,
    HEX_H,
    HEX_STEP_X,
    HEX_STEP_Y
  };
})();
