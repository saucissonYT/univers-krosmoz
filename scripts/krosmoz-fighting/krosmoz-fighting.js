import { KF_ARTIFACTS } from "../../data/krosmoz-fighting/artifacts.js?v=cde25758c5";
import { KF_COMBATANTS } from "../../data/krosmoz-fighting/combatants.js?v=e3d63edf69";
import { KF_LOCATIONS } from "../../data/krosmoz-fighting/locations.js?v=01067ef7cd";
import { advanceAfterBattle, createNewGame, ensureBattleResult, isGameInProgress, normalizeGameStatus, PICK_STEPS, rerollOffers, selectOffer } from "./engine/game-state.js?v=ade98bd9be";
import { calculateTeamProfile } from "./engine/scoring.js?v=511b520589";
import { clearGame, loadChampions, loadGame, loadServerProgress, saveChampions, saveGame, saveServerProgress } from "./engine/storage.js?v=2745b158cd";
import { describeToken, describeTokenBrief } from "./engine/synergies.js?v=277dff75c2";
import { renderTrophyGallery } from "./trophy-gallery.js?v=9ee30ec8f0";

const data = {
  combatants: KF_COMBATANTS,
  locations: KF_LOCATIONS,
  artifacts: KF_ARTIFACTS
};

const els = {
  view: document.querySelector("[data-kf-view]"),
  team: document.querySelector("[data-kf-team]"),
  teamScore: document.querySelector("[data-kf-team-score]"),
  teamPanel: document.querySelector("[data-kf-team-panel]"),
  teamToggle: document.querySelector("[data-kf-team-toggle]"),
  modal: document.querySelector("[data-kf-modal]"),
  resume: document.querySelector("[data-kf-resume]"),
  resumeContinue: document.querySelector("[data-kf-resume-continue]"),
  closeButtons: document.querySelectorAll("[data-kf-close]"),
  newButtons: document.querySelectorAll("[data-kf-new]"),
  continueButton: document.querySelector("[data-kf-continue]"),
  howto: document.querySelector("[data-kf-howto]"),
  howtoModal: document.querySelector("[data-kf-howto-modal]"),
  trophy: document.querySelector("[data-kf-trophy]"),
  trophyModal: document.querySelector("[data-kf-trophy-modal]"),
  trophySearch: document.querySelector("[data-kf-trophy-search]"),
  trophyFilter: document.querySelector("[data-kf-trophy-filter]"),
  trophyGrid: document.querySelector("[data-kf-trophy-grid]"),
  trophyCounter: document.querySelector("[data-kf-trophy-counter]")
};

let game = null;
let animationTimers = [];
let draftSelection = null;
let rerollAnimation = false;
let stepTransition = false;
let champions = loadChampions();
let trophyState = { filter: "all", search: "" };
const synergyRoleSet = new Set(["degats", "resistance", "entrave", "aide", "tempo"]);
const TEAM_COLLAPSED_KEY = "univers-krosmoz:krosmoz-fighting:team-collapsed";
const FOCUSABLE_SELECTOR = [
  "a[href]",
  "button:not([disabled])",
  "input:not([disabled])",
  "select:not([disabled])",
  "textarea:not([disabled])",
  "[tabindex]:not([tabindex='-1'])"
].join(",");
let activeDialog = null;
let focusReturnTarget = null;
let serverSaveTimer = 0;

function applyTeamCollapsed(collapsed) {
  els.teamPanel?.classList.toggle("is-collapsed", collapsed);
  els.teamToggle?.setAttribute("aria-expanded", String(!collapsed));
}

function setTeamCollapsed(collapsed, persist = true) {
  applyTeamCollapsed(collapsed);
  if (persist) {
    try {
      globalThis.KROSMOZ.safeStorage.setItem(TEAM_COLLAPSED_KEY, collapsed ? "1" : "0");
    } catch {
      // Stockage indisponible : on ignore.
    }
  }
}

function readTeamCollapsed() {
  try {
    return globalThis.KROSMOZ.safeStorage.getItem(TEAM_COLLAPSED_KEY) === "1";
  } catch {
    return false;
  }
}

function focusableElements(root) {
  if (!root) return [];
  return [...root.querySelectorAll(FOCUSABLE_SELECTOR)].filter((element) => {
    if (element.hidden || element.getAttribute("aria-hidden") === "true") return false;
    return element.getClientRects().length > 0;
  });
}

function focusDialog(dialog, selector = "") {
  const preferred = selector ? dialog?.querySelector(selector) : null;
  const target = preferred || focusableElements(dialog)[0] || dialog;
  target?.focus({ preventScroll: true });
}

function openDialog(dialog, bodyClass, focusSelector = "") {
  if (!dialog) return;
  focusReturnTarget = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  activeDialog = dialog;
  dialog.hidden = false;
  document.body.classList.add(bodyClass);
  window.requestAnimationFrame(() => focusDialog(dialog, focusSelector));
}

function closeDialog(dialog, bodyClass) {
  if (!dialog) return;
  dialog.hidden = true;
  document.body.classList.remove(bodyClass);
  if (activeDialog === dialog) activeDialog = null;
  if (focusReturnTarget?.isConnected) focusReturnTarget.focus({ preventScroll: true });
  focusReturnTarget = null;
}

function trapDialogFocus(event) {
  if (event.key !== "Tab" || !activeDialog || activeDialog.hidden) return;
  const focusables = focusableElements(activeDialog);
  if (!focusables.length) {
    event.preventDefault();
    activeDialog.focus({ preventScroll: true });
    return;
  }

  const first = focusables[0];
  const last = focusables.at(-1);
  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault();
    last.focus({ preventScroll: true });
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault();
    first.focus({ preventScroll: true });
  }
}

function queueServerProgressSave() {
  if (typeof window === "undefined") return;
  window.clearTimeout(serverSaveTimer);
  const gameSnapshot = game ? structuredClone(game) : null;
  const championSnapshot = [...champions];
  serverSaveTimer = window.setTimeout(() => {
    saveServerProgress(gameSnapshot, championSnapshot);
  }, 300);
}

function persistProgress() {
  try {
    if (game) saveGame(game);
    else clearGame();
  } finally {
    queueServerProgressSave();
  }
}

