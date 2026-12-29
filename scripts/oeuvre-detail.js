/*
  Hub d'une œuvre du Krosmoz - style des hubs Régions.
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
    'dofus-livres-jeux': '../../assets/oeuvres/bannieres/dofus-livres-jeux-680w.webp',
    'wakfu-romans': '../../assets/oeuvres/bannieres/wakfu-romans-680w.webp',
    'wakfu-heroes-percimol': '../../assets/oeuvres/bannieres/wakfu-heroes-percimol-680w.webp',
    'dofus-aux-tresors-kerubim-romans': '../../assets/oeuvres/bannieres/dofus-aux-tresors-kerubim-romans-680w.webp',
    'wakfu-les-larmes-de-sang': '../../assets/oeuvres/bannieres/wakfu-les-larmes-de-sang-680w.webp',
    'wakfu-ile-de-lorose': '../../assets/oeuvres/bannieres/wakfu-ile-de-lorose-680w.webp',
    'boufbowl': '../../assets/oeuvres/bannieres/boufbowl-680w.webp',
    'dofus-les-mains-eniripsa': '../../assets/oeuvres/bannieres/dofus-les-mains-eniripsa-680w.webp',
    'les-chroniques-de-wakfu': '../../assets/oeuvres/bannieres/les-chroniques-de-wakfu-680w.webp',
    'wakfu-la-serie-bd': '../../assets/oeuvres/bannieres/wakfu-la-serie-bd-680w.webp',
    // France Télévisions : https://www.francetvpro.fr/contenu-de-presse/65762658
    'wakfu-saison-4': '../../assets/oeuvres/suggestions/wakfu-saison-4.webp',
    // Bande-annonce Ankama : https://www.youtube.com/watch?v=lAZ830YHeMs
    'wakfu-oav-livre-3': '../../assets/oeuvres/suggestions/wakfu-livre-3.jpg',
    // Illustration générée à partir de la couverture, sans texte ni cases de manga.
    'dofus-arena-manga': '../../assets/oeuvres/suggestions/dofus-arena-manga-illustration-v2.png'
  };

  // Un nom de famille, une classe ou un article (« des ») ne suffisent pas
  // à identifier un personnage. Chaque forme courte est validée dans le catalogue.
  const selectCharacters = (work, characters) => {
    if (Array.isArray(work.characters)) {
      const bySlug = new Map(characters.map(ch => [ch.href, ch]));
      return work.characters.map(slug => bySlug.get(slug)).filter(Boolean).slice(0, 2);
    }
    const normalize = value => String(value || "").normalize("NFD").replace(/\p{M}/gu, "")
      .toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
    const text = " " + normalize([work.title, work.preview, ...(work.details || [])].join(" ")) + " ";
    const mentioned = value => {
      const name = normalize(value);
      return name.length >= 3 && text.includes(" " + name + " ");
    };
    return characters.filter(ch => mentioned(ch.name) || mentioned(ch.workAlias))
      .sort(() => Math.random() - 0.5).slice(0, 2);
  };

  const getWorkSlug = () => {
    const params = new URLSearchParams(window.location.search);
    const slug = (params.get('work') || window.KROSMOZ?.previewWork || '').trim().toLowerCase();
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
      prevLink.href = prev.catalogueHref;
      prevLink.setAttribute('aria-label', `Œuvre précédente : ${prev.title}`);
      prevLink.title = prev.title;
      prevLink.innerHTML = '<span aria-hidden="true">&laquo;</span>';

      const nextLink = document.createElement('a');
      nextLink.className = 'region-hero-nav region-hero-nav-next';
      nextLink.href = next.catalogueHref;
      nextLink.setAttribute('aria-label', `Œuvre suivante : ${next.title}`);
      nextLink.title = next.title;
      nextLink.innerHTML = '<span aria-hidden="true">&raquo;</span>';

      const firstChild = hero.firstElementChild;
      hero.insertBefore(prevLink, firstChild);
      hero.insertBefore(nextLink, firstChild);
    }

    // Hero
    const heroImage = work.heroImage || work.image || '../../assets/oeuvres/oeuvres-bg.jpg';
    hero.style.setProperty('--region-hero-image', `url('${heroImage}')`);
    hero.dataset.work = slug;
    // Cadrage personnalisé par œuvre
    const heroPositions = {
      'wakfu-noximilien-l-horloger': 'center 38%',
      'lancedur': 'center 38%',
      'dofus-livres-jeux': 'center top',
      'wakfu-romans': '35% 40%',
      'wakfu-heroes-percimol': '28% 59%',
      'dofus-aux-tresors-kerubim-romans': '47% 10%',
      'wakfu-les-larmes-de-sang': '26% 12%',
      'wakfu-ile-de-lorose': '41% 32%',
      'boufbowl': 'center top',
      'dofus-les-mains-eniripsa': '54% 29%',
      'les-chroniques-de-wakfu': 'center top',
      'wakfu-la-serie-bd': '26% 45%'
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
    const sourceUrl = work.readingHref || work.href || LINK_TARGETS[work.linkType] || '';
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
    window.KROSMOZ?.mountLexiconShortcut?.(summary, 'histoire/' + slug);
    // Le résumé interactif remplace l’aperçu fourni par le serveur.
    panel.querySelector('#oeuvre-preview')?.remove();

    // Le like (monté par site-common.js) est déplacé dans le résumé
    const pageLike = panel.querySelector(':scope > .page-like');
    if (pageLike) {
      summary.appendChild(pageLike);
    }

    // Garder les liens éditoriaux à part pour laisser les quatre cartes au tirage.
    const relatedWorks = {
      'dofus-aux-tresors-kerubim': ['dofus-aux-tresors-kerubim-romans', 'kerubim'],
      'dofus-aux-tresors-kerubim-romans': ['dofus-aux-tresors-kerubim', 'kerubim'],
      'wakfu-saison-1': ['wakfu-romans', 'wakfu-la-serie-bd'],
      'wakfu-saison-2': ['wakfu-la-serie-bd'],
      'wakfu-romans': ['wakfu-saison-1', 'wakfu-la-serie-bd'],
      'wakfu-la-serie-bd': ['wakfu-saison-1', 'wakfu-saison-2']
    };
    const related = works.filter(item => relatedWorks[slug]?.includes(item.slug));
    if (related.length) {
      const links = document.createElement('nav');
      links.className = 'oeuvre-related-links';
      links.setAttribute('aria-label', 'Œuvres apparentées');
      const label = document.createElement('strong');
      label.textContent = 'Œuvres apparentées';
      links.append(label);
      for (const item of related) {
        const link = document.createElement('a');
        link.href = item.catalogueHref;
        link.textContent = item.title;
        links.append(link);
      }
      panel.append(links);
    }

    const illustration = item => SUGGESTION_IMAGES[item.slug] || item.heroImage || item.image;
    const usedImages = new Set([work, ...related].map(illustration));
    const pool = works.filter(item => item.slug !== slug && !related.includes(item) && illustration(item));
    const picks = [];
    while (pool.length && picks.length < 4) {
      const [item] = pool.splice(Math.floor(Math.random() * pool.length), 1);
      if (usedImages.has(illustration(item))) continue;
      usedImages.add(illustration(item));
      picks.push(item);
    }

    if (picks.length) {
      const suggestions = document.createElement('section');
      suggestions.className = 'character-cross-group-panel region-suggestions-section';
      suggestions.setAttribute('aria-labelledby', 'oeuvre-suggestions-title');
      suggestions.innerHTML = `
        <h2 class="character-cross-group-title" id="oeuvre-suggestions-title">Explorer d'autres œuvres</h2>
        <div class="character-cross-group-list region-suggestions-grid"></div>
      `;

      const suggestionsGrid = suggestions.querySelector('.region-suggestions-grid');
      picks.forEach((item) => {
        const link = document.createElement('a');
        link.className = 'character-cross-group-card region-suggestion-card';
        link.href = item.catalogueHref;
        link.innerHTML = `
          <img src="${escapeHtml(illustration(item))}" alt="" loading="lazy" decoding="async">
          <span class="character-cross-group-copy">
            <strong>${escapeHtml(item.title || '')}</strong>
          </span>
        `;
        suggestionsGrid.appendChild(link);
      });

      panel.appendChild(suggestions);
    }

    // Pour les distributions éditoriales, respecter la priorité des protagonistes.
    var charDataUrl = document.currentScript && document.currentScript.src
      ? new URL('../data/personnages/character-links.json', document.currentScript.src).href
      : '../../data/personnages/character-links.json';

    const characters = work.characters && window.KROSMOZ?.helpers?.loadCharacterIndex
      ? window.KROSMOZ.helpers.loadCharacterIndex()
      : fetch(charDataUrl).then(r => r.json());
    characters
      .then(function (data) {
        if (!data || !data.relatedCharacters || !data.relatedCharacters.length) return;

        const picks = selectCharacters(work, data.relatedCharacters);
        if (!picks.length) return;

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
      indexLink.href = work.category ? 'oeuvres#' + work.category : 'oeuvres';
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
