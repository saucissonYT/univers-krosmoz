/*
  Site développé par phomsay pour zaki.
  Contact Discord : @phomsay671.
  Dev web : phomsay. Admin : sauci.
  Recherche et édition : Zaki & B.
*/

// Renseigné à la publication, y compris pour les chemins calculés par slug.
const AFFINITY_IMAGE_VERSION = "";
const AFFINITY_SECTIONS = Object.freeze({
  family: "Famille",
  couples: "Unions et couples",
  friends: "Amis et alliés",
  enemies: "Ennemis"
});

const AFFINITY_CONTEXT = {
  "DIEU ECAFLIP": {
    text: "La lignée présente les enfants identifiés. Domino et Cendre Mystigrize sont documentées dans les quêtes de DOFUS. Yakusha est le fils d’Écaflip et d’Elish Colahs dans le récit de WAKFU Raiders.",
    sources: [
      ["Les Chroniques d’Écaron", "https://www.allskreen.com/webtoon/series/118"],
      ["Dialogue de Domino dans DOFUS", "https://api.dofusdb.fr/i18n/616542"],
      ["Dialogue de Kérubim sur Cendre Mystigrize dans DOFUS", "https://api.dofusdb.fr/i18n/485825"],
      ["Devblog Ankama sur Yakusha, archivé", "https://web.archive.org/web/20151011050937/http://www.wakfu.com/fr/mmorpg/actualites/devblog/billets/443668-wakfu-raiders-yakusha"],
      ["Récit illustré d’Ankama sur Yakusha", "https://staticns.ankama.com/downloads/wakfu/wakfu_raiders_en.pdf#page=2"]
    ]
  },
  "GRAND DRAGON": {
    text: "Le Grand Dragon engendre les Dragons Primordiaux des mondes du Krosmoz. L’arbre présente les six du Monde des Douze et Rotalström, l’un des Primordiaux du Nécromonde.",
    sources: [
      ["Bonus d’Ankama Animations", "https://www.youtube.com/watch?v=gFc6ZuvnvTk&t=77s"],
      ["Notice officielle de Toross", "https://www.ankama-shop.com/en/wakfu-miniobles/4531-wakfu-miniobles-stuffed-tofu-toross.html"]
    ]
  }
};

document.addEventListener("DOMContentLoaded", () => {
  const host = document.querySelector(".affinities-svg-host");
  const select = document.querySelector("#affinity-character-select");
  const reset = document.querySelector(".affinities-reset");
  const details = document.querySelector(".affinity-details");

  if (!host || !select || !reset) {
    return;
  }

  setupAffinityCharacterDropdown(select);

  function initializeLoadedSvg(svg) {
    if (!svg) {
      return;
    }

    appendSupplementalAffinityNodes(svg);
    repairAffinityPortraits(svg);
    straightenAffinityLinks(svg);
    setupSvgTokenHover(host, svg);
    renderFamilyTitles(host, svg);
    renderHoverLabels(host, svg, svg.viewBox.baseVal);
    syncAffinityOverlaySize(host, svg);
    requestAnimationFrame(() => syncAffinityOverlaySize(host, svg));
    window.addEventListener("resize", () => syncAffinityOverlaySize(host, svg), { passive: true });
    setupStaticLabelHover(host);
    setupAffinityTree(svg, select, reset, details);
    setupAffinityEditor(host, svg);
  }

  const inlineSvg = host.querySelector("svg");
  if (inlineSvg) {
    host.classList.remove("is-loading", "is-fallback");
    initializeLoadedSvg(inlineSvg);
    setupStaticLabelHover(host);
    return;
  }

  const source = host.dataset.src;
  if (!source) {
    host.classList.remove("is-loading");
    host.classList.add("is-fallback");
    setupStaticLabelHover(host);
    return;
  }

  setupFallbackAffinityDetails(host, select, reset, details);

  const loadSource = getSvgLoadSource(source);

  if (window.location.protocol === "file:") {
    loadSvgThroughObject(loadSource)
      .then((svg) => {
        host.classList.remove("is-loading", "is-fallback");
        host.innerHTML = "";
        host.append(svg);
        initializeLoadedSvg(svg);
      })
      .catch(() => {
        host.classList.remove("is-loading");
        host.classList.add("is-fallback");
      });
    setupStaticLabelHover(host);
    return;
  }

  fetch(source)
    .then((response) => {
      if (!response.ok) {
        throw new Error("SVG unavailable");
      }
      return response.text();
    })
    .then((svgText) => {
      host.classList.remove("is-loading", "is-fallback");
      host.innerHTML = svgText;
      const svg = host.querySelector("svg");
      if (!svg) {
        return;
      }

      initializeLoadedSvg(svg);
    })
    .catch(() => loadSvgThroughObject(loadSource)
      .then((svg) => {
        host.classList.remove("is-loading", "is-fallback");
        host.innerHTML = "";
        host.append(svg);
        initializeLoadedSvg(svg);
      })
      .catch(() => {
        host.classList.remove("is-loading");
        host.classList.add("is-fallback");
      }));

  setupStaticLabelHover(host);
});

function getSvgLoadSource(source) {
  if (window.location.protocol !== "file:") {
    return source;
  }

  return source.split("?")[0];
}

function loadSvgThroughObject(source) {
  return new Promise((resolve, reject) => {
    const object = document.createElement("object");
    const timeout = window.setTimeout(() => {
      object.remove();
      reject(new Error("SVG object timeout"));
    }, 3500);

    object.type = "image/svg+xml";
    object.data = source;
    object.setAttribute("aria-hidden", "true");
    object.style.position = "absolute";
    object.style.width = "1px";
    object.style.height = "1px";
    object.style.opacity = "0";
    object.style.pointerEvents = "none";

    object.addEventListener("load", () => {
      window.clearTimeout(timeout);
      try {
        const svg = object.contentDocument?.documentElement;
        if (!svg || svg.tagName.toLowerCase() !== "svg") {
          throw new Error("SVG object unavailable");
        }
        const importedSvg = document.importNode(svg, true);
        object.remove();
        resolve(importedSvg);
      } catch (error) {
        object.remove();
        reject(error);
      }
    }, { once: true });

    object.addEventListener("error", () => {
      window.clearTimeout(timeout);
      object.remove();
      reject(new Error("SVG object unavailable"));
    }, { once: true });

    document.body.append(object);
  });
}

const AFFINITY_NODE_INDEX = new Map();
const AFFINITY_MISC_TITLE = "Autres personnages du Krosmoz";
const ELIOTROPE_FAMILY = ["OROPO", "ATONE", "BOUILLON", "DESPERIA", "RIPULSE", "SIDAIRE"];
const ECAFLIP_LINEAGE = [
  ["KÉRUBIM CRÉPIN", "Fils"], ["ATCHAM CRÉPIN", "Fils"], ["USH GALESH", "Fils"], ["ÉCARON", "Fils"],
  ["DOMINO", "Fille"], ["CENDRE MYSTIGRIZE", "Fille"], ["YAKUSHA", "Fils dans WAKFU Raiders"]
];
const PRIMORDIAL_DRAGONS = ["AERAFAL", "AGUABRIAL", "DARDONDAKAL", "GROUGALORASALAR", "IGNEMIKHAL", "TERRAKOURIAL"];
const DESKTOP_TITLE_POSITIONS = new Map([
  [getAffinityLookupKey("ÉLIATROPES"), { x: 626.124, y: 427.657 }],
  [getAffinityLookupKey("DRAGONS PRIMORDIAUX"), { x: 1339.312, y: 430.625 }],
  [getAffinityLookupKey("FRATRIE DES OUBLIÉS"), { x: 653.437, y: 3034.592 }],
  [getAffinityLookupKey("SHERAN SHARM"), { x: 1360.687, y: 3035.783 }]
]);

const AFFINITY_SECTION_ADDITIONS = [
  { name: "Orbin", links: [["Nimoda"], ["Yrehn"]], x: 885, y: 5562.238 },
  { name: "Ozie", links: [["Agard"]], x: 1530, y: 4065 },
  { name: "Juvence Jurgen", links: [["Bakara Jurgen"], ["Jahash Jurgen"]], x: 430, y: 4065 },
  { name: "Reine Sheran Sharm", links: [["Roi Sheran Sharm", "couples"], ["Amalia Sheran Sharm"], ["Armant Sheran Sharm"]], x: 1431, y: 3315 },
  { name: "Cabotine", links: [["Goultard"]], x: 1191.333, y: 1540, role: "Mère de Goultard" },
  { name: "Cornu Mollu", links: [["Dieu Iop"]], x: 1515, y: 1540, repeat: true, role: "Fils du Dieu Iop et de Lacrima" },
  { name: "Atcham Crépin", links: [["Joris Jurgen"]], x: 1110, y: 4950, repeat: true, role: "Élevé par Joris après sa réincarnation" },
  { name: "Grand Dragon", links: [["Rotalström"]], x: 1650, y: 5405, repeat: true, role: "Père de Rotalström" }
];

const AFFINITY_LEGACY_FAMILIES = [
  {
    section: "sheran-sharm",
    center: [1350, 3315],
    paths: ["sheran-amalia-armant", "sheran-osamodas-aurora", "sheran-armant-aurora"],
    moves: [
      ["Roi Sheran Sharm", 1190, 3155], ["Roi Osamodas", 1655, 3155],
      ["Amalia Sheran Sharm", 1280, 3315], ["Armant Sheran Sharm", 1475, 3315], ["Aurora", 1655, 3315]
    ],
    additions: [
      ["Reine Sheran Sharm", 1365, 3155, "Mère d’Amalia et d’Armant"],
      ["Yugo", 1105, 3315, "Époux d’Amalia"]
    ],
    links: [
      ["Roi Sheran Sharm", "Reine Sheran Sharm", "couples"],
      ["Roi Sheran Sharm", "Amalia Sheran Sharm"], ["Roi Sheran Sharm", "Armant Sheran Sharm"],
      ["Reine Sheran Sharm", "Amalia Sheran Sharm"], ["Reine Sheran Sharm", "Armant Sheran Sharm"],
      ["Roi Osamodas", "Aurora"], ["Yugo", "Amalia Sheran Sharm", "couples"],
      ["Armant Sheran Sharm", "Aurora", "couples"]
    ]
  },
  {
    section: "famille-jurgen",
    center: [600, 4000],
    paths: ["jurgen-bakara-jahash", "jurgen-jahash-julith-joris"],
    moves: [["Bakara Jurgen", 430, 4000], ["Jahash Jurgen", 600, 4000], ["Julith Abigor", 770, 4000], ["Joris Jurgen", 685, 4165]],
    additions: [["Juvence Jurgen", 515, 3845, "Père de Bakara et de Jahash"]],
    links: [
      ["Juvence Jurgen", "Bakara Jurgen"], ["Juvence Jurgen", "Jahash Jurgen"],
      ["Jahash Jurgen", "Julith Abigor", "couples"], ["Jahash Jurgen", "Joris Jurgen"], ["Julith Abigor", "Joris Jurgen"]
    ]
  },
  {
    section: "lance-dur",
    center: [1350, 4000],
    paths: ["lancedur-agard"],
    links: [["Lance Dur", "Belladone", "couples"], ["Lance Dur", "Agard"], ["Belladone", "Agard"]]
  },
  {
    section: "lignee-percedal",
    center: [1350, 1750],
    paths: ["iop-percedal-children"],
    links: [
      ["Évangélyne", "Tristepin de Percedal", "couples"],
      ["Évangélyne", "Elely de Percedal"], ["Évangélyne", "Flopin de Percedal"], ["Évangélyne", "Pin de Percedal"],
      ["Tristepin de Percedal", "Elely de Percedal"], ["Tristepin de Percedal", "Flopin de Percedal"], ["Tristepin de Percedal", "Pin de Percedal"]
    ]
  },
  {
    section: "foyer-alibert",
    center: [430, 5990],
    paths: ["relations-alibert-yugo"],
    moves: [["Alibert", 540, 5990], ["Yugo", 690, 5990]],
    additions: [["Az", 390, 5990, "Tofu dont Alibert prend soin"]],
    links: [["Alibert", "Yugo"], ["Alibert", "Az", "friends"]]
  },
  {
    section: "naissance-cornu-mollu",
    center: [1350, 6050],
    paths: ["special-sadida-iop-cornu"],
    moves: [["Dieu Sadida", 1170, 5990], ["Dieu Iop", 1530, 5990], ["Cornu Mollu", 1440, 6160]],
    additions: [["Lacrima", 1350, 5990, "Mère de Cornu Mollu"]],
    links: [["Dieu Sadida", "Lacrima"], ["Lacrima", "Cornu Mollu"], ["Dieu Iop", "Cornu Mollu"]]
  }
];

const AFFINITY_GROUP_LAYOUTS = [
  {
    title: "Famille Colxen",
    rows: [["Nox", "Galanthe"], ["Quartz", "Aiguille", "Pulsar"]],
    links: [["Nox", "Galanthe", "couples"], ["Nox", "Quartz"], ["Nox", "Aiguille"], ["Galanthe", "Aiguille"], ["Galanthe", "Pulsar"]]
  },
  {
    title: "Famille Smisse",
    rows: [["Kouto Smisse"], ["Remington Smisse", "Grany Smisse"]],
    links: [["Kouto Smisse", "Remington Smisse"], ["Kouto Smisse", "Grany Smisse"]]
  },
  {
    title: "Chevaliers Tourmenteurs",
    rows: [
      ["Comte Saverne"],
      ["Chevalier Ténèbres", "Chevalier Flamme", "Chevalier Goutte", "Chevalier Nuage", "Chevalier Feuille"],
      ["Babalu", "Issering", "Lysse"]
    ],
    links: [
      ["Comte Saverne", "Chevalier Ténèbres"], ["Comte Saverne", "Chevalier Flamme"],
      ["Comte Saverne", "Chevalier Goutte"], ["Comte Saverne", "Chevalier Nuage"],
      ["Comte Saverne", "Chevalier Feuille"], ["Issering", "Chevalier Ténèbres"], ["Issering", "Chevalier Flamme"],
      ["Issering", "Chevalier Goutte"], ["Issering", "Chevalier Nuage"], ["Issering", "Chevalier Feuille"],
      ["Issering", "Babalu"], ["Issering", "Lysse", "couples"]
    ]
  },
  {
    title: "Les Bellaphones",
    rows: [["Tiama"], ["Eresh", "Utu", "Guira", "Ninma", "Elil"]],
    links: [
      ["Tiama", "Eresh"], ["Tiama", "Utu"], ["Tiama", "Guira"], ["Tiama", "Ninma"], ["Tiama", "Elil"],
      ["Eresh", "Utu"], ["Ninma", "Elil"]
    ]
  },
  {
    title: "Poupées de Sadida",
    rows: [
      ["Dathura", "Maminala", "Lophapharo", "Bellodana", "Pepavara"],
      ["Dieu Sadida"],
      ["Yôpo", "Ladysally", "Ibago", "Lacrima", "Razériane"]
    ],
    links: [
      ["Dieu Sadida", "Dathura"], ["Dieu Sadida", "Maminala"], ["Dieu Sadida", "Lophapharo"],
      ["Dieu Sadida", "Bellodana"], ["Dieu Sadida", "Pepavara"], ["Dieu Sadida", "Yôpo"],
      ["Dieu Sadida", "Ladysally"], ["Dieu Sadida", "Ibago"], ["Dieu Sadida", "Lacrima"], ["Dieu Sadida", "Razériane"]
    ]
  },
  {
    title: "Lignées draconiques",
    rows: [["Grand Dragon"], ["Thanatena", "Prysmaradoth"], ["Rathrosk", "Draconiros", "Spiritia"]],
    links: [["Grand Dragon", "Thanatena"], ["Grand Dragon", "Prysmaradoth"], ["Thanatena", "Rathrosk"], ["Prysmaradoth", "Draconiros"], ["Prysmaradoth", "Spiritia"]]
  },
  {
    title: "Welsh & Shedar",
    rows: [["Mama Coquillette", "Cannelle", "Zabelle Sheran Sharm", "Asalar"], ["Mou", "Welsh", "Béchamel", "Shedar"]],
    links: [
      ["Mama Coquillette", "Welsh"], ["Cannelle", "Zabelle Sheran Sharm"], ["Zabelle Sheran Sharm", "Shedar"],
      ["Welsh", "Mou", "friends"], ["Welsh", "Béchamel", "friends"], ["Zabelle Sheran Sharm", "Asalar", "friends"]
    ]
  },
  {
    title: "Ogrest",
    rows: [["Otomaï", "Ogrest", "Dathura", "Malec"], ["Larentia", "Lupa", "Pili"]],
    links: [["Ogrest", "Dathura", "couples"], ["Larentia", "Lupa"]]
  },
  {
    title: "Sheran Sharm de Bonta",
    rows: [["Balbosus Sheran Sharm"], ["Clustus Sheran Sharm", "Groukakoss"]],
    links: [["Balbosus Sheran Sharm", "Clustus Sheran Sharm"], ["Clustus Sheran Sharm", "Groukakoss", "couples"]]
  },
  {
    title: "Tangomango",
    rows: [["Encre Noire"], ["Élaine"]],
    links: [["Encre Noire", "Élaine"]]
  },
  {
    title: "Nomekop",
    rows: [["Nomekop", "Anemia", "Rokko"]],
    links: [["Nomekop", "Anemia", "couples"], ["Anemia", "Rokko"]]
  },
  {
    title: "Brumen Tinctorias",
    rows: [["Feruor Mithridate", "Brumen Tinctorias", "Sacha"], ["Rish Claymore"]],
    links: [["Brumen Tinctorias", "Feruor Mithridate", "friends"], ["Brumen Tinctorias", "Sacha", "couples"], ["Brumen Tinctorias", "Rish Claymore", "enemies"]]
  },
  {
    title: "Cire Momore",
    rows: [["Éphèdre", "Gustav Bauer"], ["Lysmée", "Cire Momore"]],
    links: [["Éphèdre", "Lysmée"], ["Lysmée", "Gustav Bauer", "couples"], ["Cire Momore", "Gustav Bauer", "enemies"]]
  },
  {
    title: "Lignée de Crocabulia",
    rows: [["Crocabulia", "Grougalorasalar"], ["Crocoburio"]],
    links: [["Crocabulia", "Crocoburio"], ["Grougalorasalar", "Crocoburio"]]
  },
  {
    title: "Branche de Terrakourial",
    rows: [["Terrakourial", "Dieu Osamodas"], ["Tylezia"], ["Tyzerion"]],
    links: [["Terrakourial", "Tylezia"], ["Dieu Osamodas", "Tylezia"], ["Tylezia", "Tyzerion"]]
  },
  {
    title: "Lignée de Sram",
    rows: [["Dieu Sram"], ["Toxine", "Gein", "Reine des Voleurs"]],
    links: [["Dieu Sram", "Toxine"], ["Dieu Sram", "Gein"], ["Dieu Sram", "Reine des Voleurs"]]
  },
  {
    title: "Famille de Mériana",
    rows: [["Dieu Énutrof"], ["Mériana", "Bethel Akarna"]],
    links: [["Dieu Énutrof", "Mériana"], ["Mériana", "Bethel Akarna", "couples"]]
  },
  {
    title: "Amayiro et Dike Tarak",
    rows: [["Amayiro", "Dike Tarak"]],
    links: [["Amayiro", "Dike Tarak"]]
  },
  {
    title: "Famille Frizz",
    rows: [["Missiz Frizz", "Victor Frizz"]],
    links: [["Missiz Frizz", "Victor Frizz", "couples"]]
  },
  {
    title: "Vicks et Alizé",
    rows: [["Vicks Vapoloume", "Alizé"]],
    links: [["Vicks Vapoloume", "Alizé", "couples"]]
  },
  {
    title: "Famille Stroud",
    rows: [["Moumoune Stroud"], ["Ruel Stroud", "Arpagone"]],
    links: [["Moumoune Stroud", "Ruel Stroud"], ["Ruel Stroud", "Arpagone", "couples"]]
  },
  {
    title: "La légende de Bolgrot",
    rows: [["Rykke Errel", "Helséphine"], ["Bolgrot"]],
    links: [["Rykke Errel", "Helséphine", "couples"], ["Rykke Errel", "Bolgrot", "enemies"], ["Bolgrot", "Helséphine", "enemies"]]
  },
  {
    title: "La quête d’Arty",
    rows: [["Crail", "Arty", "Many"], ["Dodge", "Lily", "Ejipe", "Vil Smisse"]],
    links: [
      ["Arty", "Crail"], ["Arty", "Many", "enemies"], ["Arty", "Dodge", "friends"],
      ["Arty", "Lily", "friends"], ["Arty", "Ejipe", "friends"], ["Arty", "Vil Smisse", "friends"]
    ]
  },
  {
    title: "Dofus Arena",
    rows: [["Midi", "Minuit"], ["Pym Eoliath", "Wendy"]],
    links: [["Midi", "Minuit", "couples"], ["Pym Eoliath", "Wendy", "friends"], ["Minuit", "Pym Eoliath", "enemies"], ["Minuit", "Wendy", "enemies"]]
  },
  {
    title: "Bordégann et Alia",
    rows: [["Bordégann", "Alia"]],
    links: [["Bordégann", "Alia", "couples"]]
  },
  {
    title: "Brouce et Kassiopée",
    rows: [["Brouce Boulgoure", "Kassiopée Baine"]],
    links: [["Brouce Boulgoure", "Kassiopée Baine", "couples"]]
  },
  {
    title: "Jhessica et Prosperus",
    rows: [["Dame Jhessica", "Prosperus Elementor"]],
    links: [["Dame Jhessica", "Prosperus Elementor", "couples"]]
  },
  {
    title: "Poo et Kali",
    rows: [["Déesse Pandawa", "Déesse Sacrieur"], ["Poo", "Kali"]],
    links: [["Déesse Pandawa", "Poo"], ["Déesse Sacrieur", "Kali"], ["Poo", "Kali", "couples"]]
  },
  {
    title: "Famille Éliotrope",
    rows: [ELIOTROPE_FAMILY],
    links: ELIOTROPE_FAMILY.slice(1).map((name, index) => [ELIOTROPE_FAMILY[index], name])
  }
];

