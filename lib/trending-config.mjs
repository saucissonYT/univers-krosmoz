/*
  Moteur de tendances — configuration centralisée.
  Tous les réglages du classement "TENDANCES" sont ici :
  modifiez ces valeurs sans toucher au reste du moteur (lib/trending.mjs).
*/

// Fenêtre glissante analysée pour les tendances (en jours).
export const TREND_PERIOD_DAYS = 7;

// Nombre minimum de visiteurs uniques sur la fenêtre pour être éligible.
export const MIN_UNIQUE_VISITORS = 10;

// Nombre de contenus affichés par défaut (Top 8).
export const TREND_RESULTS = 8;

// Durée de vie du cache du classement (en minutes). Recalcul au-delà.
export const TREND_CACHE_DURATION_MINUTES = 30;

// Ratio max d'une même catégorie dans la sélection affichée (60 %).
export const MAX_CATEGORY_RATIO = 0.6;

// Coefficients de fraîcheur par âge en jours (index 0 = moins de 24 h).
// Au-delà de TREND_PERIOD_DAYS, une visite ne compte plus dans les tendances.
export const FRESHNESS_COEFFICIENTS = [1.5, 1.3, 1.15, 1.0, 0.8, 0.6, 0.4];

// Fenêtre "historique" précédant la fenêtre de tendance, utilisée pour
// mesurer la progression (comparaison du trafic récent au trafic habituel).
export const HISTORY_WINDOW_DAYS = 14;

// Seuil de trafic historique hebdomadaire en dessous duquel on considère
// qu'une page n'a pas assez d'historique : pas de bonus de progression
// (évite les valeurs absurdes sur les nouvelles fiches).
export const PROGRESSION_MIN_BASELINE_WEEKLY = 5;

// Bonus de progression maximal (plafond pour éviter les scores démesurés).
export const PROGRESSION_BONUS_MAX = 3;

// Seuil de bonus au-delà duquel un contenu est marqué "↗ En hausse".
export const PROGRESSION_RISE_THRESHOLD = 1.6;

// Nombre de contenus (toutes périodes) marqués "★ Populaire".
export const POPULAR_TOP_COUNT = 40;

// Rétention des lignes de visites journalières (jours) avant purge.
// Les totaux "populaires" (visiteurs uniques) sont conservés séparément.
export const PURGE_VISITS_AFTER_DAYS = 28;

// Limite haute du paramètre `limit` exposé par l'API.
export const TREND_RESULTS_MAX = 20;