function persistChampions() {
  try {
    saveChampions(champions);
  } finally {
    queueServerProgressSave();
  }
}

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function compactTags(item) {
  const values = item.roles?.length
    ? item.roles
    : Object.keys(item.affinities || {}).filter((role) => synergyRoleSet.has(role));
  return values.slice(0, 3).map((tag) => {
    const label = describeToken(tag);
    const brief = describeTokenBrief(tag);
    return `<span class="kf-tag" aria-label="${escapeHtml(`${label} : ${brief}`)}">${escapeHtml(label)}</span>`;
  }).join("");
}

const FIGHTER_ASSET_VERSIONS = {
  balthazar: {
    "affiche-2x3": "da0f145165",
    "combat-1x1": "73b6616588",
    "combat-4x3": "c1d61638a0",
    combatants: "8485ef073c",
    "vs-16x9": "50f5c0a35e",
    "vs-3x2": "e576541bb7"
  }
};

function versionedFighterAsset(category, id) {
  const path = `/assets/jeux/assets-fighter/${category}/${id}.webp`;
  const version = FIGHTER_ASSET_VERSIONS[id]?.[category];
  return version ? `${path}?v=${version}` : path;
}

function fighterImagePath(item, explicitType = "") {
  if (!item?.id) return item?.image || "";
  if (explicitType === "combatant" || data.combatants.some((candidate) => candidate.id === item.id)) {
    return versionedFighterAsset("combatants", item.id);
  }
  if (explicitType === "location" || data.locations.some((candidate) => candidate.id === item.id)) {
    return `/assets/jeux/assets-fighter/locations/${item.id}.webp`;
  }
  return item.image;
}

function imageMarkup(item, alt = "", explicitType = "") {
  const source = fighterImagePath(item, explicitType);
  const fallback = item?.image || source;
  return `<img src="${escapeHtml(source)}" alt="${escapeHtml(alt)}" onerror="this.onerror=null;this.src='${escapeHtml(fallback)}'">`;
}

function getSlots() {
  return [
    { label: "Combattant 1", item: game.playerTeam.combatants[0] },
    { label: "Combattant 2", item: game.playerTeam.combatants[1] },
    { label: "Combattant 3", item: game.playerTeam.combatants[2] },
    { label: "Lieu", item: game.playerTeam.location },
    { label: "Artefact", item: game.playerTeam.artifact }
  ];
}

function squarePosterSource(item) {
  return item?.id ? versionedFighterAsset("combat-1x1", item.id) : "";
}

function slotRolesLabel(item, isCombatant) {
  if (!item) return "";
  const tokens = isCombatant
    ? (item.roles || [])
    : Object.keys(item.affinities || {});
  return tokens.map((token) => describeToken(token)).join(" · ");
}

function renderTeam() {
  els.team.innerHTML = getSlots().map(({ label, item }) => {
    const isCombatant = !!item && game.playerTeam.combatants.some((candidate) => candidate.id === item.id);
    const roles = slotRolesLabel(item, isCombatant);
    const media = isCombatant
      ? `<img src="${escapeHtml(squarePosterSource(item))}" alt="" onerror="this.onerror=null;this.src='${escapeHtml(fighterImagePath(item))}'">`
      : (item ? imageMarkup(item) : "");
    return `
    <article class="kf-slot${isCombatant ? " kf-slot--square" : ""}"${item ? ` aria-label="${escapeHtml(`${item.name} : ${roles}`)}"` : ""}>
      <div class="kf-slot-media">${media}</div>
      <div class="kf-slot-copy">
        <span>${escapeHtml(label)}</span>
        <div class="kf-slot-name"><strong>${escapeHtml(item?.name || "À choisir")}</strong></div>
      </div>
      ${roles ? `<span class="kf-slot-roles" aria-hidden="true">${escapeHtml(roles)}</span>` : ""}
    </article>
  `;
  }).join("");

  const complete = game.playerTeam.combatants.length === 3 && game.playerTeam.location && game.playerTeam.artifact;
  els.teamScore.hidden = complete;
  if (!complete) {
    els.teamScore.textContent = `${game.playerTeam.combatants.length}/3`;
  }
}

function cardTemplate(item, type, selected = false) {
  const isCombatant = type === "combatant";
  const hasVictory = isCombatant && champions.includes(item.id);
  const victoryBadge = hasVictory
    ? `<span class="kf-card-victory"><img src="/assets/jeux/assets-fighter/trophée.webp" alt="" aria-hidden="true" loading="lazy"><span>Victoire</span></span>`
    : "";
  const ariaLabel = `Choisir ${item.name}`;
  const body = isCombatant
    ? `
        <strong class="kf-card-name">${escapeHtml(item.name)}</strong>
        <span class="kf-card-type">${escapeHtml(item.type)}</span>
        <span class="kf-roles">${compactTags(item)}</span>
        ${victoryBadge}
      `
    : `
        <strong class="kf-card-name">${escapeHtml(item.name)}</strong>
        <span class="kf-roles">${compactTags(item)}</span>
      `;
  return `
    <button class="kf-card${selected ? " is-selected" : ""}" type="button" data-kf-pick="${escapeHtml(item.id)}" aria-pressed="${selected ? "true" : "false"}" aria-label="${escapeHtml(ariaLabel)}">
      <span class="kf-card-media">${imageMarkup(item, "", type)}</span>
      ${selected ? `<span class="kf-card-check" aria-hidden="true">✓</span>` : ""}
      <span class="kf-card-body">${body}</span>
    </button>
  `;
}

function draftTitle(step) {
  const titles = {
    "combatant-1": "Choisis ton premier combattant",
    "combatant-2": "Choisis ton deuxième combattant",
    "combatant-3": "Choisis ton troisième combattant",
    location: "Choisis ton lieu",
    artifact: "Choisis ton artefact"
  };
  return titles[step.key] || `Choisis ${step.label.toLowerCase()}`;
}

function draftProgress(step) {
  if (step.type !== "combatant") return "";
  const index = PICK_STEPS.findIndex((candidate) => candidate.key === step.key);
  return `Combattant ${index + 1}/3`;
}

function rerollCountLabel(count) {
  if (count <= 0) return "aucune restante";
  if (count === 1) return "1 restante";
  return `${count} restantes`;
}

