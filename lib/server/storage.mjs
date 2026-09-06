import { expectedWinTarget } from "./dle-win-validation.mjs";
import { initializeProgressQuota, writeProgressWithinQuota, PROGRESS_LIMITS } from "./progress-quota.mjs";
import { existsSync, mkdirSync } from "node:fs";
import { readFile } from "node:fs/promises";

import {
  databaseDirectory,
  databaseFile,
  legacyDleDatabaseFile,
  legacyPageLikesDatabaseFile,
  pageLikesFile
} from "./config.mjs";
import { cleanDleGameKey, cleanPageKey, pageExists } from "./http.mjs";

import { calculateDailyTarget, getDailyCharacters } from "./dle-target.mjs";

let Database = null;
let databaseImportError;
try {
  // Éviter le chargement natif sous Bun ; le contrôle de démarrage exige Node.
  if (!process.versions.bun) {
    ({ default: Database } = await import("better-sqlite3"));
  }
} catch (error) {
  databaseImportError = error;
}

let database = null;

function normalizePageLikesData(data) {
  const normalized = data && typeof data === "object" && data.pages && typeof data.pages === "object"
    ? data
    : { pages: {} };

  for (const [page, entry] of Object.entries(normalized.pages)) {
    if (!cleanPageKey(page) || !pageExists(page) || !entry || typeof entry !== "object") {
      delete normalized.pages[page];
      continue;
    }

    const voters = entry.voters && typeof entry.voters === "object" ? entry.voters : {};
    for (const [hash, status] of Object.entries(voters)) {
      if (!/^[a-f0-9]{64}$/i.test(hash) || status !== "active") {
        delete voters[hash];
      }
    }

    entry.voters = voters;
    entry.count = Object.keys(voters).length;
  }

  return normalized;
}

async function importLegacyJsonPageLikes(db) {
  const imported = db.prepare("SELECT value FROM meta WHERE key = ?").get("legacy_json_imported");
  if (imported) {
    return;
  }

  try {
    const content = await readFile(pageLikesFile, "utf8");
    const data = normalizePageLikesData(JSON.parse(content));
    const insertLike = db.prepare("INSERT OR IGNORE INTO page_likes (page, voter_hash) VALUES (?, ?)");
    const importLikes = db.transaction(() => {
      for (const [page, entry] of Object.entries(data.pages)) {
        for (const voterHash of Object.keys(entry.voters)) {
          insertLike.run(page, voterHash);
        }
      }
    });
    importLikes();
  } catch {
    // Pas d'ancien fichier JSON à migrer, ou fichier local invalide : on démarre avec une base vide.
  }

  db.prepare("INSERT OR REPLACE INTO meta (key, value) VALUES (?, ?)").run("legacy_json_imported", "1");
}

function migrateLegacySqlite(db, marker, legacyFile, table, columns, insertSql) {
  if (db.prepare("SELECT value FROM meta WHERE key = ?").get(marker)) {
    return;
  }

  try {
    if (!existsSync(legacyFile)) {
      db.prepare("INSERT OR REPLACE INTO meta (key, value) VALUES (?, ?)").run(marker, "1");
      return;
    }

    db.exec(`ATTACH DATABASE '${legacyFile.replace(/'/g, "''")}' AS legacy_migration`);
    try {
      db.exec(`INSERT OR IGNORE INTO ${table} (${columns}) SELECT ${columns} FROM legacy_migration.${table}`);
    } finally {
      db.exec("DETACH DATABASE legacy_migration");
    }
  } catch {
    // Fichier verrouillé ou schéma inattendu : la migration sera retentée au prochain démarrage.
    return;
  }

  db.prepare("INSERT OR REPLACE INTO meta (key, value) VALUES (?, ?)").run(marker, "1");
}

export async function getDatabase() {
  if (!Database) {
    throw new Error("database_unavailable", { cause: databaseImportError });
  }

  if (database) {
    return database;
  }

  mkdirSync(databaseDirectory, { recursive: true });
  database = new Database(databaseFile);
  database.pragma("journal_mode = WAL");
  database.exec(`
    CREATE TABLE IF NOT EXISTS page_likes (
      page TEXT NOT NULL,
      voter_hash TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      PRIMARY KEY (page, voter_hash)
    );
    CREATE TABLE IF NOT EXISTS dle_wins (
      game TEXT NOT NULL,
      day TEXT NOT NULL,
      voter_hash TEXT NOT NULL,
      target TEXT NOT NULL DEFAULT '',
      attempts INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      PRIMARY KEY (game, day, voter_hash)
    );
    CREATE INDEX IF NOT EXISTS idx_dle_wins_game_day ON dle_wins (game, day);
    CREATE TABLE IF NOT EXISTS dle_targets (
      game TEXT NOT NULL,
      day TEXT NOT NULL,
      target TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      PRIMARY KEY (game, day)
    );
    CREATE TABLE IF NOT EXISTS krosmoz_fighting_progress (
      player_hash TEXT PRIMARY KEY,
      game_json TEXT,
      champions_json TEXT NOT NULL DEFAULT '[]',
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS meta (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );
  `);

  await importLegacyJsonPageLikes(database);
  migrateLegacySqlite(
    database,
    "legacy_sqlite_likes_imported",
    legacyPageLikesDatabaseFile,
    "page_likes",
    "page, voter_hash, created_at",
    "INSERT OR IGNORE INTO page_likes (page, voter_hash, created_at)"
  );
  migrateLegacySqlite(
    database,
    "legacy_sqlite_dle_imported",
    legacyDleDatabaseFile,
    "dle_wins",
    "game, day, voter_hash, target, attempts, created_at",
    "INSERT OR IGNORE INTO dle_wins (game, day, voter_hash, target, attempts, created_at)"
  );

  initializeProgressQuota(database);
  return database;
}

