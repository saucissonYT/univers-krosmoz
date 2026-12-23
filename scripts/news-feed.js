(() => {
  const dateFormatter = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' });
  const element = (tag, className, text) => {
    const node = document.createElement(tag);
    node.className = className;
    if (text) node.textContent = text;
    return node;
  };

  const createCard = (news, index) => {
    const href = new URL(news.href, window.location.origin);
    if (!['http:', 'https:'].includes(href.protocol)) return null;
    const card = element('a', `explorer-news-card${index === 0 ? ' explorer-news-card-featured' : ''}`);
    card.href = href.href;
    card.target = '_blank';
    card.rel = 'noopener noreferrer';

    const media = element('span', 'explorer-news-media');
    const image = document.createElement('img');
    image.loading = 'lazy';
    image.src = news.image || '/assets/oeuvres/wakfu-saison-5.webp';
    image.alt = '';
    image.decoding = 'async';
    media.append(image);

    const content = element('span', 'explorer-news-content');
    const meta = element('span', 'explorer-news-meta');
    const time = document.createElement('time');
    const date = new Date(news.date);
    if (Number.isFinite(date.getTime())) {
      time.dateTime = date.toISOString();
      time.textContent = dateFormatter.format(date);
    }
    meta.append(element('small', '', news.kicker), time);
    const source = element('b', '', news.source);
    source.append(document.createTextNode(' '), element('i', '', '→'));
    content.append(meta, element('strong', '', news.title), element('span', '', news.text), source);
    card.append(media, content);
    return card;
  };

  const load = async () => {
    const response = await fetch('/api/news-feed', { signal: AbortSignal.timeout(15_000) });
    if (!response.ok) throw new Error('news_unavailable');
    const payload = await response.json();
    if (!Array.isArray(payload.items)) throw new Error('news_invalid');
    return { items: payload.items.slice(0, 5), stale: Boolean(payload.stale) };
  };

  const render = (grid, items) => {
    const cards = items.map(createCard).filter(Boolean);
    grid.replaceChildren(...cards);
    return cards.length;
  };

  window.KROSMOZ_NEWS = { load, render };
})();
