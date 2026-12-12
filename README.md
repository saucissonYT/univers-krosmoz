# Univers Krosmoz

[**Visiter univers-krosmoz.fr**](https://univers-krosmoz.fr/) · [Journal des mises à jour](CHANGELOG.md) · [Contacter l’équipe](https://univers-krosmoz.fr/contact)

Univers Krosmoz est une encyclopédie francophone créée par des fans de **DOFUS**, **WAKFU** et **WAVEN**. Elle accueille **40 000 visiteurs uniques par mois**.

Dans quel ordre découvrir les œuvres du Krosmoz ? À quelle époque se déroule une aventure ? Le site propose deux chronologies pour répondre à ces questions. Les fiches relient ensuite les personnages, les lieux et les événements qui traversent les jeux, les séries et les bandes dessinées.

## Explorer le Monde des Douze

| Rubrique | À découvrir |
| --- | --- |
| [Chronologie historique](https://univers-krosmoz.fr/pages/chronologies/chronologie-historique) | Les événements qui ont façonné le Krosmoz, replacés dans leur époque. |
| [Chronologie des œuvres](https://univers-krosmoz.fr/pages/chronologies/chronologie-oeuvres) | Les liens entre les récits racontés sur différents supports. |
| [Personnages et groupes](https://univers-krosmoz.fr/personnages) | Le parcours des personnages, leurs alliances et leurs apparitions. |
| [Almanax](https://univers-krosmoz.fr/almanax) | Les Mérydes et les gardiens des mois. |
| [Krosmozdle](https://univers-krosmoz.fr/classique-dle) | Un personnage à deviner chaque jour, avec des variantes autour des citations et des illustrations. |

Une erreur dans une fiche ou une source à proposer ? [Écris à l’équipe](https://univers-krosmoz.fr/contact) en indiquant la page concernée et, si possible, la référence de l’œuvre.

## Démarrer en local

Le site utilise **Node.js 22** à partir de la version **22.19.0**, npm, SQLite et Sharp. Avec nvm, `nvm install` puis `nvm use` sélectionnent la version indiquée dans [`.nvmrc`](.nvmrc).

Depuis la racine du dépôt, lance les commandes suivantes.

```sh
npm ci
npm start
```

Ouvre ensuite [localhost:3000](http://localhost:3000). Au démarrage, le serveur initialise les bases SQLite dans `.data/` par défaut. Après un changement de version de Node.js, relance `npm ci` pour réinstaller les modules natifs.

Le formulaire de contact utilise `RESEND_API_KEY`, `RESEND_FROM` et `CONTACT_TO`. Configure ces valeurs dans l’environnement du serveur. Ne publie aucune clé dans le dépôt.

## Repères pour la maintenance

- `index.html` et `pages/` contiennent l’accueil et les rubriques du site.
- `assets/`, `styles/` et `scripts/` regroupent les médias, les styles et les interactions.
- `data/` contient notamment les catalogues, l’index de recherche et les données des jeux.
- `server.js` et `lib/` assurent le service des pages, les API et la persistance.
- `tools/` rassemble les générateurs, les contrôles et les tests.

Sur Railway, conserve la commande de démarrage de [`railway.toml`](railway.toml) et utilise un volume persistant pour les bases SQLite. Le [guide de maintenance](docs/maintenance.md) détaille les réglages de production, la mise à jour des fiches, le versionnement des ressources et les tests ciblés.

## Droits et crédits

Univers Krosmoz est un **site de fans non officiel**, indépendant d’[Ankama](https://www.ankama.com/). Les marques, personnages, illustrations et autres éléments du Krosmoz appartiennent à Ankama ou à leurs titulaires respectifs.

Tous droits réservés sur les créations originales du projet. Pour les conditions de réutilisation et les demandes d’autorisation, consulte le fichier [LICENSE](LICENSE).
