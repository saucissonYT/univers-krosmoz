# Maintenance d’Univers Krosmoz

[Retour au README](../README.md)

## Nouveautés et miniatures

Les « Nouveautés » sont calculées au démarrage du serveur à partir des fiches HTML présentes dans les rubriques de contenu, puis servies par `/api/latest-fiches`. Les cinq dernières sont affichées ; les index, redirections, pages sans titre et pages `noindex` sont exclus. Une nouvelle fiche est détectée au prochain démarrage/déploiement, sans ajout manuel dans un catalogue. Une modification de fiche ne change pas sa date ; une suppression la retire de la liste.

La première détection est conservée dans la table SQLite `latest_fiches`. Le fichier interne `lib/server/latest-fiches-baseline.json` initialise les dates des fiches déjà présentes avec leur premier ajout dans Git ; il ne nécessite pas de maintenance pour les nouvelles fiches. Git n'est pas requis sur le serveur. En production, `KROSMOZ_DATABASE_DIR` doit pointer vers un volume persistant pour conserver les dates des futures fiches entre déploiements. À date identique, le classement utilise l'URL.

Les cartes des dernières fiches de l’accueil utilisent des miniatures WebP et `srcset`, avec chargement différé. Les recadrages existants de l’index Figures sont conservés ; ses images lourdes utilisent également des miniatures. Les originaux restent disponibles pour les fiches et la galerie.

Pour régénérer les miniatures existantes, exécuter `python tools/generate-card-images.py` avec Pillow disponible, puis `npm run version:assets`. Les variantes sont générées dans `assets/card-thumbnails/`, avec une empreinte de leur source dans le nom. `sources.json` conserve leur provenance pour les générations suivantes ; `data/card-images.js` fournit les tailles à l’accueil. Le fichier historique `data/latest-fiches.js` reste une source pour cet outil de miniatures, mais ne pilote plus les nouveautés. Les nouvelles cartes utilisent automatiquement leur image Open Graph originale si aucune miniature n'est disponible.

## Historique des vidéos et des actualités

Au démarrage, le serveur reprend les liens YouTube des cartes Médias et des sources des fiches personnages, ainsi que les sauvegardes locales des flux. Plusieurs citations de la même vidéo donnent un seul résultat, recherchable par les différents libellés et les noms des personnages. Pour un lien portant uniquement un numéro d’épisode, placer le nom de la série dans une balise `<cite>` avant le lien, dans le même élément de liste.

L’attribut `title` du lien permet de préciser un titre complet. Si YouTube refuse la lecture intégrée d’une vidéo, ajouter `data-youtube-external` au lien de la fiche pour ouvrir directement sa page d’origine depuis la loupe.

Le serveur relève les cinq sources d’actualités et les listes YouTube toutes les cinq minutes, même sans visite de l’accueil. Les critères éditoriaux des flux sont conservés. La limite de cinq actualités ne s’applique qu’à l’accueil.

La table SQLite `search_publications` conserve les titres, résumés, sources, dates et liens ou identifiants YouTube sans limite de durée. Sauvegarder la base située dans `KROSMOZ_DATABASE_DIR` avec les autres données du site. Les vidéos et les articles complets restent chez leurs éditeurs. Une publication retirée par son auteur peut donc devenir indisponible.

La loupe demande le catalogue via `GET /api/news-feed` avec l’en-tête `X-Krosmoz-Publications`. Elle transmet la dernière version reçue pour éviter de recharger un catalogue inchangé. Les mots saisis restent dans le navigateur. Les contrôles de recherche et de persistance sont inclus dans `npm run check:search`.

## Vérifications avant publication

Avant une publication, les contrôles principaux sont :

- `npm run test:api-abuse` pour vérifier les limites des écritures, les usages humains et le plafonnement mémoire sans démarrer de serveur ;
- `npm run test:dle-target` pour vérifier le choix serveur de Classique DLE et sa persistance dans une base en mémoire (better-sqlite3 installé ou Node 22.13+ pour le moteur SQLite intégré) ;
- `npm run test:static-access` pour vérifier le blocage des fichiers internes et les routes publiques, sans démarrer de serveur ;
- `npm run check:assets` pour vérifier les références d'assets ;
- `npm run version:assets` pour mettre à jour le versionnement des fichiers statiques ;
- `npm run check:versions` pour vérifier que toutes les versions sont à jour.

Les changements publiés sont consignés dans le [journal des modifications](../CHANGELOG.md).

## Fichiers accessibles par HTTP

Les images, polices et médias servis par Node utilisent `Cache-Control: public, no-cache` : le navigateur peut conserver les fichiers, mais doit les revalider avant réutilisation. Un fichier inchangé reçoit une réponse 304 sans nouveau transfert. Cette règle s’applique aussi aux URL d’images avec `?v=`, car les outils peuvent remplacer le fichier sous-jacent sans modifier ses références. Le cache `immutable` reste réservé ici aux CSS/JS versionnés. Test ciblé : `npm run test:image-cache`.

