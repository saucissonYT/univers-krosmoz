import { existsSync, mkdirSync } from "node:fs";
import { readFile } from "node:fs/promises";

import {
  databaseDirectory,
  databaseFile,
  legacyDleDatabaseFile,
  legacyPageLikesDatabaseFile,
  pageLikesFile
} from "./config.mjs";
import { cleanPageKey, pageExists } from "./http.mjs";

let Database = null;
try {
  // Bun ne peut pas charger le module natif better-sqlite3 (panique NAPI) :
  // on repasse par le comportement « base indisponible » comme en l'absence du module.
  if (!process.versions.bun) {
    ({ default: Database } = await import("better-sqlite3"));
  }
} catch {
  // La prévisualisation locale reste navigable même si la base des réactions n'est pas installée.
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
    throw new Error("database_unavailable");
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
    CREATE TABLE IF NOT EXISTS krosmoz_fighting_progress (
      player_hash TEXT PRIMARY KEY,
      game_json TEXT,
      champions_json TEXT NOT NULL DEFAULT '[]',
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS krosmoz_fighting_runs (
      game_id TEXT PRIMARY KEY,
      player_hash TEXT NOT NULL,
      status TEXT NOT NULL,
      victories INTEGER NOT NULL DEFAULT 0,
      score REAL NOT NULL DEFAULT 0,
      combatants_json TEXT NOT NULL DEFAULT '[]',
      location_id TEXT NOT NULL DEFAULT '',
      artifact_id TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
    CREATE INDEX IF NOT EXISTS idx_kf_runs_status ON krosmoz_fighting_runs (status);
    CREATE INDEX IF NOT EXISTS idx_kf_runs_player ON krosmoz_fighting_runs (player_hash);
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

export function recordDleWin(db, game, day, voterHash, target, attempts) {
  const safeAttempts = Math.max(1, Math.min(999, Number.parseInt(attempts || 0, 10) || 1));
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
    WHERE player_hash = ?
  `).get(playerHash);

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
  db.prepare(`
    INSERT INTO krosmoz_fighting_progress (player_hash, game_json, champions_json, updated_at)
    VALUES (?, ?, ?, CURRENT_TIMESTAMP)
    ON CONFLICT(player_hash) DO UPDATE SET
      game_json = excluded.game_json,
      champions_json = excluded.champions_json,
      updated_at = CURRENT_TIMESTAMP
  `).run(playerHash, gameJson, championsJson);
  return getKrosmozFightingProgress(db, playerHash);
}

export function recordKrosmozFightingRun(db, playerHash, run) {
  db.prepare(`
    INSERT OR IGNORE INTO krosmoz_fighting_runs (
      game_id,
      player_hash,
      status,
      victories,
      score,
      combatants_json,
      location_id,
      artifact_id
    )
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    run.gameId,
    playerHash,
    run.status,
    run.victories,
    run.score,
    JSON.stringify(run.combatants),
    run.locationId,
    run.artifactId
  );
}

export function listKrosmozFightingRuns(db, limit = 10_000) {
  return db.prepare(`
    SELECT status, victories, score, combatants_json, location_id, artifact_id
    FROM krosmoz_fighting_runs
    ORDER BY created_at DESC
    LIMIT ?
  `).all(Math.max(1, Math.min(50_000, Number.parseInt(limit || 0, 10) || 10_000)));
}