function draftTips(type) {
  const tips = {
    combatant: [
      "Aucun chiffre de puissance n&rsquo;est affiché : fie-toi aux rôles et aux tags pour estimer la force.",
      "Les personnages qui partagent un rôle ou un tag se renforcent mutuellement.",
      "Pense déjà au terrain et à l&rsquo;artefact qui amplifieront tes affinités."
    ],
    location: [
      "Le terrain amplifie les combattants qui partagent ses affinités.",
      "Choisis un lieu aligné avec les rôles ou tags dominants de ton équipe.",
      "Certains lieux ont des affinités spéciales avec des personnages précis."
    ],
    artifact: [
      "L&rsquo;artefact démultiplie les affinités de ta composition.",
      "Certains artefacts ont des liens forts avec des personnages précis.",
      "Termine sur un artefact qui complète tes combattants et ton terrain."
    ]
  };
  const list = tips[type] || tips.combatant;
  return `<div class="kf-draft-tips" aria-hidden="true">${list.map((tip) => `<span class="kf-draft-tip">✦ ${tip}</span>`).join("")}</div>`;
}

function renderDraft() {
  const step = PICK_STEPS[game.currentPick];
  const progress = draftProgress(step);
  const confirm = draftSelection ? game.currentOffers.find((item) => item.id === draftSelection) : null;
  const rerolling = rerollAnimation;
  const entering = stepTransition;
  rerollAnimation = false;
  stepTransition = false;
  els.view.innerHTML = `
    <div class="kf-draft-screen${entering ? " is-entering" : ""}" data-kf-draft-type="${escapeHtml(step.type)}">
      <div class="kf-view-heading kf-draft-heading">
        <div class="kf-draft-intro">
          <p class="kf-draft-progress">${escapeHtml(progress)}</p>
          <h2>${escapeHtml(draftTitle(step))}</h2>
        </div>
        <div class="kf-draft-tools">
          <button class="kf-button kf-button-reroll" type="button" data-kf-reroll ${game.rerollsRemaining <= 0 ? "disabled" : ""}>
            <span class="kf-reroll-icon${rerolling ? " is-spinning" : ""}" aria-hidden="true">⟳</span>
            <span>RELANCER LES 3 — ${rerollCountLabel(game.rerollsRemaining)}</span>
          </button>
        </div>
      </div>
      <div class="kf-offers kf-offers-shaped${draftSelection ? " is-selecting" : ""}${rerolling ? " is-rerolling" : ""}" role="group" aria-label="Choix proposés">
        ${game.currentOffers.map((item) => cardTemplate(item, step.type, draftSelection === item.id)).join("")}
      </div>
      <div class="kf-draft-confirm" aria-live="polite">
        ${confirm ? `<button class="kf-button kf-button-confirm" type="button" data-kf-confirm>Confirmer ${escapeHtml(confirm.name)}</button>` : ""}
      </div>
      ${draftTips(step.type)}
    </div>
  `;
}

function fieldItem(label, item, side) {
  return `
    <div class="kf-field${side ? ` kf-field-${side}` : ""}">
      <span class="kf-field-label">${escapeHtml(label)}</span>
      <span class="kf-field-media">${imageMarkup(item)}</span>
      <strong>${escapeHtml(item?.name || "")}</strong>
    </div>
  `;
}

function battleAdvantage(playerScore, enemyScore) {
  const diff = playerScore - enemyScore;
  if (Math.abs(diff) <= 2) return { label: "Combat serré", tone: "close" };
  if (diff > 0) return { label: "Avantage : votre équipe", tone: "player" };
  return { label: "Avantage : adversaire", tone: "enemy" };
}

function eventTime(index) {
  const total = (index + 1) * 2;
  const mm = String(Math.floor(total / 60)).padStart(2, "0");
  const ss = String(total % 60).padStart(2, "0");
  return `${mm}:${ss}`;
}

function eventMarkup(event, index = null) {
  const enemy = event.side === "enemy" ? " log-item--enemy" : "";
  const special = event.type === "finisher" ? " log-item--special" : "";
  const time = index == null ? "" : `<span class="log-time">${eventTime(index)}</span>`;
  return `<div class="log-item${enemy}${special}"><span class="log-dot" aria-hidden="true"></span><span class="log-text">${escapeHtml(event.label)}</span>${time}</div>`;
}

function characterCard(item, index) {
  return `
    <div class="character" style="--kf-fighter-delay:${(0.1 + index * 0.12).toFixed(2)}s">
      <span class="character-image">${imageMarkup(item)}</span>
      <span class="character-name">${escapeHtml(item.name)}</span>
    </div>
  `;
}

function bonusCard(label, item) {
  return `
    <div class="bonus-card">
      ${imageMarkup(item)}
      <span class="bonus-copy">
        <span class="bonus-type">${escapeHtml(label)}</span>
        <span class="bonus-name">${escapeHtml(item?.name || "")}</span>
      </span>
    </div>
  `;
}

function fighterMatchMarkup(playerTeam, enemyTeam) {
  const team = (data, side) => `
    <div class="fighter-team" data-kf-side-${side === "ally" ? "player" : "enemy"}>
      <span class="team-label team-label--${side}">${side === "ally" ? "Votre équipe" : "Adversaire"}</span>
      <div class="team-characters">${data.combatants.map((item, index) => characterCard(item, index)).join("")}</div>
      <div class="team-bonuses">
        ${bonusCard("Terrain", data.location)}
        ${bonusCard("Artefact", data.artifact)}
      </div>
    </div>`;
  return `
    <section class="fighter-match" aria-label="Confrontation des équipes">
      ${team(playerTeam, "ally")}
      <div class="fighter-vs" aria-hidden="true">
        <span class="fighter-vs-diamond">
          <span class="fighter-vs-diamond-shape" aria-hidden="true"></span>
          <span class="fighter-vs-diamond-text">VS</span>
        </span>
      </div>
      ${team(enemyTeam, "enemy")}
    </section>
  `;
}

