# Fiches personnages

Lors de tout ajout ou modification d’une fiche personnage, le panneau de droite
(`<aside class="info-panel">`) doit contenir uniquement le titre « Fiche personnage »
et les cinq champs suivants, dans cet ordre : **Classe, Sexe, Rôle, Groupe, Apparitions**.

- Ne pas ajouter d’image, de portrait, de légende, de bloc ou de champ supplémentaire dans ce panneau.
- Utiliser exactement ces libellés, notamment « Classe » (pas « Classes », « Nature » ou « Espèce »).
- Si une information manque, conserver le champ et indiquer « Non précisée » pour la classe, « Inconnu » pour le sexe, ou « Non précisé » pour le rôle, le groupe ou les apparitions, sans inventer de valeur.
- Le sexe et les éventuels arbitrages de classe sont documentés dans le même fichier que les apparitions. Ne pas déduire le sexe d’un portrait, d’une voix ou d’un numéro.
- Ne pas retirer une apparition existante pour le seul motif qu’une preuve n’a pas été retrouvée. Conserver l’apparition et consigner le doute dans `appearanceReviewNotes`. Une suppression ou un reclassement nécessite un élément positif et précis, conservé dans `confirmedAppearanceCorrections`. Les propositions nouvelles non confirmées restent dans `unconfirmedAppearances`.
- Les apparitions sont des liens vers les œuvres présentes sur le site, selon `data/personnages/character-appearances.json`. Utiliser les 11 catégories demandées et l’exception explicite « Savara ». Synchroniser avec `node tools/generate-character-appearances.mjs` et vérifier avec `--check`.
- Cette règle concerne uniquement le panneau de droite, pas les autres sections de la page.

Cette note est une consigne de maintenance et ne doit pas être affichée sur le site.
