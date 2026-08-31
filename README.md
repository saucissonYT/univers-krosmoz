# Univers Krosmoz

Site non officiel autour de l'univers du Krosmoz, avec des pages dédiées à l'histoire, aux personnages, aux régions, aux groupes, à l'Almanax, aux chronologies, aux artefacts, aux jeux et aux médias.

## Structure

- `index.html` : page d'accueil.
- `pages/almanax/` : Almanax, gardiens des mois et Mérydes.
- `pages/artefacts/` : page dédiée aux artefacts du Krosmoz.
- `pages/histoire/` : pages d'histoire et récits.
- `pages/personnages/` : fiches personnages.
- `pages/groupes/` : fiches des groupes et factions.
- `pages/regions/` : pages des régions et index classé par grandes catégories.
- `pages/chronologies/` : chronologies du Krosmoz.
- `pages/about/` : page de présentation du site et des sources.
- `pages/contact/` : page de contact.
- `pages/jeux/` : quiz et jeux du site.
- `pages/lexique/` : lexique du Krosmoz.
- `pages/media/` : galerie et contenus médias.
- `styles/` : styles communs et styles propres à chaque section.
- `scripts/` : scripts partagés et interactions.
- `assets/` : images, logos et visuels.
- `data/` : données utilisées par les pages, la recherche, la galerie et les réactions.

## Etat actuel du site

Le site regroupe actuellement plusieurs grandes sections de contenu :

- 273 fiches personnages ;
- 96 pages de groupes et factions ;
- 131 pages de régions ;
- 86 pages d'histoire et de récits ;
- des pages dédiées à l'Almanax, aux artefacts, au bestiaire, aux chronologies, au lexique et aux médias ;
- 9 pages de jeux, dont Classique DLE, Citation DLE, Splash DLE, QuizDLE, le jeu des personnages et Krosmoz Fighting.

Le projet utilise aussi :

- un serveur Node.js modulaire dans `server.js` et `lib/server/` ;
- des données de recherche, de galerie, de jeux et de contenus dans `data/` ;
- plus de 5 000 assets visuels dans `assets/` ;
- des scripts de contrôle et de maintenance dans `tools/`.

## Maintenance

Avant une publication, les contrôles principaux sont :

- `npm run check:assets` pour vérifier les références d'assets ;
- `npm run version:assets` pour mettre à jour le versionnement des fichiers statiques ;
- `npm run test:krosmoz-fighting` pour contrôler les données et règles de Krosmoz Fighting.

Le détail des changements publiés est suivi dans `CHANGELOG.md`.

## Notes

Univers Krosmoz est un projet de fans. Les oeuvres du Krosmoz et leurs contenus associés appartiennent à Ankama.
