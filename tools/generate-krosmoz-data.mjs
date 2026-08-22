/*
 * Générateur des données Krosmoz Fighting.
 * Lit data/krosmoz-fighting/_extracted.json (produit par l'extraction des pages),
 * préserve les entrées existantes et génère tous les combattants, lieux et artefacts
 * manquants avec un équilibrage heuristique.
 */
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { applyTiers, loadTierMap } from "../scripts/krosmoz-fighting/tier-apply.mjs";

const root = process.cwd();

// ---------------------------------------------------------------------------
// Extraction des pages du site
// ---------------------------------------------------------------------------

function readPages(dir, predicate) {
  const fullDir = join(root, dir);
  return readdirSync(fullDir)
    .filter((file) => file.endsWith(".html"))
    .filter((file) => predicate(file))
    .map((file) => {
      const html = readFileSync(join(fullDir, file), "utf8");
      return { id: file.replace(/\.html$/, ""), html };
    });
}

function extractValue(html, label) {
  const match = html.match(new RegExp(
    `<div class="info-label">${label}</div>\\s*<div class="info-value">([^<]*)</div>`,
    "i"
  ));
  return match ? match[1].trim() : "";
}

function extractHero(html, nameClass, subtitleClass) {
  const name = html.match(new RegExp(`<h1 class="${nameClass}">([^<]*)</h1>`, "i"));
  const subtitle = html.match(new RegExp(`<p class="${subtitleClass}">([^<]*)</p>`, "i"));
  return {
    name: name ? name[1].trim() : "",
    subtitle: subtitle ? subtitle[1].trim() : ""
  };
}

function extractOgImage(html) {
  const match = html.match(/<meta property="og:image" content="([^"]+)">/i);
  return match ? match[1].trim() : "";
}