function fighterScoreMarkup(playerScore, enemyScore, advantage, playerShare) {
  const boltSpecs = Array.from({ length: 15 }, (_, index) => ({
    left: (4 + index * 6.3).toFixed(1),
    size: (0.85 + ((index * 7) % 4) * 0.19).toFixed(2),
    delay: ((index * 0.53) % 1.5).toFixed(2),
    dur: (0.9 + ((index * 5) % 9) * 0.15).toFixed(2)
  }));
  return `
    <section class="fighter-score">
      <div class="score-top">
        <div class="score-side">
          <span class="score-title score-title--ally">Puissance de votre équipe</span>
          <span class="score-value score-value--ally" data-kf-score-player>0.0</span>
        </div>
        <span class="score-advantage kf-conf-advantage kf-conf-${advantage.tone}">${escapeHtml(advantage.label)}</span>
        <div class="score-side">
          <span class="score-title score-title--enemy">Puissance adverse</span>
          <span class="score-value score-value--enemy" data-kf-score-enemy>0.0</span>
        </div>
      </div>
      <div class="kf-gauge advantage-bar" data-kf-gauge data-kf-share="${playerShare}" style="--kf-gauge:50%" aria-hidden="true">
        <span class="kf-gauge-bolts">
          ${boltSpecs.map((spec) => `<i class="kf-gauge-bolt" style="left:${spec.left}%;--kf-bolt-size:${spec.size};--kf-bolt-delay:${spec.delay}s;--kf-bolt-dur:${spec.dur}s"></i>`).join("")}
        </span>
        <span class="kf-gauge-fill"></span>
        <span class="kf-gauge-sep"></span>
        <span class="kf-gauge-clash" aria-hidden="true"></span>
        <span class="kf-gauge-sparks" aria-hidden="true">
          ${Array.from({ length: 7 }, (_, index) => `<i style="--kf-spark-dir:${index % 2 === 0 ? 1 : -1};--kf-spark-delay:${(index * 0.13).toFixed(2)}s;--kf-spark-size:${(0.7 + (index % 3) * 0.25).toFixed(2)}"></i>`).join("")}
        </span>
      </div>
    </section>
  `;
}

function vsPosterSource(item) {
  return item?.id ? versionedFighterAsset("vs-16x9", item.id) : "";
}

function vsPosterMarkup(playerLead, enemyLead) {
  return `
    <div class="kf-vs-poster" role="img" aria-label="Affiche du duel">
      <img class="kf-vs-poster-img" alt="" loading="eager" src="${escapeHtml(vsPosterSource(playerLead))}" onerror="this.onerror=null;this.src='${escapeHtml(playerLead?.image || "")}'">
      <img class="kf-vs-poster-img" alt="" loading="eager" src="${escapeHtml(vsPosterSource(enemyLead))}" onerror="this.onerror=null;this.src='${escapeHtml(enemyLead?.image || "")}'">
      <span class="kf-vs-poster-badge" aria-hidden="true">
        <span class="kf-vs-poster-vs">VS</span>
      </span>
    </div>
  `;
}

function vsIntroMarkup(playerTeam, enemyTeam, stageLabel) {
  const lead = (team) => team?.combatants?.[0];
  const playerLead = lead(playerTeam);
  const enemyLead = lead(enemyTeam);

  return `
    <div class="kf-vs-intro kf-vs-intro--cinematic" data-kf-vs-intro aria-hidden="true">
      <div class="kf-vs-intro-slice kf-vs-intro-slice--player">
        ${playerLead ? `<img src="${escapeHtml(vsPosterSource(playerLead))}" alt="" loading="eager" onerror="this.onerror=null;this.src='${escapeHtml(playerLead?.image || "")}'">` : ""}
        <span class="kf-vs-side-kicker">Vos forces</span>
        <span class="kf-vs-intro-name"><span class="kf-vs-intro-team-label">Équipe :</span><span class="kf-vs-intro-name-line">${escapeHtml(playerLead?.name || "")}</span></span>
      </div>

      <div class="kf-vs-intro-slice kf-vs-intro-slice--enemy">
        ${enemyLead ? `<img src="${escapeHtml(vsPosterSource(enemyLead))}" alt="" loading="eager" onerror="this.onerror=null;this.src='${escapeHtml(enemyLead?.image || "")}'">` : ""}
        <span class="kf-vs-side-kicker">Adversaire</span>
        <span class="kf-vs-intro-name"><span class="kf-vs-intro-team-label">Équipe :</span><span class="kf-vs-intro-name-line">${escapeHtml(enemyLead?.name || "")}</span></span>
      </div>

      <div class="kf-vs-divider" aria-hidden="true"></div>

      <div class="kf-vs-intro-mark">
        <span class="kf-vs-intro-stage">${escapeHtml(stageLabel)}</span>
        <span class="kf-vs-diamond" aria-hidden="true">
          <span class="kf-vs-diamond-shape" aria-hidden="true"></span>
          <span class="kf-vs-diamond-text">VS</span>
        </span>
      </div>
    </div>
  `;
}

function finaleIntroMarkup(playerTeam, enemyTeam, stageLabel) {
  const lead = (team) => team?.combatants?.[0];
  const playerLead = lead(playerTeam);
  const enemyLead = lead(enemyTeam);

  return `
    <div class="kf-vs-intro kf-vs-intro--cinematic kf-finale-intro" data-kf-vs-intro aria-hidden="true">
      <div class="kf-finale-rays" aria-hidden="true"></div>

      <div class="kf-vs-intro-slice kf-vs-intro-slice--player">
        ${playerLead ? `<img src="${escapeHtml(vsPosterSource(playerLead))}" alt="" loading="eager" onerror="this.onerror=null;this.src='${escapeHtml(playerLead?.image || "")}'">` : ""}
        <span class="kf-vs-side-kicker">Vos forces</span>
        <span class="kf-vs-intro-name"><span class="kf-vs-intro-team-label">Équipe :</span><span class="kf-vs-intro-name-line">${escapeHtml(playerLead?.name || "")}</span></span>
      </div>

      <div class="kf-vs-intro-slice kf-vs-intro-slice--enemy">
        ${enemyLead ? `<img src="${escapeHtml(vsPosterSource(enemyLead))}" alt="" loading="eager" onerror="this.onerror=null;this.src='${escapeHtml(enemyLead?.image || "")}'">` : ""}
        <span class="kf-vs-side-kicker">Adversaire</span>
        <span class="kf-vs-intro-name"><span class="kf-vs-intro-team-label">Équipe :</span><span class="kf-vs-intro-name-line">${escapeHtml(enemyLead?.name || "")}</span></span>
      </div>

      <div class="kf-vs-divider" aria-hidden="true"></div>

      <div class="kf-vs-intro-mark kf-finale-mark">
        <span class="kf-finale-kicker">Combat final · Le titre est en jeu</span>
        <strong class="kf-finale-title">${escapeHtml(stageLabel || "Finale")}</strong>
        <span class="kf-vs-diamond" aria-hidden="true">
          <span class="kf-vs-diamond-shape" aria-hidden="true"></span>
          <span class="kf-vs-diamond-text">VS</span>
        </span>
      </div>
    </div>
  `;
}

