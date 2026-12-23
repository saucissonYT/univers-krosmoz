# Changelog

## 23/12/2026 — Accueil, encyclopédie, œuvres et jeux

Depuis le dernier push Git du 13 décembre 2026 (`2f1f7ddd`), hors modifications de la carte.

### :compass: Navigation

- Suppression de la rubrique « Explorer ». Les anciennes adresses redirigent vers les rubriques correspondantes.
- Le menu « Encyclopédie » regroupe les personnages, les groupes, les monstres, les boss, les créatures, les reliques et les objets.
- Le menu « Autres » donne accès au lexique, à la galerie, aux jeux et à l’arbre des affinités.
- La recherche et le contact disposent chacun d’une icône avec infobulle. Le menu mobile et les intitulés « Plans », « Dimensions » et « Mondes » ont été harmonisés.

### :house: Accueil et vidéos

- Les « Nouveautés » gardent à l’affiche les cinq personnages de *Welsh & Shedar* — Welsh, Shedar, Annette, Canelle et Zabel.
- La rubrique « Vidéos » prend place entre « Nouveautés » et « Tendances ». Elle récupère séparément les **2 dernières vidéos longues et les 4 derniers Shorts** de Zaki Wakfu.
- Les vidéos se lisent directement sur l’accueil. Chaque rangée associe une vidéo longue à deux Shorts lorsque les deux formats sont disponibles.

### :newspaper: Actualités

- Les actualités s’affichent sur l’accueil, entre « Tendances » et « Krosmozdle ». L’ancienne adresse `/actualites` mène directement à cette rubrique.
- Jusqu’à cinq articles s’affichent, un par source, du plus récent au plus ancien et sans doublons. Les sources sont DOFUS, DOFUS Touch, WAKFU, WAVEN et JeuxOnLine pour l’animation et les adaptations.
- Au chargement de la page, le serveur actualise les flux si les données ont plus de cinq minutes. En cas de panne, il conserve les dernières annonces jusqu’à 24 heures.
- Amélioration du traitement des accents et des illustrations, avec conversion des images en WebP.

### :books: Œuvres et chronologie

- Deux nouveaux onglets, « BD & comics » et « Romans & livres-jeux », regroupent **10 nouvelles fiches couvrant 35 volumes et numéros**.
- « BD & comics » accueille *Les Mains d’Eniripsa*, *Percimol*, *Les Larmes de sang*, *L’Île de Lorose*, *Boufbowl*, *Maille à partir* et *WAKFU – La série BD*.
- « Romans & livres-jeux » rassemble les 5 romans *DOFUS – Aux trésors de Kerubim*, les 9 romans *WAKFU* et les 6 livres-jeux *DOFUS – Vous êtes maître du récit*.
- Les nouvelles fiches proposent des couvertures, des bannières et des liens entre adaptations. La chronologie situe *Shak Shaka*, *Les Kamas de la soif* et *Le Théâtre maudit* dans les saisons 1 et 2 de WAKFU.
- La recherche accepte les titres de tomes et les noms d’auteurs, même sans accents. Si l’onglet ouvert ne contient aucun résultat, elle propose les autres onglets pertinents.

### :busts_in_silhouette: Personnages et groupes

- L’encyclopédie passe de 323 à **341 fiches personnages**. Les 18 nouveaux venus se répartissent entre DOFUS et six œuvres imprimées.
  - *DOFUS* — Manitou Zoth.
  - *Les Larmes de sang* — Silas, Naïma et Infectious.
  - *L’Île de Lorose* — Jeanjean et Pedili.
  - *Les Mains d’Eniripsa* — Bruménie, Elexter et Swen Flowa.
  - *Boufbowl* — Atilah Stroud, Ekmo et Shura.
  - *Percimol* — Auréal, Chinopet et Jackapal.
  - *WAKFU – La série BD* — Shak Shaka, Pashups et Robber Smisse.
- **Les Flaqueux** rejoignent l’onglet « Groupes » avec Percimol, Auréal, Chinopet et Jackapal. L’encyclopédie compte désormais 59 groupes.
- Les fiches de Bakara Jurgen, Khan Karkass et Kérubim Crépin retracent leur parcours dans *Welsh & Shedar*. Celle de Bakara précise son rôle de gardienne du Dofus Ivoire.
- Correction des vignettes de Many, Bellodana, Démon XIV, Démon XV, Groukakoss et Pym Eoliath dans la liste des personnages.
- Les affiliations ont été revues. Les groupes sans fiche dédiée renvoient à la liste filtrée de leurs membres.

### :clapper: Médias des personnages

- La nouvelle rubrique « Médias » apparaît sur **43 fiches**. Elle regroupe **73 publications distinctes** de Zaki Wakfu, dont 44 vidéos longues et 29 Shorts.
- Certaines vidéos concernent plusieurs personnages, pour un total de 78 liens vers YouTube. Chaque miniature s’accompagne du titre et de la date de publication.
- La mise en page s’adapte au nombre et au format des vidéos. Les miniatures reprennent les contours dorés des portraits et deux Éliacubes encadrent le titre « Explorer d’autres héros ».

### :mag_right: Filtres et apparitions

- Le filtre « Univers » devient « Apparitions ». Les 341 fiches, le filtre et le catalogue de Krosmozdle partagent désormais **769 apparitions dans 12 catégories**.
- Le filtre distingue les jeux des livres pour DOFUS (207 personnages dans les jeux, 119 dans les livres) et WAKFU (87 dans les jeux, 131 dans les livres).
- Ajout de 32 liens vers des œuvres imprimées sur 24 fiches et correction de 16 liens vers les saisons et épisodes spéciaux de WAKFU.
- Les apparitions de Chibi, Zabel, Canelle et Annette dans DOFUS tiennent compte des récits accessibles en jeu. La fiche du dieu Écaflip renvoie à la BD de Kerubim et celle de Qilby précise la source de son anomalie temporelle.