function setupSvgTokenHover(host, svg) {
  const tooltip = document.createElement("div");
  tooltip.className = "affinity-svg-hover-tooltip";
  tooltip.setAttribute("aria-hidden", "true");
  host.append(tooltip);

  function moveTooltip(event) {
    const box = host.getBoundingClientRect();
    tooltip.style.left = `${event.clientX - box.left}px`;
    tooltip.style.top = `${event.clientY - box.top}px`;
  }

  function showTooltip(group, event) {
    const name = group.dataset.affinityName || group.dataset.editorName || "";
    const role = group.dataset.affinityRole || "";
    if (!name) return;
    const subtitle = getAffinityPortraitCaption(name, role);
    tooltip.innerHTML = `<strong>${escapeHtml(name)}</strong>${subtitle ? `<span>${escapeHtml(subtitle)}</span>` : ""}`;
    tooltip.classList.add("is-visible");
    moveTooltip(event);
  }

  function hideTooltip(group) {
    group?.classList.remove("is-hovered");
    tooltip.classList.remove("is-visible");
  }

  getCharacterGroups(svg).forEach((group, index) => {
    const texts = getCharacterTexts(group);
    const name = cleanLabel(texts[0]?.textContent || `Jeton ${index + 1}`);
    const role = cleanDisplayLabel(cleanLabel(texts[1]?.textContent || ""), 11);
    group.classList.add("affinity-token");
    group.dataset.affinityName = name;
    group.dataset.affinityRole = role;
    group.setAttribute("tabindex", "0");
    const subtitle = getAffinityPortraitCaption(name, role);
    group.setAttribute("aria-label", subtitle ? `${name}, ${subtitle}` : name);

    let title = group.querySelector(":scope > title");
    if (!title) {
      title = document.createElementNS("http://www.w3.org/2000/svg", "title");
      group.insertBefore(title, group.firstChild);
    }
    title.textContent = subtitle ? `${name} - ${subtitle}` : name;

    group.addEventListener("mouseenter", (event) => {
      group.classList.add("is-hovered");
      showTooltip(group, event);
    });
    group.addEventListener("mousemove", moveTooltip);
    group.addEventListener("mouseleave", () => hideTooltip(group));
    group.addEventListener("focus", (event) => {
      group.classList.add("is-hovered");
      showTooltip(group, event);
    });
    group.addEventListener("blur", () => hideTooltip(group));
  });
}

function setupStaticLabelHover(host) {
  const hotspots = Array.from(host.querySelectorAll(".affinity-hotspot"));
  const labels = Array.from(host.querySelectorAll(".affinity-person-name-html, .affinity-person-class-html"));

  function setVisible(index, visible) {
    host
      .querySelectorAll(`.affinity-tooltip[data-label-index="${index}"]`)
      .forEach((tooltip) => tooltip.classList.toggle("is-visible", visible));
  }

  hotspots.forEach((hotspot) => {
    const index = hotspot.dataset.labelIndex;
    hotspot.addEventListener("mouseenter", () => setVisible(index, true));
    hotspot.addEventListener("mouseleave", () => setVisible(index, false));
    hotspot.addEventListener("focus", () => setVisible(index, true));
    hotspot.addEventListener("blur", () => setVisible(index, false));
  });
}

function setupAffinityEditor(host, svg) {
  const params = new URLSearchParams(window.location.search);
  if (!params.has("edit") || document.querySelector(".affinity-editor-panel")) {
    return;
  }

  const overlay = host.querySelector(".affinity-title-overlay");
  const titles = Array.from(host.querySelectorAll(".affinity-family-title-html"));
  const viewBox = svg.viewBox.baseVal;
  if (!overlay || !titles.length || !viewBox.width || !viewBox.height) {
    return;
  }

  document.body.classList.add("affinity-editor-active");
  svg.classList.add("affinity-editor-svg");

  const panel = document.createElement("aside");
  panel.className = "affinity-editor-panel";
  panel.innerHTML = `
    <div class="affinity-editor-row">
      <strong>Édition titres</strong>
      <button type="button" data-editor-copy>Copier</button>
    </div>
    <p data-editor-current>Déplace un bandeau de titre.</p>
    <textarea readonly spellcheck="false"></textarea>
  `;
  document.body.append(panel);

  const output = panel.querySelector("textarea");
  const current = panel.querySelector("[data-editor-current]");
  const copy = panel.querySelector("[data-editor-copy]");
  let selected = null;
  let drag = null;

  function getTitleName(title) {
    return cleanLabel(title.textContent || "");
  }

  function titleToData(title, index) {
    const left = parseFloat(title.style.left || "0");
    const top = parseFloat(title.style.top || "0");
    return {
      index: index + 1,
      name: getTitleName(title),
      x: Number(formatPathNumber(viewBox.x + (left / 100) * viewBox.width)),
      y: Number(formatPathNumber(viewBox.y + (top / 100) * viewBox.height))
    };
  }

  function refreshOutput() {
    output.value = JSON.stringify({ titles: titles.map(titleToData) }, null, 2);
    if (selected) {
      current.textContent = `Sélection : ${getTitleName(selected)}`;
    }
  }

  function selectTitle(title) {
    selected?.classList.remove("is-editor-selected");
    selected = title;
    selected.classList.add("is-editor-selected");
    refreshOutput();
  }

  function moveTitle(event) {
    if (!drag) {
      return;
    }

    const box = overlay.getBoundingClientRect();
    const x = Math.max(0, Math.min(box.width, event.clientX - box.left - drag.offsetX));
    const y = Math.max(0, Math.min(box.height, event.clientY - box.top - drag.offsetY));
    drag.title.style.left = `${(x / box.width) * 100}%`;
    drag.title.style.top = `${(y / box.height) * 100}%`;
    refreshOutput();
  }

  titles.forEach((title, index) => {
    title.dataset.editorIndex = String(index + 1);
    title.dataset.editorName = getTitleName(title);
    title.addEventListener("pointerdown", (event) => {
      event.preventDefault();
      selectTitle(title);
      const box = overlay.getBoundingClientRect();
      const anchorX = (parseFloat(title.style.left || "0") / 100) * box.width;
      const anchorY = (parseFloat(title.style.top || "0") / 100) * box.height;
      drag = {
        title,
        offsetX: event.clientX - box.left - anchorX,
        offsetY: event.clientY - box.top - anchorY
      };
      title.setPointerCapture?.(event.pointerId);
    });
  });

  window.addEventListener("pointermove", moveTitle);
  window.addEventListener("pointerup", () => {
    drag = null;
  });

  copy?.addEventListener("click", async () => {
    output.select();
    try {
      await navigator.clipboard.writeText(output.value);
    } catch (_error) {
      document.execCommand("copy");
    }
    current.textContent = "Positions copiées.";
  });

  refreshOutput();
}

function renderFamilyTitles(host, svg) {
  if (host.querySelector(".affinity-title-overlay")) {
    return;
  }

  const viewBox = svg.viewBox.baseVal;
  if (!viewBox.width || !viewBox.height) {
    return;
  }

  const overlay = document.createElement("div");
  overlay.className = "affinity-title-overlay";
  overlay.setAttribute("aria-hidden", "true");

  Array.from(svg.querySelectorAll(".affinity-family-title")).forEach((title) => {
    const label = cleanLabel(title.textContent || "");
    if (!label) {
      return;
    }

    const titlePosition = DESKTOP_TITLE_POSITIONS.get(getAffinityLookupKey(label));
    const titleX = titlePosition?.x ?? Number(title.getAttribute("x"));
    const titleY = titlePosition?.y ?? Number(title.getAttribute("y"));
    const xPercent = toViewBoxPercent(titleX, viewBox.x, viewBox.width);
    const item = document.createElement("span");
    item.className = "affinity-family-title-html";
    item.classList.add(getFamilyTitleSide(xPercent));
    if (title.classList.contains("is-affinity-section-title")) {
      item.classList.add("is-affinity-section-title");
    }
    const labelText = document.createElement("span");
    labelText.className = "affinity-family-title-text";
    labelText.textContent = label;
    item.append(labelText);
    item.style.left = `${xPercent}%`;
    item.style.top = `${toViewBoxPercent(titleY, viewBox.y, viewBox.height)}%`;
    item.style.color = title.getAttribute("fill") || "#c9a84c";
    overlay.append(item);
    title.classList.add("is-svg-hidden");
  });

  host.append(overlay);
  renderPersonLabels(host, svg, viewBox);
}

function getFamilyTitleSide(xPercent) {
  if (xPercent < 45) {
    return "is-left-column";
  }

  if (xPercent > 55) {
    return "is-right-column";
  }

  return "is-center-column";
}

function toViewBoxPercent(value, offset, size) {
  return ((value - offset) / size) * 100;
}

function syncAffinityOverlaySize(host, svg) {
  const box = svg.getBoundingClientRect();
  const width = `${box.width}px`;
  const height = `${box.height}px`;

  host
    .querySelectorAll(".affinity-title-overlay, .affinity-person-overlay, .affinity-hotspot-overlay, .affinity-tooltip-overlay")
    .forEach((overlay) => {
      overlay.style.width = width;
      overlay.style.height = height;
    });
}

function renderPersonLabels(host, svg, viewBox) {
  const overlay = document.createElement("div");
  overlay.className = "affinity-person-overlay";
  overlay.setAttribute("aria-hidden", "true");

  Array.from(svg.querySelectorAll("g"))
    .filter((group) => getCharacterTexts(group).length > 0)
    .flatMap((group) => Array.from(group.querySelectorAll("text")))
    .forEach((text) => {
    const size = Number(text.getAttribute("font-size") || 0);
    const label = cleanDisplayLabel(cleanLabel(text.textContent || ""), size);
    if (!label || (size !== 16 && size !== 11)) {
      return;
    }

    const item = document.createElement("span");
    item.className = size === 16 ? "affinity-person-name-html" : "affinity-person-class-html";
    item.textContent = label;
    item.style.left = `${toViewBoxPercent(Number(text.getAttribute("x")), viewBox.x, viewBox.width)}%`;
    item.style.top = `${toViewBoxPercent(Number(text.getAttribute("y")), viewBox.y, viewBox.height)}%`;
    item.style.color = text.getAttribute("fill") || "#f6f2e7";
    overlay.append(item);
  });

  host.append(overlay);
}

function renderHoverLabels(host, svg, viewBox) {
  if (host.querySelector(".affinity-hotspot-overlay") || !viewBox.width || !viewBox.height) {
    return;
  }

  const hotspotOverlay = document.createElement("div");
  hotspotOverlay.className = "affinity-hotspot-overlay";
  hotspotOverlay.setAttribute("aria-hidden", "true");

  const tooltipOverlay = document.createElement("div");
  tooltipOverlay.className = "affinity-tooltip-overlay";
  tooltipOverlay.setAttribute("aria-hidden", "true");

  getCharacterGroups(svg).forEach((group, index) => {
    const circle = getAffinityNodeCircle(group);
    const texts = getCharacterTexts(group);
    const name = cleanLabel(texts[0]?.textContent || "");
    const role = getAffinityPortraitCaption(name, cleanDisplayLabel(cleanLabel(texts[1]?.textContent || ""), 11));
    const cx = Number(circle?.getAttribute("cx") || 0);
    const cy = Number(circle?.getAttribute("cy") || 0);
    const r = Number(circle?.getAttribute("r") || 48);

    if (!name || !cx || !cy) {
      return;
    }

    const hotspot = document.createElement("span");
    hotspot.className = "affinity-hotspot";
    hotspot.dataset.labelIndex = String(index);
    hotspot.dataset.affinityName = name;
    hotspot.tabIndex = 0;
    hotspot.style.left = `${toViewBoxPercent(cx, viewBox.x, viewBox.width)}%`;
    const top = `${toViewBoxPercent(cy, viewBox.y, viewBox.height)}%`;
    hotspot.style.top = top;
    hotspot.style.width = `${((r * 2.55) / viewBox.width) * 100}%`;
    hotspot.style.height = `${((r * 2.55) / viewBox.height) * 100}%`;
    hotspotOverlay.append(hotspot);

    const tooltip = document.createElement("span");
    tooltip.className = "affinity-tooltip";
    tooltip.dataset.labelIndex = String(index);
    tooltip.dataset.affinityName = name;
    tooltip.style.left = `${toViewBoxPercent(cx, viewBox.x, viewBox.width)}%`;
    tooltip.style.top = top;

    const tooltipName = document.createElement("span");
    tooltipName.className = "affinity-tooltip-name";
    tooltipName.textContent = name;
    tooltip.append(tooltipName);

    if (role) {
      const tooltipClass = document.createElement("span");
      tooltipClass.className = "affinity-tooltip-class";
      tooltipClass.textContent = role;
      tooltip.append(tooltipClass);
    }

    tooltipOverlay.append(tooltip);
  });

  host.append(hotspotOverlay, tooltipOverlay);
}

function getCharacterGroups(svg) {
  return Array.from(svg.querySelectorAll("g")).filter((group) => getAffinityNodeCircle(group) && getCharacterTexts(group).length > 0);
}

function getSupplementalAffinityNames(existingNames) {
  const existing = new Set(existingNames.map(getAffinityLookupKey));
  const names = [];
  for (const sections of AFFINITY_RELATIONS.values()) {
    for (const entries of Object.values(sections)) {
      for (const { names: linkedNames } of entries) {
        for (const name of linkedNames) {
          const key = getAffinityLookupKey(name);
          if (!existing.has(key)) {
            existing.add(key);
            names.push(name);
          }
        }
      }
    }
  }
  return names.sort((left, right) => left.localeCompare(right, "fr"));
}

