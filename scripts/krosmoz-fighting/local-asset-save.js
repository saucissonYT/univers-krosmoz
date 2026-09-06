let accessToken = "";

export async function saveLocalAsset(payload) {
  if (!accessToken) {
    accessToken = (window.prompt("Clé d’accès à la sauvegarde locale (configurée au démarrage du serveur) :") || "").trim();
  }
  if (!accessToken) return { ok: false, message: "Enregistrement annulé." };
  try {
    const response = await fetch("/api/krosmoz-fighting-asset", {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${accessToken}` },
      body: JSON.stringify(payload)
    });
    if (response.status === 403) accessToken = "";
    const result = await response.json().catch(() => null);
    return response.ok && result?.ok ? result : { ok: false, message: result?.message || "Enregistrement refusé." };
  } catch {
    return { ok: false, message: "Serveur inaccessible. Réessaie l’enregistrement." };
  }
}
