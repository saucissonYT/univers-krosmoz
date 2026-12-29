/*
  Site développé par phomsay pour zaki.
  Contact Discord : @phomsay671.
  Dev web : phomsay. Admin : sauci.
  Recherche et édition : Zaki & B.
*/

(function () {
  const works = [
    { title: "Dofus Quest - Les Mains d’Eniripsa", href: 'dofus-les-mains-eniripsa', image: '../../assets/oeuvres/livres/dofus-les-mains-eniripsa.webp', type: 'BD', era: 'dofus' },
    { title: "Wakfu - Les Larmes de sang", href: 'wakfu-les-larmes-de-sang', image: '../../assets/oeuvres/livres/wakfu-les-larmes-de-sang.webp', type: 'BD', era: 'wakfu' },
    { title: "Wakfu Heroes - Percimol", href: 'wakfu-heroes-percimol', image: '../../assets/oeuvres/livres/wakfu-heroes-percimol.webp', type: 'BD', era: 'wakfu' },
    { title: "Boufbowl", href: 'boufbowl', image: '../../assets/oeuvres/livres/boufbowl.webp', type: 'Comics', era: 'wakfu' },
    { title: "Wakfu - La série BD", href: 'wakfu-la-serie-bd', image: '../../assets/oeuvres/livres/wakfu-la-serie-bd.webp', type: 'BD', era: 'wakfu' },
    { title: "Wakfu Nébuleuse - L’Île de Lorose", href: 'wakfu-ile-de-lorose', image: '../../assets/oeuvres/livres/wakfu-ile-de-lorose.webp', type: 'BD', era: 'wakfu' },
    { title: "Les Chroniques de Wakfu - Maille à partir", href: 'les-chroniques-de-wakfu', image: '../../assets/oeuvres/livres/les-chroniques-de-wakfu.webp', type: 'BD', era: 'wakfu' },
    { title: "Dofus - Vous êtes maître du récit", href: 'dofus-livres-jeux', image: '../../assets/oeuvres/livres/dofus-livres-jeux.webp', type: 'Livre-jeu', era: 'dofus' },
    { title: "Dofus - Aux trésors de Kerubim (romans)", href: 'dofus-aux-tresors-kerubim-romans', image: '../../assets/oeuvres/livres/dofus-aux-tresors-kerubim-romans.webp', type: 'Roman', era: 'dofus' },
    { title: "Wakfu - Les romans", href: 'wakfu-romans', image: '../../assets/oeuvres/livres/wakfu-romans.webp', type: 'Roman', era: 'wakfu' },
    { title: "DOFUS Arena - Manga", href: 'dofus-arena-manga', image: '../../assets/oeuvres/mangas/dofus-arena-manga-couverture.jpg', type: 'Manga', era: 'dofus' },
    { title: "Les Shushus de Rushu", href: 'les-shushus-de-rushu', image: '../../assets/oeuvres/mangas/les-shushus-de-rushu-couverture.jpg', type: 'Manga', era: 'dofus' },
    { title: "La Bilbible DOFUS", href: 'la-bilbible-dofus', image: '../../assets/oeuvres/mangas/la-bilbible-dofus-couverture.jpg', type: 'Manga', era: 'dofus' },
    { title: "Goultard Bazar", href: 'goultard-bazar', image: '../../assets/oeuvres/mangas/goultard-bazar-couverture.jpg', type: 'Manga', era: 'primitif' },
    { title: 'Islands of Wakfu', href: 'island-of-wakfu', image: '../../assets/oeuvres/island-of-wakfu.webp', type: 'Game', era: 'primitif' },
    { title: 'Goultard le Barbare', href: 'goultard-le-barbare', image: '../../assets/personnages/GOULTARD.webp', type: 'Série / film', era: 'primitif' },
    { title: 'Hyrkul le Tendancieux', href: 'hyrkul-le-tendancieux', image: '../../assets/personnages/HYRKUL.webp', type: 'Webtoon', era: 'dofus' },
    { title: 'Cire Momore', href: 'cire-momore', image: '../../assets/personnages/cire-momore.webp', type: 'Webtoon', era: 'dofus' },
    { title: 'DOFUS Heroes - Kerubim', href: 'kerubim', image: '../../assets/oeuvres/kerubim.webp', type: 'Webtoon', era: 'dofus' },
    { title: 'Les Dessous de Dofus', href: 'les-dessous-de-dofus', image: '../../assets/oeuvres/webtoons/les-dessous-de-dofus.webp', type: 'Webtoon', era: 'dofus' },
    { title: 'Aux trésors de Kerubim', href: 'dofus-aux-tresors-kerubim', image: '../../assets/oeuvres/dofus-aux-tresors-kerubim.webp', type: 'Série / film', era: 'dofus' },
    { title: 'Dofus le film', href: 'dofus-le-film', image: '../../assets/oeuvres/dofus-le-film.webp', type: 'Série / film', era: 'dofus' },
    { title: 'Welsh & Shedar', href: 'welsh-shedar', image: '../../assets/oeuvres/welsh-shedar.webp', type: 'Soon', era: 'dofus' },
    { title: 'Dofus Monster - Le Dragon Cochon', href: 'dofus-monster-dragon-cochon', image: '../../assets/oeuvres/dofus-monster-dragon-cochon.webp', type: 'Webtoon', era: 'dofus' },
    { title: 'Dofus Monster - Sphincter Cell', href: 'dofus-monster-sphincter-cell', image: '../../assets/oeuvres/dofus-monster-sphincter-cell.webp', type: 'Webtoon', era: 'dofus' },
    { title: 'Dofus Monster - Le Chêne Mou', href: 'dofus-monster-chene-mou', image: '../../assets/oeuvres/dofus-monster-chene-mou.webp', type: 'Webtoon', era: 'dofus' },
    { title: 'Dofus Monster - Le Chevalier Noir', href: 'dofus-monster-chevalier-noir', image: '../../assets/oeuvres/dofus-monster-chevalier-noir.webp', type: 'Webtoon', era: 'dofus' },
    { title: 'Dofus Monster - Nomekop', href: 'dofus-monster-nomekop', image: '../../assets/oeuvres/webtoons/dofus-monster-nomekop.webp', type: 'Webtoon', era: 'dofus' },
    { title: 'Dofus Monster - Moon', href: 'dofus-monster-moon', image: '../../assets/oeuvres/webtoons/dofus-monster-moon.webp', type: 'Webtoon', era: 'dofus' },
    { title: 'Dofus Monster - Wa Wabbit', href: 'dofus-monster-wa-wabbit', image: '../../assets/oeuvres/webtoons/dofus-monster-wa-wabbit.webp', type: 'Webtoon', era: 'dofus' },
    { title: 'Dofus Monster - Koulosse', href: 'dofus-monster-koulosse', image: '../../assets/oeuvres/webtoons/dofus-monster-koulosse.webp', type: 'Webtoon', era: 'dofus' },
    { title: 'DOFUS Arena - Jeu', href: 'dofus-arena', image: '../../assets/oeuvres/webtoons/dofus-arena.webp', type: 'Game', era: 'dofus' },
    { title: 'Krosmaga', href: 'krosmaga', image: '../../assets/oeuvres/krosmaga.webp', type: 'Game', era: 'dofus' },
    { title: 'Dofus Pets', href: 'dofus-pets', image: '../../assets/oeuvres/dofus-pets.webp', type: 'Game', era: 'dofus' },
    { title: "Wakfu - Noximilien l'Horloger", href: 'noximilien-horloger', image: '../../assets/oeuvres/noximilien-horloger.webp', type: 'Série / film', era: 'dofus' },
    { title: 'Ogrest la Légende', href: 'ogrest-la-legende', image: '../../assets/oeuvres/ogrest-la-legende.webp', type: 'Série / film', era: 'wakfu' },
    { title: 'Wakfu - Saison 1', href: 'wakfu-saison-1', image: '../../assets/oeuvres/wakfu-saison-1.webp', type: 'Série / film', era: 'wakfu' },
    { title: 'Mini Wakfu', href: 'mini-wakfu', image: '../../assets/oeuvres/mini-wakfu-showcase.webp', type: 'Série / film', era: 'wakfu' },
    { title: 'Wakfu - Saison 2', href: 'wakfu-saison-2', image: '../../assets/oeuvres/wakfu-saison-2.webp', type: 'Série / film', era: 'wakfu' },
    { title: 'Wakfu OAV - Livre I', href: 'wakfu-oav-livre-1', image: '../../assets/oeuvres/wakfu-oav-livre-1.webp', type: 'Webtoon', era: 'wakfu' },
    { title: 'Wakfu OAV - Livre II', href: 'wakfu-oav-livre-2', image: '../../assets/oeuvres/wakfu-oav-livre-1.webp', type: 'Webtoon', era: 'wakfu' },
    { title: 'Wakfu OAV - Livre III', href: 'wakfu-oav-livre-3', image: '../../assets/oeuvres/wakfu-oav-livre-1.webp', type: 'Webtoon', era: 'wakfu' },
    { title: 'Wakfu - Saison 3', href: 'wakfu-saison-3', image: '../../assets/oeuvres/wakfu-saison-3.webp', type: 'Série / film', era: 'wakfu' },
    { title: "Wakfu OAV Oropo : Bataille pour l'Eliacube", href: 'wakfu-oav-oropo', image: '../../assets/oeuvres/wakfu-oav-oropo.webp', type: 'Série / film', era: 'wakfu' },
    { title: 'Pandala', href: 'pandala', image: '../../assets/oeuvres/webtoons/pandala.webp', type: 'Webtoon', era: 'dofus' },
    { title: 'One More Gate: A Wakfu Legend', href: 'one-more-gate', image: '../../assets/oeuvres/one-more-gate-showcase.webp', type: 'Game', era: 'dofus' },
    { title: 'Wakfu - Saison 4', href: 'wakfu-saison-4', image: '../../assets/oeuvres/wakfu-saison-4.webp', type: 'Série / film', era: 'wakfu' },
    { title: 'Wakfu - Saison 5', href: 'wakfu-saison-5', image: '../../assets/oeuvres/wakfu-saison-5.webp', type: 'Série / film', era: 'wakfu' },
    { title: 'Wakfu - La Grande Vague', href: 'wakfu-la-grande-vague', image: '../../assets/oeuvres/wakfu-grande-vague-showcase.webp', type: 'Webtoon', era: 'wakfu' },
    { title: 'Le Corbeau Noir', href: 'corbeau-noir', image: '../../assets/oeuvres/webtoons/le-corbeau-noir.webp', type: 'Webtoon', era: 'wakfu' },
    { title: 'Justice', href: 'justice', image: '../../assets/oeuvres/webtoons/justice.webp', type: 'Webtoon', era: 'wakfu' },
    { title: 'Remington', href: 'remington', image: '../../assets/oeuvres/webtoons/remington.webp', type: 'Webtoon', era: 'wakfu' },
    { title: 'Maskemane', href: 'maskemane', image: '../../assets/oeuvres/webtoons/maskemane.webp', type: 'Webtoon', era: 'wakfu' },
    { title: 'Tangomango', href: 'tangomango', image: '../../assets/oeuvres/webtoons/tangomango.webp', type: 'Webtoon', era: 'wakfu' },
    { title: 'Waven', href: 'waven-jeu', image: '../../assets/oeuvres/waven-jeu.webp', type: 'MMO', era: 'waven' },
    { title: 'Lance Dur', href: 'lancedur', image: '../../assets/oeuvres/lancedur.webp', type: 'Série / film', era: 'waven' },
    { title: 'Bestiale', href: 'bestiale', image: '../../assets/oeuvres/bestiale.webp', type: 'Série / film', era: 'waven' },
    { title: "Ogrest - Épisodes 1 à 8", href: 'ogrest-episodes-1-a-8', image: '../../assets/oeuvres/webtoons/ogrest-tome-1.webp', type: 'Webtoon', era: 'dofus' },
    { title: "Dofus Monster - Zatoïshwan", href: 'dofus-monster-zatoishwan', image: '../../assets/oeuvres/webtoons/dofus-monster-zatoishwan.webp', type: 'Webtoon', era: 'dofus' },
    { title: "Dofus Monster - Brumen Tinctorias", href: 'dofus-monster-brumen-tinctorias', image: '../../assets/oeuvres/dofus-monster-brumen-tinctorias.webp', type: 'Webtoon', era: 'dofus' },
    { title: "Dofus Monster - Firefoux", href: 'dofus-monster-firefoux', image: '../../assets/oeuvres/webtoons/dofus-monster-firefoux.webp', type: 'Webtoon', era: 'dofus' },
    { title: "Dofus - Manga", href: 'dofus-manga', image: '../../assets/oeuvres/dofus-manga-showcase.webp', type: 'Manga', era: 'dofus' },
    { title: "Dofus", href: 'dofus-mmo', image: '../../assets/oeuvres/dofus-mmo-showcase.webp', type: 'Game', era: 'dofus' },
    { title: "La BD officielle du film DOFUS - Julith & Jahash 1/2", href: 'julith-jahash-bd', image: '../../assets/oeuvres/webtoons/dofus-bd-julith-jahash.webp', type: 'Webtoon', era: 'dofus' },
    { title: "Ogrest - Épisodes 9 à 24", href: 'ogrest-episodes-9-a-24', image: '../../assets/oeuvres/webtoons/ogrest-tome-2.webp', type: 'Webtoon', era: 'dofus' },
    { title: "Ogrest - Épisodes 25 à 35", href: 'ogrest-episodes-25-a-35', image: '../../assets/oeuvres/webtoons/ogrest-tome-3.webp', type: 'Webtoon', era: 'dofus' },
    { title: "Ogrest - Épisodes 36 à 43", href: 'ogrest-episodes-36-a-43', image: '../../assets/oeuvres/webtoons/ogrest-tome-4.webp', type: 'Webtoon', era: 'wakfu' },
    { title: "Ogrest - Épisodes 44 à 52", href: 'ogrest-episodes-44-a-52', image: '../../assets/oeuvres/webtoons/ogrest-tome-5.webp', type: 'Webtoon', era: 'wakfu' },
    { title: "Wakfu", href: 'wakfu-mmo', image: '../../assets/oeuvres/wakfu-mmo-showcase.webp', type: 'Game', era: 'wakfu' },
    { title: "Wakfu les Gardiens", href: 'wakfu-gardiens-1', image: '../../assets/oeuvres/webtoons/wakfu-les-gardiens.webp', type: 'Game', era: 'wakfu' },
    { title: "Wakfu - Manga", href: 'wakfu-manga', image: '../../assets/oeuvres/wakfu-manga-showcase.webp', type: 'Manga', era: 'wakfu' },
    { title: "Wakfu les Gardiens 2", href: 'wakfu-gardiens-2', image: '../../assets/oeuvres/webtoons/wakfu-les-gardiens-2.webp', type: 'Game', era: 'wakfu' },
    { title: "Savara", href: 'savara', image: '../../assets/oeuvres/savara-showcase.webp', type: 'Game', era: 'waven' },
  ];

  const eraLabels = {
    primitif: 'Ère primitive',
    dofus: 'Âge des Dofus',
    wakfu: 'Ère du Wakfu',
    waven: 'Ère du Waven'
  };

  const currentHref = () => decodeURIComponent((window.location.pathname.split('/').pop() || '').toLowerCase());

  function createSuggestions() {
    const main = document.querySelector('.history-detail-main');
    const panel = document.querySelector('.history-detail-panel');
    if (!main || !panel || main.querySelector('.work-related-panel')) return;

    const current = works.find((work) => work.href.toLowerCase() === currentHref());
    if (!current) return;

    const sameEra = works
      .filter((work) => work.href !== current.href && work.era === current.era)
      .sort((a, b) => a.title.localeCompare(b.title, 'fr', { sensitivity: 'base' }));
    const otherEra = works
      .filter((work) => work.href !== current.href && work.era !== current.era)
      .sort((a, b) => a.title.localeCompare(b.title, 'fr', { sensitivity: 'base' }));
    const related = [...sameEra, ...otherEra].slice(0, 4);

    if (!related.length) return;

    main.classList.add('has-work-related');

    const aside = document.createElement('aside');
    aside.className = 'work-related-panel';
    aside.setAttribute('aria-label', 'Autres œuvres de ' + (eraLabels[current.era] || current.era));

    const title = document.createElement('h2');
    title.className = 'work-related-title';
    title.textContent = eraLabels[current.era] || current.era;
    aside.appendChild(title);

    const list = document.createElement('div');
    list.className = 'work-related-list';

    related.forEach((work) => {
      const link = document.createElement('a');
      link.className = 'work-related-card';
      link.href = work.href;

      const image = document.createElement('img');
      image.src = work.image;
      image.alt = '';
      image.loading = 'lazy';
      image.decoding = 'async';

      const copy = document.createElement('span');
      copy.className = 'work-related-card-copy';

      const name = document.createElement('strong');
      name.textContent = work.title;

      const type = document.createElement('span');
      type.textContent = work.type;

      copy.append(name, type);
      link.append(image, copy);
      list.appendChild(link);
    });

    aside.appendChild(list);
    main.appendChild(aside);
  }

  function createCrossEraPanel() {
    const main = document.querySelector('.history-detail-main');
    if (!main || main.querySelector('.work-cross-era-panel')) return;

    const current = works.find((work) => work.href.toLowerCase() === currentHref());
    if (!current) return;

    const related = new Set([...main.querySelectorAll('.work-related-card')].map(link => link.getAttribute('href')));
    const usedImages = new Set(works.filter(work => work === current || related.has(work.href)).map(work => work.image));
    const candidates = works.filter(work => work.era !== current.era && !related.has(work.href) && work.image);
    const picks = [];
    while (candidates.length && picks.length < 4) {
      const [work] = candidates.splice(Math.floor(Math.random() * candidates.length), 1);
      if (usedImages.has(work.image)) continue;
      usedImages.add(work.image);
      picks.push(work);
    }
    if (!picks.length) return;

    const panel = document.createElement('section');
    panel.className = 'work-cross-era-panel';
    panel.setAttribute('aria-label', "Explorer d'autres ères");

    const title = document.createElement('h2');
    title.className = 'work-cross-era-title';
    title.textContent = "Explorer d'autres ères";

    const list = document.createElement('div');
    list.className = 'work-cross-era-list';

    picks.forEach((work) => {
      const link = document.createElement('a');
      link.className = 'work-cross-era-card';
      link.href = work.href;

      const image = document.createElement('img');
      image.src = work.image;
      image.alt = '';
      image.loading = 'lazy';
      image.decoding = 'async';

      const copy = document.createElement('span');
      copy.className = 'work-cross-era-copy';

      const name = document.createElement('strong');
      name.textContent = work.title;

      const type = document.createElement('span');
      type.textContent = work.type;

      copy.append(name, type);
      link.append(image, copy);
      list.appendChild(link);
    });

    panel.append(title, list);
    main.appendChild(panel);
  }

  function init() {
    createSuggestions();
    createCrossEraPanel();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
})();