function appendSupplementalAffinityNodes(svg) {
  const originalGroups = getCharacterGroups(svg);
  const names = getSupplementalAffinityNames(originalGroups.map((group) => getCharacterTexts(group)[0].textContent));
  const viewBox = svg.viewBox.baseVal;
  const legacyTitle = Array.from(svg.querySelectorAll(".affinity-family-title:not(.is-affinity-section-title)"))
    .find((title) => getAffinityLookupKey(title.textContent) === getAffinityLookupKey(AFFINITY_MISC_TITLE));
  if ((!names.length && !legacyTitle) || !viewBox.width || !viewBox.height) {
    return;
  }

  const legacyTitleY = Number(legacyTitle?.getAttribute("y") ?? Infinity);
  const movableGroups = new Map();
  const moveLater = (group) => {
    const name = cleanLabel(getCharacterTexts(group)[0].textContent);
    movableGroups.set(getAffinityLookupKey(name), group);
    names.push(name);
  };
  let originalBottom = viewBox.y;
  for (const group of originalGroups) {
    const circle = getAffinityNodeCircle(group);
    const y = Number(circle.getAttribute("cy"));
    if (y > legacyTitleY) {
      moveLater(group);
    } else {
      originalBottom = Math.max(originalBottom, y + Number(circle.getAttribute("r")) + 12);
    }
  }
  legacyTitle?.remove();

  const oldEliotropePath = svg.querySelector('[data-layout-id="fratrie-row-one"]');
  if (oldEliotropePath) {
    const [oropo, ...brothers] = ELIOTROPE_FAMILY.map((name) => findClosestAffinityGroup(originalGroups, name, 600, 3155));
    if (oropo && brothers.every(Boolean)) {
      oldEliotropePath.remove();
      const chief = moveAffinityPortrait(svg, oropo, 600, 3155, "fratrie-des-oublies");
      const echo = findClosestAffinityGroup(originalGroups, "Dame Écho", 250, 3315);
      if (echo) {
        const partner = moveAffinityPortrait(svg, echo, 770, 3155, "fratrie-des-oublies");
        appendAffinitySectionLink(svg, chief, partner, "couples");
      }
      brothers.forEach(moveLater);
    }
  }

  const oldStroudPath = svg.querySelector('[data-layout-id="relations-ruel-moumoune"]');
  if (oldStroudPath) {
    const stroud = ["Ruel Stroud", "Moumoune Stroud"].map((name) => findClosestAffinityGroup(originalGroups, name, 770, 5990));
    if (stroud.every(Boolean)) {
      oldStroudPath.remove();
      stroud.forEach(moveLater);
    }
  }

  const remaining = new Set(names.map(getAffinityLookupKey));
  const placePortrait = (name, x, y, section, role) => {
    const group = movableGroups.get(getAffinityLookupKey(name));
    return group ? moveAffinityPortrait(svg, group, x, y, section) : appendAffinityPortrait(svg, name, x, y, section, role);
  };
  refreshLegacyAffinityLineages(svg, originalGroups, placePortrait, remaining);
  refreshLegacyAffinityFamilies(svg, originalGroups, placePortrait, remaining);

  AFFINITY_SECTION_ADDITIONS.forEach(({ name, links, x, y, repeat, role }) => {
    const anchors = links.flatMap(([anchor, type = "family"]) => {
      const group = findClosestAffinityGroup(originalGroups, anchor, x, y);
      return group ? [{ from: getAffinityGroupPosition(group), type }] : [];
    });
    if (!anchors.length || (!repeat && !remaining.delete(getAffinityLookupKey(name)))) {
      return;
    }
    const node = placePortrait(name, x, y, "existing", role);
    anchors.forEach(({ from, type }) => appendAffinitySectionLink(svg, from, node, type));
  });

  const rowHeight = 156;
  const portraitOffset = 105;
  const sectionGap = 160;
  let titleY = (originalBottom > viewBox.y ? originalBottom : viewBox.y + viewBox.height) + sectionGap;
  const layouts = AFFINITY_GROUP_LAYOUTS.filter(({ rows }) => rows.flat().some((name) => remaining.has(getAffinityLookupKey(name))));
  for (let i = 0; i < layouts.length; i += 2) {
    const pair = layouts.slice(i, i + 2);
    pair.forEach(({ title, rows, links }, column) => {
      const centerX = viewBox.x + viewBox.width * (pair.length === 1 ? 0.5 : 0.3 + 0.4 * column);
      appendAffinitySectionTitle(svg, title, centerX, titleY);
      const members = new Map();
      rows.forEach((row, rowIndex) => {
        row.forEach((name, columnIndex) => {
          const key = getAffinityLookupKey(name);
          const x = centerX + (columnIndex - (row.length - 1) / 2) * 150;
          const y = titleY + portraitOffset + rowIndex * rowHeight;
          members.set(key, placePortrait(name, x, y, slugify(title)));
          remaining.delete(key);
        });
      });
      links.forEach(([from, to, type = "family"]) => {
        const entries = getAffinityRelations(from, [])[type];
        const target = getAffinityLookupKey(to);
        if (entries.some(({ names }) => names.some((name) => getAffinityLookupKey(name) === target))) {
          appendAffinitySectionLink(svg, members.get(getAffinityLookupKey(from)), members.get(target), type);
        }
      });
    });
    const lastRow = Math.max(...pair.map(({ rows }) => rows.length)) - 1;
    titleY += portraitOffset + lastRow * rowHeight + 48 + sectionGap;
  }

  const otherNames = names
    .filter((name) => remaining.has(getAffinityLookupKey(name)))
    .sort((left, right) => left.localeCompare(right, "fr"));
  if (otherNames.length) {
    const columns = 9;
    const centerX = viewBox.x + viewBox.width / 2;
    const columnWidth = viewBox.width * 0.82 / columns;
    appendAffinitySectionTitle(svg, AFFINITY_MISC_TITLE, centerX, titleY);
    otherNames.forEach((name, index) => {
      const rowIndex = Math.floor(index / columns);
      const rowSize = Math.min(columns, otherNames.length - rowIndex * columns);
      const x = centerX + (index % columns - (rowSize - 1) / 2) * columnWidth;
      const y = titleY + portraitOffset + rowIndex * rowHeight;
      placePortrait(name, x, y, "autres");
    });
    titleY += Math.ceil(otherNames.length / columns) * rowHeight + 64;
  }

  const height = titleY - viewBox.y;
  svg.setAttribute("viewBox", `${viewBox.x} ${viewBox.y} ${viewBox.width} ${height}`);
  svg.setAttribute("height", height);
}

function getAffinityGroupPosition(group) {
  const circle = getAffinityNodeCircle(group);
  return {
    id: group.querySelector('clipPath[id^="clip-"]')?.id,
    x: Number(circle.getAttribute("cx")),
    y: Number(circle.getAttribute("cy"))
  };
}

function findClosestAffinityGroup(groups, name, x, y) {
  const key = getAffinityLookupKey(name);
  let nearest;
  let distance = Infinity;
  for (const group of groups) {
    if (getAffinityLookupKey(getCharacterTexts(group)[0].textContent) === key) {
      const { x: cx, y: cy } = getAffinityGroupPosition(group);
      const candidateDistance = Math.hypot(cx - x, cy - y);
      if (candidateDistance < distance) {
        nearest = group;
        distance = candidateDistance;
      }
    }
  }
  return nearest;
}

function refreshLegacyAffinityFamilies(svg, groups, placePortrait, remaining) {
  for (const { section, center, paths, moves = [], additions = [], links } of AFFINITY_LEGACY_FAMILIES) {
    const previousPaths = paths.map((id) => svg.querySelector(`[data-layout-id="${id}"]`));
    if (!previousPaths.every(Boolean)) {
      continue;
    }

    const newPortraits = new Map(additions.map(([name, ...position]) => [name, position]));
    const destinations = new Map(moves.map(([name, x, y]) => [name, [x, y]]));
    const names = new Set(links.flatMap(([from, to]) => [from, to]));
    const originalPortraits = new Map([...names].filter((name) => !newPortraits.has(name))
      .map((name) => [name, findClosestAffinityGroup(groups, name, ...center)]));
    if ([...originalPortraits.values()].some((group) => !group)) {
      continue;
    }

    previousPaths.forEach((path) => path.remove());
    const positions = new Map();
    for (const [name, group] of originalPortraits) {
      const destination = destinations.get(name);
      const position = destination ? moveAffinityPortrait(svg, group, ...destination, section) : getAffinityGroupPosition(group);
      positions.set(name, position);
    }
    for (const [name, [x, y, role]] of newPortraits) {
      positions.set(name, placePortrait(name, x, y, section, role));
      remaining.delete(getAffinityLookupKey(name));
    }
    for (const [from, to, type = "family"] of links) {
      appendAffinitySectionLink(svg, positions.get(from), positions.get(to), type);
    }
  }
}

function refreshLegacyAffinityLineages(svg, groups, placePortrait, remaining) {
  function placeChildren(parent, children, y, section) {
    return children.map(([name, role], index) => {
      const x = parent.x + (index - (children.length - 1) / 2) * 140;
      const group = findClosestAffinityGroup(groups, name, x, y);
      const node = group ? moveAffinityPortrait(svg, group, x, y, section) : placePortrait(name, x, y, section, role);
      remaining.delete(getAffinityLookupKey(name));
      appendAffinitySectionLink(svg, parent, node, "family");
      return node;
    });
  }

  const ecaflipPath = svg.querySelector('[data-layout-id="ecaflip-children"]');
  const ecaflip = findClosestAffinityGroup(groups, "Dieu Écaflip", 600, 2453);
  if (ecaflipPath && ecaflip) {
    ecaflipPath.remove();
    const children = placeChildren(getAffinityGroupPosition(ecaflip), ECAFLIP_LINEAGE, 2655, "lignee-ecaflip");
    const yakusha = children[ECAFLIP_LINEAGE.findIndex(([name]) => name === "YAKUSHA")];
    const elish = placePortrait("Elish Colahs", 880, 2810, "lignee-ecaflip", "Mère de Yakusha dans WAKFU Raiders");
    remaining.delete(getAffinityLookupKey("Elish Colahs"));
    appendAffinitySectionLink(svg, elish, yakusha, "family");
  }

  const dragonsPath = svg.querySelector('[data-layout-id="dragons-top"]');
  if (dragonsPath && PRIMORDIAL_DRAGONS.every((name) => findClosestAffinityGroup(groups, name, 1390, 700))) {
    ["dragons-top", "dragons-second", "dragons-aerafal-grougalorasalar", "dragons-arty"].forEach((id) => {
      svg.querySelector(`[data-layout-id="${id}"]`)?.remove();
    });
    const grandDragon = placePortrait("Grand Dragon", 1390, 505, "dragons-primordiaux", "Père des Dragons Primordiaux");
    const dragons = placeChildren(grandDragon, PRIMORDIAL_DRAGONS.map((name) => [name]), 665, "dragons-primordiaux");
    const ignemikhal = dragons[PRIMORDIAL_DRAGONS.indexOf("IGNEMIKHAL")];
    const arty = findClosestAffinityGroup(groups, "Arty", 1390, 985);
    if (arty) {
      const incarnation = moveAffinityPortrait(svg, arty, ignemikhal.x, 835, "dragons-primordiaux");
      appendAffinitySectionLink(svg, ignemikhal, incarnation, "identity");
    }
  }

  const iopPath = svg.querySelector('[data-layout-id="iop-goultard-tristepin"]');
  const iop = findClosestAffinityGroup(groups, "Dieu Iop", 1350, 1540);
  const goultard = findClosestAffinityGroup(groups, "Goultard", 1191, 1683);
  const tristepin = findClosestAffinityGroup(groups, "Tristepin de Percedal", 1509, 1683);
  if (iopPath && iop && goultard && tristepin) {
    iopPath.remove();
    const father = getAffinityGroupPosition(iop);
    const role = getCharacterTexts(tristepin)[1];
    if (role) {
      role.textContent = "Réincarnation du Dieu Iop";
    }
    appendAffinitySectionLink(svg, father, getAffinityGroupPosition(goultard), "family");
    appendAffinitySectionLink(svg, father, getAffinityGroupPosition(tristepin), "identity");
  }

  const torossPath = svg.querySelector('[data-layout-id="necromonde-toross-rotalstrom"]');
  const toross = findClosestAffinityGroup(groups, "Toross Mordal", 1261, 5405);
  const rotalstrom = findClosestAffinityGroup(groups, "Rotalström", 1476, 5405);
  if (torossPath && toross && rotalstrom) {
    torossPath.remove();
    appendAffinitySectionLink(svg, getAffinityGroupPosition(toross), getAffinityGroupPosition(rotalstrom), "enemies");
  }
}

function moveAffinityPortrait(svg, group, x, y, section) {
  const circle = getAffinityNodeCircle(group);
  const dx = x - Number(circle.getAttribute("cx"));
  const dy = y - Number(circle.getAttribute("cy"));
  for (const element of group.children) {
    const tag = element.tagName.toLowerCase();
    if (tag === "circle" || tag === "text") {
      const horizontal = tag === "circle" ? "cx" : "x";
      const vertical = tag === "circle" ? "cy" : "y";
      element.setAttribute(horizontal, Number(element.getAttribute(horizontal)) + dx);
      element.setAttribute(vertical, Number(element.getAttribute(vertical)) + dy);
    }
  }
  group.classList.add("is-affinity-supplemental");
  group.setAttribute("data-affinity-section", section);
  svg.append(group);
  return { id: group.querySelector('clipPath[id^="clip-"]')?.id, x, y };
}

function appendAffinitySectionTitle(svg, name, x, y) {
  const title = document.createElementNS(svg.namespaceURI, "text");
  title.classList.add("affinity-family-title", "is-affinity-section-title");
  title.setAttribute("x", x);
  title.setAttribute("y", y);
  title.setAttribute("text-anchor", "middle");
  title.setAttribute("font-size", "38");
  title.textContent = `✦ ${name} ✦`;
  svg.append(title);
}

function appendAffinityPortrait(svg, name, x, y, section, role) {
  const namespace = svg.namespaceURI;
  const group = document.createElementNS(namespace, "g");
  const circle = document.createElementNS(namespace, "circle");
  circle.setAttribute("cx", x);
  circle.setAttribute("cy", y);
  circle.setAttribute("r", "48");
  circle.setAttribute("fill", "none");
  circle.setAttribute("stroke", "#c9a84c");
  circle.setAttribute("stroke-width", "3.5");

  const clipPath = document.createElementNS(namespace, "clipPath");
  const id = `clip-affinity-${section}-${slugify(name)}`;
  clipPath.id = id;
  const label = document.createElementNS(namespace, "text");
  label.setAttribute("font-size", "13");
  label.setAttribute("visibility", "hidden");
  label.textContent = name;
  const background = circle.cloneNode(false);
  background.setAttribute("fill", "#141222");
  background.removeAttribute("stroke");
  group.append(clipPath, background, circle, label);
  if (role) {
    const roleLabel = label.cloneNode(false);
    roleLabel.setAttribute("font-size", "9");
    roleLabel.textContent = role;
    group.append(roleLabel);
  }
  group.classList.add("is-affinity-supplemental");
  group.setAttribute("data-affinity-section", section);
  svg.append(group);
  return { id, x, y };
}

function appendAffinitySectionLink(svg, from, to, type) {
  if (!from?.id || !to?.id) {
    return;
  }

  const path = document.createElementNS(svg.namespaceURI, "path");
  const edge = 51;
  const direction = Math.sign(to.y - from.y);
  const horizontal = Math.abs(to.y - from.y) < 5;
  const side = Math.sign(to.x - from.x);
  const middleY = (from.y + to.y) / 2;
  const line = horizontal
    ? `M ${from.x + edge * side} ${from.y} L ${to.x - edge * side} ${to.y}`
    : `M ${from.x} ${from.y + edge * direction} V ${middleY} H ${to.x} V ${to.y - edge * direction}`;
  path.setAttribute("d", line);
  path.setAttribute("fill", "none");
  path.setAttribute("stroke", type === "identity" ? "var(--affinity-token-neutral)" : `var(--affinity-${type})`);
  if (type === "identity") {
    path.setAttribute("stroke-dasharray", "8 6");
  }
  path.setAttribute("stroke-width", "3.2");
  path.setAttribute("stroke-opacity", "0.75");
  path.setAttribute("stroke-linecap", "round");
  path.setAttribute("stroke-linejoin", "round");
  path.setAttribute("data-affinity-from", from.id);
  path.setAttribute("data-affinity-to", to.id);
  svg.append(path);
}

function getAffinityNodeCircle(group) {
  const circles = Array.from(group.children).filter((child) => child.tagName?.toLowerCase() === "circle");
  return circles[circles.length - 1] || null;
}

function getCharacterTexts(group) {
  return Array.from(group.querySelectorAll("text")).filter((text) => {
    const size = Number(text.getAttribute("font-size") || 0);
    return size === 16 || size === 11 || size === 13 || size === 9;
  });
}

function repairAffinityPortraits(svg) {
  const portraits = window.KROSMOZ.helpers.createImageLoader(loadAffinityPortrait);
  getCharacterGroups(svg).forEach((group) => {
    const texts = getCharacterTexts(group);
    const name = cleanLabel(texts[0]?.textContent || "");
    const roleText = texts[1];
    if (roleText) {
      roleText.textContent = cleanDisplayLabel(cleanLabel(roleText.textContent || ""), Number(roleText.getAttribute("font-size") || 0));
    }

    if (!name) {
      return;
    }

    const icon = getAffinityIconForName(name);
    const image = group.querySelector("image") ?? createSvgPortraitImage(group, name);
    if (!image) {
      return;
    }

    image.dataset.affinityName = name;
    alignSvgPortraitToCircle(group, image);
    portraits.load(image, icon);
  });
}

function alignSvgPortraitToCircle(group, image) {
  const circle = getAffinityNodeCircle(group);
  if (!circle || !image) {
    return;
  }

  const cx = Number(circle.getAttribute("cx") || 0);
  const cy = Number(circle.getAttribute("cy") || 0);
  const r = Number(circle.getAttribute("r") || 48);
  if (!cx || !cy || !r) {
    return;
  }

  group.querySelectorAll("clipPath circle").forEach((clipCircle) => {
    clipCircle.setAttribute("cx", formatPathNumber(cx));
    clipCircle.setAttribute("cy", formatPathNumber(cy));
    clipCircle.setAttribute("r", formatPathNumber(r));
  });

  const clipPath = ensureSvgPortraitClipPath(group, image, cx, cy, r);
  if (clipPath?.id) {
    image.setAttribute("clip-path", `url(#${clipPath.id})`);
  }

  image.setAttribute("x", formatPathNumber(cx - r));
  image.setAttribute("y", formatPathNumber(cy - r));
  image.setAttribute("width", formatPathNumber(r * 2));
  image.setAttribute("height", formatPathNumber(r * 2));
  image.setAttribute("preserveAspectRatio", "xMidYMid slice");
}

