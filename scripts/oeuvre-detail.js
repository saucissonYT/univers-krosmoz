/*
  Hub d'une œuvre du Krosmoz — style des hubs Régions.
  Remplit la page depuis KROSMOZ_WORKS (même source que l'index Œuvres).
  Site développé par phomsay pour zaki. Contact Discord : @phomsay671.
*/

(function () {
  'use strict';

  const LINK_TARGETS = {
    launcher: 'https://www.ankama.com/fr/launcher',
    webtoon: 'https://www.allskreen.com/webtoon'
  };

  // Visuels horizontaux réservés aux suggestions ; les couvertures des fiches restent intactes.
  const SUGGESTION_IMAGES = {
    // France Télévisions : https://www.francetvpro.fr/contenu-de-presse/65762658
    'wakfu-saison-4': '../../assets/oeuvres/suggestions/wakfu-saison-4.webp',
    // Bande-annonce Ankama : https://www.youtube.com/watch?v=lAZ830YHeMs
    'wakfu-oav-livre-3': '../../assets/oeuvres/suggestions/wakfu-livre-3.jpg',
    // Illustration générée à partir de la couverture, sans texte ni cases de manga.
    'dofus-arena-manga': '../../assets/oeuvres/suggestions/dofus-arena-manga-illustration-v2.png'
  };

  const getWorkSlug = () => {
    const params = new URLSearchParams(window.location.search);
    const slug = (params.get('work') || '').trim().toLowerCase();
    return /^[a-z0-9-]{1,80}$/.test(slug) ? slug : '';
  };

  const escapeHtml = (value) => window.KROSMOZ?.helpers?.escapeHtml?.(value) ?? String(value ?? '');

  const init = () => {
    const works = window.KROSMOZ_WORKS;
    if (!works || !works.length) {
      setTimeout(init, 200);
      return;
    }

    const slug = getWorkSlug();
    const work = works.find((item) => item.slug === slug);
    if (!work) {
      window.location.replace('../chronologies/oeuvres');
      return;
    }

    const panel = document.querySelector('#oeuvre-panel');
    const hero = document.querySelector('#oeuvre-hero');
    if (!panel || !hero) return;

    const typeLabel = work.type || '';
    const dateLabel = work.date || '';
    const subtitle = [typeLabel, dateLabel].filter(Boolean).join(' · ');

    // Fleches prev/next (comme dans personnages/regions)
    const currentIndex = works.findIndex((item) => item.slug === slug);
    if (currentIndex !== -1 && works.length > 1 && !hero.querySelector('.region-hero-nav')) {
      const prev = works[(currentIndex - 1 + works.length) % works.length];
      const next = works[(currentIndex + 1) % works.length];

      const prevLink = document.createElement('a');
      prevLink.className = 'region-hero-nav region-hero-nav-prev';
      prevLink.href = `oeuvre-detail?work=${encodeURIComponent(prev.slug)}`;
      prevLink.setAttribute('aria-label', `Œuvre précédente : ${prev.title}`);
      prevLink.title = prev.title;
      prevLink.innerHTML = '<span aria-hidden="true">&laquo;</span>';

      const nextLink = document.createElement('a');
      nextLink.className = 'region-hero-nav region-hero-nav-next';
      nextLink.href = `oeuvre-detail?work=${encodeURIComponent(next.slug)}`;
      nextLink.setAttribute('aria-label', `Œuvre suivante : ${next.title}`);
      nextLink.title = next.title;
      nextLink.innerHTML = '<span aria-hidden="true">&raquo;</span>';

      const firstChild = hero.firstElementChild;
      hero.insertBefore(prevLink, firstChild);
      hero.insertBefore(nextLink, firstChild);
    }

    // Hero
    const heroImage = work.image || '../../assets/oeuvres/oeuvres-bg.jpg';
    hero.style.setProperty('--region-hero-image', `url('${heroImage}')`);
    // Cadrage personnalisé par œuvre
    const heroPositions = {
      'wakfu-noximilien-l-horloger': 'center 38%',
      'lancedur': 'center 38%'
    };
    if (heroPositions[slug]) {
      hero.style.setProperty('--region-hero-position', heroPositions[slug]);
    }
    const heroName = document.querySelector('#oeuvre-hero-name');
    const heroSubtitle = document.querySelector('#oeuvre-hero-subtitle');
    if (heroName) heroName.textContent = work.title || 'Œuvre du Krosmoz';
    if (heroSubtitle) heroSubtitle.textContent = subtitle;

    document.title = `${work.title || 'Œuvre'} | Univers Krosmoz`;
    const description = document.querySelector('meta[name="description"]');
    if (description && work.preview) {
      description.setAttribute('content', work.preview);
    }
    const canonical = document.querySelector('link[rel="canonical"]');
    if (canonical) {
      canonical.setAttribute('href', `https://univers-krosmoz.fr/pages/chronologies/oeuvre-detail?work=${encodeURIComponent(slug)}`);
    }

    // Paragraphes de la bio abrégée : preview puis détails
    const paragraphs = [];
    if (work.preview) {
      const preview = document.createElement('p');
      preview.textContent = work.preview;
      paragraphs.push(preview);
    }
    (work.details || []).forEach((detail) => {
      const item = document.createElement('p');
      item.textContent = detail;
      paragraphs.push(item);
    });

    // Résumé "Biographie" (même structure que les hubs Régions)
    const summary = document.createElement('section');
    summary.className = 'region-overview-summary';
    summary.setAttribute('aria-label', `Résumé de ${work.title || ''}`);

    const kicker = document.createElement('p');
    kicker.className = 'character-overview-kicker';
    kicker.textContent = 'RÉSUMÉ';
    summary.appendChild(kicker);

    const copy = document.createElement('div');
    copy.className = 'region-overview-copy';
    paragraphs.forEach((paragraph) => copy.appendChild(paragraph));
    summary.appendChild(copy);

    // Lien vers la fiche complète ou la source externe
    const sourceUrl = work.href || LINK_TARGETS[work.linkType] || '';
    if (sourceUrl) {
      const biographyLink = document.createElement('a');
      biographyLink.className = 'character-biography-link region-biography-link';
      biographyLink.href = sourceUrl;
      if (!work.href) {
        biographyLink.target = '_blank';
        biographyLink.rel = 'noopener noreferrer';
      }
      biographyLink.textContent = work.href ? 'Lire la fiche complète' : 'Découvrir l’œuvre';
      summary.appendChild(biographyLink);
    }

    panel.prepend(summary);
    // Le résumé interactif remplace l’aperçu fourni par le serveur.
    panel.querySelector('#oeuvre-preview')?.remove();

    // Le like (monté par site-common.js) est déplacé dans le résumé
    const pageLike = panel.querySelector(':scope > .page-like');
    if (pageLike) {
      summary.appendChild(pageLike);
    }

    // Suggestions : Explorer d'autres œuvres (2 autres, aléatoires, avec image si possible)
    const others = works.filter((item) => item.slug !== slug && item.image);
    const suggestionsPool = others.length >= 2 ? others : works.filter((item) => item.slug !== slug);
    const shuffled = suggestionsPool
      .map((item) => ({ item, seed: Math.random() }))
      .sort((a, b) => a.seed - b.seed)
      .map(({ item }) => item)
      .slice(0, 2);

    if (shuffled.length) {
      const suggestions = document.createElement('section');
      suggestions.className = 'character-cross-group-panel region-suggestions-section';
      suggestions.setAttribute('aria-labelledby', 'oeuvre-suggestions-title');
      suggestions.innerHTML = `
        <h2 class="character-cross-group-title" id="oeuvre-suggestions-title">Explorer d'autres œuvres</h2>
        <div class="character-cross-group-list region-suggestions-grid"></div>
      `;

      const suggestionsGrid = suggestions.querySelector('.region-suggestions-grid');
      shuffled.forEach((item) => {
        const link = document.createElement('a');
        link.className = 'character-cross-group-card region-suggestion-card';
        link.href = `oeuvre-detail.html?work=${encodeURIComponent(item.slug)}`;
        link.innerHTML = `
          <img src="${escapeHtml(SUGGESTION_IMAGES[item.slug] || item.image || '../../assets/oeuvres/oeuvres-bg.jpg')}" alt="">
          <span class="character-cross-group-copy">
            <strong>${escapeHtml(item.title || '')}</strong>
          </span>
        `;
        suggestionsGrid.appendChild(link);
      });

      panel.appendChild(suggestions);
    }

    // Suggestions : PERSONNAGES DE L'OEUVRE (3 personnages trouvés dans la biographie)
    var charDataUrl = document.currentScript && document.currentScript.src
      ? new URL('../data/personnages/character-links.json', document.currentScript.src).href
      : '../../data/personnages/character-links.json';

    fetch(charDataUrl)
      .then(function (r) { return r.json(); })
      .then(function (data) {
        if (!data || !data.relatedCharacters || !data.relatedCharacters.length) return;

        // Collecter tout le texte de l'œuvre
        var bioText = [work.title, work.preview].concat(work.details || []).filter(Boolean).join(' ');

        // Normaliser pour la recherche (minuscule, sans accents)
        var normalize = function (s) {
          return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
        };
        var bioNorm = normalize(bioText);

        // Chercher les personnages mentionnés
        var matched = data.relatedCharacters.filter(function (ch) {
          var nameNorm = normalize(ch.name);
          if (!nameNorm || nameNorm.length < 3) return false;

          // 1. Le nom complet apparaît comme phrase
          if (bioNorm.indexOf(nameNorm) !== -1) return true;

          // 2. Un mot significatif (≥3 lettres) du nom apparaît avec frontière de mot
          var words = nameNorm.split(/[\s-]+/).filter(function (w) { return w.length >= 3; });
          return words.some(function (word) {
            var escaped = word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
            return new RegExp('\\b' + escaped + '\\b').test(bioNorm);
          });
        });

        if (!matched.length) return;

        // 2 aléatoires (limités à 2 sur mobile comme sur desktop)
        var picks = matched.slice().sort(function () { return Math.random() - 0.5; }).slice(0, 2);

        var charSection = document.createElement('section');
        charSection.className = 'oeuvre-characters-section';
        charSection.setAttribute('aria-labelledby', 'oeuvre-chars-title');
        charSection.innerHTML =
          '<h2 class="character-cross-group-title" id="oeuvre-chars-title">PERSONNAGES DE L\'ŒUVRE</h2>' +
          '<div class="oeuvre-characters-grid"></div>';

        var grid = charSection.querySelector('.oeuvre-characters-grid');
        picks.forEach(function (ch) {
          var link = document.createElement('a');
          link.className = 'oeuvre-character-card';
          link.href = '../personnages/' + encodeURIComponent(ch.href || '');
          link.innerHTML =
            '<span class="oeuvre-character-ring">' +
              '<img src="' + escapeHtml(ch.image || '') + '" alt="" loading="lazy">' +
            '</span>' +
            '<span class="oeuvre-character-copy">' +
              '<strong>' + escapeHtml(ch.name) + '</strong>' +
              '<span>' + escapeHtml(ch.classLabel || '') + '</span>' +
            '</span>';
          grid.appendChild(link);
        });

        // Insérer après le résumé (region-overview-summary) s'il existe
        var summary = panel.querySelector('.region-overview-summary');
        if (summary && summary.nextSibling) {
          summary.parentNode.insertBefore(charSection, summary.nextSibling);
        } else if (summary) {
          summary.parentNode.appendChild(charSection);
        } else {
          panel.insertBefore(charSection, panel.firstChild);
        }
      })
      .catch(function () { /* silencieux */ });

    // Bouton retour à l'index des œuvres
    if (!panel.querySelector('.region-index-back-link')) {
      const indexLink = document.createElement('a');
      indexLink.className = 'region-back-link region-index-back-link';
      indexLink.href = 'oeuvres';
      indexLink.textContent = "Retour à l'index des œuvres";
      panel.appendChild(indexLink);
    }
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => setTimeout(init, 120));
  } else {
    setTimeout(init, 120);
  }
})();
