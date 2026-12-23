import { getSecurityHeaders, sendJson } from "./http.mjs";
import { createBurstLimiter } from "./rate-limit.mjs";
import { createDiscordAuth, discordConfig } from "./bankama-discord.mjs";
import { createBankamaStorage, metrics } from "./bankama-storage.mjs";
import { requestHost } from "./api-request.mjs";
import { getApiClientKey } from "./api-abuse.mjs";

const routes = new Map([
  ["session", "GET"], ["login", "GET"], ["callback", "GET"], ["ladder", "GET"],
  ["logout", "POST"], ["start", "POST"], ["sync", "POST"]
]);
const maxBytes = 192 * 1024;
const invalid = { message: "Lot d’actions refusé." };
const conflict = { message: "Cette partie a changé. Recharge-la pour reprendre la dernière sauvegarde." };

// Laisser la connexion ouverte pour que le client reçoive le statut 413.
async function readJson(request) {
  const chunks = [];
  let length = 0;
  for await (const chunk of request.iterator({ destroyOnReturn: false })) {
    length += chunk.length;
    if (length > maxBytes) {
      request.resume();
      return { status: 413 };
    }
    chunks.push(chunk);
  }
  try {
    const body = JSON.parse(Buffer.concat(chunks).toString("utf8"));
    if (body && typeof body === "object" && !Array.isArray(body)) return { body };
  } catch { /* JSON mal formé */ }
  return { status: 400 };
}

function validBatch(body) {
  return Object.keys(body).length === (body.proof ? 5 : 4)
    && typeof body.run === "string" && /^[\w-]{32}$/.test(body.run)
    && Number.isSafeInteger(body.revision) && body.revision >= 0
    && typeof body.id === "string" && /^[\w.:-]{1,100}$/.test(body.id)
    && Array.isArray(body.events) && body.events.length <= 512;
}

function validProof(proof) {
  return typeof proof?.token === "string" && /^[\w-]{43}$/.test(proof.token)
    && Number.isSafeInteger(proof.revision) && proof.revision >= 0
    && proof.state && typeof proof.state === "object" && !Array.isArray(proof.state);
}

function validStart(body) {
  const count = Object.keys(body).length;
  return count === 0 || count === 1 && (validProof(body.proof)
    || body.legacy?.version === 1 && body.legacy.partie && typeof body.legacy.partie === "object"
      && !Array.isArray(body.legacy.partie));
}

function sameOrigin(request, discord, env) {
  if (discord) return request.headers.origin === discord.origin;
  try {
    const url = new URL(request.headers.origin);
    const local = env.NODE_ENV !== "production" && !env.RAILWAY_ENVIRONMENT_ID && url.protocol === "http:"
      && ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
    return (url.protocol === "https:" || local) && url.host === requestHost(request)
      && url.origin === request.headers.origin;
  } catch { return false; }
}

export function createBankamaApi({ db, engine, env = process.env, now = Date.now, fetchImpl = fetch }) {
  const config = discordConfig(env);
  const auth = createDiscordAuth(db, config, now, fetchImpl);
  const games = createBankamaStorage(db, engine, now);
  const startLimited = createBurstLimiter({ capacity: 8, refillPerSecond: 0.25, now });
  const syncLimited = createBurstLimiter({ capacity: 12, refillPerSecond: 2, now });

  return async function handleBankama(request, response, url) {
    const route = url.pathname.slice("/api/bankama/".length);
    const send = (status, data) => sendJson(response, status, data);
    if (!routes.has(route)) return send(404, { message: "Route inconnue." });
    if (routes.get(route) !== request.method) return send(405, { message: "Méthode refusée." });
    const discord = auth?.matchesHost(request) ? auth : null;
    if (!discord && route !== "start" && route !== "sync") {
      if (route === "session") return send(200, { enabled: false, verify: true, user: null });
      if (route === "ladder") return send(200, { rows: [], me: null });
      if (route === "login" || route === "callback") {
        response.writeHead(303, {
          ...getSecurityHeaders("json", request), "cache-control": "no-store",
          "referrer-policy": "no-referrer", location: "/bankama?discord=erreur"
        });
        return response.end();
      }
      return send(401, { message: "Connexion Discord indisponible." });
    }

    if (route === "login") return auth.login(response);
    if (route === "callback") return auth.finish(request, response, url.searchParams);
    if (route === "session") {
      const user = auth.session(request);
      return send(200, { enabled: true, verify: true, user: user && { name: user.name } });
    }
    if (route === "ladder") {
      const key = url.searchParams.get("sort") ?? "succes";
      if (!metrics.includes(key)) return send(400, { message: "Classement inconnu." });
      return send(200, games.ladder(auth.session(request), key));
    }

    // Les POST passent aussi par rejectUnsafeApiWrite. Exiger l'origine complète
    // du site OAuth pour toute écriture utilisant le cookie de session.
    if (!sameOrigin(request, discord, env)) return send(403, { message: "Origine refusée." });
    const { body, status } = await readJson(request);
    if (status) return send(status, invalid);
    if (route === "logout") {
      if (Object.keys(body).length) return send(422, invalid);
      auth.logout(request, response);
      return send(200, { ok: true });
    }
    const user = discord?.session(request) ?? null;
    const actor = user?.id ?? "guest:" + getApiClientKey(request);
    if ((route === "start" ? startLimited : syncLimited)(actor)) {
      response.setHeader("retry-after", "4");
      return send(429, { message: "Réessaie dans quelques secondes." });
    }
    if (route === "sync") {
      if (!user && !body.proof) return send(401, { message: "Sauvegarde locale requise." });
      if (!validBatch(body) || (body.proof && !validProof(body.proof))) return send(422, invalid);
      try {
        if (Buffer.byteLength(JSON.stringify(body.events)) > 64 * 1024) return send(413, invalid);
      } catch { return send(422, invalid); }
    } else if (!validStart(body)) return send(422, invalid);
    const result = games[route](user, body);
    return send(result.status, result.view || (result.status === 409 ? conflict : invalid));
  };
}