function ensureSvgPortraitClipPath(group, image, cx, cy, r) {
  let clipPath = null;
  const clipId = image.getAttribute("clip-path")?.match(/#([^)]+)/)?.[1];
  if (clipId) {
    clipPath = group.querySelector(`#${CSS.escape(clipId)}`);
  }

  if (!clipPath) {
    clipPath = document.createElementNS("http://www.w3.org/2000/svg", "clipPath");
    clipPath.id = clipId || `clip-${group.dataset.affinityId || Math.random().toString(36).slice(2)}`;
    group.insertBefore(clipPath, group.firstChild);
  }

  let clipCircle = clipPath.querySelector("circle");
  if (!clipCircle) {
    clipCircle = document.createElementNS("http://www.w3.org/2000/svg", "circle");
    clipPath.append(clipCircle);
  }

  clipCircle.setAttribute("cx", formatPathNumber(cx));
  clipCircle.setAttribute("cy", formatPathNumber(cy));
  clipCircle.setAttribute("r", formatPathNumber(r));
  return clipPath;
}

function createSvgPortraitImage(group, name) {
  const circles = Array.from(group.children).filter((child) => child.tagName?.toLowerCase() === "circle");
  const circle = circles[circles.length - 1] || null;
  if (!circle) {
    return null;
  }

  const cx = Number(circle.getAttribute("cx") || 0);
  const cy = Number(circle.getAttribute("cy") || 0);
  const r = Number(circle.getAttribute("r") || 48);
  const image = document.createElementNS("http://www.w3.org/2000/svg", "image");
  image.setAttribute("x", String(cx - r));
  image.setAttribute("y", String(cy - r));
  image.setAttribute("width", String(r * 2));
  image.setAttribute("height", String(r * 2));
  image.setAttribute("preserveAspectRatio", "xMidYMid slice");
  const clipPath = group.querySelector('clipPath[id^="clip-"]');
  if (clipPath?.id) {
    image.setAttribute("clip-path", `url(#${clipPath.id})`);
  }

  image.dataset.affinityName = name;
  group.insertBefore(image, circle);
  return image;
}

function setMissingPortrait(image, attribute = "src") {
  image.setAttribute(attribute, "../../assets/personnages/cartes/notfound.webp");
  if (attribute === "href") {
    image.removeAttributeNS("http://www.w3.org/1999/xlink", "href");
  }
}

// Les petits portraits et les emblèmes vectoriels peuvent être utilisés tels quels.
// Les cartes HD ont une vignette carrée générée par tools/generate-affinity-thumbnails.mjs.
function affinityThumbnail(source) {
  return source.replace(/^\.\.\/\.\.\/assets\/(?!affinites\/)(.+\.webp)(?=\?|$)/, "../../assets/affinites/miniatures/$1");
}

function loadAffinityPortrait(image, source, entry) {
  const attribute = image.localName === "image" ? "href" : "src";
  const pixels = (entry?.boundingClientRect.width || 0) * (window.devicePixelRatio || 1);
  const url = pixels > 192 ? source : affinityThumbnail(source);
  const original = () => {
    image.addEventListener("error", () => setMissingPortrait(image, attribute), { once: true });
    image.setAttribute(attribute, source);
  };
  if (url === source) return original();
  image.addEventListener("error", original, { once: true });
  image.setAttribute(attribute, url);
}

function setupAffinityTree(svg, select, reset, details) {
  svg.classList.add("affinity-map");
  select.dataset.affinityMode = "svg";
  resetSelectOptions(select);

  const nodes = getCharacterGroups(svg)
    .map((group, index) => {
      const clipPath = group.querySelector('clipPath[id^="clip-"]');
      const circle = getAffinityNodeCircle(group);
      const texts = getCharacterTexts(group);
      const name = cleanLabel(texts[0]?.textContent || `Personnage ${index + 1}`);
      const role = getAffinityPortraitCaption(name, cleanDisplayLabel(cleanLabel(texts[1]?.textContent || ""), 11));
      const id = clipPath?.id || `affinity-node-${index}-${slugify(name)}`;
      const icon = getAffinityIconForName(name);
      const center = {
        x: Number(circle?.getAttribute("cx") || 0),
        y: Number(circle?.getAttribute("cy") || 0)
      };

      group.classList.add("affinity-node");
      group.dataset.affinityId = id;
      group.dataset.affinityName = name;
      group.setAttribute("tabindex", "0");
      group.setAttribute("role", "button");
      group.setAttribute("aria-label", role ? `${name}, ${role}` : name);

      return { id, name, icon, group, center, links: new Set() };
    });

  nodes.forEach((node) => registerAffinityNode(node.name, node.id, node.icon));

  const nodeById = new Map(nodes.map((node) => [node.id, node]));
  const nodesByName = createNodesByName(nodes);
  const originalNodes = nodes.filter(({ group }) => !group.classList.contains("is-affinity-supplemental"));
  const links = Array.from(svg.querySelectorAll('path[fill="none"][stroke]'))
    .flatMap((path) => buildLinks(path, originalNodes))
    .filter(Boolean);

  links.forEach((link, index) => {
    link.path.classList.add("affinity-link");
    link.path.dataset.affinityLink = String(index);
    nodeById.get(link.from)?.links.add(link);
    nodeById.get(link.to)?.links.add(link);
  });

  const listedCharacters = new Set();
  nodes
    .slice()
    .sort((left, right) => left.name.localeCompare(right.name, "fr"))
    .forEach((node) => {
      const characterKey = getAffinityLookupKey(node.name);
      if (listedCharacters.has(characterKey)) {
        return;
      }
      listedCharacters.add(characterKey);
      const option = document.createElement("option");
      option.value = node.id;
      option.textContent = node.name;
      option.dataset.affinityName = node.name;
      option.dataset.affinityIcon = node.icon;
      select.append(option);
    });

  function selectNode(id, options = {}) {
    const selected = nodeById.get(id);
    if (!selected) {
      clearSelection();
      return;
    }

    const linkedNames = getLinkedNames(selected, nodeById);
    const relationTargets = getRelationTargets(selected.name, linkedNames, nodesByName);
    const related = new Set([selected.id]);
    selected.links.forEach((link) => {
      related.add(link.from);
      related.add(link.to);
    });
    relationTargets.forEach((target) => {
      target.nodes.forEach((node) => related.add(node.id));
    });

    svg.classList.add("has-selection");
    nodes.forEach((node) => {
      node.group.classList.toggle("is-active", node.id === selected.id);
      node.group.classList.toggle("is-related", related.has(node.id) && node.id !== selected.id);
      for (const type of Object.keys(AFFINITY_SECTIONS)) {
        node.group.classList.toggle(`is-relation-${type}`, isRelationNode(node, relationTargets, type));
      }
    });
    links.forEach((link) => {
      link.path.classList.toggle("is-active", link.from === selected.id || link.to === selected.id);
    });
    select.value = selected.id;
    syncAffinityCharacterDropdown(select);
    renderAffinityDetails(details, selected.name, linkedNames);
    if (options.scrollToDetails) {
      scrollAffinityDetailsIntoView(details);
    }
    if (options.scrollToNode) {
      requestAnimationFrame(() => scrollAffinityNodeIntoView(selected));
    }
  }

  function clearSelection() {
    svg.classList.remove("has-selection");
    nodes.forEach((node) => {
      node.group.classList.remove("is-active", "is-related", ...Object.keys(AFFINITY_SECTIONS).map((type) => `is-relation-${type}`));
    });
    links.forEach((link) => {
      link.path.classList.remove("is-active");
    });
    select.value = "";
    syncAffinityCharacterDropdown(select);
    clearAffinityDetails(details);
  }

  nodes.forEach((node) => {
    node.group.addEventListener("click", () => selectNode(node.id, { scrollToDetails: true }));
    node.group.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        selectNode(node.id, { scrollToDetails: true });
      }
    });
  });

  Array.from(document.querySelectorAll(".affinity-hotspot")).forEach((hotspot) => {
    const node = nodes[Number(hotspot.dataset.labelIndex)];
    if (!node) {
      return;
    }

    hotspot.addEventListener("click", () => selectNode(node.id, { scrollToDetails: true }));
    hotspot.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        selectNode(node.id, { scrollToDetails: true });
      }
    });
  });

  select.addEventListener("change", () => selectNode(select.value, { scrollToNode: Boolean(select.value) }));
  reset.addEventListener("click", clearSelection);

  const requestedName = getRequestedAffinityName();
  if (requestedName) {
    const requestedKey = getAffinityLookupKey(requestedName);
    const requestedNode = nodes.find((node) => getAffinityLookupKey(node.name) === requestedKey);
    if (requestedNode) {
      requestAnimationFrame(() => selectNode(requestedNode.id, { scrollToNode: true }));
    }
  }
}

function scrollAffinityDetailsIntoView(details) {
  const target = details || document.querySelector(".affinity-details") || document.querySelector(".affinities-tools");
  if (!target) {
    return;
  }

  const currentScroll = window.scrollY || document.documentElement.scrollTop || document.body.scrollTop || 0;
  const top = Math.max(0, target.getBoundingClientRect().top + currentScroll - 96);

  try {
    if (typeof window.scrollTo === "function") {
      window.scrollTo(0, top);
      return;
    }
  } catch {
    // Some embedded preview runtimes expose scrollTo but reject calls to it.
  }

  try {
    document.documentElement.scrollTop = top;
    document.body.scrollTop = top;
  } catch {
    target.scrollIntoView?.({ block: "start" });
  }
}

function scrollAffinityNodeIntoView(node) {
  const rect = node?.group?.getBoundingClientRect?.();
  if (!rect) {
    return;
  }

  const currentScroll = window.scrollY || document.documentElement.scrollTop || document.body.scrollTop || 0;
  const targetTop = Math.max(0, currentScroll + rect.top + (rect.height / 2) - (window.innerHeight / 2));

  try {
    node.group.focus?.({ preventScroll: true });
  } catch {
    node.group.focus?.();
  }

  try {
    if (typeof window.scrollTo === "function") {
      window.scrollTo(0, targetTop);
      return;
    }
  } catch {
    // Some embedded preview runtimes expose scrollTo but reject calls to it.
  }

  document.documentElement.scrollTop = targetTop;
  document.body.scrollTop = targetTop;
}

function getRequestedAffinityName() {
  try {
    const params = new URLSearchParams(window.location.search);
    return cleanLabel(params.get("personnage") || params.get("character") || "");
  } catch {
    return "";
  }
}

function setupFallbackAffinityDetails(host, select, reset, details) {
  select.dataset.affinityMode = "fallback";
  const existingNames = Array.from(host.querySelectorAll(".affinity-tooltip-name, .affinity-person-name-html"))
    .map((item) => cleanLabel(item.textContent || ""))
    .filter(Boolean);

  const names = existingNames.concat(getSupplementalAffinityNames(existingNames));
  names.forEach((name) => registerAffinityNode(name, name, getAffinityIconForName(name)));
  populateFallbackSelect(select, names);

  select.addEventListener("change", () => {
    if (select.dataset.affinityMode === "svg") {
      return;
    }
    if (!select.value) {
      clearAffinityDetails(details);
      syncAffinityCharacterDropdown(select);
      return;
    }
    syncAffinityCharacterDropdown(select);
    renderAffinityDetails(details, select.value, []);
  });
  reset.addEventListener("click", () => {
    if (select.dataset.affinityMode === "svg") {
      return;
    }
    select.value = "";
    syncAffinityCharacterDropdown(select);
    clearAffinityDetails(details);
  });

  const requestedName = getRequestedAffinityName();
  if (requestedName) {
    selectAffinityByName(requestedName, details);
  }
}

function setupAffinityCharacterDropdown(select) {
  const dropdown = document.querySelector(".affinities-character-dropdown");
  const toggle = dropdown?.querySelector(".affinities-character-toggle");
  const label = dropdown?.querySelector("[data-affinity-selected-label]");
  const menu = dropdown?.querySelector(".affinities-character-menu");

  if (!dropdown || !toggle || !label || !menu) {
    return;
  }

  const portraits = window.KROSMOZ.helpers.createImageLoader(loadAffinityPortrait);

  function closeMenu() {
    dropdown.classList.remove("is-open");
    toggle.setAttribute("aria-expanded", "false");
    menu.setAttribute("aria-hidden", "true");
  }

  function openMenu() {
    dropdown.classList.add("is-open");
    toggle.setAttribute("aria-expanded", "true");
    menu.removeAttribute("aria-hidden");
  }

  function updateSelectedLabel() {
    const selected = select.selectedOptions[0] || select.options[0];
    const selectedIcon = selected?.dataset.affinityIcon || "";
    let toggleIcon = toggle.querySelector(".affinities-character-toggle-icon");
    label.textContent = selected?.textContent || "Tous les personnages";
    if (selectedIcon) {
      if (!toggleIcon) {
        toggleIcon = document.createElement("span");
        toggleIcon.className = "affinities-character-toggle-icon";
        toggle.insertBefore(toggleIcon, label);
      }
      toggleIcon.replaceChildren();
      const image = document.createElement("img");
      image.alt = "";
      loadAffinityPortrait(image, selectedIcon);
      toggleIcon.append(image);
    } else if (selected?.value) {
      toggleIcon?.remove();
    } else {
      if (!toggleIcon) {
        toggleIcon = document.createElement("span");
        toggleIcon.className = "affinities-character-toggle-icon";
        toggle.insertBefore(toggleIcon, label);
      }
      toggleIcon.replaceChildren(createQuestionIcon());
    }
    menu.querySelectorAll(".affinities-character-option").forEach((option) => {
      const isSelected = option.dataset.value === select.value;
      option.classList.toggle("is-selected", isSelected);
      option.setAttribute("aria-selected", String(isSelected));
    });
  }

  function renderOptions() {
    portraits.clear();
    menu.replaceChildren();
    Array.from(select.options).forEach((nativeOption) => {
      const option = document.createElement("button");
      const icon = nativeOption.dataset.affinityIcon || "";
      option.type = "button";
      option.className = "nav-menu-item affinities-character-option";
      option.setAttribute("role", "option");
      option.dataset.value = nativeOption.value;

      const iconWrap = document.createElement("span");
      iconWrap.className = "affinities-character-option-icon";
      if (icon) {
        const image = document.createElement("img");
        image.alt = "";
        portraits.load(image, icon);
        iconWrap.append(image);
      } else {
        iconWrap.append(createQuestionIcon());
      }
      option.append(iconWrap);

      const text = document.createElement("span");
      text.className = "affinities-character-option-label";
      text.textContent = nativeOption.textContent;
      option.append(text);

      option.addEventListener("click", () => {
        select.value = nativeOption.value;
        select.dispatchEvent(new Event("change", { bubbles: true }));
        closeMenu();
        option.blur();
      });
      menu.append(option);
    });
    updateSelectedLabel();
  }

  toggle.addEventListener("click", () => {
    if (dropdown.classList.contains("is-open")) {
      closeMenu();
    } else {
      openMenu();
    }
  });

  toggle.addEventListener("keydown", (event) => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      openMenu();
      menu.querySelector(".affinities-character-option")?.focus();
    }
  });

  menu.addEventListener("keydown", (event) => {
    const options = Array.from(menu.querySelectorAll(".affinities-character-option"));
    const currentIndex = options.indexOf(document.activeElement);

    if (event.key === "Escape") {
      event.preventDefault();
      closeMenu();
      toggle.focus();
      return;
    }

    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") {
      return;
    }

    event.preventDefault();
    const direction = event.key === "ArrowDown" ? 1 : -1;
    const nextIndex = (currentIndex + direction + options.length) % options.length;
    options[nextIndex]?.focus();
  });

  document.addEventListener("click", (event) => {
    if (!dropdown.contains(event.target)) {
      closeMenu();
    }
  });

  select.addEventListener("change", () => {
    updateSelectedLabel();
    closeMenu();
  });
  select.addEventListener("affinity-selection-sync", updateSelectedLabel);
  new MutationObserver(renderOptions).observe(select, { childList: true });
  renderOptions();
}

function createQuestionIcon() {
  const icon = document.createElement("span");
  icon.className = "affinity-icon-question";
  icon.textContent = "?";
  icon.setAttribute("aria-hidden", "true");
  return icon;
}

function syncAffinityCharacterDropdown(select) {
  select.dispatchEvent(new Event("affinity-selection-sync"));
}

function resetSelectOptions(select) {
  Array.from(select.querySelectorAll("option:not(:first-child)")).forEach((option) => option.remove());
}

function populateFallbackSelect(select, names) {
  const existing = new Set(Array.from(select.options).map((option) => option.value));
  Array.from(new Set(names))
    .sort((left, right) => left.localeCompare(right, "fr"))
    .forEach((name) => {
      if (existing.has(name)) {
        return;
      }
      const option = document.createElement("option");
      option.value = name;
      option.textContent = name;
      option.dataset.affinityName = name;
      option.dataset.affinityIcon = getRegisteredAffinityNode(name)?.icon ?? getAffinityIconForName(name);
      select.append(option);
    });
}

const AFFINITY_PORTRAIT_PATHS = {
  "AIGUILLE": "assets/affinites/portraits/aiguille.webp",
  "ALIA": "assets/affinites/portraits/alia.webp",
  "ALIZE": "assets/affinites/portraits/alize.webp",
  "ANEMIA": "assets/affinites/portraits/anemia.webp",
  "ASALAR": "assets/affinites/portraits/asalar.webp",
  "ATONE": "assets/affinites/portraits/atone.webp",
  "BABALU": "assets/affinites/portraits/babalu.webp",
  "BALBOSUS SHERAN SHARM": "assets/affinites/emblemes/balbosus-sheran-sharm.svg",
  "BALTAZAR": "assets/personnages/cartes/balthazar.webp",
  "BECHAMEL": "assets/affinites/portraits/bechamel.webp",
  "BELLAPHONE": "assets/groupes/cartes/bellaphones-carte.webp",
  "BELLODANA": "assets/affinites/portraits/bellodana.webp",
  "BROUCE BOULGOURE": "assets/affinites/emblemes/brouce-boulgoure.svg",
  "CABOTINE": "assets/affinites/portraits/cabotine.webp",
  "ANNETTE SHERAN SHARM": "assets/personnages/annette-sheran-sharm.webp",
  "CANNELLE": "assets/affinites/emblemes/cannelle.svg",
  "CENDRE MYSTIGRIZE": "assets/affinites/portraits/cendre-mystigrize.webp",
  "COMTE SAVERNE": "assets/affinites/emblemes/comte-saverne.svg",
  "COQUELINE": "assets/affinites/portraits/coqueline.webp",
  "CROCABULIA": "assets/bestiaire/boss/crocabulia.webp",
  "DAME ECHO": "assets/personnages/cartes/echo.webp",
  "DAME JHESSICA": "assets/affinites/portraits/dame-jhessica.webp",
  "DIKE TARAK": "assets/affinites/portraits/dike-tarak.webp",
  "DJAUL": "assets/personnages/cartes/djaul-2026.webp",
  "DOMEN": "assets/affinites/portraits/domen.webp",
  "DOMINO": "assets/affinites/portraits/domino.webp",
  "ELAINE": "assets/affinites/portraits/elaine.webp",
  "ELISH COLAHS": "assets/affinites/portraits/elish-colahs.webp",
  "ELIL": "assets/affinites/portraits/elil.webp",
  "ENCRE NOIRE": "assets/affinites/portraits/encre-noire.webp",
  "EPHEDRE": "assets/affinites/portraits/ephedre.webp",
  "ERESH": "assets/affinites/portraits/eresh.webp",
  "FERUOR MITHRIDATE": "assets/affinites/portraits/feruor-mithridate.webp",
  "GRUFON": "assets/personnages/cartes/gruffon.webp",
  "GUIRA": "assets/affinites/portraits/guira.webp",
  "GUSTAV BAUER": "assets/affinites/portraits/gustav-bauer.webp",
  "ISSERING": "assets/affinites/portraits/issering.webp",
  "JUVENCE JURGEN": "assets/affinites/portraits/juvence-jurgen.webp",
  "KASSIOPEE BAINE": "assets/affinites/emblemes/kassiopee-baine.svg",
  "LA DEESSE ELIATROPE": "assets/personnages/cartes/grande-deesse-eliatrope.webp",
  "LANCE DUR": "assets/personnages/cartes/lancedur.webp",
  "LARENTIA": "assets/affinites/emblemes/larentia.svg",
  "LUPA": "assets/affinites/portraits/lupa.webp",
  "LYSMEE": "assets/affinites/portraits/lysmee.webp",
  "LYSSE": "assets/affinites/portraits/lysse.webp",
  "MALEC": "assets/affinites/emblemes/malec.svg",
  "MAMA COQUILLETTE": "assets/affinites/portraits/mama-coquillette.webp",
  "MOU": "assets/affinites/portraits/mou.webp",
  "NINMA": "assets/affinites/portraits/ninma.webp",
  "ORBIN": "assets/affinites/portraits/orbin.webp",
  "OZIE": "assets/affinites/portraits/ozie.webp",
  "PHAERIS LE PUISSANT": "assets/personnages/cartes/phaeris.webp",
  "PHIL HARMONIC": "assets/affinites/portraits/phil-harmonic.webp",
  "PILI": "assets/affinites/emblemes/pili.svg",
  "PULSAR": "assets/affinites/portraits/pulsar.webp",
  "QUARTZ": "assets/affinites/portraits/quartz.webp",
  "RALGEN": "assets/affinites/portraits/ralgen.webp",
  "RAZERIANE": "assets/affinites/portraits/razeriane.webp",
  "REINE SHERAN SHARM": "assets/affinites/portraits/reine-sheran-sharm.webp",
  "RISH CLAYMORE": "assets/affinites/portraits/rish-claymore.webp",
  "ROKKO": "assets/affinites/portraits/rokko.webp",
  "SACHA": "assets/affinites/portraits/sacha.webp",
  "SHEDAR": "assets/affinites/portraits/shedar.webp",
  "TIAMA": "assets/affinites/portraits/tiama.webp",
  "TRISTEPIN DE PERCEDAL": "assets/personnages/cartes/tristepin.webp",
  "UTU": "assets/affinites/portraits/utu.webp",
  "VICKS VAPOLOUME": "assets/affinites/portraits/vicks-vapoloume.webp",
  "VICTOR FRIZZ": "assets/affinites/emblemes/victor-frizz.svg",
  "WELSH": "assets/affinites/portraits/welsh.webp",
  "WENDY": "assets/affinites/portraits/wendy.webp",
  "YAKUSHA": "assets/affinites/portraits/yakusha.webp",
  "YREHN": "assets/affinites/portraits/yrehn.webp",
  "ZABELLE SHERAN SHARM": "assets/affinites/portraits/zabelle-sheran-sharm.webp",
};

