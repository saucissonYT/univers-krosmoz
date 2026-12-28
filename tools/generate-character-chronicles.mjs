// Source unique : data/chroniques/catalogue.json et recits/*.html.
// npm run generate:chronicles répartit les récits sur les fiches existantes,
// résout les liens de personnages et publie les définitions courtes manquantes.
import { readFileSync, existsSync, writeFileSync } from 'node:fs';
import { resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';

const defaultRoot = fileURLToPath(new URL('../', import.meta.url));
const startMarker = '<!-- CHRONIQUES PARTAGEES : générées depuis data/chroniques/catalogue.json -->';
const endMarker = '<!-- FIN CHRONIQUES PARTAGEES -->';
const escapeHtml = value => String(value).replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const escapeRegex = value => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const validSlug = value => /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value);
export const groupedWorkSlug = 'dofus-aux-tresors-kerubim';

export function participantHref(id, participant, hasPage) {
  if (!validSlug(id)) throw Error(`Identifiant invalide : ${id}`);
  if (hasPage(id)) return id;
  if (!participant.lexicon?.description || !validSlug(participant.lexicon.id)) {
    throw Error(`Définition courte de lexique manquante pour ${id}`);
  }
  return `../lexique/lexique#${participant.lexicon.id}`;
}

export function linkStory(html, participants, people, destinations) {
  const linked = new Set();
  let anchorDepth = 0;
  // Les sources bibliographiques sont conservées telles quelles.
  const sourceAt = html.indexOf('<details');
  const prose = sourceAt < 0 ? html : html.slice(0, sourceAt);
  const sources = sourceAt < 0 ? '' : html.slice(sourceAt);
  const aliases = participants.flatMap(id => (people[id].aliases || [people[id].name]).map(name => ({id, name})))
    .sort((a, b) => b.name.length - a.name.length);
  const names = new Map(aliases.map(alias => [alias.name, alias.id]));
  const pattern = new RegExp(`(?<![\\p{L}\\p{N}])(?:${aliases.map(alias => escapeRegex(alias.name)).join('|')})(?![\\p{L}\\p{N}])`, 'gu');
  return prose.split(/(<[^>]+>)/g).map(part => {
    if (part.startsWith('<')) {
      if (/^<a\s/i.test(part)) {
        anchorDepth++;
        const href = part.match(/href="([^"]+)"/)?.[1];
        const id = Object.keys(people).find(key => href === key || href === destinations[key]);
        if (id) {
          linked.add(id);
          return part.replace(/href="[^"]+"/, `href="${escapeHtml(destinations[id])}"`);
        }
      } else if (/^<\/a\s*>/i.test(part)) anchorDepth = Math.max(0, anchorDepth - 1);
      return part;
    }
    if (anchorDepth) return part;
    return part.replace(pattern, name => {
      const id = names.get(name);
      if (linked.has(id)) return name;
      linked.add(id);
      return `<a href="${escapeHtml(destinations[id])}">${name}</a>`;
    });
  }).join('') + sources;
}

export function workHref(story, hasWorkPage) {
  const slug = story.work?.slug;
  return slug && validSlug(slug) && hasWorkPage(slug) ? `../histoire/${slug}` : null;
}

export function renderWorkSource(story, href) {
  const source = escapeHtml(story.source);
  if (!href || !story.work?.title) return source;
  const title = escapeHtml(story.work.title);
  return source.replace(title, `<a href="${escapeHtml(href)}">${title}</a>`);
}