### :ocean: Apparitions dans WAVEN

- Le nombre de personnages référencés dans WAVEN passe de **53 à 21**. Les personnages dont la seule présence documentée est celle de compagnon ne figurent plus dans cette catégorie.
- Les rôles dans le récit, les combats saisonniers et les boutiques restent pris en compte. Toross Mordal intervient en combat, tandis que Kabrok et Miranda tiennent boutique.

### :book: Lexique et recherche

- Le lexique passe de **562 à 1 108 notices**, dont 787 consacrées aux personnages. Ajout de 554 notices et retrait de 8 doublons avec des fiches existantes.
- Sur 249 fiches de personnages, groupes, régions et œuvres, un raccourci indique le nombre de notices liées et ouvre directement le lexique filtré.
- Les notices proposent des renvois entre elles et vers les fiches du site. La recherche tient compte des alias et des titres liés. Les anciennes adresses mènent aux nouvelles fiches correspondantes.

### :video_game: Jeux et Ban’Kama

- La page `/jeux` réunit le jeu de personnalité, les quatre défis quotidiens de Krosmozdle et **Ban’Kama**, accessible en bêta sur `/bankama`. Les boutons de retour des deux premiers jeux ramènent à cette page.
- Dans Ban’Kama, bannissez les bots du Zaap d’Astrub aux Songes infinis à travers 20 territoires. Le jeu propose 24 améliorations, 190 succès et 10 fusions de serveurs.
- Gérez les tickets du support, acceptez ou refusez les pots-de-vin et débloquez le marché noir en fonction de votre corruption.
- La progression est sauvegardée dans le navigateur. Le serveur vérifie les actions dès la première partie, même en invité.
- Lorsque la connexion Discord est configurée, les joueurs peuvent rejoindre le classement et consulter leur rang ainsi que le top 50 par points de succès, bannissements, fusions ou étages des Songes.

### :game_die: Krosmozdle

- **Classique** propose 284 personnages jouables. Un indice se débloque après cinq erreurs distinctes. Les comparaisons tiennent mieux compte des classes multiples et des affiliations.
- **Citation** passe de 71 à 240 répliques audio pour 110 personnages issus de WAKFU, DOFUS, Lance Dur, Bestiale et Welsh & Shedar. Le tirage alterne les personnages et les extraits.
- **Splash** propose 268 illustrations jouables avec un cadrage progressif en dix étapes.
- **Quiz** passe de 192 à 288 questions, soit 96 ajouts répartis sur les trois niveaux de difficulté.
- Le serveur conserve les défis du jour pour éviter qu’une mise à jour des catalogues ne change la réponse en cours de partie.

### :gear: Améliorations techniques

- Chargement progressif des portraits et des miniatures dans la galerie, le bestiaire et l’arbre des affinités. L’accueil charge uniquement le Méryde du jour quand le service est disponible.
- Amélioration du cache, de la compression des pages et de la lecture partielle des fichiers audio et vidéo.
- Mise à jour des redirections, du sitemap et des métadonnées des œuvres. Synchronisation automatisée des apparitions et des renvois du lexique.
- Ajout de tests pour la navigation, les actualités, les vidéos, les fiches, la recherche, Krosmozdle et Ban’Kama.

---

09/12/2026 — Recherche, personnages, lexique et optimisation des images

- Recherche améliorée sur Histoire du Krosmoz et uniformisée dans la navbar, y compris pour le lexique.
- Navbar harmonisée sur toutes les pages : masquée au scroll, visible au survol du haut de page.
- Actualités d’animation alimentées automatiquement dans Explorer, avec conversion des images en WebP et mise en cache.
- Ajout de Blair, de son lore et du groupe « Les Trépasseurs ».
- Brouce Boulgoure et les Sœurs de Dathura passent au lexique, avec redirection des anciennes pages. Ajout de liens vers les membres du lexique depuis les fiches de groupes.
- Mise à jour de Grivas et des fiches liées à Welsh & Shedar avec les derniers épisodes, ainsi que des relations dans l’arbre d’affinités.
- Classes corrigées sur les fiches et dans les données associées : Bordegann → Inconnue ; Djaul → Shushu ; Gargandyas et Mandhal → Monstre. Fonction de Djaul et précisions Titan/Taure conservées.
- Libellés harmonisés : Deserboss → SADIDA ; Nauséa → ENIRIPSA ; Jactance Alamogorda → Inconnu.
- Remplacement du champ « Univers » par « Apparitions » sur les 323 fiches personnages : distinction entre jeux, livres, séries et film, liens vers les œuvres correspondantes et catégorie Savara.
- Affinage des apparitions et ajout du sexe sur les fiches ; corrections de Galanthe, Gonard et Mou, avec synchronisation du DLE. Les apparitions incertaines sont conservées ; seuls les retraits validés de Dofus (Jeux) pour Sipho, Lilotte et Toross sont appliqués.
- Ajout de chroniques, notamment autour de Kérubim, et d’un onglet « Chroniques » dans Explorer.
- Carte et atlas réservés au travail local : exclus de la publication, retirés de la navbar et bloqués sur le serveur de production.
- Ajout des groupes manquants, synchronisation des données associées et correction du script d’attribution.
- Correction de l’alphabet du lexique sur mobile.
- Cadrages responsive améliorés pour les Trépasseurs, Nauséa, Jactance Alamogorda et Grivas.
- Suppression du doublon des Trépasseurs dans les dernières fiches ajoutées.
- Correction des sources bibliographiques de Pandawasta : référencement des trois tomes de Pandala.
- Conversion en WebP et compression des illustrations concernées, références et versions de cache actualisées.
- Depuis Explorer, cliquer sur une image ouvre désormais directement sa version agrandie dans la galerie.

