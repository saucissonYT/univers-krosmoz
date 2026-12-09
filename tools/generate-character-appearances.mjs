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
    if (!/^\.\.\/histoire\/[a-z0-9-]+$/.test(appearance.href)) throw new Error(`Lien invalide : ${appearance.href}`);
    if (!fs.existsSync(path.resolve(directory, `${appearance.href}.html`))) throw new Error(`Œuvre manquante : ${appearance.href}`);
    return `<a class="character-filter-link character-appearance-link" href="${escape(appearance.href)}">${escape(category.label)}</a>`;
  });
  if (!links.length) throw new Error(`Aucune apparition documentée : ${slug}`);
  const updated = html.replace(field, (_, start, middle, end) => `${start}Apparitions${middle}${links.join(', ')}${end}`);
  if (updated !== html) updates.push({ filename, updated });
}
for (const slug of Object.keys(data.characters)) {
  if (!seen.has(slug)) throw new Error(`Fiche manquante pour les apparitions : ${slug}`);
}
if (check && updates.length) throw new Error(`${updates.length} fiches à synchroniser avec les apparitions.`);
if (!check) for (const { filename, updated } of updates) fs.writeFileSync(filename, updated, 'utf8');
console.log(`${seen.size} fiches contrôlées ; ${updates.length} ${check ? 'écart' : 'mise à jour'}(s). Liens et sources valides.`);
