/*
  Site développé par phomsay pour zaki.
  Contact Discord : @phomsay671.
  Dev web : phomsay. Admin : sauci.
  Recherche et édition : Zaki & B.
*/

/*
  Chronologie principale du Krosmoz.
  Les événements vivent ici: le HTML garde seulement les conteneurs et les filtres.
  La frise (sections d'ère, filtres, fond au scroll) est construite par
  scripts/timeline-engine.js, chargé avant ce fichier.
*/

// Base de données locale de la chronologie.
// Chaque entrée décrit une carte/événement affiché dans la timeline.
// Données principales utilisées pour construire la frise.
const events = [
  // ─── ÈRE PRIMITIVE ───
  {
    era: "primitif",
    date: "Origines",
    title: "Naissance du Krosmoz",
    preview: "La Grande Déesse Éliatrope et le Grand Dragon créent le Krosmoz lors de leur première danse.",
    details: ["La Grande Déesse Éliatrope et le Grand Dragon créent le Krosmoz lors de leur première danse.", "Thanatena et Prysmaradoth organisent les plans : Externam, Incarnam, etc.", "Les Dix Dieux s'installent sur l'Inglorium.", "Lors de leur seconde danse naissent les six premiers Éliatropes et leurs Dragons jumeaux."],
    major: true
  },
  {
    era: "primitif",
    date: "−11 000 à −10 000",
    title: "Naissance des Éliatropes & Déclin",
    preview: "800 ans de paix avec les Méchasmes, puis Orgonax confie l'Éliacube à Qilby — le début de la tragédie.",
    details: ["Les Éliatropes vivent 800 ans en paix avec les Méchasmes.", "Qilby est jugé digne par Orgonax et se voit confier l'Éliacube (cœur d'Orgonax) → guerre.", "Exode à bord du Zinit, fondation d'une colonie sur le futur Monde des Dix.", "Qilby trahit à nouveau : il est vaincu, mutilé par Phaéris, puis enfermé dans la Dimension Blanche par Yugo et Adamaï qui se sacrifient.", "Nora annihile la vie sur la planète avec l'aide de la Déesse Éliatrope."],
    major: true
  },
  {
    era: "primitif",
    date: "−10 000 à −8 000",
    title: "Naissance du Nécromonde",
    preview: "Toross Mordal réunit les six Dofus de son monde, le détruit et provoque la naissance des Nécromes.",
    details: [
      "Les dieux tentent d'amener la vie sur une planète.",
      "Toross Mordal, plus grand héros de cette planète, réunit les six Dofus et détruit son monde à force de les utiliser.",
      "Les survivants se transforment en Nécromes assoiffés de Wakfu et détruisent la vie qui régnait encore sur le monde.",
      "Ce monde devient le Nécromonde.",
      "Les dieux emprisonnent le Grand Dragon dans l'Inglorium en le scellant.",
      "La Grande Déesse Éliatrope est découverte par les dix dieux lorsqu'elle sauve ses enfants des Méchasmes.",
      "Les dieux la bannissent dans le Nécromonde pour tenter de sauver leurs fidèles."
    ],
    major: true
  },

  {
    era: "primitif",
    date: "−8 000",
    title: "Renaissance du Monde",
    preview: "Osamodas découvre la planète vidée. Les Trois Dragons réinsufflent la vie.",
    details: ["Osamodas découvre la planète vidée.", "Les Trois Dragons réinsufflent la vie.", "Les Dieux créent le Monde des Dix.", "Les Dieux donnent naissance aux Dragons Primordiaux.", "Pacte Dieux/Démons — Rushu annihile les démons et devient Roi des Shushus."],
    major: false
  },
  {
    era: "primitif",
    date: "−7 500 à −352",
    title: "Ère Mythique — Peuplement & Légendes",
    preview: "Le monde est peuplé depuis Incarnam. Arthodan défie les Dieux, Goultard naît, les Forgelances apparaissent.",
    details: ["−7 500 : Le monde est peuplé par les âmes d'Incarnam.", "~−1 500 : Arthodan défie les Dieux → malédiction des Valoniens, naissance des Valkyrs, légende de la lance Heïmer.", "−1 111 : Naissance de Goultard.", "−600 : Vision de l'Éliocalypse → naissance des premiers Forgelances.", "−352 : Intrigues divines, dragons et œufs majeurs (Crocabulia, Grozilla, Grasmera…)."],
    major: false
  },
  // ─── ÂGE DES DOFUS ───
  {
    era: "dofus",
    date: "Âge 0",
    title: "Création du Temps — L'Horloge Divine",
    preview: "Xélor crée l'Horloge Divine basée sur les pulsations des Dofus. Début de l'Âge des Dofus.",
    details: ["Xélor crée l'Horloge Divine basée sur les pulsations des Dofus.", "Xélor instaure les Protecteurs des Mois (Djaul imposé par Rushu).", "Fondation des Gardiens des Dofus Primordiaux."],
    major: true
  },
  {
    era: "dofus",
    date: "An 10 – 26",
    title: "Manigances de Djaul",
    preview: "Djaul manipule Aguabrial, un hiver éternel s'abat et Goultard devient Dark Vlad.",
    details: ["Djaul manipule Aguabrial → naissance d'un nouveau Dofus Turquoise et de Bolgrot.", "Hiver éternel, mort de Solar, ascension de Sacrieur → le Monde des Dix devient Monde des Onze.", "Ereziah crée les Multimen à partir des Dofus (Skale, Lumino, Ombre…).", "Rushu rompt le Pacte : invasion démoniaque.", "Goultard devient Dark Vlad.", "Fondation de Brâkmar (Djaul) puis de Bonta (Jiva).", "Première Aurore Pourpre : guerre Bonta vs Brâkmar."],
    major: false
  },
  {
    era: "dofus",
    date: "An 130 – 400",
    title: "Grandes Guerres & Âge des Héros",
    preview: "Bolgrot est tué, les six Dofus Primordiaux retrouvés. Hyrkul devient liche.",
    details: ["Bolgrot est tué, les six Dofus Primordiaux sont retrouvés.", "Hyrkul devient liche.", "Ruine des Cités → période du « Gel des Cités ».", "Création de Srambad par Sram.", "Crail affronte Dark Vlad et garde le Dofus Pourpre.", "Kérubim Crépin, Julith et Jahash Jurgen : drame du Dofus Ébène.", "Joris devient gardien des Dofus Ivoire et Ébène après avoir sauvé Bonta."],
    major: false
  },
  {
    era: "dofus",
    date: "An 500 – 567",
    title: "Royaumes & Désastres",
    preview: "Invasions démoniaques, Frigost maudite d'un hiver éternel par Djaul.",
    details: ["Invasions démoniaques (Uk'Not'Allag).", "Allister devient roi d'Amakna.", "Sur Frigost : Nileza et le Comte Harebourg créent la Clepsydre (Dofus des Glaces).", "Djaul maudit Frigost d'un hiver éternel.", "Léorictus sombre dans la folie et meurt avec le Dofus Ivoire (récupéré ensuite)."],
    major: false
  },
  {
    era: "dofus",
    date: "An 626 – 634",
    title: "Naissance d'Ogrest",
    preview: "Ogrest découvre les Dofus, mute à leur contact. Les Dofus Primordiaux disparaissent.",
    details: ["Naissance d'Ogrest.", "Il découvre les Dofus, mute à leur contact.", "Disparition des Dofus Primordiaux.", "Début du MMORPG DOFUS."],
    major: true
  },
  {
    era: "dofus",
    date: "An 644",
    title: "Portails vers Enutrosor",
    preview: "Les voyageurs dimensionnels ouvrent des portails vers Enutrosor.",
    details: ["Les voyageurs dimensionnels ouvrent des portails vers Enutrosor."],
    major: false
  },
  {
    era: "dofus",
    date: "An 650 – 711",
    title: "Frigost & Fratrie des Oubliés",
    preview: "Ogrest s'empare du Dofus des Glaces. Les Steamers découvrent la Stasis.",
    details: ["Nouveaux Forgelances face aux premiers signes de l'Éliocalypse.", "Lupa, Kali et Ogrest traquent Dathura.", "An 655 : Découverte d'Osavora par les voyageurs dimensionnels.", "Ogrest s'empare du Dofus des Glaces et reste piégé 123 ans avec Dathura et Harebourg.", "Les Steamers découvrent la Stasis.", "Oropo scellé la Tour Minérale hors du temps."],
    major: false
  },
  {
    era: "dofus",
    date: "An 750 – 789",
    title: "Chaos d'Ogrest",
    preview: "Ogrest réunit les six Dofus Primordiaux, affronte les Dieux, trahi par Dathura — il pleure au sommet du Mont Zinit.",
    details: ["Naissance de Noximilien, qui trouve l'Éliacube et sombre dans la folie.", "Ogrest réunit les six Dofus Primordiaux.", "Il affronte les Dieux et est trahi par Dathura.", "Fou de chagrin, Ogrest pleure au sommet du Mont Zinit."],
    major: true
  },
  // ─── ÈRE DU WAKFU ───
  {
    era: "wakfu",
    date: "An 789",
    title: "Début de l'Ère du Wakfu",
    preview: "Le cataclysme d'Ogrest ravage le monde. Fin de l'Âge des Dofus.",
    details: ["Ogrest provoque un cataclysme mondial → fin de l'Âge des Dofus, début de l'Ère du Wakfu.", "Mort du roi Allister.", "Naissance des Cinq Factions (Culte d'Ogrest, Sœurs de Dathura…).", "Nox perd sa famille et devient le Xélor fou."],
    major: true
  },
  {
    era: "wakfu",
    date: "An 790 – 832",
    title: "Reconstruction du Monde",
    preview: "Sadida et Osamodas relancent vie végétale et animale. Reformation des 4 Nations.",
    details: ["Sadida et Osamodas relancent la vie végétale et animale.", "Don des Havre-Sacs par Énutrof.", "Reformation des 4 Nations + Astrub.", "Les Dieux se retirent partiellement.", "Apparition des Membres de Clan (protection des écosystèmes).", "Guerre des Steamers.", "Sram verrouille Srambad."],
    major: false
  },
  {
    era: "wakfu",
    date: "An 965 – 969",
    title: "Retour des Éliatropes & Confrérie du Tofu",
    preview: "Yugo et Adamaï renaissent. Naissance d'Évangelyne, Tristepin, Amalia.",
    details: ["Naissance d'Évangelyne, Tristepin (réincarnation du Iop), Amalia…", "Éclosion du Dofus Éliatrope de Yugo et Adamaï, ils renaissent.", "Grougaloragran confie Yugo à Alibert.", "Début du MMO Wakfu (an 969)."],
    major: true
  },
  {
    era: "wakfu",
    date: "An 970 – 974",
    title: "Mont Zinit & Dimensions",
    preview: "Exploration des Dimensions Divines. Ogrest apaisé. La Fratrie des Oubliés révélée.",
    details: ["Libération du Comte Harebourg.", "Exploration des Dimensions Divines (Srambad, Enutrosor, Xélorium…).", "Ogrest est affronté et apaisé temporairement.", "Révélation de la Fratrie des Oubliés.", "Ullu démasqué (conscience piégée du Vaisseau Éliatrope).", "Découverte du Vaisseau Zinit."],
    major: false
  },
  {
    era: "wakfu",
    date: "An 977",
    title: "Un Jour Sans Fin",
    preview: "Le Héros et Pandora empêchent l'Éliocalypse. Boucle temporelle créée grâce au Dofus Turquoise.",
    details: ["Le Héros et Pandora empêchent l'Éliocalypse.", "Création d'une boucle temporelle grâce au Dofus Turquoise.", "Projet Méthée accompli → arrêt du temps."],
    major: false
  },
  {
    era: "wakfu",
    date: "An 981 – 982",
    title: "Saisons 1 & 2 de Wakfu",
    preview: "Défaite de Nox, libération de Qilby, invasion de Rushu déjouée.",
    details: ["Formation de la Confrérie du Tofu.", "Défaite de Nox au Royaume Sadida (mort de Tristepin, retour via Rubilax).", "Libération de Qilby, voyage à Emrub.", "Invasion de Rushu déjouée.", "Qilby enfermé à nouveau dans la Dimension Blanche."],
    major: true
  },
  {
    era: "wakfu",
    date: "An 988",
    title: "OAV Wakfu — Yugo Dieu",
    preview: "Yugo utilise les 6 Dofus Éliatropes et devient dieu temporaire. Création des Éliotropes.",
    details: ["Nouvelle montée des eaux.", "Les 6 Dofus Éliatropes sont dispersés.", "Alliance forcée avec Harebourg (gelé ensuite).", "Yugo utilise les 6 Dofus → devient dieu temporaire.", "Création des Éliotropes.", "Mont Zinit expulsé dans l'espace puis dans la Shukrute.", "Ogrest retrouve forme humaine.", "Adamaï rejoint la Fratrie et vole les Dofus."],
    major: true
  },
  {
    era: "wakfu",
    date: "An 990",
    title: "Saison 3 — Guerre contre la Fratrie",
    preview: "Révélation du plan d'Oropo : détruire l'Inglorium. L'Éliabombe explose dans la dimension d'Oropo.",
    details: ["Guerre contre la Fratrie des Oubliés.", "Révélation : plan d'Oropo = détruire l'Inglorium.", "Création de l'Éliabombe (Éliacube + Dofus).", "Explosion dans la dimension d'Oropo : Oropo, Dame Echo et Harebourg meurent.", "La Confrérie et la Fratrie se retrouvent dans l'Inglorium."],
    major: true
  },
  {
    era: "wakfu",
    date: "Entre les saisons 3 et 4",
    title: "Retour de la Grande Déesse Éliatrope",
    preview: "Efrim se sacrifie, la Grande Déesse délivre le Grand Dragon et établit son temple sur l'Inglorium.",
    details: [
      "Efrim se sacrifie pour sauver sa mère, la Déesse Éliatrope, mais succombe et devient un Nécrome. Nora s'enfuit avec sa mère.",
      "Elles rejoignent l'Inglorium. La Déesse Éliatrope prend sa vengeance en délivrant le Grand Dragon, qui détruit l'Inglorium.",
      "Les dieux s'enfuient et laissent seule la Grande Déesse établir son temple sur l'Inglorium.",
      "Lokus le Méchasme s'installe devant ce temple.",
      "La Déesse Éliatrope réunit ses enfants au sein du temple éliatrope et ramène Qilby de la Dimension Blanche."
    ],
    major: true
  },

  {
    era: "wakfu",
    date: "An 990",
    title: "Saison 4 — L'Invasion des Nécromes",
    preview: "Toross Mordal lance l'invasion des Nécromes, Qilby se sacrifie, Yugo évolue en adulte — et Yugo épouse Amalia.",
    details: [
      "Toross Mordal, chef des Nécromes, retrouve la Déesse Éliatrope pour s'emparer de son Wakfu.",
      "Yugo est capturé et son Wakfu aspiré, forçant son évolution en adulte.",
      "Lokus reconnaît la valeur de Qilby et lui offre son cœur de Méchasme.",
      "Qilby se sacrifie pour sauver Yugo et lui lègue le cœur de Méchasme ainsi que les Dofus Éliatropes.",
      "Invasion des Nécromes sur le monde — la Déesse Éliatrope s'enfuit dans le Krosmoz.",
      "Yugo et la Confrérie du Tofu endiguent les Nécromes dans leur monde.",
      "Yugo et Amalia se marient."
    ],
    major: true
  },
  {
    era: "wakfu",
    date: "An 990",
    title: "Saison 5 — La Revanche du Comte Harebourg",
    preview: "Le Comte Harebourg fusionne avec l'Éliacube. L'île mystérieuse d'Odessa se dévoile.",
    details: [
      "Le Comte Harebourg fusionne avec l'Éliacube.",
      "L'île d'Odessa se dévoile…"
    ],
    major: true
  },
  {
    era: "wakfu",
    date: "An 990",
    title: "Wakfu — La Grande Vague",
    preview: "Grougalorasalar pose un ultimatum à Yugo. La Source, lieu de terraformation du monde, se dévoile.",
    details: [
      "Grougalorasalar pose un ultimatum à Yugo, il dispose des 6 Dofus Primordiaux.",
      "La Source, lieu de terraformation du monde, se dévoile.",
      "La Source est l'endroit où les 6 Dofus Primordiaux ont été posés sur le Monde des Dix.",
      "Yugo et Amalia déclarent le Royaume Sadida indépendant."
    ],
    major: true
  },
  // ─── ÈRE DU WAVEN ───
  {
    era: "waven",
    date: "An 1005",
    title: "Évènements du MMO Waven",
    preview: "Les dieux ont perdu leurs pouvoirs et se cachent sur le Monde des Douze. Une mystérieuse entité les traque.",
    details: [
      "Les dieux ont perdu leurs pouvoirs et se retrouvent à se cacher sur le Monde des Douze.",
      "Une mystérieuse entité les traque et récupère leurs pouvoirs."
    ],
    major: true
  },
  {
    era: "waven",
    date: "An 1023",
    title: "Lancedur — Fin de la Malédiction",
    preview: "Dernière aventure du Comte Lancedur qui mettra fin à la longue malédiction du Ciré Momore.",
    details: [
      "Dernière aventure du Comte Lancedur qui mettra fin à la longue malédiction du Ciré Momore."
    ],
    major: true
  },
  {
    era: "waven",
    date: "Après Lancedur",
    title: "Bestiale : Yrehn et l'élante",
    preview: "Yrehn protège l'élante, héritage sacré de Coqueline, tandis que Nimoda cherche à sauver son fils grâce à lui.",
    details: [
      "Coqueline aurait bâti un temple sur l'île d'Yrehn pour protéger les animaux et leur joyau, l'élante.",
      "Yrehn défend l'élante face à sa sœur Nimoda, qui veut exploiter ses propriétés curatives par technomagie pour sauver son fils.",
      "Nimoda missionne le célèbre Karn pour capturer l'élante.",
      "Coqueline intervient sous forme divine et lie le bébé de l'élante au fils de Nimoda, le guérissant.",
      "Le comté d'Yrehn est rétabli dans le royaume Osamodas, où les deux sœurs règnent ensemble."
    ],
    major: true
  },
  {
    era: "waven",
    date: "Ère du Waven",
    title: "L'Ère de la Piraterie",
    preview: "Les mers recouvrent l'ancien monde, les ruines affleurent sous les vagues et les survivants réinventent leur avenir par l'exploration.",
    details: [
      "Des siècles après le Chaos d'Ogrest, les océans ont englouti une immense partie des terres connues.",
      "Une nouvelle ère de piraterie, d'exploration et de survie s'impose aux habitants du Monde des Douze.",
      "La Stropia sillonne les mers avec son équipage au cœur de ruines englouties, de conflits maritimes et de phénomènes magiques instables."
    ],
    major: true
  },
  {
    era: "waven",
    title: "Coming Soon…",
    preview: "La suite des chroniques du Krosmoz n'a pas encore été écrite.",
    details: [
      "La suite des chroniques du Krosmoz n'a pas encore été écrite…"
    ],
    major: false
  }
];

