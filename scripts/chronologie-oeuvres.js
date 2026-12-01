/*
  Site développé par phomsay pour zaki.
  Contact Discord : @phomsay671.
  Dev web : phomsay. Admin : sauci.
  Recherche et édition : Zaki & B.
*/

// Cibles partagées par plusieurs œuvres. Le tableau works stocke seulement linkType pour éviter les doublons.
// Liens externes partagés: le tableau works référence seulement une clé courte.
const LINK_TARGETS = {
  launcher: 'https://www.ankama.com/fr/launcher',
  webtoon: 'https://www.allskreen.com/webtoon'
};

// Source unique de la chronologie des œuvres: le DOM est régénéré depuis ce tableau à chaque filtre.
// La frise (sections d'ère, filtres, fond au scroll) est construite par
// scripts/timeline-engine.js, chargé avant ce fichier.
const works = [
  {
    era: 'primitif',
    date: 'Origines',
    title: 'Islands of Wakfu',
    type: 'Game',
    href: '../histoire/island-of-wakfu',
    image: '../../assets/oeuvres/island-of-wakfu.webp',
    linkLabel: 'Fiche',
    preview: 'Un jeu situé 10 000 ans avant l\'ère des Douze, explorant les origines du peuple Eliatrope et les prémices du Krosmoz.',
    details: ['Fiche accessible depuis la chronologie des œuvres.'],
    major: true
  },
  {
    era: 'primitif',
    date: 'De l’ère primitive à l’époque Wakfu',
    title: 'Goultard Bazar',
    type: 'Manga',
    href: '../histoire/goultard-bazar',
    image: '../../assets/oeuvres/mangas/goultard-bazar-couverture.jpg',
    linkLabel: 'Fiche',
    preview: 'Cinq récits autour de Goultard : sa naissance, sa famille, les arènes de l’Hormonde, Dark Vlad et sa rencontre avec Tristepin.',
    timelinePlacements: [
      { before: 'goultard-le-barbare', era: 'primitif', date: 'Ère primitive', title: 'Goultard Bazar — Le Divin Enfant', fragment: 'le-divin-enfant', preview: 'La naissance de Goultard et la visite du dieu Iop à Cabotine.' },
      { before: 'goultard-le-barbare', era: 'primitif', date: 'Ère primitive', title: 'Goultard Bazar — Laisse pas traîner tes fils', fragment: 'laisse-pas-trainer-tes-fils', preview: 'La dernière veillée des enfants de Goultard, avant le drame raconté dans Goultard le Barbare.' },
      { after: 'dofus-arena-manga', era: 'dofus', date: 'Âge des Dofus', title: 'Goultard Bazar — La Théorie du K.-O.', fragment: 'la-theorie-du-ko', preview: 'Goultard affronte les combattants de l’Hormonde.' },
      { after: 'dofus-monster-zatoishwan', era: 'dofus', date: 'Âge des Dofus', title: 'Goultard Bazar — Mauvais plan', fragment: 'mauvais-plan', preview: 'Dark Vlad cherche à quitter son labyrinthe.' },
      { before: 'wakfu-saison-1', era: 'wakfu', date: 'Ère du Wakfu', title: 'Goultard Bazar — Goultard Z', fragment: 'goultard-z', preview: 'Goultard rencontre Tristepin dans un récit humoristique.' }
    ]
  },
  {
    era: 'dofus',
    date: 'Premiers récits Dofus',
    title: 'Goultard le Barbare',
    type: 'Série / film',
    href: '../histoire/goultard-le-barbare',
    image: '../../assets/personnages/GOULTARD.webp',
    linkLabel: 'Fiche',
    preview: 'La chute d\'un guerrier Iop légendaire. Possédé par Médoroziam après le massacre de sa famille, Goultard devient Dark Vlad.',
    details: ['Lien associé à l’icône écran avec symbole play.'],
    major: true
  },
  {
    era: 'dofus',
    date: 'Âge des Dofus',
    title: 'Les Shushus de Rushu',
    type: 'Manga',
    href: '../histoire/les-shushus-de-rushu',
    image: '../../assets/oeuvres/mangas/les-shushus-de-rushu-couverture.jpg',
    linkLabel: 'Fiche',
    preview: 'Face aux démons de Rushu, les protecteurs des Dofus font appel à Goultard. Sa rencontre avec Algathe précède la naissance de Dark Vlad.',
  },
  {
    era: 'dofus',
    date: 'Premiers récits Dofus',
    title: 'Hyrkul le Tendancieux',
    type: 'Webtoon',
    href: '../histoire/hyrkul-le-tendancieux',
    image: '../../assets/personnages/HYRKUL.webp',
    linkLabel: 'Fiche',
    preview: 'Lukryh, rejeté par les siens, trouve refuge à Brâkmar où il devient le champion d\'une cité impitoyable pendant la Guerre des Cités.',
    details: ['Fiche dédiée à Hyrkul le Tendancieux.']
  },
  {
    era: 'dofus',
    date: 'Premiers récits Dofus',
    title: 'Cire Momore',
    type: 'Webtoon',
    href: '../histoire/cire-momore',
    image: '../../assets/personnages/cire-momore.webp',
    linkLabel: 'Fiche',
    preview: 'Gustav Bauer, peintre de la reine Éphèdre, tombe amoureux de sa fille Lysmée. Leur amour interdit conduit à la naissance du gardien maudit Cire Momore.',
    details: ['Fiche dédiée à Cire Momore.']
  },
  {
    era: 'dofus',
    date: 'Premiers récits Dofus',
    title: 'Dofus Monster - Le Dragon Cochon',
    type: 'Webtoon',
    href: '../histoire/dofus-monster-dragon-cochon',
    linkLabel: 'Fiche',
    linkType: 'webtoon',
    image: '../../assets/oeuvres/dofus-monster-dragon-cochon.webp',
    preview: 'Le Dragon Cochon protège les siens en créant un refuge souterrain, mais l\'arrivée d\'un jeune Sacrieur transforme l\'asile en tragédie.',
    details: ['Lien associé à l’icône smartphone avec point blanc.']
  },
  {
    era: 'dofus',
    date: 'Premiers récits Dofus',
    title: 'Dofus Monster - Sphincter Cell',
    type: 'Webtoon',
    href: '../histoire/dofus-monster-sphincter-cell',
    linkLabel: 'Fiche',
    linkType: 'webtoon',
    image: '../../assets/oeuvres/dofus-monster-sphincter-cell.webp',
    preview: 'Sphincter Cell se rebelle contre Ali Grothor, tyran des égouts de Bonta. Sa quête pour libérer les rats le mènera jusqu\'aux Lunettes Trois Dés.',
    details: ['Lien associé à l’icône smartphone avec point blanc.']
  },
  {
    era: 'dofus',
    date: 'Premiers récits Dofus',
    title: 'DOFUS Heroes — Kerubim',
    type: 'Webtoon',
    href: '../histoire/kerubim',
    image: '../../assets/oeuvres/kerubim.webp',
    linkLabel: 'Fiche',
    preview: 'Kerubim Crépin infiltre Lombrocorp pour une mission périlleuse, mettant à l\'épreuve son expérience d\'aventurier légendaire d\'Astrub.',
    details: ['Les deux albums Kerubim de la collection DOFUS Heroes, réunis sur cette fiche.']
  },
  {
    era: 'dofus',
    date: 'Premiers récits Dofus',
    title: 'Dofus Monster - Le Chêne Mou',
    type: 'Webtoon',
    href: '../histoire/dofus-monster-chene-mou',
    linkLabel: 'Fiche',
    linkType: 'webtoon',
    image: '../../assets/oeuvres/dofus-monster-chene-mou.webp',
    preview: 'Un arbre se déracine pour sauver une enfant en danger, mais un Rubis Fertile le consume et le transforme en gardien immortel de la forêt d\'Amakna.',
    details: ['Lien associé à l\'icône smartphone avec point blanc.']
  },
  {
    era: 'dofus',
    date: 'Premiers récits Dofus',
    title: 'Dofus Monster - Le Chevalier Noir',
    type: 'Webtoon',
    href: '../histoire/dofus-monster-chevalier-noir',
    linkLabel: 'Fiche',
    linkType: 'webtoon',
    image: '../../assets/oeuvres/dofus-monster-chevalier-noir.webp',
    preview: 'Cinq frères adoptés, des Tourmenteurs forgés par leur père. La chute d\'une famille qui transforma Ténèbre en Chevalier Noir.',
    details: ['Lien associé à l’icône smartphone avec point blanc.']
  },
  {
    era: 'dofus',
    date: 'Âge des Dofus',
    title: 'Dofus Monster - Nomekop',
    type: 'Webtoon',
    href: '../histoire/dofus-monster-nomekop',
    linkLabel: 'Fiche',
    linkType: 'webtoon',
    image: '../../assets/oeuvres/webtoons/dofus-monster-nomekop.webp',
    preview: 'Un jeune Ecaflip prêt à tout pour gagner le cœur de sa bien-aimée, une compétition truquée, deux ans de captivité et la naissance du chef des Bandits de Cania.',
    details: ['Lien associé à l’icône smartphone avec point blanc.']
  },
  {
    era: 'dofus',
    date: 'Âge des Dofus',
    title: 'Ogrest - Épisodes 1 à 8',
    href: '../histoire/ogrest-episodes-1-a-8',
    linkLabel: 'Fiche',
    type: 'Webtoon',
    linkType: 'webtoon',
    image: '../../assets/oeuvres/webtoons/ogrest-tome-1.webp',
    preview: 'Le premier contact d\'Ogrest avec un Dofus Primordial, l\'amour pour Dathura, et le début d\'une chute orchestrée par la Fratrie des Oubliés.',
    details: ['Lien associé à l’icône smartphone avec point blanc.']
  },
  {
    era: 'dofus',
    date: 'Âge des Dofus',
    title: 'DOFUS Arena — Jeu',
    type: 'Game',
    linkType: 'webtoon',
    href: '../histoire/dofus-arena',
    image: '../../assets/oeuvres/webtoons/dofus-arena.webp',
    linkLabel: 'Fiche',
    preview: "L'histoire des Démons des Heures, de l'Hormonde et des arènes intemporelles.",
    details: ['Fiche dédiée au jeu DOFUS Arena.']
  },
  {
    era: 'dofus',
    date: 'Âge des Dofus',
    title: 'DOFUS Arena — Manga',
    type: 'Manga',
    href: '../histoire/dofus-arena-manga',
    image: '../../assets/oeuvres/mangas/dofus-arena-manga-couverture.jpg',
    linkLabel: 'Fiche',
    preview: 'Pym part à la recherche de Wendy, enlevée par Minuit. Dans l’Hormonde, il devient entraîneur d’une équipe de gladiateurs.',
    details: ['Les quatre tomes : Minuit et des poussières, L’Heure des Démons, L’Hormonde et Les Blacklistés.'],
  },
  {
    era: 'dofus',
    date: 'Âge des Dofus',
    title: 'Krosmaga',
    type: 'Game',
    linkType: 'webtoon',
    href: '../histoire/krosmaga',
    image: '../../assets/oeuvres/krosmaga.webp',
    linkLabel: 'Fiche',
    preview: "Le jeu divin imaginé par Ecaflip où les dieux s'affrontent à travers les légendes du Krosmoz.",
    details: ['Fiche dédiée à Krosmaga.']
  },
  {
    era: 'dofus',
    date: 'Âge des Dofus',
    title: 'Dofus Monster - Zatoïshwan',
    href: '../histoire/dofus-monster-zatoishwan',
    linkLabel: 'Fiche',
    type: 'Webtoon',
    linkType: 'webtoon',
    image: '../../assets/oeuvres/webtoons/dofus-monster-zatoishwan.webp',
    preview: 'Dans l\'Hormonde, dimension intemporelle gouvernée par les Démons des Heures, des guerriers de toutes les époques s\'affrontent sans fin.',
    details: ['Lien associé à l’icône smartphone avec point blanc.']
  },
  {
    era: 'dofus',
    date: 'Âge des Dofus',
    title: 'Dofus Monster - Brumen Tinctorias',
    href: '../histoire/dofus-monster-brumen-tinctorias',
    linkLabel: 'Fiche',
    type: 'Webtoon',
    linkType: 'webtoon',
    image: '../../assets/oeuvres/dofus-monster-brumen-tinctorias.webp',
    preview: 'Brumen Tinctorias, guérisseur de génie, est prêt à tout pour ressusciter celle qu\'il aimait, quitte à devenir l\'un des criminels les plus recherchés des Landes de Sidimote.',
    details: ['Lien associé à l’icône smartphone avec point blanc.']
  },
  {
    era: 'dofus',
    date: 'Âge des Dofus',
    title: 'Dofus Pets',
    href: '../histoire/dofus-pets',
    linkLabel: 'Fiche',
    type: 'Game',
    linkType: 'game',
    image: '../../assets/oeuvres/dofus-pets.webp',
    preview: 'Le jeu mobile dédié aux familiers de l\'univers DOFUS, mêlant collection, élevage et combats dans des arènes colorées.\'univers DOFUS.',
    details: ['Lien associé à l’icône smartphone avec point blanc.']
  },
  {
    era: 'dofus',
    date: 'Âge des Dofus',
    title: 'Dofus Monster - Firefoux',
    href: '../histoire/dofus-monster-firefoux',
    linkLabel: 'Fiche',
    type: 'Webtoon',
    linkType: 'webtoon',
    image: '../../assets/oeuvres/webtoons/dofus-monster-firefoux.webp',
    preview: 'Deux frères manipulés par un père paranoïaque et un fantôme vengeur. Bob refuse de devenir l\'instrument d\'une guerre qu\'il n\'a pas choisie.',
    details: ['Lien associé à l’icône smartphone avec point blanc.']
  },
  {
    era: 'dofus',
    date: 'Âge des Dofus',
    title: 'Dofus - Manga',
    href: '../histoire/dofus-manga',
    linkLabel: 'Fiche',
    type: 'Manga',
    linkType: 'webtoon',
    preview: 'Arty, un jeune berger Féca qui ignore être un dragon né du Dofus Pourpre, est entraîné dans une guerre qui embrasera Bonta, Brâkmar et le panthéon.',
    details: ['Lien associé aux supports de lecture.']
  },
  {
    era: 'dofus',
    date: 'Âge des Dofus',
    title: 'La Bilbible DOFUS',
    type: 'Manga',
    href: '../histoire/la-bilbible-dofus',
    image: '../../assets/oeuvres/mangas/la-bilbible-dofus-couverture.jpg',
    linkLabel: 'Fiche',
    preview: 'Les coulisses du manga DOFUS et le récit inédit Il faut sauver Li Crounch, consacré à son voyage dans les méandres du temps.',
  },
  {
    era: 'dofus',
    date: 'Âge des Dofus',
    title: 'Dofus aux trésors de Kerubim',
    type: 'Série / film',
    href: '../histoire/dofus-aux-tresors-kerubim',
    image: '../../assets/oeuvres/dofus-aux-tresors-kerubim.webp',
    linkLabel: 'Fiche',
    preview: 'Kerubim Crépin, vieil Ecaflip installé à Astrub avec Joris, raconte ses souvenirs d\'aventures à travers les objets de sa boutique.',
    details: ['Fiche dédiée à Aux trésors de Kerubim.']
  },
  {
    era: 'dofus',
    date: 'Âge des Dofus',
    title: 'Dofus le film',
    type: 'Série / film',
    href: '../histoire/dofus-le-film',
    image: '../../assets/oeuvres/dofus-le-film.webp',
    linkLabel: 'Fiche',
    preview: 'L\'histoire de Joris et la découverte de ses véritables origines. Entre le Dofus Ébène, Julith, Jahash et la cité de Bonta.',
    details: ['Fiche dédiée à Dofus le film.']
  },
  {
    era: 'dofus',
    date: 'Soon',
    title: 'Welsh & Shedar',
    type: 'Soon',
    href: '../histoire/welsh-shedar',
    image: '../../assets/oeuvres/welsh-shedar.webp',
    linkLabel: 'Fiche',
    preview: 'Une prophétie ancienne, une reine tyrannique, un dragon noir et un jeune cuisinier lié au destin du Monde des Douze.',
    details: ['Fiche dédiée à Welsh & Shedar.', "Shedar Sheran Sharm, prince de Bonta et fils de Zabel, reçoit une vision de Dardondakal et poursuit Welsh aux côtés de Sipho grâce au Dofus Émeraude.", "Béchamel, surnommée Bécha, est une jeune marchande de Brassica et une amie fidèle de Welsh, prête à accompagner son voyage.", 'Welsh Sheran Sharm, élevé par Marmiton à Brassica, découvre à seize ans qu’il est l’héritier légitime de Bonta et doit retrouver le Dofus Ivoire.', 'Annette Sheran Sharm, reine de Bonta et Bellaphone, confie son fils Welsh à Joris avant de mourir après son époux Canelle.', 'Barak Zar, souverain Ouginak et demi-dieu, perd le Dofus Pourpre après son duel contre Zabel.', 'Mou est le chacha gourmand et facétieux qui accompagne Welsh depuis sa naissance.', 'Canelle Sheran Sharm, roi de Bonta et gardien du Dofus Ivoire, est le frère jumeau de Zabel, le mari d’Annette et le père de Welsh.', 'Zabel Sheran Sharm, la Reine Noire et gardienne du Dofus Ébène, poursuit ses conquêtes et cherche à empêcher la prophétie annonçant sa chute.', 'Marmiton, cuisinière Iop de Brassica, protège Welsh face au Dragon Noir Grougalorasalar, qui utilise son fils Sipho pour le traquer.']
  },
  {
    era: 'dofus',
    date: 'Âge des Dofus',
    title: 'Dofus',
    type: 'Game',
    href: '../histoire/dofus-mmo',
    linkLabel: 'Fiche',
    linkType: 'launcher',
    preview: "Le MMORPG DOFUS, point d'entrée majeur de l'Âge des Dofus.",
    details: ['Lien associé à l’icône game.'],
    major: true
  },
  {
    era: 'dofus',
    date: 'Âge des Dofus',
    title: 'La BD officielle du film DOFUS - Julith & Jahash 1/2',
    href: '../histoire/julith-jahash-bd',
    linkLabel: 'Fiche',
    type: 'Webtoon',
    linkType: 'webtoon',
    image: '../../assets/oeuvres/webtoons/dofus-bd-julith-jahash.webp',
    preview: 'Le MMORPG fondateur du Krosmoz, où des millions d\'aventuriers parcourent le Monde des Douze en quête des légendaires Dofus.',
    details: ['Lien associé à l’icône smartphone avec point blanc.']
  },
  {
    era: 'dofus',
    date: 'Âge des Dofus',
    title: 'Les Dessous de Dofus',
    type: 'Webtoon',
    href: '../histoire/les-dessous-de-dofus',
    image: '../../assets/oeuvres/webtoons/les-dessous-de-dofus.webp',
    linkLabel: 'Fiche',
    preview: 'Le quotidien des habitants de Bonta avant le retour de Julith : Jahash, Bakara, Khan Karkass, Joris et Kerubim dans des situations ordinaires et souvent humoristiques.',
    details: ['Fiche dédiée aux Dessous de Dofus.']
  },
  {
    era: 'dofus',
    date: 'Âge des Dofus',
    title: 'Dofus Monster - Moon',
    type: 'Webtoon',
    href: '../histoire/dofus-monster-moon',
    linkLabel: 'Fiche',
    linkType: 'webtoon',
    image: '../../assets/oeuvres/webtoons/dofus-monster-moon.webp',
    preview: 'Un jeune singe insouciant, un marteau magique volé, une prophétie absurde et la naissance involontaire du souverain de l\'île de Moon.',
    details: ['Lien associé à l’icône smartphone avec point blanc.']
  },
  {
    era: 'dofus',
    date: 'Âge des Dofus',
    title: 'Pandala',
    type: 'Webtoon',
    href: '../histoire/pandala',
    linkLabel: 'Fiche',
    image: '../../assets/oeuvres/webtoons/pandala.webp',
    preview: 'L’histoire de Pandhravan, jeune Pandawa marqué par la destruction de son village, sa quête de vengeance et son apprentissage auprès de Pandawasta puis Moon.',
    details: ['Fiche dédiée au webtoon Pandala.']
  },
  {
    era: 'dofus',
    date: 'Âge des Dofus',
    title: 'Dofus Monster - Wa Wabbit',
    type: 'Webtoon',
    href: '../histoire/dofus-monster-wa-wabbit',
    linkLabel: 'Fiche',
    linkType: 'webtoon',
    image: '../../assets/oeuvres/webtoons/dofus-monster-wa-wabbit.webp',
    preview: 'Bouwfe, un Wabbit ambitieux, détourne une prophétie pour prendre le pouvoir. Meurtre, trahison et tyrannie sur l\'île aux Wabbits.',
    details: ['Lien associé à l’icône smartphone avec point blanc.']
  },
  {
    era: 'dofus',
    date: 'Âge des Dofus',
    title: 'Dofus Monster - Koulosse',
    type: 'Webtoon',
    href: '../histoire/dofus-monster-koulosse',
    linkLabel: 'Fiche',
    linkType: 'webtoon',
    image: '../../assets/oeuvres/webtoons/dofus-monster-koulosse.webp',
    preview: 'Un mensonge devenu légende : un Koalak fusionné avec un Craqueleur donne naissance au gardien terrifiant de la Montagne des Koalaks.',
    details: ['Lien associé à l’icône smartphone avec point blanc.']
  },
  {
    era: 'dofus',
    date: 'Transition vers le Wakfu',
    title: 'Ogrest - Épisodes 9 à 24',
    href: '../histoire/ogrest-episodes-9-a-24',
    linkLabel: 'Fiche',
    type: 'Webtoon',
    linkType: 'webtoon',
    image: '../../assets/oeuvres/webtoons/ogrest-tome-2.webp',
    preview: 'La disparition de Dathura pousse Ogrest à quitter son île. Seul à Bonta, il découvre un monde qu\'il ne connaît pas.',
    details: ['Lien associé à l’icône smartphone avec point blanc.']
  },
  {
    era: 'dofus',
    date: 'Transition vers le Wakfu',
    title: 'One More Gate: A Wakfu Legend',
    type: 'Game',
    href: '../histoire/one-more-gate',
    image: '../../assets/oeuvres/one-more-gate-showcase.webp',
    linkLabel: 'Fiche',
    preview: 'Au cours de son existence, Oropo se retrouve prisonnier d’un monde inconnu, isolé de celui auquel il appartient et incapable de rejoindre Echo.',
    details: ['Fiche dédiée à One More Gate: A Wakfu Legend.'],
    major: true
  },
  {
    era: 'dofus',
    date: 'Transition vers le Wakfu',
    title: "Wakfu - Noximilien l'Horloger",
    type: 'Série / film',
    href: '../histoire/noximilien-horloger',
    image: '../../assets/oeuvres/noximilien-horloger.webp',
    linkLabel: 'Fiche',
    preview: "OAV consacré à la chute de Noximilien Colxen et à la naissance de Nox.",
    details: ["Fiche dédiée à Noximilien l'horloger."]
  },
  {
    era: 'dofus',
    date: 'Transition vers le Wakfu',
    title: 'Ogrest - Épisodes 25 à 35',
    href: '../histoire/ogrest-episodes-25-a-35',
    linkLabel: 'Fiche',
    type: 'Webtoon',
    linkType: 'webtoon',
    image: '../../assets/oeuvres/webtoons/ogrest-tome-3.webp',
    preview: 'Le tournoi de Frigost : Ogrest devient le champion de Ramona face à la Fratrie, sans comprendre qu\'il accomplit leur plan.',
    details: ['Lien associé à l’icône smartphone avec point blanc.']
  },

  {
    era: 'wakfu',
    date: 'Debut de l ère Wakfu',
    title: 'Ogrest - Épisodes 36 à 43',
    href: '../histoire/ogrest-episodes-36-a-43',
    linkLabel: 'Fiche',
    type: 'Webtoon',
    linkType: 'webtoon',
    image: '../../assets/oeuvres/webtoons/ogrest-tome-4.webp',
    preview: 'Après 123 ans dans la glace, Ogrest se réveille dans un monde qui le considère comme un monstre. Récupérant les Dofus un par un, il prépare sans le savoir le Chaos.',
    details: ['Lien associé à l’icône smartphone avec point blanc.']
  },
  {
    era: 'wakfu',
    date: 'Debut de l ère Wakfu',
    title: 'Ogrest - Épisodes 44 à 52',
    href: '../histoire/ogrest-episodes-44-a-52',
    linkLabel: 'Fiche',
    type: 'Webtoon',
    linkType: 'webtoon',
    image: '../../assets/oeuvres/webtoons/ogrest-tome-5.webp',
    preview: 'Les six Dofus Primordiaux sont réunis. Ogrest affronte les dieux, Dathura est perdue, et le Chaos qui redessinera le monde commence.',
    details: ['Même lien que Ogrest - Épisodes 36 à 43.']
  },
  {
    era: 'wakfu',
    date: 'Debut de l ère Wakfu',
    title: 'Le Corbeau Noir',
    type: 'Webtoon',
    href: '../histoire/corbeau-noir',
    image: '../../assets/oeuvres/webtoons/le-corbeau-noir.webp',
    linkLabel: 'Fiche',
    preview: 'Kabrok, aventurier vieillissant, voit sa vie basculer quand Korvus, le premier Corbeau Noir, réapparaît pour un ultime duel.',
    details: ['Fiche dédiée à Le Corbeau Noir.']
  },
  {
    era: 'wakfu',
    date: 'Debut de l ère Wakfu',
    title: 'Justice',
    type: 'Webtoon',
    href: '../histoire/justice',
    image: '../../assets/oeuvres/webtoons/justice.webp',
    linkLabel: 'Fiche',
    preview: 'Junior, fils du Chevalier Justice, cherche l\'attention d\'un père toujours absent, jusqu\'au jour où il doit lui sauver la vie.',
    details: ['Fiche dédiée à Justice.']
  },
  {
    era: 'wakfu',
    date: 'Ère du Wakfu',
    title: 'Wakfu',
    type: 'Game',
    href: '../histoire/wakfu-mmo',
    linkLabel: 'Fiche',
    linkType: 'launcher',
    preview: 'Le MMORPG qui prolonge l\'histoire de la série animée, dans un Monde des Douze marqué par le Chaos d\'Ogrest.',
    details: ['Lien associé à l’icône game.'],
    major: true
  },
  {
    era: 'wakfu',
    date: 'Ère du Wakfu',
    title: 'Remington',
    type: 'Webtoon',
    href: '../histoire/remington',
    image: '../../assets/oeuvres/webtoons/remington.webp',
    linkLabel: 'Fiche',
    preview: 'Remington et Grany Smisse, deux frères roublards, affrontent Ush Galesh et partent en quête d\'une malédiction.',
    details: ['Fiche dédiée à Remington.']
  },
  {
    era: 'wakfu',
    date: 'Ère du Wakfu',
    title: 'Maskemane',
    type: 'Webtoon',
    href: '../histoire/maskemane',
    image: '../../assets/oeuvres/webtoons/maskemane.webp',
    linkLabel: 'Fiche',
    preview: 'Le dernier survivant d\'un clan de Zobals massacrés, Maskemane protège trois masques sacrés face à Kouto Smisse.',
    details: ['Fiche dédiée à Maskemane.']
  },
  {
    era: 'wakfu',
    date: 'Ère du Wakfu',
    title: 'Ogrest la Legende',
    type: 'Série / film',
    href: '../histoire/ogrest-la-legende',
    image: '../../assets/oeuvres/ogrest-la-legende.webp',
    linkLabel: 'Fiche',
    preview: 'Alibert raconte à Yugo et Az les origines bouleversantes de l\'ogre dont les larmes changeront le monde à jamais.',
    details: ['Fiche dédiée à Ogrest la Légende.']
  },
  {
    era: 'wakfu',
    date: 'Ère du Wakfu',
    title: 'Wakfu - Saison 1',
    type: 'Série / film',
    href: '../histoire/wakfu-saison-1',
    image: '../../assets/oeuvres/wakfu-saison-1.webp',
    linkLabel: 'Fiche',
    preview: 'Yugo découvre ses pouvoirs d\'Eliatrope et forme la Confrérie du Tofu pour affronter Nox, un Xélor prêt à tout pour remonter le temps.',
    details: ['Fiche dédiée à la première saison de Wakfu.']
  },
  {
    era: 'wakfu',
    date: 'Ère du Wakfu',
    title: 'Wakfu les Gardiens',
    type: 'Game',
    href: '../histoire/wakfu-gardiens-1',
    linkLabel: 'Fiche',
    image: '../../assets/oeuvres/webtoons/wakfu-les-gardiens.webp',
    preview: 'Jeu d\'action se déroulant après la saison 1, où les joueurs protègent le Monde des Douze en incarnant des Gardiens.',
    details: ['Game. Aucun lien spécifique demande.']
  },
  {
    era: 'wakfu',
    date: 'Ère du Wakfu',
    title: 'Tangomango',
    type: 'Webtoon',
    href: '../histoire/tangomango',
    image: '../../assets/oeuvres/webtoons/tangomango.webp',
    linkLabel: 'Fiche',
    preview: 'Elaine et Encre Noire, deux rêveurs pirates, découvrent que leur épave renferme le secret d\'un Vovodoun.',
    details: ['Fiche dédiée à Tangomango.']
  },
  {
    era: 'wakfu',
    date: 'Ère du Wakfu',
    title: 'Mini Wakfu',
    type: 'Série / film',
    href: '../histoire/mini-wakfu',
    image: '../../assets/oeuvres/mini-wakfu-showcase.webp',
    linkLabel: 'Fiche',
    preview: 'Vingt-sept courtes aventures de la Confrérie du Tofu entre les grandes étapes du premier voyage de Yugo à travers le Monde des Douze.',
    details: ['Fiche dédiée à Mini Wakfu.']
  },
  {
    era: 'wakfu',
    date: 'Ère du Wakfu',
    title: 'Wakfu - Saison 2',
    type: 'Série / film',
    href: '../histoire/wakfu-saison-2',
    image: '../../assets/oeuvres/wakfu-saison-2.webp',
    linkLabel: 'Fiche',
    preview: 'Yugo rencontre Qilby et découvre les secrets enfouis des Eliatropes, entre mémoire absolue, dragons primitifs et trahisons.',
    details: ['Fiche dédiée à la deuxième saison de Wakfu.']
  },
  {
    era: 'wakfu',
    date: 'Ère du Wakfu',
    title: 'Wakfu - Manga',
    href: '../histoire/wakfu-manga',
    linkLabel: 'Fiche',
    type: 'Manga',
    linkType: 'webtoon',
    preview: 'Manga WAKFU ajouté dans la chronologie des œuvres.',
    details: ['Lien associé aux supports de lecture.']
  },
  {
    era: 'wakfu',
    date: 'OAV',
    title: 'Wakfu - Livre 1',
    type: 'Série / film',
    href: '../histoire/wakfu-oav-livre-1',
    image: '../../assets/oeuvres/wakfu-oav-livre-1.webp',
    linkLabel: 'Fiche',
    preview: 'Le Trône de Glace : Amalia doit épouser le Comte Harebourg pour sauver son peuple, tandis que Yugo affronte ses sentiments et la montée des eaux.',
    details: ['Fiche dédiée à Wakfu OAV Livre 1.']
  },
  {
    era: 'wakfu',
    date: 'OAV',
    title: 'Wakfu - Livre 2',
    type: 'Série / film',
    href: '../histoire/wakfu-oav-livre-2',
    image: '../../assets/oeuvres/wakfu-oav-livre-2-showcase.webp',
    linkLabel: 'Fiche',
    preview: 'Ush et la Dimension Ecaflip : la Confrérie du Tofu poursuit la quête des six Dofus Eliatropes dans les méandres du dieu du hasard.',
    details: ['Fiche dédiée à Wakfu OAV Livre 2.']
  },
  {
    era: 'wakfu',
    date: 'OAV',
    title: 'Wakfu - Livre 3',
    type: 'Série / film',
    href: '../histoire/wakfu-oav-livre-3',
    image: '../../assets/oeuvres/wakfu-oav-livre-3-showcase.webp',
    linkLabel: 'Fiche',
    preview: 'Le dénouement au Mont Zinit : l\'affrontement final contre Ogrest pour mettre fin au Chaos qui noie le Monde des Douze.',
    details: ['Fiche dédiée à Wakfu OAV Livre 3.']
  },
  {
    era: 'wakfu',
    date: 'Ère du Wakfu',
    title: 'Wakfu les Gardiens 2',
    type: 'Game',
    href: '../histoire/wakfu-gardiens-2',
    linkLabel: 'Fiche',
    image: '../../assets/oeuvres/webtoons/wakfu-les-gardiens-2.webp',
    preview: 'Suite du jeu d\'action placé après la saison 2, avec de nouveaux Gardiens et de nouvelles menaces à affronter.',
    details: ['Game. Aucun lien spécifique demande.']
  },
  {
    era: 'wakfu',
    date: 'Fin de l ère Wakfu',
    title: 'Wakfu - Saison 3',
    type: 'Série / film',
    href: '../histoire/wakfu-saison-3',
    image: '../../assets/oeuvres/wakfu-saison-3.webp',
    linkLabel: 'Fiche',
    preview: 'Yugo fait face à Oropo et à la Fratrie des Oubliés, une saison qui interroge le poids des héros, leurs erreurs et leurs choix.',
    details: ['Fiche dédiée à la troisième saison de Wakfu.'],
    major: true
  },
  {
    era: 'wakfu',
    date: 'Fin de l ère Wakfu',
    title: 'Wakfu - OAV Oropo',
    type: 'Série / film',
    href: '../histoire/wakfu-oav-oropo',
    image: '../../assets/oeuvres/wakfu-oav-oropo.webp',
    linkLabel: 'Fiche',
    preview: "OAV consacré à Oropo, à la Fratrie et à la bataille pour l'Eliacube.",
    details: ['Fiche dédiée à Wakfu OAV Oropo.']
  },
  {
    era: 'wakfu',
    date: 'Fin de l ère Wakfu',
    title: 'Wakfu - Saison 4',
    type: 'Série / film',
    href: '../histoire/wakfu-saison-4',
    image: '../../assets/oeuvres/wakfu-saison-4.webp',
    linkLabel: 'Fiche',
    preview: 'L\'Ingloriom est en ruines, les dieux ont disparu, et les Nécromes menacent de consumer tout le Wakfu du Monde des Douze.',
    details: ['Fiche dédiée à la quatrième saison de Wakfu.'],
    major: true
  },
  {
    era: 'wakfu',
    date: 'Fin de l ère Wakfu',
    title: 'Wakfu - Saison 5',
    type: 'Série / film',
    href: '../histoire/wakfu-saison-5',
    image: '../../assets/oeuvres/wakfu-saison-5.webp',
    linkLabel: 'Fiche',
    preview: 'Yugo, Amalia et la Confrérie du Tofu affrontent le Comte Harebourg dans une ultime épreuve au cœur du Royaume Sadida.',
    details: ['Fiche dédiée à la cinquième saison de Wakfu.'],
    major: true
  },
  {
    era: 'wakfu',
    date: 'Fin de l ère Wakfu',
    title: 'Wakfu - La Grande Vague',
    type: 'Webtoon',
    href: '../histoire/wakfu-la-grande-vague',
    linkLabel: 'Fiche',
    preview: 'Yugo et Amalia, désormais souverains, doivent faire face à Grougalorasalar et à la puissance démesurée des Dofus.',
    details: ['Fiche dédiée à Wakfu - La Grande Vague.'],
    major: true
  },
  {
    era: 'waven',
    date: 'Debut de l ère Waven',
    title: 'Waven',
    type: 'MMO',
    href: '../histoire/waven-jeu',
    image: '../../assets/oeuvres/waven-jeu.webp',
    linkLabel: 'Fiche',
    preview: 'Le RPG tactique WAVEN œuvre une nouvelle ère maritime du Monde des Douze.',
    details: ['Fiche dédiée au jeu Waven.'],
    major: true
  },
  {
    era: 'waven',
    date: 'Ère du Waven',
    title: 'Savara',
    type: 'Game',
    href: '../histoire/savara',
    image: '../../assets/oeuvres/savara-showcase.webp',
    linkLabel: 'Fiche',
    preview: "Jeu rogue-lite d'arènes orchestré par le Dieu Iop dans les profondeurs d'Iopabagar.",
    details: ['Fiche dédiée à Savara.'],
    major: true
  },
  {
    era: 'waven',
    date: 'Ère du Waven',
    title: 'Lance Dur',
    type: 'Série / film',
    href: '../histoire/lancedur',
    image: '../../assets/oeuvres/lancedur.webp',
    linkLabel: 'Fiche',
    preview: "L'ultime aventure de Lance Dur, vieux héros marqué par Ereboria.",
    details: ['Fiche dédiée à Lance Dur.'],
    major: true
  },
  {
    era: 'waven',
    date: 'Ère du Waven',
    title: 'Bestiale',
    type: 'Série / film',
    href: '../histoire/bestiale',
    image: '../../assets/oeuvres/bestiale.webp',
    linkLabel: 'Fiche',
    preview: "Yrehn protège l'Élante, joyau d'une île oubliée, face à la convoitise de Karn.",
    details: ['Fiche dédiée à Bestiale.'],
    major: true
  },
];

