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
    preview: "La Grande Déesse Eliatrope et le Grand Dragon créent le Krosmoz lors de leur première danse.",
    details: ["La Grande Déesse Eliatrope et le Grand Dragon créent le Krosmoz lors de leur première danse.", "Thanatena et Prysmaradoth organisent les plans : Externam, Incarnam, etc.", "Les Dix Dieux s'installent sur l'Inglorium.", "Lors de leur seconde danse naissent les six premiers Eliatropes et leurs Dragons jumeaux."],
    major: true
  },
  {
    era: "primitif",
    date: "−11 000 à −10 000",
    title: "Naissance des Eliatropes & Déclin",
    preview: "800 ans de paix avec les Méchasmes, puis Orgonax confie l'Eliacube à Qilby - le début de la tragédie.",
    details: ["Les Eliatropes vivent 800 ans en paix avec les Méchasmes.", "Qilby est jugé digne par Orgonax et se voit confier l'Eliacube (cœur d'Orgonax) → guerre.", "Exode à bord du Zinit, fondation d'une colonie sur le futur Monde des Dix.", "Qilby trahit à nouveau : il est vaincu, mutilé par Phaeris, puis enfermé dans la Dimension Blanche par Yugo et Adamaï qui se sacrifient.", "Nora annihile la vie sur la planète avec l'aide de la Déesse Eliatrope."],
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
      "La Grande Déesse Eliatrope est découverte par les dix dieux lorsqu'elle sauve ses enfants des Méchasmes.",
      "Les dieux la bannissent dans le Nécromonde pour tenter de sauver leurs fidèles."
    ],
    major: true
  },

  {
    era: "primitif",
    date: "−8 000",
    title: "Renaissance du Monde",
    preview: "Osamodas découvre la planète vidée. Les Trois Dragons réinsufflent la vie.",
    details: ["Osamodas découvre la planète vidée.", "Les Trois Dragons réinsufflent la vie.", "Les Dieux créent le Monde des Dix.", "Les Dieux donnent naissance aux Dragons Primordiaux.", "Pacte Dieux/Démons - Rushu annihile les démons et devient Roi des Shushus."],
    major: false
  },
  {
    era: "primitif",
    date: "−7 500 à −352",
    title: "Ère Mythique - Peuplement & Légendes",
    preview: "Le monde est peuplé depuis Incarnam. Arthodan défie les Dieux, Goultard naît, les Forgelances apparaissent.",
    details: ["−7 500 : Le monde est peuplé par les âmes d'Incarnam.", "~−1 500 : Arthodan défie les Dieux → malédiction des Valoniens, naissance des Valkyrs, légende de la lance Heïmer.", "−1 111 : Naissance de Goultard.", "−600 : Vision de l'Eliocalypse → naissance des premiers Forgelances.", "−352 : Intrigues divines, dragons et œufs majeurs (Crocabulia, Grozilla, Grasmera…)."],
    major: false
  },
  // ─── ÂGE DES DOFUS ───
  {
    era: "dofus",
    date: "Âge 0",
    title: "Création du Temps - L'Horloge Divine",
    preview: "Xélor crée l'Horloge Divine basée sur les pulsations des Dofus. Début de l'Âge des Dofus.",
    details: ["Xélor crée l'Horloge Divine basée sur les pulsations des Dofus.", "Xélor instaure les Protecteurs des Mois (Djaul imposé par Rushu).", "Fondation des Gardiens des Dofus Primordiaux."],
    major: true
  },
  {
    era: "dofus",
    date: "An 10 - 26",
    title: "Manigances de Djaul",
    preview: "Djaul manipule Aguabrial, un hiver éternel s'abat et Goultard devient Dark Vlad.",
    details: ["Djaul manipule Aguabrial → naissance d'un nouveau Dofus Turquoise et de Bolgrot.", "Hiver éternel, mort de Solar, ascension de Sacrieur → le Monde des Dix devient Monde des Onze.", "Ereziah crée les Multimen à partir des Dofus (Skale, Lumino, Ombre…).", "Rushu rompt le Pacte : invasion démoniaque.", "Goultard devient Dark Vlad.", "Fondation de Brâkmar (Djaul) puis de Bonta (Jiva).", "Première Aurore Pourpre : guerre Bonta vs Brâkmar."],
    major: false
  },
  {
    era: "dofus",
    date: "An 130 - 400",
    title: "Grandes Guerres & Âge des Héros",
    preview: "Bolgrot est tué, les six Dofus Primordiaux retrouvés. Hyrkul devient liche.",
    details: ["Bolgrot est tué, les six Dofus Primordiaux sont retrouvés.", "Hyrkul devient liche.", "Ruine des Cités → période du « Gel des Cités ».", "Création de Srambad par Sram.", "Crail affronte Dark Vlad et garde le Dofus Pourpre.", "Kerubim Crépin, Julith et Jahash Jurgen : drame du Dofus Ébène.", "Joris devient gardien des Dofus Ivoire et Ébène après avoir sauvé Bonta."],
    major: false
  },
  {
    era: "dofus",
    date: "An 500 - 567",
    title: "Royaumes & Désastres",
    preview: "Invasions démoniaques, Frigost maudite d'un hiver éternel par Djaul.",
    details: ["Invasions démoniaques (Uk'Not'Allag).", "Allister devient roi d'Amakna.", "Sur Frigost : Nileza et le Comte Harebourg créent la Clepsydre (Dofus des Glaces).", "Djaul maudit Frigost d'un hiver éternel.", "Léorictus sombre dans la folie et meurt avec le Dofus Ivoire (récupéré ensuite)."],
    major: false
  },
  {
    era: "dofus",
    date: "An 626 - 634",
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
    date: "An 650 - 711",
    title: "Frigost & Fratrie des Oubliés",
    preview: "Ogrest s'empare du Dofus des Glaces. Les Steamers découvrent la Stasis.",
    details: ["Nouveaux Forgelances face aux premiers signes de l'Eliocalypse.", "Lupa, Kali et Ogrest traquent Dathura.", "An 655 : Découverte d'Osavora par les voyageurs dimensionnels.", "Ogrest s'empare du Dofus des Glaces et reste piégé 123 ans avec Dathura et Harebourg.", "Les Steamers découvrent la Stasis.", "Oropo scellé la Tour Minérale hors du temps."],
    major: false
  },
  {
    era: "dofus",
    date: "An 750 - 789",
    title: "Chaos d'Ogrest",
    preview: "Ogrest réunit les six Dofus Primordiaux, affronte les Dieux, trahi par Dathura - il pleure au sommet du Mont Zinit.",
    details: ["Naissance de Noximilien, qui trouve l'Eliacube et sombre dans la folie.", "Ogrest réunit les six Dofus Primordiaux.", "Il affronte les Dieux et est trahi par Dathura.", "Fou de chagrin, Ogrest pleure au sommet du Mont Zinit."],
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
    date: "An 790 - 832",
    title: "Reconstruction du Monde",
    preview: "Sadida et Osamodas relancent vie végétale et animale. Reformation des 4 Nations.",
    details: ["Sadida et Osamodas relancent la vie végétale et animale.", "Don des Havre-Sacs par Enutrof.", "Reformation des 4 Nations + Astrub.", "Les Dieux se retirent partiellement.", "Apparition des Membres de Clan (protection des écosystèmes).", "Guerre des Steamers.", "Sram verrouille Srambad."],
    major: false
  },
  {
    era: "wakfu",
    date: "An 965 - 969",
    title: "Retour des Eliatropes & Confrérie du Tofu",
    preview: "Yugo et Adamaï renaissent. Naissance d'Evangelyne, Tristepin, Amalia.",
    details: ["Naissance d'Evangelyne, Tristepin (réincarnation du Iop), Amalia…", "Éclosion du Dofus Eliatrope de Yugo et Adamaï, ils renaissent.", "Grougaloragran confie Yugo à Alibert.", "Début du MMO Wakfu (an 969)."],
    major: true
  },
  {
    era: "wakfu",
    date: "An 970 - 974",
    title: "Mont Zinit & Dimensions",
    preview: "Exploration des Dimensions Divines. Ogrest apaisé. La Fratrie des Oubliés révélée.",
    details: ["Libération du Comte Harebourg.", "Exploration des Dimensions Divines (Srambad, Enutrosor, Xélorium…).", "Ogrest est affronté et apaisé temporairement.", "Révélation de la Fratrie des Oubliés.", "Ullu démasqué (conscience piégée du Vaisseau Eliatrope).", "Découverte du Vaisseau Zinit."],
    major: false
  },
  {
    era: "wakfu",
    date: "An 977",
    title: "Un Jour Sans Fin",
    preview: "Le Héros et Pandora empêchent l'Eliocalypse. Boucle temporelle créée grâce au Dofus Turquoise.",
    details: ["Le Héros et Pandora empêchent l'Eliocalypse.", "Création d'une boucle temporelle grâce au Dofus Turquoise.", "Projet Méthée accompli → arrêt du temps."],
    major: false
  },
  {
    era: "wakfu",
    date: "An 981 - 982",
    title: "Saisons 1 & 2 de Wakfu",
    preview: "Défaite de Nox, libération de Qilby, invasion de Rushu déjouée.",
    details: ["Formation de la Confrérie du Tofu.", "Défaite de Nox au Royaume Sadida (mort de Tristepin, retour via Rubilax).", "Libération de Qilby, voyage à Emrub.", "Invasion de Rushu déjouée.", "Qilby enfermé à nouveau dans la Dimension Blanche."],
    major: true
  },
  {
    era: "wakfu",
    date: "An 988",
    title: "OAV Wakfu - Yugo Dieu",
    preview: "Yugo utilise les 6 Dofus Eliatropes et devient dieu temporaire. Création des Éliotropes.",
    details: ["Nouvelle montée des eaux.", "Les 6 Dofus Eliatropes sont dispersés.", "Alliance forcée avec Harebourg (gelé ensuite).", "Yugo utilise les 6 Dofus → devient dieu temporaire.", "Création des Éliotropes.", "Mont Zinit expulsé dans l'espace puis dans la Shukrute.", "Ogrest retrouve forme humaine.", "Adamaï rejoint la Fratrie et vole les Dofus."],
    major: true
  },
  {
    era: "wakfu",
    date: "An 990",
    title: "Saison 3 - Guerre contre la Fratrie",
    preview: "Révélation du plan d'Oropo : détruire l'Inglorium. L'Éliabombe explose dans la dimension d'Oropo.",
    details: ["Guerre contre la Fratrie des Oubliés.", "Révélation : plan d'Oropo = détruire l'Inglorium.", "Création de l'Éliabombe (Eliacube + Dofus).", "Explosion dans la dimension d'Oropo : Oropo, Dame Echo et Harebourg meurent.", "La Confrérie et la Fratrie se retrouvent dans l'Inglorium."],
    major: true
  },
  {
    era: "wakfu",
    date: "Entre les saisons 3 et 4",
    title: "Retour de la Grande Déesse Eliatrope",
    preview: "Efrim se sacrifie, la Grande Déesse délivre le Grand Dragon et établit son temple sur l'Inglorium.",
    details: [
      "Efrim se sacrifie pour sauver sa mère, la Déesse Eliatrope, mais succombe et devient un Nécrome. Nora s'enfuit avec sa mère.",
      "Elles rejoignent l'Inglorium. La Déesse Eliatrope prend sa vengeance en délivrant le Grand Dragon, qui détruit l'Inglorium.",
      "Les dieux s'enfuient et laissent seule la Grande Déesse établir son temple sur l'Inglorium.",
      "Lokus le Méchasme s'installe devant ce temple.",
      "La Déesse Eliatrope réunit ses enfants au sein du temple éliatrope et ramène Qilby de la Dimension Blanche."
    ],
    major: true
  },

  {
    era: "wakfu",
    date: "An 990",
    title: "Saison 4 - L'Invasion des Nécromes",
    preview: "Toross Mordal lance l'invasion des Nécromes, Qilby se sacrifie, Yugo évolue en adulte - et Yugo épouse Amalia.",
    details: [
      "Toross Mordal, chef des Nécromes, retrouve la Déesse Eliatrope pour s'emparer de son Wakfu.",
      "Yugo est capturé et son Wakfu aspiré, forçant son évolution en adulte.",
      "Lokus reconnaît la valeur de Qilby et lui offre son cœur de Méchasme.",
      "Qilby se sacrifie pour sauver Yugo et lui lègue le cœur de Méchasme ainsi que les Dofus Eliatropes.",
      "Invasion des Nécromes sur le monde - la Déesse Eliatrope s'enfuit dans le Krosmoz.",
      "Yugo et la Confrérie du Tofu endiguent les Nécromes dans leur monde.",
      "Yugo et Amalia se marient."
    ],
    major: true
  },
  {
    era: "wakfu",
    date: "An 990",
    title: "Saison 5 - La Revanche du Comte Harebourg",
    preview: "Le Comte Harebourg fusionne avec l'Eliacube. L'île mystérieuse d'Odessa se dévoile.",
    details: [
      "Le Comte Harebourg fusionne avec l'Eliacube.",
      "L'île d'Odessa se dévoile…"
    ],
    major: true
  },
  {
    era: "wakfu",
    date: "An 990",
    title: "Wakfu - La Grande Vague",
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
    title: "Lance Dur - Fin de la Malédiction",
    preview: "Dernière aventure du Comte Lance Dur qui mettra fin à la longue malédiction du Ciré Momore.",
    details: [
      "Dernière aventure du Comte Lance Dur qui mettra fin à la longue malédiction du Ciré Momore."
    ],
    major: true
  },
  {
    era: "waven",
    date: "Après Lance Dur",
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
    title: "Coming Soon…",
    preview: "La suite des chroniques du Krosmoz n'a pas encore été écrite.",
    details: [
      "La suite des chroniques du Krosmoz n'a pas encore été écrite…"
    ],
    major: false
  }
];

