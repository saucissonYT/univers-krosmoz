import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

// Appartenances validées lors des contrôles éditoriaux de décembre 2026.
// Les affiliations incertaines déjà présentes ne sont pas retirées ici.
export const confirmedGroupMembers = {
  'gardiens-des-mois': ['djaul', 'sumens', 'solar'],
  'conseil-des-six': ['yugo', 'adamai', 'chibi', 'grougaloragran', 'mina', 'phaeris', 'qilby', 'shinonome', 'glip', 'balthazar', 'nora', 'efrim'],
  dieux: ['deesse-feca', 'dieu-osamodas', 'dieu-enutrof', 'dieu-sram', 'dieu-xelor', 'dieu-ecaflip', 'deesse-eniripsa', 'dieu-iop', 'deesse-cra', 'dieu-sadida', 'deesse-sacrieur', 'deesse-panda'],
  'guilde-allister': ['allister', 'ecaron'],
  'ordre-du-cul-botte': ['hogmeiser', 'bowisse', 'klime'],
  'armee-de-bonta': ['grivas', 'amayiro'],
  'ordre-du-coeur-vaillant': ['menalt', 'katar'],
  gardiens: ['arty', 'goultard', 'dodge', 'vil-smisse', 'kerubim-crepin'],
  'fratrie-des-oublies': ['adamai', 'dathura', 'lacrima', 'raval', 'atone', 'bouillon', 'volkaragnar'],
  'brak-n-black': ['maude', 'actator'],
  'armee-de-nox': ['nox', 'razortemps', 'deserboss', 'pantins-de-nox', 'igole'],
  'compagnons-de-kerubim': ['kerubim-crepin', 'crocosec', 'kanigroo', 'tortue-brutale'],
  'royaume-odessa': ['iz', 'crocro'],
  'famille-sheran-sharm': ['yugo', 'groukakoss'],
  roublards: ['raval'],
  monstres: ['mandhal', 'manitou-zoth'],
  trepamorts: ['bethel-akarna', 'solar'],
  'voyageurs-dimensionnels': ['echo', 'major-qiu'],
  'armee-morts-croises': ['cornu-mollu', 'djaul', 'brumaire', 'katar', 'lethaline-sigisbul'],
  flaqueux: ['aureal', 'chinopet', 'jackapal', 'percimol'],
  'milieu-du-boufbowl': ['atilah-stroud', 'ekmo', 'shura', 'jackapal', 'kriss-la-krass', 'actator', 'maude', 'monsieur-m', 'khan-karkass', 'ruel-stroud', 'jactance-alamogorda', 'tendynite', 'blitz', 'kara', 'tess'],
  brakmariens: ['prince-de-brakmar', 'julith-abigor', 'kriss-la-krass', 'maude'],
  bontariens: ['kerubim-crepin', 'noir-jack', 'ejipe', 'ush-galesh'],
  'habitants-de-brassica': ['bechamel', 'marmiton', 'welsh-sheran-sharm', 'mou', 'chabichou'],
  'magik-riktus': ['riglesse'],
};

// Une relation avec une organisation ou une apparition ne vaut pas adhésion.
export const excludedGroupMembers = {
  trepasseurs: ['blair'],
  'culte-ogrest': ['ogrest'],
  'demons-heures': ['pym-eoliath'],
  lancedur: ['cire-momore'],
  osamodas: ['elante'],
  sacrieurs: ['ekmo'],
  bestiale: ['coqueline', 'elante', 'nimoda', 'yrehn'],
};

export const confirmedGroupLabels = {
  'gardiens-des-mois': 'Les Gardiens des Mois',
  'conseil-des-six': 'Le Conseil des Six',
  dieux: 'Les Dieux',
  'guilde-allister': 'La Guilde d’Allister',
  'ordre-du-cul-botte': 'Ordre du Cul Botté',
  'armee-de-bonta': 'Armée de Bonta',
  'ordre-du-coeur-vaillant': 'L’Ordre du Cœur Vaillant',
  gardiens: 'Les Gardiens',
  'fratrie-des-oublies': 'La Fratrie des Oubliés',
  'brak-n-black': 'Brak’n’Black',
  'armee-de-nox': 'Armée de Nox',
  'compagnons-de-kerubim': 'Compagnons de Kerubim',
  'royaume-odessa': 'Royaume d’Odessa',
  'famille-sheran-sharm': 'Famille Sheran Sharm',
  roublards: 'Les Roublards',
  monstres: 'Les Monstres',
  trepamorts: 'Les Trépamorts',
  'voyageurs-dimensionnels': 'Les Voyageurs Dimensionnels',
  'armee-morts-croises': 'L’Armée des Morts-Croisés',
  flaqueux: 'Les Flaqueux',
  'milieu-du-boufbowl': 'Milieu du Boufbowl',
  brakmariens: 'Les Brâkmariens',
  bontariens: 'Les Bontariens',
  'habitants-de-brassica': 'Habitants de Brassica',
  'magik-riktus': 'Magik Riktus',
};

