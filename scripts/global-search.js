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

  const normalize = (value) => window.KROSMOZ?.helpers?.normalizeSearch?.(value) ?? String(value || "");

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

  const slugify = (value) => normalize(value)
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
    const terms = normalizedQuery.split(/\s+/).filter(Boolean);
    if (terms.length <= 1) return terms;

    const filteredTerms = terms.filter((term) => !contextualTerms.has(term));
    return filteredTerms.length ? filteredTerms : terms;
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
  const publicationDate = new Intl.DateTimeFormat("fr-FR", { dateStyle: "medium", timeZone: "Europe/Paris" });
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
      entries.push({
        title: item.title, type,
        normalizedTitle: normalize(item.title),
        normalizedSource: normalize(item.source),
        searchText: normalize([item.title, type, keywords, item.kicker, item.text, date, ...(item.keywords || [])].join(" ")),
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
    return [...links, ...window.KROSMOZ_SEARCH_DATA, ...cards].map((entry) => ({
      title: entry.title,
      type: entry.type,
      searchSection: entry.searchSection,
      aliases: entry.aliases,
      keywords: entry.keywords,
      family: entry.family,
      href: absoluteHref(entry.href),
      summary: entry.type === "Personnage" ? `Fiche biographique - ${entry.summary || ""}` : entry.summary || "",
      searchText: normalize(`${entry.title} ${entry.type} ${entry.summary || ""} ${entry.keywords || ""}`)
    }));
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
      script.src = new URL("data/search/search-data.js?v=83f2f4bd22", siteRoot).href;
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
      const summaryParts = [card.role, groups, universes].filter(Boolean);
      const summary = summaryParts.length ? `Fiche biographique - ${summaryParts.join(" - ")}` : "Fiche biographique du Krosmoz.";

      return {
        title: card.name,
        type: "Personnage",
        href: absoluteHref(`pages/personnages/${card.href}`),
        summary,
        keywords: card.keywords,
        excerpts: [card.subtitle, summary],
        searchText: normalize(`${card.name} ${card.role} ${groups} ${universes} ${card.keywords}`)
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
      ["KROSMOZ_LEXICON_ENTRIES", "data/lexique/entries.js?v=c36e9e6147"],
      ["KROSMOZ_CHRONICLE_LEXICON_ENTRIES", "data/lexique/chronicle-entries.js?v=0729daa5ce"]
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
          if (entry.aliases?.length) {
            entry.aliases = [...new Set(entry.aliases)].filter(title => title !== entry.title);
            entry.normalizedAliases = entry.aliases.map(normalize);
            entry.searchText += " " + entry.normalizedAliases.join(" ");
          }
          if (entry.href.endsWith("-biographie")) entry.searchText += " biographie";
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
    });

    return score;
  };

  // Choisir le passage qui explique le résultat avant de raccourcir la description.
  const focusedExcerpt = (entry, terms) => {
    let text = entry.summary || "";
    let best = 0;
    for (const candidate of [text, ...(entry.excerpts || [])]) {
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
    const focus = Math.max(...terms.map(term => normalized.indexOf(term)));
    if (focus < limit - 25) return text.slice(0, limit).trimEnd() + "…";
    const start = text.lastIndexOf(" ", focus - 55) + 1;
    return (start ? "…" : "") + text.slice(start, start + limit).trimEnd() + (start + limit < text.length ? "…" : "");
  };

  const resultSummary = (entry, terms, section = entry.type) => {
    const excerpt = focusedExcerpt(entry, terms);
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
    const matches = new Set(missing.map(term => words.find(word => normalize(word).includes(term))).filter(Boolean));
    if (matches.size) parts.push(matches.size === 1 ? "Mot-clé" : "Mots-clés", ...matches);
    return parts.filter(Boolean).join(" · ");
  };

  const renderResults = (resultsContainer, entries, query) => {
    const normalizedQuery = normalize(query);
    const terms = getSearchTerms(normalizedQuery);
    if (!terms.length) {
      setSearchMessage(resultsContainer, "krosmoz-search-empty", "Recherchez une fiche, une œuvre, une vidéo ou une actualité.");
      return;
    }

    // Pour une source comme DOFUS, garder une place pour sa dernière publication
    // derrière les titres exacts, même si des centaines de fiches la citent.
    const latestFromSource = entries.find(entry => entry.normalizedSource === normalizedQuery);
    const results = entries
      .filter(entry => terms.every(term => textIncludesTerm(entry.searchText, term)))
      .map(entry => {
        const alias = entry.normalizedAliases?.indexOf(normalizedQuery) ?? -1;
        const showEvent = alias >= 0 && entry.type === "Histoire";
        return {
          entry: showEvent ? { ...entry, title: entry.aliases[alias] } : entry,
          exact: entry.normalizedTitle === normalizedQuery || alias >= 0,
          source: entry === latestFromSource,
          score: scoreEntry(entry, terms)
        };
      })
      .sort((a, b) => b.exact - a.exact || b.source - a.source || b.score - a.score
        || (b.entry.published || 0) - (a.entry.published || 0) || a.entry.title.localeCompare(b.entry.title, "fr"))
      .slice(0, 24)
      .map((result) => result.entry);

    if (!results.length) {
      setSearchMessage(resultsContainer, "krosmoz-search-empty", "Aucun résultat trouvé.");
      return;
    }

    const links = results.map((entry) => {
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

      const name = document.createElement("strong");
      name.textContent = entry.title;
      const section = document.createElement("small");
      section.textContent = entry.type.replace(" - ", " · ");
      if (entry.external) section.textContent += " ↗";
      if (entry.href.endsWith("-biographie")) section.textContent += " · Biographie";
      link.append(name, section);

      const matchedTerms = terms.map(term => entry.searchText.includes(term) ? term : term.slice(0, -1));
      const excerpt = resultSummary(entry, matchedTerms, section.textContent);
      if (excerpt) {
        const summary = document.createElement("span");
        window.KROSMOZ.helpers.highlightSearch(summary, excerpt, matchedTerms);
        link.append(summary);
      }
      return link;
    });

    resultsContainer.replaceChildren(...links);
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
    const render = () => renderResults(resultsContainer, entries.concat(publications), input.value);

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
