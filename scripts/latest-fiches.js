(function () {
  const FALLBACK_IMAGE = "/assets/logo-krosmoz.webp";
  const LANDSCAPE_CATEGORIES = new Set(["region", "artefact", "chronologie", "histoire", "media", "jeu", "lexique", "almanax", "groupe"]);

  const clampLimit = (value) => {
    const parsed = Number.parseInt(value, 10);
    if (!Number.isFinite(parsed)) return 5;
    return Math.min(12, Math.max(1, parsed));
  };

  const createCard = (item, options = {}) => {
    const { featured = false } = options;
    const link = document.createElement("a");
    link.className = `uk-card${featured ? " uk-card--featured" : ""}`;
    link.href = item.url || "#";
    link.setAttribute("aria-label", `${item.title} — ${item.categoryLabel || "Nouveauté"}`);
    link.style.setProperty("--focus-y", LANDSCAPE_CATEGORIES.has(item.category) ? "50%" : "15%");

    const visual = document.createElement("span");
    visual.className = "uk-card__visual";
    const image = document.createElement("img");
    const variants = window.KROSMOZ_CARD_IMAGES?.[item.image];
    image.alt = "";
    image.loading = "lazy";
    image.decoding = "async";
    if (variants?.length) {
      image.srcset = variants.map((variant) => `${variant.src} ${variant.width}w`).join(", ");
      image.sizes = featured ? "(max-width: 720px) 100vw, 50vw" : "(max-width: 720px) 50vw, 25vw";
      image.src = variants[0].src;
      image.width = variants[0].width;
      image.height = variants[0].height;
    } else {
      image.src = item.image || FALLBACK_IMAGE;
    }
    visual.append(image);

    const body = document.createElement("span");
    body.className = "uk-card__body";

    const type = document.createElement("span");
    type.className = "uk-card__type";
    type.textContent = String(item.categoryLabel || "Nouveauté").toUpperCase();

    const name = document.createElement("h3");
    name.textContent = item.title || "";

    body.append(type, name);
    link.append(visual, body);
    return link;
  };

  const mountLatestFiches = (root, fiches) => {
    root.removeAttribute("aria-busy");
    const section = root.closest(".uk-new");
    const items = fiches
      .slice()
      .sort((a, b) => String(b.addedAt || "").localeCompare(String(a.addedAt || "")))
      .slice(0, clampLimit(root.dataset.limit));

    if (!items.length) {
      root.hidden = true;
      if (section) section.hidden = true;
      return;
    }

    const [featured, ...rest] = items;
    const smallGrid = document.createElement("div");
    smallGrid.className = "uk-trends__small-grid";
    rest.slice(0, 4).forEach((item) => smallGrid.append(createCard(item)));

    const nodes = [smallGrid];
    if (featured) {
      nodes.push(createCard(featured, { featured: true }));
    }

    root.replaceChildren(...nodes);
    root.hidden = false;
    if (section) section.hidden = false;
  };

  const init = async () => {
    const roots = [...document.querySelectorAll("[data-latest-fiches]")];
    if (!roots.length) return;
    roots.forEach((root) => root.setAttribute("aria-busy", "true"));
    try {
      const response = await fetch("/api/latest-fiches", { signal: AbortSignal.timeout(8000) });
      if (!response.ok) throw new Error("Nouveautés indisponibles");
      const data = await response.json();
      if (!Array.isArray(data.items)) throw new Error("Liste de nouveautés invalide");
      roots.forEach((root) => mountLatestFiches(root, data.items));
    } catch {
      // Ne pas présenter une ancienne liste manuelle comme les dernières publications.
      roots.forEach((root) => mountLatestFiches(root, []));
    }
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
}());
