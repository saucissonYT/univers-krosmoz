/*
  Site développé par phomsay pour zaki.
  Contact Discord : @phomsay671.
  Dev web : phomsay. Admin : sauci.
  Recherche et édition : Zaki & B.
*/

(function () {
  const regionItems = [
    { slug: 'krosmoz', name: 'Krosmoz', image: '../../assets/regions/krosmoz/krosmoz.webp' },
    { slug: 'plan-materiel', name: 'Plan Matériel', image: '../../assets/regions/plan-materiel/plan-materiel.webp' },
    { slug: 'ether', name: 'Ether', image: '../../assets/regions/ether/ether.webp' },
    { slug: 'arbre-vagabonds', name: 'Arbre des Vagabonds', image: '../../assets/regions/arbre-vagabonds/arbre-vagabonds.webp' },
    { slug: 'pyramide-ocre', name: 'Pyramide Ocre', image: '../../assets/regions/pyramide-ocre/pyramide-ocre.webp' },
    { slug: 'inglorium', name: 'Inglorium', image: '../../assets/regions/inglorium/inglorium.webp' },
    { slug: 'monde-des-douze', name: 'Monde des Douze', image: '../../assets/regions/monde-des-douze/monde-des-douze.webp' },
    { slug: 'mont-zinit', name: 'Mont Zinit', image: '../../assets/regions/mont-zinit/mont-zinit.webp' },
    { slug: 'incarnam', name: 'Incarnam', image: '../../assets/regions/incarnam/incarnam.webp' },
    { slug: 'externam', name: 'Externam', image: '../../assets/regions/externam/externam.webp' },
    { slug: 'necromonde', name: 'Nécromonde', image: '../../assets/regions/necromonde/necromonde.webp' },
    { slug: 'xelorium', name: 'Xélorium', image: '../../assets/regions/xelorium/xelorium.webp' },
    { slug: 'hormonde', name: 'Hormonde', image: '../../assets/regions/hormonde/hormonde.webp' },
    { slug: 'ecaflipus', name: 'Ecaflipus', image: '../../assets/regions/ecaflipus/ecaflipus.webp' },
    { slug: 'shukrute', name: 'Shukrute', image: '../../assets/regions/shukrute/shukrute.webp' },
    { slug: 'srambad', name: 'Srambad', image: '../../assets/regions/srambad/srambad.webp' },
    { slug: 'osavora', name: 'Osavora', image: '../../assets/regions/osavora/osavora.webp' },
    { slug: 'enutrosor', name: 'Enutrosor', image: '../../assets/regions/enutrosor/enutrosor.webp' },
    { slug: 'dimension-obscure', name: 'Dimension Obscure', image: '../../assets/regions/dimension-obscure/dimension-obscure.webp' },
    { slug: 'frigost', name: 'Frigost', image: '../../assets/regions/frigost/frigost.webp' },
    { slug: 'royaume-chuchoku', name: 'Royaume Chuchoku', image: '../../assets/regions/royaume-chuchoku/royaume-chuchoku.webp' },
    { slug: 'cania', name: 'Plaines de Cania', image: '../../assets/regions/cania/cania.webp' },
    { slug: 'bibliotemple', name: 'Bibliotemple', image: '../../assets/regions/bibliotemple/bibliotemple.webp' },
    { slug: 'bonta', name: 'Bonta', image: '../../assets/regions/bonta/bonta.webp' },
    { slug: 'foire-du-trool', name: 'Foire du Trool', image: '../../assets/regions/foire-du-trool/foire-du-trool.webp' },
    { slug: 'brakmar', name: 'Brâkmar', image: '../../assets/regions/brakmar/brakmar.webp' },
    { slug: 'katrepat', name: 'Katrepat', image: '../../assets/regions/katrepat/katrepat.webp' },
    { slug: 'ile-aux-moines', name: 'Île aux Moines', image: '../../assets/regions/ile-aux-moines/ile-aux-moines.webp' },
    { slug: 'sufokia', name: 'Sufokia', image: '../../assets/regions/sufokia/sufokia.webp' },
    { slug: 'abysses-sufokia', name: 'Abysses de Sufokia', image: '../../assets/regions/abysses-sufokia/abysses-sufokia.webp' },
    { slug: 'bilbyza', name: 'Bilbyza', image: '../../assets/regions/bilbyza/bilbyza.webp' },
    { slug: 'pandala', name: 'Pandala', image: '../../assets/regions/pandala/pandala.webp' },
    { slug: 'pandalousie', name: 'Pandalousie', image: '../../assets/regions/pandalousie/pandalousie.webp' },
    { slug: 'amakna', name: 'Amakna', image: '../../assets/regions/amakna/amakna.webp' },
    { slug: 'domaine-sauvage', name: 'Domaine Sauvage', image: '../../assets/regions/domaine-sauvage/domaine-sauvage.webp' },
    { slug: 'kolizeum', name: 'Kolizéum', image: '../../assets/regions/kolizeum/kolizeum.webp' },
    { slug: 'royaume-sadida', name: 'Royaume Sadida', image: '../../assets/regions/royaume-sadida/royaume-sadida.webp' },
    { slug: 'montagnes-koalaks', name: 'Montagnes des Koalaks', image: '../../assets/regions/montagnes-koalaks/montagnes-koalaks.webp' },
    { slug: 'kelba', name: 'Kelba', image: '../../assets/regions/kelba/kelba.webp' },
    { slug: 'astrub', name: 'Astrub', image: '../../assets/regions/astrub/astrub.webp' },
    { slug: 'brassica', name: 'Brassica', image: '../../assets/regions/brassica/brassica.png' },
    { slug: 'mer-dasse', name: "Mer d'Asse", image: '../../assets/regions/mer-dasse/mer-dasse.webp' },
    { slug: 'la-source', name: 'La Source', image: '../../assets/regions/la-source/la-source.webp' },
    { slug: 'ile-des-bellaphones', name: 'Île des Bellaphones', image: '../../assets/regions/ile-des-bellaphones/ile-des-bellaphones.webp' },
    { slug: 'ile-des-brumes', name: 'Île des Brumes', image: '../../assets/regions/ile-des-brumes/ile-des-brumes.webp' },
    { slug: 'ile-de-rok', name: 'Île de Rok', image: '../../assets/regions/ile-de-rok/ile-de-rok.webp' },
    { slug: 'ile-wabbits', name: 'Île des Wabbits', image: '../../assets/regions/ile-wabbits/ile-wabbits.webp' },
    { slug: 'vulkania', name: 'Archipel de Vulkania', image: '../../assets/regions/vulkania/vulkania.webp' },
    { slug: 'ile-nowel', name: 'Île de Nowel', image: '../../assets/regions/ile-nowel/ile-nowel.webp' },
    { slug: 'crocuzko', name: 'Crocuzko', image: '../../assets/regions/crocuzko/crocuzko.webp' },
    { slug: 'ile-minotoror', name: 'Île du Minotoror', image: '../../assets/regions/ile-minotoror/ile-minotoror.webp' },
    { slug: 'ile-otomai', name: "Île d'Otomaï", image: '../../assets/regions/ile-otomai/ile-otomai.webp' },
    { slug: 'nimotopia', name: 'Nimotopia', image: '../../assets/regions/nimotopia/nimotopia.webp' },
    { slug: 'saharach', name: 'Saharach', image: '../../assets/regions/saharach/saharach.webp' },
    { slug: 'archipel-valonia', name: 'Archipel de Valonia', image: '../../assets/regions/archipel-valonia/archipel-valonia.webp' },
    { slug: 'ereboria', name: 'Ereboria', image: '../../assets/regions/ereboria/ereboria.webp' },
    { slug: 'ile-moon', name: 'Île de Moon', image: '../../assets/regions/ile-moon/ile-de-moon.webp' },
  ];

  const groupItems = [
    { slug: 'bellaphones', name: 'Les Bellaphones', image: '../../assets/groupes/cartes/bellaphones-carte.webp' },
    { slug: 'bontariens', name: 'Les Bontariens', image: '../../assets/groupes/cartes/bontariens.webp' },
    { slug: 'brakmariens', name: 'Les Brâkmariens', image: '../../assets/groupes/cartes/brakmariens.webp' },
    { slug: 'cavaliers-eliocalypse', name: "Les 4 Cavaliers de l'Eliocalypse", image: '../../assets/groupes/cartes/cavaliers-eliocalypse.webp' },
    { slug: 'cras', name: 'Les Crâs', image: '../../assets/groupes/cartes/cras.webp' },
    { slug: 'demons', name: 'Les Démons', image: '../../assets/personnages/cartes/rasha.webp' },
    { slug: 'dieux', name: 'Les Dieux', image: '../../assets/groupes/cartes/dieux.webp' },
    { slug: 'ecaflips', name: 'Les Ecaflips', image: '../../assets/groupes/cartes/ecaflips.webp' },
    { slug: 'dragons', name: 'Les Dragons', image: '../../assets/groupes/cartes/dragons.webp' },
    { slug: 'monstres', name: 'Les Monstres', image: '../../assets/groupes/monstres.webp' },
    { slug: 'frigostiens', name: 'Les Frigostiens', image: '../../assets/regions/frigost/frigost.webp' },
    { slug: 'amakneens', name: 'Les Amaknéens', image: '../../assets/groupes/amakneens.webp' },
    { slug: 'sufokiens', name: 'Les Sufokiens', image: '../../assets/groupes/sufokiens.webp' },
    { slug: 'dragons-primordiaux', name: 'Dragons Primordiaux', image: '../../assets/groupes/cartes/dragons.webp' },
    { slug: 'famille-sheran-sharm', name: 'Famille Sheran Sharm', image: '../../assets/personnages/roi-sheran-sharm.webp' },
    { slug: 'famille-percedal', name: 'Famille Percedal', image: '../../assets/groupes/cartes/famille percedal.webp' },
    { slug: 'lancedur', name: 'Lance Dur', image: '../../assets/groupes/cartes/lancedur.webp' },
    { slug: 'bestiale', name: 'Bestiale', image: '../../assets/oeuvres/bestiale.webp' },
    { slug: 'eliatropes', name: 'Les Eliatropes', image: '../../assets/groupes/cartes/eliatropes.webp' },
    { slug: 'conseil-des-six', name: 'Le Conseil des Six', image: '../../assets/groupes/cartes/conseil-des-six.webp' },
    { slug: 'confrerie-du-tofu', name: 'La Confrérie du Tofu', image: '../../assets/groupes/cartes/confrerie-du-tofu-carte.webp' },
    { slug: 'eliotropes', name: 'Les Éliotropes', image: '../../assets/groupes/cartes/eliotropes.webp' },
    { slug: 'eniripsas', name: 'Les Eniripsas', image: '../../assets/groupes/cartes/eniripsas.webp' },
    { slug: 'enutrofs', name: 'Les Enutrofs', image: '../../assets/groupes/cartes/enutrofs.webp' },
    { slug: 'fecas', name: 'Les Fécas', image: '../../assets/groupes/cartes/fecas.webp' },
    { slug: 'flaqueux', name: 'Les Flaqueux', image: '../../assets/groupes/cartes/flaqueux.webp' },
    { slug: 'fratrie-des-oublies', name: 'La Fratrie des Oubliés', image: '../../assets/groupes/cartes/fratrie-des-oublies.webp' },
    { slug: 'forgelances', name: 'Les Forgelances', image: '../../assets/groupes/cartes/forgelances.webp' },
    { slug: 'gardiens-des-mois', name: 'Les Gardiens des Mois', image: '../../assets/groupes/cartes/gardiens-des-mois.webp' },
    { slug: 'guilde-des-murmures', name: 'La Guilde des Murmures', image: '../../assets/groupes/cartes/guilde-des-murmures.webp' },
    { slug: 'huppermages', name: 'Les Huppermages', image: '../../assets/groupes/cartes/huppermages.webp' },
    { slug: 'iops', name: 'Les Iops', image: '../../assets/groupes/cartes/iops.webp' },
    { slug: 'ouginaks', name: 'Les Ouginaks', image: '../../assets/groupes/cartes/ouginaks.webp' },
    { slug: 'osamodas', name: 'Les Osamodas', image: '../../assets/groupes/cartes/osamodas.webp' },
    { slug: 'pandawas', name: 'Les Pandawas', image: '../../assets/groupes/cartes/pandawas.webp' },
    { slug: 'merydes', name: 'Les Mérydes', image: '../../assets/groupes/cartes/merydes.webp' },
    { slug: 'mechasmes', name: 'Les Méchasmes', image: '../../assets/groupes/cartes/mechasmes.webp' },
    { slug: 'necromes', name: 'Les Nécromes', image: '../../assets/groupes/cartes/necromes.webp' },
    { slug: 'roublards', name: 'Les Roublards', image: '../../assets/groupes/cartes/roublards.webp' },
    { slug: 'royaume-odessa', name: 'Royaume d’Odessa', image: '../../assets/personnages/cartes/iz.webp' },
    { slug: 'sacrieurs', name: 'Les Sacrieurs', image: '../../assets/groupes/cartes/sacrieurs.webp' },
    { slug: 'sadidas', name: 'Les Sadidas', image: '../../assets/groupes/cartes/sadidas.webp' },
    { slug: 'shushus', name: 'Les Shushus', image: '../../assets/groupes/cartes/shushus.webp' },
    { slug: 'srams', name: 'Les Srams', image: '../../assets/groupes/cartes/srams.webp' },
    { slug: 'steamers', name: 'Les Steamers', image: '../../assets/groupes/cartes/steamers.webp' },
    { slug: 'voyageurs-dimensionnels', name: 'Les Voyageurs Dimensionnels', image: '../../assets/groupes/cartes/voyageurs-dimensionnels.webp' },
    { slug: 'xelors', name: 'Les Xélors', image: '../../assets/groupes/cartes/xelors-carte.webp' },
    { slug: 'zobals', name: 'Les Zobals', image: '../../assets/groupes/cartes/zobals.webp' },
    { slug: 'multiman', name: 'Les Multiman', image: '../../assets/groupes/cartes/multiman-418932-carte.webp' },
    { slug: 'poupees-de-sadida', name: 'Les Poupées de Sadida', image: '../../assets/groupes/cartes/poupees-de-sadida.webp' },
    { slug: 'ordre-du-coeur-vaillant', name: "L'Ordre du Cœur Vaillant", image: '../../assets/groupes/cartes/ordre-du-coeur-vaillant.webp' },
    { slug: 'ordre-du-cul-botte', name: 'Ordre du Cul Botté', image: '../../assets/personnages/cartes/hogmeiser.webp' },
    { slug: 'armee-de-bonta', name: 'Armée de Bonta', image: '../../assets/personnages/cartes/amayiro.webp' },
    { slug: 'armee-de-nox', name: 'Armée de Nox', image: '../../assets/personnages/cartes/nox.webp' },
    { slug: 'brak-n-black', name: 'Brak’n’Black', image: '../../assets/personnages/cartes/maude.webp' },
    { slug: 'compagnons-de-kerubim', name: 'Compagnons de Kerubim', image: '../../assets/personnages/cartes/kerubim-crepin.webp' },
    { slug: 'milieu-du-boufbowl', name: 'Milieu du Boufbowl', image: '../../assets/personnages/cartes/kriss-la-krass.webp' },
    { slug: 'trepamorts', name: 'Les Trépamorts', image: '../../assets/personnages/cartes/solar.webp' },
  ];

  // group-biography-page en premier car les pages groupe ont aussi region-biography-page
  const configs = [
    {
      bodyClass: 'group-biography-page',
      items: groupItems,
      relatedTitle: '',
      relatedAriaLabel: 'Autres groupes',
      crossTitle: "Explorer d'autres groupes",
      crossId: 'group-bio-cross-title',
    },
    {
      bodyClass: 'region-biography-page',
      items: regionItems,
      relatedTitle: '',
      relatedAriaLabel: 'Autres régions',
      crossTitle: "Explorer d'autres régions",
      crossId: 'region-bio-cross-title',
    },
  ];

  function createRelatedPanel(main, items, currentSlug, cfg) {
    const related = items
      .filter((item) => item.slug !== currentSlug)
      .sort((a, b) => a.name.localeCompare(b.name, 'fr', { sensitivity: 'base' }))
      .slice(0, 4);
    if (!related.length) return;

    const aside = document.createElement('aside');
    aside.className = 'work-related-panel';
    aside.setAttribute('aria-label', cfg.relatedAriaLabel);

    const title = document.createElement('h2');
    title.className = 'work-related-title';
    title.textContent = cfg.relatedTitle;
    aside.appendChild(title);

    const list = document.createElement('div');
    list.className = 'work-related-list';

    related.forEach((item) => {
      const link = document.createElement('a');
      link.className = 'work-related-card';
      link.href = item.slug;

      const image = document.createElement('img');
      image.src = item.image;
      image.alt = '';
      image.loading = 'lazy';
      image.decoding = 'async';

      const copy = document.createElement('span');
      copy.className = 'work-related-card-copy';
      const name = document.createElement('strong');
      name.textContent = item.name;
      copy.appendChild(name);
      link.append(image, copy);
      list.appendChild(link);
    });

    aside.appendChild(list);
    main.appendChild(aside);
  }

  function createCrossPanel(main, items, currentSlug, cfg) {
    const related = new Set([...main.querySelectorAll('.work-related-card')].map(link => link.getAttribute('href')));
    const candidates = items
      .filter((item) => item.slug !== currentSlug && !related.has(item.slug));
    const picks = [];
    while (picks.length < 4 && candidates.length) {
      const index = Math.floor(Math.random() * candidates.length);
      picks.push(candidates.splice(index, 1)[0]);
    }
    if (!picks.length) return;

    const section = document.createElement('section');
    section.className = 'work-cross-era-panel';
    section.setAttribute('aria-label', cfg.crossTitle);

    const title = document.createElement('h2');
    title.className = 'work-cross-era-title';
    title.textContent = cfg.crossTitle;

    const list = document.createElement('div');
    list.className = 'work-cross-era-list';

    picks.forEach((item) => {
      const link = document.createElement('a');
      link.className = 'work-cross-era-card';
      link.href = item.slug;

      const image = document.createElement('img');
      image.src = item.image;
      image.alt = '';
      image.loading = 'lazy';
      image.decoding = 'async';

      const copy = document.createElement('span');
      copy.className = 'work-cross-era-copy';
      const name = document.createElement('strong');
      name.textContent = item.name;
      copy.appendChild(name);
      link.append(image, copy);
      list.appendChild(link);
    });

    section.append(title, list);
    main.appendChild(section);
  }

  function init() {
    const body = document.body;
    const main = document.querySelector('.region-detail-main');
    const article = main?.querySelector('.region-detail-panel');
    if (!main || !article) return;

    for (const cfg of configs) {
      if (!body.classList.contains(cfg.bodyClass)) continue;
      if (main.querySelector('.work-related-panel')) return;
      if (cfg.items.length < 2) return;

      const currentSlug = (
        window.location.pathname.split('/').pop() || ''
      ).replace(/\.html$/, '').replace(/-biographie$/, '');

      createRelatedPanel(main, cfg.items, currentSlug, cfg);
      createCrossPanel(main, cfg.items, currentSlug, cfg);



      return;
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
})();
