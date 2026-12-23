import { sendJson } from "./http.mjs";
import { trustProxy } from "./config.mjs";

function firstHeader(value) {
  return String(Array.isArray(value) ? value[0] : value || "").split(",", 1)[0].trim();
}

export function requestHost(request) {
  const forwarded = trustProxy ? request.headers["x-forwarded-host"] : "";
  return firstHeader(forwarded || request.headers.host).toLowerCase();
}

export function rejectUnsafeApiWrite(request, response, url) {
  if (request.method !== "POST" || !url.pathname.startsWith("/api/")) return false;

  const contentType = firstHeader(request.headers["content-type"]);
  if (!/^application\/json(?:\s*;|$)/i.test(contentType)) {
    sendJson(response, 415, { ok: false, message: "Le corps doit être envoyé en JSON." });
    return true;
  }

  const fetchSite = firstHeader(request.headers["sec-fetch-site"]).toLowerCase();
  if (fetchSite && !["same-origin", "none"].includes(fetchSite)) {
    sendJson(response, 403, { ok: false, message: "Origine de requête refusée." });
    return true;
  }

  const origin = firstHeader(request.headers.origin);
  if (origin) {
    try {
      if (new URL(origin).host.toLowerCase() !== requestHost(request)) {
        sendJson(response, 403, { ok: false, message: "Origine de requête refusée." });
        return true;
      }
    } catch {
      sendJson(response, 403, { ok: false, message: "Origine de requête refusée." });
      return true;
    }
  }

  return false;
}
