export function assertSupportedNode(versions = process.versions) {
  const [major, minor] = String(versions.node || "").split(".").map(Number);
  if (versions.bun || major !== 22 || !Number.isInteger(minor) || minor < 19) {
    throw new Error("Node.js 22.19 minimum dans la branche 22.x est requis. Active Node 22, puis relance npm ci.");
  }
}

export async function initializeRequiredDatabase({ getDatabase, closeDatabase, logger, versions = process.versions }) {
  assertSupportedNode(versions);
  try {
    const database = await getDatabase();
    database.prepare("SELECT 1 AS ready").get();
    logger.info("Base des réactions et progressions initialisée.");
  } catch (cause) {
    try { closeDatabase(); } catch { /* Préserver la cause du démarrage échoué. */ }
    const error = new Error("Démarrage impossible : base SQLite indisponible. Vérifie npm ci sous Node 22 et les droits du dossier de données.", { cause });
    logger.error(error.message, { error: cause });
    throw error;
  }
}
