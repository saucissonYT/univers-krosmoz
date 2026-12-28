/*
  Site développé par phomsay pour zaki.
  Contact Discord : @phomsay671.
  Dev web : phomsay. Admin : sauci.
  Recherche et édition : Zaki & B.
*/



(function () {
  const currentScript = document.currentScript;
  const siteRoot = currentScript ? new URL("../", currentScript.src) : new URL("/", window.location.href);

  const seedEntries = [
    {
      title: "Accueil",
      type: "Page",
      href: "",
      aliases: ["Univers Krosmoz"],
      summary: "Point d'entree vers l'histoire, les personnages, les chronologies et le lexique du Krosmoz.",
      keywords: "univers krosmoz dofus wakfu waven accueil"
    },
    {
      title: "Personnages",
      type: "Page",
      href: "personnages",
      aliases: ["Figures du Krosmoz"],
      summary: "Index des personnages et des groupes du Krosmoz avec recherche, filtres et bascule par tuiles.",
      keywords: "yugo adamai tristepin evangelyne ruel nox qilby oropo personnages groupes"
    },
    {
      title: "Histoire du Krosmoz",
      type: "Histoire",
      href: "pages/histoire/histoire-krosmoz",
      summary: "Fil conducteur des grandes ères du Krosmoz, depuis les origines jusqu'à l’ère du Waven.",
      keywords: "origines âge primitif dofus wakfu waven chaos ogrest histoire"
    },
    {
      title: "Naissance du Krosmoz",
      type: "Histoire",
      href: "pages/histoire/histoire-origines",
      summary: "Naissance du Krosmoz, pacte des Dieux, exil de la Grande Déesse et chute de l’ancienne civilisation éliatrope.",
      keywords: "naissance du krosmoz origines âge primitif grand dragon grande déesse éliatrope stasis wakfu méchasmes qilby orgonax"
    },
    {
      title: "Bannissement de la Grande Déesse",
      type: "Histoire",
      href: "pages/histoire/histoire-bannissement-grande-deesse",
      summary: "Condamnation de la Grande Déesse Eliatrope, captivité dans le Nécromonde et conséquences pour les Nécromes.",
      keywords: "bannissement grande déesse éliatrope necromonde toross mordal nécromes wakfu nora efrim"
    },
    {
      title: "La Seconde Danse : Naissance des Eliatropes",
      type: "Histoire",
      href: "pages/histoire/histoire-seconde-danse-naissance-eliatropes",
      summary: "Union de la Grande Déesse Eliatrope et du Grand Dragon, à l’origine des six Dofus Eliatropes.",
      keywords: "seconde danse naissance éliatropes dofus eliatropes yugo adamai chibi grougaloragran mina phaeris qilby shinonome glip balthazar nora efrim"
    },
    {
      title: "Guerre Méchasme Eliatrope",
      type: "Histoire",
      href: "pages/histoire/histoire-premiere-guerre-eliatrope-mechasme",
      summary: "Guerres entre Eliatropes et Méchasmes, autour de Qilby, Orgonax, l’Eliacube, le Zinit, Emrub et Nora.",
      keywords: "guerre mechasme eliatrope méchasme éliatrope qilby orgonax eliacube zinit emrub nora efrim balthazar yugo"
    },
    {
      title: "Âge des Dofus",
      type: "Histoire",
      href: "pages/histoire/histoire-age-des-dofus",
      summary: "Epoque du Monde des Douze, des Dofus primordiaux et des grandes nations.",
      keywords: "dofus monde des douze bonta brakmar amakna sufokia"
    },
    {
      title: "La grande Horloge de Xélor",
      type: "Histoire",
      href: "pages/histoire/histoire-grande-horloge-xelor",
      summary: "Création de l’Horloge Divine, an 0 du calendrier et organisation du temps par Xélor.",
      keywords: "grande horloge xelor xélor horloge divine an 0 dofus primordiaux rushu djaul descendre merydes calendrier"
    },
    {
      title: "Le monde des 10 devient le monde des 12",
      type: "Histoire",
      href: "pages/histoire/histoire-monde-des-10-devient-monde-des-12",
      summary: "Ascension de Sacrieur puis de Pandawa, transformant le Monde des Dix en Monde des Douze.",
      keywords: "monde des 10 monde des 12 monde des dix monde des douze sacrieur pandawa inglorium rushu djaul solar"
    },
    {
      title: "Jour Maudit",
      type: "Histoire",
      href: "pages/histoire/histoire-jour-maudit",
      summary: "Le 1er Septange 634, les sages d’Amakna découvrent la disparition des six Dofus Primordiaux.",
      keywords: "jour maudit dofus primordiaux amakna bolgrot dark vlad minotot dragon cochon chene mou septange 634"
    },
    {
      title: "Bolgrot, premier détenteur des 6 Dofus",
      type: "Histoire",
      href: "pages/histoire/histoire-bolgrot-premier-detenteur-6-dofus",
      summary: "Bolgrot réunit les six Dofus Primordiaux avant son combat fatal contre Rykke Errel en l’an 130.",
      eventSummaries: {
        "Naissance de Bolgrot": "Le Dofus d’Aguabrial éclot avant que le dragon ne puisse le détruire. Bolgrot en sort et grandit loin de son père."
      },
      keywords: "bolgrot premier detenteur 6 dofus six dofus ryekke errel rykke helsephine aguabrial djaul ereziah amakna"
    },
    {
      title: "Chaos d'Ogrest",
      type: "Histoire",
      href: "pages/histoire/histoire-chaos-ogrest",
      summary: "Cataclysme de l’an 789 provoqué par Ogrest, les six Dofus Primordiaux et les eaux du Mont Zinit.",
      keywords: "chaos ogrest dathura mont zinit dofus primordiaux an 789 wakfu cataclysme eaux"
    },
    {
      title: "Ère du Wakfu",
      type: "Histoire",
      href: "pages/histoire/histoire-ere-du-wakfu",
      summary: "Période de la Confrérie du Tofu et des aventures de Yugo.",
      keywords: "wakfu yugo confrérie tofu éliatrope nox qilby"
    },
    {
      title: "Retour des Eliatropes",
      type: "Histoire",
      href: "pages/histoire/histoire-retour-des-eliatropes",
      summary: "Yugo découvre ses origines, retrouve Adamaï et révèle l’existence des enfants éliatropes d’Emrub.",
      keywords: "retour des eliatropes éliatropes yugo adamai nox qilby emrub balthazar confrerie tofu wakfu"
    },
    {
      title: "Naissance des Éliotropes",
      type: "Histoire",
      href: "pages/histoire/histoire-naissance-des-eliotropes",
      summary: "Yugo utilise les six Dofus Eliatropes contre Ogrest et crée accidentellement le peuple des Éliotropes.",
      keywords: "naissance des eliotropes éliotropes yugo ogrest dofus eliatropes mont zinit oropo paradoxe temporel wakfu"
    },
    {
      title: "Fin du Chaos d'Ogrest",
      type: "Histoire",
      href: "pages/histoire/histoire-fin-du-chaos-ogrest",
      summary: "Yugo, Tristepin et Otomaï mettent fin au Chaos d’Ogrest en séparant l’ogre des six Dofus Primordiaux.",
      keywords: "fin chaos ogrest yugo tristepin otomai dofus primordiaux mont zinit shukrute royaume sadida wakfu"
    },
    {
      title: "Oropo, le dernier Éliotrope",
      type: "Histoire",
      href: "pages/histoire/histoire-oropo-dernier-eliotrope",
      summary: "Dernier Éliotrope, Oropo fonde la Fratrie des Oubliés et tente de renverser les Dieux.",
      keywords: "oropo dernier eliotrope éliotrope yugo fratrie oublies echo adamai nox ogrest hyperzaap inglorium wakfu"
    },
    {
      title: "Invasion des Nécromes",
      type: "Histoire",
      href: "pages/histoire/histoire-invasion-des-necromes",
      summary: "Toross Mordal ouvre les portails du Nécromonde et lance son armée contre le Royaume Sadida.",
      keywords: "invasion necromes nécromes toross mordal nora efrim yugo qilby lokus eliasphere royaume sadida wakfu"
    },
    {
      title: "Le retour du Comte Harebourg et l'Eliacube",
      type: "Histoire",
      href: "pages/histoire/histoire-retour-comte-harebourg-eliacube",
      summary: "Harebourg revient fusionné avec l’Eliacube et relance les ambitions de Frigost.",
      keywords: "retour comte harebourg eliacube éliacube frigost yugo amalia odessa crocro wakfu"
    },
    {
      title: "La Grande Vague",
      type: "Histoire",
      href: "pages/histoire/histoire-la-grande-vague",
      summary: "Une immense montée des eaux engloutit le Monde des Douze et ouvre la voie à l’Ère de Waven.",
      keywords: "grande vague waven monde apres monde des douze yugo grougalorasalar dofus source astrub havres cataclysme"
    },
    {
      title: "Ère du Waven",
      type: "Histoire",
      href: "pages/histoire/histoire-ere-du-waven",
      summary: "Le monde englouti et les suites des grands bouleversements du Krosmoz.",
      keywords: "waven monde englouti krosmoz"
    },
    {
      title: "Chronologie historique",
      type: "Chronologie",
      href: "pages/chronologies/chronologie-historique",
      summary: "Frise des grands événements du Krosmoz.",
      keywords: "événements timeline âge dofus wakfu waven ogrest"
    },
    {
      title: "Chronologie des œuvres",
      type: "Chronologie",
      href: "pages/chronologies/chronologie-oeuvres",
      summary: "Parcours des séries, jeux, mangas, webtoons et autres œuvres liées au Krosmoz.",
      keywords: "œuvres ankama wakfu dofus waven manga série webtoon"
    },
    {
      title: "Lexique",
      type: "Lexique",
      href: "pages/lexique",
      summary: "Definitions des lieux, peuples, energies, objets, entites et monstres du Krosmoz.",
      keywords: "lexique definitions wakfu stasis dofus shushu"
    },
    {
      title: "Régions",
      type: "Région",
      href: "pages/regions",
      summary: "Index des régions majeures du Krosmoz, des plans divins aux terres du Monde des Douze.",
      keywords: "régions lieux monde des douze mont zinit plan materiel ether arbre vagabonds pyramide ocre incarnam externam nécromonde amakna domaine sauvage kolizeum kolizéum royaume sadida montagnes koalaks kelba astrub cania bibliotemple mer d'asse ile brumes ile rok ile wabbits vulkania ile nowel crocuzko corcuzko ile minotoror bonta foire trool brakmar katrepat frigost royaume chuchoku sufokia abysses bilbyza pandala pandalousie shukrute srambad osavora enutrosor dimension obscure nimotopia valonia ereboria"
    },
    {
      title: "Plan Matériel",
      type: "Région",
      href: "pages/regions/plan-materiel",
      summary: "Immense espace physique du Krosmoz, composé de galaxies, de systèmes solaires, de planètes et de mondes habités comme le Monde des Douze.",
      keywords: "plan materiel monde physique krosmoz galaxies systemes solaires planetes monde des douze dofus primordiaux wakfu terraformation"
    },
    {
      title: "Mont Zinit",
      type: "Région",
      href: "pages/regions/mont-zinit",
      summary: "Plus haute montagne du Monde des Douze, dissimulant le Vaisseau Zinit et liée aux Eliatropes, à Ogrest et au Chaos d’Ogrest.",
      keywords: "mont zinit vaisseau zinit ogrest dathura chaos ogrest yugo tristepin otomai goultard éliatrope dofus éliatropes plage zinit slek smare phorreur shukrute"
    },
    {
      title: "Ether",
      type: "Région",
      href: "pages/regions/ether",
      summary: "Plan Éthéré entre le Plan Astral et le Plan Matériel, espace de transition abritant la Pyramide Ocre et l’Arbre des Vagabonds.",
      keywords: "ether plan ethere plan astral plan materiel lumes lemures pyramide ocre arbre des vagabonds prosperus bivoak kaliptus"
    },
    {
      title: "Arbre des Vagabonds",
      type: "Région",
      href: "pages/regions/arbre-vagabonds",
      summary: "Immense Kaliptus perdu au cœur de l’Ether, refuge mystique et halte protectrice pour les voyageurs du Krosmoz.",
      keywords: "arbre des vagabonds ether kaliptus grand arbre bivoak koalak voyageurs dimensions refuge krosmoz"
    },
    {
      title: "Pyramide Ocre",
      type: "Région",
      href: "pages/regions/pyramide-ocre",
      summary: "Structure mystique dérivant dans l’Ether, construite par Prosperus Elementor afin d’y sceller une Particule de Vide.",
      keywords: "pyramide ocre ether prosperus elementor particule de vide balance krosmique omnirune huppermage dame jhessica saharach portail"
    },
    {
      title: "Montagnes des Koalaks",
      type: "Région",
      href: "pages/regions/montagnes-koalaks",
      summary: "Massif sauvage du continent amaknéen, habité par les Koalaks et marqué par les forêts de Kaliptus, les Dragodindes et une faune incontrôlable.",
      keywords: "montagnes koalaks koalak kaliptus amakna canyon sauvage cimetiere primitif lacs enchantes foret kaliptus village eleveurs dragodindes crocodailles"
    },
    {
      title: "Foire du Trool",
      type: "Région",
      href: "pages/regions/foire-du-trool",
      summary: "Immense fête foraine de Cania créée par Léonzi Trool, célèbre pour ses attractions, ses jeux, le Gladiatrool et son accès au Monde de Nowel.",
      keywords: "foire trool foire du trool cania leonzi trool gladiatrool monde nowel attractions roulette bouftou course larves tofu smash koin koins boostache academie trool bonta"
    },
    {
      title: "Plaines de Cania",
      type: "Région",
      href: "pages/regions/cania",
      summary: "Vaste territoire situé entre Bonta, Astrub et les Landes de Sidimote, composé de plaines, de massifs rocheux, de villages isolés et de zones sauvages.",
      keywords: "cania plaines de cania lac champs porkass pics massif landes bois litneg bonta astrub sidimote kanigs dopeuls brigandins foire trool blops vetaurans malles outillees"
    },
    {
      title: "Bibliotemple",
      type: "Région",
      href: "pages/regions/bibliotemple",
      summary: "Sanctuaire consacré aux Mérydes dans la Plaine des Porkass, abritant l’Almanax et d’immenses archives spirituelles du Monde des Douze.",
      keywords: "bibliotemple merydes mérydes almanax mage ax theodoran ax yacinthe ax vermo xanamla jenry hones porkass saisons sanctuaire calendrier"
    },
    {
      title: "Domaine Sauvage",
      type: "Région",
      href: "pages/regions/domaine-sauvage",
      summary: "Immense pâturage vivant et hostile, peuplé de Bouftous, de Bworks, de ruines anciennes et de mystères non résolus.",
      keywords: "domaine sauvage paturage bouftous bworks bworkball boufbawl ruines mysteres enigmes monde des douze faune hostile"
    },
    {
      title: "Kolizéum",
      type: "Région",
      href: "pages/regions/kolizeum",
      summary: "Infrastructure majeure du PvP dans Dofus, dédiée aux combats équilibrés, aux ligues, à la cote et aux Kolizétons.",
      keywords: "kolizeum kolizéum pvp dofus combat joueurs trois contre trois cote ligues saisons kolizetons kolizétons galets arene arène tactique"
    },
    {
      title: "Royaume Sadida",
      type: "Région",
      href: "pages/regions/royaume-sadida",
      summary: "Royaume apparu après le Chaos d’Ogrest, construit autour de l’Arbre de Vie et marqué par la famille Sheran Sharm, Nox, les Nécromes et la Corruption.",
      keywords: "royaume sadida arbre de vie arbre de mort sheran sharm amalia armant aurora yugo nox wakfu harebourg ogrest nécromes eliasphere eliocalypse corruption stasis cavalier"
    },
    {
      title: "Île des Brumes",
      type: "Région",
      href: "pages/regions/ile-des-brumes",
      summary: "Île énigmatique entourée de légendes maritimes, de ruines antiques, de vestiges éliatropes et de secrets liés à Nox.",
      keywords: "ile des brumes brumes nox xelor éliatropes vestiges éliatropes nuit ebene ruines antiques brouillard ile inconnue donjons village maritime"
    },
    {
      title: "Île de Rok",
      type: "Région",
      href: "pages/regions/ile-de-rok",
      summary: "Sanctuaire huppermage isolé après les persécutions de l’an 567, abritant le Temple de l’Équilibre, une école d’Huppermagie et des savoirs magiques.",
      keywords: "ile de rok rok huppermages huppermagie temple equilibre forgemagie amakna gobernic chuchoteur chulien prosperus elementor chaos ogrest portail colosse pierre"
    },
    {
      title: "Royaume Chuchoku",
      type: "Région",
      href: "pages/regions/royaume-chuchoku",
      summary: "Royaume fondé par les Chuchoteurs sur la carcasse d’un gigantesque Craqueleur, entre falaises minérales, Mansots, Gloursons et échos de Frigost.",
      keywords: "royaume chuchoku chuchoteurs craqueleur osamodas osamosa inglorium mansots gloursons frigost mont torrideau banquise ecosystème carcasse colosse"
    },
    {
      title: "Kelba",
      type: "Région",
      href: "pages/regions/kelba",
      summary: "Territoire indépendant entre Amakna et Astrub, réputé pour son marché, ses Corbacs, ses Kroapules, Chez Kabrok et les attaques de bandits.",
      keywords: "kelba amakna astrub clan magik riktus kroapules corbacs kabrok miranda chez kabrok corbeau noir guilde chasseurs landes pics port contrebandiers marchands"
    },
    {
      title: "Incarnam",
      type: "Région",
      href: "pages/regions/incarnam",
      summary: "Plan spirituel suspendu au-dessus du Monde des Douze, où les âmes viennent s'incarner ou se réincarner avant de rejoindre le monde matériel.",
      keywords: "incarnam prysmaradoth ames incarnation reincarnation astrub kardorim hargnok milimulou ternette nhin kerubims kerubim crepin"
    },
    {
      title: "Externam",
      type: "Région",
      href: "pages/regions/externam",
      summary: "Royaume des morts où reposent les âmes ayant achevé leur cycle de réincarnation dans le Krosmoz.",
      keywords: "externam thanatena royaume morts ames reincarnation shukrute frigost belvedere ilyzaelle sentinelle eternelle hall des valeureux"
    },
    {
      title: "Nécromonde",
      type: "Région",
      href: "pages/regions/necromonde",
      summary: "Planète mourante vidée de son Wakfu, royaume de Toross Mordal et prison de la Grande Déesse Eliatrope.",
      keywords: "nécromonde toross mordal nécromes wakfu grande déesse éliatrope nora efrim dofus planete mourante"
    },
    {
      title: "Srambad",
      type: "Région",
      href: "pages/regions/srambad",
      summary: "Cité du mal associée au Dieu Sram, royaume des criminels, assassins et conspirateurs.",
      keywords: "srambad sram cite du mal reine des voleurs gein catacombres necrotiques haut tenebreux cour sombre venome dieu sram"
    },
    {
      title: "Osavora",
      type: "Région",
      href: "pages/regions/osavora",
      summary: "Dimension sauvage liée au Dieu Osamodas, située sur le dos de Gargandyas et dominée par la loi de la prédation.",
      keywords: "osavora osamodas gargandyas osavane rhoarims zarbivores kabombz osamandyas reprouve"
    },
    {
      title: "Enutrosor",
      type: "Région",
      href: "pages/regions/enutrosor",
      summary: "Royaume du Dieu Enutrof, coffre-fort céleste rempli d'or, de kamas, de mines et de confréries vouées à la richesse.",
      keywords: "enutrosor enutrof kamas or trésor quatrieme dimension koffrefors phorreurs phossile roi nidas reine des voleurs"
    },
    {
      title: "Dimension Obscure",
      type: "Région",
      href: "pages/regions/dimension-obscure",
      summary: "Dimension hostile plongée dans les ténèbres, royaume d’Ombre, des Obscuranti, de l’Obscurantis et de la Pyramide d’Ombre.",
      keywords: "dimension obscure ombre ereziah melkewel obscuranti obscurantis pyramide d'ombre multiman harebourg frigost sylargh tenebres corruption plan hostile"
    },
    {
      title: "Katrepat",
      type: "Région",
      href: "pages/regions/katrepat",
      summary: "Village maudit des Landes de Sidimote, plongé dans une nuit éternelle et marqué par les Vampyres, les goules et les Shushus.",
      keywords: "katrepat landes sidimote vampyre vampyro ombrage anerice shushu shushess goules rubilaxia chauffes souris"
    },
    {
      title: "Île aux Moines",
      type: "Région",
      href: "pages/regions/ile-aux-moines",
      summary: "Terre fermée entre Brâkmar et Sufokia, surnommée le Couvent Tripotant et hantée par des fantômes, des moines hostiles et des malédictions.",
      keywords: "ile aux moines couvent tripotant dhan sominik kraust nonne sliptorium ratacombes vignoble ignoble viticultistes sydonia brakmar sufokia fantomes"
    },
    {
      title: "Pandalousie",
      type: "Région",
      href: "pages/regions/pandalousie",
      summary: "Contrée légendaire pandalienne, paradis caché de bambous, de sérénité et d’abondance revenu des brumes durant l’ère du Wakfu.",
      keywords: "pandalousie pandala pandalien ginju pouddah shun gokong zang zang bambou lait de bambou plantalas pandissidans fleopards"
    },
    {
      title: "Mer d'Asse",
      type: "Région",
      href: "pages/regions/mer-dasse",
      summary: "Grande étendue maritime du Monde des Douze reliant Amakna, Sufokia, Pandala, Saharach, l’Île de Moon et des mystères engloutis.",
      keywords: "mer d'asse mer asse sufokia abysses temple éliotrope ile moon wabbits kartonpath pandala saharach aguabrial madrestam sarakech osakwa"
    },
    {
      title: "Abysses de Sufokia",
      type: "Région",
      href: "pages/regions/abysses-sufokia",
      summary: "Territoire englouti sous Sufokia, peuplé de ruines steamer, de Trithons, de créatures abyssales et de secrets antiques.",
      keywords: "abysses sufokia abysse mer d'asse steamers technomagie scaphandre trithons rlyugluglu temple éliotrope ruines englouties muldos"
    },
    {
      title: "Île des Wabbits",
      type: "Région",
      href: "pages/regions/ile-wabbits",
      summary: "Archipel de la Mer d’Asse envahi par le Wa Wabbit, ancien royaume des Lenalds devenu un territoire de Cawottes, de laboratoires et de donjons absurdes.",
      keywords: "ile wabbits wa wabbit lenalds cawotte madrestam lily myxomawose wobots tal kasha dofus ivoire weine potorose legumutants"
    },
    {
      title: "Archipel de Vulkania",
      type: "Région",
      href: "pages/regions/vulkania",
      summary: "Destination estivale volcanique ouverte entre Joullier et Fraouctor, liée à Grozilla, Grasmera, l'Agence Touriste et aux expéditions du Monde des Douze.",
      keywords: "vulkania archipel vulkania grozilla grasmera agence touriste joullier fraouctor volcan sous marin dragons dragoeufs dragœufs ile nowel plages tropicales ete estivale"
    },
    {
      title: "Île de Nowel",
      type: "Région",
      href: "pages/regions/ile-nowel",
      summary: "Destination hivernale saisonnière au nord-ouest d’Amakna, liée à Nicolas Nowel, Papa Nowel, Grozilla, Grasmera et aux Krokilles.",
      keywords: "ile nowel île nowel nicolas nowel papa nowel descendre javian amakna frigost djaul mer kantil grozilla grasmera krokilles novamaire neige hiver"
    },
    {
      title: "Crocuzko",
      type: "Région",
      href: "pages/regions/crocuzko",
      summary: "Île énigmatique absente des cartes amaknéennes, plongée dans une nuit éternelle et liée à des mystères temporels.",
      keywords: "crocuzko corcuzko ile mystérieuse cartes amakneennes portails magiques voyage temps nuit eternelle panthéon cultes vestiges phénomènes temporels"
    },
    {
      title: "Île du Minotoror",
      type: "Région",
      href: "pages/regions/ile-minotoror",
      summary: "Île mystérieuse à l’ouest du continent amaknéen, connue pour le Labyrinthe du Minotoror, le Minotoror, le Minotot et les rumeurs autour du Dofus Pourpre.",
      keywords: "ile minotoror île minotoror labyrinthe minotoror minotot dofus pourpre amakna sanctuaire antique dedale pièges salles secretes trésors"
    },
    {
      title: "Ereboria",
      type: "Région",
      href: "pages/regions/ereboria",
      summary: "Île maudite de l’Archipel de Valonia, dominée par un volcan et hantée par des morts-vivants liés à une ancienne malédiction.",
      keywords: "ereboria valonia albuera selma reen morts-vivants malédiction bourreau des dieux nascherite ephèdre cire momore marteaux aigris nimbos volcan"
    },
    {
      title: "Bilbyza",
      type: "Région",
      href: "pages/regions/bilbyza",
      summary: "Île tropicale au sud de Sufokia, transformée par le Grand Glucide après le Chaos d’Ogrest et entièrement tournée vers la fête.",
      keywords: "bilbyza sufokia gelee gelees gelax bilby king grand glucide chaos ogrest show gelax arene dansante palais marin gelaxieme dimension"
    },
    {
      title: "Nimotopia",
      type: "Région",
      href: "pages/regions/nimotopia",
      summary: "Île sanctuaire de Coqueline destinée à protéger les espèces animales et végétales les plus rares du Monde des Douze.",
      keywords: "nimotopia coqueline sanctuaire animalier chassouilleurs animaux especes rares ile otomai osamodas refuge arche"
    },
    {
      title: "Jeux",
      type: "Page",
      href: "jeux",
      summary: "Ban’Kama, les défis de Krosmozdle et le test de personnalité.",
      keywords: "jeux quiz jeu personnage krosmoz questions score"
    },
    {
      title: "Actualités",
      type: "Média",
      href: "#actualites",
      summary: "Dernières actualités sur la page d’accueil.",
      keywords: "news actualité ankama"
    },
    {
      title: "Vidéos du Krosmoz",
      type: "Média",
      href: "#videos",
      aliases: ["Vidéos"],
      summary: "Retrouvez les vidéos de Zaki Wakfu.",
      keywords: "youtube vidéo"
    },
    {
      title: "Chroniques",
      type: "Page",
      href: "chroniques",
      summary: "Rubrique des chroniques du Krosmoz."
    },
    {
      title: "Ban’Kama",
      type: "Jeu",
      href: "bankama",
      aliases: ["Ban’Kama • La patrouille anti-bots"],
      summary: "La patrouille anti-bots.",
      keywords: "ban kama bankama"
    },
    {
      title: "Krosmozdle",
      type: "Jeu",
      href: "hub-dle",
      aliases: ["Krosmoz DLE"],
      summary: "Choisir un défi quotidien parmi les quatre modes de jeu."
    },
    {
      title: "Classique DLE",
      type: "Jeu",
      href: "classique-dle",
      aliases: ["Krosmoz classique", "DLE classique"],
      summary: "Retrouver le personnage du jour grâce aux indices.",
      keywords: "krosmozdle"
    },
    {
      title: "Citation DLE",
      type: "Jeu",
      href: "citation-dle",
      aliases: ["DLE citation"],
      summary: "Identifier le personnage qui prononce la réplique du jour.",
      keywords: "krosmozdle répliques"
    },
    {
      title: "Splash DLE",
      type: "Jeu",
      href: "splash-dle",
      aliases: ["DLE splash"],
      summary: "Reconnaître le personnage à partir de son illustration.",
      keywords: "krosmozdle"
    },
    {
      title: "Quizdle",
      type: "Jeu",
      href: "quiz-dle",
      aliases: ["Quiz DLE", "DLE quiz"],
      summary: "Quiz quotidien avec une question sur les personnages, l'histoire, les lieux, les objets, les peuples et le lexique.",
      keywords: "quizdle krosmozdle quiz quotidien question personnages histoire lieux dofus wakfu waven"
    },
    {
      title: "Jeu personnage",
      type: "Jeu",
      href: "pages/jeux/jeu-personnage",
      summary: "Test pour decouvrir quel personnage du Krosmoz vous ressemble le plus.",
      keywords: "jeu personnage personnage resultat yugo nox amalia tristepin"
    },
    {
      title: "À propos",
      type: "Page",
      href: "pages/about/a-propos",
      summary: "Présentation du site Univers Krosmoz, de Zaki et des sources utilisées pour documenter les articles.",
      keywords: "a propos zaki sources ankama allskreen wiki role play dofus krosmoz otakia"
    },
    {
      title: "Contactez-nous",
      type: "Page",
      href: "contact",
      summary: "Formulaire de contact pour signaler une erreur, proposer une correction ou envoyer un message.",
      keywords: "contact message formulaire correction suggestion univers krosmoz"
    }
  ];

  const normalizeText = (value) => window.KROSMOZ?.helpers?.normalizeSearch?.(value) ?? String(value || "");
  const normalize = value => normalizeText(value).replace(/œ/g, "oe");

  const absoluteHref = (href) => new URL(href, siteRoot).href;
  const setSearchMessage = (resultsContainer, className, text) => {
    resultsContainer.replaceChildren();
    const message = document.createElement("p");
    message.className = className;
    message.textContent = text;
    resultsContainer.append(message);
  };

  const safeSearchHref = (href) => {
    try {
      const url = new URL(href, window.location.href);
      return ["http:", "https:", "file:"].includes(url.protocol) ? url.href : "#";
    } catch (error) {
      return "#";
    }
  };

  const slugify = (value) => normalizeText(value)
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

  const contextualTerms = new Set([
    "d",
    "dans",
    "de",
    "des",
    "du",
    "groupe",
    "groupes",
    "l",
    "la",
    "le",
    "les",
    "personnage",
    "personnages"
  ]);

  const getSearchTerms = (normalizedQuery) => {
    const terms = normalizedQuery.split(/\s+/).filter(term => term && term !== "-");
    if (terms.length <= 1) return terms;

    const filteredTerms = terms.filter((term) => !contextualTerms.has(term));
    return filteredTerms.length ? filteredTerms : terms;
  };

  // Une seule insertion, suppression, substitution ou inversion de lettres voisines.
  const oneTypo = (a, b) => {
    if (Math.abs(a.length - b.length) > 1 || a === b) return false;
    let i = 0;
    while (a[i] === b[i]) i++;
    if (a.length !== b.length) {
      return a.length > b.length ? a.slice(i + 1) === b.slice(i) : a.slice(i) === b.slice(i + 1);
    }
    return a.slice(i + 1) === b.slice(i + 1) ||
      (a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2));
  };

  // Après le premier écart, il reste au plus une opération à vérifier.
  const withinTwoTypos = (a, b) => {
    if (Math.abs(a.length - b.length) > 2 || a === b) return false;
    if (oneTypo(a, b)) return true;
    let i = 0;
    while (a[i] === b[i]) i++;
    const left = a.slice(i), right = b.slice(i);
    return oneTypo(left.slice(1), right) || oneTypo(left, right.slice(1)) ||
      oneTypo(left.slice(1), right.slice(1)) ||
      (left[0] === right[1] && left[1] === right[0] && oneTypo(left.slice(2), right.slice(2)));
  };

  // Après oneTypo, deux positions différentes à longueur égale indiquent une inversion.
  const isSwap = (a, b) => a.length === b.length && [...a].filter((letter, i) => letter !== b[i]).length === 2;

  // Sur un mot isolé, conserver le début du nom, sauf inversion des deux premières lettres.
  const plausibleTypo = (input, word, allowTwo = false) => {
    if (Math.abs(input.length - word.length) > (allowTwo ? 2 : 1)) return false;
    // Pour un nom court, une substitution suffit à changer de mot (café, cape).
    // Accepter seulement deux lettres inversées ou une lettre doublée.
    if (input.length <= 6) {
      if (input.length === word.length) {
        return oneTypo(input, word) && isSwap(input, word);
      }
      const longer = input.length > word.length ? input : word;
      const shorter = longer === input ? word : input;
      return [...longer].some((letter, i) => letter === longer[i + 1] &&
        longer.slice(0, i) + longer.slice(i + 1) === shorter);
    }
    if (oneTypo(input, word)) return input[0] === word[0] ||
      (input[0] === word[1] && input[1] === word[0]);
    if (!allowTwo || Math.min(input.length, word.length) < 7 || !withinTwoTypos(input, word)) return false;
    // Deux inversions peuvent toucher le début du mot (Bna'Kmaa).
    return input.slice(0, 3) === word.slice(0, 3) ||
      (input[0] === word[0] && input.length === word.length && retainsLetters(input, word));
  };

  // Tester un nom entier avant de découper une saisie en plusieurs fragments.
  // Les mots isolés des résumés et les surnoms de variantes ne sont pas des candidats.
  const resolveName = (entries, input, hasResults) => {
    if (!/^\p{L}{3,}$/u.test(input) || /^(..)\1$/u.test(input)) return;
    let choice;
    for (const entry of entries) {
      const name = entry.searchName || entry.shortName;
      if (!name || !oneTypo(input, name)) continue;
      // Sur les autres fiches, demander une inversion ou une omission interne.
      if (!entry.searchName && !isSwap(input, name) &&
        !(input.length + 1 === name.length && input.at(-1) === name.at(-1))) continue;
      if (!isSwap(input, name)) {
        if (hasResults || input[0] !== name[0]) continue;
        if (input.length === name.length) {
          // Une substitution doit conserver la structure du nom (éviter « craie » pour Crail).
          const i = [...input].findIndex((letter, index) => letter !== name[index]);
          const vowels = "aeiouy";
          if (vowels.includes(input[i]) !== vowels.includes(name[i])) continue;
          if (name.length === 3 && !["bp", "dt", "fv", "gk", "sz"].some(pair =>
            pair.includes(input[i]) && pair.includes(name[i]))) continue;
        } else if (name.length === 3 && (input.length !== 4 ||
          (!input.endsWith(name.at(-1)) && !(input.startsWith(name) && /[^aeiouy]{2}$/.test(input))))) continue;
      }
      if (choice && choice !== name) return;
      choice = name;
    }
    return choice;
  };

  // Regrouper les noms qui diffèrent au même endroit. Une ambiguïté ne
  // suffit pas pour corriger automatiquement un prénom ou un nom très court.
  const ambiguousNames = (entries, input) => {
    if (!/^\p{L}{3,}$/u.test(input) || contextualTerms.has(input) ||
      /^(?:[ivxlcdm]+|moi|toi|lui|eux|nous|vous|ils|elles)$/.test(input)) return [];
    const groups = new Map();
    for (const { searchName, shortName, normalizedTitle, type, title } of entries) {
      const meryde = type === "Almanax - Mérydes";
      const name = searchName || shortName || (type === "Lexique - Personnage" && normalizedTitle.split(" ")[0]);
      // Les prénoms seuls ne suffisent pas à reconstituer une lettre omise.
      if (!name || (name.length < 4 && !meryde) || name.length < input.length ||
        (!searchName && !shortName && name.length !== input.length) || !oneTypo(input, name)) continue;
      if (isSwap(input, name)) continue;
      let i = 0;
      while (i < input.length && name[i] === input[i]) i++;
      // Une voyelle ne suffit pas à transformer « duo » en Duf ou Duc.
      if (input.length <= 4 && input.length === name.length &&
        /[aeiouy]/.test(input[i]) !== /[aeiouy]/.test(name[i])) continue;
      const key = name.length + ":" + i;
      if (!groups.has(key)) groups.set(key, new Map());
      const group = groups.get(key);
      if (searchName || normalizedTitle === name || !group.has(name)) group.set(name, title);
    }
    const choices = [...groups.values()].filter(group => group.size >= 2).flatMap(group => [...group.values()]);
    return choices.length <= 5 ? choices : [];
  };

  const adjacentKeys = (a, b) => ["azertyuiop", "qsdfghjklm", "wxcvbn"].some(row =>
    row.includes(a + b) || row.includes(b + a));

  // En cas de doute, laisser choisir le nom sans modifier les liens ni la touche Entrée.
  const nameSuggestions = (entries, input, results) => {
    if (!/^\p{L}{2,}$/u.test(input) || contextualTerms.has(input)) return [];
    if (/^[ivxlcdm]+$/.test(input) || /^(moi|toi|lui|eux|nous|vous|ils|elles)$/.test(input)) return [];
    const first = results[0];
    const short = input.length <= 3;
    if (!short && (!first?.type.includes("Personnage") ||
      !first.normalizedTitle.startsWith(input + " "))) return [];
    const names = new Map();
    for (const { searchName: name, title } of entries) {
      if (name === input) return [];
      if (!name || !oneTypo(input, name)) continue;
      if (input.length === 2) {
        // Une seule lettre centrale manquante, avec les deux extrémités intactes.
        if (name.length !== 3 || input !== name[0] + name[2]) continue;
      } else if (input.length === 3) {
        if (name.length !== 3 || input[0] !== name[0]) continue;
        if (!isSwap(input, name)) {
          const i = input[1] !== name[1] ? 1 : 2;
          const pair = input[i] + name[i];
          if (i === 1 && /^[aeiouy]{2}$/.test(pair)) continue;
          const adjacent = adjacentKeys(input[i], name[i]);
          if (!adjacent && !/^[aeiouy]{2}$/.test(pair) && !(/^[cs]{2}$/.test(pair) && name.endsWith("h"))) continue;
        }
      } else if (name[0] !== input[0]) continue;
      names.set(name, title);
    }
    return names.size <= 2 ? [...names.values()] : [];
  };

  // Ne pas transformer un mot ordinaire en numéro de fiche (« démon wifi »).
  // Accepter aussi le numéro collé au titre, avant ou après celui-ci.
  const canMatchNumber = (form, query) => {
    if (!form.roman) return true;
    if (/(?:^| )[ivx]+(?: |$)/.test(query)) return true;
    const text = query.replaceAll(" ", "");
    const base = form.full.slice(0, -form.roman.length);
    // Si le numéro est intact et collé, tolérer une inversion dans le nom.
    const swapped = name => oneTypo(name, base) && isSwap(name, base);
    if ((text.startsWith(form.roman) && swapped(text.slice(form.roman.length))) ||
      (text.endsWith(form.roman) && swapped(text.slice(0, -form.roman.length)))) return true;
    return (text.startsWith(base) && /^[ivx]+$/.test(text.slice(base.length))) ||
      (text.endsWith(base) && /^[ivx]+$/.test(text.slice(0, -base.length)));
  };

  // Comparer les titres sans espaces avant le classement, même si les morceaux
  // de la saisie correspondent déjà à d’autres fiches (Triste pin, par exemple).
  const resolveSpacing = (entries, query, fuzzy = false) => {
    const compact = query.replaceAll(" ", "");
    if (compact.length < (fuzzy ? 7 : 4) || !/^[\p{L}\d]+$/u.test(compact)) return;
    const digits = compact.replace(/\D/g, "");
    const close = value => fuzzy && Math.abs(compact.length - value.length) <= 2 &&
      digits === value.replace(/\D/g, "") && withinTwoTypos(compact, value);
    const candidates = new Map();
    for (const entry of entries) {
      for (const form of entry.titleForms || []) {
        if (form.title === query) return;
        if (fuzzy && !canMatchNumber(form, query)) continue;
        if (fuzzy && !query.includes(" ")) {
          for (const word of form.words) {
            if (!digits && !/\d/.test(word) && plausibleTypo(compact, word, true)) candidates.set(word, word);
          }
        }
        const reversed = form.tokens.length > 1 && compact.length >= 7 &&
          (compact === form.reversed || (!query.includes(" ") && close(form.reversed)));
        const direct = compact === form.full || compact === form.compact ||
          (fuzzy && (form.words.length === 1 && !query.includes(" ")
            ? !digits && plausibleTypo(compact, form.compact, true) : close(form.compact)));
        if (!direct && !reversed) continue;
        // Une fiche et son alias inversé (Classique DLE / DLE Classique)
        // doivent compter comme un seul choix.
        const key = entry.titleForms[0].compact;
        const current = candidates.get(key);
        if (!current || form.title.length < current.length) candidates.set(key, form.title);
      }
    }
    if (candidates.size === 1) return candidates.values().next().value;
  };

  // Pour un mot court, préserver l'initiale et éviter les substitutions éloignées
  // en fin de mot (« soir », « voir » et « noix » ne désignent pas « noir »).
  const weakSubstitution = (part, word) => part.length === 4 && word.length === 4 &&
    !isSwap(part, word) && (part[0] !== word[0] ||
      (part[3] !== word[3] && !adjacentKeys(part[3], word[3])));

  const retainsLetters = (text, title) => {
    let letters = title;
    for (const letter of text) {
      if (!letters.includes(letter)) return false;
      letters = letters.replace(letter, "");
    }
    return true;
  };

  // Plusieurs fiches peuvent partager un nom abrégé. Seul un mot doit varier,
  // avec au moins trois lettres initiales communes (« Maître Hib... »).
  const shareNamePrefix = matches => {
    const [first, ...others] = matches.map(match => match.title.split(" "));
    if (others.some(words => words.length !== first.length)) return false;
    const index = first.findIndex((word, i) => others.some(words => words[i] !== word));
    if (index < 0 || others.some(words => words.some((word, i) => i !== index && word !== first[i]))) return false;
    const prefix = first[index].slice(0, 3);
    return prefix.length === 3 && others.every(words => words[index].startsWith(prefix));
  };

  // Découper la saisie selon les mots du titre, dans n’importe quel ordre.
  // Les articles et prépositions peuvent rester attachés au mot voisin ou être omis.
  const resolveJoinedTitle = (entries, query) => {
    const text = query.replaceAll(" ", "");
    if (text.length < 6 || !/^\p{L}+$/u.test(text)) return;
    // Garder les saisies courtes strictes et répartir les fautes sur tout le titre.
    const budget = text.length >= 11 ? 3 : text.length >= 8 ? 2 : text.length >= 7 ? 1 : 0;
    // Privilégier les préfixes fidèles avant les mots corrigés.
    const maxParts = text.length >= 12 ? 4 : text.length >= 10 ? 3 : text.length >= 8 ? 2 : 0;
    const maxMissing = 4;
    const typoPenalty = maxParts + 1;
    let best = Infinity;
    const candidates = new Map();
    for (const entry of entries) {
      // Les titres de presse et de vidéos sont souvent des phrases entières.
      // Ne pas essayer toutes leurs permutations de fragments.
      if (entry.normalizedSource) continue;
      for (const form of entry.titleForms || []) {
        const parts = Math.min(maxParts, form.words.length);
        const partialBudget = parts === 2 && text.length >= 9 ? 3 : Math.max(2, parts);
        const fullBudget = Math.max(budget, parts);
        const required = form.words.join("").length;
        if (form.words.length < 2 || text.length > form.full.length + fullBudget ||
          text.length < required - fullBudget - parts * maxMissing) continue;
        // Avec ou sans espaces, éviter de reconstruire deux fragments trop courts
        // (« pantalon » interprété comme « Panta[cour] Lon[g] »).
        if (form.words.length === 2 && text.length * 3 < required * 2) continue;
        if (!canMatchNumber(form, query)) continue;
        const tokens = form.tokens;
        // Borner les combinaisons pour les titres longs et les mots répétés.
        if (tokens.length > 8 || tokens.some(token => !/^\p{L}+$/u.test(token))) continue;
        const seen = new Map();
        const visit = (offset, used, errors, partial = 0, weak = false) => {
          const score = errors * typoPenalty + partial;
          if (score > best || errors > (partial ? partialBudget : fullBudget)) return;
          const state = ((offset * 256 + used) * (maxParts + 1) + partial) * 2 + Number(weak);
          if (seen.get(state) <= errors) return;
          seen.set(state, errors);
          if (offset === text.length) {
            if (tokens.some((word, i) => !(used & (1 << i)) && !contextualTerms.has(word))) return;
            // Une troisième faute sur deux mots abrégés n'est admise que si
            // toutes les lettres saisies existent dans le titre (buoftn nio).
            if (partial && parts === 2 && errors > 2 && !retainsLetters(text, form.title)) return;
            if (score < best) candidates.clear();
            best = score;
            const key = form.words.join(" ");
            if (!weak || !candidates.has(key)) candidates.set(key, { title: form.title, label: entry.title, weak });
            return;
          }
          for (let i = 0; i < tokens.length; i++) {
            if (used & (1 << i)) continue;
            const word = tokens[i];
            const next = used | (1 << i);
            if (text.startsWith(word, offset)) visit(offset + word.length, next, errors, partial, weak);
            if (word.length < 3 || contextualTerms.has(word)) continue;
            if (partial < parts && score + 1 <= best && errors <= partialBudget) {
              // Une fin manquante ne consomme pas le budget de fautes.
              const end = Math.min(word.length - 1, text.length - offset + 1);
              for (let length = Math.max(2, word.length - maxMissing); length <= end; length++) {
                const prefix = word.slice(0, length);
                if (text.startsWith(prefix, offset)) visit(offset + length, next, errors, partial + 1, weak);
                if (length < 3 || errors >= partialBudget || score + 1 + typoPenalty > best) continue;
                for (let size = Math.max(3, length - 1); size <= length + 1 && offset + size <= text.length; size++) {
                  const part = text.slice(offset, offset + size);
                  // Sur trois lettres, ne corriger qu'une inversion ou une lettre doublée.
                  if (length === 3) {
                    if (size === 3 && part !== prefix[1] + prefix[0] + prefix[2] &&
                      part !== prefix[0] + prefix[2] + prefix[1]) continue;
                    if (size === 4 && !/(.)\1/.test(part)) continue;
                  }
                  if (oneTypo(part, prefix)) visit(offset + size, next, errors + 1, partial + 1,
                    weak || weakSubstitution(part, prefix));
                }
              }
            }
            const remaining = (partial ? partialBudget : fullBudget) - errors;
            if (score + typoPenalty > best || remaining <= 0) continue;
            const limit = Math.min(Math.floor((best - score) / typoPenalty), remaining, word.length >= 6 ? 2 : 1);
            for (let size = word.length - limit; size <= word.length + limit && offset + size <= text.length; size++) {
              const part = text.slice(offset, offset + size);
              if (oneTypo(part, word)) visit(offset + size, next, errors + 1, partial,
                weak || weakSubstitution(part, word));
              else if (limit === 2 && withinTwoTypos(part, word)) visit(offset + size, next, errors + 2, partial, weak);
            }
          }
        };
        visit(0, 0, 0);
      }
    }
    if (!candidates.size) return;
    const matches = [...candidates.values()].filter(candidate => !candidate.weak);
    if (!matches.length) return { blocked: true };
    if (matches.length === 1) return matches[0];
    // Une lettre conservée mais déplacée peut distinguer deux préfixes identiques.
    // Par exemple, seul Hibouf contient le « f » de « hibfu ».
    if (best % typoPenalty) {
      const complete = matches.filter(({ title }) => retainsLetters(text, title));
      if (complete.length === 1) return complete[0];
    }
    const closePair = matches.length === 2 && best >= typoPenalty && oneTypo(matches[0].title, matches[1].title);
    if (closePair || (best % typoPenalty && matches.length <= 5 && shareNamePrefix(matches))) {
      const choices = [...new Set(matches.map(candidate => candidate.label))];
      if (choices.length > 1) return { choices };
    }
  };

  // Retrouver l’ordre du titre sans imposer les articles ni deviner entre deux titres.
  const resolveTitle = (entries, query, terms, allowTypo = false) => {
    if (!allowTypo && terms.length < 2) return;
    // Accepter la même fin courte que dans la saisie collée (« emeraude do »).
    const shortEnd = !allowTypo && terms.join("").length >= 9 && /^\p{L}{2}$/u.test(terms.at(-1));
    if (!(shortEnd ? terms.slice(0, -1) : terms).every(term => /^\p{L}{3,}$/u.test(term))) return;
    let choice;
    for (const entry of entries) {
      for (const form of entry.titleForms || []) {
        const { title, words } = form;
        if (words.length !== terms.length && !(allowTypo && terms.length === 1)) continue;
        if (allowTypo && !canMatchNumber(form, query)) continue;
        if (title === query) return;
        if (allowTypo && terms.length === 1) {
          for (const word of words) {
            if (terms[0].length < 4 || !plausibleTypo(terms[0], word)) continue;
            if (choice && choice.title !== word) return;
            choice = { title: word };
          }
          continue;
        }
        const ordered = [];
        let errors = 0;
        for (const term of terms) {
          let index = words.findIndex((word, i) => !ordered[i] && word.startsWith(term));
          if (index < 0 && allowTypo && term.length >= 4 && !errors) {
            index = words.findIndex((word, i) => !ordered[i] && oneTypo(term, word));
            errors++;
          }
          if (index < 0) break;
          ordered[index] = term;
        }
        if (ordered.filter(Boolean).length !== words.length || Boolean(errors) !== allowTypo) continue;
        const key = words.join(" ");
        if (choice && choice.key !== key) return;
        if (!choice || title.length < choice.title.length) choice = { title, key, ordered };
      }
    }
    return choice;
  };

  // Compléter le dernier mot seulement si les titres concordent sur sa suite.
  // « dofus emer » désigne Émeraude, tandis que « dofus e » reste ambigu.
  const completeTitleTerms = (entries, query, terms) => {
    const prefix = terms.at(-1);
    if (terms.length < 2 || prefix.length < 3 || !query.endsWith(prefix)) return terms;
    let completion;
    for (const { normalizedTitle } of entries) {
      if (!normalizedTitle?.startsWith(query)) continue;
      const suffix = normalizedTitle.slice(query.length).match(/^\p{L}+/u)?.[0];
      if (!suffix || (completion && completion !== suffix)) return terms;
      completion = suffix;
    }
    return completion ? [...terms.slice(0, -1), prefix + completion] : terms;
  };

  const textIncludesTerm = (text, term) => {
    if (!term) return true;
    if (text.includes(term)) return true;
    if (term.endsWith("s") && term.length > 3 && text.includes(term.slice(0, -1))) return true;
    return false;
  };

  const createBaseEntries = () => seedEntries.map((entry) => ({
    ...entry,
    href: absoluteHref(entry.href),
    searchText: normalize(`${entry.title} ${entry.type} ${entry.summary} ${entry.keywords || ""}`)
  }));

  const videoSection = "#videos";
  const withoutTrailingTags = title => title.replace(/(?:\s+#[\p{L}\p{M}\p{N}_]+)+\s*$/u, "");
  const publicationDate = new Intl.DateTimeFormat("fr-FR", { dateStyle: "medium", timeZone: "Europe/Paris" });
  // Un numéro qualifie le libellé qui le précède, jamais une date, un
  // minutage ou une autre partie du titre. Conserver les épisodes groupés.
  const numberedParts = text => Array.from(
    text.matchAll(/\b(episode|saison|livre|numero|tome|recit|version)s?\s*(?:n[°º]\s*)?(\d+(?:\.\d+)*(?:(?:\s*(?:&|et|,)\s*)\d+)*)/g),
    ([, label, numbers]) => numbers.split(/\s*(?:&|et|,)\s*/).map(number => label + " " + number)
  ).flat();
  const normalizeNumbers = query => query.replace(/\b([a-z]{4,})\s+(?=\d)/g, (original, word) => {
    const label = ["episode", "saison", "livre", "numero", "tome", "recit", "version"]
      .find(name => name.startsWith(word) || oneTypo(word, name));
    return label && word !== label + "s" ? label + " " : original;
  });

  // Les signes de ponctuation d'un titre ne sont pas des mots à corriger.
  // Une version, en revanche, reste un seul identifiant.
  const titleTokens = text => text.match(/\d+(?:\.\d+)+|[\p{L}\p{N}]+/gu) || [];
  const titleForm = title => {
    const tokens = titleTokens(title);
    const full = tokens.join("");
    return {
      title, tokens, full, words: getSearchTerms(tokens.join(" ")),
      roman: title.match(/ ([ivx]+)$/)?.[1],
      compact: /^(?:le|la|les) /.test(title) ? full.slice(tokens[0].length) : full,
      reversed: tokens.slice().reverse().join(""),
      numbers: numberedParts(title)
    };
  };

  // Chercher d'abord un titre entier. Pour une requête plus courte que le
  // titre, n'élargir la recherche qu'en l'absence de résultats. Chaque mot
  // doit correspondre à un mot distinct, y compris dans les titres longs.
  const nearbyTitle = (entries, input, allowExtra = false) => {
    const tokens = titleTokens(input);
    const words = getSearchTerms(tokens.join(" "));
    if (!tokens.length || (tokens.length === 1 && (!allowExtra || tokens[0].length < 5))) return;
    const numbers = numberedParts(input);
    let best = Infinity;
    const candidates = new Map();
    for (const entry of entries) {
      for (const form of entry.titleForms || []) {
        // Si tous les mots sont présents, conserver aussi les articles et
        // les termes comme « personnage », qui peuvent eux-mêmes être mal saisis.
        const complete = form.tokens.length === tokens.length;
        const terms = complete ? tokens : words;
        const extra = complete ? 0 : form.words.length - terms.length;
        if (extra < 0 || (!allowExtra && extra) || extra > best ||
          !numbers.every(number => form.numbers.includes(number)) || !canMatchNumber(form, input)) continue;
        if (terms.length === 1 && !entry.normalizedSource &&
          entry.type !== "Almanax - Mérydes" && !entry.type.startsWith("Lexique - ")) continue;
        const available = (complete ? form.tokens : form.words).slice();
        const missing = [];
        for (const term of terms) {
          let index = available.indexOf(term);
          if (index < 0 && /^[aeiouyh]/.test(term)) {
            index = available.findIndex(word => word === "l" + term || word === "d" + term);
          }
          if (index >= 0) available.splice(index, 1);
          else missing.push(term);
        }
        if (missing.length > 2) continue;
        let errors = 0;
        let prefixes = 0;
        for (const term of missing) {
          if (!/^\p{L}+$/u.test(term)) break;
          let index = term.length >= 3 ? available.findIndex(word => word.startsWith(term)) : -1;
          if (index >= 0) prefixes++;
          else {
            index = available.findIndex(word => {
              if (!/^\p{L}+$/u.test(word) || !oneTypo(term, word)) return false;
              if (terms.length === 1) return plausibleTypo(term, word) ||
                (word.length >= 6 && word[0] === term[0] && word.length !== term.length);
              if (Math.min(term.length, word.length) < 3) {
                return terms.length >= 3 && term.length === 2 && word.length === 2 && term[1] === word[1];
              }
              return isSwap(term, word) || (term[0] === word[0] && !weakSubstitution(term, word));
            });
            if (index < 0) break;
            errors++;
          }
          available.splice(index, 1);
        }
        if (errors + prefixes !== missing.length ||
          (terms.length > 1 && errors === terms.length && terms.join("").length < 9)) continue;
        // « Jen Hones Jr. » est déjà un préfixe valable. Ne surtout pas
        // remplacer Jr. par Sr. pour obtenir une autre correspondance.
        if (!allowExtra && !errors) return;
        const score = extra + errors * 2 + prefixes;
        if (score > best) continue;
        if (score < best) candidates.clear();
        best = score;
        // Une fiche et sa définition (« Le Dolmanax » et « Dolmanax »)
        // conduisent à la même recherche. Ne proposer qu'un seul bouton.
        const key = entry.normalizedTitle.replace(/^(?:le|la|les) /, "");
        if (!candidates.has(key)) candidates.set(key, { title: form.title, label: entry.title });
      }
    }
    if (candidates.size === 1) return candidates.values().next().value;
    if (allowExtra && candidates.size >= 2 && candidates.size <= 5) {
      return { choices: [...candidates.values()].map(candidate => candidate.label) };
    }
  };
  const buildPublicationEntries = (items) => {
    const entries = [];
    for (const item of items) {
      if (!item?.title || !item.source) continue;
      const article = item.kind === "article";
      const short = item.kind === "short";
      if (!article && ((!short && item.kind !== "video") || !/^[\w-]{11}$/.test(item.id || ""))) continue;
      const external = article || Boolean(item.href);
      if (external && (!/^https:\/\//i.test(item.href) || safeSearchHref(item.href) === "#")) continue;
      const label = article ? "Actualité" : short ? "Short" : "Vidéo";
      const type = `${label} - ${item.source}`;
      const keywords = article ? "article actualités news" : "vidéo youtube";
      const timestamp = Date.parse(item.date);
      const date = Number.isFinite(timestamp) ? publicationDate.format(timestamp) : "";
      const title = short ? withoutTrailingTags(item.title) : item.title;
      const normalizedTitle = normalize(title);
      entries.push({
        title, type, normalizedTitle,
        titleForms: [titleForm(normalizedTitle)],
        normalizedSource: normalize(item.source),
        searchText: normalize([title, type, keywords, item.kicker, item.text, date, ...(item.keywords || [])].join(" ")),
        summary: [date, item.text].filter(Boolean).join(" · "),
        excerpts: [item.kicker],
        keywords: [keywords, ...(item.keywords || [])].join(" "),
        published: timestamp || 0,
        ...(external ? { href: item.href, external: true } :
          { href: absoluteHref(videoSection), searchSection: videoSection, videoId: item.id })
      });
    }
    return entries;
  };

  const getStaticSearchEntries = () => {
    if (!Array.isArray(window.KROSMOZ_SEARCH_DATA)) {
      return [];
    }

    // La rubrique pilote l'ouverture sur place, le lien reste utilisable dans un autre onglet.
    const sections = window.KROSMOZ_SEARCH_SECTIONS || [];
    const cards = sections.flatMap(({ type, href, entries }) => {
      const [searchSection] = href.split("#");
      return entries.map(({ title, summary, family, href: entryHref }) => ({
        title, family, type, href: entryHref || href, searchSection, summary: family ? `Famille · ${family}` : summary
      }));
    });
    const links = window.KROSMOZ_SEARCH_LINKS || [];
    return [...links, ...window.KROSMOZ_SEARCH_DATA, ...cards].map((entry) => {
      let summary = entry.summary || "";
      if (entry.type.startsWith("Galerie - ")) {
        const subject = summary.split(" · ")[0];
        summary = {
          "Arbre des affinités": "Illustration de l’arbre des affinités",
          "Région": entry.title.includes(" - ") ? "Illustration d’une sous-zone de la région" : "Illustration de la région",
          "Personnage": "Illustration du personnage",
          "Groupe": "Illustration du groupe"
        }[subject] || subject;
      }
      if (entry.type === "Personnage") {
        // La description SEO générique cite les trois jeux sans établir de lien.
        summary = summary
          .replace(/^Découvrez .+, personnage du Krosmoz : biographie, rôle, groupe, univers et liens avec l'histoire de Dofus, Wakfu et Waven\.$/, "")
          .replace(/^Découvrez .+, personnage du Krosmoz : (.+), classe, groupe, univers et biographie\.$/, "$1");
      }
      if (summary.endsWith("...")) {
        const prefix = summary.slice(0, -3);
        const start = entry.keywords?.indexOf(prefix) ?? -1;
        summary = start >= 0 ? entry.keywords.slice(start) : prefix.replace(/\s+\S+$/, "") + "…";
      }
      return {
        title: entry.title,
        type: entry.type,
        searchSection: entry.searchSection,
        aliases: entry.aliases,
        keywords: entry.keywords,
        family: entry.family,
        href: absoluteHref(entry.href),
        summary,
        searchText: normalize(`${entry.title} ${entry.type} ${summary} ${entry.keywords || ""}`)
      };
    });
  };

  const ensureStaticSearchData = () => {
    if (Array.isArray(window.KROSMOZ_SEARCH_DATA)) {
      return Promise.resolve();
    }

    return new Promise((resolve) => {
      let attempts = 0;
      const waitForData = () => {
        if (Array.isArray(window.KROSMOZ_SEARCH_DATA) || attempts >= 40) {
          resolve();
          return;
        }

        attempts += 1;
        window.setTimeout(waitForData, 50);
      };

      if (document.querySelector('script[data-krosmoz-search-data]')) {
        waitForData();
        return;
      }

      const script = document.createElement("script");
      script.src = new URL("data/search/search-data.js?v=60cad8cdd2", siteRoot).href;
      script.dataset.krosmozSearchData = "true";
      script.addEventListener("load", waitForData, { once: true });
      script.addEventListener("error", resolve, { once: true });
      document.head.append(script);
    });
  };

  const buildIndexCardEntries = async () => {
    const { relatedCharacters, groupCards } = await window.KROSMOZ.helpers.loadCharacterIndex();
    const characterEntries = relatedCharacters.map((card) => {
      const groups = card.groups.join(", ");
      const universes = card.universeLabel.replace(/\|\|/g, ", ");
      const summary = [card.subtitle, card.role, card.groups[0]].filter(Boolean).join(" · ");

      return {
        title: card.name,
        type: "Personnage",
        href: absoluteHref(`pages/personnages/${card.href}`),
        summary,
        keywords: card.keywords,
        excerpts: [card.subtitle, groups, universes && [card.subtitle, `Univers · ${universes}`].filter(Boolean).join(" · ")],
        searchText: normalize([card.name, card.subtitle, card.role, groups, universes, card.keywords, "biographie"].join(" "))
      };
    });

    const groupEntries = groupCards.map((card) => ({
      title: card.name,
      type: "Groupe",
      href: absoluteHref(`pages/groupes/${card.href}`),
      summary: card.subtitle,
      keywords: card.keywords,
      searchText: normalize(`${card.name} ${card.subtitle} ${card.keywords || ""} ${card.universe || ""}`)
    }));

    return [...characterEntries, ...groupEntries];
  };

  const buildLexiconEntries = async () => {
    const sources = [
      ["KROSMOZ_LEXICON_ENTRIES", "data/lexique/entries.js?v=f9ae1d79d5"],
      ["KROSMOZ_CHRONICLE_LEXICON_ENTRIES", "data/lexique/chronicle-entries.js?v=7fdd0ca3e8"]
    ];
    // Une source indisponible ne doit pas masquer les entrées de l'autre.
    await Promise.allSettled(sources.map(([key, file]) => {
      if (Array.isArray(window[key])) return Promise.resolve();
      return new Promise((resolve, reject) => {
        const script = document.createElement("script");
        script.src = new URL(file, siteRoot).href;
        script.addEventListener("load", resolve, { once: true });
        script.addEventListener("error", () => reject(new Error("Impossible de charger le lexique")), { once: true });
        document.head.append(script);
      });
    }));
    if (!sources.some(([key]) => Array.isArray(window[key]))) throw new Error("Impossible de charger le lexique");
    const entries = new Map();
    sources.forEach(([key]) => {
      (Array.isArray(window[key]) ? window[key] : []).forEach(entry => {
        const id = entry.id || slugify(entry.title);
        if (!entries.has(id)) entries.set(id, entry);
      });
    });
    return Array.from(entries, ([id, entry]) => {
      const title = entry.title || "Entrée du lexique";
      const category = entry.type || entry.category || "Lexique";
      const description = entry.description || "";

      return {
        title,
        type: `Lexique - ${category}`,
        href: absoluteHref(`pages/lexique?q=${encodeURIComponent(title)}#${id}`),
        summary: description,
        otherNames: entry.aliases,
        normalizedOtherNames: entry.aliases?.map(normalize),
        linkedTitles: Object.values(entry.links || {}),
        searchText: normalize([title, ...(entry.aliases || []), category, description, ...Object.values(entry.links || {})].join(" "))
      };
    });
  };

  let indexPromise;
  const loadIndex = () => {
    if (!indexPromise) {
      indexPromise = Promise.allSettled([
        Promise.resolve(createBaseEntries()),
        ensureStaticSearchData().then(getStaticSearchEntries),
        buildIndexCardEntries(),
        buildLexiconEntries()
      ]).then((groups) => {
        const entries = groups.flatMap((group) => group.status === "fulfilled" ? group.value : []);
        const index = new Map();
        for (const entry of entries) {
          // Une même lecture peut être nommée autrement dans la frise ou le catalogue.
          const key = entry.type === "Histoire" || entry.type === "Lecture"
            ? entry.href : `${entry.type}|${entry.title}|${entry.href}|${entry.family || ""}`;
          const existing = index.get(key);
          if (existing) {
            if (!existing.summary || existing.summary === "Accéder à la fiche complète de l’œuvre.") {
              existing.summary = entry.summary;
            }
            existing.searchText += " " + entry.searchText;
            if (entry.keywords) existing.keywords = [existing.keywords, entry.keywords].join(" ");
            existing.excerpts = [...(existing.excerpts || []), ...(entry.excerpts || [entry.summary])];
            if (entry.title !== existing.title || entry.aliases?.length) {
              existing.aliases = [...(existing.aliases || []), entry.title, ...(entry.aliases || [])];
            }
          } else {
            index.set(key, entry);
          }
        }
        for (const entry of index.values()) {
          entry.normalizedTitle = normalize(entry.title);
          const firstName = entry.normalizedTitle.split(" ")[0];
          const named = entry.type === "Personnage" ||
            (["Bestiaire - Monstres", "Bestiaire - Boss", "Lexique - Peuples"].includes(entry.type) &&
              firstName === entry.normalizedTitle);
          if (named && /^\p{L}{3,}$/u.test(firstName) && !contextualTerms.has(firstName)) {
            entry.searchName = firstName;
          }
          if (!entry.searchName && /^(?:Almanax - |Lexique|Galerie - |Artefact - |Région|Jeu|Media|Média|Page)/.test(entry.type)) {
            const name = entry.normalizedTitle.replace(/^(?:le|la|les) /, "");
            if (/^\p{L}{3,}$/u.test(name) && !contextualTerms.has(name)) entry.shortName = name;
          }
          if (entry.aliases?.length) {
            entry.aliases = [...new Set(entry.aliases)].filter(title => title !== entry.title);
            entry.normalizedAliases = entry.aliases.map(normalize);
            entry.searchText += " " + entry.normalizedAliases.join(" ");
          }
          entry.titleForms = [entry.normalizedTitle, ...(entry.normalizedAliases || [])].map(titleForm);
          if (entry.href.endsWith("-biographie")) {
            entry.searchText += " biographie";
            const main = index.get(`${entry.type}|${entry.title}|${entry.href.replace(/-biographie$/, "")}|`);
            if (main?.summary && main.summary.startsWith(entry.summary.replace(/…$/, ""))) {
              entry.excerpts = [main.summary];
              entry.summary = `Histoire détaillée · ${entry.title}`;
            }
          }
        }
        const works = new Map();
        for (const entry of index.values()) {
          if (entry.href.includes("/chronologies/oeuvre-detail?work=")) {
            works.set(new URL(entry.href).searchParams.get("work"), entry);
          }
        }
        for (const entry of index.values()) {
          if (entry.type !== "Lecture") continue;
          const work = works.get(new URL(entry.href).pathname.split("/").pop());
          if (!work || work.normalizedTitle !== entry.normalizedTitle) continue;
          entry.work = work;
          if (entry.summary === "Accéder à la fiche complète de l’œuvre.") {
            entry.searchText = entry.searchText.replace(normalize(entry.summary), normalize(work.summary));
            entry.summary = work.summary;
          }
        }
        return [...index.values()];
      });
    }
    return indexPromise;
  };

  const priorityByType = {
    Personnage: 24,
    Région: 23,
    Groupe: 23,
    Lexique: 22,
    Bestiaire: 16,
    Almanax: 16,
    Monstre: 16,
    Artefact: 15,
    Œuvre: 15,
    Chronique: 15,
    Tome: 14,
    Récit: 14,
    Lecture: 8,
    Page: 4,
    Histoire: 3,
    Carte: 2,
    Chronologie: 1
  };

  const scoreEntry = (entry, terms) => {
    const title = entry.normalizedTitle;
    const words = title.split(" ");
    const typeRoot = entry.type.split(" - ")[0];
    let score = priorityByType[typeRoot] || 0;
    if (entry.href.endsWith("-biographie")) score += terms.includes("biographie") ? 10 : -1;

    terms.forEach((term) => {
      if (words.includes(term)) score += 50;
      else if (title.startsWith(term)) score += 45;
      else if (title.includes(term)) score += 25;
      else if (normalize(entry.summary).includes(term)) score += 24;
    });

    return score;
  };

  // Choisir le passage qui explique le résultat avant de raccourcir la description.
  const focusedExcerpt = (entry, terms) => {
    let text = entry.summary || "";
    let best = 0;
    for (const candidate of [...(entry.excerpts || []), text]) {
      if (!candidate || candidate === entry.title) continue;
      const normalized = normalize(candidate);
      const hits = terms.filter(term => normalized.includes(term)).length;
      if (hits > best) {
        text = candidate;
        best = hits;
        if (hits === terms.length) break;
      }
    }

    text = text.replace(/\s+/g, " ").trim();
    const limit = 170;
    if (text.length <= limit) return text;
    const normalized = normalize(text);
    const focus = Math.max(0, ...terms.map(term => normalized.indexOf(term)));
    let start = 0;
    if (focus >= limit - 25) {
      const sentence = text.lastIndexOf(". ", focus) + 2;
      start = sentence > 1 && focus - sentence < 100 ? sentence : text.lastIndexOf(" ", focus - 55) + 1;
    }
    const prefix = start ? "…" : "";
    if (start + limit >= text.length) return prefix + text.slice(start);
    const end = text.lastIndexOf(" ", start + limit);
    const fragment = text.slice(start, end > start ? end : start + limit);
    if (/[.!?…]$/.test(fragment)) return prefix + fragment;
    const sentenceEnd = fragment.lastIndexOf(". ");
    if (sentenceEnd >= Math.max(60, focus - start)) return prefix + fragment.slice(0, sentenceEnd + 1);
    return prefix + fragment.replace(/[,;:]$/, "") + "…";
  };

  const resultSummary = (entry, terms, section = entry.type) => {
    const heading = normalize(`${entry.title} ${section}`);
    const excerpt = focusedExcerpt(entry, terms.filter(term => !heading.includes(term)));
    const visible = normalize(`${entry.title} ${section} ${excerpt}`);
    let missing = terms.filter(term => !visible.includes(term));
    if (!missing.length) return excerpt;

    const parts = [excerpt];
    for (const [label, values] of [["Autre nom", entry.otherNames || entry.aliases], ["Fiche liée", entry.linkedTitles]]) {
      for (const value of values || []) {
        const normalized = normalize(value);
        if (!missing.some(term => normalized.includes(term))) continue;
        parts.push(label, value);
        missing = missing.filter(term => !normalized.includes(term));
        if (!missing.length) return parts.filter(Boolean).join(" · ");
      }
    }

    // Les termes peuvent venir de passages différents. Conserver en priorité
    // l'orthographe originale, y compris les apostrophes et traits d'union.
    const words = [entry.summary, ...(entry.excerpts || []), entry.keywords, entry.searchText]
      .filter(Boolean).join(" ").split(/[\s|]+/);
    const matches = new Set(missing.map(term => {
      const word = words.find(value => normalize(value).includes(term));
      return word?.replace(/[,;:!?….]+$/u, "");
    }).filter(Boolean));
    if (matches.size) parts.push(matches.size === 1 ? "Mot-clé" : "Mots-clés", ...matches);
    return parts.filter(Boolean).join(" · ");
  };

  // La rubrique précise le périmètre, elle ne fait pas partie du titre à corriger.
  const searchScopes = new Map([
    ["lexique", "Lexique - "], ["almanax", "Almanax - "], ["meryde", "Almanax - "],
    ["illustration", "Galerie - "], ["galerie", "Galerie - "], ["image", "Galerie - "],
    ["portrait", "Galerie - Portrait"], ["carte", "Galerie - Carte"], ["banniere", "Galerie - Bannière"],
    ["chronologie", "Histoire"], ["chronique", "Chronique"], ["lecture", "Lecture"],
    ["artefact", "Artefact - "], ["region", "Région"], ["oeuvre", "Œuvre"],
    ["video", "Vidéo - "], ["short", "Short - "], ["article", "Actualité - "], ["actualite", "Actualité - "]
  ]);
  const searchScope = (entries, raw) => {
    const [prefix, ...rest] = raw.split(" ");
    const type = searchScopes.get(prefix);
    if (!type || !rest.length || entries.some(entry => entry.normalizedTitle === raw)) return;
    const selected = entries.filter(entry => entry.type.startsWith(type));
    if (type === "Lecture") selected.push(...selected.map(entry => entry.work).filter(Boolean));
    return { entries: selected, query: rest.join(" ") };
  };

  const renderResults = (resultsContainer, entries, query, corrected = false) => {
    const raw = normalizeNumbers(normalize(withoutTrailingTags(query)));
    const scope = !corrected && searchScope(entries, raw);
    if (scope) return renderResults(resultsContainer, scope.entries, scope.query);
    const input = resolveSpacing(entries, raw) || raw;
    const typed = getSearchTerms(input);
    const resolved = resolveTitle(entries, input, typed);
    const titleQuery = resolved?.title || input;
    // Employer le titre complet du groupe pour classer aussi les liens secondaires.
    const group = typed.length > 1 && entries.find(entry => entry.type === "Groupe" &&
      entry.normalizedTitle.replace(/^(?:le|la|les) /, "") === titleQuery);
    const normalizedQuery = group?.normalizedTitle || titleQuery;
    const terms = resolved ? getSearchTerms(normalizedQuery) : typed;
    if (!terms.length) {
      setSearchMessage(resultsContainer, "krosmoz-search-empty", "Recherchez une fiche, une œuvre, une vidéo ou une actualité.");
      return;
    }
    if (!corrected && !resolved && !group && terms.length > 1 &&
      !entries.some(entry => entry.normalizedTitle === input || entry.normalizedAliases?.includes(input))) {
      const closest = nearbyTitle(entries, input);
      if (closest) return renderResults(resultsContainer, entries, closest.title, true);
    }

    // Pour une source comme DOFUS, garder une place pour sa dernière publication
    // derrière les titres exacts, même si des centaines de fiches la citent.
    // Les intitulés de la frise peuvent différer du titre du récit associé.
    const events = [];
    if (terms.length > 1 && terms.at(-1).length >= 3) {
      for (const entry of entries) {
        if (entry.type !== "Histoire") continue;
        for (const normalizedTitle of entry.normalizedAliases || []) {
          if (normalizedTitle.startsWith(normalizedQuery)) events.push({ normalizedTitle });
        }
      }
    }
    const searchTerms = completeTitleTerms(events.length ? events : entries, normalizedQuery, terms);
    const eventWords = events.length ? searchTerms.filter(term => /^\p{L}{3,}$/u.test(term))
      .map(term => new RegExp(`(?:^|[^\\p{L}\\p{N}])[dl]?${term}`, "u")) : [];
    const lastTerm = searchTerms.at(-1);
    // La normalisation supprime les apostrophes de « d’Ébène » et « l’Émeraude ».
    // Accepter ces élisions sans confondre « Ébène » avec la fin de « Grimebène ».
    const matchLastWord = terms.length > 1 && /^\p{L}{3,}$/u.test(lastTerm) &&
      (lastTerm !== terms.at(-1) || entries.some(entry => entry.normalizedTitle === normalizedQuery))
      ? new RegExp(`(?:^|[^\\p{L}\\p{N}])[dl]?${lastTerm}s?(?![\\p{L}\\p{N}])`, "u")
      : null;
    const latestFromSource = entries.find(entry => entry.normalizedSource === normalizedQuery);
    // Un nom complet comme Crâ ne doit pas faire remonter Crail ou Crapauds.
    // Conserver les préfixes quand la saisie ne correspond encore à aucun titre.
    const wholeWord = terms.length === 1 && entries.some(entry => entry.normalizedTitle === terms[0]);
    // Dans le texte, chercher le mot entier. Réserver les préfixes aux titres et alias.
    const single = terms.length === 1 && /^\p{L}+$/u.test(terms[0]) ? terms[0] : "";
    const stem = !wholeWord && single.length > 3 ? single.replace(/s$/, "") : single;
    const inText = single && new RegExp(`(?:^|[^\\p{L}\\p{N}])${stem}s?(?![\\p{L}\\p{N}])`, "u");
    const inTitle = single && !wholeWord && new RegExp(`(?:^|[^\\p{L}\\p{N}])${single}`, "u");
    const matchesSingle = entry => {
      if (!single) return !wholeWord || entry.normalizedTitle === terms[0] ||
        entry.searchText.split(/[^\p{L}\p{N}]+/u).some(word => word === terms[0] || word === terms[0] + "s");
      // Une ou deux lettres ne suffisent pas pour explorer toutes les descriptions.
      if (single.length <= 2) {
        if (contextualTerms.has(single)) return entry.normalizedTitle === single;
        return [entry.title, ...(entry.aliases || [])].some(title =>
          normalize(title.replace(/[’']/g, " ")).split(/[^\p{L}\p{N}]+/u).includes(single));
      }
      if (inText.test(entry.searchText) || (inTitle && (inTitle.test(entry.normalizedTitle) ||
        entry.normalizedAliases?.some(alias => inTitle.test(alias))))) return true;
      // L'index a supprimé les apostrophes. Vérifier la coupure dans le texte original.
      const source = [entry.title, entry.summary, ...(entry.aliases || [])].join(" ");
      if (!/[’']/.test(source)) return false;
      const split = value => normalize(value.replace(/[’']/g, " "));
      return inText.test(split(source)) || (inTitle && inTitle.test(split(entry.title)));
    };
    const requestedNumbers = numberedParts(normalizedQuery);
    // Dans un résumé, « taxi » ne désigne pas « taxidermie » et « tomate »
    // ne désigne pas « automates ». Garder les préfixes des titres et alias.
    const wordChecks = searchTerms.length > 1 ? searchTerms.filter(term => /^[\p{L}\p{N}]{2,}$/u.test(term))
      .map(term => ({
        word: new RegExp(`(?:^|[^\\p{L}\\p{N}])[dl]?${term.length > 3 ? term.replace(/s$/, "") : term}s?(?![\\p{L}\\p{N}])`, "u"),
        prefix: new RegExp(`(?:^|[^\\p{L}\\p{N}])[dl]?${term}`, "u")
      })) : [];
    const matches = entries
      .filter(entry => searchTerms.every(term => textIncludesTerm(entry.searchText, term)))
      .filter(entry => wordChecks.every(({ word, prefix }) => word.test(entry.searchText) ||
        prefix.test(entry.normalizedTitle) || entry.normalizedAliases?.some(alias => prefix.test(alias))))
      .filter(entry => {
        if (!requestedNumbers.length) return true;
        return entry.titleForms?.some(form => requestedNumbers.every(number => form.numbers.includes(number)));
      })
      .filter(entry => eventWords.every(pattern => pattern.test(entry.searchText)))
      .filter(entry => !matchLastWord || matchLastWord.test(entry.searchText))
      .filter(matchesSingle)
      .map(entry => {
        let alias = entry.normalizedAliases?.indexOf(normalizedQuery) ?? -1;
        if (alias < 0 && events.length === 1 && entry.type === "Histoire") {
          alias = entry.normalizedAliases?.indexOf(events[0].normalizedTitle) ?? -1;
        }
        const showEvent = alias >= 0 && entry.type === "Histoire";
        const eventTitle = showEvent && entry.aliases[alias];
        const artefact = entry.type.startsWith("Artefact - ");
        const shortTitle = entry.type === "Groupe" || artefact
          ? entry.normalizedTitle.replace(/^(?:le|la|les) /, "") : "";
        const exact = entry.normalizedTitle === normalizedQuery || shortTitle === normalizedQuery || alias >= 0;
        const startsTitle = entry.normalizedTitle.startsWith(normalizedQuery) ||
          ((!artefact || terms.at(-1).length >= 3) && shortTitle.startsWith(normalizedQuery));
        const dedicated = artefact || entry.type === "Bestiaire - Boss" || entry.type === "Bestiaire - Monstres";
        return {
          entry: showEvent ? { ...entry, title: eventTitle, summary: entry.eventSummaries?.[eventTitle] || entry.summary } : entry,
          exact: exact ? 2 : entry.normalizedOtherNames?.includes(normalizedQuery) ||
            (single && stem !== single && entry.searchName === stem) ? 1 : 0,
          source: entry === latestFromSource,
          prefix: (terms.length > 1 || /^(?:le|la|les) /.test(normalizedQuery)) && startsTitle,
          score: scoreEntry(entry, searchTerms) + (dedicated && (exact || (!wholeWord && startsTitle)) ? 10 : 0)
        };
      })
      .sort((a, b) => b.exact - a.exact || b.source - a.source || b.prefix - a.prefix || b.score - a.score
        || (b.entry.published || 0) - (a.entry.published || 0) || a.entry.title.localeCompare(b.entry.title, "fr"))
      .map((result) => result.entry);

    // Une seule fiche par œuvre, avec un accès direct à la lecture associée.
    const readings = new Map();
    for (const entry of matches) {
      if (entry.work) readings.set(entry.work, entry);
    }
    const results = matches.filter(entry => !entry.work || !matches.includes(entry.work)).slice(0, 24);

    if (!corrected && single && !wholeWord && !matches.some(entry => inText.test(entry.searchText))) {
      if (!results.length) {
        const choices = ambiguousNames(entries, single);
        if (choices.length) {
          resultsContainer.replaceChildren();
          return choices;
        }
      }
      const name = resolveName(entries, single, results.length > 0);
      if (name) return renderResults(resultsContainer, entries, name, true);
    }
    if (!results.length) {
      const joined = !corrected && resolveJoinedTitle(entries, input);
      if (joined?.blocked) {
        setSearchMessage(resultsContainer, "krosmoz-search-empty", "Aucun résultat trouvé.");
        return;
      }
      if (joined?.choices) {
        resultsContainer.replaceChildren();
        return joined.choices;
      }
      if (joined) return renderResults(resultsContainer, entries, joined.title, true);
      const nearby = !corrected && nearbyTitle(entries, input, true);
      if (nearby?.choices) {
        resultsContainer.replaceChildren();
        return nearby.choices;
      }
      if (nearby) return renderResults(resultsContainer, entries, nearby.title, true);
      const suggestion = !corrected && resolveTitle(entries, input, typed, true);
      if (suggestion) return renderResults(resultsContainer, entries, suggestion.title, true);
      const alternative = !corrected && resolveSpacing(entries, input, true);
      if (alternative) return renderResults(resultsContainer, entries, alternative, true);
      setSearchMessage(resultsContainer, "krosmoz-search-empty", "Aucun résultat trouvé.");
      return !corrected && nameSuggestions(entries, input, results);
    }

    const makeLink = (entry, related = false) => {
      const link = document.createElement("a");
      link.className = "krosmoz-search-result";
      link.href = safeSearchHref(entry.href);
      if (entry.external) {
        link.target = "_blank";
        link.rel = "noopener noreferrer";
      }
      if (entry.searchSection) {
        link.dataset.searchSection = entry.searchSection;
        link.dataset.searchTitle = entry.family || entry.title;
        if (entry.videoId) link.dataset.searchVideoId = entry.videoId;
        if (entry.family) link.dataset.searchVariety = entry.title;
      }

      if (related) {
        link.className += " krosmoz-search-related";
        link.textContent = entry.type === "Lecture" ? "Lecture" : entry.family ? `Variété · ${entry.family}` : "Lexique";
        link.setAttribute("aria-label", `${entry.title} · ${link.textContent}`);
        return link;
      }

      const name = document.createElement("strong");
      name.textContent = entry.title;
      const section = document.createElement("small");
      section.textContent = entry.type.replace(" - ", " · ");
      if (entry.external) section.textContent += " ↗";
      if (entry.href.endsWith("-biographie")) section.textContent += " · Biographie";
      link.append(name, section);

      const matchedTerms = searchTerms.map(term => entry.searchText.includes(term) ? term : term.slice(0, -1));
      const descriptionTerms = entry.type.startsWith("Galerie - ")
        ? matchedTerms.filter(term => term !== "image") : matchedTerms;
      const excerpt = resultSummary(entry, descriptionTerms, section.textContent);
      if (excerpt) {
        const summary = document.createElement("span");
        // Surligner uniquement la partie saisie, même après complétion du titre.
        const highlights = matchedTerms.map((term, i) => term.slice(0, (resolved?.ordered?.[i] || terms[i]).length))
          .filter(term => terms.length === 1 || !/^\p{L}$/u.test(term));
        window.KROSMOZ.helpers.highlightSearch(summary, excerpt, highlights);
        link.append(summary);
      }
      return link;
    };

    // Garder les destinations complémentaires du boss sans répéter sa fiche.
    const bosses = new Map(results.filter(entry => entry.type === "Bestiaire - Boss")
      .map(entry => [entry.normalizedTitle, []]));
    const primary = results.filter(entry => {
      const related = bosses.get(entry.normalizedTitle);
      if (!related || (entry.type !== "Bestiaire - Variété" && entry.type !== "Lexique - Monstres")) return true;
      related.push(entry);
      return false;
    });
    resultsContainer.replaceChildren(...primary.flatMap(entry => {
      const related = entry.type === "Bestiaire - Boss" ? bosses.get(entry.normalizedTitle) : [];
      if (readings.has(entry)) related.push(readings.get(entry));
      return [makeLink(entry), ...related.map(item => makeLink(item, true))];
    }));
    return !corrected && !wholeWord && nameSuggestions(entries, input, results);
  };

  const mountGlobalSearch = () => {
    const topbar = document.querySelector(".site-topbar");
    if (!topbar || document.querySelector(".krosmoz-global-search")) return;

    const searchMount = document.createElement("div");
    searchMount.className = "krosmoz-global-search";
    searchMount.innerHTML = `
      <button class="krosmoz-search-toggle" type="button" aria-label="Ouvrir la recherche">
        <img src="${new URL("assets/icons/navbar-search.svg", siteRoot).href}" width="18" height="18" alt="">
        <span class="navbar-tooltip" aria-hidden="true">Rechercher</span>
      </button>
    `;

    const language = topbar.querySelector(".krosmoz-language");
    const contact = topbar.querySelector(".krosmoz-header-contact");
    const navigation = topbar.querySelector(".top-nav");
    const socials = topbar.querySelector(".krosmoz-top-social-links");
    if (contact) {
      topbar.insertBefore(searchMount, contact);
    } else if (navigation?.querySelector(".nav-contact")) {
      topbar.insertBefore(searchMount, navigation.nextSibling);
    } else if (language) {
      topbar.insertBefore(searchMount, language);
    } else if (socials) {
      topbar.insertBefore(searchMount, socials);
    } else {
      topbar.append(searchMount);
    }

    const layer = document.createElement("div");
    layer.className = "krosmoz-search-layer";
    layer.hidden = true;
    layer.setAttribute("role", "dialog");
    layer.setAttribute("aria-modal", "true");
    layer.setAttribute("aria-label", "Recherche globale");
    layer.innerHTML = `
      <div class="krosmoz-search-panel">
        <div class="krosmoz-search-head">
          <input class="krosmoz-search-field" type="search" autocomplete="off" aria-label="Rechercher dans Univers Krosmoz" placeholder="Fiche, œuvre, vidéo, actualité…">
          <button class="krosmoz-search-close" type="button" aria-label="Fermer la recherche">×</button>
        </div>
        <div class="krosmoz-search-results" aria-live="polite">
          <p class="krosmoz-search-loading">Chargement de l'index...</p>
        </div>
      </div>
    `;
    document.body.append(layer);

    const toggle = searchMount.querySelector(".krosmoz-search-toggle");
    const input = layer.querySelector(".krosmoz-search-field");
    const close = layer.querySelector(".krosmoz-search-close");
    const resultsContainer = layer.querySelector(".krosmoz-search-results");
    let entries = [];
    let publications = [];
    let revision = "";
    let nextRefresh = 0;
    let refreshTimer;
    let refreshing = false;
    const render = () => {
      const index = entries.concat(publications);
      const suggestions = renderResults(resultsContainer, index, input.value);
      if (!suggestions?.length) return;
      const prefix = searchScope(index, normalize(input.value)) ? input.value.trim().split(/\s+/)[0] + " " : "";
      const choices = document.createElement("div");
      choices.className = "krosmoz-search-suggestions";
      choices.append("Vous cherchez peut-être");
      for (const title of suggestions) {
        const button = document.createElement("button");
        button.type = "button";
        button.textContent = title;
        button.addEventListener("click", () => {
          input.value = prefix + title;
          input.focus();
          render();
        });
        choices.append(button);
      }
      if (resultsContainer.querySelector(".krosmoz-search-empty")) resultsContainer.replaceChildren(choices);
      else resultsContainer.prepend(choices);
    };

    // Charger l'historique à l'ouverture, en parallèle de l'encyclopédie.
    // Une panne de flux ne doit jamais retarder les autres résultats.
    const refreshPublications = async () => {
      if (layer.hidden || refreshing || window.location.protocol === "file:") return;
      window.clearTimeout(refreshTimer);
      if (Date.now() >= nextRefresh) {
        refreshing = true;
        try {
          const response = await fetch(absoluteHref("api/news-feed"), {
            headers: { "X-Krosmoz-Publications": revision || "1" },
            signal: AbortSignal.timeout(10_000)
          });
          if (!response.ok) throw new Error("Historique indisponible");
          const payload = await response.json();
          if (Array.isArray(payload.items) && payload.revision) {
            publications = buildPublicationEntries(payload.items);
            revision = payload.revision;
            if (!layer.hidden) render();
          }
          nextRefresh = Date.now() + (payload.refreshing ? 3000 : 60_000);
        } catch {
          nextRefresh = Date.now() + 30_000;
        } finally {
          refreshing = false;
        }
      }
      if (!layer.hidden) refreshTimer = window.setTimeout(refreshPublications, nextRefresh - Date.now());
    };

    const openSearch = async () => {
      layer.hidden = false;
      layer.classList.add("is-open");
      document.body.style.overflow = "hidden";
      window.setTimeout(() => input.focus(), 0);
      refreshPublications();

      if (!entries.length) {
        setSearchMessage(resultsContainer, "krosmoz-search-loading", "Chargement de l'index...");
        entries = await loadIndex();
      }
      render();
    };

    const closeSearch = () => {
      window.clearTimeout(refreshTimer);
      layer.classList.remove("is-open");
      layer.hidden = true;
      document.body.style.overflow = "";
      toggle.focus();
    };

    resultsContainer.addEventListener("click", (event) => {
      if (event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      const link = event.target.closest("a.krosmoz-search-result");
      if (!link) return;
      closeSearch();
      // Un lien vers un autre chapitre de cette page ne recharge pas le document.
      if (!link.dataset.searchSection) return;
      const videoId = link.dataset.searchVideoId;
      const openedHere = window.KROSMOZ.helpers.selectSearchTarget({
        section: link.dataset.searchSection,
        title: link.dataset.searchTitle,
        videoId,
        variety: link.dataset.searchVariety,
        hash: link.hash
      }, () => {
        if (videoId) link.href = "https://www.youtube.com/watch?v=" + encodeURIComponent(videoId);
      });
      if (openedHere) event.preventDefault();
    });

    toggle.addEventListener("click", openSearch);
    close.addEventListener("click", closeSearch);
    layer.addEventListener("click", (event) => {
      if (event.target === layer) closeSearch();
    });

    // Les pages de lecture utilisent Espace, les flèches et la molette pour défiler.
    // Laisser ces gestes dans la loupe, sauf Échap géré par le document.
    layer.addEventListener("keydown", (event) => {
      if (event.key !== "Escape") event.stopPropagation();
    });
    for (const gesture of ["wheel", "touchmove"]) {
      layer.addEventListener(gesture, event => event.stopPropagation(), { passive: true });
    }

    input.addEventListener("input", render);
    input.addEventListener("keydown", (event) => {
      if (event.key !== "Enter" || event.isComposing) return;
      const firstResult = resultsContainer.querySelector(".krosmoz-search-result");
      if (!firstResult) return;
      // La fermeture rend le focus au bouton de la loupe. Entrée ne doit pas le réactiver.
      event.preventDefault();
      firstResult.click();
    });

    document.addEventListener("keydown", (event) => {
      const activeTag = document.activeElement?.tagName;
      const isTyping = ["INPUT", "TEXTAREA", "SELECT"].includes(activeTag) || document.activeElement?.isContentEditable;

      if (event.key === "Escape" && layer.classList.contains("is-open")) {
        event.preventDefault();
        closeSearch();
      }

      if (event.key === "/" && !isTyping && !event.ctrlKey && !event.metaKey && !event.altKey) {
        event.preventDefault();
        openSearch();
      }
    });
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", mountGlobalSearch, { once: true });
  } else {
    mountGlobalSearch();
  }
}());