function getAffinityIconForName(name) {
  const key = getAffinityLookupKey(name);
  const path = AFFINITY_PORTRAIT_PATHS[key] ?? `assets/personnages/cartes/${slugify(key)}.webp`;
  return AFFINITY_IMAGE_VERSION
    ? `../../${path.split("?")[0]}?v=${AFFINITY_IMAGE_VERSION}`
    : `../../${path}`;
}

function getAffinityPortraitCaption(name, caption = "") {
  if (!getAffinityIconForName(name).includes("/emblemes/")) {
    return caption;
  }
  return [caption, "Emblème du personnage"].filter(Boolean).join(" · ");
}

function renderAffinityDetails(panel, name, linkedNames) {
  if (!panel) {
    return;
  }

  const title = panel.querySelector(".affinity-details-title");
  const grid = panel.querySelector(".affinity-details-grid");
  const relations = getAffinityRelations(name, linkedNames);

  panel.hidden = false;
  if (title) {
    title.textContent = name;
  }
  if (!grid) {
    return;
  }

  panel.querySelector(".affinity-context")?.remove();
  const context = AFFINITY_CONTEXT[getAffinityLookupKey(name)];
  if (context) {
    const note = document.createElement("p");
    note.className = "affinity-context";
    note.textContent = context.text;
    for (const [label, url] of context.sources) {
      const source = document.createElement("a");
      source.href = url;
      source.textContent = label;
      note.append(" ", source);
    }
    grid.before(note);
  }

  grid.innerHTML = "";
  Object.entries(AFFINITY_SECTIONS).forEach(([type, title]) => {
    grid.append(createRelationBlock(title, relations[type], panel, type));
  });
}

function clearAffinityDetails(panel) {
  if (!panel) {
    return;
  }
  panel.hidden = true;
}

function createRelationBlock(title, entries, panel, type) {
  const block = document.createElement("article");
  block.className = "affinity-relation-block";
  block.classList.add(`is-${type}`);

  const heading = document.createElement("h3");
  heading.className = "affinity-relation-title";
  heading.textContent = title;
  block.append(heading);

  if (!entries.length) {
    const empty = document.createElement("p");
    empty.className = "affinity-relation-empty";
    empty.textContent = title === "Ennemis"
      ? "Aucun ennemi renseigné pour le moment."
      : "Aucune relation renseignée pour le moment.";
    block.append(empty);
    return block;
  }

  const list = document.createElement("ul");
  list.className = "affinity-relation-list";
  entries.forEach((entry) => {
    const item = document.createElement("li");
    const label = document.createElement("span");
    label.className = "affinity-relation-label";
    label.textContent = `${entry.label} : `;

    const icons = document.createElement("span");
    icons.className = "affinity-relation-icons";
    entry.names.forEach((name) => {
      icons.append(createRelationIcon(name, panel, type));
    });

    item.append(label, icons);
    list.append(item);
  });
  block.append(list);
  return block;
}

function createRelationIcon(name, panel, type) {
  const button = document.createElement("button");
  const node = getRegisteredAffinityNode(name);
  const displayName = node?.name || name;
  const icon = node?.icon ?? getAffinityIconForName(displayName);
  const caption = getAffinityPortraitCaption(displayName);
  const description = caption ? `${displayName} · ${caption}` : displayName;

  button.type = "button";
  button.className = "affinity-relation-icon";
  button.classList.add(`is-${type}`);
  button.title = description;
  button.setAttribute("aria-label", `Filtrer ${description}`);
  button.addEventListener("click", () => selectAffinityByName(displayName, panel));

  const img = document.createElement("img");
  img.alt = "";
  img.loading = "lazy";
  loadAffinityPortrait(img, icon);
  button.append(img);

  const hoverName = document.createElement("span");
  hoverName.className = "affinity-relation-hover-name";
  hoverName.textContent = description;
  button.append(hoverName);

  return button;
}

function selectAffinityByName(name, panel) {
  const select = document.querySelector("#affinity-character-select");
  if (!select) {
    renderAffinityDetails(panel, name, []);
    return;
  }

  const normalized = getAffinityLookupKey(name);
  const matchingOption = Array.from(select.options).find((option) => {
    const optionName = option.dataset.affinityName || option.textContent || option.value;
    return getAffinityLookupKey(optionName) === normalized;
  });

  if (!matchingOption) {
    renderAffinityDetails(panel, name, []);
    return;
  }

  select.value = matchingOption.value;
  select.dispatchEvent(new Event("change", { bubbles: true }));
}

function registerAffinityNode(name, id, icon) {
  const key = getAffinityLookupKey(name);
  const current = AFFINITY_NODE_INDEX.get(key);
  if (!current || (!current.icon && icon)) {
    AFFINITY_NODE_INDEX.set(key, { id, name, icon });
  }
}

function getRegisteredAffinityNode(name) {
  return AFFINITY_NODE_INDEX.get(getAffinityLookupKey(name));
}

function getAffinityLookupKey(name) {
  const key = normalizeRelationName(name);
  const aliases = {
    JORIS: "JORIS JURGEN",
    "ATCHANTE": "ATCHAM CREPIN",
    LANCEDUR: "LANCE DUR",
    "LE GRAND DRAGON": "GRAND DRAGON",
    "GRANDE DEESSE ELIATROPE": "LA DEESSE ELIATROPE",
    "DEESSE ELIATROPE": "LA DEESSE ELIATROPE",
    "GRANDE DEESSE": "LA DEESSE ELIATROPE",
    PHAERIS: "PHAERIS LE PUISSANT",
    BALTHAZAR: "BALTAZAR",
    "DEESSE PANDAWA": "DEESSE PANDA",
    KERUBIM: "KERUBIM CREPIN",
    TRISTEPIN: "TRISTEPIN DE PERCEDAL",
    ECHO: "DAME ECHO",
    "NOXIMILIEN COLXEN": "NOX",
    "SHEDAR SHERAN SHARM": "SHEDAR",
    "WELSH SHERAN SHARM": "WELSH",
    "CANELLE SHERAN SHARM": "CANNELLE",
    "CANNELLE SHERAN SHARM": "CANNELLE",
    "ZABEL SHERAN SHARM": "ZABELLE SHERAN SHARM",
    "MAMA CARONI": "MAMA COQUILLETTE",
    AZARAL: "ASALAR",
    "ELAINE & ENCRE NOIRE": "ELAINE & ENCRE NOIR"
  };
  return aliases[key] ? normalizeRelationName(aliases[key]) : key;
}

function getAffinityRelations(name, linkedNames) {
  const relation = AFFINITY_RELATIONS.get(getAffinityLookupKey(name)) ?? AFFINITY_RELATIONS.get(normalizeRelationName(name));
  const sections = Object.fromEntries(Object.keys(AFFINITY_SECTIONS).map((type) => [type, cloneRelationEntries(relation?.[type] ?? [])]));

  if (!relation && linkedNames.length) {
    sections.family.push({ label: "Liens de l’illustration", names: linkedNames });
  }

  return sections;
}

function createNodesByName(nodes) {
  const byName = new Map();
  nodes.forEach((node) => {
    const key = getAffinityLookupKey(node.name);
    if (!byName.has(key)) {
      byName.set(key, []);
    }
    byName.get(key).push(node);
  });
  return byName;
}

function getRelationTargets(name, linkedNames, nodesByName) {
  const relations = getAffinityRelations(name, linkedNames);
  return Object.entries(relations).flatMap(([type, entries]) => getRelationTargetGroup(type, entries, nodesByName));
}

function getRelationTargetGroup(type, entries, nodesByName) {
  return entries.flatMap((entry) => entry.names.map((name) => ({
    type,
    name,
    nodes: nodesByName.get(getAffinityLookupKey(name)) || []
  }))).filter((target) => target.nodes.length > 0);
}

function isRelationNode(node, targets, type) {
  return targets.some((target) => target.type === type && target.nodes.some((targetNode) => targetNode.id === node.id));
}

function cloneRelationEntries(entries) {
  return entries.map((entry) => ({
    label: entry.label,
    names: entry.names.slice()
  }));
}

function getLinkedNames(selected, nodeById) {
  const names = new Set();
  selected.links.forEach((link) => {
    const otherId = link.from === selected.id ? link.to : link.from;
    const other = nodeById.get(otherId);
    if (other?.name) {
      names.add(other.name);
    }
  });
  return Array.from(names).sort((left, right) => left.localeCompare(right, "fr"));
}

const AFFINITY_RELATIONS = createAffinityRelations();

