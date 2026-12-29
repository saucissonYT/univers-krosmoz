/*
 * Chroniques des personnages.
 * Chaque fiche fournit une section .character-chronicles avec data-character-name,
 * des cartes ?bio=complete&chronique=<slug> et un <template id="chronique-<slug>">.
 * Les cartes portent data-participants ; leur image peut fournir data-hero-src.
 */
(() => {
  async function suggestChronicles(article, currentSlug) {
    let catalogue;
    try {
      const response = await fetch('/data/chroniques/index-public.json');
      if (!response.ok) return;
      catalogue = await response.json();
    } catch {
      return; // La lecture reste disponible même si le catalogue est inaccessible.
    }

    const stories = catalogue.filter(item => item.image && item.title && item.href).map(item => ({
      ...item,
      slug: new URL(item.href, document.baseURI).searchParams.get('chronique'),
      illustration: new URL(item.image, document.baseURI).pathname
    }));
    // Un même récit peut être lu depuis plusieurs fiches, et plusieurs récits partager une image.
    const slugs = new Set([currentSlug]);
    const images = new Set(stories.filter(item => item.slug === currentSlug).map(item => item.illustration));
    const grid = document.createElement('div');
    grid.className = 'chronicle-suggestions-grid';
    while (stories.length && grid.childElementCount < 4) {
      const [item] = stories.splice(Math.floor(Math.random() * stories.length), 1);
      if (!item.slug || slugs.has(item.slug) || images.has(item.illustration)) continue;
      slugs.add(item.slug);
      images.add(item.illustration);

      const link = document.createElement('a');
      link.href = item.href;
      const image = document.createElement('img');
      image.src = item.image;
      image.alt = '';
      image.loading = 'lazy';
      image.decoding = 'async';
      const title = document.createElement('strong');
      title.textContent = item.title;
      link.append(image, title);
      grid.append(link);
    }
    if (!grid.childElementCount) return;
    const panel = document.createElement('section');
    panel.className = 'chronicle-suggestions';
    const heading = document.createElement('h2');
    heading.className = 'character-chronicles-title';
    heading.id = 'chronicle-suggestions-title';
    heading.textContent = 'Explorer d’autres chroniques';
    panel.setAttribute('aria-labelledby', heading.id);
    panel.append(heading, grid);
    article.after(panel);
  }

  const init = () => {
    const section = document.querySelector('.character-chronicles');
    if (!section) return;
    const params = new URLSearchParams(window.location.search);
    const moved = (section.dataset.movedChronicles || '').split(' ');
    if (moved.includes(params.get('chronique')) && section.dataset.workHref) {
      const destination = new URL(section.dataset.workHref, document.baseURI);
      destination.search = params.toString();
      destination.searchParams.set('bio', 'complete');
      window.location.replace(destination.href);
      return;
    }

    const characterName = section.dataset.characterName
      || document.querySelector('.hero-name')?.textContent.trim()
      || '';
    const cards = Array.from(section.querySelectorAll('.character-chronicle-card'));
    const setCardHidden = (card, hidden) => {
      card.hidden = hidden;
      const item = card.closest('.character-chronicle-item');
      if (item) item.hidden = hidden;
    };
    // Seuls les récits présents dans la fiche peuvent être proposés à la lecture.
    const stories = new Map();
    cards.forEach((card) => {
      const slug = new URL(card.href).searchParams.get('chronique');
      const template = slug && document.getElementById(`chronique-${slug}`);
      if (template instanceof HTMLTemplateElement && !stories.has(slug)) {
        stories.set(slug, { card, template });
      } else {
        setCardHidden(card, true);
      }
    });
    const publishedCards = Array.from(stories.values(), ({ card }) => card);
    section.hidden = publishedCards.length === 0 && !section.dataset.workHref;
    const extraCards = publishedCards.slice(4);
    const moreButton = section.querySelector('.character-chronicles-more');
    publishedCards.slice(0, 4).forEach((card) => { setCardHidden(card, false); });
    if (moreButton) {
      moreButton.hidden = extraCards.length === 0;
      moreButton.setAttribute('aria-expanded', 'false');
      moreButton.textContent = 'Voir plus de chroniques';
      extraCards.forEach((card) => { setCardHidden(card, true); });
      moreButton.addEventListener('click', () => {
        const expanded = moreButton.getAttribute('aria-expanded') !== 'true';
        moreButton.setAttribute('aria-expanded', String(expanded));
        moreButton.textContent = expanded ? 'Voir moins de chroniques' : 'Voir plus de chroniques';
        extraCards.forEach((card) => { setCardHidden(card, !expanded); });
      });
    } else {
      extraCards.forEach((card) => { setCardHidden(card, false); });
    }

    const selected = stories.get(params.get('chronique'));
    const historyPanel = document.querySelector('.history-detail-panel');
    const bio = document.querySelector('.bio-text') || historyPanel;
    if (params.get('bio') !== 'complete' || !selected || !bio) return;

    const { card, template } = selected;
    const title = card.querySelector('strong').textContent.trim();
    const participants = card.dataset.participants || characterName;
    const illustration = card.querySelector('.character-chronicle-image');
    const heroBackground = document.querySelector('.character-hero-bg');
    if (illustration && heroBackground) {
      const heroImage = new URL(illustration.dataset.heroSrc || illustration.src, document.baseURI).href;
      heroBackground.style.backgroundImage = `url(${JSON.stringify(heroImage)})`;
      heroBackground.style.backgroundPosition = 'center center';
    }
    if (illustration && historyPanel) {
      const heroImage = new URL(illustration.dataset.heroSrc || illustration.src, document.baseURI).href;
      document.querySelector('.history-detail-hero')?.style.setProperty('--hero-image', `url(${JSON.stringify(heroImage)})`);
    }
    document.body.classList.add('character-chronicle-reading');
    document.title = `${title} - ${characterName} | Univers Krosmoz`;
    document.querySelectorAll('.hero-name, .krosmoz-reading-heading h2, .krosmoz-reading-progress-title')
      .forEach((element) => { element.textContent = title; });
    document.querySelectorAll('.hero-subtitle, .krosmoz-reading-subtitle, .krosmoz-reading-progress-subtitle')
      .forEach((element) => { element.textContent = participants; });
    document.querySelector('.krosmoz-reading-heading')?.setAttribute('aria-label', 'Titre de la chronique');
    const historyBackLink = historyPanel?.querySelector('.history-back-link');
    bio.replaceChildren(template.content.cloneNode(true));
    if (historyPanel) {
      document.body.classList.add('history-chronicle-reading');
      section.hidden = true;
      if (historyBackLink) historyPanel.append(historyBackLink);
    }

    const backLink = historyBackLink || document.querySelector('.bio-panel > .back-link');
    if (backLink) {
      backLink.href = `${window.location.pathname}#${section.id || 'chroniques'}`;
      backLink.textContent = `Retour aux chroniques de ${characterName}`;
    }
    const article = document.querySelector('.character-main > .bio-panel, .history-detail-main > .history-detail-panel');
    if (article) suggestChronicles(article, params.get('chronique'));
  };

  // Le mode biographie doit avoir initialisé le titre et le lien de retour.
  if (document.readyState !== 'complete') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
})();
