// Seules les commandes du jeu sont publiques. L'état de départ provient toujours de SQLite.
import { createPatrol } from "../../scripts/bankama-engine.js";

export function newGame(seed) {
  return { game: createPatrol(null, seed).game, debt: 0 };
}

// Seule reprise d'une partie antérieure aux justificatifs. Aucune valeur de
// classement, révision ou identité fournie par le navigateur n'est réutilisée.
export function importGame(seed, legacy) {
  if (legacy?.version !== 1 || !legacy.partie || legacy.proof || legacy.records) throw Error("Ancienne partie invalide");
  return { game: createPatrol(null, seed, structuredClone(legacy)).game, debt: 0 };
}

export function gameView(state) { return state.game; }
export function gameScores({game}) {
  const {partie, records} = game;
  return {
    succes: records.points,
    bans: records.bans + partie.lifetime,
    fusions: records.fusions + partie.fusion.jouees,
    songes: records.songes
  };
}

export function advanceGame(state, events, elapsedMs) {
  if (!Array.isArray(events) || !events.length || events.length > 512 ||
      !Number.isFinite(elapsedMs) || elapsedMs < 0) throw Error("Lot invalide");
  let ticks = 0;
  for (const e of events) {
    if (!Array.isArray(e) || e.length > 4 || typeof e[0] !== "string") throw Error("Commande invalide");
    if (e[0] === "t") {
      if (!Number.isInteger(e[1]) || e[1] < 1 || e[1] > 300) throw Error("Durée invalide");
      ticks += e[1];
    }
  }
  // Une petite avance de transport peut être rattrapée. Elle ne s'ajoute pas à chaque envoi.
  const debt = Math.max(-5000, state.debt + ticks * 100 - Math.min(30000, elapsedMs));
  if (debt > 1800 || ticks > 300) throw Error("Horloge incohérente");
  const patrol = createPatrol(structuredClone(state.game));
  for (const e of events) patrol.act(e);
  const next = { game: patrol.game, debt };
  if (!Object.values(gameScores(next)).every(n => Number.isSafeInteger(n) && n >= 0)) throw Error("Score invalide");
  return next;
}