// Cartes « fiche Histoire » liées à certains événements de la frise.
const historyCards = [
  {
    match: title => title.includes('krosmoz'),
    href: '../histoire/histoire-origines',
    image: '../../assets/histoire/illustrations/age-primitif-illu.webp',
    alt: "Illustration de l'Age primitif"
  },
  {
    match: title => title.includes('nécromonde'),
    href: '../histoire/histoire-necromonde',
    image: '../../assets/regions/necromonde/necromonde.webp',
    alt: 'Paysage du Nécromonde'
  },
  {
    match: title => title.includes('horloge divine'),
    href: '../histoire/histoire-age-des-dofus',
    image: '../../assets/histoire/illustrations/dofus-illu.webp',
    alt: "Illustration de l'Age des Dofus"
  },
  {
    match: title => title.includes('djaul'),
    href: '../histoire/histoire-aurore-pourpre',
    image: '../../assets/histoire/illustrations/aurore-pourpre.webp',
    alt: "Affrontement de l'Aurore Pourpre"
  },
  {
    match: title => title.includes("chaos d'ogrest"),
    href: '../histoire/histoire-chaos-ogrest',
    image: '../../assets/personnages/OGREST.webp',
    alt: "Le Mont Zinit, lieu du Chaos d'Ogrest"
  },
  {
    match: title => title.includes("debut de l'ère du wakfu"),
    href: '../histoire/histoire-ere-du-wakfu',
    image: '../../assets/histoire/illustrations/wakfu-illu.webp',
    alt: "Illustration de l'Ere du Wakfu"
  },
  {
    match: title => title.includes('grande vague'),
    href: '../histoire/histoire-la-source',
    image: '../../assets/histoire/illustrations/la-source.webp',
    alt: 'La Source'
  },
  {
    match: title => title.includes('waven') && title.includes('mmo'),
    href: '../histoire/histoire-ere-du-waven',
    image: '../../assets/histoire/illustrations/waven-illu.webp',
    alt: "Illustration de l'Ere du Waven"
  },
  {
    match: title => title.includes('piraterie'),
    href: '../histoire/histoire-ere-piraterie',
    image: '../../assets/histoire/illustrations/ere-piraterie.webp',
    alt: "Illustration de l'Ere de la Piraterie"
  }
];