43 entrées de personnages ajoutées au lexique :
Major Qiu, Klobar, Schredderche, Sergent Zlatzom, Collecteur Hystik, Razad, Bravor, Fitsef, Etnop, Alikindoy, Toun, Jerhyn Gholein, Bonnie Moon Smisse, Jenry Hones Sr., Brouce Boulgoure, Maître Corbac, Itspi, Fraktale, Doc Emiette Borgne, Rodak, Aurelia, Maître Hiboukin, Maisial, Kernuros, Chevalier de l’Automne, Ralag Vivargent, Bavdur, Mazaithe, Cozaithe, Chabuz, Hulos Spek, Deverar, Shodowa, Tanukang Jei, Ilaster Kro’Li, Hogion, Kabahal, Karon, Gidrud, Thorbjarn, Godefon de Bouilloire, Edgard Cœur de Dragon et August.

01/12/2026 — Navigation des portraits et pictogrammes du bestiaire

- Les portraits liés ouvrent désormais la fiche du personnage, même après la lecture d’une biographie.
- Ajout d’infobulles immédiates sur les pictogrammes des jeux, adaptées aux familles de monstres, monstres, boss et compagnons.
- Correction du positionnement des infobulles pour éviter que leur texte soit coupé.
- Les pictogrammes ouvrent la fiche du jeu sur le site. DOFUS Touch renvoie provisoirement vers DOFUS, faute de fiche dédiée.

01/12/2026 — Œuvres, personnages, bestiaire et 50 chroniques

- Ajout de quatre œuvres : DOFUS Arena (les quatre tomes), Les Shushus de Rushu, La Bilbible DOFUS et Goultard Bazar.
- Ajout de 18 personnages : Domen, Li Crounch del Toro, Lupa, Merkator, Roi Beldarion, Mylaise, Maître Nabur, Sho Bubu, Mélo, Crocosec, Kanigroo, Tortue Brutale, Blitz, Tess, Kara, Grivas, Chabichou et Capucine.
- Remplacement de la fiche d’Acidrik Fenlapanse par une entrée de lexique.
- Ajout de 88 entrées au bestiaire : 37 familles (notamment les Chuchoteurs, Gerbouilles, Bilbyboys, Taures, Vampyres et Machines de Nox) et 51 boss (notamment Grozilla, Grasmera, Maître Chuchoku, Bilby Queen, Roi Skaille, Ul’Khan et Jorbak).
- Identification des présences dans DOFUS Touch et WAVEN dans le bestiaire.
- Correction des règles de cadrage de certaines images.
- Publication de 50 chroniques : 41 issues des quêtes de DOFUS, cinq tirées de Goultard Bazar et quatre issues des saisons 1 et 2 de WAKFU. Chaque récit apparaît sur les fiches des personnages concernés, avec des liens vers les personnages, le lexique et les œuvres disponibles.
- Enrichissement du lexique et de plusieurs biographies, notamment celles de Welsh & Shedar.
- Les chroniques d’Aux trésors de Kerubim et la carte ne font pas partie de cette publication.

19/11/2026 — Sélection des nouveautés

- Ajout d'une liste d'exclusion des nouveautés de l'accueil : les dix fiches de la petite mise à jour Wakfu du 17 novembre restent accessibles sur le site mais ne sont plus mises en avant dans ce bloc.
- Priorité à Welsh, Shedar, Annette, Canelle et Zabel parmi les fiches publiées à la même date.
- Conservation du classement automatique par date : les futures publications éligibles passent devant, et réafficher une fiche exclue ne change pas sa date d'ajout.

17/11/2026 — Personnages de Wakfu, visuels HD et nouveautés automatiques

### Personnages

- Ajout de la fiche de Gonard, avec sa description, sa biographie, ses capacités et ses visuels.
- Ajout de neuf autres fiches : Actator, Deserboss, Jactance Alamogorda, Mandhal, Nauséa, Riglesse, Sybannak, Tendynite et les Pantins de Nox.
- Regroupement de Marama, Frisco et Tartufo sur une seule page, avec un portrait et une présentation pour chacun : Féca, Crâ et Sacrieur respectivement.
- Ajout des descriptions, biographies, classes ou espèces, rôles, affiliations, apparitions et sources. Les classes non établies restent indiquées comme non précisées.
- Intégration des fiches aux cartes de personnages, à la recherche globale, à la navigation précédente/suivante et au sitemap.
- Recherche de la fiche commune des pantins par les noms Marama, Frisco ou Tartufo, ainsi que prise en charge des variantes de noms renseignées sur les nouvelles cartes.

### Visuels

- Sélection de portraits et de grandes images issus de captures de la série, conservés comme références.
- Régénération par IA de 19 visuels HD pour les neuf fiches, puis intégration en WebP sans perte. Jactance et Tendynite partagent la même grande scène.
- Conservation des originaux et indication de la nature des recréations HD dans les crédits des fiches.
- Ajout du visuel HD de Gonard et ajustement du cadrage de son visage.
- Ajustement des cadrages d’Actator et de Jactance ; remplissage de la carte des Pantins de Nox avec une image centrée sur le personnage du milieu.
- Reprise du portrait de Deserboss d’après la capture fournie, avec son buste visible, et correction du masque de Nox dans l’image des pantins à l’aide de son portrait de référence.

### Nouveautés et navigation

