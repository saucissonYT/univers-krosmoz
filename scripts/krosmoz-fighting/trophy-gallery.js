const TIER_ORDER = ["SSS", "SS", "S", "A", "B", "C", "D", "E"];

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

function trophyPortrait(item) {
  const square = item?.id ? `/assets/jeux/assets-fighter/combat-1x1/${item.id}.webp` : "";
  const fallback = item?.id ? `/assets/jeux/assets-fighter/combatants/${item.id}.webp` : item?.image || "";
  return `<img src="${escapeHtml(square || fallback)}" alt="${escapeHtml(item.name)}" loading="lazy" onerror="this.onerror=null;this.src='${escapeHtml(fallback)}'">`;
}

function filterRoster(roster, won, state) {
  const search = normalizeSearch(state.search);
  return roster.filter((item) => {
    const isWon = won.has(item.id);
    if (state.filter === "won" && !isWon) return false;
    if (state.filter === "missing" && isWon) return false;
    if (state.filter?.startsWith("tier:") && item.tier !== state.filter.slice(5)) return false;
    if (search && !normalizeSearch(`${item.name} ${item.tier || ""} ${item.type || ""}`).includes(search)) return false;
    return true;
  });
}

function rankOptions() {
  return TIER_ORDER.map((tier) => `<option value="tier:${tier}">Tier ${tier}</option>`).join("");
}

function statList(items, emptyLabel) {
  if (!Array.isArray(items) || !items.length) return `<p class="kf-trophy-stat-empty">${escapeHtml(emptyLabel)}</p>`;
  return `
    <ol class="kf-trophy-stat-list">
      ${items.slice(0, 5).map((item) => `
        <li>
          <span>${escapeHtml(item.name || item.tier || item.id)}</span>
          <strong>${Number(item.wins || 0)} victoire${Number(item.wins || 0) > 1 ? "s" : ""}</strong>
        </li>
      `).join("")}
    </ol>
  `;
}

export function renderTrophyStats(container, stats) {
  if (!container) return;
  if (!stats) {
    container.innerHTML = `<p class="kf-trophy-stat-empty">Stats globales indisponibles pour le moment.</p>`;
    return;
  }

  container.innerHTML = `
    <div class="kf-trophy-stat-card">
      <span>Parties terminées</span>
      <strong>${Number(stats.totalRuns || 0)}</strong>
    </div>
    <div class="kf-trophy-stat-card">
      <span>Champions</span>
      <strong>${Number(stats.championRuns || 0)}</strong>
    </div>
    <div class="kf-trophy-stat-card">
      <span>Taux champion</span>
      <strong>${Number(stats.championRate || 0).toFixed(1)}%</strong>
    </div>
    <section class="kf-trophy-stat-wide">
      <h3>Personnages les plus victorieux</h3>
      ${statList(stats.combatants, "Aucune victoire enregistrée.")}
    </section>
    <section class="kf-trophy-stat-wide">
      <h3>Artefacts dominants</h3>
      ${statList(stats.artifacts, "Aucun artefact enregistré.")}
    </section>
  `;
}

export function renderTrophyGallery({ grid, counter, roster, champions, state }) {
  if (!grid || !counter) return;
  const enabledRoster = roster.filter((item) => item.enabled !== false);
  const won = new Set(champions);
  const wonCount = enabledRoster.filter((item) => won.has(item.id)).length;
  const visible = filterRoster(enabledRoster, won, state);

  counter.textContent = `Tu as été victorieux avec ${wonCount} / ${enabledRoster.length} personnages. ${visible.length} affiché${visible.length > 1 ? "s" : ""}.`;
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
        <input type="search" data-kf-trophy-search placeholder="Nom, tier..." autocomplete="off">
      </label>
      <label class="kf-trophy-filter">
        <span>Filtrer</span>
        <select data-kf-trophy-filter>
          <option value="all">Tous</option>
          <option value="won">Gagnés</option>
          <option value="missing">À faire</option>
          ${rankOptions()}
        </select>
      </label>
    </div>
  `;
}
