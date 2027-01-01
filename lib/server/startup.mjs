export function assertSupportedNode(versions = process.versions) {
  const match = /^26\.(\d+)\.(\d+)$/.exec(versions.node);
  if (versions.bun || !match || Number(match[1]) < 15 || (Number(match[1]) === 15 && Number(match[2]) < 1)) {
    throw new Error("Node.js 26.15.1 minimum dans la branche 26.x est requis. Active Node 26, puis relance npm ci.");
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
    const error = new Error("Démarrage impossible : base SQLite indisponible. Vérifie npm ci sous Node 26 et les droits du dossier de données.", { cause });
    logger.error(error.message, { error: cause });
    throw error;
  }
}