function getHistoryCard(event) {
  const title = normalizeText(event.title);
  return historyCards.find(card => card.match(title)) || null;
}

function normalizeText(value) {
  return window.KROSMOZ?.helpers?.normalize?.(value) ?? String(value ?? '');
}

// Ouvre ou ferme les détails d'un événement dans la vue multi-cartes.
function toggleExp(id) {
  const el = document.getElementById(id);
  el.classList.toggle('open');
}

/*
  Mapping titre → image pour la frise horizontale.
  Les images proviennent des fiches Histoire (historyCards) ou des fonds d'ère.
*/
const EVENT_IMAGES = {
  'Naissance du Krosmoz': '../../assets/histoire/illustrations/age-primitif-illu.webp',
  'Naissance des Éliatropes & Déclin': '../../assets/histoire/illustrations/age-primitif-illu.webp',
  'Naissance du Nécromonde': '../../assets/regions/necromonde/necromonde.webp',
  'Renaissance du Monde': '../../assets/histoire/illustrations/age-primitif-illu.webp',
  'Ère Mythique — Peuplement & Légendes': '../../assets/histoire/illustrations/age-primitif-illu.webp',
  "Création du Temps — L'Horloge Divine": '../../assets/histoire/illustrations/dofus-illu.webp',
  'Manigances de Djaul': '../../assets/histoire/illustrations/aurore-pourpre.webp',
  'Grandes Guerres & Âge des Héros': '../../assets/histoire/illustrations/dofus-illu.webp',
  'Royaumes & Désastres': '../../assets/histoire/illustrations/dofus-illu.webp',
  "Naissance d'Ogrest": '../../assets/personnages/OGREST.webp',
  'Portails vers Enutrosor': '../../assets/histoire/illustrations/dofus-illu.webp',
  'Frigost & Fratrie des Oubliés': '../../assets/histoire/illustrations/dofus-illu.webp',
  "Chaos d'Ogrest": '../../assets/personnages/OGREST.webp',
  "Début de l'Ère du Wakfu": '../../assets/histoire/illustrations/wakfu-illu.webp',
  'Reconstruction du Monde': '../../assets/histoire/illustrations/wakfu-illu.webp',
  'Retour des Éliatropes & Confrérie du Tofu': '../../assets/histoire/illustrations/wakfu-illu.webp',
  'Mont Zinit & Dimensions': '../../assets/histoire/illustrations/wakfu-illu.webp',
  'Un Jour Sans Fin': '../../assets/histoire/illustrations/wakfu-illu.webp',
  'Saisons 1 & 2 de Wakfu': '../../assets/histoire/illustrations/wakfu-illu.webp',
  'OAV Wakfu — Yugo Dieu': '../../assets/histoire/illustrations/wakfu-illu.webp',
  'Saison 3 — Guerre contre la Fratrie': '../../assets/histoire/illustrations/wakfu-illu.webp',
  'Retour de la Grande Déesse Éliatrope': '../../assets/histoire/illustrations/wakfu-illu.webp',
  "Saison 4 — L'Invasion des Nécromes": '../../assets/histoire/illustrations/wakfu-illu.webp',
  "Saison 5 — La Revanche du Comte Harebourg": '../../assets/histoire/illustrations/wakfu-illu.webp',
  'Wakfu — La Grande Vague': '../../assets/histoire/illustrations/la-source.webp',
  'Évènements du MMO Waven': '../../assets/histoire/illustrations/waven-illu.webp',
  'Lancedur — Fin de la Malédiction': '../../assets/histoire/illustrations/waven-illu.webp',
  "Bestiale : Yrehn et l'élante": '../../assets/histoire/illustrations/waven-illu.webp',
  "L'Ère de la Piraterie": '../../assets/histoire/illustrations/ere-piraterie.webp',
  'Coming Soon…': '../../assets/histoire/illustrations/waven-illu.webp'
};

