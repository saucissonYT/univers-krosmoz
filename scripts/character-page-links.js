/*
  Site développé par phomsay pour zaki.
  Contact Discord : @phomsay671.
  Dev web : phomsay. Admin : sauci.
  Recherche et édition : Zaki & B.
*/



(function () {
  function useThumbnailFallback(image) {
    const fallback = image.dataset.thumbnailFallback;
    if (!fallback) return;
    delete image.dataset.thumbnailFallback;
    image.src = fallback;
  }

  document.querySelectorAll('img[data-thumbnail-fallback]').forEach(image => {
    if (image.complete && !image.naturalWidth) useThumbnailFallback(image);
    else image.addEventListener('error', () => useThumbnailFallback(image), { once: true });
  });

  let relatedImages;
  const characters = [];
  const relatedCharacters = [];
  const currentHref = () => decodeURIComponent((window.location.pathname.split('/').pop() || '').toLowerCase());
  const currentIndex = () => characters.findIndex((character) => character.href.toLowerCase() === currentHref());
  const updateHeroNavigation = () => {
    const previousLink = document.querySelector('.character-hero-nav-prev');
    const nextLink = document.querySelector('.character-hero-nav-next');
    const index = currentIndex();
    if (!previousLink || !nextLink || index === -1) return;
    const previous = characters[(index - 1 + characters.length) % characters.length];
    const next = characters[(index + 1) % characters.length];
    previousLink.href = previous.href; previousLink.title = previous.name; previousLink.setAttribute('aria-label', 'Personnage précédent : ' + previous.name); previousLink.innerHTML = '<span aria-hidden="true">←</span>';
    nextLink.href = next.href; nextLink.title = next.name; nextLink.setAttribute('aria-label', 'Personnage suivant : ' + next.name); nextLink.innerHTML = '<span aria-hidden="true">→</span>';
  };
  const normalizeValue = (value) => String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const makeIndexHref = (filter, label) => { const value = normalizeValue(label); return value ? 'personnages?' + filter + '=' + encodeURIComponent(value) : 'personnages'; };
  const splitInfoValues = (text) => text.split(/\s*,\s*/g)
    .map((part) => part.trim())
    .filter((part) => part && !/^aucun-groupe(?:-connu)?$/.test(normalizeValue(part)));
  const linkInfoFilters = () => { document.querySelectorAll('.info-block').forEach((block) => { const labelEl = block.querySelector('.info-label'); const value = block.querySelector('.info-value'); if (!labelEl || !value || value.querySelector('a')) return; const label = normalizeValue(labelEl.textContent || ''); const filter = label === 'classe' ? 'class' : label === 'groupe' ? 'group' : label === 'univers' ? 'universe' : ''; if (!filter) return; const parts = splitInfoValues(value.textContent || ''); if (!parts.length) return; value.replaceChildren(...parts.flatMap((part, index) => { const link = document.createElement('a'); link.className = 'character-filter-link'; link.href = makeIndexHref(filter, part); link.textContent = part; link.setAttribute('aria-label', 'Voir les personnages filtrés par ' + part); return index === 0 ? [link] : [document.createTextNode(', '), link]; })); }); };
  const initBackToTop = () => { if (!document.querySelector('.bio-panel')) return; let backToTop = document.querySelector('.back-to-top'); if (!backToTop) { backToTop = document.createElement('button'); backToTop.className = 'back-to-top'; backToTop.type = 'button'; backToTop.setAttribute('aria-label', 'Revenir en haut de la page'); backToTop.title = 'Revenir en haut'; const label = document.createElement('span'); label.setAttribute('aria-hidden', 'true'); label.textContent = '↑'; backToTop.appendChild(label); document.body.appendChild(backToTop); } const syncBackToTop = () => { backToTop.classList.toggle('is-visible', window.scrollY > 420); }; window.addEventListener('scroll', syncBackToTop, { passive: true }); backToTop.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' })); syncBackToTop(); };
  const getCurrentGroups = () => { const blocks = [...document.querySelectorAll('.info-block')]; const groupBlock = blocks.find((block) => normalizeValue(block.querySelector('.info-label')?.textContent || '') === 'groupe'); const value = groupBlock?.querySelector('.info-value'); return value ? splitInfoValues(value.textContent || '') : []; };
  const scoreCharacter = (character, groups) => { const wanted = groups.map(normalizeValue); return (character.groups || []).reduce((score, group) => score + (wanted.includes(normalizeValue(group)) ? 1 : 0), 0); };
  const chooseDisplayedGroup = (groups, related) => groups.find((group) => { const value = normalizeValue(group); return related.some((character) => (character.groups || []).some((item) => normalizeValue(item) === value)); }) || groups[0];
  const shuffleCharacters = (items) => items.map((item) => ({ item, seed: Math.random() })).sort((a, b) => a.seed - b.seed).map(({ item }) => item);
  const createRelatedPanel = () => { const main = document.querySelector('.character-main'); const bio = document.querySelector('.bio-panel'); if (!main || !bio || main.querySelector('.related-panel')) return; const groups = getCurrentGroups(); if (!groups.length) return; const file = currentHref(); const isFullBio = biographyMode(); const scored = relatedCharacters.filter((character) => character.href.toLowerCase() !== file).map((character) => ({ ...character, score: scoreCharacter(character, groups) })).filter((character) => character.score > 0); if (!scored.length) return; const displayedGroup = chooseDisplayedGroup(groups, scored); const displayedGroupKey = normalizeValue(displayedGroup); const groupRelated = scored.filter((character) => (character.groups || []).some((group) => normalizeValue(group) === displayedGroupKey)); const related = isFullBio ? scored.sort((a, b) => b.score - a.score || a.name.localeCompare(b.name, 'fr', { sensitivity: 'base' })).slice(0, 8) : shuffleCharacters(groupRelated.length ? groupRelated : scored).slice(0, 3); if (!related.length) return; const panel = document.createElement('aside'); panel.className = 'related-panel'; panel.setAttribute('aria-label', 'Biographies du groupe ' + displayedGroup); const title = document.createElement('h2'); title.className = 'related-title'; title.textContent = isFullBio ? 'Biographies liées' : displayedGroup; panel.appendChild(title); const list = document.createElement('div'); list.className = 'related-list'; related.forEach((character) => { const link = document.createElement('a'); link.className = 'related-card'; link.href = character.href; const image = document.createElement('img'); image.alt = ''; image.decoding = 'async'; relatedImages.load(image, character.image); const copy = document.createElement('span'); copy.className = 'related-card-copy'; const name = document.createElement('strong'); name.textContent = character.name; const classLabel = document.createElement('span'); classLabel.textContent = character.classLabel || 'Personnage'; copy.append(name, classLabel); link.append(image, copy); list.appendChild(link); }); panel.appendChild(list); main.appendChild(panel); };
  const createCrossGroupPanel = () => {
    const main = document.querySelector('.character-main');
    const bio = document.querySelector('.bio-panel');
    if (!main || !bio || main.querySelector('.character-cross-group-panel')) return;
    if (biographyMode() && new URLSearchParams(location.search).has('chronique')) return;

    const groups = getCurrentGroups();
    const file = currentHref().replace(/\.html$/, '');
    const pool = relatedCharacters.filter(character => character.href.toLowerCase() !== file);
    let candidates = pool;
    if (groups.length) {
      const scored = pool.filter(character => scoreCharacter(character, groups) > 0);
      const displayedGroup = normalizeValue(chooseDisplayedGroup(groups, scored.length ? scored : pool));
      candidates = pool.filter(character =>
        !(character.groups || []).some(group => normalizeValue(group) === displayedGroup)
      );
    }
    const related = new Set([...main.querySelectorAll('.related-card')].map(link => link.getAttribute('href')));
    const picks = shuffleCharacters(candidates.filter(character => !related.has(character.href))).slice(0, 4);
    if (!picks.length) return;

    const panel = document.createElement('section'); panel.className = 'character-cross-group-panel'; panel.setAttribute('aria-label', 'Explorer d’autres héros'); const title = document.createElement('h2'); title.className = 'character-cross-group-title'; title.textContent = 'Explorer d’autres héros'; const list = document.createElement('div'); list.className = 'character-cross-group-list'; picks.forEach((character) => { const link = document.createElement('a'); link.className = 'character-cross-group-card'; link.href = character.href; const image = document.createElement('img'); image.alt = ''; image.decoding = 'async'; relatedImages.load(image, character.image); const copy = document.createElement('span'); copy.className = 'character-cross-group-copy'; const name = document.createElement('strong'); name.textContent = character.name; const classLabel = document.createElement('span'); classLabel.textContent = character.classLabel || 'Personnage'; copy.append(name, classLabel); link.append(image, copy); list.appendChild(link); }); panel.append(title, list); main.appendChild(panel); };
  const biographyMode = () => new URLSearchParams(window.location.search).get('bio') === 'complete';
  const currentBiographyHref = () => `${window.location.pathname}?bio=complete`;
  const currentOverviewHref = () => window.location.pathname;
  const summarizeBio = (text) => {
    const normalized = String(text || '').replace(/\s+/g, ' ').trim();
    if (normalized.length <= 430) return normalized;
    const slice = normalized.slice(0, 430);
    const lastSentence = Math.max(slice.lastIndexOf('.'), slice.lastIndexOf('!'), slice.lastIndexOf('?'));
    return (lastSentence > 180 ? slice.slice(0, lastSentence + 1) : slice.replace(/\s+\S*$/, '') + '…');
  };
  const initCharacterBiographyMode = () => {
    const bio = document.querySelector('.bio-panel');
    const bioText = bio?.querySelector('.bio-text');
    if (!bio || !bioText) return;
    const isFullBio = biographyMode();
    document.body.classList.toggle('character-biography-page', isFullBio);
    document.body.classList.toggle('character-overview-page', !isFullBio);
    if (!isFullBio && !bio.querySelector('.character-overview-summary')) {
      const firstParagraph = bioText.querySelector('p');
      const intro = summarizeBio(firstParagraph?.textContent || '');
      const overview = document.createElement('section');
      overview.className = 'character-overview-summary';
      overview.setAttribute('aria-label', 'Résumé de la biographie');
      const kicker = document.createElement('p');
      kicker.className = 'character-overview-kicker';
      kicker.textContent = 'RÉSUMÉ';
      const summary = document.createElement('p');
      summary.className = 'character-overview-copy';
      summary.textContent = intro;
      const cta = document.createElement('a');
      cta.className = 'character-biography-link';
      cta.href = currentBiographyHref();
      cta.textContent = 'Lire la biographie';
      overview.append(kicker, summary, cta);
      bio.insertBefore(overview, bioText);
    }
    const backLink = bio.querySelector('.back-link');
    if (backLink && isFullBio) {
      backLink.href = currentOverviewHref();
      backLink.textContent = '← Retour à la fiche personnage';
    }
  };
  const initBiographyScrollFade = () => {
    if (!biographyMode()) return;
    const hero = document.querySelector('.character-hero');
    if (!hero) return;
    const syncFade = () => {
      const distance = Math.max(1, window.innerHeight * 0.24);
      const progress = Math.min(1, Math.max(0, window.scrollY / distance));
      const easedProgress = 1 - Math.pow(1 - progress, 2);
      const imageOpacity = Math.max(0, 1 - easedProgress * 1.08);
      const contentOpacity = Math.max(0, 1 - easedProgress * 1.18);
      document.documentElement.style.setProperty('--character-bio-fade', easedProgress.toFixed(3));
      document.documentElement.style.setProperty('--character-bio-image-opacity', imageOpacity.toFixed(3));
      document.documentElement.style.setProperty('--character-bio-content-opacity', contentOpacity.toFixed(3));
    };
    window.addEventListener('scroll', syncFade, { passive: true });
    window.addEventListener('resize', syncFade);
    syncFade();
  };
  const initBiographyScrollIndicator = () => {
    if (!biographyMode()) return;
    const rule = document.querySelector('.hero-rule');
    if (!rule || rule.querySelector('.bio-scroll-indicator')) return;
    const indicator = document.createElement('span');
    indicator.className = 'bio-scroll-indicator';
    indicator.textContent = 'Scroll';
    rule.appendChild(indicator);
  };
  const createCharacterIndexBackLink = () => {
    if (biographyMode()) return;
    const main = document.querySelector('.character-main');
    if (!main || main.querySelector('.character-index-back-link')) return;
    const link = document.createElement('a');
    link.className = 'back-link character-index-back-link';
    link.href = 'personnages';
    link.textContent = "Retour à l'index des personnages";
    main.appendChild(link);
  };
  const initPageMode = () => { linkInfoFilters(); initBackToTop(); initCharacterBiographyMode(); createCharacterIndexBackLink(); initBiographyScrollIndicator(); initBiographyScrollFade(); };
  const initRelatedContent = () => { updateHeroNavigation(); createRelatedPanel(); createCrossGroupPanel(); };
  const load = async () => {
    document.querySelectorAll('.character-media-grid').forEach((grid, index) => {
      const cards = Array.from(grid.querySelectorAll('.character-media-card'));
      if (cards.length < 2) return;
      const date = (card) => card.querySelector('time[datetime]')?.dateTime || '';
      cards.sort((a, b) => date(b).localeCompare(date(a)));
      const extraCards = cards.splice(3);
      grid.replaceChildren(...cards);
      if (!extraCards.length) return;

      grid.id ||= `medias-grid-${index}`;
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'character-chronicles-more';
      button.setAttribute('aria-controls', grid.id);
      button.setAttribute('aria-expanded', 'false');
      button.textContent = 'Voir plus de vidéos';
      button.addEventListener('click', () => {
        const expanded = button.getAttribute('aria-expanded') === 'true';
        if (expanded) extraCards.forEach((card) => card.remove());
        else grid.append(...extraCards);
        button.setAttribute('aria-expanded', String(!expanded));
        button.textContent = expanded ? 'Voir plus de vidéos' : 'Voir moins de vidéos';
      });
      grid.after(button);
    });
    initPageMode();
    relatedImages = window.KROSMOZ.helpers.createImageLoader();
    try {
      const data = await window.KROSMOZ.helpers.loadCharacterIndex();
      characters.push(...(data.characters || []));
      relatedCharacters.push(...(data.relatedCharacters || []));
    } catch (error) {
      // Données indisponibles : la navigation contextuelle est simplement omise.
    }
    initRelatedContent();
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", load, { once: true }); else load();
})();