function createAffinityRelations() {
  const relations = new Map();

  function ensure(name) {
    const key = normalizeRelationName(name);
    if (!relations.has(key)) {
      relations.set(key, { family: [], couples: [], friends: [], enemies: [] });
    }
    return relations.get(key);
  }

  function add(name, section, label, names) {
    const bucket = ensure(name)[section];
    const values = Array.isArray(names) ? names : [names];
    const existing = bucket.find((entry) => entry.label === label);
    if (existing) {
      values.forEach((value) => addUnique(existing.names, value));
      return;
    }
    bucket.push({ label, names: values.filter(Boolean) });
  }

  function familyRelation(left, leftLabel, right, rightLabel) {
    relationship("family", left, leftLabel, right, rightLabel);
  }

  function relationship(section, left, leftLabel, right, rightLabel = leftLabel) {
    add(left, section, leftLabel, right);
    add(right, section, rightLabel, left);
  }

  function parent(parentName, childNames, parentLabel, childrenLabel = "Enfants") {
    childNames.forEach((childName) => {
      familyRelation(parentName, childrenLabel, childName, parentLabel);
    });
  }

  function siblings(names, label = "Frères et soeurs") {
    names.forEach((name) => {
      add(name, "family", label, names.filter((other) => other !== name));
    });
  }

  function couple(left, right, label = "Couple") {
    relationship("couples", left, label, right);
  }

  function friendship(name, friends) {
    friends.forEach((friend) => {
      add(name, "friends", "Amis", friend);
      add(friend, "friends", "Amis", name);
    });
  }

  function enemy(name, enemies) {
    enemies.forEach((foe) => {
      add(name, "enemies", "Ennemis", foe);
      add(foe, "enemies", "Ennemis", name);
    });
  }

  function friendshipMany(name, friends) {
    const normalizedName = normalizeRelationName(name);
    friendship(name, friends.filter((friend) => normalizeRelationName(friend) !== normalizedName));
  }

  function friendshipGroup(names) {
    names.forEach((name, index) => {
      friendship(name, names.slice(index + 1));
    });
  }

  function remove(name, section, label, names) {
    const relation = relations.get(normalizeRelationName(name));
    if (!relation) {
      return;
    }
    const values = Array.isArray(names) ? names : [names];
    const normalizedValues = new Set(values.map((value) => normalizeRelationName(value)));
    relation[section].forEach((entry) => {
      if (entry.label === label) {
        entry.names = entry.names.filter((value) => !normalizedValues.has(normalizeRelationName(value)));
      }
    });
    relation[section] = relation[section].filter((entry) => entry.names.length);
  }

  function removeEnemy(name, enemies) {
    enemies.forEach((foe) => {
      remove(name, "enemies", "Ennemis", foe);
      remove(foe, "enemies", "Ennemis", name);
    });
  }

  function removeFriend(name, friends) {
    friends.forEach((friend) => {
      remove(name, "friends", "Amis", friend);
      remove(friend, "friends", "Amis", name);
    });
  }

  function clearBidirectional(name, section, label) {
    const relation = relations.get(normalizeRelationName(name));
    if (!relation) {
      return;
    }

    const linkedNames = relation[section]
      .filter((entry) => entry.label === label)
      .flatMap((entry) => entry.names);

    linkedNames.forEach((linkedName) => remove(linkedName, section, label, name));
    relation[section] = relation[section].filter((entry) => entry.label !== label);
  }

  function replaceEnemies(name, enemies) {
    clearBidirectional(name, "enemies", "Ennemis");
    enemy(name, enemies);
  }

  function enemiesEachOther(names) {
    names.forEach((name, index) => {
      enemy(name, names.slice(index + 1));
    });
  }

  function identity(left, right) {
    add(left, "family", "Autre identité", right);
    add(right, "family", "Autre identité", left);
  }

  function alias(source, aliasName) {
    const sourceRelation = relations.get(normalizeRelationName(source));
    if (!sourceRelation) {
      return;
    }
    relations.set(normalizeRelationName(aliasName), {
      family: cloneRelationEntries(sourceRelation.family),
      couples: cloneRelationEntries(sourceRelation.couples),
      friends: cloneRelationEntries(sourceRelation.friends),
      enemies: cloneRelationEntries(sourceRelation.enemies)
    });
  }

  const éliatropes = ["YUGO", "CHIBI", "QILBY", "NORA", "MINA", "GLIP"];
  const eliatropeDragons = ["ADAMAÏ", "GROUGALORAGRAN", "SHINONOMÉ", "EFRIM", "PHAERIS LE PUISSANT", "BALTAZAR"];
  const eliatropeChildren = éliatropes.concat(eliatropeDragons);
  parent("LA DÉESSE ÉLIATROPE", eliatropeChildren, "Mère");
  // Le récit de la Seconde Danse est contesté par Grougalorasalar dans La Grande Vague.
  parent("GRAND DRAGON", eliatropeChildren, "Père selon le récit de la Seconde Danse", "Premiers-Nés selon le récit de la Seconde Danse");
  siblings(eliatropeChildren, "Fratrie des Premiers-Nés");
  éliatropes.forEach((eliatrope, index) => {
    siblings([eliatrope, eliatropeDragons[index]], "Jumeau ou jumelle du même Dofus");
  });

  // Tout comprendre sur les Dofus Primordiaux, Ankama Animations, 1:17-2:09.
  parent("GRAND DRAGON", PRIMORDIAL_DRAGONS, "Père", "Dragons primordiaux du Monde des Douze");
  parent("GRAND DRAGON", ["ROTALSTRÖM"], "Père", "Dragons primordiaux du Nécromonde");
  siblings([...PRIMORDIAL_DRAGONS, "ROTALSTRÖM"], "Frères du côté paternel");
  parent("GRAND DRAGON", ["THANATENA", "PRYSMARADOTH"], "Père", "Autres enfants");
  parent("THANATENA", ["RATHROSK"], "Mère");
  familyRelation("GRAND DRAGON", "Petit-fils", "RATHROSK", "Grand-père");
  relationship("enemies", "TOROSS MORDAL", "Dragon combattu puis soumis", "ROTALSTRÖM", "L’a combattu puis soumis");
  friendship("AGUABRIAL", éliatropes);
  friendship("GROUGALORASALAR", ["JULITH ABIGOR", "JORIS JURGEN"]);
  enemy("GROUGALORASALAR", ["AMALIA SHERAN SHARM", "ADAMAI"]);
  friendship("DARDONDAKAL", ["JORIS JURGEN"]);
  friendship("IGNEMIKHAL", ["GOULTARD"]);

  const éliotropes = ELIOTROPE_FAMILY;
  siblings(éliotropes);

  const demons = ["RUSHU", "MÉDOROZIAM", "RASHA"];
  const shushu = ["DJAUL", "ANATHAR", "OMBRAGE", "RUBILAX", "GRUFON", "LUIS", "UK’NOT’ALLAG"];
  const gods = [
    "DIEU ÉCAFLIP",
    "DIEU ÉNUTROF",
    "DIEU IOP",
    "DIEU OSAMODAS",
    "DIEU OUGINAK",
    "DIEU SADIDA",
    "DIEU SRAM",
    "DIEU XÉLOR",
    "DÉESSE CRA",
    "DÉESSE ÉNIRIPSA",
    "DÉESSE FÉCA",
    "DÉESSE PANDA",
    "DÉESSE SACRIEUR"
  ];
  const godsExceptIop = gods.filter((god) => god !== "DIEU IOP");

  siblings(demons);
  enemiesEachOther(demons);
  add("RUSHU", "family", "Shushu", shushu);
  shushu.forEach((name) => add(name, "family", "Famille de", "RUSHU"));

  enemy("ORGONAX", éliatropes.filter((name) => name !== "QILBY"));
  enemy("ORGONAX", ["SHINONOMÉ"]);
  friendship("QILBY", ["ORGONAX", "LOKUS"]);
  enemy("CHIBI", éliotropes);
  enemy("GROUGALORAGRAN", ["OROPO"].concat(éliotropes));
  enemy("NORA", ["TOROSS MORDAL", "ROTALSTROM"]);
  enemy("LA DÉESSE ÉLIATROPE", ["LOKUS"]);
  enemy("EFRIM", ["LA DÉESSE ÉLIATROPE", "NORA", "QILBY"]);
  friendship("EFRIM", ["TOROSS MORDAL", "ROTALSTROM"]);
  enemy("PHAERIS LE PUISSANT", ["JIVA", "RUSHU", "PRINCE ADALE", "FRIDA MOFETTE", "QILBY", "ANATHAR"]);
  enemy("QILBY", eliatropeChildren.filter((name) => name !== "QILBY" && name !== "SHINONOMÉ"));
  enemy("ARTY", ["CORNU MOLLU"]);
  enemy("GOULTARD", ["CORNU MOLLU"]);

  couple("LA DÉESSE ÉLIATROPE", "GRAND DRAGON", "Union cosmogonique");
  enemy("LA DÉESSE ÉLIATROPE", godsExceptIop.concat(["TOROSS MORDAL", "ROTALSTROM"]));
  enemy("GRAND DRAGON", godsExceptIop);

  parent("DIEU OSAMODAS", ["COQUELINE"], "Père");
  ECAFLIP_LINEAGE.forEach(([name, role]) => {
    familyRelation("DIEU ÉCAFLIP", role === "Fille" ? "Filles" : role, name, name === "YAKUSHA" ? "Père dans WAKFU Raiders" : "Père");
  });
  parent("ELISH COLAHS", ["YAKUSHA"], "Mère dans WAKFU Raiders", "Fils dans WAKFU Raiders");
  relationship("couples", "DIEU ÉCAFLIP", "Relation amoureuse dans WAKFU Raiders", "ELISH COLAHS");
  parent("DIEU ÉNUTROF", ["MÉRIANA"], "Père");
  parent("DIEU SADIDA", ["DATHURA", "MAMINALA", "LOPHAPHARO", "BELLODANA", "PEPAVARA", "YÔPO", "LADYSALLY", "IBAGO", "LACRIMA", "RAZERIANE"], "Père");
  parent("LACRIMA", ["CORNU MOLLU"], "Mère");
  familyRelation("DIEU SADIDA", "Petit-fils par Lacrima", "CORNU MOLLU", "Grand-père par Lacrima");
  siblings(["DATHURA", "MAMINALA", "LOPHAPHARO", "BELLODANA", "PEPAVARA", "YÔPO", "LADYSALLY", "IBAGO", "LACRIMA", "RAZERIANE"], "Sœurs");
  friendship("MAMINALA", ["TERRAKOURIAL"]);
  friendship("BELLODANA", ["GROUGALORASALAR"]);
  friendship("IBAGO", ["DARDONDAKAL"]);
  friendship("LADYSALLY", ["IGNEMIKHAL"]);
  friendship("RAZERIANE", ["AERAFAL"]);
  parent("DIEU SRAM", ["TOXINE", "GEIN", "REINE DES VOLEURS"], "Père");
  siblings(["TOXINE", "GEIN", "REINE DES VOLEURS"], "Frères et soeurs");
  parent("DÉESSE SACRIEUR", ["KALI"], "Mère");
  parent("DÉESSE PANDA", ["POO"], "Mère");
  parent("DÉESSE FÉCA", ["OTOMAÏ", "BUMP"], "Mère");
  parent("DIEU XÉLOR", ["COMTE HAREBOURG"], "Père");
  add("DIEU XÉLOR", "family", "A confié le mois de Javian", "JIVA");
  add("JIVA", "family", "Protectrice du mois de Javian", "DIEU XÉLOR");
  parent("DIEU IOP", ["CORNU MOLLU", "GOULTARD"], "Père");

  add("OTOMAÏ", "family", "Enfant créé", "OGREST");
  add("OGREST", "family", "Créateur et père adoptif", "OTOMAÏ");
  add("NOX", "family", "Serviteur", "IGOLE");
  add("IGOLE", "family", "Maître", "NOX");
  add("NOX", "family", "Création", "RAZORTEMPS");
  add("RAZORTEMPS", "family", "Créateur", "NOX");

  identity("TRISTEPIN DE PERCEDAL", "DIEU IOP");
  identity("DARK VLAD", "GOULTARD");

  couple("LOU", "KÉRUBIM CRÉPIN");
  couple("MIRANDA", "KABROK");
  identity("KABROK", "CORBEAU NOIR");
  couple("MAUDE", "KRISS LA KRASS");
  couple("TRISTEPIN DE PERCEDAL", "ÉVANGELYNE", "Époux");
  parent("TRISTEPIN DE PERCEDAL", ["ELELY DE PERCEDAL", "FLOPIN DE PERCEDAL", "PIN DE PERCEDAL"], "Père");
  parent("ÉVANGELYNE", ["ELELY DE PERCEDAL", "FLOPIN DE PERCEDAL", "PIN DE PERCEDAL"], "Mère");
  siblings(["ELELY DE PERCEDAL", "FLOPIN DE PERCEDAL", "PIN DE PERCEDAL"]);
  parent("MADAGASKAN", ["ÉVANGÉLYNE", "CLÉOPHÉE"], "Père", "Filles");
  familyRelation("ÉVANGÉLYNE", "Sœur cadette", "CLÉOPHÉE", "Sœur aînée");
  parent("MADAGASKAN", ["ELELY DE PERCEDAL", "FLOPIN DE PERCEDAL", "PIN DE PERCEDAL"], "Grand-père", "Petits-enfants");
  add("CLÉOPHÉE", "family", "Neveux et nièce", ["ELELY DE PERCEDAL", "FLOPIN DE PERCEDAL", "PIN DE PERCEDAL"]);
  ["ELELY DE PERCEDAL", "FLOPIN DE PERCEDAL", "PIN DE PERCEDAL"].forEach((name) => add(name, "family", "Tante", "CLÉOPHÉE"));
  familyRelation("YREHN", "Soeur", "NIMODA", "Soeur");

  parent("ROI SHERAN SHARM", ["AMALIA SHERAN SHARM", "ARMANT SHERAN SHARM"], "Père");
  siblings(["AMALIA SHERAN SHARM", "ARMANT SHERAN SHARM"]);
  couple("YUGO", "AMALIA SHERAN SHARM", "Époux");
  add("YUGO", "family", "Belle-famille", ["ROI SHERAN SHARM", "ARMANT SHERAN SHARM"]);
  add("AMALIA SHERAN SHARM", "family", "Belle-famille", ["LA DÉESSE ÉLIATROPE"]);
  add("AMALIA SHERAN SHARM", "family", "Beaux-frères et belles-soeurs", eliatropeChildren.filter((name) => name !== "YUGO"));
  eliatropeChildren.filter((name) => name !== "YUGO").forEach((name) => add(name, "family", "Belle-sœur", "AMALIA SHERAN SHARM"));
  couple("ARMANT SHERAN SHARM", "AURORA", "Époux");
  friendship("AMALIA SHERAN SHARM", ["MOON"]);
  familyRelation("JAHASH JURGEN", "Soeur", "BAKARA JURGEN", "Frère");
  couple("JAHASH JURGEN", "JULITH ABIGOR", "Époux");
  familyRelation("JAHASH JURGEN", "Fils", "JORIS JURGEN", "Père");
  familyRelation("JULITH ABIGOR", "Fils", "JORIS JURGEN", "Mère");
  couple("BISTE", "MOUCHE", "Époux");
  couple("POO", "KALI");
  const yugoFriends = [
    "AZ",
    "TRISTEPIN DE PERCEDAL",
    "ÉVANGÉLYNE",
    "RUBILAX",
    "RUEL STROUD",
    "AMALIA SHERAN SHARM",
    "XAV LE BOULANGER",
    "GOULTARD",
    "FLOPIN DE PERCEDAL",
    "ELELY DE PERCEDAL",
    "PIN DE PERCEDAL",
    "KÉRUBIM CRÉPIN",
    "JORIS",
    "ATCHAM CRÉPIN",
    "GRUFON",
    "ROI SHERAN SHARM",
    "ARMANT SHERAN SHARM",
    "CLÉOPHÉE",
    "KRISS LA KRASS",
    "MAUDE",
    "CORBEAU NOIR",
    "MIRANDA"
  ];
  friendship("YUGO", yugoFriends);
  familyRelation("YUGO", "Père adoptif", "ALIBERT", "Fils adoptif");
  friendship("KÉRUBIM CRÉPIN", ["JORIS", "ATCHANTÉ"]);

  const yugoEnemies = [
    "NOX",
    "QILBY",
    "OROPO",
    "TOROSS MORDAL",
    "EFRIM",
    "ROTALSTROM",
    "REMINGTON SMISSE",
    "GRANY SMISSE",
    "ANATHAR",
    "ROI OSAMODAS",
    "AURORA",
    "RASHA",
    "RUSHU",
    "OMBRAGE",
    "VAMPYRO",
    "COMTE HAREBOURG",
    "AERAFAL",
    "TERRAKOURIAL",
    "IGNEMIKHAL",
    "DARDONDAKAL",
    "GROUGALORASALAR",
    "RAZORTEMPS",
    "PRINCE DE BRAKMAR",
    "IGOLE"
  ];
  enemy("YUGO", yugoEnemies);
  enemy("YUGO", éliotropes);
  const tofuBrotherhood = [
    "AZ",
    "TRISTEPIN DE PERCEDAL",
    "ÉVANGÉLYNE",
    "RUBILAX",
    "RUEL STROUD",
    "AMALIA SHERAN SHARM",
    "ADAMAÏ",
    "GOULTARD",
    "KÉRUBIM CRÉPIN",
    "JORIS",
    "ATCHAM CRÉPIN",
    "GRUFON"
  ];
  const percedalChildren = ["ELELY DE PERCEDAL", "FLOPIN DE PERCEDAL", "PIN DE PERCEDAL"];
  const percedalFamily = ["TRISTEPIN DE PERCEDAL", "ÉVANGELYNE"].concat(percedalChildren);
  const extendedTofuFriends = [
    "AMALIA SHERAN SHARM",
    "ARMANT SHERAN SHARM",
    "ROI SHERAN SHARM",
    "KÉRUBIM CRÉPIN",
    "ATCHAM CRÉPIN",
    "JORIS",
    "GRUFON",
    "RUEL STROUD",
    "MOUMOUNE STROUD",
    "CORBEAU NOIR",
    "KRISS LA KRASS",
    "MAUDE",
    "DRAGON COCHON",
    "XAV LE BOULANGER",
    "ELAINE & ENCRE NOIR",
    "PRINCE ADALE",
    "FRIDA MOFETTE",
    "CHENE MOU",
    "BORDEGANN",
    "CHEVALIER JUSTICE"
  ];
  tofuBrotherhood.forEach((name) => friendshipMany(name, extendedTofuFriends.concat(["MOUMOUNE STROUD"])));
  friendshipMany("GOULTARD", tofuBrotherhood.concat(percedalFamily, ["NORA", "JORIS", "RUBILAX", "ARMANT SHERAN SHARM"]));
  percedalChildren.forEach((name) => friendshipMany(name, tofuBrotherhood.concat(["GOULTARD", "NORA", "RUBILAX", "JORIS", "KÉRUBIM CRÉPIN", "ATCHAM CRÉPIN"])));
  friendship("ELELY DE PERCEDAL", ["COQUELINE"]);
  friendshipMany("KÉRUBIM CRÉPIN", tofuBrotherhood.concat(percedalFamily, [
    "GOULTARD",
    "RUBILAX",
    "INDIE DELAGRANDAVENTURE",
    "KHAN KARKASS",
    "BAKARA JURGEN",
    "JAHASH JURGEN",
    "LUIS"
  ]));
  siblings(ECAFLIP_LINEAGE.filter(([name]) => name !== "YAKUSHA").map(([name]) => name), "Fratrie du côté paternel");
  familyRelation("USH GALESH", "Demi-frère dans WAKFU Raiders", "YAKUSHA", "Demi-frère dans WAKFU Raiders");
  add("KÉRUBIM CRÉPIN", "family", "Fils adoptif", "JORIS");
  add("JORIS", "family", "Père adoptif", "KÉRUBIM CRÉPIN");
  friendshipMany("RUBILAX", tofuBrotherhood.concat(["GOULTARD"], percedalChildren));
  const forgottenBrotherhood = [
    "ATONE",
    "BOUILLON",
    "DESPERIA",
    "RIPULSE",
    "SIDAIRE",
    "DATHURA",
    "DARK VLAD",
    "COQUELINE",
    "BUMP",
    "ARPAGONE",
    "TOXINE",
    "KALI",
    "POO",
    "COMTE HAREBOURG",
    "SIPHO",
    "USH GALESH"
  ];
  tofuBrotherhood.concat(percedalChildren).forEach((name) => enemy(name, yugoEnemies));
  tofuBrotherhood.forEach((name) => enemy(name, ["MONSIEUR M"]));
  enemy("OROPO", forgottenBrotherhood);
  enemy("GOULTARD", ["KATAR"]);
  enemy("DARK VLAD", ["KATAR"]);
  removeEnemy("EFRIM", ["ATCHAM CRÉPIN", "KÉRUBIM CRÉPIN", "GRUFON"]);
  removeEnemy("NORA", ["QILBY"]);
  removeEnemy("KÉRUBIM CRÉPIN", ["NOX", "QILBY", "OROPO", "AURORA", "ROI OSAMODAS", "VAMPYRO", "OMBRAGE", "RASHA", "AERAFAL", "TERRAKOURIAL", "IGNEMIKHAL", "DARDONDAKAL", "GROUGALORASALAR", "RAZORTEMPS", "IGOLE", "PRINCE DE BRAKMAR"]);
  enemy("KÉRUBIM CRÉPIN", ["JULITH ABIGOR", "CIRE MOMORE"]);
  friendship("ADAMAÏ", yugoFriends.concat([
    "LANCEDUR",
    "ECHO",
    "DATHURA",
    "USH GALESH",
    "COQUELINE",
    "BUMP",
    "ARPAGONE",
    "KALI",
    "POO",
    "SIPHO"
  ]));
  enemy("ADAMAÏ", [
    "NOX",
    "OROPO",
    "QILBY",
    "RUSHU",
    "EFRIM",
    "ANATHAR",
    "TOXINE",
    "TOROSS MORDAL",
    "ROTALSTROM",
    "RAZORTEMPS",
    "PRINCE DE BRAKMAR",
    "IGOLE"
  ]);
  enemy("KARN", ["ÉLANTE", "YREHN"]);
  friendship("KARN", ["NIMODA"]);
  couple("LANCE DUR", "BELLADONE");
  parent("LANCE DUR", ["AGARD"], "Père");
  parent("BELLADONE", ["AGARD"], "Mère");
  friendship("LANCE DUR", ["ADAMAÏ"]);
  enemy("LANCE DUR", ["TOROSS MORDAL", "ROTALSTROM", "CIRE MOMORE"]);
  enemy("CIRE MOMORE", ["BISTE", "CADENCE", "CHAILLE", "MOUCHE"]);
  friendshipGroup(["BISTE", "CADENCE", "CHAILLE", "LANCE DUR", "MOUCHE"]);
  enemy("RUSHU", ["GOULTARD", "TRISTEPIN DE PERCEDAL", "QILBY"]);
  enemy("OGREST", ["YUGO", "TRISTEPIN DE PERCEDAL", "ÉVANGELYNE"]);
  enemy("REINES DE BONTA", ["YUGO", "PRINCE DE BRAKMAR"]);

  const percedalEnemiesToRemove = ["IGOLE", "NOX", "QILBY", "REMINGTON SMISSE", "GRANY SMISSE", "AURORA", "ROI OSAMODAS"];
  const percedalCloseFriendsToRemove = ["KÉRUBIM CRÉPIN", "JORIS JURGEN", "JORIS", "GRUFON", "ATCHAM CRÉPIN", "NORA"];
  const tofuExtendedFriendsToRemove = [
    "CHEVALIER JUSTICE",
    "FRIDA MOFETTE",
    "CHENE MOU",
    "BORDEGANN",
    "ELAINE & ENCRE NOIR",
    "MAUDE",
    "KRISS LA KRASS",
    "CORBEAU NOIR",
    "MOUMOUNE STROUD",
    "GRUFON",
    "ATCHAM CRÉPIN"
  ];
  const goultardFriendsToRemove = tofuExtendedFriendsToRemove.concat([
    "DRAGON COCHON",
    "XAV LE BOULANGER",
    "PRINCE ADALE",
    "ELELY DE PERCEDAL",
    "FLOPIN DE PERCEDAL",
    "PIN DE PERCEDAL",
    "TRISTEPIN DE PERCEDAL",
    "ÉVANGÉLYNE"
  ]);
  const primordialEnemyCleanup = [
    "ÉVANGÉLYNE",
    "AMALIA SHERAN SHARM",
    "GOULTARD",
    "JORIS JURGEN",
    "JORIS",
    "ATCHAM CRÉPIN",
    "GRUFON",
    "ELELY DE PERCEDAL",
    "FLOPIN DE PERCEDAL",
    "PIN DE PERCEDAL"
  ];
  const kerubimAtchamFriendCleanup = tofuExtendedFriendsToRemove.concat(["ATCHANTÉ"]);
  const ushFriends = forgottenBrotherhood.filter((name) => !["ATONE", "BOUILLON", "DESPERIA", "RIPULSE", "SIDAIRE", "BUMP", "USH GALESH"].includes(name));

  friendship("OTOMAÏ", ["GROUGALORAGRAN", "TRISTEPIN DE PERCEDAL", "RUEL STROUD", "ÉVANGÉLYNE", "AMALIA SHERAN SHARM"]);
  removeEnemy("QILBY", ["GRUFON", "ELELY DE PERCEDAL", "FLOPIN DE PERCEDAL", "PIN DE PERCEDAL", "JORIS", "JORIS JURGEN"]);
  enemy("QILBY", ["TOROSS MORDAL", "ANATHAR", "ROTALSTROM"]);
  removeEnemy("RUBILAX", gods);

  PRIMORDIAL_DRAGONS.forEach((dragon) => removeEnemy(dragon, primordialEnemyCleanup));
  PRIMORDIAL_DRAGONS.forEach((dragon) => relationship("friends", "OGREST", "Alliés lors du combat du Mont Zinit", dragon, "Allié lors du combat du Mont Zinit"));
  friendship("ARTY", ["GOULTARD"]);
  identity("ARTY", "IGNEMIKHAL");
  familyRelation("LOKUS", "Frère", "ORGONAX", "Frère");
  gods.forEach((god) => enemy(god, ["LA DÉESSE ÉLIATROPE", "GRAND DRAGON"]));

  removeFriend("TRISTEPIN DE PERCEDAL", ["ELELY DE PERCEDAL", "FLOPIN DE PERCEDAL", "PIN DE PERCEDAL", "GOULTARD"]);
  removeFriend("ÉVANGÉLYNE", ["ELELY DE PERCEDAL", "FLOPIN DE PERCEDAL", "PIN DE PERCEDAL", "GOULTARD"]);
  removeFriend("GOULTARD", goultardFriendsToRemove);
  removeEnemy("GOULTARD", PRIMORDIAL_DRAGONS.concat(["MONSIEUR M", "RAZORTEMPS", "COMTE HAREBOURG", "VAMPYRO", "AURORA", "ROI OSAMODAS", "REMINGTON SMISSE", "GRANY SMISSE", "NOX"]));
  enemy("GOULTARD", ["KARN"]);
  enemy("MÉDOROZIAM", ["DARK VLAD", "KATAR"]);

  percedalChildren.forEach((name) => removeEnemy(name, percedalEnemiesToRemove));
  enemy("ELELY DE PERCEDAL", ["TOXINE", "SIPHO", "POO", "USH GALESH"]);
  enemy("FLOPIN DE PERCEDAL", ["TOXINE", "SIPHO", "POO"]);
  replaceEnemies("PIN DE PERCEDAL", ["RASHA"]);
  removeFriend("PIN DE PERCEDAL", percedalCloseFriendsToRemove);

  ["KÉRUBIM CRÉPIN", "ATCHAM CRÉPIN"].forEach((name) => {
    removeFriend(name, kerubimAtchamFriendCleanup);
    friendship(name, ["LILOTTE"]);
  });
  ["KÉRUBIM CRÉPIN", "ATCHAM CRÉPIN", "JORIS JURGEN"].forEach((name) => removeEnemy(name, ["MONSIEUR M"]));
  enemy("KÉRUBIM CRÉPIN", ["MASKEMANE", "PERCIMOL"]);
  ["ATCHAM CRÉPIN", "JORIS JURGEN"].forEach((name) => enemy(name, ["MASKEMANE", "PERCIMOL", "REMINGTON SMISSE", "GRANY SMISSE"]));
  friendship("USH GALESH", ["MASKEMANE", "PERCIMOL", "REMINGTON SMISSE", "GRANY SMISSE"]);
  friendship("LOU", ["LILOTTE", "LUIS", "INDIE DELAGRANDAVENTURE"]);
  replaceEnemies("ATCHAM CRÉPIN", ["COMTE HAREBOURG", "JULITH ABIGOR", "MASKEMANE", "PERCIMOL"]);
  friendship("USH GALESH", ushFriends);

  removeEnemy("RASHA", ["JORIS", "JORIS JURGEN", "GRUFON", "ATCHAM CRÉPIN"]);
  removeEnemy("ANATHAR", ["PIN DE PERCEDAL", "FLOPIN DE PERCEDAL", "ELELY DE PERCEDAL", "JORIS", "JORIS JURGEN", "KÉRUBIM CRÉPIN", "GOULTARD"]);
  enemy("ANATHAR", ["REMINGTON SMISSE", "GRANY SMISSE"]);
  enemy("DJAUL", ["JIVA"]);
  add("ILYZAELLE", "friends", "Championne de", "JIVA");
  add("JIVA", "friends", "Championne", "ILYZAELLE");
  add("ILYZAELLE", "friends", "Allié bontarien", "AMAYIRO");
  add("AMAYIRO", "friends", "Mène la contre-offensive appelée par", "ILYZAELLE");
  enemy("ILYZAELLE", ["DJAUL", "OTO MUSTAM"]);
  add("OTO MUSTAM", "friends", "Maître spirituel", "DJAUL");
  add("DJAUL", "friends", "Disciple brakmarien", "OTO MUSTAM");
  add("OTO MUSTAM", "friends", "Mandaté par", "RUSHU");
  add("RUSHU", "friends", "Commandant choisi", "OTO MUSTAM");
  add("AMAYIRO", "friends", "Protecteur spirituel", "SILVOSSE");
  add("SILVOSSE", "friends", "Disciple", "AMAYIRO");
  friendship("AMAYIRO", ["JIVA"]);
  enemy("OTO MUSTAM", ["AMAYIRO", "REINES DE BONTA", "JIVA"]);

  éliotropes.forEach((name) => add(name, "family", "Père créateur", "YUGO"));
  add("YUGO", "family", "Créations", éliotropes);
  familyRelation("ADAMAÏ", "Frère de substitution", "OROPO", "Frère de substitution");
  couple("OROPO", "DAME ECHO");
  removeEnemy("OROPO", éliotropes);

  couple("BAKARA JURGEN", "KHAN KARKASS");
  enemy("JULITH ABIGOR", ["BAKARA JURGEN", "KHAN KARKASS", "ATCHAM CRÉPIN", "DARDONDAKAL"]);
  friendship("JORIS JURGEN", ["YUGO", "ADAMAÏ", "AMALIA SHERAN SHARM", "ROI SHERAN SHARM", "ARMANT SHERAN SHARM", "REINES DE BONTA", "PRINCE DE BRAKMAR", "TRISTEPIN DE PERCEDAL", "ÉVANGÉLYNE", "GOULTARD", "ELELY DE PERCEDAL", "FLOPIN DE PERCEDAL", "PIN DE PERCEDAL"]);
  familyRelation("JORIS JURGEN", "Père adoptif durant son enfance", "KÉRUBIM CRÉPIN", "Fils adoptif qu’il a élevé");
  parent("JORIS JURGEN", ["ATCHAM CRÉPIN", "KÉRUBIM CRÉPIN"], "Père adoptif après la réincarnation", "Fils adoptifs après leur réincarnation");
  replaceEnemies("JORIS JURGEN", ["RAZORTEMPS", "NOX", "OGREST", "COMTE HAREBOURG", "MASKEMANE", "PERCIMOL", "REMINGTON SMISSE", "GRANY SMISSE", "TOROSS MORDAL", "ROTALSTROM"]);
  enemy("ROI SHERAN SHARM", ["NOX", "RAZORTEMPS", "QILBY", "OGREST"]);
  clearBidirectional("IGOLE", "enemies", "Ennemis");
  clearBidirectional("IGOLE", "friends", "Amis");

  clearBidirectional("GRUFON", "enemies", "Ennemis");
  enemy("GRUFON", ["RUSHU"]);
  clearBidirectional("GRUFON", "friends", "Amis");
  friendship("GRUFON", ["YUGO", "ADAMAÏ", "RUEL STROUD", "TRISTEPIN DE PERCEDAL", "ÉVANGELYNE"]);

  clearBidirectional("DRAGON COCHON", "friends", "Amis");
  friendship("DRAGON COCHON", ["TRISTEPIN DE PERCEDAL"]);

  removeEnemy("OGREST", ["JORIS", "JORIS JURGEN", "ÉVANGELYNE", "ROI SHERAN SHARM"]);

  clearBidirectional("DARK VLAD", "friends", "Amis");

  friendship("OMBRAGE", ["VAMPYRO"]);
  removeEnemy("OMBRAGE", ["ADAMAÏ", "GOULTARD", "GRUFON", "ELELY DE PERCEDAL", "FLOPIN DE PERCEDAL"]);

  const forgottenFamilyFriends = ["DAME ECHO", "DATHURA", "COQUELINE", "BUMP", "ARPAGONE", "KALI", "SIPHO", "POO", "COMTE HAREBOURG", "USH GALESH"];
  friendshipGroup(forgottenFamilyFriends);
  friendship("DAME ECHO", forgottenBrotherhood.filter((name) => name !== "TOXINE" && name !== "DAME ECHO"));
  clearBidirectional("TOXINE", "friends", "Amis");
  removeEnemy("TOXINE", ["ELELY DE PERCEDAL"]);
  enemy("TOXINE", ["DAME ECHO"]);
  replaceEnemies("DAME ECHO", gods);
  gods.forEach((god) => remove(god, "enemies", "Ennemis", "DAME ECHO"));
  enemy("DAME ECHO", ["TOXINE", "RIPULSE", "GEIN"]);
  removeFriend("DAME ECHO", ["RIPULSE"]);
  enemy("OROPO", ["RIPULSE"]);
  parent("DÉESSE ÉNIRIPSA", ["DAME ECHO"], "Mère");

  enemy("CIRE MOMORE", ["AGARD", "BISTE", "CADENCE", "CHAILLE", "MOUCHE", "ADAMAÏ"]);

  familyRelation("IZ", "Fille", "CROCRO", "Père");

  familyRelation("ROI OSAMODAS", "Fille", "AURORA", "Père");
  familyRelation("ROI OSAMODAS", "Beau-fils", "ARMANT SHERAN SHARM", "Beau-père");
  replaceEnemies("ROI OSAMODAS", ["TOROSS MORDAL", "ROTALSTROM", "YUGO", "AMALIA SHERAN SHARM"]);

  add("AURORA", "family", "Belle-sœur", "AMALIA SHERAN SHARM");
  add("AMALIA SHERAN SHARM", "family", "Belle-sœur", "AURORA");
  add("AURORA", "family", "Beau-père", "ROI SHERAN SHARM");
  add("ROI SHERAN SHARM", "family", "Belle-fille", "AURORA");
  friendship("AURORA", ["REINES DE BONTA"]);
  replaceEnemies("AURORA", ["YUGO", "AMALIA SHERAN SHARM", "TOROSS MORDAL", "ROTALSTROM"]);

  replaceEnemies("ARMANT SHERAN SHARM", ["NOX", "RAZORTEMPS", "OGREST", "QILBY", "TOROSS MORDAL", "ROTALSTROM"]);
  add("ARMANT SHERAN SHARM", "family", "Beau-père", "ROI OSAMODAS");
  add("ROI OSAMODAS", "family", "Beau-fils", "ARMANT SHERAN SHARM");
  removeFriend("ARMANT SHERAN SHARM", ["JORIS"]);
  friendship("ARMANT SHERAN SHARM", ["JORIS JURGEN"]);

  friendship("LUIS", ["JORIS JURGEN", "ATCHAM CRÉPIN"]);
  enemy("LUIS", ["JULITH ABIGOR"]);

  friendship("DÉESSE CRA", ["ÉVANGELYNE", "TRISTEPIN DE PERCEDAL", "PIN DE PERCEDAL"]);
  friendship("DIEU ÉNUTROF", ["RUEL STROUD", "ÉVANGELYNE", "TRISTEPIN DE PERCEDAL"]);
  familyRelation("ÉLANTE", "Lien fusionnel", "YREHN", "Lien fusionnel");
  friendship("MIRANDA", ["GRUFON", "ÉVANGELYNE", "AMALIA SHERAN SHARM", "RUEL STROUD"]);
  friendship("CORBEAU NOIR", ["GRUFON"]);
  friendship("KABROK", ["TRISTEPIN DE PERCEDAL", "ÉVANGELYNE", "AMALIA SHERAN SHARM", "RUEL STROUD", "ADAMAÏ", "YUGO"]);
  add("MADAGASKAN", "family", "Beau-fils", "TRISTEPIN DE PERCEDAL");
  add("TRISTEPIN DE PERCEDAL", "family", "Beau-père", "MADAGASKAN");

  add("ALIBERT", "family", "Fils adoptifs", ["CHIBI", "GROUGALORAGRAN"]);
  add("CHIBI", "family", "Père adoptif", "ALIBERT");
  add("GROUGALORAGRAN", "family", "Père adoptif", "ALIBERT");
  friendship("ALIBERT", ["RUEL STROUD", "TRISTEPIN DE PERCEDAL", "ADAMAÏ", "ÉVANGELYNE", "AMALIA SHERAN SHARM", "ROI SHERAN SHARM", "ELELY DE PERCEDAL", "FLOPIN DE PERCEDAL", "PIN DE PERCEDAL"]);
  enemy("ALIBERT", ["NOX"]);

  familyRelation("RUEL STROUD", "Famille", "MOUMOUNE STROUD", "Famille");
  enemy("LES MISS MOCHES", ["TRISTEPIN DE PERCEDAL", "RUEL STROUD", "ÉVANGELYNE", "AMALIA SHERAN SHARM", "YUGO"]);
  enemy("DRAGON COCHON", ["YUGO", "RUEL STROUD", "AMALIA SHERAN SHARM", "ÉVANGELYNE"]);
  friendship("PANDIEGO DE LA VEGA", ["AMALIA SHERAN SHARM", "RUEL STROUD", "ÉVANGELYNE", "TRISTEPIN DE PERCEDAL", "YUGO"]);
  add("DJAUL", "family", "Création", "BOLGROT");
  add("AGUABRIAL", "family", "Création", "BOLGROT");
  add("BOLGROT", "family", "Créateurs", ["DJAUL", "AGUABRIAL"]);
  couple("BETHEL AKARNA", "MÉRIANA");
  add("BETHEL AKARNA", "friends", "Ramené par", "RAVAL");
  add("RAVAL", "friends", "Ressuscité", "BETHEL AKARNA");
  add("BETHEL AKARNA", "friends", "Allié", "SOLAR");
  add("SOLAR", "friends", "Allié", "BETHEL AKARNA");
  removeFriend("XAV LE BOULANGER", ["ATCHAM CRÉPIN", "KÉRUBIM CRÉPIN", "JORIS", "JORIS JURGEN"]);
  friendshipGroup(["AGARD", "CHAILLE", "BISTE", "MOUCHE"]);

  // Les Chevaliers Noirs, DOFUS Monster t. 3 : synopsis Ankama repris par les libraires.
  // Les rôles concernent les cinq porteurs originels des Tourmenteurs.
  const originalTourmenteurs = ["CHEVALIER TÉNÈBRES", "CHEVALIER FLAMME", "CHEVALIER GOUTTE", "CHEVALIER NUAGE", "CHEVALIER FEUILLE"];
  parent("COMTE SAVERNE", originalTourmenteurs, "Père");
  siblings(originalTourmenteurs, "Frères");
  originalTourmenteurs.forEach((knight) => {
    familyRelation("ISSERING", "Fils adoptifs", knight, "Père adoptif");
    familyRelation("BABALU", "Frères par adoption", knight, "Frère par adoption");
    relationship("enemies", knight, "Affrontement avec leur père adoptif", "ISSERING", "Révolte des fils adoptifs");
  });
  familyRelation("ISSERING", "Fils", "BABALU", "Père");
  couple("ISSERING", "LYSSE", "Époux");
  relationship("enemies", "ISSERING", "Comte vaincu", "COMTE SAVERNE", "Adversaire envoyé par Clustus");

  // Manga DOFUS, éditions doubles t. 2, 4, 9-12 et figurine Arty (Ankama Shop).
  // https://www.ankama-shop.com/fr/49-mangas-dofus
  familyRelation("CRAIL", "Petit-fils de cœur", "ARTY", "Grand-père de cœur");
  relationship("enemies", "MANY", "Victime", "CRAIL", "Meurtrier");
  relationship("enemies", "ARTY", "Adversaire poursuivi pour venger Crail", "MANY", "Poursuivant");
  relationship("enemies", "ARTY", "Duel à Bonta", "GOULTARD");
  relationship("friends", "ARTY", "Compagnons de quête", "DODGE", "Compagnon de quête");
  relationship("friends", "ARTY", "Compagnons de quête", "LILY", "Compagnon de quête");
  relationship("friends", "ARTY", "Compagnons de quête", "EJIPE", "Compagnon de quête");
  relationship("friends", "ARTY", "Allié pendant la quête du Dofus Turquoise", "VIL SMISSE");
  relationship("friends", "GOULTARD", "Compagnons de voyage", "DODGE");
  familyRelation("GOULTARD", "Demi-frère", "CORNU MOLLU", "Demi-frère");
  relationship("enemies", "CORNU MOLLU", "Duel", "DIEU IOP");
  ["KATAR", "LÉTHALINE SIGISBUL", "ALA BABI"].forEach((plotter) => {
    relationship("enemies", plotter, "Cible du complot autour des Dofus", "ARTY", "Complice du complot autour des Dofus");
  });
  relationship("friends", "CLUSTUS SHERAN SHARM", "Appui à leur quête", "ARTY", "Allié de la quête");
  relationship("friends", "CLUSTUS SHERAN SHARM", "Appui à leur quête", "GOULTARD", "Allié de la quête");

  // DOFUS Monster, Nomekop et Brumen Tinctorias, notices Ankama Éditions.
  // https://www.ankama-shop.com/fr/dofus/115-dofus-monster-nomekop-le-crapoteur.html
  familyRelation("ROKKO", "Sœur", "ANEMIA", "Frère");
  relationship("couples", "NOMEKOP", "Bien-aimée", "ANEMIA", "Amoureux d’Anemia");
  relationship("enemies", "ROKKO", "Rival de l’écathlon", "NOMEKOP");
  relationship("enemies", "RISH CLAYMORE", "Cible de la traque", "BRUMEN TINCTORIAS", "Commanditaire de la traque");
  friendship("BRUMEN TINCTORIAS", ["FERUOR MITHRIDATE"]);
  relationship("couples", "BRUMEN TINCTORIAS", "Amour de jeunesse", "SACHA", "Amoureux de Sacha");

  // DOFUS Arena t. 2 et 4, notices Ankama Éditions.
  friendship("PYM EOLIATH", ["WENDY"]);
  relationship("enemies", "MINUIT", "Personne traquée", "PYM EOLIATH", "Poursuivante");
  relationship("enemies", "MINUIT", "Personne enlevée", "WENDY", "Ravisseuse");

  // Remington intégrale, p. 4-5, et synopsis des éditions Ankama.
  // La filiation de Grany et sa transformation viennent du récit du site.
  // https://www.ankama-shop.com/upload/visio/9791033570400_Remington_Integrale.pdf
  parent("KOUTO SMISSE", ["REMINGTON SMISSE", "GRANY SMISSE"], "Père");
  siblings(["REMINGTON SMISSE", "GRANY SMISSE"], "Frère");
  relationship("enemies", "USH GALESH", "Transformé en Chacha", "GRANY SMISSE", "Auteur de sa transformation");

  // DOFUS Livre I : Julith, dossier de presse, fiches Joris, Lilotte et Atcham.
  // https://medias.unifrance.org/medias/205/86/153293/presse/dofus-book-1-julith-presskit-french.pdf#page=4
  relationship("friends", "JORIS JURGEN", "Meilleure amie", "LILOTTE", "Meilleur ami");
  relationship("enemies", "ATCHAM CRÉPIN", "Rivalité fraternelle", "KÉRUBIM CRÉPIN");
  relationship("friends", "JULITH ABIGOR", "Alliance de circonstance contre Kerubim", "ATCHAM CRÉPIN");
  familyRelation("BAKARA JURGEN", "Neveu", "JORIS JURGEN", "Tante");
  parent("JUVENCE JURGEN", ["JAHASH JURGEN", "BAKARA JURGEN"], "Père");

  // WAKFU saisons 1 à 4, notices Canal+, TV5MONDE+ et France TV.
  // https://www.tv5mondeplus.com/fr/jeunesse/a-partir-de-9-ans/wakfu
  relationship("enemies", "GROUGALORAGRAN", "Affrontement sur l’île d’Oma", "NOX");
  relationship("friends", "GOULTARD", "Disciple", "TRISTEPIN DE PERCEDAL", "Maître d’armes");
  relationship("enemies", "TRISTEPIN DE PERCEDAL", "Épreuve du gardien", "RUBILAX");
  relationship("enemies", "GOULTARD", "Affrontement", "RUBILAX");
  relationship("enemies", "CHEVALIER JUSTICE", "Poursuite liée à son père", "RUBILAX");
  relationship("friends", "RUEL STROUD", "Ancien ami", "PHIL HARMONIC");
  removeEnemy("QILBY", ["RUSHU"]);
  relationship("friends", "QILBY", "Pacte de circonstance", "RUSHU");
  relationship("friends", "ADAMAÏ", "Alliance temporaire avec la Fratrie", "OROPO");
  relationship("friends", "DATHURA", "Personne secourue", "YUGO", "Lui vient en aide");
  relationship("enemies", "DATHURA", "La manipule", "OROPO", "Manipulée puis opposée à lui");
  relationship("enemies", "DARK VLAD", "Duel dans la tour d’Oropo", "TRISTEPIN DE PERCEDAL");
  relationship("enemies", "BUMP", "Combat de l’épreuve Féca", "YUGO");
  relationship("enemies", "OROPO", "Trouve l’Éliacube placé sur sa route", "NOX", "Instigateur indirect");
  friendship("YUGO", ["ADAMAÏ"]);
  relationship("friends", "ALIBERT", "Tofu dont il prend soin", "AZ", "Personne qui prend soin de lui");
  relationship("friends", "NORA", "Sauvetage de leur mère", "EFRIM");
  removeFriend("QILBY", ["ORGONAX", "LOKUS"]);
  relationship("enemies", "QILBY", "Épreuve par le combat", "LOKUS");
  relationship("friends", "QILBY", "Personne secourue face aux Nécromes", "YUGO", "Le secourt face aux Nécromes");
  remove("RUEL STROUD", "family", "Famille", "MOUMOUNE STROUD");
  remove("MOUMOUNE STROUD", "family", "Famille", "RUEL STROUD");
  familyRelation("MOUMOUNE STROUD", "Petit-fils qu’elle a élevé", "RUEL STROUD", "Grand-mère qui l’a élevé");
  couple("RUEL STROUD", "ARPAGONE", "Époux séparés");
  parent("CABOTINE", ["GOULTARD"], "Mère");
  couple("NOX", "GALANTHE", "Époux");
  parent("NOX", ["QUARTZ", "AIGUILLE", "PULSAR"], "Père");
  parent("GALANTHE", ["QUARTZ", "AIGUILLE", "PULSAR"], "Mère");
  siblings(["QUARTZ", "AIGUILLE", "PULSAR"], "Fratrie");

  // Manga WAKFU t. 2-5 et La Grande Vague t. 2-3 (Ankama Éditions).
  // https://www.ankama-shop.com/upload/visio/9791033505402_WAKFU_Manga_05.pdf
  ["CHIBI", "GROUGALORAGRAN"].forEach((hostage) => {
    relationship("enemies", "JIVA", "Captif", hostage, "Ravisseuse");
  });
  relationship("enemies", "JIVA", "Chantage autour des jumeaux", "YUGO");
  relationship("couples", "ULGRUDE", "Déclare son amour à Jiva", "JIVA", "Reçoit sa déclaration d’amour");
  relationship("friends", "JIVA", "Personne qu’elle tente de ramener à la vie", "ULGRUDE", "Tente de le ramener à la vie");
  relationship("enemies", "GROUGALORASALAR", "Personne empoisonnée", "YUGO", "Auteur de son empoisonnement");
  relationship("enemies", "GROUGALORASALAR", "Opposition après l’empoisonnement de Yugo", "AMALIA SHERAN SHARM");

  // Ogrest t. 2-4 et WAKFU TCG, Bonta & Brâkmar, carte 131.
  relationship("couples", "OGREST", "Bien-aimée", "DATHURA", "Amoureux de Dathura");
  relationship("friends", "OTOMAÏ", "Proximité et médiation auprès d’Ogrest", "DATHURA");
  relationship("friends", "OGREST", "Accompagnement de circonstance", "MALEC");
  relationship("enemies", "COMTE HAREBOURG", "Son attaque entraîne son sacrifice", "PILI", "Attaquant");
  familyRelation("LARENTIA", "Fille", "LUPA", "Parent");
  parent("DÉESSE SACRIEUR", ["LUPA"], "Mère");
  siblings(["LUPA", "KALI"], "Demi-sœur");

  // La Dernière Aventure du Comte Lance Dur, dossier France TV et fiche de la compagnie.
  // https://www.francetvpro.fr/contenu-de-presse/55384101
  familyRelation("LANCE DUR", "Petite-fille", "OZIE", "Grand-père");
  familyRelation("BELLADONE", "Petite-fille", "OZIE", "Grand-mère");
  parent("AGARD", ["OZIE"], "Père");
  remove("LANCE DUR", "couples", "Couple", "BELLADONE");
  remove("BELLADONE", "couples", "Couple", "LANCE DUR");
  couple("LANCE DUR", "BELLADONE", "Anciens époux");
  relationship("friends", "BELLADONE", "Bénéficiaire de son aide au dernier combat", "LANCE DUR", "Lui apporte de l’aide au dernier combat");
  couple("LANCE DUR", "CADENCE", "Amants dans leur jeunesse");
  relationship("enemies", "LANCE DUR", "Assaut des Nécromes à Albuera", "ROTALSTRÖM");

  // Bestiale, épisodes 4, 5 et 7 (résumés ADN), et récit du site pour le dénouement.
  // https://animationdigitalnetwork.com/video/1270-bestiale/28480-episode-7
  removeFriend("NIMODA", ["KARN"]);
  relationship("friends", "NIMODA", "Accord de circonstance", "KARN");
  relationship("enemies", "NIMODA", "Affrontement après leur marché", "KARN");
  relationship("enemies", "NIMODA", "Affrontement entre sœurs", "YREHN");
  relationship("friends", "NIMODA", "Réconciliation entre sœurs", "YREHN");
  relationship("friends", "YREHN", "Alliance de circonstance pour sauver l’Élante", "KARN");
  relationship("friends", "YREHN", "Créature protégée", "ÉLANTE", "Gardienne");
  parent("NIMODA", ["ORBIN"], "Mère");
  familyRelation("YREHN", "Neveu", "ORBIN", "Tante");
  relationship("enemies", "NIMODA", "Tentative de sacrifice", "ÉLANTE", "Menace de sacrifice");

  familyRelation("ALLISTER", "Frère", "FALLANSTER", "Frère");
  couple("MÉLO", "SHO BUBU", "Époux");
  relationship("friends", "NOIR JACK", "Ancienne élève", "LILY", "Ancien maître");

  // Welsh & Shedar, fiches de la coproduction et collection Ankama.
  // https://welshandshedar-anime.com/#character
  // https://www.ankama-shop.com/fr/1573-welsh-shedar
  familyRelation("MAMA COQUILLETTE", "Enfant élevé", "WELSH", "Mère de cœur");
  // Révélations de Welsh & Shedar, épisodes 9 à 12 (transcriptions Subtitle Cat).
  parent("ZABELLE SHERAN SHARM", ["SHEDAR"], "Tante et mère adoptive", "Neveu élevé comme son fils");
  parent("CANNELLE", ["WELSH", "SHEDAR"], "Père");
  parent("ANNETTE SHERAN SHARM", ["WELSH", "SHEDAR"], "Mère");
  couple("ANNETTE SHERAN SHARM", "CANNELLE", "Époux");
  familyRelation("WELSH", "Frère cadet", "SHEDAR", "Frère aîné");
  familyRelation("ZABELLE SHERAN SHARM", "Frère", "CANNELLE", "Sœur");
  relationship("friends", "WELSH", "Amie d’enfance", "BÉCHAMEL", "Ami d’enfance");
  relationship("friends", "WELSH", "Guide et mentor", "JORIS JURGEN", "Personne secourue puis guidée");
  relationship("friends", "WELSH", "Compagnon de voyage", "KHAN KARKASS");
  relationship("friends", "WELSH", "Chat du foyer", "MOU", "Compagnon du foyer");
  relationship("friends", "WELSH", "Frère et allié", "SHEDAR");
  relationship("enemies", "WELSH", "Assaillant de Brassica", "ASALAR", "Personne attaquée");
  relationship("enemies", "WELSH", "Adversaire", "ZABELLE SHERAN SHARM");
  relationship("friends", "ZABELLE SHERAN SHARM", "Dragon protecteur", "ASALAR", "Reine protégée");

  // DOFUS 3, La Bellaphone endormie, objectifs de quête et souvenirs documentés.
  // https://openddb.dev/quests/2552-la-bellaphone-endormie
  // https://www.dofuspourlesnoobs.com/la-bellaphone-endormie.html
  ["GUIRA", "ELIL", "NINMA", "ERESH", "UTU"].forEach((sister) => {
    familyRelation("TIAMA", "Sœurs bellaphones", sister, "Sœur bellaphone");
    relationship("enemies", "TIAMA", "Trahison et affrontement des sœurs", sister, "Affrontement contre Tiama");
  });
  siblings(["ERESH", "UTU"], "Sœur jumelle");
  siblings(["NINMA", "ELIL"], "Sœur bellaphone");
  relationship("friends", "TIAMA", "Protégée, considérée comme sa fille", "UTU", "Protectrice");

  // Livres du jeu, quête Extinction des feux, et livret Krosmaster Frigost, p. 2.
  // https://openddb.dev/quests/1654-extinction-des-feux
  // https://staticns.ankama.com/comm/news/akiba-manga/www/09_2013/livret-regles-frigost-fr-web.pdf#page=2
  friendship("AGUABRIAL", ["EREZIAH MELKEWEL"]);
  relationship("friends", "RYKKE ERREL", "Ancien ami", "BOLGROT");
  relationship("enemies", "RYKKE ERREL", "Duel fatal", "BOLGROT");
  couple("RYKKE ERREL", "HELSÉPHINE", "Relation amoureuse");
  relationship("enemies", "BOLGROT", "Victime", "HELSÉPHINE", "Meurtrier");
  familyRelation("CROCABULIA", "Fils selon la légende", "CROCOBURIO", "Mère selon la légende");
  familyRelation("GROUGALORASALAR", "Fils selon la légende", "CROCOBURIO", "Père selon la légende");
  relationship("enemies", "CROULAKLAKOSS", "Combat à Bonta selon la légende", "GROUGALORASALAR");
  relationship("enemies", "DJAUL", "Comte dont il maudit la clepsydre", "COMTE HAREBOURG", "Auteur de la malédiction de Frigost");
  relationship("enemies", "DJAUL", "Victime", "SOLAR", "Meurtrier");
  familyRelation("AMAYIRO", "Neveu", "DIKE TARAK", "Oncle");
  friendship("ROSAL", ["SILOUATE"]);
  relationship("enemies", "DOMEN", "Disputes au sein de Brâkmar", "RALGEN");

  // WAKFU S2E20 et Tangomango : distinguer les personnages de la vignette commune.
  familyRelation("ENCRE NOIRE", "Fille adoptive", "ELAINE", "Père adoptif");

  // Relations décrites dans les biographies et récits bibliographiés du site.
  couple("MIRANDA", "KABROK", "Époux");
  remove("MIRANDA", "couples", "Couple", "KABROK");
  remove("KABROK", "couples", "Couple", "MIRANDA");
  couple("BORDÉGANN", "ALIA", "Fiancés");
  couple("PROSPERUS ELEMENTOR", "DAME JHESSICA", "Amants");
  couple("BROUCE BOULGOURE", "KASSIOPÉE BAINE", "Époux");
  couple("MIDI", "MINUIT", "Époux");
  couple("MISSIZ FRIZZ", "VICTOR FRIZZ", "Époux");
  relationship("enemies", "MISSIZ FRIZZ", "Époux assassiné", "VICTOR FRIZZ", "L’a assassiné");
  couple("VICKS VAPOLOUME", "ALIZÉ", "Époux");
  relationship("enemies", "VICKS VAPOLOUME", "Cible de la chasse à la prime", "MASKEMANE", "Chasseur de primes");
  relationship("friends", "VICKS VAPOLOUME", "Alliance après la traque", "MASKEMANE");
  couple("CLUSTUS SHERAN SHARM", "GROUKAKOSS", "Époux");
  parent("BALBOSUS SHERAN SHARM", ["CLUSTUS SHERAN SHARM"], "Père");
  couple("ROI SHERAN SHARM", "REINE SHERAN SHARM", "Époux");
  parent("REINE SHERAN SHARM", ["AMALIA SHERAN SHARM", "ARMANT SHERAN SHARM"], "Mère");
  relationship("couples", "COMTE HAREBOURG", "Projet de mariage interrompu", "AMALIA SHERAN SHARM");
  relationship("enemies", "AURORA", "Rivalité de succession", "AMALIA SHERAN SHARM");

  // Cire Momore, webtoon et récit du site.
  familyRelation("ÉPHÈDRE", "Fille", "LYSMÉE", "Mère");
  couple("LYSMÉE", "GUSTAV BAUER", "Amour contrarié");
  relationship("enemies", "LYSMÉE", "Mère qu’elle tente d’empoisonner", "ÉPHÈDRE", "Fille qu’elle condamne au pacte");
  familyRelation("LYSMÉE", "Identité après la malédiction", "CIRE MOMORE", "Identité avant la malédiction");
  relationship("enemies", "CIRE MOMORE", "Victime de l’armure", "GUSTAV BAUER", "L’a tué après sa malédiction");

  // Lignée du Vulbis et Songes Infinis.
  parent("TERRAKOURIAL", ["TYLEZIA"], "Père");
  familyRelation("DIEU OSAMODAS", "Fille adoptive", "TYLEZIA", "Père adoptif");
  parent("TYLEZIA", ["TYZERION"], "Mère");
  relationship("enemies", "CROCABULIA", "Dragon exécuté sur ordre d’Osamodas", "TYZERION", "Exécutrice");
  relationship("enemies", "DIEU OSAMODAS", "Dragon dont il ordonne la mort", "TYZERION", "Commanditaire de son exécution");
  parent("PRYSMARADOTH", ["DRACONIROS", "SPIRITIA"], "Père");
  familyRelation("DRACONIROS", "Demi-sœur", "SPIRITIA", "Demi-frère");

  alias("GRAND DRAGON", "LE GRAND DRAGON");
  alias("LA DÉESSE ÉLIATROPE", "DÉESSE ÉLIATROPE");
  alias("LA DÉESSE ÉLIATROPE", "GRANDE DÉESSE");
  alias("DÉESSE PANDA", "DÉESSE PANDAWA");
  alias("KÉRUBIM CRÉPIN", "KÉRUBIM");
  alias("LANCE DUR", "LANCEDUR");
  alias("TRISTEPIN DE PERCEDAL", "TRISTEPIN");

  return relations;
}