const ERA_FALLBACK_IMAGES = {
  primitif: '../../assets/chronologie/bg-primitive.webp',
  dofus: '../../assets/chronologie/bg-dofus.webp',
  wakfu: '../../assets/chronologie/bg-wakfu.webp',
  waven: '../../assets/chronologie/bg-waven.webp'
};

// Attribue une image à chaque événement qui n'en a pas encore.
events.forEach((ev) => {
  if (!ev.image) {
    ev.image = EVENT_IMAGES[ev.title] || ERA_FALLBACK_IMAGES[ev.era] || '../../assets/chronologie/bg-wakfu.webp';
  }
});

window.KROSMOZ.timelineEngine({
  containerId: 'timeline',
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
  data: events,
  animationDelayMs: 60,
  readUrlParam: true,
  renderCard: (ev, eventIndex, { shouldAutoExpand, escapeHtml, layout }) => {
    const historyCard = getHistoryCard(ev);
    const ERA_LABELS = {
      primitif: 'Ère Primitive',
      dofus: 'Âge des Dofus',
      wakfu: 'Ère du Wakfu',
      waven: 'Ère du Waven'
    };
    const eraLabel = ERA_LABELS[ev.era] || ev.era;

    // Mode frise horizontale/verticale à cartes images (.krosmoz-timeline).
    if (layout === 'horizontal-scroll') {
      const innerHtml = `
        <span class="timeline-era">${escapeHtml(eraLabel)}</span>
        <h3>${escapeHtml(ev.title)}</h3>
        <p>${escapeHtml(ev.preview)}</p>`;

      if (historyCard) {
        return {
          html: `<a class="timeline-content" href="${escapeHtml(historyCard.href)}" aria-label="Ouvrir la fiche Histoire : ${escapeHtml(ev.title)}">${innerHtml}</a>`
        };
      }

      return { html: `<div class="timeline-content">${innerHtml}</div>` };
    }

    // Mode vertical classique (frise gauche/droite).
    const isOdd = eventIndex % 2 === 0;
    const historyMediaHtml = historyCard ? `
      <div class="event-history-media" aria-hidden="true">
        <img src="${escapeHtml(historyCard.image)}" alt="" loading="lazy" decoding="async">
      </div>` : '';

    // Le contenu est créé ici car les événements viennent de données locales, pas du HTML statique.
    const contentHtml = `
      ${historyMediaHtml}
      <div class="event-date">${escapeHtml(ev.date)}</div>
      <div class="event-title">${escapeHtml(ev.title)}</div>
      <div class="event-preview${shouldAutoExpand ? ' full-preview' : ''}">${escapeHtml(ev.preview)}</div>
      <div class="event-expanded${shouldAutoExpand ? ' open' : ''}" id="exp-${eventIndex}">
        <ul>${ev.details.map(d => `<li>${escapeHtml(d)}</li>`).join('')}</ul>
      </div>`;

    const contentClass = `event-content${shouldAutoExpand ? ' static-open' : ''}${historyCard ? ' has-history-link' : ''}`;

    if (historyCard) {
      return {
        html: `
          <a class="${contentClass}" href="${escapeHtml(historyCard.href)}" aria-label="Ouvrir la fiche Histoire : ${escapeHtml(ev.title)}">${contentHtml}</a>`
      };
    }

    if (!shouldAutoExpand) {
      // Pas de onclick inline: le comportement reste dans le JS, le DOM généré reste déclaratif.
      return {
        html: `<div class="${contentClass}">${contentHtml}</div>`,
        onClick: () => toggleExp(`exp-${eventIndex}`)
      };
    }

    return { html: `<div class="${contentClass}">${contentHtml}</div>` };
  }
});