export const confirmedGroupsFor = slug => Object.entries(confirmedGroupMembers)
  .filter(([, members]) => members.includes(slug)).map(([id]) => id);

// Les tirets internes font partie du nom de classe (gardien-des-mois).
// On conserve également le rapprochement dragon-eliatrope / dragon / eliatrope.
export function characterClassMatches(value, key) {
  const normalize = text => String(text).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .replace(/[\s,;/|-]+/g, ' ').trim();
  return (` ${normalize(value)} `).includes(` ${normalize(key)} `);
}

const escape = text => String(text).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const plain = html => html.replace(/<[^>]*>/g, '').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
const attr = (html, name) => html.match(new RegExp(`\\b${name}="([^"]*)"`))?.[1] || '';
const setAttr = (html, name, value) => html.replace(new RegExp(`\\b${name}="[^"]*"`), `${name}="${escape(value)}"`);

export function historicalGroupNote(slug, id) {
  if (id === 'fratrie-des-oublies' && ['atone', 'bouillon'].includes(slug)) return 'Premier cercle d’Oropo';
  if (id === 'fratrie-des-oublies' && slug === 'volkaragnar') return '';
  if (id === 'gardiens' && slug === 'kerubim-crepin') return 'Première génération des Gardiens';
  if (id === 'ordre-du-coeur-vaillant' && slug === 'katar') return 'Ancien membre, avant sa possession';
  if (id === 'brak-n-black' && slug === 'maude') return 'Capitaine masquée';
  if (id === 'armee-de-nox' && slug === 'nox') return 'Chef de l’armée';
  if (id === 'armee-de-nox' && slug === 'igole') return 'Auxiliaire de Nox chargé de poursuivre Yugo et Adamaï';
  if (id === 'armee-de-nox' && slug === 'razortemps') return 'Machine de guerre conçue par Nox';
  if (id === 'famille-sheran-sharm' && slug === 'yugo') return 'Époux d’Amalia';
  if (id === 'famille-sheran-sharm' && slug === 'groukakoss') return 'Épouse de Clustus';
  if (id === 'roublards' && slug === 'raval') return 'Fondateur historique du clan des Roublards';
  if (id === 'fratrie-des-oublies' && confirmedGroupMembers[id].includes(slug)) return 'Ancienne appartenance à la Fratrie des Oubliés';
  if (id === 'armee-morts-croises') return 'Affiliation durant la campagne de Cornu Mollu';
  if (slug === 'solar' && id === 'gardiens-des-mois') return 'Ancienne appartenance : premier protecteur de Javian';
  if (slug === 'menalt' && id === 'ordre-du-coeur-vaillant') return 'Ancien commandant de l’Ordre du Cœur Vaillant';
  if (slug === 'echo' && id === 'voyageurs-dimensionnels') return 'Sous l’identité de l’Explorancienne';
  return '';
}

export function groupLink(root, slug, id, label) {
  const exists = fs.existsSync(path.join(root, 'pages/groupes', `${id}.html`));
  const href = exists ? `../groupes/${id}` : `/personnages?group=${encodeURIComponent(id)}`;
  const note = historicalGroupNote(slug, id);
  return `<a class="${exists ? 'character-group-link' : 'character-filter-link'}" href="${href}"${note ? ` title="${escape(note)}"` : ''}>${escape(label)}</a>`;
}

