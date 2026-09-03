import fs from "node:fs";

const indexPath = "pages/personnages/personnages.html";
let html = fs.readFileSync(indexPath, "utf8");
const marker = '  <section class="characters-grid p2-grid" data-p2-grid="groupes"';
const groupSectionStart = html.indexOf(marker);
const insertAt = html.lastIndexOf('</section>', groupSectionStart);
if (groupSectionStart < 0 || insertAt < 0) throw new Error("Character grid boundary not found");

const cards = [
  ["chevalier-feuille", "Chevalier Feuille", "TOURMENTEUR DE FEUILLE", "feuille chevalier noir tourmenteur terre dofus", "chevaliers-tourmenteurs", "Chevaliers tourmenteurs", "Feuille.webp"],
  ["chevalier-flamme", "Chevalier Flamme", "TOURMENTEUR DE FLAMME", "flamme chevalier noir tourmenteur feu dofus", "chevaliers-tourmenteurs", "Chevaliers tourmenteurs", "chevalier-flamme.webp"],
  ["chevalier-goutte", "Chevalier Goutte", "TOURMENTEUR DE GOUTTE", "goutte chevalier noir tourmenteur eau dofus", "chevaliers-tourmenteurs", "Chevaliers tourmenteurs", "chevalier-goutte.webp"],
  ["chevalier-nuage", "Chevalier Nuage", "TOURMENTEUR DE NUAGE", "nuage chevalier noir tourmenteur air dofus", "chevaliers-tourmenteurs", "Chevaliers tourmenteurs", "chevalier-nuage.webp"],
  ["chevalier-tenebres", "Chevalier Ténèbres", "TOURMENTEUR DE TÉNÈBRES", "tenebres chevalier noir tourmenteur meneur dofus", "chevaliers-tourmenteurs", "Chevaliers tourmenteurs", "chevalier-tenebres.webp"],
  ["skale", "Skale", "MULTIMAN", "skale multiman protecteur dofus", "multiman", "Les Multiman", "skale.webp"],
  ["scoreur", "Scoreur", "MULTIMAN", "scoreur multiman protecteur dofus", "multiman", "Les Multiman", "scoreur.webp"],
  ["korbax", "Korbax", "MULTIMAN", "korbax multiman protecteur dofus", "multiman", "Les Multiman", "korbax.webp"],
  ["lumino", "Lumino", "MULTIMAN", "lumino multiman protecteur dofus", "multiman", "Les Multiman", "lumino.webp"],
  ["masse", "Masse", "MULTIMAN", "masse multiman protecteur dofus", "multiman", "Les Multiman", "masse.webp"],
];

const cardMarkup = ([slug, name, classLabel, search, group, groupLabel]) => {
  const image = slug === "chevalier-feuille"
    ? "../../assets/personnages/Feuille.webp"
    : `../../assets/personnages/cartes/${slug}.webp`;
  return `
<a class="character-card" href="/pages/personnages/${slug}" data-character="${search}" data-class="${classLabel.toLowerCase().replace(/ /g, "-")}" data-class-label="${classLabel}" data-group="${group}" data-group-label="${groupLabel}" data-universe="dofus" data-universe-label="Dofus">
      <picture>
        <source media="(max-width: 720px)" srcset="${image}">
        <source media="(min-width: 721px)" srcset="${image}">
        <img src="${image}" data-src="${image}" alt="${name}" decoding="async" loading="lazy">
      </picture>
      <span class="character-card-shade"></span>
      <span class="character-card-copy">
        <strong>${name}</strong>
        <span>${classLabel}</span>
      </span>
    </a>
`;
};

// Remove any existing copies first so the cards are always repaired into the
// character grid, even if an earlier run placed them outside its closing tag.
for (const [slug] of cards) {
  const cardStart = `<a class="character-card" href="/pages/personnages/${slug}"`;
  let start = html.indexOf(cardStart);
  while (start >= 0) {
    const end = html.indexOf("</a>", start);
    if (end < 0) break;
    html = `${html.slice(0, start)}${html.slice(end + 4)}`;
    start = html.indexOf(cardStart);
  }
}

const characterGridStart = html.indexOf('<section class="characters-grid p2-grid" data-p2-grid="personnages"');
const repairedGroupSectionStart = html.indexOf(marker);
const characterGridEnd = html.lastIndexOf('</section>', repairedGroupSectionStart);
if (characterGridStart < 0 || repairedGroupSectionStart < 0 || characterGridEnd < characterGridStart) {
  throw new Error("Character grid boundary not found after cleanup");
}
html = html.slice(0, characterGridEnd) + cards.map(cardMarkup).join("") + html.slice(characterGridEnd);
fs.writeFileSync(indexPath, html);
console.log(`Inserted ${cards.length} requested character cards.`);
