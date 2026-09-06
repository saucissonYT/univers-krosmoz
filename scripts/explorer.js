(() => {
  const grid = document.querySelector('[data-explorer-grid]');
  const empty = document.querySelector('[data-explorer-empty]');
  const count = document.querySelector('[data-explorer-count]');
  const search = document.querySelector('[data-explorer-search]');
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
    lexique: { kicker: 'Lexique', title: 'Les mots du Krosmoz', label: 'Lexique' },
    galerie: { kicker: 'Galerie', title: 'Images du Krosmoz', label: 'Galerie' }
  };
  const sectionOrder = Object.keys(sections);

  const actualites = [
    {
      title: 'WAKFU Saison 5 : Harebourg revient au premier plan',
      kicker: 'Dernière mise à jour',
      date: '2026-08-19',
      text: 'La campagne Kickstarter de la saison finale met en avant le retour glacial du Comte Harebourg et confirme le suivi de production de la dernière saison animée.',
      href: 'https://www.kickstarter.com/projects/ankamaanimations/wakfu-the-animated-series-season-5/posts/4314318',
      image: '/assets/oeuvres/wakfu-saison-5.webp',
      source: 'Kickstarter'
    },
    {
      title: 'Welsh & Shedar se montre à Japan Expo',
      kicker: 'Nouvelle série',
      date: '2026-07-12',
      text: 'Ankama présente les deux premiers épisodes en VOSTFR de cette aventure du Krosmoz produite avec le studio japonais Massket.',
      href: 'https://paris.japan-expo.com/fr/editions/jep26/evenements/ankama-presente-welsh-shedar',
      image: '/assets/oeuvres/welsh-shedar-showcase.webp',
      source: 'Japan Expo'
    },
    {
      title: 'Une année anniversaire très animation',
      kicker: '25 ans Ankama',
      date: '2026-06-13',
      text: 'Pour ses 25 ans, Ankama met en avant ses créations transmédia avec une exposition à Annecy et une Convention au cœur de Japan Expo.',
      href: 'https://ankama.jeuxonline.info/actualites/Ankama',
      image: '/assets/histoire/illustrations/lancedur.webp',
      source: 'JeuxOnLine'
    },
    {
      title: 'Season Talk fait le point sur WAKFU Saison 5',
      kicker: 'Coulisses',
      date: '2026-05-31',
      text: 'Le premier Season Talk revient sur la production de la saison finale avec ToT, entre avancées, réponses aux questions et coulisses du studio.',
      href: 'https://youtu.be/1_YCOMjk3AI',
      image: '/assets/histoire/illustrations/retour-comte-harebourg-eliacube.webp',
      source: 'Ankama Animations'
    },
    {
      title: 'Morshiken, WAKFU et Welsh & Shedar réunis à Séries Mania',
      kicker: 'Avant-premières',
      date: '2026-03-20',
      text: 'La séance spéciale Ankama a réuni les nouvelles productions du studio : Morshiken, les premières minutes de WAKFU Saison 5 et Welsh & Shedar.',
      href: 'https://seriesmania.com/festival/fiche/ankama-fete-ses-25-ans/',
      image: '/assets/oeuvres/lancedur-showcase.webp',
      source: 'Séries Mania'
    }
  ];

  const jeux = [
    { title: 'Jeu personnage', kicker: 'Jeu de découverte', text: 'Découvrez quel héros du Krosmoz vous ressemble.', href: '/pages/jeux/jeu-personnage', image: '/assets/jeux/jeu-personnage.webp' },
    { title: 'Krosmozdle', kicker: 'Mode quotidien', text: '4 défis quotidiens vous attendent, saurez-vous tous les résoudre ?', href: '/pages/jeux/hub-dle', image: '/assets/jeux/dle.webp' },
    { title: 'Krosmoz Fighting', kicker: 'Mode combat', text: 'Composez votre équipe et affrontez les champions.', href: '/pages/jeux/krosmoz-fighting', image: '/assets/jeux/krosmoz-fighting.webp?v=20260830-webp' }
  ];

  const lexiqueEntries = () => {
    const all = window.KROSMOZ_LEXICON_ENTRIES || [];
    // Sur PC, 8 mots entourent la tuile centrale de consultation dans une grille 3x3.
    const count = window.matchMedia('(min-width: 851px)').matches ? 8 : 10;
    return shuffle(all)
      .slice(0, count)
      .sort((a, b) => String(a.title || '').localeCompare(String(b.title || ''), 'fr', { sensitivity: 'base' }));
  };
  const lexiqueBackgrounds = {
    lieux: [
      'assets/regions/astrub/astrub.webp',
      'assets/regions/amakna/amakna.webp',
      'assets/regions/bonta/bonta.webp',
      'assets/regions/brakmar/brakmar.webp',
      'assets/regions/sufokia/sufokia.webp',
      'assets/regions/frigost/frigost.webp',
      'assets/regions/pandala/pandala.webp',
      'assets/regions/xelorium/xelorium.webp',
      'assets/regions/shukrute/shukrute.webp'
    ],
    monstres: [
      'assets/regions/domaine-sauvage/domaine-sauvage.webp',
      'assets/regions/astrub/astrub.webp',
      'assets/regions/ile-moon/ile-de-moon.webp',
      'assets/regions/ile-wabbits/ile-wabbits.webp',
      'assets/regions/frigost/frigost.webp',
      'assets/regions/cania/cania.webp',
      'assets/regions/pandala/pandala.webp',
      'assets/regions/ile-otomai/ile-otomai.webp'
    ],
    objets: [
      'assets/regions/monde-des-douze/monde-des-douze.webp',
      'assets/regions/krosmoz/krosmoz.webp',
      'assets/regions/inglorium/inglorium.webp',
      'assets/regions/externam/externam.webp',
      'assets/regions/xelorium/xelorium.webp',
      'assets/regions/abysses-sufokia/abysses-sufokia.webp',
      'assets/regions/ile-moon/ile-de-moon.webp'
    ],
    entites: [
      'assets/regions/inglorium/inglorium.webp',
      'assets/regions/shukrute/shukrute.webp',
      'assets/regions/krosmoz/krosmoz.webp',
      'assets/regions/monde-des-douze/monde-des-douze.webp',
      'assets/regions/incarnam/incarnam.webp',
      'assets/regions/externam/externam.webp'
    ],
    default: [
      'assets/regions/krosmoz/krosmoz.webp',
      'assets/regions/monde-des-douze/monde-des-douze.webp',
      'assets/regions/inglorium/inglorium.webp',
      'assets/regions/incarnam/incarnam.webp'
    ]
  };
  const lexiqueKeywordBackgrounds = [
    [/abysses|sufokia|mer|sous-marin|abyss/i, 'assets/regions/abysses-sufokia/abysses-sufokia.webp'],
    [/amakna/i, 'assets/regions/amakna/amakna.webp'],
    [/astrub|foret/i, 'assets/regions/astrub/astrub.webp'],
    [/bonta/i, 'assets/regions/bonta/bonta.webp'],
    [/brakmar/i, 'assets/regions/brakmar/brakmar.webp'],
    [/frigost|glace|hiver/i, 'assets/regions/frigost/frigost.webp'],
    [/vulkania|volcan/i, 'assets/regions/vulkania/vulkania.webp'],
    [/wabbit/i, 'assets/regions/ile-wabbits/ile-wabbits.webp'],
    [/moon/i, 'assets/regions/ile-moon/ile-de-moon.webp'],
    [/pandala|pandamonium/i, 'assets/regions/pandala/pandala.webp'],
    [/xelor|temps|horloge/i, 'assets/regions/xelorium/xelorium.webp'],
    [/shushu|shukrute|demon/i, 'assets/regions/shukrute/shukrute.webp'],
    [/dofus|oeuf/i, 'assets/regions/monde-des-douze/monde-des-douze.webp'],
    [/eliacube|eliatrope|wakfu/i, 'assets/regions/krosmoz/krosmoz.webp'],
    [/abrakn|arbre|sylvestre|sadida/i, 'assets/regions/domaine-sauvage/domaine-sauvage.webp'],
    [/arakn|toile|venin/i, 'assets/regions/astrub/astrub.webp'],
    [/bouftou/i, 'assets/regions/amakna/amakna.webp'],
    [/chafer|mort|necro/i, 'assets/regions/katrepat/katrepat.webp']
  ];
  const stableIndex = (value, length) => {
    let hash = 0;
    for (const char of String(value || '')) hash = ((hash << 5) - hash + char.charCodeAt(0)) | 0;
    return Math.abs(hash) % length;
  };
  const lexiqueBackground = (entry) => {
    const haystack = normalize(`${entry.title} ${entry.category} ${entry.type} ${entry.description}`);
    const keywordMatch = lexiqueKeywordBackgrounds.find(([pattern]) => pattern.test(haystack));
    if (keywordMatch) return keywordMatch[1];
    const category = normalize(entry.category || entry.type);
    const pool = lexiqueBackgrounds[category] || lexiqueBackgrounds.default;
    return pool[stableIndex(entry.title, pool.length)];
  };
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
  const lexiqueCard = (entry) => `<a class="explorer-tile explorer-tile-lexique" href="/pages/lexique" style="--lexique-bg: url('/${lexiqueBackground(entry)}')"><span class="explorer-tile-content"><small>${escapeHtml(entry.type || entry.category || 'Lexique')}</small><strong>${escapeHtml(entry.title)}</strong><span>${escapeHtml(entry.description)}</span><b class="explorer-tile-action-placeholder" aria-hidden="true">Consulter le lexique <i>→</i></b></span></a>`;
  const lexiqueCtaCard = () => `<a class="explorer-tile explorer-tile-lexique explorer-tile-lexique-cta" href="/pages/lexique" style="--lexique-bg: url('/assets/regions/krosmoz/krosmoz.webp')"><span class="explorer-tile-content"><small>Lexique</small><strong>Consulter<br>le<br>lexique</strong><span>Parcourir tous les mots, lieux, peuples et notions du Krosmoz.</span><b>Ouvrir <i>→</i></b></span></a>`;
  const galerieCard = (img, featured) => `<a class="explorer-tile explorer-tile-galerie${featured ? ' explorer-tile-featured' : ''}" href="/pages/media/galerie"><span class="explorer-tile-image"><img src="${escapeHtml('/' + img.path.replace(/^\/+/, ''))}" alt="${escapeHtml(img.name)}" loading="lazy" decoding="async"></span><span class="explorer-tile-content"><strong>${escapeHtml(img.name)}</strong><b>Voir l’image <i>→</i></b></span></a>`;

  const render = () => {
    const query = normalize(search?.value);
    syncCategoryControls();
    if (videoSection) videoSection.hidden = active !== 'videos';
    document.body.classList.toggle('explorer-videos-active', active === 'videos');
    document.body.classList.toggle('explorer-actualites-active', active === 'actualites');
    document.body.classList.toggle('explorer-jeux-active', active === 'jeux');
    document.body.classList.toggle('explorer-lexique-active', active === 'lexique');
    document.body.classList.toggle('explorer-galerie-active', active === 'galerie');
    grid.classList.toggle('explorer-grid-videos', active === 'videos');
    grid.classList.toggle('explorer-grid-news', active === 'actualites');
    grid.classList.toggle('explorer-grid-jeux', active === 'jeux');
    grid.classList.toggle('explorer-grid-lexique', active === 'lexique');
    grid.classList.toggle('explorer-grid-galerie', active === 'galerie');
    if (kicker) kicker.textContent = sections[active].kicker;
    if (feedTitle) feedTitle.textContent = sections[active].title;

    let cards = [];
    let total = 0;
    if (active === 'videos') {
      if (!videosReady) { cards = [channelCard()]; total = 1;    } else {
      const all = query ? videos.filter((v) => normalize(v.title).includes(query)) : videos;
      // Disposition prioritaire : 2 vidéos longues + 4 shorts, puis remplissage avec les vidéos restantes.
      const longs = all.filter((v) => !v.isShort).slice(0, 2);
      const shorts = all.filter((v) => v.isShort).slice(0, 4);
      const picked = new Set([...longs, ...shorts].map((v) => v.id));
      const fillers = all.filter((v) => !picked.has(v.id)).slice(0, Math.max(0, 6 - picked.size));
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
        fillers.forEach((video) => {
          cards.push(videoCard(video, false));
        });
      }
    }
    } else if (active === 'actualites') {
      const list = query ? actualites.filter((news) => normalize(`${news.title} ${news.text} ${news.source}`).includes(query)) : actualites;
      total = list.length;
      cards = list.map((news, i) => actualiteCard(news, i === 0));
    } else if (active === 'jeux') {
      const list = query ? jeux.filter((g) => normalize(`${g.title} ${g.text}`).includes(query)) : jeux;
      total = list.length;
      cards = list.map(jeuxLineCard);
    } else if (active === 'lexique') {
      const list = lexiqueEntries();
      const filtered = query ? list.filter((e) => normalize(`${e.title} ${e.description}`).includes(query)) : list;
      total = filtered.length;
      cards = filtered.map(lexiqueCard);
      if (!query && window.matchMedia('(min-width: 851px)').matches) {
        cards.splice(4, 0, lexiqueCtaCard());
      }
    } else if (active === 'galerie') {
      const list = galerieImages();
      const filtered = query ? list.filter((img) => normalize(img.name).includes(query)) : list;
      total = filtered.length;
      cards = filtered.map((img, i) => galerieCard(img, i === 0));
    }

    grid.innerHTML = cards.join('');
    if (count) {
      count.textContent = active === 'videos' && videosUnavailable
        ? 'Vidéos temporairement indisponibles'
        : `${total} contenu${total > 1 ? 's' : ''}`;
    }
    if (empty) empty.hidden = total !== 0 || (active === 'videos' && videosUnavailable);
  };

  const commitCategory = (category, pushState = true) => {
    active = category;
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

  search?.addEventListener('input', render);
  window.addEventListener('popstate', () => {
    const category = new URLSearchParams(window.location.search).get('category') || 'videos';
    active = sections[category] ? category : 'videos';
    render();
  });
  render();
  loadVideos();
})();