Les réponses reçues avant ce correctif peuvent encore rester dans les anciens caches longue durée. Pour imposer immédiatement une nouvelle image à ces visiteurs, modifier son URL (nom ou version) et, si nécessaire, purger le cache du proxy/CDN. Le changement d’en-têtes s’applique aux nouvelles réponses du serveur Node.

Le serveur sert uniquement les pages HTML, les ressources des dossiers `assets/`, `styles/` et `scripts/`, les fichiers publics de la racine et les données explicitement déclarées dans `lib/server/static-access.mjs`. Tout nouveau fichier de données utilisé par le navigateur doit être ajouté à cette liste. Les bases, fichiers Git, configurations et rapports restent privés, y compris en local. Le chemin réel des fichiers est aussi contrôlé pour bloquer les liens symboliques vers des fichiers privés.

## Cible quotidienne de Classique DLE

`GET /api/dle-target?game=classique` calcule la cible côté serveur à partir de `data/krosmoz-dle.json` et de la date de Paris. Les paramètres `candidate` et `day` fournis par le client sont ignorés ; les autres jeux sont refusés sur cette route. Une cible déjà enregistrée reste stable si elle appartient au catalogue ; une ancienne cible inconnue est remplacée par le calcul serveur. Le catalogue est chargé une fois par processus : redémarrer le serveur après sa mise à jour. Le calcul conserve le calendrier du mode statique actuel, contrôlé par un test de parité.

## Protection des API

Toutes les écritures `/api/*` exigent `Content-Type: application/json`. Les requêtes de navigateur provenant d'une autre origine ou signalées `cross-site` sont refusées avant la lecture du corps. Cette protection bloque les formulaires et requêtes simples intersites capables de déclencher un effet de bord sans lire la réponse.

### Protection contre les rafales

Les POST de likes, victoires DLE et visites de tendances, ainsi que les proxys YouTube en lecture, sont limités avant tout traitement coûteux. Changer de voterId ou visitorId ne recrée pas de quota. Les limites par IP utilisent une réserve qui se recharge progressivement :

| Route | Réserve initiale | Recharge |
| --- | --- | --- |
| Likes | 20 actions | 1 action/seconde |
| Victoires DLE | 10 actions | 1 action/2 secondes |
| Visites de tendances | 40 actions | 2 actions/seconde |
| Flux YouTube | 10 requêtes | 1 requête/10 secondes |
| Miniatures YouTube | 60 requêtes | 2 requêtes/seconde |

Une limite commune par IP (100 actions, recharge de 3/seconde) et une limite globale par processus (500 actions, recharge de 100/seconde) complètent ces protections. Les limites existantes par identifiant restent actives. Une réponse 429 indique un excès temporaire, avec Retry-After. Aucun quota journalier n'est ajouté : 100 likes répartis sur une journée restent permis. Les personnes partageant une IP partagent la réserve ; les IPv6 sont regroupées par préfixe /64. Chaque limiteur conserve au maximum 10 000 clés et refuse les nouvelles clés lorsque sa capacité est atteinte, jusqu'à expiration des entrées.

Par défaut, l'IP vient de la connexion réseau. N'activer TRUST_PROXY que derrière un proxy de confiance qui remplace X-Forwarded-For ou y ajoute à droite l'adresse de connexion du client, en empêchant tout accès direct au serveur. La protection anti-abus prend alors la dernière adresse valide de cet en-tête (sinon l'adresse réseau). Vérifier ce contrat et l'IP obtenue avant publication pour ne pas regrouper tous les visiteurs sous l'IP du proxy.

Ces limites sont locales au processus et repartent à zéro au redémarrage. Le déploiement actuel doit donc rester sur une seule instance ; tout passage à plusieurs instances doit être précédé d'un limiteur partagé au proxy/CDN ou dans un stockage commun. Elles limitent les rafales et les écritures automatisées ; elles ne prouvent pas qu'un visiteur est une personne unique ni qu'une victoire a été obtenue honnêtement, et ne remplacent pas une politique de rétention ou un quota disque.

## Référencement des œuvres

Les fiches utilisent une URL canonique fonctionnelle : `/pages/chronologies/oeuvre-detail?work=<slug>`. Le serveur fournit les métadonnées spécifiques (titre, description, canonical, Open Graph, Twitter et JSON-LD) dès la réponse HTML. Les anciennes URL `/pages/chronologies/oeuvre/<slug>` redirigent vers la fiche correspondante. Les identifiants internes des likes restent inchangés.