- Remplacement de la sélection fixe des nouveautés de l’accueil par une détection des fiches réellement présentes sur le site.
- Conservation des dates d’ajout en base pour que les fiches existantes ne redeviennent pas nouvelles à chaque redémarrage.
- Affichage des cinq dernières fiches et prise en compte des nouveaux personnages au démarrage du serveur.
- Actualisation des versions des ressources concernées pour le chargement des données de recherche à jour.

### Contrôles

- Vérification ciblée des liens locaux, des images, des métadonnées, de la recherche, de la navigation et du sitemap.
- Vérification de la détection des neuf nouvelles fiches par le système de nouveautés.
- Vérification des dimensions des visuels HD et de la conservation des pixels lors de leur conversion WebP sans perte.
- Contrôle du versionnement des ressources et des différences de fichiers ; aucun build complet ni test navigateur lancé pour ces modifications statiques.

03/09/2026 — Corrections SEO invisibles

### SEO

- Complétion des balises Open Graph et Twitter manquantes sur les nouvelles pages de groupes et quelques pages d'histoire concernées.
- Ajout du JSON-LD manquant sur les pages concernées afin d'harmoniser les données structurées avec le reste du site.
- Différenciation des meta descriptions entre les fiches et les pages `-biographie` pour éviter les descriptions dupliquées.
- Conservation stricte du rendu visuel : corrections limitées au `<head>` des pages HTML.

### Contrôles

- Vérification de l'absence de balises sociales manquantes.
- Vérification de l'absence de descriptions dupliquées.
- Vérification du parsing JSON-LD sur les pages HTML.

30/08/2026 — SEO, refonte Bestiaire, transitions et images WebP

### Jeux DLE

- Ajout de flèches de navigation entre Classique DLE, Citation DLE, Splash DLE et QuizDLE, avec libellés accessibles "DLE précédent" et "DLE suivant".
- Ajout de la transition en cascade sur la navigation entre les différents modes DLE.
- Harmonisation de la position du bouton de retour au hub, des titres et des sous-titres sur les quatre jeux DLE.
- Harmonisation de la taille des titres DLE sur le modèle de QuizDLE.
- Ajustement de Splash DLE pour garder une mise en page plus compacte : résultats à gauche, compteur au-dessus de l'image et affichage limité aux 10 derniers essais.
- Ajustement de Citation DLE pour afficher le compteur au-dessus de la citation du jour et réduire légèrement la taille de la citation.
- Ajustement de Classique DLE pour placer le compteur de réussites entre le sous-titre et le champ de recherche.
- Amélioration de QuizDLE : suppression du libellé "Défis du jour", ajout d'un sous-titre, ajout du bouton "Difficulté suivante" après les difficultés facile et moyenne, et correction de son masquage en difficile.
- Mise à jour des cache-busters des pages et styles DLE concernés.

### Navigation et transitions

- Mise à jour des transitions sur les sections Oeuvres, Personnages, Régions, Bestiaire et Artefacts.
- Ajustement des pages d'index concernées pour harmoniser les transitions, les cartes et les états d'affichage.
- Recalcul des versions `?v=` des fichiers CSS et JS pour éviter que les anciennes transitions restent en cache.
- Vérification des pages concernées après mise à jour du versionnement des assets.

### Bestiaire

- Reprise propre de la page Bestiaire et de son moteur d'affichage.
- Ajustement des styles du Bestiaire, de ses cartes, de ses transitions et de ses états visuels.
- Mise à jour des données et références d'images du Bestiaire après la conversion des assets.
- Conservation des pages et familles existantes avec des chemins d'assets corrigés et versionnés.

### Images et performances

- Remplacement massif d'images PNG de contenu par leurs versions WebP.
- Mise à jour des chemins d'images dans les pages, scripts, styles et données concernés.
- Remplacement des visuels `notfound`, des images du Bestiaire, de certains visuels Chronologie/Histoire, Almanax et Jeux en WebP.
- Suppression des anciens PNG de contenu remplacés, tout en conservant les favicons PNG nécessaires.
- Mise à jour des images Krosmoz Fighting sur l'accueil et dans Explorer.
- Ajout d'un cache-buster sur les images Krosmoz Fighting pour forcer le rafraîchissement côté navigateur.

### SEO et indexation

- Mise à jour des balises SEO concernées : canonical, Open Graph, Twitter et JSON-LD.
- Passage des images SEO Open Graph, Twitter et JSON-LD de PNG à WebP sur les pages concernées.
- Enrichissement des liens SEO associés entre pages pour améliorer le maillage interne.
- Mise à jour du sitemap, des redirections et des données de recherche après les changements de pages, d'assets et de chemins.
- Mise à jour de `data/search/search-data.js` pour refléter les contenus et images à jour dans la recherche globale.
- Ajout de `tools/enrich-seo-related-links.mjs` pour automatiser l'enrichissement des liens SEO associés.

### Contrôles

- Vérification des références d'assets avec `npm run check:assets`.
- Vérification du versionnement avec `node tools/version-assets.mjs --check`.

25/08/2026 — Ajustements des jeux, chronologies et pages d'index

### Jeux et DLE

- Ajout de Savara dans les données du Krosmoz DLE classique.
- Ajout de nouveaux personnages jouables dans Splash DLE : Amayiro, Efrim, Grany Smisse, Léthaline Sigisbul, Oto Mustam et Savara.
- Correction de l'entrée Splash DLE de Mica et ajout des séries d'images de niveaux pour les nouveaux personnages.
- Ajout d'un bouton Résultat et des statistiques de victoire dans la modale Splash DLE.
- Amélioration du chargement des images Splash DLE pour éviter les transitions visuelles brusques.
- Correction du Krosmoz DLE classique : une victoire restaurée depuis le stockage local ne renvoie plus une nouvelle victoire serveur.
- Décalage de l'affichage de la modale de victoire Krosmoz DLE jusqu'à la fin de l'animation de révélation.
- Mise à jour de la carte Krosmoz Fighting sur la page Jeux avec une description plus complète.
- Simplification de la galerie de trophées Krosmoz Fighting : affichage par défaut des victoires, filtres allégés et retrait des stats globales serveur.
- Suppression de l'API et du stockage SQLite des statistiques globales Krosmoz Fighting devenus inutilisés.