function defeatOverlayMarkup(battle, nextLabel) {
  return `
    <div class="kf-defeat-overlay" data-kf-defeat-overlay>
      <div class="kf-defeat-mark">
        <span class="kf-defeat-kicker">Éliminé en ${escapeHtml(battle.label)}</span>
        <strong class="kf-defeat-word">Défaite</strong>
        <span class="kf-defeat-reason">${escapeHtml(defeatReason(battle.result))}</span>
        <button class="fighter-btn" type="button" data-kf-next>${escapeHtml(nextLabel)} <span aria-hidden="true">→</span></button>
      </div>
    </div>
  `;
}

function victoryOverlayMarkup(battle, nextLabel) {
  return `
    <div class="kf-victory-overlay" data-kf-victory-overlay>
      <div class="kf-victory-mark">
        <span class="kf-victory-kicker">Vainqueur · ${escapeHtml(battle.label)}</span>
        <strong class="kf-victory-word">Victoire</strong>
        <button class="fighter-btn fighter-btn--next" type="button" data-kf-next>${escapeHtml(nextLabel)} <span aria-hidden="true">→</span></button>
      </div>
    </div>
  `;
}

function clearAnimationTimers() {
  animationTimers.forEach((timer) => clearTimeout(timer));
  animationTimers = [];
  clearScoreAnimations();
}

let scoreAnimationFrames = [];

function clearScoreAnimations() {
  scoreAnimationFrames.forEach((frame) => cancelAnimationFrame(frame));
  scoreAnimationFrames = [];
}

function animateCounter(el, from, to, duration = 900) {
  if (!el) return;
  const start = performance.now();
  const step = (now) => {
    const progress = Math.min(1, (now - start) / duration);
    const eased = 1 - Math.pow(1 - progress, 3);
    el.textContent = (from + (to - from) * eased).toFixed(1);
    if (progress < 1) scoreAnimationFrames.push(requestAnimationFrame(step));
  };
  scoreAnimationFrames.push(requestAnimationFrame(step));
}

let confettiElement = null;
let confettiTimer = null;

function clearConfetti() {
  if (confettiTimer) {
    clearTimeout(confettiTimer);
    confettiTimer = null;
  }
  confettiElement?.remove();
  confettiElement = null;
}

function spawnVictoryConfetti(options = {}) {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  clearConfetti();
  const container = document.createElement("div");
  container.className = "kf-confetti";
  if (options.continuous) container.classList.add("is-continuous");
  container.setAttribute("aria-hidden", "true");
  const colors = ["#d7b56c", "#f0d892", "#3cc9b4", "#e0a8b3", "#c0a6e6", "#86b8d6", "#86c7a0", "#e36a5d"];
  const pieceCount = options.continuous ? 70 : 110;
  const fragment = document.createDocumentFragment();
  for (let index = 0; index < pieceCount; index += 1) {
    const piece = document.createElement("span");
    piece.className = "kf-confetti-piece";
    piece.style.left = `${Math.random() * 100}%`;
    piece.style.setProperty("--kf-delay", `${Math.random() * 1.4}s`);
    piece.style.setProperty("--kf-duration", `${2.6 + Math.random() * 2.4}s`);
    piece.style.setProperty("--kf-sway", `${-50 + Math.random() * 100}px`);
    piece.style.setProperty("--kf-color", colors[Math.floor(Math.random() * colors.length)]);
    piece.style.setProperty("--kf-size", `${7 + Math.random() * 8}px`);
    fragment.appendChild(piece);
  }
  container.appendChild(fragment);
  els.modal.appendChild(container);
  confettiElement = container;
  if (!options.continuous) {
    confettiTimer = setTimeout(() => clearConfetti(), 6500);
  }
}

function resolveBarOutcome(view, winner) {
  const gauge = view.querySelector("[data-kf-gauge]");
  if (!gauge) return;
  gauge.style.setProperty("--kf-gauge", winner === "player" ? "100%" : "0%");
  gauge.classList.remove("is-moving", "is-final", "is-boost");
  gauge.classList.add("is-resolved", winner === "player" ? "is-win" : "is-loss", "is-surge");
}

function revealBattleOutcome(view, winner, instantBar = false) {
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const barDelay = instantBar || reduceMotion ? 0 : 1600;
  animationTimers.push(setTimeout(() => resolveBarOutcome(view, winner), barDelay));
  const screen = view.querySelector("[data-kf-battle]");
  const nextLabel = winner === "player"
    ? (game.currentStage >= 3 ? "Voir le titre" : "Combat suivant")
    : "Fin";
  if (winner === "player") {
    if (screen && !screen.querySelector("[data-kf-victory-overlay]")) {
      screen.insertAdjacentHTML("beforeend", victoryOverlayMarkup(game.battleResults[game.currentStage], nextLabel));
    }
    if (game.currentStage >= 3) {
      spawnVictoryConfetti();
    }
  } else if (winner === "enemy") {
    screen?.classList.add("is-defeat");
    if (screen && !screen.querySelector("[data-kf-defeat-overlay]")) {
      screen.insertAdjacentHTML("beforeend", defeatOverlayMarkup(game.battleResults[game.currentStage], nextLabel));
    }
  }
}