function renderSection(characterName, chronicles, people, stories, workLinks, relocated = []) {
  return `${startMarker}
  <section class="character-chronicles" data-character-name="${escapeHtml(characterName)}"${relocated.length ? ` data-moved-chronicles="${relocated.map(story => story.slug).join(' ')}" data-work-href="../histoire/${groupedWorkSlug}"` : ''} id="chroniques" aria-labelledby="chroniques-title">
    <h2 class="character-chronicles-title" id="chroniques-title"><span>Chroniques</span></h2>
${relocated.length ? `    <p class="character-chronicles-work-link"><a href="../histoire/${groupedWorkSlug}#chroniques">Lire les chroniques d’Aux trésors de Kerubim</a></p>\n` : ''}\
    <div class="character-chronicles-grid" id="chroniques-grid">
${chronicles.map((story, index) => `      <div class="character-chronicle-item"${index >= 4 ? ' hidden' : ''}>
      <a class="character-chronicle-card character-chronicle-card--illustrated" href="?bio=complete&amp;chronique=${story.slug}" data-participants="${escapeHtml(story.participants.map(id => people[id].name).join(' · '))}">
        <span class="character-chronicle-media">
          <img class="character-chronicle-image" src="../..${story.image}" data-hero-src="../..${story.hero}" width="960" height="540" alt="${escapeHtml(story.alt)}" loading="lazy" decoding="async">
          <span class="character-chronicle-action" aria-hidden="true">Lire la chronique</span>
        </span>
        <span class="character-chronicle-copy"><strong>${escapeHtml(story.title)}</strong></span>
      </a>
      <span class="character-chronicle-source">(${renderWorkSource(story, workLinks.get(story.slug))})</span>
      </div>`).join('\n')}
    </div>
    <button class="character-chronicles-more" type="button" hidden aria-expanded="false" aria-controls="chroniques-grid">Voir plus de chroniques</button>
  </section>
${chronicles.map(story => `  <template id="chronique-${story.slug}">\n${stories.get(story.slug)}\n  </template>`).join('\n')}
${endMarker}`;
}

export function compareChronicles(a, b) {
  // Les récits regroupés prennent la place de leur premier épisode.
  // Les quêtes et autres récits sans numéro viennent après la série.
  const firstEpisode = story => Number(story.source.match(/épisodes?\s+(\d+)/i)?.[1] ?? Number.MAX_SAFE_INTEGER);
  return firstEpisode(a) - firstEpisode(b);
}