### Chronologies, oeuvres et histoire

- Amélioration des cartes de chronologie : la carte entière devient cliquable, avec prise en charge des liens internes et externes.
- Ajout d'un espace de fin sur la frise horizontale pour améliorer le dernier arrêt de défilement.
- Ajustement responsive des chronologies sur mobile : cartes plus hautes, snap horizontal et textes mieux contraints.
- Remplacement de plusieurs visuels de la chronologie historique par des images plus précises, dont Orgonax, Sacrieur, Pandawa, Bonta, Brâkmar, Ogrest et Wakfu saison 2.
- Ajout d'un visuel dédié à Ogrest réunissant les six Dofus.
- Ajout du tri par tendance sur l'index des oeuvres, en complément du tri A-Z.
- Ajustement du style des compteurs de popularité sur les cartes d'oeuvres, personnages et régions.
- Ajustement de la mise en page mobile de la page Histoire.

### Navigation et interface

- Ajout d'un bouton de retour en haut sur l'index Personnages/Groupes et sur le Bestiaire.
- Adaptation du titre de l'index Personnages : "Figures du Krosmoz" sur desktop et "Figures" sur mobile.
- Ajustement des espacements et textes des cartes liées sur les pages personnages, groupes et régions.
- Correction de plusieurs espacements autour des suggestions et panneaux liés sur les biographies.
- Mise à jour des cache-busters CSS et JS sur les pages concernées.

24/08/2026 — Mise à jour globale du site, des contenus et de l'infrastructure

### Contenus, pages et navigation

- Ajout et enrichissement de nombreuses pages d'histoire, d'oeuvres, de groupes, de personnages et de régions.
- Ajout des pages dédiées aux Démons et aux Dieux dans la section Groupes, avec leurs biographies et visuels.
- Ajout de nouvelles pages d'histoire liées aux oeuvres, mangas, webtoons, épisodes Ogrest, Wakfu MMO, Wakfu manga et Wakfu les Gardiens.
- Ajout de 42 fiches personnages : Bowisse, Brouce Boulgoure, Brumen Tinctorias, Captain Amakna, Crocoburio, Croulaklakoss, Danathor, Dodge, Draconiros, Draegnerys, Dramak, Drill, Fallanster, Galanthe, Gargandyas, Gargoylone, Gresgaoulian, Hazieff Taroun, Hel Munster, Helioboros, Henual, Hogmeiser, Kanigroula, Khelebragon, Kouto Smisse, Léthaline Sigisbul, Lotie, Major Qiu, Mica, Minuit, Nogord l'Ézarélé, Nomekop, Ouronigride, Padgref Demoël, Spiritia, Tal Kasha, Théodoran Ax, Tylezia, Tyzerion, Vargass, Vil Smisse et Volkaragnar.
- Mise à jour des index, biographies, liens internes, redirections, recherche globale, galerie et sitemap.
- Ajout de suggestions de biographies et amélioration des données de navigation des pages personnages, groupes, régions et oeuvres.

### Assets, images et données

- Ajout massif de nouveaux visuels WebP pour les personnages, groupes, régions, oeuvres, webtoons et pages d'histoire.
- Ajout de crops desktop et mobile pour les cartes de personnages, groupes et régions.
- Optimisation, remplacement et normalisation de nombreux visuels existants, dont les images du bestiaire, des oeuvres et des pages d'histoire.
- Suppression d'anciens assets devenus inutiles, notamment certains visuels d'oeuvres remplacés.
- Mise à jour des données de recherche, des données d'oeuvres et des données de crops.
- Réparation et normalisation des références d'images dans les pages HTML, les styles, les scripts et les fichiers de données.
- Remplacement de la carte de Brouce Boulgoure par l'asset générique `notfound.png` dans les profils, données et aperçus liés.

### Architecture, serveur et performances

- Refonte du serveur monolithique en modules dédiés : configuration, routes, stockage SQLite, redirections, compression, rate limiting, splash DLE et tendances.
- Réduction de `server.js` à un point d'entrée plus léger et centralisation de la logique serveur dans `lib/`.
- Migration vers une base SQLite unifiée pour les likes et les victoires DLE, avec données locales ignorées par Git.
- Ajout d'un logger structuré JSON configurable avec `LOG_LEVEL`.
- Ajout de la compression Brotli/gzip, des ETags, des réponses `304 Not Modified` et du cache immutable pour les ressources statiques.
- Ajout du versionnement des CSS et JS locaux par hash de contenu.

### Interface, responsive et jeux

- Amélioration des pages Personnages, Régions, Groupes, Histoire, Chronologies, Oeuvres, Galerie, Bestiaire, Lexique, Contact et À propos.
- Mise à jour des expériences DLE, Splash DLE, Quiz DLE, Citation DLE et Krosmoz Fighting.
- Ajout de la galerie de trophées Krosmoz Fighting et amélioration du stockage local du jeu.
- Harmonisation de plusieurs styles, états responsive, popups, cartes, listes, détails et modes de recherche.
- Remplacement des nombres de coeurs simulés sur les cartes d'index par les vrais compteurs enregistrés en base SQLite, avec maintien du compteur visible sur chaque carte.
- Suppression de l'ancien fichier `styles/personnages/personnages-crops.css`, remplacé par les nouvelles données et règles de crops.