events.splice(0, events.length, ...[
  {
    era: "primitif",
    date: "Origines",
    title: "Naissance du Krosmoz",
    preview: "La première danse de la Grande Déesse Eliatrope et du Grand Dragon donne naissance au Krosmoz.",
    details: ["Premier grand événement de la chronologie.", "La Grande Déesse Eliatrope et le Grand Dragon créent le Krosmoz lors de leur première danse.", "Cet événement précède la mise en place d'Incarnam, d'Externam et des grands plans associés au cycle des âmes."],
    href: "../histoire/histoire-origines",
    image: "../../assets/histoire/illustrations/age-primitif-illu.webp",
    alt: "Naissance du Krosmoz",
    major: true
  },
  {
    era: "primitif",
    date: "Âge primordial",
    title: "Incarnam et Externam",
    preview: "Deux plans placés aux extrémités du cycle des âmes, sans datation connue pour leur mise en place.",
    details: ["Aucune année connue pour leur mise en place.", "Prysmaradoth et Thanatena sont associés à leurs extrémités respectives."],
    href: "../histoire/histoire-incarnam-externam",
    image: "../../assets/histoire/illustrations/incarnam-externam.webp",
    alt: "Incarnam et Externam",
    major: true
  },
  {
    era: "primitif",
    date: "Âge primordial",
    title: "Naissance du Nécromonde",
    preview: "Toross Mordal réunit les six Dofus de son monde et transforme sa planète ravagée en Nécromonde.",
    details: ["Date inconnue.", "Toross Mordal abuse des six Dofus de son monde.", "Sa planète et ses habitants deviennent les Nécromes, des millénaires avant l'invasion du Monde des Douze."],
    href: "../histoire/histoire-necromonde",
    image: "../../assets/regions/necromonde/necromonde.webp",
    alt: "Paysage du Nécromonde",
    major: true
  },
  {
    era: "primitif",
    date: "Âge primordial",
    title: "Seconde Danse, naissance des Eliatropes",
    preview: "La Grande Déesse Eliatrope et le Grand Dragon donnent naissance aux six Dofus Eliatropes.",
    details: ["Aucune année canonique connue.", "L'événement appartient aux temps primordiaux du Krosmoz.", "Les six Premiers-Nés et leurs jumeaux dragons sont issus de cette union."],
    href: "../histoire/histoire-seconde-danse-naissance-eliatropes",
    image: "../../assets/histoire/illustrations/seconde-danse-naissance-eliatropes.webp",
    alt: "Naissance des Eliatropes",
    major: true
  },
  {
    era: "primitif",
    date: "Âge primordial",
    title: "Bannissement de la Grande Déesse Eliatrope",
    preview: "La Grande Déesse est condamnée par les Dieux et enfermée dans le Nécromonde.",
    details: ["Aucune date précise.", "Le bannissement intervient après l'apparition de ses enfants.", "Il précède la quête de Nora et Efrim pour retrouver leur mère."],
    href: "../histoire/histoire-bannissement-grande-deesse",
    image: "../../assets/histoire/illustrations/bannissement-grande-deesse.webp",
    alt: "Bannissement de la Grande Déesse Eliatrope",
    major: true
  },
  {
    era: "primitif",
    date: "≈ -10 200",
    title: "Première guerre Éliatropes-Méchasmes",
    preview: "La guerre née autour d’Orgonax et de l’Eliacube force les Eliatropes à fuir à bord du Zinit.",
    details: ["Ancienne datation de référence.", "La guerre commence autour de -10 201.", "L'exode à bord du Zinit est placé vers -10 200.", "Cette datation reste approximative depuis les nouvelles clarifications sur Qilby et Orgonax."],
    href: "../histoire/histoire-premiere-guerre-eliatrope-mechasme",
    image: "../../assets/histoire/illustrations/premiere-guerre-eliatrope-mechasme.webp",
    alt: "Guerre entre Eliatropes et Méchasmes",
    major: true
  },
  {
    era: "primitif",
    date: "≈ -10 000",
    title: "Seconde guerre Éliatropes-Méchasmes",
    preview: "Qilby provoque le retour des Méchasmes, les enfants sont envoyés dans Emrub et Nora ravage le monde.",
    details: ["La vieille chronologie situe ces événements vers -10 000.", "Orgonax attaque la civilisation éliatrope.", "Les enfants sont envoyés dans Emrub.", "Nora déclenche finalement l'explosion qui ravage le monde."],
    href: "../histoire/histoire-premiere-guerre-eliatrope-mechasme",
    image: "../../assets/personnages/ORGONAX.webp",
    alt: "Orgonax",
    major: true
  },
  {
    era: "dofus",
    date: "Âge 0",
    title: "La Source, renaissance du futur Monde des Douze",
    preview: "Osamodas découvre le monde ravagé et les Dieux utilisent six Dofus pour y faire germer la vie.",
    details: ["Repère retenu pour la version récente du lore suivie par le site.", "L'ancienne chronologie plaçait cette renaissance vers -8 000.", "Les six Dofus Primordiaux sont réunis dans la Source."],
    href: "../histoire/histoire-la-source",
    image: "../../assets/histoire/illustrations/la-source.webp",
    alt: "Les six Dofus Primordiaux",
    major: true
  },
  {
    era: "dofus",
    date: "Âge 0",
    title: "Grande Horloge de Xélor",
    preview: "Xélor organise le temps à partir du rythme des Dofus Primordiaux.",
    details: ["L'ancienne chronologie faisait de sa création l'an 0.", "Avec la nouvelle place donnée à la Source dans l'Âge 0, la date est indiquée comme indéterminée dans cette frise."],
    href: "../histoire/histoire-grande-horloge-xelor",
    image: "../../assets/histoire/illustrations/grande-horloge-xelor.webp",
    alt: "Grande Horloge de Xélor",
    major: true
  },
  {
    era: "dofus",
    date: "An 10",
    title: "Naissance de Bolgrot",
    preview: "Bolgrot naît en Descendre de l’an 10 à la suite du piège de Djaul impliquant Aguabrial.",
    details: ["Djaul manipule Aguabrial par l'intermédiaire d'une Ondine.", "Le Dofus éclot et donne naissance à Bolgrot."],
    href: "../histoire/histoire-bolgrot-premier-detenteur-6-dofus",
    image: "../../assets/histoire/illustrations/bolgrot-premier-detenteur-6-dofus.webp",
    alt: "Bolgrot affrontant Rykke Errel",
    major: true
  },
  {
    era: "dofus",
    date: "1er Flovor 11",
    title: "Sacrieur rejoint l'Inglorium",
    preview: "Le Monde des Dix devient le Monde des Onze lorsque Sacrieur est reconnue parmi les grandes divinités.",
    details: ["Son culte se développe durant la crise provoquée par Djaul.", "Son entrée au Panthéon transforme le Monde des Dix en Monde des Onze."],
    href: "../histoire/histoire-monde-des-10-devient-monde-des-12",
    image: "../../assets/personnages/deesse-sacrieur.webp",
    alt: "Déesse Sacrieur",
    major: true
  },
  {
    era: "dofus",
    date: "17 Martalo 12",
    title: "Pandawa rejoint l'Inglorium",
    preview: "Pandawa devient la douzième grande divinité et le Monde des Onze devient le Monde des Douze.",
    details: ["Son culte devient suffisamment important pour rejoindre l'Inglorium.", "Son arrivée rétablit l'équilibre des Feux Draconiques."],
    href: "../histoire/histoire-monde-des-10-devient-monde-des-12",
    image: "../../assets/personnages/deesse-panda.webp",
    alt: "Déesse Pandawa",
    major: true
  },
  {
    era: "dofus",
    date: "12 Septange 24",
    title: "Naissance de Brâkmar",
    preview: "Djaul fonde officiellement Brâkmar en l’honneur de Rushu.",
    details: ["La cité devient le grand foyer de l'influence démoniaque sur le Monde des Douze."],
    href: "../histoire/histoire-aurore-pourpre",
    image: "../../assets/groupes/brakmariens.webp",
    alt: "Brâkmar",
    timelineCropX: "100%",
    major: true
  },
  {
    era: "dofus",
    date: "3 Fraouctor 25",
    title: "Naissance de Bonta",
    preview: "Jiva, Menalt et Pouchecot fondent Bonta pour s’opposer à l’influence de Brâkmar.",
    details: ["Bonta devient la cité opposée à Brâkmar dans l'équilibre politique et spirituel du Monde des Douze."],
    href: "../histoire/histoire-aurore-pourpre",
    image: "../../assets/groupes/bontariens.webp",
    alt: "Bonta",
    timelineCropX: "100%",
    major: true
  },
  {
    era: "dofus",
    date: "An 130",
    title: "Chute de Bolgrot",
    preview: "Rykke Errel tue Bolgrot et les six Dofus Primordiaux sont découverts dans le corps du Dragon.",
    details: ["Rykke Errel meurt lui aussi à l'issue du combat.", "Les six Dofus Primordiaux sont ensuite séparés et confiés à des gardiens."],
    href: "../histoire/histoire-bolgrot-premier-detenteur-6-dofus",
    image: "../../assets/histoire/illustrations/bolgrot-premier-detenteur-6-dofus.webp",
    alt: "Bolgrot affrontant Rykke Errel",
    major: true
  },
  {
    era: "dofus",
    date: "Âge des Dofus",
    title: "Le Cornu Mollu",
    preview: "Le Rejeton Divin, fils interdit de Iop et de Lacrima, est libéré des neuf Masques Primordiaux et affronte les héros du Monde des Douze.",
    details: ["Fils de Iop et de Lacrima, le Rejeton Divin est démembré à sa naissance par Sadida et enfermé dans neuf Masques Primordiaux.", "Razad réunit les masques et libère Cornu Mollu, qui domine son père Iop et absorbe une partie de sa puissance divine.", "Goultard, Arty et leurs compagnons réunissent les six Dofus Primordiaux pour le vaincre.", "Cornu Mollu est vaincu et son essence de nouveau scellée dans les neuf Masques Primordiaux."],
    href: "../histoire/histoire-cornu-mollu",
    image: "../../assets/personnages/cornu-mollu.webp",
    alt: "Cornu Mollu",
    major: true
  },
  {
    era: "dofus",
    date: "31 Descendre 552",
    title: "Djaul & Frigost",
    preview: "Djaul maudit Frigost d'un hiver éternel après que la Clepsydre du Comte Harebourg a affaibli son influence.",
    details: ["La Clepsydre de Harebourg, alimentée par le Dofus des Glaces, permet à Jiva de vaincre Djaul.", "Le 31 Descendre 552, Djaul prend sa revanche et frappe Frigost d'une malédiction de froid éternel.", "La Clepsydre déréglée enferme les Frigostiens dans un présent sans fin.", "L'île devient l'Île Sberg, oubliée du monde jusqu'à l'ère du Wakfu."],
    href: "../histoire/histoire-djaul-condamne-frigost-au-gel",
    image: "../../assets/histoire/illustrations/djaul-condamne-frigost-au-gel.webp",
    alt: "Djaul condamne Frigost au gel",
    major: true
  },
  {
    era: "dofus",
    date: "1er Septange 634",
    title: "Jour Maudit",
    preview: "Les sages découvrent la disparition des six Dofus Primordiaux.",
    details: ["Date canonique précise.", "Les six œufs ne sont plus sous la garde de leurs protecteurs.", "La grande chasse aux Dofus commence."],
    href: "../histoire/histoire-jour-maudit",
    image: "../../assets/histoire/illustrations/jour-maudit.webp",
    alt: "Nuit sur le Monde des Douze",
    major: true
  },

  {
    era: "dofus",
    date: "Âge des Dofus",
    title: "Oropo et l'Eliacube",
    preview: "Oropo mène sa première famille éliotrope sur l'île d'Oma pour s'emparer de l'Eliacube.",
    details: ["Oropo affronte Grougaloragran et Chibi autour de l'Eliacube.", "Bouillon, Atone et Chibi meurent durant la bataille.", "L'esprit d'Oropo se retrouve prisonnier de l'Eliacube."],
    href: "../histoire/histoire-oropo-et-eliacube",
    image: "../../assets/personnages/CHIBI.webp",
    alt: "Chibi, Eliatrope primordial lié à l'Eliacube",
    major: true
  },
  {
    era: "dofus",
    date: "≈ An 750",
    title: "Noximilien trouve l'Eliacube",
    preview: "L'horloger Noximilien découvre l'Eliacube, qui amplifie ses pouvoirs de Xélor et le consume jusqu'à la folie.",
    details: ["Noximilien Colxen découvre l'Eliacube dans une grotte près de la mer.", "L'artefact amplifie ses capacités de Xélor et absorbe le Wakfu des êtres vivants.", "Sa famille meurt sur l'île de Mayara, engloutie par le Chaos d'Ogrest.", "Anéanti, Noximilien abandonne son nom et devient Nox."],
    href: "../histoire/histoire-noximilien-trouve-eliacube",
    image: "../../assets/histoire/illustrations/noximilien-trouve-eliacube.webp",
    alt: "Noximilien trouve l'Eliacube",
    major: true
  },  {
    era: "dofus",
    date: "An 788",
    title: "Ogrest réunit les six Dofus Primordiaux",
    preview: "Ogrest rassemble les six Dofus Primordiaux, prélude immédiat au Chaos.",
    details: ["La réunion des six œufs élève Ogrest à une puissance capable de défier les plus grandes forces du monde.", "Cet événement précède directement le cataclysme de l'an 789."],
    href: "../histoire/histoire-chaos-ogrest",
    image: "../../assets/histoire/illustrations/ogrest-six-dofus.webp",
    alt: "Ogrest réunissant les six Dofus",
    timelineCropX: "100%",
    major: true
  },
  {
    era: "dofus",
    date: "An 789",
    title: "Chaos d'Ogrest",
    preview: "Dathura disparaît, Ogrest se réfugie au sommet du Zinit et ses larmes engloutissent le monde.",
    details: ["Le Chaos marque la fin de l'Âge des Dofus.", "Il ouvre l'Ère du Wakfu."],
    href: "../histoire/histoire-chaos-ogrest",
    image: "../../assets/histoire/illustrations/chaos-ogrest.webp",
    alt: "Ogrest au milieu d'une tempête",
    major: true
  },
  {
    era: "wakfu",
    date: "An 981",
    title: "Retour des Eliatropes, saison 1",
    preview: "Yugo découvre ses origines, rencontre Adamaï et affronte Nox.",
    details: ["Début de l'épopée de Yugo.", "La saison révèle son lien avec les Eliatropes et son frère dragon Adamaï."],
    href: "../histoire/histoire-retour-des-eliatropes",
    image: "../../assets/histoire/illustrations/retour-des-eliatropes.webp",
    alt: "Yugo utilisant un portail de Wakfu",
    major: true
  },
  {
    era: "wakfu",
    date: "An 982",
    title: "Retour des Eliatropes, saison 2",
    preview: "Chibi et Grougaloragran renaissent, Qilby est libéré et les enfants d’Emrub sont découverts.",
    details: ["Yugo découvre l'existence des enfants éliatropes préservés dans Emrub.", "Qilby révèle une partie de la vérité sur l'ancien peuple."],
    href: "../histoire/histoire-retour-des-eliatropes",
    image: "../../assets/oeuvres/wakfu-saison-2.webp",
    alt: "Wakfu saison 2",
    major: true
  },
  {
    era: "wakfu",
    date: "≈ 988-989",
    title: "Fin du Chaos d'Ogrest",
    preview: "Yugo, Tristepin et Otomaï affrontent Ogrest au sommet du Zinit et mettent fin au Chaos.",
    details: ["La chronologie disponible hésite encore entre 988 et 989.", "Otomaï libère Ogrest de l'influence des Dofus Primordiaux.", "Yugo détourne le Zinit vers la Shukrute."],
    href: "../histoire/histoire-fin-du-chaos-ogrest",
    image: "../../assets/histoire/illustrations/fin-du-chaos-ogrest.webp",
    alt: "Ogrest redevenu petit devant les Dofus",
    major: true
  },
  {
    era: "wakfu",
    date: "≈ 988-989",
    title: "Naissance des Éliotropes",
    preview: "Yugo utilise les six Dofus Eliatropes contre Ogrest et crée accidentellement les Éliotropes.",
    details: ["Les Éliotropes sont projetés dans le passé.", "Ils existent historiquement avant leur propre création."],
    href: "../histoire/histoire-naissance-des-eliotropes",
    image: "../../assets/histoire/illustrations/naissance-des-eliotropes.webp",
    alt: "Éliotropes lumineux autour de Yugo",
    major: true
  },
  {
    era: "wakfu",
    date: "An 991",
    title: "Oropo, dernier Éliotrope démasqué",
    preview: "L’identité d’Oropo est révélée et sa dimension s’effondre.",
    details: ["Événements de la saison 3.", "Oropo révèle qu'il est le dernier Éliotrope.", "La dimension d'Oropo est détruite."],
    href: "../histoire/histoire-oropo-dernier-eliotrope",
    image: "../../assets/histoire/illustrations/oropo-dernier-eliotrope.webp",
    alt: "Oropo entouré d'énergie turquoise",
    major: true
  },
  {
    era: "wakfu",
    date: "An 991",
    title: "Invasion des Nécromes",
    preview: "Toross Mordal mène l’invasion du Monde des Douze et la bataille du Royaume Sadida éclate.",
    details: ["Événements de la saison 4.", "La Grande Déesse revient.", "Toross exploite le lien entre Nora et Efrim.", "Sadidas et Eliatropes combattent ensemble."],
    href: "../histoire/histoire-invasion-des-necromes",
    image: "../../assets/histoire/illustrations/invasion-des-necromes.webp",
    alt: "Armée de Nécromes",
    major: true
  },
  {
    era: "wakfu",
    date: "≈ 991",
    title: "Retour du Comte Harebourg, saison 5",
    preview: "Harebourg revient fusionné avec l’Eliacube et Frigost reprend une campagne de conquête.",
    details: ["La saison 5 se déroule après l'invasion des Nécromes et avant le manga La Grande Vague.", "Son année exacte n'est pas encore officiellement fixée.", "France Télévisions confirme la continuité et le retour d'Harebourg fusionné avec l'Eliacube."],
    href: "../histoire/histoire-retour-comte-harebourg-eliacube",
    image: "../../assets/histoire/illustrations/retour-comte-harebourg-eliacube.webp",
    alt: "Le Comte Harebourg baigné dans une énergie bleue",
    major: true
  },
  {
    era: "wakfu",
    date: "≈ 991-992",
    title: "Wakfu, La Grande Vague",
    preview: "Le manga débute après la saison 5 et prépare les tensions menant au futur cataclysme.",
    details: ["Il s'agit ici de l'histoire du manga, pas encore du cataclysme du même nom.", "L'année précise n'est pas encore verrouillée."],
    href: "../histoire/wakfu-la-grande-vague",
    image: "../../assets/oeuvres/wakfu-grande-vague-showcase.webp",
    alt: "Wakfu La Grande Vague",
    major: true
  },
  {
    era: "waven",
    date: "≈ An 1000",
    title: "La Grande Vague, le cataclysme",
    preview: "La montée des eaux engloutit une nouvelle partie du Monde des Douze et ouvre le Monde d’Après.",
    details: ["Meilleure datation actuelle.", "Waven se déroule en 1010 et un repère en jeu situe la Grande Vague dix ans auparavant.", "La cause exacte du cataclysme reste inconnue."],
    href: "../histoire/histoire-la-grande-vague",
    image: "../../assets/histoire/illustrations/la-grande-vague.webp",
    alt: "Immense vague dominant une cité",
    major: true
  },
  {
    era: "waven",
    date: "An 1010",
    title: "Ère de Waven",
    preview: "Le jeu situe explicitement son époque en 1010, dans le monde submergé issu de la Grande Vague.",
    details: ["Le Monde des Douze est largement submergé.", "Les survivants vivent dans un monde d'îles, de Havres et de territoires reconstruits."],
    href: "../histoire/histoire-ere-du-waven",
    image: "../../assets/histoire/illustrations/waven-illu.webp",
    alt: "Illustration de l'Ère de Waven",
    major: true
  },
  {
    era: "waven",
    date: "Ère du Waven",
    title: "Bestiale",
    preview: "Yrehn protège la dernière Élante face à sa sœur Nimoda, prête à la sacrifier pour sauver son fils.",
    details: ["Karn, chasseur légendaire, capture l'Élante pour le compte de Nimoda.", "La naissance du petit Élante et l'intervention de Coqueline offrent une autre issue : Orbin devient son gardien.", "Le comté d'Yrehn est rétabli dans le royaume Osamodas, où les deux sœurs règnent ensemble."],
    href: "../histoire/histoire-bestiale",
    image: "../../assets/oeuvres/bestiale.webp",
    alt: "Illustration de l'œuvre Bestiale",
    major: true
  },
  {
    era: "waven",
    date: "Ère du Waven",
    title: "La Reconstruction",
    preview: "Après la Grande Vague, le Monde des Douze submergé se reconstruit en archipel d'îles et de Havres.",
    details: ["Le Monde des Douze est largement submergé ; les survivants vivent sur les îles ayant résisté.", "Une nouvelle génération d'aventuriers enquête sur la disparition des dieux.", "Shushus et puissances divines affaiblies sont au cœur des nouvelles menaces."],
    href: "../histoire/histoire-reconstruction",
    image: "../../assets/histoire/illustrations/waven-illu.webp",
    alt: "La Reconstruction",
    major: true
  },
  {
    era: "waven",
    date: "Ère du Waven",
    title: "Lance Dur",
    preview: "Le vieux héros Lance Dur reprend sa lance pour sauver sa petite-fille et affronter une dernière fois Cire Momore.",
    details: ["Lance Dur, héros vieillissant d'Albuera, repart à l'aventure avec ses anciens compagnons.", "L'enlèvement d'Ozie par Belladone n'était qu'une mise en scène pour lui offrir une dernière quête.", "Lance Dur vainc Cire Momore mais succombe ; Agard lui succède à la tête d'Albuera."],
    href: "../histoire/histoire-lancedur",
    image: "../../assets/histoire/illustrations/lancedur.webp",
    alt: "Illustration de l'œuvre Lance Dur",
    major: true
  },
]);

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
];