function openGameModal() {
  openDialog(els.modal, "kf-modal-open", "[data-kf-close]");
  els.modal.classList.remove("is-opening");
  document.body.classList.add("kf-modal-entering");
  window.requestAnimationFrame(() => {
    els.modal.classList.add("is-opening");
  });
  window.setTimeout(() => {
    els.modal.classList.remove("is-opening");
    document.body.classList.remove("kf-modal-entering");
  }, 1250);
}

function closeGameModal() {
  clearAnimationTimers();
  clearConfetti();
  els.modal.classList.remove("is-opening");
  document.body.classList.remove("kf-modal-open", "kf-modal-entering");
  closeDialog(els.modal, "kf-modal-open");
  updateContinueButton();
}

function resetToHome() {
  draftSelection = null;
  stepTransition = false;
  game = null;
  persistProgress();
  closeGameModal();
}

function openHowtoModal() {
  openDialog(els.howtoModal, "kf-howto-open", "[data-kf-howto-close]");
}

function closeHowtoModal() {
  closeDialog(els.howtoModal, "kf-howto-open");
}

function recordVictoryWithTeam() {
  const ids = (game.playerTeam.combatants || []).map((item) => item.id).filter(Boolean);
  if (!ids.length) return;
  const set = new Set(champions);
  let changed = false;
  ids.forEach((id) => {
    if (!set.has(id)) {
      set.add(id);
      changed = true;
    }
  });
  if (!changed) return;
  champions = [...set];
  persistChampions();
}

function refreshTrophyView() {
  renderTrophyGallery({
    grid: els.trophyGrid,
    counter: els.trophyCounter,
    roster: data.combatants,
    champions,
    state: trophyState
  });
}

function openTrophyModal() {
  refreshTrophyView();
  openDialog(els.trophyModal, "kf-trophy-open", "[data-kf-trophy-close]");
}

function closeTrophyModal() {
  closeDialog(els.trophyModal, "kf-trophy-open");
}

function renderBattle() {
  game = ensureBattleResult(game, game.currentStage);
  if (game.status !== "champion") persistProgress();
  const battle = game.battleResults[game.currentStage];
  const { enemy, result } = battle;
  const playerScore = result.playerScore;
  const enemyScore = result.enemyScore;
  const total = playerScore + enemyScore || 1;
  const playerShare = Math.round((playerScore / total) * 100);
  const advantage = battleAdvantage(playerScore, enemyScore);

  els.view.innerHTML = `
    <div class="fighter-screen" data-kf-battle>
      ${game.currentStage >= 3 ? finaleIntroMarkup(game.playerTeam, enemy.team, battle.label) : vsIntroMarkup(game.playerTeam, enemy.team, battle.label)}
      <div class="fighter-stage">
        <span class="fighter-round">Combat ${game.currentStage + 1} / 4</span>
        <h2 class="fighter-title">${escapeHtml(battle.label)}</h2>
      </div>
      <div class="fighter-wrapper fighter-panel">
        ${fighterMatchMarkup(game.playerTeam, enemy.team)}

        ${fighterScoreMarkup(playerScore, enemyScore, advantage, playerShare)}

        <section class="fighter-log" aria-label="Déroulement du combat">
          <h3 class="log-title">Déroulement du combat</h3>
          <div class="log-grid" data-kf-events></div>
        </section>
      </div>
    </div>
  `;

  animateBattle(result.events, playerScore, enemyScore);
}

function finishBattleAnimation() {
  clearAnimationTimers();
  const view = els.view;
  const battle = game.battleResults[game.currentStage];
  const scorePlayer = view.querySelector("[data-kf-score-player]");
  const scoreEnemy = view.querySelector("[data-kf-score-enemy]");
  if (scorePlayer) scorePlayer.textContent = battle.result.playerScore.toFixed(1);
  if (scoreEnemy) scoreEnemy.textContent = battle.result.enemyScore.toFixed(1);
  view.querySelector("[data-kf-vs-intro]")?.remove();
  view.querySelector("[data-kf-events]").innerHTML = battle.result.events.map((event, index) => eventMarkup(event, index)).join("");
  revealBattleOutcome(view, battle.result.winner, true);
}