// Images de repli : les œuvres sans image récupèrent leur visuel showcase
// (comme dans l'ancienne vitrine) puis un fond d'ère en dernier recours.
const WORK_SHOWCASE_IMAGES = {
  'Ogrest - Épisodes 1 à 8': '../../assets/oeuvres/ogrest-episodes-1-8-showcase.webp',
  'Mini Wakfu': '../../assets/oeuvres/mini-wakfu-showcase.webp',
  'Dofus - Manga': '../../assets/oeuvres/dofus-manga-showcase.webp',
  'Wakfu - Manga': '../../assets/oeuvres/wakfu-manga-showcase.webp',
  'Wakfu - La Grande Vague': '../../assets/oeuvres/wakfu-grande-vague-showcase.webp',
  'One More Gate: A Wakfu Legend': '../../assets/oeuvres/one-more-gate-showcase.webp'
};
const WORK_SHOWCASE_BY_ENTRY = {
  'Dofus|Game': '../../assets/oeuvres/dofus-mmo-showcase.webp',
  'Wakfu|Game': '../../assets/oeuvres/wakfu-mmo-showcase.webp'
};
const WORK_ERA_BACKGROUNDS = {
  primitif: '../../assets/oeuvres/bg-primitive.webp',
  dofus: '../../assets/oeuvres/bg-dofus.webp',
  wakfu: '../../assets/oeuvres/bg-wakfu.webp',
  waven: '../../assets/oeuvres/bg-waven.webp'
};

