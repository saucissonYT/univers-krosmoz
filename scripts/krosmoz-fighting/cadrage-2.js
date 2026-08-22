import { KF_COMBATANTS } from "../../data/krosmoz-fighting/combatants.js";
import { KF_LOCATIONS } from "../../data/krosmoz-fighting/locations.js";

const categories = {
  combatants: KF_COMBATANTS.map((item) => ({ ...item, category: "combatants" })),
  locations: KF_LOCATIONS.map((item) => ({ ...item, category: "locations" }))
};

// Gabarits rectangulaires pour les affiches VS et de combat.
// Chaque gabarit correspond à un dossier de destination dans assets-fighter.
const GABARITS = [
  { id: "vs-16x9", label: "VS 16:9", w: 1600, h: 900 },
  { id: "vs-3x2", label: "VS 3:2", w: 1500, h: 1000 },
  { id: "combat-4x3", label: "Combat 4:3", w: 1440, h: 1080 },
  { id: "combat-1x1", label: "Combat 1:1", w: 1200, h: 1200 },
  { id: "affiche-2x3", label: "Affiche 2:3", w: 1080, h: 1620 }
];

const els = {
  items: document.querySelector("[data-kf-items]"),
  canvas: document.querySelector("[data-kf-canvas]"),
  name: document.querySelector("[data-kf-current-name]"),
  path: document.querySelector("[data-kf-current-path]"),
  zoom: document.querySelector("[data-kf-zoom]"),
  x: document.querySelector("[data-kf-x]"),
  y: document.querySelector("[data-kf-y]"),
  reset: document.querySelector("[data-kf-reset]"),
  save: document.querySelector("[data-kf-save]"),
  status: document.querySelector("[data-kf-status]"),
  tabs: document.querySelectorAll("[data-kf-category]"),
  gabarits: document.querySelectorAll("[data-kf-gabarit]")
};

const ctx = els.canvas.getContext("2d");
const state = {
  category: "combatants",
  gabarit: GABARITS[0],
  item: null,
  image: null,
  zoom: 1,
  x: 0,
  y: 0,
  dragging: false,
  dragStartX: 0,
  dragStartY: 0,
  dragBaseX: 0,
  dragBaseY: 0
};

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function fighterPath(item) {
  return `/assets/jeux/assets-fighter/${item.category}/${item.id}.webp`;
}

function setStatus(message) {
  els.status.textContent = message;
}

function syncRangeInputs() {
  els.zoom.value = String(state.zoom);
  els.x.value = String(Math.round(state.x));
  els.y.value = String(Math.round(state.y));
}

function applyGabarit() {
  els.canvas.width = state.gabarit.w;
  els.canvas.height = state.gabarit.h;
  els.canvas.style.aspectRatio = `${state.gabarit.w} / ${state.gabarit.h}`;
  els.gabarits.forEach((button) => {
    button.classList.toggle("is-active", button.dataset.kfGabarit === state.gabarit.id);
  });
  els.path.textContent = `/assets/jeux/assets-fighter/${state.gabarit.id}/${state.item?.id ?? "..."}.webp`;
  draw();
}

function renderList() {
  els.items.innerHTML = categories[state.category].map((item) => `
    <button class="kf-crop-item ${state.item?.id === item.id ? "is-active" : ""}" type="button" data-kf-id="${escapeHtml(item.id)}">
      <img src="${escapeHtml(fighterPath(item))}" onerror="this.onerror=null;this.src='${escapeHtml(item.image)}'" alt="">
      <strong>${escapeHtml(item.name)}</strong>
    </button>
  `).join("");
}

function draw() {
  const w = els.canvas.width;
  const h = els.canvas.height;
  ctx.clearRect(0, 0, w, h);

  // Fond sombre + damier discret pour visualiser le cadre.
  ctx.fillStyle = "#080a10";
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = "rgba(255, 255, 255, 0.03)";
  const cell = 28;
  for (let y = 0; y < h; y += cell) {
    for (let x = 0; x < w; x += cell) {
      if ((Math.floor(x / cell) + Math.floor(y / cell)) % 2 === 0) ctx.fillRect(x, y, cell, cell);
    }
  }

  if (state.image) {
    const fit = Math.max(w / state.image.naturalWidth, h / state.image.naturalHeight);
    const width = state.image.naturalWidth * fit * state.zoom;
    const height = state.image.naturalHeight * fit * state.zoom;
    const x = (w - width) / 2 + state.x;
    const y = (h - height) / 2 + state.y;
    ctx.drawImage(state.image, x, y, width, height);
  }

  // Cadre doré.
  ctx.lineWidth = 6;
  ctx.strokeStyle = "#d7b56c";
  ctx.strokeRect(3, 3, w - 6, h - 6);
}

