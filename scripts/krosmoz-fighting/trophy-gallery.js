function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function normalizeSearch(value) {
  return String(value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

const FIGHTER_ASSET_VERSIONS = {
  balthazar: {
    "combat-1x1": "73b6616588",
    combatants: "8485ef073c"
  }
};

function versionedFighterAsset(category, id) {
  const path = `/assets/jeux/assets-fighter/${category}/${id}.webp`;
  const version = FIGHTER_ASSET_VERSIONS[id]?.[category];
  return version ? `${path}?v=${version}` : path;
}

function trophyPortrait(item) {
  const square = item?.id ? versionedFighterAsset("combat-1x1", item.id) : "";
  const fallback = item?.id ? versionedFighterAsset("combatants", item.id) : item?.image || "";
  return `<img src="${escapeHtml(square || fallback)}" alt="${escapeHtml(item.name)}" loading="lazy" onerror="this.onerror=null;this.src='${escapeHtml(fallback)}'">`;
}

function filterRoster(roster, won, state) {
  const search = normalizeSearch(state.search);
  return roster.filter((item) => {
    const isWon = won.has(item.id);
    if (state.filter === "won" && !isWon) return false;
    if (state.filter === "missing" && isWon) return false;
    if (search && !normalizeSearch(`${item.name} ${item.tier || ""} ${item.type || ""}`).includes(search)) return false;
    return true;
  });
}

export function renderTrophyGallery({ grid, counter, roster, champions, state }) {
  if (!grid || !counter) return;
  const enabledRoster = roster.filter((item) => item.enabled !== false);
  const won = new Set(champions);
  const wonCount = enabledRoster.filter((item) => won.has(item.id)).length;
  const visible = filterRoster(enabledRoster, won, state);

  counter.textContent = `Tu as été victorieux avec ${wonCount} / ${enabledRoster.length} personnages.`;
  grid.innerHTML = visible.map((item) => {
    const isWon = won.has(item.id);
    return `
      <figure class="kf-trophy-fig${isWon ? " is-won" : ""}" title="${escapeHtml(item.name)}">
        ${trophyPortrait(item)}
        <figcaption class="kf-trophy-name">
          <span>${escapeHtml(item.name)}</span>
          <small>${escapeHtml(item.tier || "")}</small>
        </figcaption>
      </figure>
    `;
  }).join("") || `<p class="kf-trophy-empty">Aucun personnage ne correspond à ce filtre.</p>`;
}

export function trophyFilterMarkup() {
  return `
    <div class="kf-trophy-tools">
      <label class="kf-trophy-search">
        <span>Rechercher</span>
        <input type="search" data-kf-trophy-search placeholder="Nom..." autocomplete="off">
      </label>
      <label class="kf-trophy-filter">
        <span>Filtrer</span>
        <select data-kf-trophy-filter>
          <option value="all">Tous</option>
          <option value="won">Victorieux</option>
          <option value="missing">À faire</option>
        </select>
      </label>
    </div>
  `;
}
