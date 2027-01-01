/*
  Site développé par phomsay pour zaki.
  Contact Discord : @phomsay671.
  Dev web : phomsay. Admin : sauci.
  Recherche et édition : Zaki & B.
*/



(function initGallery() {
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initGallery, { once: true });
    return;
  }
  const grid = document.querySelector("[data-gallery-grid]");
  const count = document.querySelector("[data-gallery-count]");
  const empty = document.querySelector("[data-gallery-empty]");
  const search = document.querySelector("#gallery-search");
  const backToTop = document.querySelector(".back-to-top");
  const modal = document.querySelector("[data-gallery-modal]");
  const modalImage = document.querySelector("[data-gallery-modal-image]");
  const modalTitle = document.querySelector("[data-gallery-modal-title]");
  const modalProfile = document.querySelector("[data-gallery-modal-profile]");
  const modalCloseButtons = document.querySelectorAll("[data-gallery-close]");
  let lastFocusedElement = null;

  if (!grid) {
    return;
  }

  const previews = window.KROSMOZ.helpers.createImageLoader();
  const characterBase = "../personnages/";
  const categoryBase = {
    personnages: "../personnages/",
    regions: "../regions/",
    groupes: "../groupes/",
    affinites: "../media/"
  };
  const categoryLabels = {
    personnages: "personnage",
    regions: "region",
    groupes: "groupe",
    affinites: "affinité"
  };
  const extraCharacterImages = [
    {
      name: "Bellaphone",
      href: "../groupes/bellaphones",
      image: "../../assets/personnages/cartes/bellaphone.webp",
      download: "bellaphone.webp",
      search: "bellaphone personnage groupe bellaphones wakfu"
    },
    {
      name: "Jiva",
      href: "../personnages/jiva",
      image: "../../assets/personnages/cartes/jiva.webp",
      download: "jiva.webp",
      search: "jiva personnage ancienne carte gardien des mois bontarien"
    },
    {
      name: "Lance Originelle",
      href: "/pages/regions/archipel-valonia-biographie#lance-originelle",
      image: "../../assets/personnages/cartes/lance-originelle.webp",
      download: "lance-originelle.webp",
      search: "lance originelle personnage forgelance"
    }
  ];
  const duplicateImageAliases = {
    "jiva-banniere": "jiva",
    "jiva-carte-v2": "jiva",
    mica: "lotie",
    razeriane: "bellodana"
  };
  const cardsByIdentity = new Map();
  let requestedImage = new URLSearchParams(location.search).get("image");

  const normalize = (value) => window.KROSMOZ?.helpers?.normalizeSearch?.(value) ?? String(value || "");

  const fileNameToTitle = (value) => String(value || "")
    .replace(/\.(webp|png|jpe?g|svg)$/i, "")
    .replace(/[-_]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .toLocaleLowerCase("fr-FR")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());

  const icon = (type) => {
    if (type === "download") {
      return '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12"></path><path d="m7 10 5 5 5-5"></path><path d="M5 21h14"></path></svg>';
    }

    if (type === "view") {
      return '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6-10-6-10-6Z"></path><circle cx="12" cy="12" r="3"></circle></svg>';
    }

    return '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M7 17 17 7"></path><path d="M9 7h8v8"></path></svg>';
  };

  const openModal = (item) => {
    if (!modal || !modalImage || !modalTitle || !modalProfile) {
      return;
    }

    lastFocusedElement = document.activeElement;
    modalImage.src = item.image;
    modalImage.alt = "Image de " + item.name;
    modalTitle.textContent = item.name;
    modalProfile.href = item.href;
    modalProfile.setAttribute("aria-label", "Ouvrir la fiche de " + item.name);
    modal.hidden = false;
    document.body.classList.add("is-gallery-modal-open");

    const closeButton = modal.querySelector(".gallery-modal-close");
    if (closeButton) {
      closeButton.focus();
    }
  };

  const closeModal = () => {
    if (!modal || modal.hidden) {
      return;
    }

    modal.hidden = true;
    document.body.classList.remove("is-gallery-modal-open");
    if (modalImage) {
      modalImage.removeAttribute("src");
      modalImage.alt = "";
    }

    if (lastFocusedElement && typeof lastFocusedElement.focus === "function") {
      lastFocusedElement.focus();
    }
  };

  const mapManifest = (items) => items
    .filter((item) => item && item.name && item.href && (item.path || item.image))
    .map((item) => {
      const category = item.category || "personnages";
      const imagePath = item.path || ("assets/personnages/" + item.image);
      const imageFile = imagePath.split(/[?#]/)[0].split("/").pop();
      const slug = item.slug || imageFile.replace(/\.(webp|png|jpe?g)$/i, "");
      const href = item.href.includes("/") ? item.href : (categoryBase[category] || characterBase) + item.href;

      return {
        name: item.name,
        category,
        href,
        image: imagePath.startsWith("../") ? imagePath : "../../" + imagePath,
        download: item.download || imageFile,
        search: normalize(item.name + " " + slug + " " + (categoryLabels[category] || category))
      };
    });

  const normalizeGalleryPath = (value) => {
    if (!value) {
      return "";
    }

    return value.split(/[?#]/)[0].replace(/^(?:\.\.\/)+/, "").replace(/^\/+/, "");
  };

  const getImageIdentity = (item) => {
    const imagePath = normalizeGalleryPath(item.image || item.path || "")
      .split("?")[0]
      .toLocaleLowerCase("fr-FR");
    const fileName = imagePath.split("/").pop() || "";
    const slug = fileName
      .replace(/\.(webp|png|jpe?g|svg)$/i, "")
      .replace(/-carte-v\d+$/i, "")
      .replace(/-banniere$/i, "");

    return duplicateImageAliases[slug] || slug || normalize(item.name);
  };

  const sortByName = (a, b) => a.name.localeCompare(b.name, "fr", { sensitivity: "base" });

  const affinityImages = portraits => portraits.map((portrait) => {
    const fileName = normalizeGalleryPath(portrait.image).split("/").pop();
    const slug = fileName.replace(/\.(webp|png|jpe?g|svg)$/i, "");
    const name = fileNameToTitle(portrait.name);
    return {
      name,
      category: "affinites",
      href: `arbre-affinites?personnage=${encodeURIComponent(name)}`,
      image: portrait.image,
      download: fileName,
      search: normalize(`${name} ${slug} ${categoryLabels.affinites} arbre affinites`)
    };
  }).sort(sortByName);

  const characterImages = cards => cards
    .filter(card => normalizeGalleryPath(card.image).startsWith("assets/personnages/cartes/"))
    .map((card) => {
      const fileName = normalizeGalleryPath(card.image).split("/").pop();
      const slug = fileName.replace(/\.(webp|png|jpe?g)$/i, "");
      const meta = [card.keywords, card.classLabel, card.groups.join("||"), card.universeLabel]
        .filter(Boolean).join(" ");
      return {
        name: card.name,
        category: "personnages",
        href: characterBase + card.href,
        image: card.image,
        download: fileName,
        search: normalize(`${card.name} ${slug} ${categoryLabels.personnages} ${meta}`)
      };
    }).sort(sortByName);

  const downloadImage = (item) => {
    fetch(item.image)
      .then((response) => {
        if (!response.ok) {
          throw new Error("Image introuvable");
        }

        return response.blob();
      })
      .then((blob) => {
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = item.download;
        document.body.append(link);
        link.click();
        link.remove();
        URL.revokeObjectURL(url);
      })
      .catch(() => {
        window.location.href = item.image;
      });
  };

  const createCard = (item) => {
    const card = document.createElement("article");
    card.className = "gallery-card";
    card.dataset.search = item.search;

    const media = document.createElement("button");
    media.className = "gallery-card-media";
    media.type = "button";
    media.setAttribute("aria-label", "Afficher l'image de " + item.name);
    media.addEventListener("click", () => openModal(item));

    const image = document.createElement("img");
    image.alt = "Image de " + item.name;
    image.decoding = "async";
    image.addEventListener("error", () => {
      card.remove();
      syncVisibility();
    }, { once: true });

    previews.load(image, item.image, cardsByIdentity.size < 5);
    media.append(image);

    const download = document.createElement("a");
    download.className = "gallery-download";
    download.href = item.image;
    download.download = item.download;
    download.title = "Télécharger l'image";
    download.setAttribute("aria-label", "Télécharger l'image de " + item.name);
    download.innerHTML = icon("download");
    download.addEventListener("click", (event) => {
      event.preventDefault();
      event.stopPropagation();
      downloadImage(item);
    });

    card.append(media, download);

    return card;
  };

  const syncVisibility = () => {
    const query = normalize(search ? search.value : "");
    // Accepter aussi « d Ogrest » et « l Ézarélé » sans modifier les noms ni les ancres.
    const joined = query.replace(/\b([dl]) (?=[a-z])/g, "$1");
    const cards = Array.from(grid.querySelectorAll(".gallery-card"));
    let visible = 0;

    cards.forEach((card) => {
      const matches = !query || card.dataset.search.includes(query)
        || (joined !== query && card.dataset.search.includes(joined));
      card.hidden = !matches;
      card.classList.remove("is-gallery-row-four");
      if (matches) {
        const positionInCycle = visible % 9;
        if (positionInCycle >= 5) {
          card.classList.add("is-gallery-row-four");
        }

        visible += 1;
      }
    });

    if (count) {
      count.textContent = String(visible);
    }

    if (empty) {
      empty.hidden = visible !== 0;
    }

  };

  const render = (items, replace = true) => {
    if (replace) {
      previews.clear();
      cardsByIdentity.clear();
    }

    const fragment = document.createDocumentFragment();
    let selectedItem;
    items.forEach((item) => {
      const key = getImageIdentity(item);
      if (requestedImage && normalizeGalleryPath(item.image) === normalizeGalleryPath(requestedImage)) {
        selectedItem = item;
      }
      if (!cardsByIdentity.has(key)) {
        const card = createCard(item);
        cardsByIdentity.set(key, card);
        fragment.append(card);
      }
    });

    if (replace) {
      grid.replaceChildren(fragment);
    } else {
      grid.append(fragment);
    }
    syncVisibility();
    if (selectedItem) {
      requestedImage = null;
      const card = cardsByIdentity.get(getImageIdentity(selectedItem));
      card.scrollIntoView({ block: "center", behavior: "instant" });
      card.querySelector(".gallery-card-media").focus({ preventScroll: true });
      openModal(selectedItem);
    }
  };

  const manifest = window.KROSMOZ_GALLERY_IMAGES;
  const initial = Array.isArray(manifest) ? mapManifest(manifest) : [];
  render([...initial, ...extraCharacterImages.map(item => ({ ...item, search: normalize(item.search) }))]);

  window.KROSMOZ.helpers.loadCharacterIndex()
    .then(({ relatedCharacters, affinityPortraits }) => {
      render([...characterImages(relatedCharacters), ...affinityImages(affinityPortraits)], false);
    })
    .catch(() => {
      // Si l'index est indisponible, les images du manifeste restent accessibles.
      if (!grid.children.length && empty) {
        empty.hidden = false;
        empty.textContent = "La galerie n'a pas pu être chargée.";
      }
    });

  if (search) {
    search.addEventListener("input", syncVisibility);
  }

  modalCloseButtons.forEach((button) => {
    button.addEventListener("click", closeModal);
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      closeModal();
    }
  });

  const syncBackToTop = () => {
    if (backToTop) {
      backToTop.classList.toggle("is-visible", window.scrollY > 520);
    }
  };

  if (backToTop) {
    window.addEventListener("scroll", syncBackToTop, { passive: true });
    window.addEventListener("load", syncBackToTop);
    backToTop.addEventListener("click", () => {
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
    syncBackToTop();
  }
}());