function animateBattle(events, playerScore, enemyScore) {
  clearAnimationTimers();
  const view = els.view;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduceMotion) {
    finishBattleAnimation();
    return;
  }

  const finale = game.currentStage >= 3;
  const introHold = finale ? 4800 : 3200;
  const introFade = 700;
  // Le combat ne démarre qu'une fois l'intro VS totalement disparue.
  const combatStart = introHold + introFade;

  const intro = view.querySelector("[data-kf-vs-intro]");
  const scorePlayer = view.querySelector("[data-kf-score-player]");
  const scoreEnemy = view.querySelector("[data-kf-score-enemy]");
  const eventsBox = view.querySelector("[data-kf-events]");

  if (intro) {
    animationTimers.push(setTimeout(() => {
      intro.classList.add("is-out");
      animationTimers.push(setTimeout(() => intro.remove(), introFade));
    }, introHold));
  }

  animationTimers.push(setTimeout(() => {
    animateCounter(scorePlayer, 0, playerScore, 1800);
    animateCounter(scoreEnemy, 0, enemyScore, 1800);
  }, combatStart));

  animationTimers.push(setTimeout(() => {
    view.querySelector("[data-kf-confrontation]")?.classList.add("is-clash");
    view.querySelector("[data-kf-side-player]")?.classList.add("is-shake");
    view.querySelector("[data-kf-side-enemy]")?.classList.add("is-shake");
  }, combatStart + 1200));

  animationTimers.push(setTimeout(() => {
    view.querySelector("[data-kf-confrontation]")?.classList.remove("is-clash");
    view.querySelector("[data-kf-side-player]")?.classList.remove("is-shake");
    view.querySelector("[data-kf-side-enemy]")?.classList.remove("is-shake");
  }, combatStart + 2600));

  const gauge = view.querySelector("[data-kf-gauge]");
  const winner = game.battleResults[game.currentStage].result.winner;
  // Une action bleue pousse la barre à droite, une action rouge à gauche.
  // Les coups du vainqueur pèsent plus lourd : la barre dérive vers son camp,
  // et l'assaut décisif (dernière action) la remplit totalement.
  let gaugePos = 50;

  const setGaugeShare = (share) => {
    if (!gauge) return;
    const clamped = Math.max(0, Math.min(100, share));
    gauge.style.setProperty("--kf-gauge", `${clamped}%`);
    gauge.classList.add("is-moving");
  };

  const boostGauge = () => {
    if (!gauge) return;
    gauge.classList.remove("is-boost");
    void gauge.offsetWidth;
    gauge.classList.add("is-boost");
  };

  // Mise hors combat visuelle : chaque action fait trembler le meneur attaquant
  // et sa cible, et la cible passe en négatif noir & blanc (rp pur).
  const playerCharacters = [...view.querySelectorAll("[data-kf-side-player] .character")];
  const enemyCharacters = [...view.querySelectorAll("[data-kf-side-enemy] .character")];
  const downCount = { player: 0, enemy: 0 };

  const teamCharacters = (side) => (side === "player" ? playerCharacters : enemyCharacters);

  const shakeCharacter = (character) => {
    if (!character) return;
    character.classList.remove("is-shake");
    void character.offsetWidth;
    character.classList.add("is-shake");
  };

  const resolveCombatPair = (attackerSide) => {
    const targetSide = attackerSide === "player" ? "enemy" : "player";
    const attacker = teamCharacters(attackerSide)[0];
    const targetList = teamCharacters(targetSide);
    // La cible est prise depuis la fin : le meneur reste le dernier debout,
    // cohérent avec l'étiquette d'assaut décisif qui le nomme. Le meneur du
    // vainqueur n'est jamais mis hors combat, même si le perdant enchaîne.
    const maxDown = targetSide === winner ? targetList.length - 1 : targetList.length;
    let target = null;
    if (downCount[targetSide] < maxDown) {
      const remaining = targetList.length - downCount[targetSide] - 1;
      target = remaining >= 0 ? targetList[remaining] : null;
      if (target) {
        target.classList.add("is-out");
        downCount[targetSide] += 1;
      }
    }
    return { attacker, target };
  };

  events.forEach((event, index) => {
    animationTimers.push(setTimeout(() => {
      eventsBox.insertAdjacentHTML("beforeend", eventMarkup(event, index));
      const { attacker, target } = resolveCombatPair(event.side);
      shakeCharacter(attacker);
      shakeCharacter(target);
      const last = index === events.length - 1;
      if (last) {
        // La dernière action remplit totalement la barre (100 % côté vainqueur).
        resolveBarOutcome(view, winner);
      } else {
        const push = (event.side === "player" ? 1 : -1) * (event.side === winner ? 30 : 20);
        gaugePos = Math.max(5, Math.min(95, gaugePos + push));
        setGaugeShare(gaugePos);
      }
      boostGauge();
      if (last) {
        animationTimers.push(setTimeout(() => {
          revealBattleOutcome(view, winner);
        }, 840));
      }
    }, combatStart + 800 + index * 1900));
  });
}

function defeatReason(result) {
  if (result.enemyProfile.locationBonus > result.playerProfile.locationBonus + 2) return "Le terrain adverse a mieux amplifié son équipe.";
  if (result.enemyProfile.artifactBonus > result.playerProfile.artifactBonus + 2) return "L'artefact adverse a pesé davantage.";
  if (result.enemyProfile.relationshipBonus > result.playerProfile.relationshipBonus + 2) return "La cohésion adverse était supérieure.";
  if (result.matchup.enemyBonus > result.matchup.playerBonus) return "L'adversaire a mieux exploité vos faiblesses.";
  return "La puissance globale adverse était trop élevée sur cette manche.";
}

function summaryText() {
  const lines = [
    "Krosmoz Fighting",
    game.status === "champion" ? "Champion du Krosmoz" : `Défaite en ${game.battleResults.at(-1)?.label || "tournoi"}`,
    "",
    "Équipe:",
    ...game.playerTeam.combatants.map((item) => `- ${item.name}`),
    "",
    `Lieu : ${game.playerTeam.location.name}`,
    `Artefact : ${game.playerTeam.artifact.name}`
  ];
  if (game.status !== "champion") {
    lines.push(
      "",
      ...game.battleResults.map((battle) => `${battle.label} ${battle.result.winner === "player" ? "OK" : "KO"}`)
    );
  }
  return lines.join("\n");
}

const KF_TIER_RANK = { SSS: 0, SS: 1, S: 2, A: 3, B: 4, C: 5, D: 6, E: 7 };

function podiumFighter(item, place, delay) {
  const crown = place === 1
    ? `<span class="kf-podium-crown" aria-hidden="true"><svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9.6 7.6 12 12 5.2 16.4 12 21 9.6 19.3 19H4.7L3 9.6Z"></path><path d="M5.5 22h13"></path><circle cx="12" cy="8.3" r="1" fill="currentColor" stroke="none"></circle></svg></span>`
    : "";
  const imageSource = item?.image || fighterImagePath(item, "combatant");
  return `
    <div class="kf-podium-step kf-podium-step--${place}" style="--kf-podium-delay:${delay}s">
      <figure class="kf-podium-fighter">
        ${crown}
        <span class="kf-fighter-aura" aria-hidden="true"></span>
        <span class="kf-podium-portrait"><img src="${escapeHtml(imageSource)}" alt="" onerror="this.onerror=null;this.src='${escapeHtml(fighterImagePath(item, "combatant"))}'"></span>
        <figcaption class="kf-fighter-caption"><strong>${escapeHtml(item.name)}</strong></figcaption>
      </figure>
      <span class="kf-podium-block" aria-hidden="true">${place}</span>
    </div>
  `;
}

function podiumOrder(combatants) {
  return [...combatants].sort((a, b) => (KF_TIER_RANK[a.tier] ?? 8) - (KF_TIER_RANK[b.tier] ?? 8) || (Number(b.rating) - Number(a.rating)));
}

