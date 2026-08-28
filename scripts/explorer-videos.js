(() => {
  const grid = document.querySelector('[data-explorer-videos-grid]');
  const status = document.querySelector('[data-explorer-videos-status]');
  if (!grid) return;

  const channelId = 'UCBnR9AVNjPflxPSt6dz4ATw';
  const channelUrl = 'https://www.youtube.com/@ZakiWakfu';
  const escapeHtml = (value) => String(value || '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const formatDate = (iso) => {
    try { return new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(iso)); } catch (e) { return ''; }
  };
  const truncate = (text, max) => { const t = String(text || ''); return t.length > max ? `${t.slice(0, max).trimEnd()}…` : t; };

  const videoCard = (video, featured) => {
    const kind = video.isShort ? 'short' : 'video';
    return `<a class="explorer-tile explorer-tile-video explorer-tile-${kind}${featured ? ' explorer-tile-featured' : ''}" href="javascript:void(0)" data-video-id="${encodeURIComponent(video.id)}" data-video-title="${escapeHtml(video.title)}" role="button" aria-haspopup="dialog"><span class="explorer-tile-image"><img src="/api/youtube-thumb?id=${encodeURIComponent(video.id)}&v=2" onerror="this.onerror=null;this.src='https://i.ytimg.com/vi/${encodeURIComponent(video.id)}/hqdefault.jpg'" alt="" loading="lazy" decoding="async"></span><span class="explorer-tile-content"><strong>${escapeHtml(truncate(video.title, 30))}</strong><time>${escapeHtml(formatDate(video.date))}</time></span></a>`;
  };
  const channelCard = () => `<a class="explorer-tile explorer-tile-featured explorer-tile-channel" href="${channelUrl}" target="_blank" rel="noopener noreferrer"><span class="explorer-tile-image"></span><span class="explorer-tile-content"><small>Chaîne YouTube</small><strong>Voir les dernières vidéos de Zaki Wakfu</strong><span>Ouvrir la chaîne YouTube pour découvrir les nouvelles vidéos et les Shorts.</span><b>Ouvrir la chaîne <i>→</i></b></span></a>`;

  const render = (videos) => {
    // Sur PC (grille de 4 colonnes avec carte en vedette), 9 vidéos forment 3 rangées complètes.
    const shown = window.matchMedia('(min-width: 851px)').matches ? videos.slice(0, 9) : videos;
    // La dernière vidéo longue (la plus récente des non-Shorts) passe en tête, en grande carte.
    const featuredIdx = shown.findIndex((v) => !v.isShort);
    const ordered = featuredIdx >= 0 ? [shown[featuredIdx], ...shown.filter((_, i) => i !== featuredIdx)] : shown;
    const cards = ordered.length ? ordered.map((v, i) => videoCard(v, i === 0)).join('') : channelCard();
    grid.innerHTML = cards;
    if (status) status.textContent = `${shown.length} contenu${shown.length > 1 ? 's' : ''}`;
  };

  const parseFeed = (xmlText) => {
    const xml = new DOMParser().parseFromString(xmlText, 'text/xml');
    return [...xml.querySelectorAll('entry')].slice(0, 10).map((entry) => {
      const url = entry.querySelector('link[rel="alternate"]')?.getAttribute('href') || channelUrl;
      return {
        id: entry.querySelector('yt\\:videoId, videoId')?.textContent || '',
        title: entry.querySelector('title')?.textContent || 'Vidéo de Zaki Wakfu',
        date: entry.querySelector('published')?.textContent || '',
        url,
        isShort: /[\/]shorts\//.test(url)
      };
    }).filter((video) => video.id);
  };
  const fetchFeed = (url) => fetch(url, { mode: 'cors' }).then((response) => (response.ok ? response.text() : Promise.reject(new Error('feed_failed'))));
  const rssUrl = `https://www.youtube.com/feeds/videos.xml?channel_id=${channelId}`;
  const candidates = [
    `/api/youtube-feed?channel_id=${channelId}`,
    rssUrl,
    `https://corsproxy.io/?url=${encodeURIComponent(rssUrl)}`,
    `https://api.allorigins.win/raw?url=${encodeURIComponent(rssUrl)}`
  ];
  // Lecture en popup : ouvre un lecteur YouTube intégré dans une modale.
  const modal = document.querySelector('[data-video-modal]');
  const modalFrame = document.querySelector('[data-video-modal-frame]');
  const modalTitle = document.querySelector('[data-video-modal-title]');
  const closeModal = () => {
    if (!modal) return;
    modal.hidden = true;
    if (modalFrame) modalFrame.innerHTML = '';
    document.body.classList.remove('explorer-modal-open');
  };
  const openModal = (id, title) => {
    if (!modal) return;
    if (modalTitle) modalTitle.textContent = title;
    if (modalFrame) modalFrame.innerHTML = `<iframe src="https://www.youtube.com/embed/${encodeURIComponent(id)}?autoplay=1&rel=0" title="${escapeHtml(title)}" frameborder="0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>`;
    modal.hidden = false;
    document.body.classList.add('explorer-modal-open');
  };
  grid.addEventListener('click', (event) => {
    const card = event.target.closest('[data-video-id]');
    if (!card || !card.classList.contains('explorer-tile-video')) return;
    event.preventDefault();
    openModal(card.dataset.videoId, card.dataset.videoTitle);
  });
  modal?.addEventListener('click', (event) => { if (event.target.closest('[data-video-modal-close]')) closeModal(); });
  modal?.addEventListener('click', (event) => { if (event.target.classList.contains('explorer-video-modal-backdrop')) closeModal(); });
  document.addEventListener('keydown', (event) => { if (event.key === 'Escape') closeModal(); });

  const attempt = (index) => {
    if (index >= candidates.length) { render([]); return; }
    fetchFeed(candidates[index]).then(parseFeed).then(render).catch(() => attempt(index + 1));
  };
  attempt(0);
})();
