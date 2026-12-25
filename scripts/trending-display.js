/*
  Rendu client des tendances.
  Deux variantes :
    - par défaut : showcase .trend-* (page /tendances)
    - data-trending-variant="home" : bloc .uk-trends (accueil, carte vedette + mini-grille)

  Attributs optionnels :
    data-limit="..."      Nombre de contenus.
    data-category="..."   Filtrer sur une catégorie (ex. "personnage").
*/
(function () {
  const FALLBACK_IMAGE = "/assets/logo-krosmoz.webp";
  const SHIELD_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2l7 2.5V11c0 4.6-2.9 8.1-7 9.5C7.9 19.1 5 15.6 5 11V4.5L12 2z"/></svg>';
  const LANDSCAPE_CATEGORIES = new Set(["region", "artefact", "chronologie", "histoire", "media", "jeu", "lexique", "almanax"]);

  const clampLimit = (value) => {
    const parsed = Number.parseInt(value, 10);
    if (!Number.isFinite(parsed)) return 5;
    return Math.min(20, Math.max(1, parsed));
  };

  const loadTrending = async ({ limit = 5, category = "" } = {}) => {
    const url = new URL("/api/trending", window.location.origin);
    url.searchParams.set("limit", String(limit));
    if (category) {
      url.searchParams.set("category", category);
    }

    const response = await window.fetch(url, { headers: { accept: "application/json" } });
    if (!response.ok) {
      throw new Error(`Tendances indisponibles (${response.status})`);
    }

    const data = await response.json();
    return data.items || [];
  };

  const createShield = (className) => {
    const shield = document.createElement("span");
    shield.className = className;
    shield.setAttribute("aria-hidden", "true");
    shield.innerHTML = SHIELD_SVG;
    return shield;
  };

  /* ------------------------------------------------------------ */
  /*  Variante showcase (.trend-*) - page /tendances.              */
  /* ------------------------------------------------------------ */

  const createCard = (item, featured) => {
    const link = document.createElement("a");
    link.className = featured ? "trend-card trend-card--featured" : "trend-card";
    link.href = item.url || "#";
    link.setAttribute("aria-label", `${item.title} - ${item.categoryLabel || ""}`);

    const media = document.createElement("span");
    media.className = "trend-card-media";

    const image = document.createElement("img");
    image.src = item.image || FALLBACK_IMAGE;
    image.alt = "";
    image.loading = "lazy";
    image.decoding = "async";
    image.addEventListener("error", () => {
      if (image.src !== FALLBACK_IMAGE) {
        image.src = FALLBACK_IMAGE;
      }
    }, { once: true });
    media.append(image);

    const shade = document.createElement("span");
    shade.className = "trend-card-shade";
    shade.setAttribute("aria-hidden", "true");

    const copy = document.createElement("span");
    copy.className = "trend-card-copy";

    const kicker = document.createElement("span");
    kicker.className = "trend-card-kicker";
    kicker.textContent = String(item.categoryLabel || "").toUpperCase();

    const name = document.createElement("strong");
    name.textContent = item.title || "";

    copy.append(createShield("trend-card-shield"), kicker, name);
    link.append(media, shade, copy);
    return link;
  };

  const mountShowcaseTrending = async (root, limit, category) => {
    let items = [];
    try {
      items = await loadTrending({ limit, category });
    } catch {
      root.classList.add("is-empty");
      root.hidden = true;
      return;
    }

    if (!items.length) {
      root.classList.add("is-empty");
      root.hidden = true;
      return;
    }

    const [featured, ...rest] = items;
    const showcase = document.createElement("div");
    showcase.className = "trend-showcase";

    if (featured) {
      showcase.append(createCard(featured, true));
    }

    if (rest.length) {
      const miniGrid = document.createElement("div");
      miniGrid.className = "trend-mini-grid";
      rest.forEach((item) => miniGrid.append(createCard(item, false)));
      showcase.append(miniGrid);
    }

    root.replaceChildren(showcase);
    root.classList.remove("is-empty");
    root.hidden = false;
  };

  /* ------------------------------------------------------------ */
  /*  Variante accueil (.uk-*) - bloc "TENDANCES".                 */
  /* ------------------------------------------------------------ */

  const visuals = window.KROSMOZ?.helpers?.createImageLoader?.();
  const createUkCard = (item, options = {}) => {
    const { featured = false } = options;
    const link = document.createElement("a");
    link.className = `uk-card${featured ? " uk-card--featured" : ""}`;
    link.href = item.url || "#";
    link.setAttribute("aria-label", `${item.title} - ${item.categoryLabel || ""}`);
    link.style.setProperty("--focus-y", LANDSCAPE_CATEGORIES.has(item.category) ? "50%" : "15%");

    const visual = document.createElement("span");
    visual.className = "uk-card__visual";
    const image = document.createElement("img");
    image.alt = "";
    image.decoding = "async";
    image.addEventListener("error", () => { image.src = FALLBACK_IMAGE; }, { once: true });
    if (visuals) visuals.load(image, item.image || FALLBACK_IMAGE);
    else image.src = item.image || FALLBACK_IMAGE;
    visual.append(image);

    const body = document.createElement("span");
    body.className = "uk-card__body";

    const type = document.createElement("span");
    type.className = "uk-card__type";
    type.textContent = String(item.categoryLabel || "").toUpperCase();

    const name = document.createElement("h3");
    name.textContent = item.title || "";

    body.append(type, name);
    link.append(visual, body);
    return link;
  };

  const mountHomeTrending = async (root, limit) => {
    const section = root.closest(".uk-trends");
    let items = [];
    try {
      items = await loadTrending({ limit });
    } catch {
      root.classList.add("is-empty");
      if (section) section.hidden = true;
      return;
    }

    if (!items.length) {
      root.classList.add("is-empty");
      if (section) section.hidden = true;
      return;
    }

    const [featured, ...rest] = items;

    const smallGrid = document.createElement("div");
    smallGrid.className = "uk-trends__small-grid";
    rest.slice(0, 4).forEach((item) => smallGrid.append(createUkCard(item)));

    const nodes = [smallGrid];
    if (featured) {
      nodes.push(createUkCard(featured, { featured: true }));
    }

    root.replaceChildren(...nodes);
    root.classList.remove("is-empty");
    root.hidden = false;
    if (section) section.hidden = false;
  };

  /* ------------------------------------------------------------ */

  const mountTrending = (root) => {
    const limit = clampLimit(root.dataset.limit);
    const category = String(root.dataset.category || "").trim().toLowerCase();

    if (root.dataset.trendingVariant === "home") {
      mountHomeTrending(root, limit);
      return;
    }

    mountShowcaseTrending(root, limit, category);
  };

  const init = () => {
    document.querySelectorAll("[data-trending]").forEach((root) => {
      mountTrending(root);
    });
  };

  window.KROSMOZ = window.KROSMOZ || {};
  window.KROSMOZ.trending = { loadTrending, mountTrending };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
}());
