export const KF_STORAGE_KEY = "univers-krosmoz:krosmoz-fighting:v1";
export const KF_VERSION = 1;
export const KF_CHAMPIONS_KEY = "univers-krosmoz:krosmoz-fighting:champions:v1";
export const KF_PLAYER_KEY = "univers-krosmoz:krosmoz-fighting:player:v1";
const KF_PROGRESS_API = "/api/krosmoz-fighting-progress";
const KF_STATS_API = "/api/krosmoz-fighting-stats";

function createPlayerId() {
  const bytes = new Uint8Array(16);
  globalThis.crypto?.getRandomValues?.(bytes);
  const random = [...bytes].map((value) => value.toString(16).padStart(2, "0")).join("");
  return `kf-${Date.now().toString(36)}-${random || Math.random().toString(36).slice(2)}`;
}

export function getPlayerId() {
  if (typeof localStorage === "undefined") return "";
  try {
    const existing = localStorage.getItem(KF_PLAYER_KEY);
    if (existing) return existing;
    const generated = createPlayerId();
    localStorage.setItem(KF_PLAYER_KEY, generated);
    return generated;
  } catch {
    return "";
  }
}

export function loadGame() {
  if (typeof localStorage === "undefined") return null;
  try {
    const parsed = JSON.parse(localStorage.getItem(KF_STORAGE_KEY) || "null");
    return parsed && parsed.version === KF_VERSION ? parsed : null;
  } catch {
    return null;
  }
}

export function saveGame(game) {
  if (typeof localStorage === "undefined") return;
  localStorage.setItem(KF_STORAGE_KEY, JSON.stringify(game));
}

export function clearGame() {
  if (typeof localStorage === "undefined") return;
  localStorage.removeItem(KF_STORAGE_KEY);
}

export function loadChampions() {
  if (typeof localStorage === "undefined") return [];
  try {
    const parsed = JSON.parse(localStorage.getItem(KF_CHAMPIONS_KEY) || "[]");
    return Array.isArray(parsed) ? parsed.filter((id) => typeof id === "string") : [];
  } catch {
    return [];
  }
}

export function saveChampions(ids) {
  if (typeof localStorage === "undefined") return;
  localStorage.setItem(KF_CHAMPIONS_KEY, JSON.stringify(ids));
}

export async function loadServerProgress() {
  const playerId = getPlayerId();
  if (!playerId || typeof fetch === "undefined") return null;
  const params = new URLSearchParams({ playerId });
  try {
    const response = await fetch(`${KF_PROGRESS_API}?${params.toString()}`, { cache: "no-store" });
    if (!response.ok) return null;
    const payload = await response.json();
    return payload?.ok ? payload : null;
  } catch {
    return null;
  }
}

export async function saveServerProgress(game, champions) {
  const playerId = getPlayerId();
  if (!playerId || typeof fetch === "undefined") return null;
  try {
    const response = await fetch(KF_PROGRESS_API, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        playerId,
        game: game || null,
        champions: Array.isArray(champions) ? champions : []
      })
    });
    if (!response.ok) return null;
    const payload = await response.json();
    return payload?.ok ? payload : null;
  } catch {
    return null;
  }
}

export async function loadServerStats() {
  if (typeof fetch === "undefined") return null;
  try {
    const response = await fetch(KF_STATS_API, { cache: "no-store" });
    if (!response.ok) return null;
    const payload = await response.json();
    return payload?.ok ? payload : null;
  } catch {
    return null;
  }
}
