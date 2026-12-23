import { createHash, randomBytes } from "node:crypto";
import { trustProxy } from "./config.mjs";
import { getSecurityHeaders } from "./http.mjs";

const nonce = () => randomBytes(32).toString("base64url");
const digest = value => createHash("sha256").update(value).digest("base64url");
const loginSeconds = 600;
const sessionSeconds = 30 * 24 * 3600;
const userAgent = "DiscordBot (https://univers-krosmoz.fr/bankama, 1.0)";

function redirect(response, location, cookies = []) {
  response.writeHead(303, {
    ...getSecurityHeaders("json", response.req),
    "cache-control": "no-store",
    "referrer-policy": "no-referrer",
    ...(cookies.length ? { "set-cookie": cookies } : {}),
    location
  });
  response.end();
}

function readCookie(request, name) {
  const prefix = name + "=";
  const value = request.headers.cookie?.split(/;\s*/).find(part => part.startsWith(prefix))?.slice(prefix.length);
  return /^[\w-]{43}$/.test(value || "") ? value : "";
}

// L'URL du retour est fixe, jamais déduite des en-têtes de la requête.
export function discordConfig(env) {
  const id = env.DISCORD_CLIENT_ID?.trim();
  const secret = env.DISCORD_CLIENT_SECRET?.trim();
  if (!id || !secret) return null;
  let callback;
  try {
    callback = new URL(env.DISCORD_REDIRECT_URI || "https://univers-krosmoz.fr/api/bankama/callback");
  } catch {
    return null;
  }
  const secure = callback.protocol === "https:";
  const local = callback.protocol === "http:" && ["localhost", "127.0.0.1", "[::1]"].includes(callback.hostname)
    && env.NODE_ENV !== "production" && !env.RAILWAY_ENVIRONMENT_ID;
  if ((!secure && !local) || callback.pathname !== "/api/bankama/callback" || callback.search
      || callback.hash || callback.username || callback.password) return null;
  return { id, secret, callback, secure };
}

async function identify(config, code, verifier, fetchImpl) {
  const signal = AbortSignal.timeout(10_000);
  const response = await fetchImpl("https://discord.com/api/oauth2/token", {
    method: "POST", redirect: "error", signal,
    headers: { "user-agent": userAgent, "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: config.id, client_secret: config.secret, grant_type: "authorization_code",
      code, code_verifier: verifier, redirect_uri: config.callback.href
    })
  });
  if (!response.ok) return null;
  const token = await response.json();
  if (!token.access_token || token.token_type?.toLowerCase() !== "bearer" || !token.scope?.split(" ").includes("identify")) return null;
  const profile = await fetchImpl("https://discord.com/api/v10/users/@me", {
    headers: { authorization: "Bearer " + token.access_token, "user-agent": userAgent, "content-type": "application/json" },
    redirect: "error", signal
  });
  if (!profile.ok) return null;
  const user = await profile.json();
  if (typeof user.id !== "string" || !/^\d{1,20}$/.test(user.id) || user.bot) return null;
  const name = String(user.global_name || user.username || "").replace(/[\p{Cc}\p{Bidi_Control}<>]/gu, "").trim();
  return name ? { id: user.id, name: Array.from(name).slice(0, 32).join("") } : null;
}