const regionFolders = new Set(
  readdirSync(join(root, "assets", "regions"), { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
);

const characters = readPages("pages/personnages", (file) => file !== "personnages.html").map(({ id, html }) => {
  const hero = extractHero(html, "hero-name", "hero-subtitle");
  return {
    id,
    name: hero.name,
    subtitle: hero.subtitle,
    image: extractOgImage(html),
    classe: extractValue(html, "Classe"),
    role: extractValue(html, "Rôle"),
    groupe: extractValue(html, "Groupe"),
    univers: extractValue(html, "Univers")
  };
});

const regions = readPages("pages/regions", (file) => {
  const id = file.replace(/\.html$/, "");
  return regionFolders.has(id);
}).map(({ id, html }) => {
  const hero = extractHero(html, "hero-name region-hero-name", "hero-subtitle region-hero-subtitle");
  return { id, name: hero.name, subtitle: hero.subtitle };
});

const extracted = { characters, regions };
writeFileSync(join(root, "data", "krosmoz-fighting", "_extracted.json"), JSON.stringify(extracted, null, 2));

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function decodeEntities(value) {
  return String(value || "")
    .replaceAll("&amp;", "&")
    .replaceAll("&lt;", "<")
    .replaceAll("&gt;", ">")
    .replaceAll("&#x27;", "'")
    .replaceAll("&#39;", "'")
    .replaceAll("&quot;", '"')
    .replaceAll("&rsquo;", "’")
    .replaceAll("&eacute;", "é")
    .replaceAll("&egrave;", "è")
    .replaceAll("&ecirc;", "ê")
    .replaceAll("&agrave;", "à")
    .replaceAll("&ccedil;", "ç")
    .replaceAll("&ucirc;", "û")
    .replaceAll("&ocirc;", "ô")
    .replaceAll("&icirc;", "î")
    .replaceAll("&acirc;", "â")
    .replaceAll("&uuml;", "ü")
    .replaceAll("&euml;", "ë")
    .trim();
}

function slugify(value) {
  return String(value || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9 /]/g, "")
    .trim();
}

function hashInt(value) {
  let hash = 2166136261;
  const text = String(value || "krosmoz");
  for (let index = 0; index < text.length; index += 1) {
    hash ^= text.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

// ---------------------------------------------------------------------------
// Mappings de classes
// ---------------------------------------------------------------------------

const CLASS_ROLES = {
  iop: ["degats"],
  cra: ["degats", "tempo"],
  feca: ["resistance", "entrave"],
  eniripsa: ["aide"],
  xelor: ["entrave", "tempo"],
  ecaflip: ["tempo", "degats"],
  sadida: ["aide", "entrave"],
  sram: ["degats", "entrave"],
  enutrof: ["resistance", "tempo"],
  sacrieur: ["degats", "resistance"],
  osamodas: ["aide", "entrave"],
  pandawa: ["resistance", "aide"],
  roublard: ["degats", "entrave"],
  steamer: ["degats", "tempo"],
  huppermage: ["degats", "tempo"],
  zobal: ["degats", "resistance"],
  forgelance: ["degats", "tempo"],
  ouginak: ["degats", "resistance"],
  eliotrope: ["degats", "tempo"],
  eliatrope: ["degats", "tempo"],
  dragon: ["degats", "resistance"],
  shushu: ["degats", "entrave"],
  demon: ["degats", "entrave"],
  monstre: ["resistance", "degats"],
  poupee: ["aide", "entrave"],
  gardien: ["resistance", "entrave"],
  dieu: ["degats", "resistance"],
  deesse: ["aide", "resistance"],
  mechasme: ["entrave", "degats"],
  necrome: ["degats", "entrave"],
  ogre: ["degats", "resistance"],
  multiman: ["degats", "resistance"],
  voyageur: ["tempo", "aide"],
  faucheuse: ["degats", "entrave"],
  maudit: ["entrave", "degats"],
  inconnue: ["degats", "tempo"]
};

const MONSTER_CLASSES = new Set([
  "dragon", "shushu", "demon", "monstre", "poupee", "mechasme", "necrome", "ogre", "faucheuse", "maudit"
]);

const CLASS_TAGS = {
  iop: ["iop"], cra: ["cra"], feca: ["feca"], eniripsa: ["eniripsa"], xelor: ["xelor"],
  ecaflip: ["ecaflip"], sadida: ["sadida"], sram: ["sram"], enutrof: ["enutrof"],
  sacrieur: ["sacrieur"], osamodas: ["osamodas"], pandawa: ["pandawa"], roublard: ["roublard"],
  steamer: ["steamer"], huppermage: ["huppermage"], zobal: ["zobal"], forgelance: ["forgelance"],
  ouginak: ["ouginak"], eliotrope: ["eliotrope"], eliatrope: ["eliatrope"], dragon: ["dragon"],
  shushu: ["shushu"], demon: ["demon"], monstre: ["monstre"], poupee: ["poupee"],
  gardien: ["protecteur"], dieu: ["dieu"], deesse: ["dieu"], mechasme: ["mechasme"],
  necrome: ["necrome"], ogre: ["ogre"], multiman: ["multiman"], voyageur: ["voyageur"],
  faucheuse: ["faucheuse"], maudit: ["maudit"], inconnue: []
};

const CLASS_STRENGTHS = {
  iop: ["corps-a-corps", "pression"],
  cra: ["distance", "precision"],
  feca: ["defense", "lumiere"],
  eniripsa: ["soutien", "strategie"],
  xelor: ["controle", "strategie"],
  ecaflip: ["polyvalent", "chance"],
  sadida: ["invocation", "soutien"],
  sram: ["ombre", "piege"],
  enutrof: ["strategie", "defense"],
  sacrieur: ["pression", "resistance"],
  osamodas: ["invocation", "soutien"],
  pandawa: ["defense", "soutien"],
  roublard: ["piege", "distance"],
  steamer: ["strategie", "distance"],
  huppermage: ["strategie", "mobilite"],
  zobal: ["polyvalent", "defense"],
  forgelance: ["precision", "mobilite"],
  ouginak: ["corps-a-corps", "pression"],
  eliotrope: ["mobilite", "strategie"],
  eliatrope: ["mobilite", "strategie"],
  dragon: ["resistance", "corps-a-corps"],
  shushu: ["brutalite", "controle"],
  demon: ["brutalite", "controle"],
  monstre: ["resistance", "brutalite"],
  poupee: ["invocation", "soutien"],
  gardien: ["defense", "resistance"],
  dieu: ["resistance", "pression"],
  deesse: ["soutien", "resistance"],
  mechasme: ["controle", "strategie"],
  necrome: ["brutalite", "controle"],
  ogre: ["brutalite", "resistance"],
  multiman: ["defense", "precision"],
  voyageur: ["strategie", "mobilite"],
  faucheuse: ["controle", "pression"],
  maudit: ["controle", "brutalite"],
  inconnue: ["strategie", "polyvalent"]
};

const CLASS_WEAKNESSES = {
  iop: ["distance", "controle"],
  cra: ["corps-a-corps", "brutalite"],
  feca: ["brutalite", "pression"],
  eniripsa: ["pression", "brutalite"],
  xelor: ["corps-a-corps", "pression"],
  ecaflip: ["brutalite", "controle"],
  sadida: ["feu", "burst"],
  sram: ["lumiere", "resistance"],
  enutrof: ["corps-a-corps", "burst"],
  sacrieur: ["distance", "controle"],
  osamodas: ["burst", "pression"],
  pandawa: ["feu", "pression"],
  roublard: ["corps-a-corps", "lumiere"],
  steamer: ["corps-a-corps", "brutalite"],
  huppermage: ["pression", "corps-a-corps"],
  zobal: ["controle", "distance"],
  forgelance: ["controle", "defense"],
  ouginak: ["distance", "controle"],
  eliotrope: ["corps-a-corps", "pression"],
  eliatrope: ["corps-a-corps", "pression"],
  dragon: ["controle", "lumiere"],
  shushu: ["lumiere", "controle"],
  demon: ["lumiere", "cohesion"],
  monstre: ["controle", "distance"],
  poupee: ["brutalite", "feu"],
  gardien: ["brutalite", "mobilite"],
  dieu: ["isolement", "controle"],
  deesse: ["pression", "brutalite"],
  mechasme: ["pression", "brutalite"],
  necrome: ["lumiere", "cohesion"],
  ogre: ["controle", "isolement"],
  multiman: ["controle", "distance"],
  voyageur: ["corps-a-corps", "brutalite"],
  faucheuse: ["lumiere", "cohesion"],
  maudit: ["lumiere", "feu"],
  inconnue: ["controle", "pression"]
};

const CLASS_BASE = {
  iop: 78, cra: 76, feca: 76, eniripsa: 76, xelor: 80, ecaflip: 76, sadida: 77,
  sram: 79, enutrof: 76, sacrieur: 79, osamodas: 77, pandawa: 77, roublard: 77,
  steamer: 77, huppermage: 80, zobal: 77, forgelance: 79, ouginak: 79,
  eliotrope: 81, eliatrope: 82, dragon: 86, shushu: 82, demon: 82, monstre: 77,
  poupee: 77, gardien: 80, dieu: 90, deesse: 90, mechasme: 86, necrome: 82,
  ogre: 84, multiman: 80, voyageur: 79, faucheuse: 82, maudit: 79, inconnue: 77
};

const GROUP_BONUS = {
  "dieu": 12,
  "demi-dieu": 6,
  "eliatrope primordial": 3,
  "eliotropes": 1,
  "dragon primordial": 4,
  "poupee de sadida": 1,
  "confrerie du tofu": 2,
  "famille percedal": 1,
  "fratrie": 1,
  "protecteur": 1,
  "bontarien": 1,
  "brakmarien": 1,
  "necromes": 2,
  "dragon": 1,
  "demon": 1,
  "shushu": 1,
  "crepin": 1,
  "famille sheran sharm": 1,
  "heros": 1,
  "ennemis": 1
};

const GROUP_TAGS = {
  "confrerie du tofu": ["confrerie"],
  "famille percedal": ["confrerie", "famille"],
  "fratrie": ["fratrie"],
  "eliatrope primordial": ["eliatrope"],
  "eliotropes": ["eliotrope"],
  "dragon primordial": ["dragon"],
  "poupee de sadida": ["poupee", "sadida"],
  "bontarien": ["bonta"],
  "brakmarien": ["brakmar"],
  "shushu": ["shushu"],
  "demon": ["demon"],
  "dieu": ["dieu"],
  "demi-dieu": ["demi-dieu"],
  "necromes": ["necrome"],
  "crepin": ["famille"],
  "famille sheran sharm": ["famille", "sadida"],
  "famille d'evangelyne": ["famille"],
  "protecteur": ["protecteur"],
  "frigost": ["glace"],
  "dragon": ["dragon"]
};

const GROUP_BONUS_KEYS = new Set(Object.keys(GROUP_BONUS));

function normalizeClass(raw) {
  const slug = slugify(raw);
  if (slug.includes("dragon")) return "dragon";
  if (slug.includes("shushu")) return "shushu";
  if (slug.includes("demon")) return "demon";
  if (slug.includes("monstre")) return "monstre";
  if (slug.includes("poupee")) return "poupee";
  if (slug.includes("mechasme")) return "mechasme";
  if (slug.includes("necrome")) return "necrome";
  if (slug.includes("faucheuse")) return "faucheuse";
  if (slug.includes("maudit")) return "maudit";
  if (slug.includes("ogre")) return "ogre";
  if (slug.includes("voyageur")) return "voyageur";
  if (slug.includes("multiman")) return "multiman";
  if (slug.includes("zobal")) return "zobal";
  if (slug.includes("steamer")) return "steamer";
  if (slug.includes("huppermage")) return "huppermage";
  if (slug.includes("forgelance")) return "forgelance";
  if (slug.includes("ouginak")) return "ouginak";
  if (slug.includes("sacrieur")) return "sacrieur";
  if (slug.includes("osamodas")) return "osamodas";
  if (slug.includes("pandawa")) return "pandawa";
  if (slug.includes("roublard")) return "roublard";
  if (slug.includes("enutrof")) return "enutrof";
  if (slug.includes("eniripsa")) return "eniripsa";
  if (slug.includes("eliotrope")) return "eliotrope";
  if (slug.includes("eliatrope")) return "eliatrope";
  if (slug.includes("ecaflip")) return "ecaflip";
  if (slug.includes("xelor")) return "xelor";
  if (slug.includes("sram")) return "sram";
  if (slug.includes("sadida")) return "sadida";
  if (slug.includes("iop")) return "iop";
  if (slug.includes("cra")) return "cra";
  if (slug.includes("feca")) return "feca";
  if (slug.includes("gardien")) return "gardien";
  if (slug.includes("dieu")) return "dieu";
  if (slug.includes("deesse")) return "deesse";
  return "inconnue";
}

function normalizeGroups(raw) {
  return decodeEntities(raw)
    .split(",")
    .map((part) => slugify(part))
    .filter(Boolean);
}

function imagePath(character) {
  const og = String(character.image || "");
  if (og.startsWith("/assets/")) return og;
  return `/assets/personnages/cartes/${character.id}.webp`;
}

// ---------------------------------------------------------------------------
// Génération des combattants
// ---------------------------------------------------------------------------

function generateCombatant(character) {
  const className = normalizeClass(character.classe);
  const groups = normalizeGroups(character.groupe);
  const roles = CLASS_ROLES[className] || ["degats", "tempo"];
  const tags = [...new Set([
    ...(CLASS_TAGS[className] || []),
    ...groups.flatMap((group) => GROUP_TAGS[group] || [])
  ])];

  let rating = CLASS_BASE[className] || 77;
  for (const group of groups) {
    if (GROUP_BONUS_KEYS.has(group)) rating += GROUP_BONUS[group];
  }
  // Variance déterministe pour éviter des ratings identiques.
  rating += (hashInt(character.id) % 7) - 3;
  rating = Math.max(70, Math.min(95, Math.round(rating)));

  const combatant = {
    id: character.id,
    name: decodeEntities(character.name) || character.id,
    image: imagePath(character),
    type: MONSTER_CLASSES.has(className) ? "monstre" : "personnage",
    rating,
    roles,
    tags,
    strengths: CLASS_STRENGTHS[className] || ["strategie", "polyvalent"],
    weaknesses: CLASS_WEAKNESSES[className] || ["controle", "pression"],
    enabled: true
  };

  if (roles.length === 1) {
    combatant.synergyWeights = { [roles[0]]: 2 };
  }

  return combatant;
}

// Surcharges manuelles pour renforcer des personnages importants sous-évalués
// par les heuristiques (dieux, grands antagonistes, héros majeurs).
const TUNED_OVERRIDES = {
  "dieu-iop": { rating: 91 },
  "dieu-xelor": { rating: 91 },
  "dieu-sadida": { rating: 91 },
  "dieu-sram": { rating: 90 },
  "dieu-enutrof": { rating: 89 },
  "dieu-ecaflip": { rating: 89 },
  "dieu-osamodas": { rating: 89 },
  "dieu-ouginak": { rating: 90 },
  "deesse-cra": { rating: 89 },
  "deesse-eniripsa": { rating: 89 },
  "deesse-feca": { rating: 89 },
  "deesse-panda": { rating: 89 },
  "deesse-sacrieur": { rating: 90 },
  "grande-deesse-eliatrope": { rating: 90 },
  "balance-krosmique": { rating: 89 },
  "thanatena": { rating: 92 },
  "cornu-mollu": { rating: 88 },
  "toross-mordal": { rating: 88 },
  "comte-harebourg": { rating: 85 },
  "ereziah-melkewel": { rating: 85 },
  "prosperus-elementor": { rating: 85 },
  "orgonax": { rating: 87 },
  "imagirorukam": { rating: 87 },
  "khan-karkass": { rating: 85 },
  "lancedur": { rating: 85 },
  "maskemane": { rating: 82 },
  "roi-osamodas": { rating: 82 },
  "menalt": { rating: 84 },
  "ush-galesh": { rating: 84 },
  "poo": { rating: 84 },
  "toxine": { rating: 84 },
  "gein": { rating: 84 },
  "ecaron": { rating: 84 },
  "arpagone": { rating: 84 },
  "kali": { rating: 84 },
  "bump": { rating: 84 },
  "coqueline": { rating: 84 }
};

function applyOverrides(item) {
  const override = TUNED_OVERRIDES[item.id];
  return override ? { ...item, ...override } : item;
}

// ---------------------------------------------------------------------------
// Génération des lieux
// ---------------------------------------------------------------------------

const LOCATION_AFFINITIES = {
  "abysses-sufokia": { resistance: 1, entrave: 1 },
  "amakna": { resistance: 1, degats: 1 },
  "arbre-vagabonds": { tempo: 1, aide: 1 },
  "archipel-valonia": { tempo: 1, degats: 1 },
  "astrub": { tempo: 1, degats: 1 },
  "bibliotemple": { aide: 1, tempo: 1 },
  "bilbyza": { tempo: 1, aide: 1 },
  "cania": { degats: 1, resistance: 1 },
  "crocuzko": { degats: 1, tempo: 1 },
  "dimension-obscure": { entrave: 1, degats: 1 },
  "domaine-sauvage": { resistance: 1, degats: 1 },
  "ecaflipus": { tempo: 1, degats: 1 },
  "ereboria": { entrave: 1, degats: 1 },
  "ether": { tempo: 1, aide: 1 },
  "externam": { entrave: 1, resistance: 1 },
  "foire-du-trool": { tempo: 1, aide: 1 },
  "frigost": { resistance: 1, entrave: 1 },
  "hormonde": { entrave: 1, tempo: 1 },
  "ile-aux-moines": { entrave: 1, aide: 1 },
  "ile-de-rok": { tempo: 1, degats: 1 },
  "ile-des-brumes": { tempo: 1, entrave: 1 },
  "ile-minotoror": { entrave: 1, degats: 1 },
  "ile-nowel": { resistance: 1, entrave: 1 },
  "ile-otomai": { tempo: 1, aide: 1 },
  "ile-wabbits": { aide: 1, tempo: 1 },
  "incarnam": { aide: 1, resistance: 1 },
  "inglorium": { resistance: 1, aide: 1 },
  "katrepat": { entrave: 1, degats: 1 },
  "kelba": { degats: 1, tempo: 1 },
  "kolizeum": { degats: 1, resistance: 1 },
  "krosmoz": { tempo: 1, entrave: 1 },
  "mer-dasse": { tempo: 1, degats: 1 },
  "montagnes-koalaks": { resistance: 1, degats: 1 },
  "necromonde": { entrave: 1, degats: 1 },
  "nimotopia": { aide: 1, entrave: 1 },
  "osavora": { degats: 1, resistance: 1 },
  "pandalousie": { aide: 1, tempo: 1 },
  "plan-materiel": { resistance: 1, degats: 1 },
  "pyramide-ocre": { tempo: 1, entrave: 1 },
  "royaume-chuchoku": { entrave: 1, tempo: 1 },
  "saharach": { degats: 1, resistance: 1 },
  "srambad": { degats: 1, entrave: 1 },
  "sufokia": { tempo: 1, aide: 1 },
  "vulkania": { degats: 1, resistance: 1 }
};

const LOCATION_RATINGS = {
  "amakna": 3, "bonta": 3, "brakmar": 3, "frigost": 3, "monde-des-douze": 3,
  "pandala": 3, "shukrute": 3, "xelorium": 3, "enutrosor": 3, "royaume-sadida": 3,
  "mont-zinit": 4, "necromonde": 3, "inglorium": 3, "krosmoz": 3,
  "srambad": 2, "sufokia": 2, "astrub": 2, "cania": 2, "vulkania": 2,
  "ile-moon": 2, "ecaflipus": 2, "pandalousie": 2, "incarnam": 2
};

// ---------------------------------------------------------------------------
// Génération des artefacts
// ---------------------------------------------------------------------------

const EXTRA_ARTIFACTS = [
  {
    id: "dofus-argente",
    name: "Dofus Argenté",
    image: "/assets/artefacts/reliques/dofus-argente.webp",
    rating: 3,
    affinities: { tempo: 1, resistance: 1 },
    specialAffinities: { rathrosk: 3, "dieu-xelor": 2 }
  },
  {
    id: "dofus-cawotte",
    name: "Dofus Cawotte",
    image: "/assets/artefacts/reliques/dofus-cawotte.webp",
    rating: 2,
    affinities: { aide: 1, tempo: 1 },
    specialAffinities: { "wa-wabbit": 3 }
  },
  {
    id: "dofus-forgelave",
    name: "Dofus Forgelave",
    image: "/assets/artefacts/reliques/dofus-forgelave.webp",
    rating: 3,
    affinities: { degats: 2, tempo: 1 },
    specialAffinities: { lancedur: 2 }
  },
  {
    id: "dofus-tachete",
    name: "Dofus Tacheté",
    image: "/assets/artefacts/reliques/dofus-tachete.webp",
    rating: 3,
    affinities: { tempo: 2, resistance: 1 },
    specialAffinities: { imagirorukam: 3 }
  },
  {
    id: "dokoko",
    name: "Dokoko",
    image: "/assets/artefacts/reliques/dokoko.webp",
    rating: 2,
    affinities: { tempo: 1, aide: 1 },
    specialAffinities: { moon: 2 }
  },
  {
    id: "domakuro",
    name: "Domakuro",
    image: "/assets/artefacts/reliques/domakuro.webp",
    rating: 2,
    affinities: { entrave: 1, degats: 1 },
    specialAffinities: { imagirorukam: 2 }
  },
  {
    id: "dorigami",
    name: "Dorigami",
    image: "/assets/artefacts/reliques/dorigami.webp",
    rating: 2,
    affinities: { tempo: 1, aide: 1 },
    specialAffinities: { imagirorukam: 2 }
  },
  {
    id: "faux-dofus",
    name: "Dofus des Veilleurs",
    image: "/assets/artefacts/reliques/faux-dofus.webp",
    rating: 2,
    affinities: { tempo: 1, aide: 1 }
  }
];

// ---------------------------------------------------------------------------
// Sérialisation
// ---------------------------------------------------------------------------

function quote(value) {
  return JSON.stringify(value);
}

function serializeArray(items) {
  return items.map((item) => quote(item)).join(", ");
}

function serializeCombatant(item, indent) {
  const lines = [];
  lines.push(`${indent}{`);
  lines.push(`${indent}  id: ${quote(item.id)},`);
  lines.push(`${indent}  name: ${quote(item.name)},`);
  lines.push(`${indent}  image: ${quote(item.image)},`);
  lines.push(`${indent}  type: ${quote(item.type)},`);
  lines.push(`${indent}  tier: ${quote(item.tier)},`);
  lines.push(`${indent}  rating: ${item.rating},`);
  lines.push(`${indent}  roles: [${serializeArray(item.roles)}],`);
  if (item.synergyWeights) {
    const entries = Object.entries(item.synergyWeights).map(([key, value]) => `${key}: ${value}`);
    lines.push(`${indent}  synergyWeights: { ${entries.join(", ")} },`);
  }
  lines.push(`${indent}  tags: [${serializeArray(item.tags)}],`);
  lines.push(`${indent}  strengths: [${serializeArray(item.strengths)}],`);
  lines.push(`${indent}  weaknesses: [${serializeArray(item.weaknesses)}],`);
  lines.push(`${indent}  enabled: ${item.enabled}`);
  lines.push(`${indent}}`);
  return lines.join("\n");
}

function serializeSimple(item, indent) {
  const lines = [];
  lines.push(`${indent}{`);
  lines.push(`${indent}  id: ${quote(item.id)},`);
  lines.push(`${indent}  name: ${quote(item.name)},`);
  lines.push(`${indent}  image: ${quote(item.image)},`);
  lines.push(`${indent}  rating: ${item.rating},`);
  lines.push(`${indent}  affinities: { ${Object.entries(item.affinities).map(([key, value]) => `${key}: ${value}`).join(", ")} },`);
  if (item.specialAffinities) {
    lines.push(`${indent}  specialAffinities: { ${Object.entries(item.specialAffinities).map(([key, value]) => `${quote(key)}: ${value}`).join(", ")} },`);
  }
  lines.push(`${indent}  enabled: ${item.enabled}`);
  lines.push(`${indent}}`);
  return lines.join("\n");
}

// ---------------------------------------------------------------------------
// Chargement des données existantes
// ---------------------------------------------------------------------------

const existingCombatants = (await import(`../data/krosmoz-fighting/combatants.js?t=${Date.now()}`)).KF_COMBATANTS;
const existingLocations = (await import(`../data/krosmoz-fighting/locations.js?t=${Date.now()}`)).KF_LOCATIONS;
const existingArtifacts = (await import(`../data/krosmoz-fighting/artifacts.js?t=${Date.now()}`)).KF_ARTIFACTS;

const existingCombatantIds = new Set(existingCombatants.map((item) => item.id));
const existingLocationIds = new Set(existingLocations.map((item) => item.id));
const existingArtifactIds = new Set(existingArtifacts.map((item) => item.id));

// ---------------------------------------------------------------------------
// Fusion
// ---------------------------------------------------------------------------

const newCombatants = extracted.characters
  .filter((character) => !existingCombatantIds.has(character.id))
  // Exclut les pages de redirection (sans nom ni carte) comme bellaphone.
  .filter((character) => character.name && character.name.trim())
  .map(generateCombatant);

const newLocations = extracted.regions
  .filter((region) => !existingLocationIds.has(region.id))
  .map((region) => ({
    id: region.id,
    name: decodeEntities(region.name) || region.id,
    image: `/assets/regions/${region.id}/${region.id}.webp`,
    rating: LOCATION_RATINGS[region.id] || 2,
    affinities: LOCATION_AFFINITIES[region.id] || { tempo: 1, degats: 1 },
    enabled: true
  }));

const newArtifacts = EXTRA_ARTIFACTS.filter((artifact) => !existingArtifactIds.has(artifact.id));

const tierById = loadTierMap(root);
const allCombatants = applyTiers([...existingCombatants, ...newCombatants].map(applyOverrides), tierById);
const allLocations = [...existingLocations, ...newLocations];
const allArtifacts = [...existingArtifacts, ...newArtifacts];

// ---------------------------------------------------------------------------
// Écriture
// ---------------------------------------------------------------------------

function writeCombatants() {
  const body = allCombatants.map((item) => serializeCombatant(item, "  ")).join(",\n");
  const content = `export const KF_COMBATANTS = [\n${body}\n];\n`;
  writeFileSync(join(root, "data", "krosmoz-fighting", "combatants.js"), content);
}

function writeLocations() {
  const body = allLocations.map((item) => serializeSimple(item, "  ")).join(",\n");
  const content = `export const KF_LOCATIONS = [\n${body}\n];\n`;
  writeFileSync(join(root, "data", "krosmoz-fighting", "locations.js"), content);
}

function writeArtifacts() {
  const body = allArtifacts.map((item) => serializeSimple(item, "  ")).join(",\n");
  const content = `export const KF_ARTIFACTS = [\n${body}\n];\n`;
  writeFileSync(join(root, "data", "krosmoz-fighting", "artifacts.js"), content);
}

writeCombatants();
writeLocations();
writeArtifacts();

console.log(`Combattants : ${existingCombatants.length} existants + ${newCombatants.length} nouveaux = ${allCombatants.length}`);
console.log(`Lieux : ${existingLocations.length} existants + ${newLocations.length} nouveaux = ${allLocations.length}`);
console.log(`Artefacts : ${existingArtifacts.length} existants + ${newArtifacts.length} nouveaux = ${allArtifacts.length}`);