function getHistoryCard(event) {
  if (event.href) {
    return {
      href: event.href,
      image: event.image || ERA_FALLBACK_IMAGES[event.era] || '../../assets/chronologie/bg-wakfu.webp',
      alt: event.alt || event.title,
      timelineCropX: event.timelineCropX || ''
    };
  }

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
  'Naissance des Eliatropes & Déclin': '../../assets/histoire/illustrations/age-primitif-illu.webp',
  'Naissance du Nécromonde': '../../assets/regions/necromonde/necromonde.webp',
  'Renaissance du Monde': '../../assets/histoire/illustrations/age-primitif-illu.webp',
  'Ère Mythique - Peuplement & Légendes': '../../assets/histoire/illustrations/age-primitif-illu.webp',
  "Création du Temps - L'Horloge Divine": '../../assets/personnages/dieu-xelor.webp',
  'Manigances de Djaul': '../../assets/histoire/illustrations/aurore-pourpre.webp',
  'Grandes Guerres & Âge des Héros': '../../assets/histoire/illustrations/dofus-illu.webp',
  'Royaumes & Désastres': '../../assets/histoire/illustrations/dofus-illu.webp',
  "Naissance d'Ogrest": '../../assets/personnages/OGREST.webp',
  'Portails vers Enutrosor': '../../assets/histoire/illustrations/dofus-illu.webp',
  'Frigost & Fratrie des Oubliés': '../../assets/histoire/illustrations/dofus-illu.webp',
  "Chaos d'Ogrest": '../../assets/personnages/OGREST.webp',
  "Début de l'Ère du Wakfu": '../../assets/histoire/illustrations/wakfu-illu.webp',
  'Reconstruction du Monde': '../../assets/histoire/illustrations/wakfu-illu.webp',
  'Retour des Eliatropes & Confrérie du Tofu': '../../assets/histoire/illustrations/wakfu-illu.webp',
  'Mont Zinit & Dimensions': '../../assets/histoire/illustrations/wakfu-illu.webp',
  'Un Jour Sans Fin': '../../assets/histoire/illustrations/wakfu-illu.webp',
  'Saisons 1 & 2 de Wakfu': '../../assets/oeuvres/wakfu-saison-2.webp',
  'OAV Wakfu - Yugo Dieu': '../../assets/oeuvres/wakfu-oav-livre-1.webp',
  'Saison 3 - Guerre contre la Fratrie': '../../assets/oeuvres/wakfu-saison-3.webp',
  'Retour de la Grande Déesse Eliatrope': '../../assets/personnages/grande-deesse.webp',
  "Saison 4 - L'Invasion des Nécromes": '../../assets/oeuvres/wakfu-saison-4.webp',
  "Saison 5 - La Revanche du Comte Harebourg": '../../assets/oeuvres/wakfu-saison-5.webp',
  'Wakfu - La Grande Vague': '../../assets/oeuvres/wakfu-grande-vague-showcase.webp',
  'Le Cornu Mollu': '../../assets/personnages/cornu-mollu.webp',
  'Djaul & Frigost': '../../assets/histoire/illustrations/djaul-condamne-frigost-au-gel.webp',
  "Noximilien trouve l'Eliacube": '../../assets/histoire/illustrations/noximilien-trouve-eliacube.webp',
  'Bestiale': '../../assets/oeuvres/bestiale.webp',
  'La Reconstruction': '../../assets/histoire/illustrations/waven-illu.webp',
  'Lance Dur': '../../assets/histoire/illustrations/lancedur.webp',
  'Évènements du MMO Waven': '../../assets/oeuvres/waven-jeu.webp',
  'Lance Dur - Fin de la Malédiction': '../../assets/oeuvres/lancedur.webp',
  "Bestiale : Yrehn et l'élante": '../../assets/oeuvres/bestiale.webp',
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
        label: 'Animation · Jeux · Livres',
        title: 'Œuvres',
        image: '../../assets/oeuvres/oeuvres-hero-banner.webp'
      }
    ]
  },
  // Utiliser les dérivés de la frise sans modifier les liens vers les fiches HD.
  data: events.map(event => ({
    ...event,
    image: event.image?.replace('/histoire/illustrations/', '/ui/frise/').replace('assets/oeuvres/bestiale.webp', 'assets/ui/bestiale.webp')
  })),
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
          html: `<div class="timeline-content">${innerHtml}</div>`,
          href: historyCard.href,
          ariaLabel: `Ouvrir la fiche Histoire : ${ev.title}`
        };
      }

      return { html: `<div class="timeline-content">${innerHtml}</div>` };
    }

    // Mode vertical classique (frise gauche/droite).
    const isOdd = eventIndex % 2 === 0;
    const historyMediaStyle = historyCard?.timelineCropX ? ` style="object-position: ${escapeHtml(historyCard.timelineCropX)} 50%;"` : '';
    const historyMediaHtml = historyCard ? `
      <div class="event-history-media" aria-hidden="true">
        <img src="${escapeHtml(historyCard.image)}" alt="" loading="lazy" decoding="async"${historyMediaStyle}>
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