export function closeDatabase() {
  if (!database) {
    return;
  }
  database.close();
  database = null;
}

export function getPageLikeCount(db, page) {
  const row = db.prepare("SELECT COUNT(*) AS count FROM page_likes WHERE page = ?").get(page);
  return Math.max(0, Number.parseInt(row?.count || 0, 10) || 0);
}

export function getPageLikeCounts(db, pages) {
  const countForPage = db.prepare("SELECT COUNT(*) AS count FROM page_likes WHERE page = ?");
  return Object.fromEntries(
    [...new Set(pages)]
      .map((page) => {
        const row = countForPage.get(page);
        const count = Math.max(0, Number.parseInt(row?.count || 0, 10) || 0);
        return [page, count];
      })
  );
}

export function getPageLikeStatus(db, page, voterHash) {
  if (!voterHash) {
    return "none";
  }

  const row = db.prepare("SELECT 1 FROM page_likes WHERE page = ? AND voter_hash = ?").get(page, voterHash);
  return row ? "active" : "none";
}

export function setPageLike(db, page, voterHash, action) {
  const updateLike = db.transaction(() => {
    const currentStatus = getPageLikeStatus(db, page, voterHash);
    if (action === "like" && currentStatus !== "active") {
      db.prepare("INSERT OR IGNORE INTO page_likes (page, voter_hash) VALUES (?, ?)").run(page, voterHash);
    } else if (action === "unlike" && currentStatus === "active") {
      db.prepare("DELETE FROM page_likes WHERE page = ? AND voter_hash = ?").run(page, voterHash);
    }

    return {
      count: getPageLikeCount(db, page),
      status: getPageLikeStatus(db, page, voterHash)
    };
  });

  return updateLike();
}

export function getDleWinCount(db, game, day) {
  const row = db.prepare("SELECT COUNT(*) AS count FROM dle_wins WHERE game = ? AND day = ?").get(game, day);
  return Math.max(0, Number.parseInt(row?.count || 0, 10) || 0);
}

export function resolveDleTarget(db, game, day) {
  if (game !== "classique") throw new Error("invalid_dle_game");
  const catalog = getDailyCharacters();
  const readTarget = () => db.prepare("SELECT target FROM dle_targets WHERE game = ? AND day = ?").get(game, day);
  const isValid = (row) => row && catalog.some((character) => character.slug === row.target);
  let row = readTarget();
  // Préserver une cible existante valide pour ne pas modifier les parties en cours.
  if (isValid(row)) return row.target;

  // L'historique persistant prime sur le calendrier, notamment après une mise à jour.
  const since = new Date(Date.parse(day + "T00:00:00Z") - 10 * 86400000).toISOString().slice(0, 10);
  const previousTargets = db.prepare(
    "SELECT day, target FROM dle_targets WHERE game = ? AND day >= ? AND day < ? ORDER BY day"
  ).all(game, since, day);
  const target = calculateDailyTarget(day, previousTargets);
  db.prepare(
    "INSERT OR IGNORE INTO dle_targets (game, day, target) VALUES (?, ?, ?)"
  ).run(game, day, target);
  row = readTarget();
  if (!isValid(row)) {
    // Réparer une ancienne cible hors catalogue, sans écraser une écriture concurrente.
    db.prepare(
      "UPDATE dle_targets SET target = ? WHERE game = ? AND day = ? AND target = ?"
    ).run(target, game, day, row.target);
  }
  return readTarget().target;
}

export async function recordDleWin(db, game, day, voterHash, target, attempts) {
  if (!cleanDleGameKey(game) || game !== cleanDleGameKey(game)
      || !Number.isInteger(attempts) || attempts < 1 || attempts > 999
      || target !== await expectedWinTarget(db, game, day)) throw new Error("invalid_dle_win");
  const safeAttempts = attempts;
  db.prepare(`
    INSERT OR IGNORE INTO dle_wins (game, day, voter_hash, target, attempts)
    VALUES (?, ?, ?, ?, ?)
  `).run(game, day, voterHash, target, safeAttempts);
  return getDleWinCount(db, game, day);
}

export function getKrosmozFightingProgress(db, playerHash) {
  const row = db.prepare(`
    SELECT game_json, champions_json, updated_at
    FROM krosmoz_fighting_progress
    WHERE player_hash = ? AND updated_at >= datetime('now', ?)
  `).get(playerHash, '-' + PROGRESS_LIMITS.retentionDays + ' days');

  if (!row) {
    return {
      game: null,
      champions: [],
      updatedAt: null
    };
  }

  let game = null;
  let champions = [];
  try {
    game = row.game_json ? JSON.parse(row.game_json) : null;
  } catch {
    game = null;
  }
  try {
    const parsedChampions = JSON.parse(row.champions_json || "[]");
    champions = Array.isArray(parsedChampions) ? parsedChampions.filter((id) => typeof id === "string") : [];
  } catch {
    champions = [];
  }

  return {
    game,
    champions,
    updatedAt: row.updated_at || null
  };
}

export function saveKrosmozFightingProgress(db, playerHash, game, champions) {
  const gameJson = game ? JSON.stringify(game) : null;
  const championsJson = JSON.stringify(Array.isArray(champions) ? champions : []);
  writeProgressWithinQuota(db, playerHash, gameJson, championsJson);
  return getKrosmozFightingProgress(db, playerHash);
}
