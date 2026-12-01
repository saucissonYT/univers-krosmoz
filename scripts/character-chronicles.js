/*
 * Chroniques des personnages.
 * Chaque fiche fournit une section .character-chronicles avec data-character-name,
 * des cartes ?bio=complete&chronique=<slug> et un <template id="chronique-<slug>">.
 * Les cartes portent data-participants ; leur image peut fournir data-hero-src.
 */
(() => {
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
    document.title = `${title} — ${characterName} | Univers Krosmoz`;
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
  };

  // Le mode biographie doit avoir initialisé le titre et le lien de retour.
  if (document.readyState !== 'complete') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
})();