function addUnique(values, value) {
  if (value && !values.includes(value)) {
    values.push(value);
  }
}

function normalizeRelationName(value) {
  return cleanLabel(value)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toUpperCase();
}

function straightenAffinityLinks(svg) {
  Array.from(svg.querySelectorAll('path[fill="none"][stroke]')).forEach((path) => {
    const straightPath = makeRectilinearPath(path.getAttribute("d") || "");
    if (!straightPath) {
      return;
    }

    path.setAttribute("d", straightPath);
    path.setAttribute("stroke-linejoin", "round");
  });
}

function makeRectilinearPath(value) {
  const numbers = value.match(/-?\d+(?:\.\d+)?/g)?.map(Number);
  if (!numbers || numbers.length < 8 || !/\bC\b/i.test(value)) {
    return null;
  }

  const start = { x: numbers[0], y: numbers[1] };
  const firstControl = { x: numbers[2], y: numbers[3] };
  const secondControl = { x: numbers[4], y: numbers[5] };
  const end = { x: numbers[numbers.length - 2], y: numbers[numbers.length - 1] };
  const turnY = Math.abs(firstControl.y - secondControl.y) <= 2
    ? firstControl.y
    : (start.y + end.y) / 2;

  if (Math.abs(start.x - end.x) <= 2 || Math.abs(start.y - end.y) <= 2) {
    return `M ${formatPathNumber(start.x)} ${formatPathNumber(start.y)} L ${formatPathNumber(end.x)} ${formatPathNumber(end.y)}`;
  }

  return [
    `M ${formatPathNumber(start.x)} ${formatPathNumber(start.y)}`,
    `V ${formatPathNumber(turnY)}`,
    `H ${formatPathNumber(end.x)}`,
    `V ${formatPathNumber(end.y)}`
  ].join(" ");
}