Après une modification du catalogue dans `scripts/chronologie-oeuvres.js`, lancer `npm run generate:work-seo` pour actualiser `lib/server/works-seo.json` et les URL du sitemap, puis redémarrer le serveur. `npm run test:work-seo` vérifie leur fraîcheur et teste les réponses des fiches sans lancer de serveur. Les métadonnées serveur nécessitent le déploiement Node du projet ; un hébergement purement statique ne les personnalise pas à partir de la query string.

## Vérification des liens de recherche

Après une modification de `data/search/search-data.js` ou la suppression d’une page, exécuter `npm run check:search` avant publication. Ce contrôle parcourt toutes les destinations de l’index avec le gestionnaire de routes du site, suit les redirections et signale les pages introuvables sans démarrer de serveur.

## Versionnement des fichiers statiques

Après une modification de CSS ou JavaScript, exécuter `npm run version:assets`, puis `npm run check:versions` avant publication. Le calcul traite les dépendances JavaScript imbriquées (y compris les modules `.mjs`) avant leurs chargeurs, puis les pages HTML. Un seul passage suffit. Les paramètres autres que `v` et les fragments d’URL sont conservés.

Le mode `--check` calcule les mêmes versions en mémoire sans écrire. Il échoue si des références sont périmées. Les cycles de dépendances sont signalés avant toute écriture. `npm run test:version-assets` vérifie ces comportements sur des fichiers temporaires. Le workflow GitHub `Vérification des versions statiques` lance ces deux contrôles sur les push et les pull requests ; une protection de branche doit rendre ce contrôle obligatoire si l’on souhaite bloquer les fusions.

## Calendrier quotidien des DLE

Le sélecteur reconstruit un calendrier continu depuis le 1er janvier 1970, indépendamment de l’ordre des requêtes et de l’ordre des entrées du catalogue. Une cible est exclue pendant les 50 jours suivants (retour au plus tôt à J+51), si au moins 51 identifiants distincts sont disponibles. Avec un catalogue plus petit, le sélecteur reprend l’entrée absente depuis le plus longtemps. Pour Citation, la limite porte sur le personnage qui parle. Pour le Quiz, elle porte sur chaque question dans sa difficulté. Les citations sont ajoutées au calendrier à leur date `availableFrom`, sans recalculer les jours antérieurs avec le nouveau sous-ensemble.

Classique conserve les cibles valides déjà enregistrées et exclut les cibles réellement stockées des 50 derniers jours, notamment lors du passage depuis l’ancien algorithme. Les parties déjà enregistrées ne sont pas réécrites. Le calendrier statique reste dépendant du catalogue : une suppression ou une modification rétroactive peut le changer ; les modes sans historique serveur ne garantissent pas la continuité avec un ancien catalogue ou l’ancien algorithme.

Lancer `npm run test:dle-calendar` et `npm run test:dle-target` après une modification de sélection. Les tests contrôlent notamment les 5 et 8 mai 2026, trois années de non-répétition, la parité navigateur/serveur, les disponibilités et la conservation des cibles persistantes.

### Parties DLE à minuit

Classique, Citation et Splash conservent la date de Paris capturée à l’ouverture pour la cible, les sauvegardes, les statistiques et les partages. Le Quiz conserve également sa date de session. Après minuit, le compteur propose un lien vers le nouveau défi sans interrompre la partie en cours.

L’API des victoires exige désormais `day` en POST et accepte seulement aujourd’hui ou hier à Paris ; une date absente, future ou plus ancienne reçoit une réponse 409 sans écriture. Le GET accepte ce même paramètre (aujourd’hui par défaut). Une partie plus ancienne reste enregistrée localement à sa date, mais n’alimente pas le compteur serveur. Les anciens clients doivent recharger la page pour envoyer la date.

Vérification ciblée : `npm run test:dle-midnight` (horloge simulée et base en mémoire, aucun serveur lancé).

### Stockage des jeux indisponible

Les DLE utilisent `scripts/safe-storage.js`. Si le stockage local est bloqué ou plein, les dernières valeurs et les suppressions restent en mémoire pendant la session. Un message unique prévient du risque de perte en quittant la page. Aucune sauvegarde existante n’est supprimée pour libérer de la place.

Contrôle ciblé : `npm run test:game-storage`.

Le compte à rebours partage un formateur de date, calcule son échéance une fois et la réévalue au retour de visibilité. Vérification des journées de 23/25 heures et du coût des rafraîchissements : `npm run test:dle-countdown`.

Les fenêtres de résultat et de partage des DLE utilisent une gestion commune du focus : Tab/Maj+Tab restent dans la fenêtre active, les éléments extérieurs deviennent inertes et Échap ferme uniquement la fenêtre supérieure. La fermeture restaure le focus et l’état `inert` antérieur. `npm run test:dle-dialog` vérifie ces interactions sur un DOM simulé ; une validation manuelle avec lecteur d’écran reste complémentaire.
