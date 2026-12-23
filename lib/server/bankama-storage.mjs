import { createHash, randomBytes } from "node:crypto";

export const metrics = ["succes", "bans", "fusions", "songes"];
const columns = metrics.join(", ");
const hash = text => createHash("sha256").update(text).digest("base64url");
const accountToken = run => hash("bankama:" + run);
const unusedLifetime = 180 * 24 * 3600 * 1000;
const noDeadline = Number.MAX_SAFE_INTEGER;
const conflict = { status: 409 };
const invalid = { status: 422 };

function scoresFor(engine, state) {
  const scores = engine.gameScores(state);
  if (!metrics.every(key => Number.isSafeInteger(scores[key]) && scores[key] >= 0)) {
    throw new Error("Score Ban’Kama invalide.");
  }
  return scores;
}

export function createBankamaStorage(db, engine, now) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS bankama_players (
      discord_id TEXT PRIMARY KEY, name TEXT NOT NULL, state TEXT NOT NULL,
      run TEXT NOT NULL, revision INTEGER NOT NULL DEFAULT 0, synced_at INTEGER NOT NULL,
      succes INTEGER NOT NULL, bans INTEGER NOT NULL, fusions INTEGER NOT NULL, songes INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS bankama_proofs (
      token_hash TEXT PRIMARY KEY, state_hash TEXT NOT NULL, run_hash TEXT NOT NULL,
      revision INTEGER NOT NULL, synced_at INTEGER NOT NULL, expires INTEGER NOT NULL,
      discord_id TEXT UNIQUE, session_hash TEXT,
      last_id TEXT, last_digest TEXT, last_elapsed INTEGER, previous_hash TEXT
    );
    CREATE INDEX IF NOT EXISTS bankama_proofs_expiry ON bankama_proofs(expires);
  `);
  const player = db.prepare("SELECT * FROM bankama_players WHERE discord_id = ?");
  const save = db.prepare(`INSERT INTO bankama_players(discord_id, name, state, run, revision, synced_at, ${columns})
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(discord_id) DO UPDATE SET name=excluded.name, state=excluded.state, run=excluded.run,
      revision=excluded.revision, synced_at=excluded.synced_at, succes=excluded.succes, bans=excluded.bans,
      fusions=excluded.fusions, songes=excluded.songes`);
  const lookup = db.prepare(`SELECT t.*, EXISTS(SELECT 1 FROM bankama_sessions s
      WHERE s.token_hash=t.session_hash AND s.expires>@time) AS active
    FROM bankama_proofs t WHERE t.token_hash=@token AND t.expires>@time`);
  const purge = db.prepare("DELETE FROM bankama_proofs WHERE expires <= ?");
  const register = db.prepare(`INSERT OR REPLACE INTO bankama_proofs
    (token_hash,state_hash,run_hash,revision,synced_at,expires,discord_id,session_hash)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)`);
  const advance = db.prepare(`UPDATE bankama_proofs SET previous_hash=state_hash,state_hash=?,revision=revision+1,
    synced_at=?,expires=?,last_id=?,last_digest=?,last_elapsed=?
    WHERE token_hash=? AND run_hash=? AND revision=?`);
  const consume = db.prepare("DELETE FROM bankama_proofs WHERE token_hash=?");

  function snapshot(state, run, revision, token) {
    const proof = { token, revision, state };
    return { run, revision, game: engine.gameView(state), scores: scoresFor(engine, state), proof };
  }

  function saveAccount(user, view, time) {
    save.run(user.id, user.name, JSON.stringify(view.proof.state), view.run, view.revision, time,
      ...metrics.map(key => view.scores[key]));
  }

  // Ne jamais prendre pour argent comptant la copie du navigateur. Repartir
  // exactement des octets JSON validés, y compris si le parseur a arrondi un nombre.
  function checkedState(proof, expected) {
    if (!proof?.state) return null;
    try {
      const text = JSON.stringify(proof.state);
      return hash(text) === expected ? JSON.parse(text) : null;
    } catch {
      return null;
    }
  }

  const start = db.transaction((user, { proof, legacy }) => {
    const time = now();
    const account = user && player.get(user.id);
    const record = proof && lookup.get({ token: hash(proof.token), time });
    if (record?.discord_id && (user ? record.discord_id !== user.id : record.active)) return conflict;

    let state, revision = 0, preferServer = false;
    if (record && proof.revision === record.revision) state = checkedState(proof, record.state_hash);
    if (account && (!state || record.discord_id !== user.id || record.revision < account.revision)) {
      state = JSON.parse(account.state);
      revision = account.revision;
      preferServer = !!(proof || legacy);
    } else if (proof) {
      if (!state) return conflict;
      revision = record.revision;
    } else {
      const seed = randomBytes(4).readUInt32LE();
      if (legacy) {
        try { state = engine.importGame(seed, legacy); }
        catch { return invalid; }
      } else state = engine.newGame(seed);
    }
    const run = randomBytes(24).toString("base64url");
    const token = user ? accountToken(run) : proof?.token ?? randomBytes(32).toString("base64url");
    const view = snapshot(state, run, revision, token);
    if (preferServer) view.conflict = true;
    // Transfert atomique. Une preuve emportée vers Discord ne peut plus être
    // présentée une seconde fois pour dupliquer la partie sur un autre compte.
    purge.run(time);
    if (user && record && !preferServer) consume.run(record.token_hash);
    // Seules les parties vierges jamais utilisées sont purgées. Une migration
    // ou un premier lot confirmé conserve sa preuve même après une longue pause.
    const expires = user || legacy || revision || record?.expires === noDeadline ? noDeadline : time + unusedLifetime;
    register.run(hash(token), hash(JSON.stringify(state)), hash(run), revision, time, expires,
      user?.id ?? record?.discord_id ?? null, user?.sessionHash ?? null);
    if (user) saveAccount(user, view, time);
    return { status: 200, view };
  });

  const sync = db.transaction((user, { id, revision, run, events, proof }) => {
    const time = now();
    const token = user ? accountToken(run) : proof.token;
    const record = lookup.get({ token: hash(token), time });
    if (!record || record.run_hash !== hash(run) || (proof && proof.token !== token)) return conflict;
    if (user ? record.discord_id !== user.id || record.session_hash !== user.sessionHash : record.active) return conflict;
    const retry = record.last_id === hash(id);
    if (revision !== record.revision - Number(retry)) return conflict;
    const digest = hash(JSON.stringify(events));
    if (retry && record.last_digest !== digest) return conflict;
    const elapsed = retry ? record.last_elapsed : Math.max(0, Math.min(30_000, time - record.synced_at));
    let state;
    if (user) {
      const saved = player.get(user.id);
      if (!saved || saved.run !== run || saved.revision !== record.revision) return conflict;
      state = JSON.parse(saved.state);
      if (retry) return { status: 200, view: snapshot(state, run, record.revision, token) };
    } else {
      if (proof.revision !== revision) return conflict;
      state = checkedState(proof, retry ? record.previous_hash : record.state_hash);
      if (!state) return conflict;
    }
    let next;
    try { next = engine.advanceGame(state, events, elapsed); }
    catch { return invalid; }
    const view = snapshot(next, run, revision + 1, token);
    const nextHash = hash(JSON.stringify(next));
    // Recalculer une réponse invitée perdue à partir du même lot et du temps
    // conservé. Ni l'état de jeu ni les commandes de l'invité ne sont en base.
    if (retry) return record.state_hash === nextHash ? { status: 200, view } : conflict;
    const result = advance.run(nextHash, time, noDeadline, hash(id), digest, elapsed,
      record.token_hash, record.run_hash, revision);
    if (result.changes !== 1) return conflict;
    if (user) saveAccount(user, view, time);
    return { status: 200, view };
  });

  // Préparer les requêtes à partir des quatre colonnes du jeu, sans interpoler de paramètre HTTP.
  const queries = new Map();
  const active = alias => `EXISTS(SELECT 1 FROM bankama_proofs t
    JOIN bankama_sessions s ON s.discord_id=t.discord_id AND s.token_hash=t.session_hash
    WHERE t.discord_id=${alias}.discord_id AND t.expires>@time AND s.expires>@time)`;
  for (const key of metrics) {
    db.exec(`CREATE INDEX IF NOT EXISTS idx_bankama_${key} ON bankama_players (${key} DESC, discord_id)`);
    queries.set(key, {
      top: db.prepare(`SELECT discord_id, name, ${columns} FROM bankama_players p
        WHERE ${active("p")} ORDER BY ${key} DESC, discord_id LIMIT 50`),
      mine: db.prepare(`SELECT p.name, ${columns},
        (SELECT COUNT(*)+1 FROM bankama_players q WHERE q.${key}>p.${key} AND ${active("q")}) AS rank
        FROM bankama_players AS p WHERE p.discord_id=@id AND ${active("p")}`)
    });
  }
  function ladder(user, key) {
    const query = queries.get(key);
    let rank = 0, previous;
    const time = now();
    const rows = query.top.all({ time }).map(({ discord_id, ...row }, index) => {
      if (row[key] !== previous) rank = index + 1;
      previous = row[key];
      return { ...row, rank, me: user?.id === discord_id };
    });
    const me = user && query.mine.get({ time, id: user.id });
    return { rows, me: me ? { ...me, me: true } : null };
  }

  return { start: start.immediate, sync: sync.immediate, ladder };
}