// Mode limité aux appartenances confirmées : conserve les autres cartes, les
// cadrages et les annotations éditoriales, puis synchronise les données dérivées.
export function applyConfirmedGroups(root, { check = false } = {}) {
  const pending = new Map();
  const read = file => pending.get(file) ?? fs.readFileSync(path.join(root, file), 'utf8');
  const stage = (file, value) => {
    const old = fs.readFileSync(path.join(root, file), 'utf8');
    const next = old.includes('\r\n') ? value.replace(/\r?\n/g, '\r\n') : value;
    if (old !== next) pending.set(file, next);
  };
  const selected = new Set([...Object.values(confirmedGroupMembers).flat(), ...Object.values(excludedGroupMembers).flat()]);
  const records = new Map();
  const indexFile = 'pages/personnages/personnages.html';
  const cardPattern = /<a\b[^>]*class="character-card"[^>]*href="\/pages\/personnages\/[^"?#]+"[^>]*>[\s\S]*?<\/a>/g;
  const index = read(indexFile).replace(cardPattern, card => {
    const slug = attr(card, 'href').split('/').pop();
    if (!selected.has(slug)) return card;
    const groups = attr(card, 'data-group').split(/\s+/).filter(Boolean);
    const labels = attr(card, 'data-group-label').split('||').filter(Boolean);
    for (let i = groups.length - 1; i >= 0; i--) {
      if (excludedGroupMembers[groups[i]]?.includes(slug)) {
        groups.splice(i, 1);
        labels.splice(i, 1);
      }
    }
    for (const id of confirmedGroupsFor(slug)) if (!groups.includes(id)) {
      groups.push(id); labels.push(confirmedGroupLabels[id]);
    }
    const next = setAttr(setAttr(card, 'data-group', groups.join(' ')), 'data-group-label', labels.join('||'));
    records.set(slug, { slug, groups, labels, card: next, name: plain(card.match(/<strong>([\s\S]*?)<\/strong>/)?.[1] || slug) });
    return next;
  });
  for (const slug of selected) if (!records.has(slug)) throw new Error(`Carte absente : ${slug}`);
  stage(indexFile, index);

  for (const [slug, record] of records) {
    const file = `pages/personnages/${slug}.html`;
    const html = read(file);
    const re = /(<div class="info-label">Groupe<\/div>\s*<div class="info-value">)([\s\S]*?)(<\/div>)/;
    const field = html.match(re);
    if (!field) throw new Error(`Champ Groupe absent : ${slug}`);
    const existing = new Map([...field[2].matchAll(/<a\b[^>]*>[\s\S]*?<\/a>/g)].map(([link]) => {
      const href = attr(link, 'href');
      return [href.includes('?group=') ? decodeURIComponent(href.split('?group=')[1]) : href.split('/').pop(), link];
    }));
    const value = record.groups.map((id, i) => {
      const link = existing.get(id);
      if (!link || (attr(link, 'href').includes('?group=') && fs.existsSync(path.join(root, 'pages/groupes', `${id}.html`)))) {
        return groupLink(root, slug, id, record.labels[i]);
      }
      const note = historicalGroupNote(slug, id);
      return note && !/\btitle=/.test(link) ? link.replace('<a ', `<a title="${escape(note)}" `) : link;
    }).join(', ');
    stage(file, html.replace(re, (_, before, old, after) => before + (value || 'Aucun groupe') + after));
  }

  // Ne pas reconstruire les grilles entières : leurs images et leur ordre sont éditoriaux.
  for (const name of fs.readdirSync(path.join(root, 'pages/groupes')).filter(name => name.endsWith('.html') && !name.endsWith('-biographie.html'))) {
    const file = `pages/groupes/${name}`, id = name.slice(0, -5);
    let html = read(file);
    const seen = new Set();
    html = html.replace(/(?:\r?\n[ \t]*)?<a\b[^>]*class="character-card[^>]*href="[^"?#]*\/personnages\/[^"?#]+"[^>]*>[\s\S]*?<\/a>/g, card => {
      const slug = attr(card, 'href').split('/').pop();
      if (excludedGroupMembers[id]?.includes(slug) && !card.includes('data-related-character')) return '';
      seen.add(slug);
      const record = records.get(slug);
      return record ? setAttr(setAttr(card, 'data-group', record.groups.join(' ')), 'data-group-label', record.labels.join('||')) : card;
    });
    const additions = [...records.values()].filter(r => r.groups.includes(id) && !seen.has(r.slug));
    if (additions.length) {
      const grid = /(<div class="region-characters-grid"[^>]*>)([\s\S]*?)(<\/div>)/;
      if (!grid.test(html)) throw new Error(`Grille des membres absente : ${file}`);
      const markup = additions.map(r => {
        const candidates = [`assets/personnages/membres/${r.slug}.webp`, `assets/personnages/cartes/${r.slug}.webp`, `assets/personnages/${r.slug}-portrait-hd.webp`];
        const portrait = attr(r.card.match(/<img\b[^>]*>/)?.[0] || '', 'src').split('?')[0];
        if (portrait.startsWith('../../assets/personnages/')) candidates.push(portrait.slice(6));
        const image = candidates.find(p => fs.existsSync(path.join(root, p)));
        if (!image) throw new Error(`Portrait absent : ${r.slug}`);
        const cls = attr(r.card, 'data-class'), universe = attr(r.card, 'data-universe');
        return `<a class="character-card region-character-card" href="../personnages/${r.slug}" data-character="${escape(r.name)}" data-class="${escape(cls)}" data-group="${r.groups.join(' ')}" data-group-label="${escape(r.labels.join('||'))}" data-universe="${escape(universe)}"><img src="../../${image}" alt="${escape(r.name)}" decoding="async" loading="lazy"><span class="character-card-shade"></span><span class="character-card-copy"><strong>${escape(r.name)}</strong><span>${escape(attr(r.card, 'data-class-label').replace(/\|\|/g, ', ') || cls)}</span></span></a>`;
      }).join('\n        ');
      html = html.replace(grid, (_, start, body, end) => start + body.trimEnd() + '\n        ' + markup + end);
    }
    stage(file, html);
  }

  // Remplacer uniquement les tableaux d'appartenance des personnages ciblés.
  for (const [file, key, field] of [['data/krosmoz-dle.json', 'slug', 'groupe'], ['data/personnages/character-links.json', 'href', 'groups']]) {
    const source = read(file), data = JSON.parse(source);
    let output = source;
    const visit = value => {
      if (!value || typeof value !== 'object') return;
      const record = records.get(value[key]);
      const labels = record?.labels.map(plain);
      if (labels && Array.isArray(value[field]) && JSON.stringify(labels) !== JSON.stringify(value[field])) {
        const re = new RegExp(`("${key}":\\s*"${record.slug}"[^{}]*?"${field}":\\s*)\\[[^\\]]*\\]`);
        const match = output.match(re);
        if (!match) throw new Error(`Groupes introuvables dans ${file} : ${record.slug}`);
        // Le catalogue de liens conserve une ligne par fiche, le DLE est indenté.
        const array = field === 'groups' ? JSON.stringify(labels) : JSON.stringify(labels, null, 2).replace(/\n/g, '\n    ');
        output = output.replace(re, (_, prefix) => prefix + array);
      }
      for (const child of Object.values(value)) visit(child);
    };
    visit(data); stage(file, output);
  }

  const searchFile = 'data/search/search-data.js';
  const search = read(searchFile), context = { window: {} };
  vm.runInNewContext(search, context);
  let updatedSearch = search;
  for (const row of context.window.KROSMOZ_SEARCH_DATA) {
    const record = records.get(row.href.replace(/\.html$/, '').split('/').pop());
    if (!record || !/personnages\//.test(row.href)) continue;
    let keywords = row.keywords || '';
    if (record.slug === 'pym-eoliath') keywords = keywords.replace(/\bdemons-heures\s*/g, '');
    for (const label of record.labels.map(plain)) if (!keywords.includes(label)) keywords += ' ' + label;
    const re = new RegExp(`("href"\\s*:\\s*${JSON.stringify(row.href).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}[^{}]*?"keywords"\\s*:\\s*)"(?:\\\\.|[^"\\\\])*"`);
    if (!re.test(updatedSearch)) throw new Error(`Entrée de recherche absente : ${record.slug}`);
    updatedSearch = updatedSearch.replace(re, (_, prefix) => prefix + JSON.stringify(keywords.trim()));
  }
  stage(searchFile, updatedSearch);
  if (!check) for (const [file, value] of pending) fs.writeFileSync(path.join(root, file), value, 'utf8');
  return { characters: records.size, files: [...pending.keys()] };
}
