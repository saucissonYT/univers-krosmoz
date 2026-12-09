import fs from "node:fs";
import path from "node:path";
import { applyConfirmedGroups, confirmedGroupsFor, characterClassMatches, groupLink } from "./confirmed-character-groups.mjs";

const root = process.cwd();
// Par défaut, ne traiter que les appartenances validées. L'ancienne migration
// globale, qui réécrit toutes les grilles, exige désormais --all explicitement.
const args = process.argv.slice(2);
if (args.some(arg => !["--confirmed", "--check", "--all"].includes(arg)) || (args.includes("--all") && args.length > 1)) {
  throw new Error("Usage : node tools/apply-character-groups.mjs [--confirmed] [--check] ou --all");
}
if (!args.includes("--all")) {
  const check = process.argv.includes("--check");
  const result = applyConfirmedGroups(root, { check });
  console.log(`${result.characters} personnages contrôlés ; ${result.files.length} fichier(s) ${check ? "à synchroniser" : "synchronisé(s)"}.`);
  if (check && result.files.length) process.exitCode = 1;
} else {
const charactersDir = path.join(root, "pages", "personnages");
const groupsDir = path.join(root, "pages", "groupes");
const indexPath = path.join(charactersDir, "personnages.html");
let index = fs.readFileSync(indexPath, "utf8");

const labels = {
  "armee-morts-croises": "L’Armée des Morts-Croisés",
  "chevaliers-tourmenteurs": "Chevaliers tourmenteurs",
  "confrerie-du-tofu": "La Confrérie du Tofu",
  "conseil-des-six": "Le Conseil des Six",
  "culte-ogrest": "Le Culte d’Ogrest",
  "disciples-otomai": "Les Disciples d’Otomaï",
  "guilde-allister": "La Guilde d’Allister",
  "ordre-du-coeur-vaillant": "L’Ordre du Cœur Vaillant",
  bellaphones: "Les Bellaphones",
  bontariens: "Les Bontariens",
  brakmariens: "Les Brakmariens",
  "cavaliers-eliocalypse": "Les 4 Cavaliers de l'Éliocalypse",
  cras: "Les Crâs",
  demons: "Les Démons",
  "demons-heures": "Les Démons des Heures",
  dieux: "Les Dieux",
  ecaflips: "Les Écaflips",
  dragons: "Les Dragons",
  "dragons-primordiaux": "Dragons Primordiaux",
  eliatropes: "Les Éliatropes",
  eliotropes: "Les Éliotropes",
  eniripsas: "Les Éniripsas",
  enutrofs: "Les Énutrofs",
  fecas: "Les Fécas",
  forgelances: "Les Forgelances",
  "fratrie-des-oublies": "La Fratrie des Oubliés",
  "gardiens-des-mois": "Les Gardiens des Mois",
  trepamorts: "Les Trépamorts",
  gardiens: "Les Gardiens",
  "guilde-des-murmures": "La Guilde des Murmures",
  huppermages: "Les Huppermages",
  iops: "Les Iops",
  mechasmes: "Les Méchasmes",
  merydes: "Les Mérydes",
  monstres: "Les Monstres",
  multiman: "Les Multiman",
  necromes: "Les Nécromes",
  osamodas: "Les Osamodas",
  ouginaks: "Les Ouginaks",
  pandawas: "Les Pandawas",
  "poupees-de-sadida": "Les Poupées de Sadida",
  roublards: "Les Roublards",
  sacrieurs: "Les Sacrieurs",
  sadidas: "Les Sadidas",
  shushus: "Les Shushus",
  srams: "Les Srams",
  steamers: "Les Steamers",
  "voyageurs-dimensionnels": "Les Voyageurs Dimensionnels",
  veilleurs: "Les Veilleurs",
  xelors: "Les Xélors",
  zobals: "Les Zobals",
  "famille-sheran-sharm": "Famille Sheran Sharm",
  lancedur: "Lancedur",
  bestiale: "Bestiale",
  frigostiens: "Les Frigostiens",
  amakneens: "Les Amaknéens",
  sufokiens: "Les Sufokiens",
};
const existingIds = new Set(fs.readdirSync(groupsDir).filter((f) => f.endsWith(".html") && !f.endsWith("-biographie.html")).map((f) => f.slice(0, -5)));
for (const id of Object.keys(labels)) existingIds.add(id);

const groupCardDefinitions = {
  "famille-sheran-sharm": { asset: "../../assets/personnages/roi-sheran-sharm.webp", subtitle: "Dynastie royale", name: "Famille Sheran Sharm" },
  "dragons-primordiaux": { image: "dragons", subtitle: "Dragons liés aux six Dofus", name: "Dragons Primordiaux" },
  monstres: { asset: "../../assets/groupes/monstres.webp", subtitle: "Faune du Krosmoz", name: "Les Monstres" },
  "famille-percedal": { asset: "../../assets/personnages/tristepin.webp", subtitle: "Famille de l'Ère du Wakfu", name: "Famille Percedal" },
  lancedur: { asset: "../../assets/personnages/lancedur.webp", subtitle: "Compagnie d'aventuriers", name: "Lancedur" },
  bestiale: { image: "bestiale", asset: "../../assets/oeuvres/bestiale.webp", subtitle: "Groupe du Krosmoz", name: "Bestiale" },
  frigostiens: { asset: "../../assets/regions/frigost/frigost.webp", subtitle: "Habitants de l’île glacée", name: "Les Frigostiens" },
  amakneens: { asset: "../../assets/groupes/amakneens.webp", subtitle: "Habitants des terres fertiles", name: "Les Amaknéens" },
  sufokiens: { asset: "../../assets/groupes/sufokiens.webp", subtitle: "Peuple de l’océan", name: "Les Sufokiens" },
  "chevaliers-tourmenteurs": { asset: "../../assets/personnages/chevalier-tenebres.webp", subtitle: "Fratrie des Chevaliers Noirs", name: "Chevaliers tourmenteurs" },
};

const classGroups = {
  ecaflip: ["ecaflips"], iop: ["iops"], cra: ["cras"], feca: ["fecas"],
  eniripsa: ["eniripsas"], enutrof: ["enutrofs"], osamodas: ["osamodas"],
  ouginak: ["ouginaks"], pandawa: ["pandawas"], sadida: ["sadidas"],
  sram: ["srams"], xelor: ["xelors"], zobal: ["zobals"], steamer: ["steamers"],
  roublard: ["roublards"], huppermage: ["huppermages"], forgelance: ["forgelances"],
  sacrieur: ["sacrieurs"], monstre: ["monstres"], dragon: ["dragons"], eliatrope: ["eliatropes"],
  eliotrope: ["eliotropes"], "dragon-eliatrope": ["dragons", "eliatropes"],
  "gardien-des-mois": ["gardiens-des-mois"],
};
const aliases = {
  "dragon-primordial": "dragons", dragon: "dragons",
  "eliatrope-primordial": "eliatropes", eliatrope: "eliatropes",
  fratrie: "fratrie-des-oublies", shushu: "shushus", demon: "demons",
  bontarien: "bontariens", brakmarien: "brakmariens",
  "famille-d-evangelyne": null, crepin: null, "soeurs-dathura": null, soeurs: null,
  dieu: "dieux",
  heros: null, ennemis: null, figurants: null, "mythe-legende": null,
  "mythe-légende": null, "demi-dieu": null, protecteur: null,
};
const explicitPrimordialDragons = new Set([
  "aerafal", "aguabrial", "ignemikhal", "terrakourial", "dardondakal", "grougalorasalar",
]);
const explicitDragon = new Set([
  "crocoburio", "tylezia", "tyzerion", "imagirorukam", "draconiros",
  "croulaklakoss", "ouronigride", "spiritia", "helioboros", "dieu-enutrof",
  "grougaloragran", "adamai", "efrim", "phaeris", "balthazar", "shinonome",
  "nogord-l-ezarale",
]);
const explicitFratrie = new Set(["jiva"]);
const explicitFrigostiens = new Set([
  "comte-harebourg", "hazieff-taroun", "klime", "missiz-frizz", "nileza", "sylargh",
]);
const explicitAmakneens = new Set([
  "allister", "captain-amakna", "ecaron", "helsephine", "meriana",
  "xav-le-boulanger", "alibert", "bowisse", "hogmeiser", "les-miss-moches",
]);
const explicitSufokiens = new Set([
  "frida-mofette", "prince-adale",
]);
const removeFratrie = new Set(["atone", "bouillon"]);
const removeEliotropes = new Set(["echo"]);
const removeDemons = new Set(["djaul", "uk-not-allag"]);
const removeNecromes = new Set(["tal-kasha", "ogrest"]);
const removeGuildeMurmures = new Set(["kouto-smisse", "remington-smisse"]);
const removeSoeursDathura = new Set(["ogrest", "dathura"]);
const explicit = new Map([
  ["djaul", ["shushus"]],
  ["clustus-sheran-sharm", ["famille-sheran-sharm"]],
  ["aurora", ["famille-sheran-sharm"]],
  ["evangelyne", ["famille-percedal"]],
  ["tristepin", ["famille-percedal"]],
  ["jahash-jurgen", ["huppermages"]],
  ["julith-abigor", ["huppermages"]],
  ["bakara-jurgen", ["huppermages"]],
  ["prosperus-elementor", ["huppermages"]],
  ["biste", ["lancedur"]], ["cadence", ["lancedur"]], ["chaille", ["lancedur"]],
  ["mouche", ["lancedur"]], ["lancedur", ["lancedur"]], ["agard", ["lancedur"]],
  ["cire-momore", ["lancedur"]],
  ["dathura", ["poupees-de-sadida"]],
  ["grany-smisse", ["roublards"]],
  ["yrehn", ["osamodas"]], ["elante", ["osamodas"]], ["nimoda", ["osamodas"]],
  ["karn", ["iops"]], ["coqueline", ["osamodas"]],
  ["maimane", ["gardiens-des-mois"]], ["maskemane", ["zobals"]],
  ["qilby", ["eliatropes"]],
  ["nox", ["xelors"]], ["ombre", ["multiman"]],
  ["ecaron", ["ecaflips"]], ["miranda", ["ecaflips"]], ["ush-galesh", ["ecaflips"]],
  ["atcham-crepin", ["ecaflips"]], ["kerubim-crepin", ["ecaflips"]],
  ["jiva", ["fratrie-des-oublies"]],
  ["reines-de-bonta", ["bontariens"]],
  ["joris-jurgen", ["bontariens"]],
  ["minuit", ["demons-heures"]],
  ["pandora", ["veilleurs"]],
  ["major-qiu", ["veilleurs"]],
  ["gargandyas", ["monstres"]],
  ["monsieur-m", ["brakmariens"]],
  ["thanatena", ["dragons"]],
  ["bilby", ["gardiens"]],
  ["galgarion", ["famille-sheran-sharm", "bontariens"]],
  ["chevalier-feuille", ["chevaliers-tourmenteurs"]],
  ["chevalier-flamme", ["chevaliers-tourmenteurs"]],
  ["chevalier-goutte", ["chevaliers-tourmenteurs"]],
  ["chevalier-nuage", ["chevaliers-tourmenteurs"]],
  ["chevalier-tenebres", ["chevaliers-tourmenteurs"]],
  ["skale", ["multiman"]],
  ["scoreur", ["multiman"]],
  ["korbax", ["multiman"]],
  ["lumino", ["multiman"]],
  ["masse", ["multiman"]],
  ["yrehn", ["bestiale"]], ["elante", ["bestiale"]], ["nimoda", ["bestiale"]], ["coqueline", ["bestiale"]],
]);
for (const slug of explicitDragon) explicit.set(slug, [...(explicit.get(slug) || []), "dragons"]);
for (const slug of explicitFratrie) explicit.set(slug, [...(explicit.get(slug) || []), "fratrie-des-oublies"]);

const esc = (value) => String(value).replace(/&/g, "&amp;").replace(/"/g, "&quot;");
const characterSectionEnd = index.indexOf('<section class="characters-grid p2-grid" data-p2-grid="groupes"');
const characterSection = characterSectionEnd >= 0 ? index.slice(0, characterSectionEnd) : index;
const cardRe = /<a class="character-card" href="\/pages\/personnages\/([^"]+)"(?=[^>]*data-class="([^"]+)"[^>]*data-group="([^"]*)"[^>]*data-group-label="([^"]*)")[^>]*>/g;
const cards = [];
let match;
while ((match = cardRe.exec(characterSection))) cards.push({ slug: match[1], className: match[2], oldGroups: match[3].split(/\s+/).filter(Boolean), oldLabels: match[4] });
const cardBySlug = new Map(cards.map((card) => [card.slug, card]));

const groupFor = (card) => {
  const result = [];
  const add = (id) => { if (id && existingIds.has(id) && !result.includes(id)) result.push(id); };
  for (const token of card.oldGroups) {
    const id = Object.prototype.hasOwnProperty.call(aliases, token) ? aliases[token] : token;
    add(id);
  }
  const className = card.className.toLowerCase();
  // Class affiliations are editorial groups too; explicit removals below still win.
  for (const [classKey, ids] of Object.entries(classGroups)) {
    if (characterClassMatches(className, classKey)) {
      for (const id of ids) add(id);
    }
  }
  if (explicitDragon.has(card.slug)) add("dragons");
  if (explicitPrimordialDragons.has(card.slug)) add("dragons-primordiaux");
  if (explicitFrigostiens.has(card.slug)) add("frigostiens");
  if (explicitAmakneens.has(card.slug)) add("amakneens");
  if (explicitSufokiens.has(card.slug)) add("sufokiens");
  for (const id of explicit.get(card.slug) || []) add(id);
  for (const id of confirmedGroupsFor(card.slug)) add(id);
  if (removeFratrie.has(card.slug)) {
    const i = result.indexOf("fratrie-des-oublies"); if (i >= 0) result.splice(i, 1);
  }
  if (removeEliotropes.has(card.slug)) {
    const i = result.indexOf("eliotropes"); if (i >= 0) result.splice(i, 1);
  }
  if (removeDemons.has(card.slug)) {
    const i = result.indexOf("demons"); if (i >= 0) result.splice(i, 1);
  }
  if (removeNecromes.has(card.slug)) {
    const i = result.indexOf("necromes"); if (i >= 0) result.splice(i, 1);
  }
  for (const [groupId, removals] of [["guilde-des-murmures", removeGuildeMurmures], ["soeurs-dathura", removeSoeursDathura]]) {
    if (removals.has(card.slug)) {
      const i = result.indexOf(groupId); if (i >= 0) result.splice(i, 1);
    }
  }
  if (card.slug === "ogrest") add("culte-ogrest");
  if (card.slug === "dathura") add("poupees-de-sadida");
  if (card.slug === "thanatena" || card.slug === "balance-krosmique") {
    const i = result.indexOf("dieux"); if (i >= 0) result.splice(i, 1);
  }
  return result;
};

for (const card of cards) {
  const groups = groupFor(card);
  const labelsForCard = groups.map((id) => labels[id] || id);
  const re = new RegExp(`(<a class="character-card" href="/pages/personnages/${card.slug}"[^>]*?)data-group="[^"]*"([^>]*?)data-group-label="[^"]*"`);
  index = index.replace(re, `$1data-group="${groups.join(" ")}"$2data-group-label="${labelsForCard.map(esc).join("||")}"`);
  const fichePath = path.join(charactersDir, `${card.slug}.html`);
  if (!fs.existsSync(fichePath)) continue;
  let fiche = fs.readFileSync(fichePath, "utf8");
  const groupRe = /(<div class="info-label">Groupe<\/div>\s*<div class="info-value">)([\s\S]*?)(<\/div>)/i;
  const groupLinks = groups.map((id) => groupLink(root, card.slug, id, labels[id] || id)).join(", ");
  if (groupRe.test(fiche)) fiche = fiche.replace(groupRe, `$1${groupLinks || "Aucun groupe"}$3`);
  fs.writeFileSync(fichePath, fiche);
}

// Remove retired group pages and their old index entries.
for (const id of ["crepin", "famille-d-evangelyne"]) {
  for (const suffix of [".html", "-biographie.html"]) fs.rmSync(path.join(groupsDir, `${id}${suffix}`), { force: true });
}

// Remove retired group cards and add the requested groups to the #groupes tab.
const groupsStart = index.indexOf('<section class="characters-grid p2-grid" data-p2-grid="groupes"');
const groupsEnd = groupsStart >= 0 ? index.indexOf("</section>", groupsStart) : -1;
if (groupsStart >= 0 && groupsEnd >= 0) {
  let groupsSection = index.slice(groupsStart, groupsEnd);
  groupsSection = groupsSection.replace(/<a class="character-card region-card group-card p2-group-card" href="\/pages\/groupes\/(?:crepin|famille-d-evangelyne)"[\s\S]*?<\/a>/g, "");
  for (const [id, definition] of Object.entries(groupCardDefinitions)) {
    const asset = definition.asset || `../../assets/groupes/${definition.image}.webp`;
    const cardMarkup = `<a class="character-card region-card group-card p2-group-card" href="/pages/groupes/${id}" aria-label="Lire la fiche ${definition.name}" data-group="${id} groupe du krosmoz" data-universe="dofus wakfu">\n      <picture>\n        <source media="(max-width: 720px)" srcset="${asset}">\n        <source media="(min-width: 721px)" srcset="${asset}">\n        <img src="${asset}" data-src="${asset}" alt="${definition.name}" decoding="async" loading="lazy">\n      </picture>\n      <span class="character-card-shade"></span>\n      <span class="region-card-copy character-card-copy group-card-copy"><span>${definition.subtitle}</span><strong>${definition.name}</strong></span>\n    </a>`;
    const cardRe = new RegExp(`<a class="character-card region-card group-card p2-group-card" href="/pages/groupes/${id}"[\\s\\S]*?<\\/a>`);
    if (cardRe.test(groupsSection)) groupsSection = groupsSection.replace(cardRe, cardMarkup);
    else groupsSection += `\n${cardMarkup}`;
  }

  const groupCards = [...groupsSection.matchAll(/<a class="character-card region-card group-card p2-group-card"[\s\S]*?<\/a>/g)]
    .map((match) => match[0]);
  const groupSortName = (cardMarkup) => {
    const rawName = cardMarkup.match(/<strong>([\s\S]*?)<\/strong>/i)?.[1] || "";
    return rawName.replace(/<[^>]+>/g, "").trim().replace(/^(?:les|la|le|l[’'])\s+/i, "");
  };
  const collator = new Intl.Collator("fr", { sensitivity: "base", numeric: true });
  groupCards.sort((first, second) => collator.compare(groupSortName(first), groupSortName(second)));
  groupsSection = `${groupsSection.slice(0, groupsSection.indexOf(">") + 1)}\n${groupCards.join("\n")}\n`;

  index = `${index.slice(0, groupsStart)}${groupsSection}${index.slice(groupsEnd)}`;
}

// Remove retired group cards before writing the index.
index = index.replace(/<a[^>]+href="\/pages\/groupes\/(?:crepin|famille-d-evangelyne)"[\s\S]*?<\/a>/g, "");
index = index.replace(/\\n/g, "\n");
fs.writeFileSync(indexPath, index);

const finalCharacterCards = [];
const finalIndex = fs.readFileSync(indexPath, "utf8");
const finalEnd = finalIndex.indexOf('<section class="characters-grid p2-grid" data-p2-grid="groupes"');
const finalCharacters = finalEnd >= 0 ? finalIndex.slice(0, finalEnd) : finalIndex;
const finalRe = /<a class="character-card" href="\/pages\/personnages\/([^"]+)"[\s\S]*?<strong>([\s\S]*?)<\/strong>/g;
while ((match = finalRe.exec(finalCharacters))) {
  const card = cardBySlug.get(match[1]);
  if (card) finalCharacterCards.push({ ...card, name: match[2].replace(/<[^>]+>/g, "").trim(), groups: groupFor(card) });
}
for (const [id, label] of Object.entries(labels)) {
  const overviewPath = path.join(groupsDir, `${id}.html`);
  if (!fs.existsSync(overviewPath)) continue;
  let groupPage = fs.readFileSync(overviewPath, "utf8");
  const members = finalCharacterCards.filter((card) => card.groups.includes(id));
  const memberCards = members.map((card) => `<a class="character-card region-character-card" href="../personnages/${card.slug}" data-character="${esc(card.name)}" data-class="${esc(card.className)}" data-group="${id}" data-group-label="${esc(label)}" data-universe="dofus wakfu"><img src="../../assets/personnages/cartes/${card.slug}.webp" alt="${esc(card.name)}" decoding="async" loading="lazy"><span class="character-card-shade"></span><span class="character-card-copy"><strong>${esc(card.name)}</strong><span>${esc(card.className)}</span></span></a>`).join("\n        ");
  const memberRe = /(<div class="region-characters-grid"[^>]*>)[\s\S]*?(<\/div>\s*<\/section>)/;
  if (memberRe.test(groupPage)) groupPage = groupPage.replace(memberRe, `$1${memberCards}$2`);
  fs.writeFileSync(overviewPath, groupPage);
}

console.log(`Updated ${cards.length} character cards and fiches.`);
console.log(`Groups: ${[...new Set(cards.flatMap(groupFor))].sort().join(", ")}`);console.log(`Missing requested dragon fiche: ${!cardBySlug.has("crocabulia") ? "crocabulia" : "none"}`);
// Les affiliations validées restent identiques dans les fiches et les données.
applyConfirmedGroups(root);
}