### Contrôles automatisés

- Ajout et mise à jour des outils de contrôle d'assets, versionnement, export et génération des données Krosmoz DLE.
- Ajout de scripts npm pour vérifier les références d'assets et tester Krosmoz Fighting.
- Vérification finale : aucune référence d'asset cassée sur 14 211 références analysées.
- Vérification finale : tests Krosmoz Fighting OK.

08/07/2026

- Ajout massif de nouveaux boss dans la page Bestiaire / Boss.
- Ajout de nouvelles fiches boss : Barberyl Clochecuivre, Batofu, Blop Multicolore Royal, Blanc, Boostache, Bworker, Bworkette, Chafer Ronin, Chêne Mou, Corailleur Magistral, Corbeau Noir, Craqueleur Légendaire, Crocabulia, Dantinea, Dazak, Darkli Moon, Dragon Cochon, El Piko, Founoroshi, Glourséleste, Gourlo le Terrible, Grolloum, Grunob, Maître Pandore, Mallefisk, Mantiscore, Meulou, Minotoror, Minotot, Mob l’Éponge, Moon, Nagate, Nelween, Noir, Obsidiantre, Ougah, Peki-Peki, Phossile, Protozorreur, Rakoopeur, Reine Nyee, Roi Nidas, Royalmouth, Scarabosse Doré, Shin Larve, Shogun Tofugawa.
- Ajout des visuels associés aux nouveaux boss dans assets/bestiaire/boss/.
- Remplacement du background du bestiaire par une nouvelle image.
- Correction de nombreux accents et fautes d’encodage dans les textes des boss.


12/06/2026

- Refonte de la page Bestiaire avec un livre interactif et une navigation par familles.
- Ajout d’une page dédiée aux Boss du bestiaire.
- Ajout des assets boss : Bouftou Royal, Abraknyde Ancestral, Anérice, La Déchireuse, Le Chouque, Tofu Royal, Wa Wabbit.
- Remplacement du background du bestiaire par une nouvelle image.
- Ajustement des mentions légales sur le bestiaire : affichées derrière le livre, sans scroll de page.
- Réduction et réalignement des mentions légales avec le lien À propos sur la même ligne.
- Correction des accents dans les textes du bestiaire et des boss.
- Mise à jour de plusieurs assets et styles de l’accueil.
- Suppression d’anciens visuels devenus inutiles.

10/06/2026

- réduction des requêtes inutiles des likes
- meilleur cache css & JS
- chargement différé des images du bestiaire
- suppresion d'images non utilisées
- suppresion de doublons d'images
- nettoyage de fichiers sources&
- suppresion d'anciens parchemins et variantes inutiles
- correction de texte mal encodé
- ajouts d'éléments visuels dans la page d'accueil
- améliorations visuelles du bestiaire
- assets dédiés à l'interface du bestiaire
- mise à jour des données de recherche du site
- ajout de nouvelles entrées au bestiaire dans l'index de recherche
- ajout de pages dans le bestiaire : armutin, bitolder, bitouf, blero, boulepique, brikolereux, centoror, chtigre, crustorail, dopeul, dostrogo, dragodinde, dragoeuf, fennex, fricochères, gelikans, givrefoux, gloursons, glutins, gobelins, goules, lémure, léohyène, mansot, milimulous, moskito, mufafah, mulous, nécrotique, obvijevan, ondine, oni, ouroboulos, pandikaze, pichon, piou, pissenlit diabolique, porcos, porkass, prespic, ribs, roses démoniauqes, rykaon, sanglacier, sanglier, scorbute, scordion, sidoas, sinistrofu, sinistros

06/06/2026

- Modification de l'horloge chonologie
- Ajout du bestiaire avec les montres suivants : Tofu, Bouftou, Larves, Bwork, Scarafeuille, Chacha, Abraknyde, Wabbit, Malter, Crocodaille, Chafer, Koalak, Gligli, Truche, Trooll, Arakne, Blop, Boo, Cacterre, Corbac, Craqueleur.
- Fix navbar artefact
- Fix Dns + server.js et redirection 301 (utilisation de cloudflare au lieu de ionos)
- Ajout des personnages Ganymède et Hell Mina
- Passage de Reine des Voleurs et Roi Nidas dans le groupe Ennemis au lieu de Srambad / énutrofors


05/06/2026

- Mise à jour de la page d’accueil
- Ajout de nouveaux visuels sur l’accueil
- Ajout d’une barre de progression sur l’accueil
- Ajout du Dofus Forgelave
- Ajustement de la recherche des artefacts
- Suppression de l’ancien visuel colonne-crop.webp
- Ajout de nouveaux groupes sur la page Groupes
- Mise à jour des cartes de groupes
- Ajout de Klime, Missiz Frizz et Nileza dans les liens personnages
- Ajustement de plusieurs fiches personnages
- Mise à jour des styles CSS de l’accueil, des artefacts, des groupes et des personnages
- Mise à jour des fichiers de recherche et navigation
- Mise à jour du sitemap
- Ajout de nombreuses redirections dans _redirects
- Nettoyage de fichiers inutilisés non référencés dans le projet

03/06/2026

