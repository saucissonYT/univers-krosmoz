(() => {
  const grid = document.querySelector('[data-explorer-videos-grid]');
  const status = document.querySelector('[data-explorer-videos-status]');
  if (!grid) return;
  const home = grid.classList.contains('explorer-grid-videos');

  const channelId = 'UCBnR9AVNjPflxPSt6dz4ATw';
  const channelUrl = 'https://www.youtube.com/@ZakiWakfu';
  const enDash = String.fromCodePoint(0x2013);
  const emDash = String.fromCodePoint(0x2014);
  const escapeHtml = (value) => String(value || '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const formatDate = (iso) => {
    try { return new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(iso)); } catch (e) { return ''; }
  };
  const truncate = (text, max) => { const t = String(text || ''); return t.length > max ? `${t.slice(0, max).trimEnd()}…` : t; };

  const videoCard = (video, featured) => {
    const date = formatDate(video.date);
    return `<a class="explorer-tile explorer-tile-video${video.isShort ? ' explorer-tile-short' : ''}${featured ? ' explorer-tile-featured' : ''}" href="https://www.youtube.com/watch?v=${encodeURIComponent(video.id)}" data-video-id="${encodeURIComponent(video.id)}" data-video-title="${escapeHtml(video.title)}" role="button" aria-haspopup="dialog"><span class="explorer-tile-image"><img src="/api/youtube-thumb?id=${encodeURIComponent(video.id)}&v=2" alt="" loading="lazy" decoding="async"></span><span class="explorer-tile-content"><strong>${escapeHtml(home && !video.isShort ? video.title : truncate(video.title, 30))}</strong>${date ? `<time>${escapeHtml(date)}</time>` : ''}</span></a>`;
  };
  const channelCard = () => `<a class="explorer-tile explorer-tile-featured explorer-tile-channel" href="${channelUrl}" target="_blank" rel="noopener noreferrer"><span class="explorer-tile-image"></span><span class="explorer-tile-content"><small>Chaîne YouTube</small><strong>Voir les dernières vidéos de Zaki Wakfu</strong><span>Ouvrir la chaîne YouTube pour découvrir les nouvelles vidéos et les Shorts.</span><b>Ouvrir la chaîne <i>→</i></b></span></a>`;

  const renderHome = (videos) => {
    const longs = videos.filter(video => !video.isShort).slice(0, 2);
    const shorts = videos.filter(video => video.isShort).slice(0, 4);
    const cards = [];
    for (let row = 0; row < 2; row++) {
      if (longs[row]) cards.push(videoCard(longs[row], true));
      for (const short of shorts.slice(row * 2, row * 2 + 2)) cards.push(videoCard(short, false));
    }
    grid.innerHTML = cards.join('');
  };

  const render = (videos, unavailable = false) => {
    if (home) {
      if (videos.length) renderHome(videos);
      grid.setAttribute('aria-busy', 'false');
      return;
    }
    // Sur PC (grille de 4 colonnes avec carte en vedette), 9 vidéos forment 3 rangées complètes.
    const shown = window.matchMedia('(min-width: 851px)').matches ? videos.slice(0, 9) : videos;
    // La dernière vidéo longue (la plus récente des non-Shorts) passe en tête, en grande carte.
    const featuredIdx = shown.findIndex((v) => !v.isShort);
    const ordered = featuredIdx >= 0 ? [shown[featuredIdx], ...shown.filter((_, i) => i !== featuredIdx)] : shown;
    const cards = ordered.length ? ordered.map((v, i) => videoCard(v, i === 0)).join('') : channelCard();
    grid.innerHTML = cards;
    if (status) {
      status.textContent = unavailable
        ? 'Vidéos temporairement indisponibles'
        : `${shown.length} contenu${shown.length > 1 ? 's' : ''}`;
    }
  };

  const parseFeed = (xmlText, format) => {
    const xml = new DOMParser().parseFromString(xmlText, 'text/xml');
    return [...xml.querySelectorAll('entry')].slice(0, home ? Infinity : 10).map((entry) => {
      const url = entry.querySelector('link[rel="alternate"]')?.getAttribute('href') || channelUrl;
      return {
        id: entry.querySelector('yt\\:videoId, videoId')?.textContent || '',
        title: (entry.querySelector('title')?.textContent || 'Vidéo de Zaki Wakfu')
          .replaceAll(enDash, '-').replaceAll(emDash, '-'),
        date: entry.querySelector('published')?.textContent || '',
        url,
        // Une playlist Shorts peut aussi renvoyer des liens /watch.
        isShort: format === 'shorts' || url.includes('/shorts/')
      };
    }).filter((video) => video.id);
  };
  const fetchFeed = async (format = '') => {
    const response = await fetch(`/api/youtube-feed?channel_id=${channelId}${format ? '&format=' + format : ''}`);
    if (!response.ok) return [];
    return parseFeed(await response.text(), format);
  };
  const homeFeed = async () => {
    const [longs, shorts] = await Promise.all(['videos', 'shorts'].map(format => fetchFeed(format).catch(() => [])));
    // Le tri stable préserve l’ordre des onglets de secours sans date exacte.
    const newest = (a, b) => (Date.parse(b.date) || 0) - (Date.parse(a.date) || 0);
    const byId = new Map();
    const merge = (videos) => {
      for (const video of videos.sort(newest)) {
        if (!byId.has(video.id)) byId.set(video.id, video);
      }
    };
    merge([...longs, ...shorts]);
    const selected = [...byId.values()];
    const needLongs = selected.filter(v => !v.isShort).length < 2;
    const needShorts = selected.filter(v => v.isShort).length < 4;
    if (needLongs || needShorts) {
      const mixed = await fetchFeed().catch(() => []);
      merge(mixed.filter(video => video.isShort ? needShorts : needLongs));
    }
    return [...byId.values()];
  };
  grid.addEventListener('error', event => {
    const image = event.target;
    if (image.matches?.('img[src^="/api/youtube-thumb"]')) {
      const id = image.closest('[data-video-id]')?.dataset.videoId;
      if (id) image.src = `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
    }
  }, true);
  // Lecture en popup : ouvre un lecteur YouTube intégré dans une modale.
  const modal = document.querySelector('[data-video-modal]');
  const modalFrame = document.querySelector('[data-video-modal-frame]');
  const modalTitle = document.querySelector('[data-video-modal-title]');
  let trigger;
  const closeModal = () => {
    if (!modal || modal.hidden) return;
    modal.hidden = true;
    if (modalFrame) modalFrame.innerHTML = '';
    document.body.classList.remove('explorer-modal-open');
    trigger?.focus({ preventScroll: true });
  };
  const openModal = (id, title) => {
    if (!modal) return;
    if (modalTitle) modalTitle.textContent = title;
    if (modalFrame) modalFrame.innerHTML = `<iframe src="https://www.youtube.com/embed/${encodeURIComponent(id)}?autoplay=1&rel=0" title="${escapeHtml(title)}" frameborder="0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>`;
    modal.hidden = false;
    document.body.classList.add('explorer-modal-open');
    modal.querySelector('button').focus({ preventScroll: true });
  };
  // La publication peut avoir quitté la grille ou le flux depuis son archivage.
  if (modal && modalFrame) {
    window.KROSMOZ?.helpers?.registerSearchTarget?.('pages/explorer-videos', ({ videoId, title }) => {
      if (!/^[\w-]{11}$/.test(videoId || '')) return;
      trigger = document.querySelector('.krosmoz-search-toggle');
      openModal(videoId, title);
    });
  }
  grid.addEventListener('click', (event) => {
    const card = event.target.closest('[data-video-id]');
    if (!card || !card.classList.contains('explorer-tile-video')) return;
    event.preventDefault();
    trigger = card;
    openModal(card.dataset.videoId, card.dataset.videoTitle);
  });
  modal?.addEventListener('click', (event) => { if (event.target.closest('[data-video-modal-close]')) closeModal(); });
  modal?.addEventListener('click', (event) => { if (event.target.classList.contains('explorer-video-modal-backdrop')) closeModal(); });
  document.addEventListener('keydown', (event) => { if (event.key === 'Escape') closeModal(); });

  (home ? homeFeed() : fetchFeed())
    .then((videos) => {
      if (!videos.length) throw new Error('feed_empty');
      render(videos);
    })
    .catch(() => render([], true));
})();
