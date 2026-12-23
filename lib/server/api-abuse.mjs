import { createBurstLimiter } from "./rate-limit.mjs";
import { isIP } from "node:net";
import { trustProxy } from "./config.mjs";
import { sendJson } from "./http.mjs";

const protectedRoutes = new Map([
  ["GET /api/bankama/login", { capacity: 12, refillPerSecond: 0.2 }],
  ["GET /api/bankama/callback", { capacity: 12, refillPerSecond: 0.2 }],
  ["GET /api/bankama/session", { capacity: 30, refillPerSecond: 2 }],
  ["GET /api/bankama/ladder", { capacity: 30, refillPerSecond: 2 }],
  ["POST /api/bankama/start", { capacity: 20, refillPerSecond: 1 }],
  ["POST /api/bankama/sync", { capacity: 40, refillPerSecond: 3 }],
  ["POST /api/bankama/logout", { capacity: 12, refillPerSecond: 0.5 }],
  ["POST /api/page-likes", { capacity: 20, refillPerSecond: 1 }],
  ["POST /api/dle-wins", { capacity: 10, refillPerSecond: 0.5 }],
  ["POST /api/trending/visit", { capacity: 40, refillPerSecond: 2 }],
  ["GET /api/youtube-feed", { capacity: 10, refillPerSecond: 0.1 }],
  ["GET /api/news-feed", { capacity: 10, refillPerSecond: 0.1 }],
  ["GET /api/youtube-thumb", { capacity: 60, refillPerSecond: 2 }]
]);

export function getApiClientKey(request, trustedProxy = trustProxy) {
  let address = String(request.socket?.remoteAddress || "unknown");
  if (trustedProxy) {
    // Le proxy de confiance doit remplacer la valeur ou ajouter l'IP du client
    // à droite. Ne jamais prendre la première IP librement fournie par le client.
    const forwarded = request.headers["x-forwarded-for"];
    const last = String(Array.isArray(forwarded) ? forwarded.join(",") : forwarded || "").split(",").at(-1).trim();
    if (isIP(last)) address = last;
  }
  if (address.startsWith("::ffff:") && isIP(address.slice(7)) === 4) return address.slice(7);
  if (isIP(address) === 6) {
    // Même préfixe IPv6 /64 : changer d'adresse dans son réseau ne recrée pas un quota.
    const canonical = new URL("http://[" + address + "]").hostname.slice(1, -1);
    const [left, right = ""] = canonical.split("::");
    const head = left ? left.split(":") : [];
    const tail = right ? right.split(":") : [];
    const groups = canonical.includes("::") ? [...head, ...Array(8 - head.length - tail.length).fill("0"), ...tail] : head;
    return groups.slice(0, 4).map((part) => part.padStart(4, "0")).join(":") + "::/64";
  }
  return address;
}

export function createApiAbuseGuard({ now = Date.now } = {}) {
  const limits = new Map([...protectedRoutes].map(([route, quota]) => [route, createBurstLimiter({ ...quota, now })]));
  // Plafond commun à toutes les routes protégées, sans identifiant client et sans quota journalier.
  const perIp = createBurstLimiter({ capacity: 100, refillPerSecond: 3, now });
  // Plafond serveur contre une multiplication des IP ; une seule clé en mémoire.
  const global = createBurstLimiter({ capacity: 500, refillPerSecond: 100, now });
  return function rejectApiAbuse(request, response, url) {
    const limit = limits.get(`${request.method} ${url.pathname}`);
    if (!limit) return false;
    const ip = getApiClientKey(request);
    if (!limit(ip) && !perIp(ip) && !global("writes")) return false;
    response.setHeader("retry-after", "2");
    sendJson(response, 429, {
      ok: false,
      message: "Trop d'actions rapprochées. Patiente quelques secondes avant de réessayer."
    });
    return true;
  };
}

export const rejectApiAbuse = createApiAbuseGuard();