works.forEach((work) => {
  if (work.image) return;
  work.image = WORK_SHOWCASE_BY_ENTRY[`${work.title}|${work.type}`]
    || WORK_SHOWCASE_IMAGES[work.title]
    || WORK_ERA_BACKGROUNDS[work.era]
    || '../../assets/oeuvres/oeuvres-hero-banner.webp';
});

// Slug unique par œuvre : sert au hub (pages/chronologies/oeuvre/<slug>).
// Basé sur la fiche histoire quand elle existe, sinon dérivé du titre (dédoublonné).
function slugifyWorkName(value) {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

const usedWorkSlugs = new Map();
works.forEach((work) => {
  const base = work.href
    ? String(work.href).split('/').pop().replace(/\.html$/i, '')
    : slugifyWorkName(work.title);
  const count = (usedWorkSlugs.get(base) || 0) + 1;
  usedWorkSlugs.set(base, count);
  work.slug = count === 1 ? base : `${base}-${count}`;
});

window.KROSMOZ_WORKS = works;

// Un recueil garde un seul hub dans Œuvres, même si ses récits traversent les ères.
const worksTimelineData = works.filter((work) => !work.timelinePlacements);
works.filter((work) => work.timelinePlacements).forEach((work) => {
  work.timelinePlacements.forEach(({ before, after, fragment, ...placement }) => {
    const anchor = worksTimelineData.findIndex((item) => item.slug === (before || after));
    if (anchor < 0) throw new Error(`Repère de chronologie introuvable : ${before || after}`);
    worksTimelineData.splice(anchor + (after ? 1 : 0), 0, {
      ...work,
      ...placement,
      href: `${work.href}#${fragment}`
    });
  });
});

function escapeHtml(value) {
  return window.KROSMOZ?.helpers?.escapeHtml?.(value) ?? String(value ?? '');
}

// Transforme linkType en URL finale pour éviter de recopier les mêmes liens.
function getWorkUrl(work) {
  if (work.href) {
    return work.href;
  }

  if (!work.linkType) {
    return '';
  }

  return LINK_TARGETS[work.linkType] || '';
}

function getLinkLabel(work) {
  if (work.linkLabel) {
    return work.linkLabel;
  }

  if (work.linkType === 'webtoon') {
    return 'Allskreen';
  }

  if (work.linkType === 'launcher') {
    return 'Ankama Launcher';
  }

  return '';
}

// Prépare les badges visibles sur chaque carte.
function renderMeta(work) {
  // Les badges restent visuels; le lien cliquable est porté par la carte entière dans buildTimeline().
  const url = getWorkUrl(work);
  const linkLabel = getLinkLabel(work);
  const linkClass = work.linkType ? escapeHtml(work.linkType) : 'internal';
  const link = url ? `<span class="work-pill link-target ${linkClass}">${escapeHtml(linkLabel)}</span>` : '<span class="work-pill no-link">Sans lien</span>';

  return `
    <div class="work-meta">
      <span class="work-pill">${escapeHtml(work.type)}</span>
      ${link}
    </div>
  `;
}

const worksTimeline = document.getElementById('works-timeline');

if (worksTimeline) {
  const scriptAssetPath = '/scripts/chronologie-oeuvres' + '.js';
  const cropsAssetPath = '/data/oeuvres/works-crops' + '.js';

  window.KROSMOZ.timelineEngine({
    containerId: 'works-timeline',
    layout: 'horizontal-scroll',
    // Fond FIXE de la transition cascade (l'image sera fournie par l'utilisateur).
    cascadeBg: '../../assets/chronologie/cascade-bg.webp',
    horizontalHeader: {
      kicker: '',
      title: 'Chronologies',
      description: '',
      tiles: [
        {
          href: '/pages/chronologies/chronologie-historique',
          aria: 'Ouvrir la chronologie historique',
          label: 'Univers Krosmoz',
          title: 'Histoire',
          image: '../../assets/histoire/illustrations/age-primitif-illu.webp'
        },
        {
          href: '/pages/chronologies/chronologie-oeuvres',
          aria: 'Ouvrir la chronologie des œuvres',
          label: 'Animation · Jeux · Webtoon',
          title: 'Œuvres',
          image: '../../assets/oeuvres/oeuvres-hero-banner.webp'
        }
      ]
    },
    data: worksTimelineData,
    renderCard: (work, index, { escapeHtml, layout }) => {
      const url = getWorkUrl(work);
      const isInternalCard = Boolean(work.href);
      const ERA_LABELS = {
        primitif: 'Ère Primitive',
        dofus: 'Âge des Dofus',
        wakfu: 'Ère du Wakfu',
        waven: 'Ère du Waven'
      };
      const eraLabel = ERA_LABELS[work.era] || work.era;

      // Mode frise à cartes images (.krosmoz-timeline).
      if (layout === 'horizontal-scroll') {
        const innerHtml = `
          <span class="timeline-era">${escapeHtml(eraLabel)}${work.showDate ? ` · ${escapeHtml(work.date)}` : ''}</span>
          <h3>${escapeHtml(work.title)}</h3>
          <p>${escapeHtml(work.preview)}</p>`;

        if (url) {
          return {
            html: `<div class="timeline-content">${innerHtml}</div>`,
            href: url,
            ariaLabel: `Ouvrir la fiche : ${work.title}`,
            external: !isInternalCard
          };
        }

        return { html: `<div class="timeline-content">${innerHtml}</div>` };
      }

      // Mode vertical classique (frise gauche/droite).
      const contentTag = url ? 'a' : 'div';
      const contentAttrs = url ? ` href="${url}"${isInternalCard ? ` aria-label="Ouvrir la fiche : ${escapeHtml(work.title)}"` : ' target="_blank" rel="noopener noreferrer"'}` : '';
      const mediaHtml = isInternalCard && work.image ? `
        <div class="event-history-media" aria-hidden="true">
          <img src="${escapeHtml(work.image)}" alt="" loading="lazy" decoding="async">
        </div>` : '';
      const metaHtml = isInternalCard ? '' : renderMeta(work);
      const previewHtml = isInternalCard ? `<div class="event-preview">${escapeHtml(work.preview)}</div>` : '';
      const detailsHtml = isInternalCard && Array.isArray(work.details) ? `
        <div class="event-expanded">
          <ul>${work.details.map(detail => `<li>${escapeHtml(detail)}</li>`).join('')}</ul>
        </div>` : '';
      const contentHtml = `
        ${mediaHtml}
        <div class="event-date">${escapeHtml(work.date)}</div>
        <div class="event-title">${escapeHtml(work.title)}</div>
        ${metaHtml}
        ${previewHtml}
        ${detailsHtml}
      `;

      const contentClass = `event-content${isInternalCard ? ' has-history-link' : url ? ' direct-link' : ' static-open'}`;

      return {
        html: `
          <${contentTag} class="${contentClass}"${contentAttrs}>${contentHtml}</${contentTag}>`
      };
    }
  });
}

// ─── Cadrage responsive des visuels (copié de l'index Œuvres) ───
// Les fiches de la frise chronologique utilisent les mêmes données de
// cadrage que l'index Œuvres pour un rendu visuel cohérent.
(function applyTimelineCrops() {
  let resizeFrame = 0;
  let cropScriptRequested = false;

  function getCropData(work) {
    const store = window.KROSMOZ_WORK_CROPS;
    return store && store.works ? store.works[work.slug] : null;
  }

  function pickTier(cropEntry) {
    if (!cropEntry) return null;
    const w = window.innerWidth;
    if (w <= 720) return cropEntry.mobile || cropEntry.default || null;
    if (w <= 900) return cropEntry.tablet || cropEntry.default || null;
    if (w <= 1599) return cropEntry.desktop || cropEntry.default || null;
    return cropEntry.wide || cropEntry.default || null;
  }

  function computeVars(crop) {
    const x = Number.isFinite(Number(crop.x)) ? Number(crop.x) : 50;
    const y = Number.isFinite(Number(crop.y)) ? Number(crop.y) : 50;
    const scale = Number.isFinite(Number(crop.scale)) ? Number(crop.scale) : 1;
    const safeY = Math.max(0, Math.min(100, y));
    const minScaleForY = 1 + (Math.abs(safeY - 50) / 50) * 0.30;
    const safeScale = Math.max(minScaleForY, Math.max(1, Math.min(1.3, scale)));
    return { x: Math.max(0, Math.min(100, x)), y: safeY, scale: safeScale, panY: (50 - safeY) * (safeScale - 1) };
  }

  function applyCrop(card, work) {
    const entry = getCropData(work);
    if (!entry) return;
    const crop = pickTier(entry);
    if (!crop) return;
    const v = computeVars(crop);
    card.style.setProperty('--tl-crop-x', v.x + '%');
    card.style.setProperty('--tl-crop-y', v.y + '%');
    card.style.setProperty('--tl-crop-scale', String(v.scale));
    card.style.setProperty('--tl-crop-pan-y', v.panY + '%');
  }

  function applyAll() {
    var tl = document.getElementById('works-timeline');
    if (!tl) return;
    if (!window.KROSMOZ_WORK_CROPS || !window.KROSMOZ_WORK_CROPS.works) return;
    tl.querySelectorAll('.timeline-card').forEach((card) => {
      const img = card.querySelector('img[src]');
      if (!img) return;
      const src = img.getAttribute('src') || '';
      const work = works.find((w) => w.image && src.includes(w.image.split('/').pop()));
      if (work) applyCrop(card, work);
    });
  }

  function requestApplyAll() {
    if (resizeFrame) return;
    resizeFrame = window.requestAnimationFrame(() => {
      resizeFrame = 0;
      applyAll();
    });
  }

  function ensureCropDataScript() {
    if (cropScriptRequested || (window.KROSMOZ_WORK_CROPS && window.KROSMOZ_WORK_CROPS.works)) {
      return;
    }

    if (document.querySelector('script[src*="works-crops.js"]')) {
      cropScriptRequested = true;
      return;
    }

    const currentScript = Array.from(document.scripts).find((script) => (
      script.src && script.src.includes(scriptAssetPath)
    ));
    let src = '../../data/oeuvres/works-crops' + '.js?v=20260824-crops-autoload';

    if (currentScript && currentScript.src) {
      try {
        const url = new URL(currentScript.src);
        url.pathname = url.pathname.replace(scriptAssetPath, cropsAssetPath);
        url.search = '?v=20260824-crops-autoload';
        src = url.href;
      } catch (err) {
        /* URL relative ou environnement restreint : on garde le chemin local. */
      }
    }

    const script = document.createElement('script');
    script.src = src;
    script.defer = true;
    document.head.appendChild(script);
    cropScriptRequested = true;
  }

  function applyWhenCropDataIsReady() {
    if (window.KROSMOZ_WORK_CROPS && window.KROSMOZ_WORK_CROPS.works) {
      requestApplyAll();
      return;
    }

    window.addEventListener('krosmoz:work-crops-ready', requestApplyAll, { once: true });
    ensureCropDataScript();
  }

  // Appliquer au premier rendu, puis à chaque reconstruction de la frise
  // (recherche, filtre, bascule de mode).
  applyWhenCropDataIsReady();
  document.addEventListener('krosmoz:timeline-rendered', (e) => {
    if (e.detail && e.detail.containerId === 'works-timeline') {
      applyWhenCropDataIsReady();
    }
  });

  window.addEventListener('resize', requestApplyAll);
  window.addEventListener('load', requestApplyAll);
}());
