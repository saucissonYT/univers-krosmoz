# Ban’Kama et le classement Discord

Le joueur garde une seule progression. Dès l’arrivée sur le site, ses actions sont vérifiées par le serveur, même en invité et même si Discord n’est pas encore configuré. Le jeu reste sauvegardé dans le navigateur. Une connexion Discord reprend cette progression et publie les résultats vérifiés. La déconnexion retire le joueur du classement et permet de continuer en privé depuis le même navigateur.

Une sauvegarde locale datant d’avant cette vérification reste jouable après migration. Ses bans, fusions, étages et succès déjà acquis ne donnent aucun point de classement rétroactif. Les actions vérifiées depuis cette mise à jour comptent aussi avant la première connexion Discord.

## Activer Discord

1. Dans le [portail développeur Discord](https://discord.com/developers/applications), créer une application web ou ouvrir celle du site. Dans OAuth2, enregistrer l’adresse exacte `https://univers-krosmoz.fr/api/bankama/callback`. Pour les essais locaux, ajouter aussi `http://127.0.0.1:3000/api/bankama/callback`.
2. Configurer les variables du processus Node dans l’environnement approprié. Conserver le secret côté serveur. Un jeton de bot et un accès aux serveurs Discord sont inutiles.
3. Vérifier le volume SQLite et redémarrer le service. Depuis l’origine choisie, ouvrir `/api/bankama/session`. La réponse avant connexion doit être `{"enabled":true,"verify":true,"user":null}`.
4. Ouvrir `/bankama`, bannir deux bots en invité et attendre la synchronisation. Choisir Discord et accepter l’identification. Vérifier que les deux bans figurent dans le classement, puis se déconnecter et vérifier que le profil disparaît et que la partie continue.

| Variable serveur | Valeur |
| --- | --- |
| `DISCORD_CLIENT_ID` | Identifiant de l’application Discord |
| `DISCORD_CLIENT_SECRET` | Secret OAuth2 de cette application |
| `DISCORD_REDIRECT_URI` | Par défaut `https://univers-krosmoz.fr/api/bankama/callback`. En local utiliser l’adresse exacte enregistrée, y compris le port. |
| `KROSMOZ_DATABASE_DIR` | Dossier persistant contenant le fichier partagé `krosmoz.sqlite`. Par défaut `.data/krosmoz`. |

Si les identifiants manquent, si le retour est invalide ou si l’hôte diffère de celui du retour, l’API renvoie `{"enabled":false,"verify":true,"user":null}`. La vérification des invités est opérationnelle, le classement est vide et la connexion est indisponible. Le retour HTTP est réservé aux adresses de boucle locale hors production et hors Railway. En production, utiliser HTTPS. Activer `TRUST_PROXY` uniquement derrière un proxy de confiance configuré pour fournir le bon hôte et l’adresse du client.

Le service SQLite est prévu pour une seule instance sur le volume existant. Avant de modifier son emplacement, sauvegarder la base unifiée et vérifier la reprise des autres données du site. Utiliser une sauvegarde cohérente SQLite, car le journal WAL peut contenir des écritures récentes. Le dépôt ne permet pas de confirmer le montage réel du volume en production.

## Données conservées

Le serveur utilise le [flux OAuth2 Discord](https://docs.discord.com/developers/topics/oauth2) par code avec PKCE S256 et la seule permission `identify`. Il vérifie une tentative liée au navigateur, à usage unique et valable dix minutes. Le jeton Discord sert seulement à récupérer le profil. Le serveur conserve l’identifiant Discord sous forme de texte et le nom affiché, avec le nom d’utilisateur comme valeur de secours.

Le cookie de session du jeu est opaque, HttpOnly, SameSite=Lax et Secure en HTTPS. La session expire après 30 jours et peut être fermée avant cette date. La table `bankama_sessions` ne conserve que l’empreinte du jeton de session, l’identité et l’expiration. Les tentatives et sessions expirées sont purgées lors d’une nouvelle demande de connexion. Sur le proxy, exclure les paramètres de l’URL de retour des journaux, car ils contiennent le code Discord.

Le navigateur conserve la dernière preuve délivrée avec la progression. Pour un invité, `bankama_proofs` conserve les empreintes du jeu et du dernier lot, sa révision, des horodatages et, si la partie a déjà été reliée, la référence du compte. Le serveur ne conserve ni les commandes ni l’état complet d’un invité. Seules les preuves de parties vierges jamais utilisées sont purgées après 180 jours. La preuve reste valable après une longue absence dès qu’un lot est confirmé ou qu’une sauvegarde est migrée. Sans copie locale valide, le serveur ne peut pas reconstituer une partie uniquement invitée.

La table `bankama_players` conserve la dernière progression synchronisée en étant connecté. Seuls le nom affiché, le rang et les quatre valeurs sont publics pendant la session Discord active. La déconnexion ou l’expiration de la session masque le profil. Le compte conserve sa sauvegarde serveur. Les actions suivantes en invité restent locales jusqu’à la prochaine connexion au même compte.

Une nouvelle connexion Discord remplace la session précédente. Une preuve liée ne peut pas passer à un autre compte. Si un autre appareil a fait avancer la sauvegarde du compte, le serveur reprend sa dernière version et renvoie `conflict: true` lorsque la copie fournie a été écartée. Préserver la copie locale avant tout remplacement.

## Contrat de synchronisation

Toutes les routes commencent par `/api/bankama/`. Les écritures exigent une requête JSON de même origine. Les réponses privées ne doivent pas être mises en cache.

| Requête | Résultat |
| --- | --- |
| `GET session` | Disponibilité de Discord dans `enabled`, vérification des actions dans `verify` et `user`, soit nul soit un objet contenant `name` |
| `GET login` puis `GET callback` | Redirection Discord, puis `/bankama?classe=1` ou `/bankama?discord=erreur` |
| `POST start` | Accepte `{}`, `{proof}` ou `{legacy}`. Crée ou reprend la partie. Renvoie `run`, `revision`, `game`, `scores` et `proof`. Remplace le jeton de partie de l’ancien onglet. |
| `POST sync` | Accepte `run`, `revision`, `id`, `events` et `proof`. Cette dernière est obligatoire en invité. Renvoie les mêmes champs que `start` après validation. |
| `GET ladder?sort=succes` | `rows` contient les 50 premières places et `me` le rang du joueur, y compris au-delà du top 50. Les tris sont `succes`, `bans`, `fusions` et `songes`. Les égalités partagent le même rang. |
| `POST logout` avec `{}` | Révoque la session, retire le profil du classement et efface les cookies de jeu. Conserver la dernière preuve pour reprendre en invité. |

Le navigateur affiche le jeu immédiatement et envoie ses commandes par lots. Chaque lot utilise un identifiant unique, la révision du dernier accusé de réception et le jeton de partie. Envoyer un seul lot à la fois. Conserver le lot envoyé jusqu’à la réception et à la sauvegarde de la preuve suivante. Après une perte de réponse, renvoyer le lot identique avec le même identifiant avant tout nouvel appel à `start`. Le serveur reconnaît la dernière transmission validée.

Le serveur vérifie la preuve invitée ou reprend son état SQLite, puis applique les commandes avec le moteur du jeu. Il limite la durée écoulée à 30 secondes entre deux synchronisations et chaque lot à 512 événements et 64 Kio. Le corps complet, preuve comprise, est limité à 192 Kio. Une reprise remet l’horloge de synchronisation au temps courant. Les écritures sont atomiques. Une déconnexion prolongée peut faire perdre des actions non confirmées. Les contrôles de cohérence ne permettent pas de distinguer tous les clics automatisés des clics humains.

| Statut | Comportement attendu |
| --- | --- |
| 401 | Renvoyer la dernière preuve locale ou reconnecter le compte |
| 409 | Conserver la copie locale et vérifier la session, l’onglet ou la validité de la preuve |
| 413 | Réduire la taille des lots |
| 422 | Abandonner le lot invalide et reprendre la dernière progression confirmée |
| 429 | Respecter le délai `Retry-After` avant un nouvel essai |

## Vérification du jeu

Lancer `npm run test:bankama` pour tester le moteur et le serveur. Les tests comparent les actions jouées une à une dans le navigateur à leur exécution par lots sur le serveur. Ils vérifient également le calcul des records, les limites de cadence, le passage par l’ancien format de sauvegarde et le changement de compte.

Les fichiers `scripts/bankama.js`, `scripts/bankama-engine.js` et `pages/jeux/bankama.html` sont générés ensemble par `node tools/import-bankama.mjs`. Modifier les sources `tools/bankama-*`, puis relancer l’import à partir du jeu original. Publier ces trois fichiers et les modules serveur ensemble afin de garder les mêmes règles.

## Vérification de la connexion

Exécuter `node tools/test-bankama-server.mjs` depuis la racine du dépôt. Le test utilise une base SQLite en mémoire, une horloge contrôlée et des réponses Discord simulées. Il couvre la connexion, la reprise, les tentatives de rejeu, la concurrence entre onglets, les plafonds et le classement. Il teste également la synchronisation avec le moteur du jeu généré. Une connexion réelle à Discord dépend de la configuration de l’application.