function loadImage(src) {
  return new Promise((resolveImage, reject) => {
    const image = new Image();
    image.onload = () => resolveImage(image);
    image.onerror = reject;
    image.src = src;
  });
}

async function selectItem(item) {
  state.item = item;
  state.zoom = 1;
  state.x = 0;
  state.y = 0;
  state.dragging = false;
  syncRangeInputs();
  els.name.textContent = item.name;
  els.path.textContent = `/assets/jeux/assets-fighter/${state.gabarit.id}/${item.id}.webp`;
  setStatus("");
  renderList();

  try {
    state.image = await loadImage(item.image);
    draw();
  } catch {
    state.image = null;
    draw();
    setStatus("Impossible de charger l'image source.");
  }
}

async function saveCurrent() {
  if (!state.item) return;
  setStatus("Enregistrement...");
  const image = els.canvas.toDataURL("image/webp", 0.92);
  const response = await fetch("/api/krosmoz-fighting-asset", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ category: state.gabarit.id, id: state.item.id, image })
  });
  const payload = await response.json().catch(() => null);
  if (!response.ok || !payload?.ok) {
    setStatus(payload?.message || "Erreur pendant l'enregistrement.");
    return;
  }
  setStatus(`Enregistré : ${payload.path}`);
  renderList();
}

function bindEvents() {
  els.tabs.forEach((button) => {
    button.addEventListener("click", () => {
      state.category = button.dataset.kfCategory;
      els.tabs.forEach((tab) => tab.classList.toggle("is-active", tab === button));
      selectItem(categories[state.category][0]);
    });
  });

  els.gabarits.forEach((button) => {
    button.addEventListener("click", () => {
      state.gabarit = GABARITS.find((g) => g.id === button.dataset.kfGabarit) || GABARITS[0];
      applyGabarit();
    });
  });

  els.items.addEventListener("click", (event) => {
    const button = event.target.closest("[data-kf-id]");
    if (!button) return;
    const item = categories[state.category].find((candidate) => candidate.id === button.dataset.kfId);
    if (item) selectItem(item);
  });

  for (const input of [els.zoom, els.x, els.y]) {
    input.addEventListener("input", () => {
      state.zoom = Number(els.zoom.value);
      state.x = Number(els.x.value);
      state.y = Number(els.y.value);
      draw();
    });
  }

  els.canvas.addEventListener("pointerdown", (event) => {
    if (!state.image) return;
    els.canvas.setPointerCapture(event.pointerId);
    state.dragging = true;
    state.dragStartX = event.clientX;
    state.dragStartY = event.clientY;
    state.dragBaseX = state.x;
    state.dragBaseY = state.y;
  });

  els.canvas.addEventListener("pointermove", (event) => {
    if (!state.dragging) return;
    const scale = els.canvas.width / els.canvas.getBoundingClientRect().width;
    state.x = Math.max(Number(els.x.min), Math.min(Number(els.x.max), state.dragBaseX + (event.clientX - state.dragStartX) * scale));
    state.y = Math.max(Number(els.y.min), Math.min(Number(els.y.max), state.dragBaseY + (event.clientY - state.dragStartY) * scale));
    syncRangeInputs();
    draw();
  });

  els.canvas.addEventListener("pointerup", (event) => {
    state.dragging = false;
    els.canvas.releasePointerCapture(event.pointerId);
  });

  els.canvas.addEventListener("pointercancel", () => {
    state.dragging = false;
  });

  els.reset.addEventListener("click", () => selectItem(state.item));
  els.save.addEventListener("click", saveCurrent);
}

applyGabarit();
bindEvents();
selectItem(categories.combatants[0]);
