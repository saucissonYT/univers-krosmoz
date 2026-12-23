import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const directory = path.join(root, 'pages/personnages');
const data = JSON.parse(fs.readFileSync(path.join(root, 'data/personnages/character-appearances.json'), 'utf8'));
const categories = new Map(data.categories.map(category => [category.id, category]));
const field = /(<div class="info-label">)(?:Univers|Apparitions)(<\/div>\s*<div class="info-value">)[\s\S]*?(<\/div>)/g;
const escape = value => String(value).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const check = process.argv.includes('--check');
const updates = [];
const seen = new Set();
const sexes = new Set(['Homme', 'Femme', 'Inconnu']);
const sexBlock = /<div class="info-block">\s*<div class="info-label">Sexe<\/div>\s*<div class="info-value">[^<]*<\/div>\s*<\/div>/g;
const classBlock = /(<div class="info-block">\s*<div class="info-label">Classe<\/div>\s*<div class="info-value">)[\s\S]*?(<\/div>\s*<\/div>)/;

// Valider l'ensemble avant d'écrire : une fiche nouvelle doit être classée
// explicitement, sans déduire une apparition de son nom ou de son époque.
for (const file of fs.readdirSync(directory).filter(file => file.endsWith('.html'))) {
  const filename = path.join(directory, file);
  const html = fs.readFileSync(filename, 'utf8');
  if (!html.includes('class="info-panel"')) continue;
  const slug = file.slice(0, -5);
  const character = data.characters[slug];
  if (!character) throw new Error(`Apparitions non renseignées : ${slug}`);
  seen.add(slug);
  if ([...html.matchAll(field)].length !== 1) throw new Error(`Champ absent ou dupliqué : ${slug}`);
  const used = new Set();
  const links = character.appearances.map(appearance => {
    const category = categories.get(appearance.category);
    if (!category || used.has(category.id)) throw new Error(`Catégorie invalide ou dupliquée : ${slug}`);
    used.add(category.id);
    if (!appearance.evidence?.length) throw new Error(`Source manquante : ${slug}/${category.id}`);
    if (/^\.\.\/histoire\/[a-z0-9-]+$/.test(appearance.href)) {
      if (!fs.existsSync(path.resolve(directory, `${appearance.href}.html`))) throw new Error(`Œuvre manquante : ${appearance.href}`);
    } else if (!/^https:\/\//.test(appearance.href) || new URL(appearance.href).username || new URL(appearance.href).password) {
      throw new Error(`Lien invalide : ${appearance.href}`);
    }
    const main = `<a class="character-filter-link character-appearance-link" href="${escape(appearance.href)}">${escape(category.label)}</a>`;
    // Garder le lien historique et le filtre unique, même si plusieurs livres
    // de cette catégorie font intervenir le personnage.
    const destinations = new Set([appearance.href]);
    const works = (appearance.works ?? []).map(work => {
      if (!/^\.\.\/histoire\/[a-z0-9-]+$/.test(work.href) || destinations.has(work.href)
          || !fs.existsSync(path.resolve(directory, `${work.href}.html`))) {
        throw new Error(`Œuvre invalide ou dupliquée : ${slug}/${work.href}`);
      }
      if (!work.title?.trim() || !work.evidence?.length) throw new Error(`Œuvre non documentée : ${slug}/${work.href}`);
      destinations.add(work.href);
      return `<a class="character-filter-link" href="${escape(work.href)}">${escape(work.title)}</a>`;
    });
    return works.length ? `${main}<span class="character-appearance-works"> (${works.join(', ')})</span>` : main;
  });
  if (!links.length && !character.reviewNote) throw new Error(`Absence d’apparition non expliquée : ${slug}`);
  if (!sexes.has(character.sex) || !character.sexEvidence?.length) throw new Error(`Sexe absent ou non documenté : ${slug}`);
  let updated = html.replace(field, (_, start, middle, end) => `${start}Apparitions${middle}${links.join(', ') || 'Non précisé'}${end}`);
  const sex = `<div class="info-block"><div class="info-label">Sexe</div><div class="info-value">${escape(character.sex)}</div></div>`;
  const count = [...updated.matchAll(sexBlock)].length;
  if (count > 1) throw new Error(`Champ Sexe dupliqué : ${slug}`);
  if (count) updated = updated.replace(sexBlock, sex);
  else {
    if (!classBlock.test(updated)) throw new Error(`Classe absente : ${slug}`);
    updated = updated.replace(classBlock, match => `${match}\n${sex}`);
  }
  if (character.profileClass) updated = updated.replace(classBlock, (_, start, end) => `${start}${escape(character.profileClass)}${end}`);
  if (character.profileRole) updated = updated.replace(/(<div class="info-label">Rôle<\/div>\s*<div class="info-value">)[\s\S]*?(<\/div>)/, (_, start, end) => `${start}${escape(character.profileRole)}${end}`);
  if (updated !== html) updates.push({ filename, updated });
}
for (const slug of Object.keys(data.characters)) {
  if (!seen.has(slug)) throw new Error(`Fiche manquante pour les apparitions : ${slug}`);
}
// La recherche et la galerie utilisent aussi les attributs historiques data-universe.
const indexFile = path.join(directory, 'personnages.html');
const index = fs.readFileSync(indexFile, 'utf8');
const indexed = new Set();
const cards = /<a class="character-card"[^>]*href="\/pages\/personnages\/([a-z0-9-]+)"[^>]*>/g;
const updatedIndex = index.replace(cards, (card, slug) => {
  if (!seen.has(slug) || indexed.has(slug)) throw new Error(`Carte inconnue ou dupliquée : ${slug}`);
  indexed.add(slug);
  const labels = data.characters[slug].appearances.map(a => categories.get(a.category).label);
  const keys = labels.map(label => label.normalize('NFD').replace(/\p{M}/gu, '')
    .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/-$/, ''));
  if (!card.includes('data-universe="') || !card.includes('data-universe-label="')) {
    throw new Error(`Attributs du filtre absents : ${slug}`);
  }
  return card.replace(/data-universe="[^"]*"/, `data-universe="${keys.join(' ')}"`)
    .replace(/data-universe-label="[^"]*"/, `data-universe-label="${escape(labels.join('||'))}"`);
});
if (indexed.size !== seen.size) throw new Error('Des fiches manquent dans le filtre Apparitions.');
if (updatedIndex !== index) updates.push({ filename: indexFile, updated: updatedIndex });
if (check && updates.length) throw new Error(`${updates.length} fichiers à synchroniser avec les apparitions.`);
if (!check) for (const { filename, updated } of updates) fs.writeFileSync(filename, updated, 'utf8');
console.log(`${seen.size} fiches contrôlées ; ${updates.length} ${check ? 'écart' : 'mise à jour'}(s). Liens et sources valides.`);
