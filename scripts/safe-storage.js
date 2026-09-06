// Stockage partagé : une écriture refusée reste disponible pendant la session.
(function () {
  const app = globalThis.KROSMOZ = globalThis.KROSMOZ || {};
  if (app.safeStorage) return;
  const memory = new Map();
  const pending = new Set();
  const warn = () => {
    try {
      const doc = globalThis.document;
      if (!doc || doc.getElementById("game-storage-status")) return;
      const parent = doc.querySelector("main") || doc.body;
      if (!parent) return;
      const message = doc.createElement("p");
      message.id = "game-storage-status";
      message.setAttribute("role", "status");
      message.textContent = "La sauvegarde dans ce navigateur est indisponible. Tu peux continuer à jouer, mais ta progression risque d’être perdue si tu quittes cette page.";
      parent.prepend(message);
    } catch { /* Une notification ne doit jamais interrompre le jeu. */ }
  };
  app.safeStorage = {
    getItem(key) {
      key = String(key);
      if (pending.has(key)) return memory.get(key) ?? null;
      try {
        const value = globalThis.localStorage.getItem(key);
        memory.set(key, value);
        return value;
      } catch {
        warn();
        return memory.get(key) ?? null;
      }
    },
    setItem(key, value) {
      key = String(key);
      value = String(value);
      memory.set(key, value);
      pending.add(key);
      try {
        globalThis.localStorage.setItem(key, value);
        pending.delete(key);
        return true;
      } catch { warn(); return false; }
    },
    removeItem(key) {
      key = String(key);
      memory.set(key, null);
      pending.add(key);
      try {
        globalThis.localStorage.removeItem(key);
        pending.delete(key);
        return true;
      } catch { warn(); return false; }
    }
  };
})();
