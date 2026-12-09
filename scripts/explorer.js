(() => {
  const grid = document.querySelector('[data-explorer-grid]');
  const empty = document.querySelector('[data-explorer-empty]');
  const count = document.querySelector('[data-explorer-count]');
  const videoSection = document.querySelector('[data-explorer-video-section]');
  const kicker = document.querySelector('[data-explorer-kicker]');
  const feedTitle = document.querySelector('[data-explorer-title]');
  const tabs = [...document.querySelectorAll('[data-explorer-filter]')];
  const navLinks = [...document.querySelectorAll('[data-explorer-category-nav]')];
  if (!grid || !tabs.length) return;

  const channelId = 'UCBnR9AVNjPflxPSt6dz4ATw';
  const channelUrl = 'https://www.youtube.com/@ZakiWakfu';
  const transitionBg = '/assets/personnages/backgrounds/bg-personnages.webp';
  const escapeHtml = (value) => String(value || '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const formatDate = (iso) => {
    try { return new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(iso)); } catch (e) { return ''; }
  };
  const normalize = (value) => String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const shuffle = (list) => { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const truncate = (text, max) => { const t = String(text || ''); return t.length > max ? `${t.slice(0, max).trimEnd()}…` : t; };

  const sections = {
    videos: { kicker: 'À découvrir', title: 'Dernières explorations', label: 'Vidéos' },
    actualites: { kicker: 'Actualités', title: 'Animation Ankama', label: 'Actualités' },
    jeux: { kicker: 'Jeux', title: 'Les jeux du Krosmoz', label: 'Jeux' },
    chroniques: { kicker: 'Chroniques', title: 'Les chroniques du Krosmoz', label: 'Chroniques' },
    lexique: { kicker: 'Lexique', title: 'Les mots du Krosmoz', label: 'Lexique' },
    galerie: { kicker: 'Galerie', title: 'Images du Krosmoz', label: 'Galerie' }
  };
  const sectionOrder = Object.keys(sections);

  let actualites = [];
  let newsLoading = false;
  let newsUnavailable = false;
  let newsStale = false;
  let newsLoadedAt = 0;

  const jeux = [
    { title: 'Jeu personnage', kicker: 'Jeu de découverte', text: 'Découvrez quel héros du Krosmoz vous ressemble.', href: '/pages/jeux/jeu-personnage', image: '/assets/jeux/jeu-personnage.webp' },
    { title: 'Krosmozdle', kicker: 'Mode quotidien', text: '4 défis quotidiens vous attendent, saurez-vous tous les résoudre ?', href: '/pages/jeux/hub-dle', image: '/assets/jeux/dle.webp' },
  ];

  const lexiqueCategory = (entry) => normalize(entry.category || entry.type).trim();
  const canFeatureLexiqueEntry = (entry) => Boolean(entry.image)
    && !['monstres', 'objets', 'armes'].includes(lexiqueCategory(entry));
  const lexiqueEntries = () => {
    const all = (window.KROSMOZ_LEXICON_ENTRIES || []).filter((entry) => entry.image);
    // Une seule fiche par catégorie ; ni monstre ni objet dans la grande fiche.
    const featured = shuffle(all.filter(canFeatureLexiqueEntry))[0];
    const categories = new Set(featured ? [lexiqueCategory(featured)] : []);
    const others = [];
    for (const entry of shuffle(all)) {
      const category = lexiqueCategory(entry);
      if (categories.has(category)) continue;
      categories.add(category);
      others.push(entry);
      if (others.length === (featured ? 4 : 5)) break;
    }
    others.sort((a, b) => String(a.title || '').localeCompare(String(b.title || ''), 'fr', { sensitivity: 'base' }));
    return featured ? [featured, ...others] : others;
  };
  const lexiqueBackground = (entry) => entry.image || "";
  const galerieImages = () => {
    const all = window.KROSMOZ_GALLERY_IMAGES || [];
    // Sur PC (grille de 3 colonnes avec carte mise en avant 2×2), 6 images forment 3 rangées complètes — la dernière ligne est retirée.
    const count = window.matchMedia('(min-width: 851px)').matches ? 6 : 9;
    return shuffle(all).slice(0, count);
  };

  let active = new URLSearchParams(window.location.search).get('category') || 'videos';
  if (!sections[active]) active = 'videos';
  let videos = [];
  let videosReady = false;
  let videosUnavailable = false;
  let isSwitchingCategory = false;

  const categoryHref = (category) => `/pages/explorer?category=${encodeURIComponent(category)}`;
  const adjacentCategory = (direction) => {
    const index = sectionOrder.indexOf(active);
    const offset = direction === 'prev' ? -1 : 1;
    return sectionOrder[(index + offset + sectionOrder.length) % sectionOrder.length];
  };
  const syncCategoryControls = () => {
    tabs.forEach((tab) => {
      const selected = tab.dataset.explorerFilter === active;
      tab.classList.toggle('is-active', selected);
      tab.setAttribute('aria-pressed', String(selected));
    });

    navLinks.forEach((link) => {
      const direction = link.dataset.explorerCategoryNav;
      const category = adjacentCategory(direction);
      const label = sections[category]?.label || category;
      const prefix = direction === 'prev' ? 'Catégorie précédente' : 'Catégorie suivante';
      link.href = categoryHref(category);
      link.setAttribute('aria-label', `${prefix} : ${label}`);
      link.title = `${prefix} : ${label}`;
      const text = link.querySelector('span');
      if (text) text.textContent = label;
    });
  };

  const videoCard = (video, featured) => {
    const kind = video.isShort ? 'short' : 'video';
    const visibleTitle = video.isShort ? truncate(video.title, 30) : video.title;
    return `<a class="explorer-tile explorer-tile-video explorer-tile-${kind}${featured ? ' explorer-tile-featured' : ''}" href="javascript:void(0)" data-video-id="${encodeURIComponent(video.id)}" data-video-title="${escapeHtml(video.title)}" role="button" aria-haspopup="dialog"><span class="explorer-tile-image"><img src="/api/youtube-thumb?id=${encodeURIComponent(video.id)}&v=2" onerror="this.onerror=null;this.src='https://i.ytimg.com/vi/${encodeURIComponent(video.id)}/hqdefault.jpg'" alt="" loading="lazy" decoding="async"></span><span class="explorer-tile-content"><strong>${escapeHtml(visibleTitle)}</strong><time>${escapeHtml(formatDate(video.date))}</time></span></a>`;
  };
  const channelCard = (unavailable = false) => `<a class="explorer-tile explorer-tile-featured explorer-tile-channel" href="${channelUrl}" target="_blank" rel="noopener noreferrer"><span class="explorer-tile-image"></span><span class="explorer-tile-content"><small>${unavailable ? 'Vidéos temporairement indisponibles' : 'Chaîne YouTube'}</small><strong>Voir les dernières vidéos de Zaki Wakfu</strong><span>Ouvrir la chaîne YouTube pour découvrir les nouvelles vidéos et les Shorts.</span><b>Ouvrir la chaîne <i>→</i></b></span></a>`;

  const jeuxLineCard = (g) => `<a class="explorer-jeux-line" href="${escapeHtml(g.href)}"><span class="explorer-jeux-line-media"><img src="${escapeHtml(g.image)}" alt="" loading="lazy" decoding="async"></span><span class="explorer-jeux-line-content"><span class="explorer-jeux-line-kicker">${escapeHtml(g.kicker)}</span><strong>${escapeHtml(g.title)}</strong><span class="explorer-jeux-line-text">${escapeHtml(g.text)}</span><em>Jouer</em></span></a>`;
  const actualiteCard = (news, featured) => `<a class="explorer-news-card${featured ? ' explorer-news-card-featured' : ''}" href="${escapeHtml(news.href)}" target="_blank" rel="noopener noreferrer"><span class="explorer-news-media"><img src="${escapeHtml(news.image)}" alt="" loading="lazy" decoding="async"></span><span class="explorer-news-content"><span class="explorer-news-meta"><small>${escapeHtml(news.kicker)}</small><time>${escapeHtml(formatDate(news.date))}</time></span><strong>${escapeHtml(news.title)}</strong><span>${escapeHtml(news.text)}</span><b>${escapeHtml(news.source)} <i>→</i></b></span></a>`;
  const lexiqueCard = (entry, featured = false) => {
    const image = lexiqueBackground(entry);
    const subject = image.startsWith('/assets/bestiaire/') || image.startsWith('/assets/artefacts/') || image.startsWith('/assets/almanax/');
    const isFeatured = featured && canFeatureLexiqueEntry(entry);
    const title = window.KROSMOZ?.helpers?.normalizeSearch?.(entry.title) ?? normalize(entry.title).replace(/[’']/g, '');
    const slug = entry.id || title.replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
    return `<a class="explorer-tile explorer-tile-lexique${isFeatured ? ' explorer-lexique-featured' : ''}${subject ? ' explorer-lexique-subject' : ''}" href="/pages/lexique#${slug}" style="--lexique-bg: ${image ? `url('${escapeHtml(image)}')` : 'none'}"><span class="explorer-tile-content"><small>${escapeHtml(entry.type || entry.category || 'Lexique')}</small><strong>${escapeHtml(entry.title)}</strong><span>${escapeHtml(entry.description)}</span><b>Consulter le lexique <i aria-hidden="true">→</i></b></span></a>`;
  };
  const galerieCard = (img, featured) => `<a class="explorer-tile explorer-tile-galerie${featured ? ' explorer-tile-featured' : ''}" href="/pages/media/galerie?image=${encodeURIComponent(img.path)}"><span class="explorer-tile-image"><img src="${escapeHtml('/' + img.path.replace(/^\/+/, ''))}" alt="${escapeHtml(img.name)}" loading="lazy" decoding="async"></span><span class="explorer-tile-content"><strong>${escapeHtml(img.name)}</strong><b>Voir l’image <i>→</i></b></span></a>`;

  let chronicles = null;
  let chronicleSelection = null;
  const pickChronicles = (stories) => {
    const selection = [];
    let hasKerubimEpisode = false;
    for (const story of shuffle(stories)) {
      if (normalize(story.source).startsWith('aux tresors de kerubim')) {
        if (hasKerubimEpisode) continue;
        hasKerubimEpisode = true;
      }
      selection.push(story);
      if (selection.length === 5) break;
    }
    return selection;
  };
  let chroniclesLoading = false;
  const loadChronicles = async () => {
    chroniclesLoading = true;
    try {
      const response = await fetch('/data/chroniques/index-public.json');
      if (!response.ok) throw new Error('chronicles_unavailable');
      chronicles = await response.json();
    } catch {
      chronicles = null;
    } finally {
      chroniclesLoading = false;
      if (active === 'chroniques') render();
    }
  };
  // Alignement horizontal des plans dont le sujet est excentré dans l'image source.
  const chronicleCropX = {
    'kerubim.webp': 32,
    'les-gardiens-du-souvenir.webp': 85,
    'le-blues-de-luis.webp': 65,
    'danse-contre-les-mulous.webp': 100,
    'la-chichala-du-pandawa.webp': 22,
    'la-legendaire-likrone.webp': 8,
    'le-grand-glucid.webp': 62,
    'un-diamant-pour-ruby.webp': 38,
    'le-voleur-de-voix.webp': 0,
    'keke-rikiki.webp': 70,
    'rage-de-dent.webp': 15,
    'le-pyrofuego.webp': 28,
    'une-place-pour-junior.webp': 28,
    'mystere-et-boule-de-poils.webp': 80,
    'dragodingues.webp': 28,
    'le-tulamour.webp': 22,
    'l-epee-neuf-queues.webp': 22,
    'le-proces.webp': 95,
    'le-melangeur-de-reves.webp': 62,
    'mon-papycha-le-brocanteur.webp': 26,
    'jeu-de-role.webp': 22,
    'la-gelevision.webp': 95,
    'charme-fatal.webp': 74,
    'au-revoir.webp': 65,
    'shushu-et-lulu-duo-rouge.webp': 95,
    'la-derniere-veillee.webp': 64,
    'le-collier-de-cabotine-original-v5.webp': 13,
    'le-marche-des-ninchas.webp': 10,
    'le-secret-de-domino-hero.webp': 10,
    'un-frere-a-defendre-v2.webp': 88,
    'nileza.webp': 78,
    'la-memoire-d-un-cobaye-otomai.jpg': 76,
    'hel-munster.webp': 83,
    'reine-des-voleurs.webp': 91,
    'deesse-cra-banniere.webp': 0,
    'GROUGALORASALAR.webp': 76,
    'l-accuse-de-la-reception-large.webp': 33,
    'AGUABRIAL.webp': 8,
    'TERRAKOURIAL.webp': 10,
    'ilyzaelle.webp': 20,
    'danathor.webp': 70,
    'deesse-feca.webp': 91,
    'draconiros.webp': 6,
    'imagirorukam.webp': 9,
  };

  const chronicleCard = (story) => {
    const cropX = chronicleCropX[story.image.split('/').pop()] ?? 50;
    return `<a class="explorer-tile explorer-tile-chronicle" href="${escapeHtml(story.href)}">
      <span class="explorer-tile-image">
        <img src="${escapeHtml(story.image)}" style="object-position: ${cropX}% 26%" alt="" loading="lazy" decoding="async">
      </span>
      <span class="explorer-tile-content"><small>${escapeHtml(story.source)}</small><strong>${escapeHtml(story.title)}</strong><b>Lire la chronique <i aria-hidden="true">→</i></b></span>
    </a>`;
  };

  const render = () => {
    syncCategoryControls();
    if (videoSection) videoSection.hidden = active !== 'videos';
    document.body.classList.toggle('explorer-videos-active', active === 'videos');
    document.body.classList.toggle('explorer-actualites-active', active === 'actualites');
    document.body.classList.toggle('explorer-jeux-active', active === 'jeux');
    document.body.classList.toggle('explorer-chroniques-active', active === 'chroniques');
    document.body.classList.toggle('explorer-lexique-active', active === 'lexique');
    document.body.classList.toggle('explorer-galerie-active', active === 'galerie');
    grid.classList.toggle('explorer-grid-videos', active === 'videos');
    grid.classList.toggle('explorer-grid-news', active === 'actualites');
    grid.classList.toggle('explorer-grid-jeux', active === 'jeux');
    grid.classList.toggle('explorer-grid-chroniques', active === 'chroniques');
    grid.classList.toggle('explorer-grid-lexique', active === 'lexique');
    grid.classList.toggle('explorer-grid-galerie', active === 'galerie');
    if (kicker) kicker.textContent = sections[active].kicker;
    if (feedTitle) feedTitle.textContent = sections[active].title;

    let cards = [];
    let total = 0;
    if (active === 'videos') {
      if (!videosReady) { cards = [channelCard()]; total = 1;    } else {
      // Disposition prioritaire : 2 vidéos longues + 4 shorts, puis remplissage avec les vidéos restantes.
      const longs = videos.filter((v) => !v.isShort).slice(0, 2);
      const shorts = videos.filter((v) => v.isShort).slice(0, 4);
      const picked = new Set([...longs, ...shorts].map((v) => v.id));
      const fillers = videos.filter((v) => !picked.has(v.id)).slice(0, Math.max(0, 6 - picked.size));
      total = longs.length + shorts.length + fillers.length;
      if (!total) {
        cards = [channelCard(videosUnavailable)];
      } else {
        cards = [];
        longs.forEach((long, i) => {
          cards.push(videoCard(long, true));
          if (shorts[i * 2]) cards.push(videoCard(shorts[i * 2], false));
          if (shorts[i * 2 + 1]) cards.push(videoCard(shorts[i * 2 + 1], false));
        });
        shorts.slice(longs.length * 2).forEach((video) => {
          cards.push(videoCard(video, false));
        });
        fillers.forEach((video) => {
          cards.push(videoCard(video, false));
        });
      }
    }
    } else if (active === 'actualites') {
      total = actualites.length;
      cards = actualites.map((news, i) => actualiteCard(news, i === 0));
    } else if (active === 'jeux') {
      total = jeux.length;
      cards = jeux.map(jeuxLineCard);
    } else if (active === 'chroniques') {
      const list = chronicles ? (chronicleSelection ??= pickChronicles(chronicles)) : [];
      total = list.length;
      cards = list.map(chronicleCard);
    } else if (active === 'lexique') {
      const list = lexiqueEntries();
      total = list.length;
      cards = list.map((entry, index) => lexiqueCard(entry, index === 0));
    } else if (active === 'galerie') {
      const list = galerieImages();
      total = list.length;
      cards = list.map((img, i) => galerieCard(img, i === 0));
    }

    grid.innerHTML = cards.join('');
    if (count) {
      count.textContent = active === 'videos' && videosUnavailable
        ? 'Vidéos temporairement indisponibles'
        : `${total} contenu${total > 1 ? 's' : ''}`;
    }
    if (empty) {
      empty.hidden = active === 'actualites' ? total !== 0 && !newsStale : total !== 0 || (active === 'videos' && videosUnavailable);
      empty.textContent = active === 'actualites'
        ? (newsStale ? 'Dernières actualités récupérées : la source est temporairement indisponible.'
          : newsLoading ? 'Chargement des actualités…'
          : newsUnavailable ? 'Les actualités sont temporairement indisponibles. Réessayez dans quelques instants.' : 'Aucune actualité disponible.')
        : active === 'chroniques' && !chronicles
        ? (chroniclesLoading ? 'Chargement des chroniques…' : 'Les chroniques sont temporairement indisponibles.')
        : 'Aucun contenu disponible.';
    }
  };

  const commitCategory = (category, pushState = true) => {
    if (category !== active) chronicleSelection = null;
    active = category;
    if (active === 'actualites' && !newsLoading && Date.now() - newsLoadedAt >= 5 * 60 * 1000) loadNews();
    if (active === 'chroniques' && !chronicles && !chroniclesLoading) loadChronicles();
    render();
    if (pushState && window.history?.pushState) {
      window.history.pushState({ explorerCategory: category }, '', categoryHref(category));
    }
  };

  const switchCategory = (category, { pushState = true } = {}) => {
    if (!sections[category] || category === active || isSwitchingCategory) return;

    const applySwap = () => commitCategory(category, pushState);
    const done = () => { isSwitchingCategory = false; };
    isSwitchingCategory = true;

    if (window.CascadeTransition && typeof window.CascadeTransition.run === 'function') {
      window.CascadeTransition.run({
        bgImageUrl: transitionBg,
        viewportCover: true,
        applySwap,
        done
      });
      return;
    }

    applySwap();
    done();
  };

  const loadNews = async () => {
    newsLoading = true;
    newsUnavailable = false;
    try {
      const response = await fetch('/api/news-feed', { signal: AbortSignal.timeout(15_000) });
      if (!response.ok) throw new Error('news_unavailable');
      const payload = await response.json();
      if (!Array.isArray(payload.items) || !payload.items.length) throw new Error('news_empty');
      actualites = payload.items;
      newsStale = Boolean(payload.stale);
      newsLoadedAt = newsStale ? 0 : Date.now();
    } catch {
      actualites = [];
      newsStale = false;
      newsUnavailable = true;
    } finally {
      newsLoading = false;
      if (active === 'actualites') render();
    }
  };

  const parseFeed = (xmlText) => {
    const xml = new DOMParser().parseFromString(xmlText, 'text/xml');
    return [...xml.querySelectorAll('entry')].map((entry) => {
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
  const fetchFeed = () => fetch(`/api/youtube-feed?channel_id=${channelId}`).then((response) => (
    response.ok ? response.text() : Promise.reject(new Error('feed_failed'))
  ));
  const loadVideos = () => {
    fetchFeed()
      .then(parseFeed)
      .then((list) => {
        if (!list.length) throw new Error('feed_empty');
        videos = list;
        videosReady = true;
        videosUnavailable = false;
        render();
      })
      .catch(() => {
        videos = [];
        videosReady = true;
        videosUnavailable = true;
        render();
      });
  };

  tabs.forEach((tab) => tab.addEventListener('click', () => {
    switchCategory(tab.dataset.explorerFilter);
  }));
  navLinks.forEach((link) => link.addEventListener('click', (event) => {
    if (event.defaultPrevented || event.button !== 0) return;
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    switchCategory(adjacentCategory(link.dataset.explorerCategoryNav));
  }));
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

  window.addEventListener('popstate', () => {
    const category = new URLSearchParams(window.location.search).get('category') || 'videos';
    commitCategory(sections[category] ? category : 'videos', false);
  });
  commitCategory(active, false);
  loadVideos();
})();
