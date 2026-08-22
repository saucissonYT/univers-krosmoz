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

    // Hero
    const heroImage = work.image || '../../assets/oeuvres/oeuvres-bg.jpg';
    hero.style.setProperty('--region-hero-image', `url('${heroImage}')`);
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
      canonical.setAttribute('href', `https://univers-krosmoz.fr/pages/chronologies/oeuvre/${slug}`);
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
    kicker.textContent = 'Biographie';
    summary.appendChild(kicker);

    const heading = document.createElement('h2');
    heading.textContent = work.title || 'Œuvre du Krosmoz';
    summary.appendChild(heading);

    if (subtitle) {
      const role = document.createElement('p');
      role.className = 'character-overview-role';
      role.textContent = subtitle;
      summary.appendChild(role);
    }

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
          <img src="${escapeHtml(item.image || '../../assets/oeuvres/oeuvres-bg.jpg')}" alt="">
          <span class="character-cross-group-copy">
            <strong>${escapeHtml(item.title || '')}</strong>
          </span>
        `;
        suggestionsGrid.appendChild(link);
      });

      panel.appendChild(suggestions);
    }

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