export function buildPublication(root = defaultRoot) {
  const read = file => readFileSync(resolve(root, file), 'utf8');
  const catalogue = JSON.parse(read('data/chroniques/catalogue.json'));
  const {participants: people, chronicles} = catalogue;
  const hasPage = id => existsSync(resolve(root, `pages/personnages/${id}.html`));
  const destinations = Object.fromEntries(Object.entries(people).map(([id, person]) => [id, participantHref(id, person, hasPage)]));
  const stories = new Map();
  const workLinks = new Map();
  for (const story of chronicles) {
    if (!validSlug(story.slug) || stories.has(story.slug)) throw Error(`Chronique invalide ou dupliquée : ${story.slug}`);
    if (!story.participants.length || new Set(story.participants).size !== story.participants.length) throw Error(`Participants invalides : ${story.slug}`);
    for (const id of story.participants) if (!people[id]) throw Error(`Participant inconnu : ${id}`);
    const storyFile = resolve(root, 'data/chroniques', story.story);
    if (!storyFile.startsWith(resolve(root, 'data/chroniques/recits') + sep)) throw Error('Chemin de récit invalide');
    const assets = [story.image, story.hero];
    for (const [id, illustration] of Object.entries(story.illustrationsByCharacter || {})) {
      if (!story.participants.includes(id) || !illustration.alt?.trim()) throw Error(`Illustration invalide pour ${id} dans ${story.slug}`);
      assets.push(illustration.image, illustration.hero);
    }
    for (const asset of assets) {
      if (!asset.startsWith('/assets/') || asset.includes('..') || !existsSync(resolve(root, '.' + asset))) throw Error(`Illustration absente : ${asset}`);
    }
    const original = readFileSync(storyFile, 'utf8').trim();
    const sourceBlock = original.match(/<details class="bio-sources">([\s\S]*?)<\/details>/)?.[1] || '';
    const sourceCount = (sourceBlock.match(/<li\b/g) || []).length;
    if (sourceCount < 1 || sourceCount > 2) throw Error(`Une ou deux sources maximum sont requises : ${story.slug}`);
    for (const [, url] of sourceBlock.matchAll(/href="(https?:[^"]+)"/g)) {
      if (/(?:^|\.)(?:fandom\.com|wikia\.com|otakia\.com|wikipedia\.org|wikimonde\.com)$/.test(new URL(url).hostname)) {
        throw Error(`Source de lore exclue : ${url}`);
      }
    }
    const workLink = workHref(story, slug => existsSync(resolve(root, `pages/histoire/${slug}.html`)));
    workLinks.set(story.slug, workLink);
    let linked = linkStory(original, story.participants, people, destinations);
    if (workLink) linked = linked.replace(/<cite>([^<]+)<\/cite>/g, (cite, title) => title.includes(story.work.title)
      ? `<cite><a href="${workLink}">${title}</a></cite>` : cite);
    stories.set(story.slug, linked);
  }
  const currentPages = [...new Set(chronicles.flatMap(story => story.participants).filter(hasPage))];
  const manifest = 'data/chroniques/publication.json';
  const previousPages = existsSync(resolve(root, manifest)) ? JSON.parse(read(manifest)).pages : [];
  const files = new Map();
  const hash = file => createHash('sha256').update(readFileSync(resolve(root, file))).digest('hex').slice(0, 10);
  const workStories = chronicles.filter(story => story.work?.slug === groupedWorkSlug).sort(compareChronicles);
  for (const id of new Set([...currentPages, ...previousPages, groupedWorkSlug])) {
    const isWork = id === groupedWorkSlug;
    if (!validSlug(id) || (!isWork && !hasPage(id))) continue;
    const file = `pages/${isWork ? 'histoire' : 'personnages'}/${id}.html`;
    let html = read(file);
    const newline = html.includes('\r\n') ? '\r\n' : '\n';
    const characterName = html.match(/<h1 class="hero-name">([^<]+)<\/h1>/)?.[1] || people[id]?.name || id;
    const selected = isWork ? workStories : chronicles
      .filter(story => story.participants.includes(id) && story.work?.slug !== groupedWorkSlug)
      .sort(compareChronicles)
      .map(story => {
        const illustration = story.illustrationsByCharacter?.[id];
        if (!illustration) return story;
        const { image, hero, alt } = illustration;
        return { ...story, image, hero, alt };
      });
    const relocated = isWork ? [] : workStories.filter(story => story.participants.includes(id));
    const pageStories = isWork ? new Map([...stories].map(([slug, text]) => [slug,
      text.replace(/href="([a-z0-9-]+)([?#][^"]*)?"/g, 'href="../personnages/$1$2"')
    ])) : stories;
    const section = selected.length || relocated.length
      ? renderSection(characterName, selected, people, pageStories, workLinks, relocated).replace(/\r?\n/g, newline) + newline
      : '';
    const published = new RegExp(escapeRegex(startMarker) + '[\\s\\S]*?' + escapeRegex(endMarker) + '(?:\\r?\\n)?');
    if (published.test(html)) {
      // Conserver l’emplacement des chroniques, notamment avant la galerie de médias.
      html = html.replace(published, () => section);
    } else {
      // Migration du prototype déjà présent sur Kerubim.
      html = html.replace(/  <section class="character-chronicles"[\s\S]*?<\/section>\s*/g, '')
        .replace(/\s*<template id="chronique-[^"]+">[\s\S]*?<\/template>/g, '');
      if (section) html = html.replace('</main>', () => section + '</main>');
    }
    for (const asset of ['styles/personnages/character-chronicles.css', 'scripts/character-chronicles.js']) {
      html = html.replace(new RegExp(`<${asset.endsWith('.css') ? 'link' : 'script'}[^>]*(?:href|src)="../../${escapeRegex(asset)}[^" ]*"[^>]*>${asset.endsWith('.js') ? '<\\/script>' : ''}\\r?\\n?`, 'g'), '');
      if (selected.length || relocated.length) {
        const tag = asset.endsWith('.css') ? `<link rel="stylesheet" href="../../${asset}?v=${hash(asset)}">` : `<script src="../../${asset}?v=${hash(asset)}" defer></script>`;
        const closing = asset.endsWith('.css') ? '</head>' : '</body>';
        html = html.replace(closing, tag + newline + closing);
      }
    }
    html = html.replace(/scripts\/site-common\.js\?v=[^" ]+/g, `scripts/site-common.js?v=${hash('scripts/site-common.js')}`);
    files.set(file, html);
  }
  const lexiconEntries = Object.entries(people).filter(([id]) => !hasPage(id)).map(([, person]) => ({
    id: person.lexicon.id, title: person.lexicon.title || person.name,
    letter: (person.lexicon.title || person.name).normalize('NFD').replace(/[\u0300-\u036f]/g, '').charAt(0).toUpperCase(),
    category: 'personnages', type: 'Personnage', description: person.lexicon.description,
    ...(person.lexicon.image ? { image: person.lexicon.image } : {}),
    ...(person.lexicon.links ? { links: person.lexicon.links } : {}),
    ...(person.lexicon.related ? { related: person.lexicon.related } : {}),
    sources: person.lexicon.sources || [],
  }));
  const lexiconFile = 'data/lexique/chronicle-entries.js';
  const lexiconScript = `// Généré par tools/generate-character-chronicles.mjs.\nwindow.KROSMOZ_CHRONICLE_LEXICON_ENTRIES = ${JSON.stringify(lexiconEntries, null, 2)};\n`;
  files.set(lexiconFile, lexiconScript);
  const lexiconPage = 'pages/lexique/lexique.html';
  let lexiconHtml = read(lexiconPage).replace(/<script[^>]*src="..\/..\/data\/lexique\/chronicle-entries\.js[^" ]*"[^>]*><\/script>\r?\n?/g, '');
  const lexiconHash = createHash('sha256').update(lexiconScript).digest('hex').slice(0,10);
  lexiconHtml = lexiconHtml.replace(/(<script[^>]*src="..\/..\/data\/lexique\/entries\.js[^>]*><\/script>)/, `$1\n<script src="../../${lexiconFile}?v=${lexiconHash}"></script>`);
  lexiconHtml = lexiconHtml.replace(/scripts\/lexique\.js\?v=[^" ]+/g, `scripts/lexique.js?v=${hash('scripts/lexique.js')}`);
  files.set(lexiconPage, lexiconHtml);
  files.set(manifest, JSON.stringify({pages:currentPages}, null, 2) + '\n');
  const publicIndex = [...chronicles].sort(compareChronicles).flatMap(story => {
    const id = story.participants.find(hasPage);
    const page = story.work?.slug === groupedWorkSlug ? `histoire/${groupedWorkSlug}` : id && `personnages/${id}`;
    if (!page) return [];
    return [{
      title: story.title,
      source: story.source,
      image: story.image,
      href: `/pages/${page}?bio=complete&chronique=${story.slug}`
    }];
  });
  files.set('data/chroniques/index-public.json', JSON.stringify(publicIndex, null, 2) + '\n');
  return files;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const check = process.argv.includes('--check');
  let changed = 0;
  for (const [file, content] of buildPublication()) {
    const destination = resolve(defaultRoot, file);
    if (existsSync(destination) && readFileSync(destination, 'utf8') === content) continue;
    changed++;
    if (!check) writeFileSync(destination, content, 'utf8');
    console.log(`${check ? 'À régénérer' : 'Publié'} : ${file}`);
  }
  if (check && changed) process.exitCode = 1;
  else console.log(`Chroniques synchronisées (${changed} fichier(s) mis à jour).`);
}