- Ajout d’une barre de recherche sur la page Artefacts
- Ajout du tri A-Z sur les artefacts
- Ajustement du style du bandeau Artefacts pour le rapprocher de celui des Régions
- Ajout d’une fine barre dorée entre la navbar et le bandeau Artefacts
- Ajout de nouveaux artefacts et images associées : Dofus Argenté Dofus Cawotte Dofus Tacheté Dofus Vulbis Dolmanax Domakuro Dorigami
- Ajout de nouveaux personnages et portraits : Amayiro Az Ilyzaelle Imagirorukam Oto Mustam
- Ajout de nouveaux groupes : Bontariens Brakmariens
- Mise à jour de plusieurs pages Régions
- Mise à jour de plusieurs pages Personnages
- Mise à jour de plusieurs pages Groupes
- Mise à jour des fichiers de recherche, navigation et sitemap
- Mise à jour de styles CSS et scripts JS liés aux pages index et détails

02/06/2026

- changement de la gestion des likes sur les pages, json > SQLite

- Page d’accueil ajustée : fond histoire en image au lieu de vidéo, pop-up Méryde réduite.
- Page Almanax enrichie avec un encart et une intro sur les Mérydes.
- Index des régions réorganisé en grandes catégories.
- Styles des cartes régions améliorés.
- Image de Kelba remplacée et actualisée.
- Signatures projet ajoutées ou corrigées dans plusieurs fichiers JS/CSS.

01/06/2026

- Ajout de la page / section Almanax.
- Ajout de nouveaux personnages et de leurs pages.
- Ajout de nouveaux groupes, dont les Mérydes et les Poupées de Sadida.
- Ajout de nouveaux visuels pour personnages, groupes et œuvres.
- Mise à jour de plusieurs pages personnages existantes.
- Amélioration des chronologies et des pages œuvres.
- Mise à jour de la recherche et des données associées.
- Améliorations visuelles sur plusieurs pages du site.
- Ajout de data/reactions/page-likes.json au .gitignore.
- Retrait du fichier des likes du suivi Git pour éviter la remise à zéro au push.


- Personnages ajoutés :

Bellodana
Bethel Akarna
Ecaron
Gein
Ibago
Lacrima
Ladysally
Lophapharo
Maminala
Meriana
Pepavara
Razeriane
Yopo

- Personnages existants modifiés :

Belladone
Biste
Dathura
Dragon Cochon
Efrim
Frida Mofette
Glip
Grande Déesse Eliatrope
Hyrkul
Ignemikhal
Lancedur
Lokus
Lou
Maimane
Maskemane
Menalt
Mina
Percimol
Phaeris
Rathrosk
Razortemps
Xav le Boulanger
Yrehn

31/05/2026

- Refonte du logo du site & favicon. 
- Logo de la navbar légèrement agrandi.
- Ajout de favicons propres : .ico, PNG 32x32 et Apple Touch Icon.
- Mise à jour des pages existantes pour utiliser les nouvelles favicons.
- Ajout automatique des favicons sur les nouvelles pages si elles chargent les scripts communs via legal-notice & site-commun.js 



 page artefact : 
- Responsive mobile ajouté.
- Colonne mobile élargie et placée sous l’artefact.
- Texte mobile centré.
- Cadre texte fixé sur la moitié basse de l’écran.
- Scroll interne gardé, scrollbar cachée.
- Petite flèche ajoutée quand il reste du texte à lire.
- Cadre texte stabilisé pour ne plus bouger entre les artefacts.

29/05/2026


- Ajout d’une nouvelle page dédiée aux artefacts du Krosmoz.
- Ajout des ressources visuelles associées : Dofus, Dokoko, Eliacube, faux Dofus et visuels de décor.
- Ajout du script dédié à l’affichage et aux interactions de la page Artefacts.
- Ajout de la feuille de style spécifique à cette nouvelle section.


- Ajout de l’entrée “Artefacts” dans le menu principal, dans la catégorie “Autres”.
- Ajout des routes et redirections propres à la page Artefacts.
- Ajout de la page Artefacts au sitemap.

- Ajustement de l’affichage du compteur de cœurs sur les pages de groupes et de régions.
- Repositionnement du bloc de vote dans les aperçus de détail lorsqu’il est présent.


- Simplification des textes affichés autour du vote.
- Gestion plus souple de la note explicative, désormais optionnelle selon le contexte.
- Allègement de l’affichage du compteur dans certains modes, notamment les vues résumé.




28/05/2026

- Ajout d’un système de cœurs pour aimer les pages de personnages, régions et groupes.
- Ajout d’une API locale pour enregistrer, récupérer et annuler les votes.
- Ajout du fichier de données des réactions : `data/reactions/page-likes.json`.
- Mise à jour de la galerie pour inclure aussi les images de régions et de groupes, pas seulement les personnages.
- Amélioration de la recherche et des textes de la page Galerie.
- Mise à jour des visuels de Jiva avec de nouvelles images de bannière et de carte.
- Remplacement de l’ancienne carte de Jiva sur les pages liées : personnages, Bonta, Frigost, Gardiens des Mois et test de personnalité.
- Ajustement du fond de la page personnage de Jiva.
 - Conversion des dernières images d'assets encore en .png vers .webp et mise à jour des chemins concernés.
 - Normalisation des noms d'images les plus problématiques, dont les portraits d'affinités générés avec identifiants techniques, et mise à jour des chemins associés.
 - correction d'une incohérence liée à la saison 4, modification du texte dans 24 pages. (rapport à l'éliacube)

groupes/eliatropes
groupes/mechasmes
histoire/necromonde
histoire/island of wakfu
histoire/origines
personnages/adamai
personnages/balthazar
personnages/efrim
personnages/glip
personnages/grande-deesse
personnages/grougaloragran
personnages/mina
personnages/nora
personnages/orgonax
personnages/phaeris
personnages/qilby
personnages/shinonome
personnages/yugo
regions/inglorium
region/monde-des-douzes
region/necromonde


27/05/2026 :

