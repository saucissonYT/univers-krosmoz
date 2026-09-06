export const PROGRESS_LIMITS = Object.freeze({ players: 10_000, bytes: 128 * 1024 * 1024,
  perPlayerBytes: 100_000, retentionDays: 180 });
const initialized = new WeakSet();
const size = (prefix) => "length(CAST(COALESCE(" + prefix + ".game_json, '') AS BLOB)) + length(CAST(" + prefix + ".champions_json AS BLOB))";

export function initializeProgressQuota(db) {
  if (initialized.has(db)) return;
  db.exec("BEGIN IMMEDIATE");
  try {
    db.exec(`
      CREATE INDEX IF NOT EXISTS idx_progress_updated ON krosmoz_fighting_progress(updated_at);
      CREATE TABLE IF NOT EXISTS progress_usage (id INTEGER PRIMARY KEY CHECK(id = 1), players INTEGER NOT NULL, bytes INTEGER NOT NULL);
      INSERT OR IGNORE INTO progress_usage SELECT 1, COUNT(*), COALESCE(SUM(${size("p")}), 0) FROM krosmoz_fighting_progress p;
      CREATE TRIGGER IF NOT EXISTS progress_usage_insert AFTER INSERT ON krosmoz_fighting_progress BEGIN
        UPDATE progress_usage SET players = players + 1, bytes = bytes + ${size("NEW")} WHERE id = 1;
      END;
      CREATE TRIGGER IF NOT EXISTS progress_usage_delete AFTER DELETE ON krosmoz_fighting_progress BEGIN
        UPDATE progress_usage SET players = players - 1, bytes = bytes - (${size("OLD")}) WHERE id = 1;
      END;
      CREATE TRIGGER IF NOT EXISTS progress_usage_update AFTER UPDATE ON krosmoz_fighting_progress BEGIN
        UPDATE progress_usage SET bytes = bytes + ${size("NEW")} - (${size("OLD")}) WHERE id = 1;
      END;
    `);
    db.exec("COMMIT");
    initialized.add(db);
  } catch (error) { db.exec("ROLLBACK"); throw error; }
}

export function writeProgressWithinQuota(db, playerHash, gameJson, championsJson, limits = PROGRESS_LIMITS) {
  const bytes = Buffer.byteLength(gameJson || "", "utf8") + Buffer.byteLength(championsJson, "utf8");
  if (bytes > limits.perPlayerBytes) throw new Error("progress_too_large");
  initializeProgressQuota(db);
  // Le verrou réserve le quota avant écriture, y compris avec plusieurs processus.
  db.exec("BEGIN IMMEDIATE");
  try {
    db.prepare("DELETE FROM krosmoz_fighting_progress WHERE updated_at < datetime('now', ?)").run("-" + limits.retentionDays + " days");
    const previous = db.prepare("SELECT " + size("p") + " AS bytes FROM krosmoz_fighting_progress p WHERE player_hash = ?").get(playerHash);
    const usage = db.prepare("SELECT players, bytes FROM progress_usage WHERE id = 1").get();
    if ((!previous && usage.players >= limits.players) ||
        (usage.bytes + bytes - (previous?.bytes || 0) > limits.bytes && bytes > (previous?.bytes || 0))) {
      throw new Error("progress_quota_exceeded");
    }
    db.prepare(`
      INSERT INTO krosmoz_fighting_progress (player_hash, game_json, champions_json, updated_at)
      VALUES (?, ?, ?, CURRENT_TIMESTAMP)
      ON CONFLICT(player_hash) DO UPDATE SET game_json = excluded.game_json,
        champions_json = excluded.champions_json, updated_at = CURRENT_TIMESTAMP
    `).run(playerHash, gameJson, championsJson);
    db.exec("COMMIT");
  } catch (error) { db.exec("ROLLBACK"); throw error; }
}