function formatPathNumber(value) {
  return Number(value.toFixed(3)).toString();
}

function buildLinks(path, nodes) {
  const from = path.getAttribute("data-affinity-from");
  const to = path.getAttribute("data-affinity-to");
  if (from && to) {
    return [{ path, from, to }];
  }

  const linkedNodes = new Map();
  getPathPoints(path.getAttribute("d") || "").forEach((point) => {
    const node = nearestNode(point, nodes);
    if (node) {
      linkedNodes.set(node.id, node);
    }
  });

  const linkedIds = Array.from(linkedNodes.keys());
  if (linkedIds.length < 2) {
    return [];
  }

  const links = [];
  linkedIds.forEach((from, fromIndex) => {
    linkedIds.slice(fromIndex + 1).forEach((to) => {
      links.push({ path, from, to });
    });
  });
  return links;
}

function getPathPoints(value) {
  const tokens = value.match(/[a-zA-Z]|-?\d*\.?\d+/g) || [];
  const points = [];
  let command = "";
  let current = { x: 0, y: 0 };
  let index = 0;

  function readNumber() {
    return Number(tokens[index++]);
  }

  while (index < tokens.length) {
    if (/^[a-zA-Z]$/.test(tokens[index])) {
      command = tokens[index++];
    }

    if (command === "M" || command === "L") {
      current = { x: readNumber(), y: readNumber() };
      points.push({ ...current });
    } else if (command === "H") {
      current = { x: readNumber(), y: current.y };
      points.push({ ...current });
    } else if (command === "V") {
      current = { x: current.x, y: readNumber() };
      points.push({ ...current });
    } else {
      break;
    }
  }

  return points;
}

function nearestNode(point, nodes) {
  let best = null;
  let bestDistance = Number.POSITIVE_INFINITY;

  nodes.forEach((node) => {
    const distance = Math.hypot(point.x - node.center.x, point.y - node.center.y);
    if (distance < bestDistance) {
      best = node;
      bestDistance = distance;
    }
  });

  return bestDistance <= 130 ? best : null;
}

function cleanLabel(value) {
  return value.replace(/[✦◆◇★☆?]/g, "").replace(/\s+/g, " ").trim();
}

function escapeHtml(value) {
  return window.KROSMOZ?.helpers?.escapeHtml?.(value) ?? String(value);
}

function cleanDisplayLabel(value, size = 0) {
  if ((size === 11 || size === 9) && /(?:[ÉE]poux|[ÉE]pouse)/i.test(value)) {
    return "Couple";
  }

  return value;
}

function slugify(value) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

window.KrosmozAffinities = {
  sections: AFFINITY_SECTIONS,
  loadPortrait: loadAffinityPortrait,
  getRelations(name) {
    return getAffinityRelations(name, []);
  },
  getIcon(name) {
    return getAffinityIconForName(name);
  },
  getIconCaption(name) {
    return getAffinityPortraitCaption(name);
  },
  normalizeName(name) {
    return normalizeRelationName(name);
  }
};