- Ajout de la rubrique : Groupes avec les groupes suivants :

Confrérie du tofu
éliatropes
éliotropes
fratrie des oubliés
gardiens des mois
méchasmes
multimans
ordre du coeur vaillant


- Ajout de nouveaux personnages :

Allister
Brumaire
Hécate
Maimane
Ménalt
Pouchecot
Prysmaradoth
Rathrosk
Raval
Reine des Voleurs
Roi Nidas
Rosal
Silouate
Silvosse
Solar
Sumens
Thanatena
Ulgrude

- Mise à jour de Djaul avec une nouvelle image et de nouvelles infos.
- Suppression de Bellaphone côté personnages, déplacé vers les groupes.
- Ajout de liens internes vers les nouvelles pages de groupes dans plusieurs biographies.
- Mise à jour du menu principal : ajout de Groupes, déplacement de Jeux dans Autres.
- Passage général aux URLs propres sans .html.
- Ajout de redirections des anciennes URLs .html vers les nouvelles URLs sans .html.
- Passage du domaine canonique en https://univers-krosmoz.fr sans www.
- Redirection du www vers univers-krosmoz.fr.
- Mise à jour du sitemap.xml avec les nouvelles pages et les URLs sans .html.
- Mise à jour des balises SEO : canonical, Open Graph, Twitter et JSON-LD.
- Ajout des preconnect Google Fonts pour optimiser le chargement des polices.
- Suppression d’anciens médias d’accueil devenus inutilisés.
- Enrichissement du test de personnalité avec beaucoup de nouveaux résultats/personnages.
- Mise à jour du quiz Krosmoz.
- Ajustements visuels sur l’accueil, les pages personnages, les jeux et les régions.

25/05/2026 :

- Modification et simplification du backend du krosmoz-quiz : utilisation d'un CSV modifiable et autoupdate avec cache buster
- Optimisation du format de certaines images encore en .png vers .webp
- Ajout d'un système de tri dans la page d'index des régions.
- Correction de texte, fautes de frappes, accents sur diverses pages.

- Ajout de 32 nouvelles régions & biographies : 

abysses-sufokia
arbre-vagabonds
bibliotemple
bilbyza
cania
crocuzko
dimension-obscure
domaine-sauvage
ereboria, ether
externam
foire-du-trool
ile-aux-moines
ile-de-rok
ile-des-brumes
ile-minotoror
ile-nowel
ile-wabbits
katrepat
kelba
kolizeum
mer-dasse
mont-zinit
montagnes-koalaks
nimotopia
pandalousie
plan-materiel
pyramide-ocre
royaume-chuchoku
royaume-sadida
srambad
vulkania

- Ajout de 5 nouveaux personnages : 

balance-krosmique
ereziah-melkewel
lance-originelle
ombre
prosperus-elementor

- Corrections/ajouts dans sitemap.xml, _redirects, recherche globale et données SEO : 
    Ajout de 5 redirections courtes pour les nouveaux personnages :
     /balance-krosmique.html -> /pages/personnages/balance-krosmique.html
     /ereziah-melkewel.html -> /pages/personnages/ereziah-melkewel.html
     /lance-originelle.html -> /pages/personnages/lance-originelle.html
     /ombre.html -> /pages/personnages/ombre.html
     /prosperus-elementor.html -> /pages/personnages/prosperus-elementor.html

- Ajout de 58 nouvelles entrées dans l'index de recherche 
- Ajout de "Zaki" dans les métadonnées de l'accueil & index avec redirection vers a-propos. 
- Ajout de redirections globales vers / et plus vers .html 

24/05/2026 :

- Ajout de la page "à propos" : informations sur la création du site et notre façon  de fonctionner. 
- Refonte de la chronologie des oeuvres > ajout de la page "oeuvre" qui retrace mieux les oeuvres liées au krosmoz et à son univers.
- Ajout de la page histoire : Savara
- Ajout des régions et leurs biographies : 

incarnam
nécromonde
osavora
enutrosor


23/05/2026 : 

- Création d'un README et d'un CHANGELOG pour être plus transparents sur ce qu'on fait ou non.
- Optimisation du code et réorganisation de l'arborescence de travail : styles/, pages/, data/, assets/, scripts/
- Optimisation des images de l'accueil : passage de PNG à WebP et mise à jour du CSS 

- Correction de la biographie de dathura : oublie de plusieurs accents et faute de frappe
- Correction de la biographie de khan karkass : retour à la ligne trop brut
- Correction de la bioraphie de Qilby :  oublie d'un accent, faute de frappe multiples
- Correction de la biographie de Joris : oublie d'accent et faute de frappe

- Refonte complète de l'accueil : fond visuel, optimisation, scroll dynamique 
- Correction d'un scroll inutile dans le jeu des personnages
- Correction d'un script region-detail-overview.js : mauvais chemin d'arborescence
- Ajout des mentions légales dans la page quiz-krosmoz 



- Nouveau contenu ajouté : 

 Ajout de pages de régions : 

Krosmoz
Inglorium
Monde des Douze 
Xélorium
Hormonde
Ecaflipus
Shukrute

Ajout de pages biographiques pour les régions :

Amakna
Archipel de Valonia
Astrub
Bonta
Brâkmar
Frigost
Île de Moon
Île d’Otomaï
Pandala
Saharach
sufokia
Krosmoz
Inglorium
Monde des Douze
Xélorium
Hormonde
Ecaflipus
Shukrute

Ajout de nouveaux visuels de régions :

Krosmoz
Inglorium
Monde des Douze
Xélorium
Hormonde
Ecaflipus
Shukrute

(certaines régions sont encore en éditions et n'ont donc pas de texte ou les bons personnages)