export function createDiscordAuth(db, config, now, fetchImpl) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS bankama_logins (
      state_hash TEXT PRIMARY KEY, challenge TEXT NOT NULL, expires INTEGER NOT NULL
    );
    CREATE INDEX IF NOT EXISTS bankama_logins_expiry ON bankama_logins(expires);
    CREATE TABLE IF NOT EXISTS bankama_sessions (
      token_hash TEXT PRIMARY KEY, discord_id TEXT NOT NULL UNIQUE, name TEXT NOT NULL, expires INTEGER NOT NULL
    );
    CREATE INDEX IF NOT EXISTS bankama_sessions_expiry ON bankama_sessions(expires);
  `);
  if (!config) return null;
  const { callback, secure } = config;
  const prefix = secure ? "__Host-bankama-" : "bankama-";
  const loginKey = prefix + "login", sessionKey = prefix + "session";
  function cookie(key, value, seconds) {
    return key + "=" + value + "; Path=/; HttpOnly; SameSite=Lax; Max-Age=" + seconds + (secure ? "; Secure" : "");
  }
  const getSession = db.prepare("SELECT discord_id AS id, name, token_hash AS sessionHash FROM bankama_sessions WHERE token_hash = ? AND expires > ?");
  const dropSession = db.prepare("DELETE FROM bankama_sessions WHERE token_hash = ?");
  const sessionHash = request => digest(readCookie(request, sessionKey));
  const session = request => getSession.get(sessionHash(request), now()) || null;

  function matchesHost(request) {
    const forwarded = trustProxy && request.headers["x-forwarded-host"];
    const host = String(forwarded || request.headers.host || "").split(",")[0].trim().toLowerCase();
    return host === callback.host;
  }

  const begin = db.transaction((state, challenge, time) => {
    db.prepare("DELETE FROM bankama_logins WHERE expires <= ?").run(time);
    db.prepare("DELETE FROM bankama_sessions WHERE expires <= ?").run(time);
    db.prepare("INSERT INTO bankama_logins VALUES (?, ?, ?)").run(digest(state), challenge, time + loginSeconds * 1000);
  });

  function login(response) {
    const state = nonce(), verifier = nonce(), challenge = digest(verifier);
    begin(state, challenge, now());
    const query = new URLSearchParams({
      client_id: config.id, redirect_uri: callback.href, response_type: "code", scope: "identify",
      state, code_challenge: challenge, code_challenge_method: "S256"
    });
    redirect(response, "https://discord.com/oauth2/authorize?" + query, [cookie(loginKey, verifier, loginSeconds)]);
  }

  const saveSession = db.transaction((previous, token, user) => {
    dropSession.run(previous);
    // Une nouvelle connexion à ce compte remplace celle de l'ancien appareil.
    db.prepare(`INSERT INTO bankama_sessions(token_hash, discord_id, name, expires) VALUES (?, ?, ?, ?)
      ON CONFLICT(discord_id) DO UPDATE SET token_hash=excluded.token_hash, name=excluded.name, expires=excluded.expires`)
      .run(digest(token), user.id, user.name, now() + sessionSeconds * 1000);
  });

  async function finish(request, response, params) {
    const state = params.get("state"), code = params.get("code"), issuer = params.get("iss");
    const verifier = readCookie(request, loginKey);
    const clear = cookie(loginKey, "", 0);
    const fail = () => redirect(response, "/bankama?discord=erreur", [clear]);
    if (!verifier || !state || params.getAll("state").length !== 1) return fail();
    // Consommer la tentative avant tout appel à Discord, y compris si l'utilisateur refuse.
    const found = db.prepare("DELETE FROM bankama_logins WHERE state_hash=? AND challenge=? AND expires>?")
      .run(digest(state), digest(verifier), now());
    if (!found.changes || params.has("error") || !code || code.length > 1024 || params.getAll("code").length !== 1
        || params.getAll("iss").length > 1 || (issuer !== null && issuer !== "https://discord.com")) return fail();
    // N'enregistrer ni les codes et jetons, ni le détail des réponses OAuth dans les journaux.
    const user = await identify(config, code, verifier, fetchImpl).catch(() => null);
    if (!user) return fail();
    const token = nonce();
    saveSession(sessionHash(request), token, user);
    redirect(response, "/bankama?classe=1", [clear, cookie(sessionKey, token, sessionSeconds)]);
  }

  function logout(request, response) {
    dropSession.run(sessionHash(request));
    response.setHeader("set-cookie", [cookie(sessionKey, "", 0), cookie(loginKey, "", 0)]);
  }

  return { session, matchesHost, login, finish, logout, origin: callback.origin };
}
