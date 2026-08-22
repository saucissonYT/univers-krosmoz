export const KF_STORAGE_KEY = "univers-krosmoz:krosmoz-fighting:v1";
export const KF_VERSION = 1;
export const KF_CHAMPIONS_KEY = "univers-krosmoz:krosmoz-fighting:champions:v1";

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