function renderChampionScreen() {
  const team = game.playerTeam;
  const finalProfile = calculateTeamProfile(team);
  const ranked = podiumOrder(team.combatants);
  els.view.innerHTML = `
    <div class="kf-champion-screen">
      <div class="kf-champion-halo" aria-hidden="true"></div>
      <header class="kf-champion-head">
        <p class="kf-kicker">Tournoi terminé</p>
        <h2 class="kf-champion-title">Champion</h2>
        <p class="kf-champion-subtitle">du Krosmoz</p>
      </header>
      <section class="kf-champion-team" aria-label="Composition championne">
        <div class="kf-champion-podium">
          ${podiumFighter(ranked[1], 2, 0.15)}
          ${podiumFighter(ranked[0], 1, 0.3)}
          ${podiumFighter(ranked[2], 3, 0.45)}
        </div>
        <div class="kf-champion-meta">
          ${fieldItem("Terrain", team.location, "player")}
          ${fieldItem("Artefact", team.artifact, "player")}
        </div>
      </section>
      <p class="kf-champion-score">Score de la composition : <b>${finalProfile.intrinsicScore.toFixed(1)}</b></p>
      <div class="kf-battle-actions">
        <button class="kf-button kf-button-ghost" type="button" data-kf-copy>Copier le résumé</button>
        <button class="kf-button kf-button-primary" type="button" data-kf-restart>Rejouer</button>
      </div>
    </div>
  `;
  spawnVictoryConfetti({ continuous: true });
}

function renderResult() {
  if (game.status === "champion") {
    renderChampionScreen();
    return;
  }
  // Défaite : plus d'écran de bilan, on revient directement à l'accueil.
  resetToHome();
}

function render() {
  renderTeam();
  els.modal.classList.toggle("is-battle", game.phase === "battle");
  els.modal.classList.toggle("is-champion", game.phase === "result" && game.status === "champion");
  if (game.phase === "draft") {
    applyTeamCollapsed(readTeamCollapsed());
  } else {
    applyTeamCollapsed(true);
  }
  if (game.phase === "draft") renderDraft();
  if (game.phase === "battle") renderBattle();
  if (game.phase === "result") renderResult();
}

function startNewGame() {
  clearAnimationTimers();
  clearConfetti();
  draftSelection = null;
  stepTransition = false;
  game = createNewGame({ data });
  persistProgress();
  els.resume.hidden = true;
  openGameModal();
  render();
}

function hasInProgressSave() {
  return isGameInProgress(normalizeGameStatus(loadGame()));
}

function updateContinueButton() {
  if (els.continueButton) els.continueButton.hidden = !hasInProgressSave();
}

function resumeGame() {
  draftSelection = null;
  stepTransition = false;
  const saved = normalizeGameStatus(loadGame());
  if (isGameInProgress(saved)) {
    game = saved;
    openGameModal();
    render();
    return;
  }
  startNewGame();
}

async function hydrateServerProgress() {
  const progress = await loadServerProgress();
  if (!progress) return;

  const beforeChampions = champions.length;
  if (Array.isArray(progress.champions) && progress.champions.length) {
    champions = [...new Set([...champions, ...progress.champions])];
    saveChampions(champions);
  }

  const remoteGame = normalizeGameStatus(progress.game);
  if (!hasInProgressSave() && isGameInProgress(remoteGame)) {
    game = remoteGame;
    saveGame(remoteGame);
  }

  if (hasInProgressSave() && !isGameInProgress(remoteGame)) {
    game = normalizeGameStatus(loadGame());
  }

  if (champions.length !== beforeChampions || champions.length !== (progress.champions || []).length || (game && !isGameInProgress(remoteGame))) {
    queueServerProgressSave();
  }
}

function bindEvents() {
  document.addEventListener("click", async (event) => {
    const pick = event.target.closest("[data-kf-pick]");
    if (pick) {
      draftSelection = pick.dataset.kfPick;
      render();
      els.view.querySelector("[data-kf-confirm]")?.focus();
      return;
    }

    if (event.target.closest("[data-kf-confirm]")) {
      if (!draftSelection) return;
      game = selectOffer(game, draftSelection, data);
      draftSelection = null;
      stepTransition = game.phase === "draft";
      persistProgress();
      render();
      return;
    }

    if (event.target.closest("[data-kf-reroll]")) {
      rerollAnimation = true;
      game = rerollOffers(game, data);
      draftSelection = null;
      persistProgress();
      render();
      return;
    }

    if (event.target.closest("[data-kf-next]")) {
      clearAnimationTimers();
      if (game.battleResults[game.currentStage]?.result?.winner === "enemy") {
        resetToHome();
        return;
      }
      // Seule la victoire en finale compte pour le Panthéon.
      if (game.currentStage === 3) recordVictoryWithTeam();
      game = advanceAfterBattle(game);
      persistProgress();
      render();
      return;
    }

    if (event.target.closest("[data-kf-restart]")) {
      startNewGame();
      return;
    }

    if (event.target.closest("[data-kf-copy]")) {
      await navigator.clipboard?.writeText(summaryText());
      event.target.textContent = "Résumé copié";
    }

    if (event.target.closest("[data-kf-howto]")) {
      openHowtoModal();
      return;
    }

    if (event.target.closest("[data-kf-howto-close]")) {
      closeHowtoModal();
      return;
    }

    if (event.target.closest("[data-kf-trophy]")) {
      openTrophyModal();
      return;
    }

    if (event.target.closest("[data-kf-trophy-close]")) {
      closeTrophyModal();
      return;
    }
  });

  document.addEventListener("keydown", (event) => {
    trapDialogFocus(event);
    if (event.key !== "Escape") return;
    if (!els.howtoModal.hidden) closeHowtoModal();
    else if (!els.trophyModal.hidden) closeTrophyModal();
    else if (!els.modal.hidden) closeGameModal();
  });

  els.resumeContinue?.addEventListener("click", resumeGame);
  els.continueButton?.addEventListener("click", resumeGame);
  els.teamToggle?.addEventListener("click", () => {
    setTeamCollapsed(!els.teamPanel.classList.contains("is-collapsed"));
  });
  els.trophySearch?.addEventListener("input", () => {
    trophyState = { ...trophyState, search: els.trophySearch.value };
    refreshTrophyView();
  });
  els.trophyFilter?.addEventListener("change", () => {
    trophyState = { ...trophyState, filter: els.trophyFilter.value };
    refreshTrophyView();
  });
  els.closeButtons.forEach((button) => button.addEventListener("click", closeGameModal));
  els.newButtons.forEach((button) => button.addEventListener("click", startNewGame));
}

async function init() {
  bindEvents();
  await hydrateServerProgress();
  updateContinueButton();
}

init();
