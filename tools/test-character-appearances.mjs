import assert from 'node:assert/strict';
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { runInNewContext } from 'node:vm';

const root = new URL('../', import.meta.url);
const read = file => fs.readFileSync(new URL(file, root), 'utf8');
const data = JSON.parse(read('data/personnages/character-appearances.json'));
assert.deepEqual(data.categories.map(c => c.label), [
  'Dofus (Jeux)', 'Dofus (Livres)', 'Wakfu (Jeux)', 'Wakfu (Livres)',
  'Waven', 'Wakfu la série', 'Dofus le film', 'Dofus aux trésors de Kerubim',
  'Lance Dur', 'Bestiale', 'Welsh & Shedar', 'Savara',
]);
const ids = slug => data.characters[slug].appearances.map(a => a.category);
assert.deepEqual(ids('savara'), ['savara'], 'Savara reste une exception explicite.');
assert.equal(data.characters.savara.appearances[0].href, '../histoire/savara');
assert.deepEqual(ids('yugo'), ['wakfu-games', 'wakfu-books', 'waven', 'wakfu-series']);
assert.deepEqual(ids('kriss-la-krass'), ['wakfu-games', 'wakfu-books', 'wakfu-series']);
for (const slug of ['adamai', 'qilby', 'oropo', 'goultard', 'tristepin', 'evangelyne', 'ruel-stroud']) {
  assert.ok(ids(slug).includes('waven'), `Rôle distinct du compagnon dans Waven : ${slug}`);
}
const index = read('pages/personnages/personnages.html');
assert.ok(index.includes('<span>Apparitions</span><strong>Toutes</strong>'));
assert.match(index, /href="\/pages\/personnages\/kriss-la-krass"[^>]*data-universe-label="Wakfu \(Jeux\)\|\|Wakfu \(Livres\)\|\|Wakfu la série"/);
assert.deepEqual(ids('nogord-l-ezarale'), ['wakfu-games'], 'Un boss de Wakfu ne devient pas un personnage du jeu Dofus.');
assert.deepEqual(ids('ala-babi'), ['dofus-books'], 'Un personnage du manga ne devient pas un PNJ du MMO.');
assert.deepEqual(ids('crocosec'), ['dofus-books', 'kerubim']);
const appearance = (slug, category) => data.characters[slug].appearances.find(a => a.category === category);
for (const [category, work, characters] of [
  ['dofus-games', 'dofus-mmo', ['chibi', 'zabel-sheran-sharm', 'canelle-sheran-sharm', 'annette-sheran-sharm']],
  ['dofus-books', 'kerubim', ['crocosec', 'dieu-ecaflip']],
  ['dofus-books', 'dofus-arena-manga', ['dieu-xelor']],
  ['dofus-books', 'les-dessous-de-dofus', ['lilotte', 'khan-karkass']],
  ['wakfu-games', 'wakfu-gardiens-1', ['armant-sheran-sharm', 'drill', 'gruffon', 'joris-jurgen', 'kriss-la-krass', 'sybannak', 'xav-le-boulanger']],
  ['wakfu-games', 'wakfu-mmo', ['roi-sheran-sharm', 'sylargh']],
  ['waven', 'waven-jeu', ['kabrok', 'miranda', 'toross-mordal']],
  ['wakfu-series', 'wakfu-saison-1', ['drill']],
  ['wakfu-series', 'wakfu-saison-2', ['balthazar', 'moumoune-stroud', 'pandiego-de-la-vega', 'phaeris', 'riglesse', 'wa-wabbit']],
  ['wakfu-series', 'wakfu-saison-4', ['aurora', 'madagaskan']],
  ['wakfu-series', 'wakfu-oav-livre-2', ['atcham-crepin', 'kerubim-crepin', 'maskemane', 'percimol', 'ush-galesh']],
  ['wakfu-series', 'ogrest-la-legende', ['dathura', 'otomai']],
]) {
  for (const slug of characters) {
    assert.equal(appearance(slug, category)?.href, '../histoire/' + work, slug + ' — ' + category);
  }
}
for (const slug of ['kanigroo', 'tortue-brutale']) {
  assert.match(appearance(slug, 'dofus-books').evidence.join(' '), /Une étoile pour le shérif/i);
}
assert.match(appearance('gruffon', 'wakfu-books').evidence.join(' '), /Réunion de famille/i);
assert.match(appearance('qilby', 'dofus-games').evidence.join(' '), /Qilby.*Inglorium/);
assert.doesNotMatch(appearance('qilby', 'dofus-games').evidence.join(' '), /Noximilien/);
for (const slug of ['lilotte', 'toross-mordal', 'yugo']) assert.ok(!ids(slug).includes('dofus-games'));
assert.ok(ids('lupa').includes('dofus-books'));
for (const slug of ['kali', 'lacrima', 'lupa', 'otomai', 'poo', 'sipho', 'toxine']) {
  assert.ok(ids(slug).includes('dofus-books'), `Classement d’Ogrest conservé : ${slug}`);
  assert.ok(ids(slug).includes('wakfu-books'), `Autres livres Wakfu non exclus faute de preuve : ${slug}`);
}
assert.ok(ids('joris-jurgen').includes('welsh-shedar'));
assert.ok(ids('ogrest').includes('wakfu-games'));
assert.ok(!ids('grivas').includes('dofus-games'), 'Le nom du site source ne détermine pas une apparition dans un jeu.');
assert.ok(!ids('nimoda').includes('waven'), 'Une époque ne prouve pas une apparition dans le jeu.');
for (const [slug, category] of [
  ['nox', 'dofus-games'], ['oropo', 'dofus-games'], ['qilby', 'dofus-games'],
  ['toross-mordal', 'wakfu-games'], ['ruel-stroud', 'wakfu-games'], ['bordegann', 'wakfu-games'],
  ['khan-karkass', 'wakfu-games'], ['efrim', 'waven'], ['lancedur', 'waven'], ['igole', 'wakfu-games'],
  ['lotie', 'wakfu-books'], ['nausea', 'wakfu-books'], ['cire-momore', 'waven'],
]) assert.ok(ids(slug).includes(category), `Présence sourcée : ${slug}/${category}`);
assert.ok(!ids('sipho').includes('dofus-games'), 'Une récompense future ne vaut pas une apparition publiée.');
for (const [slug, category] of [
  ['galanthe', 'wakfu-books'], ['chevalier-feuille', 'wakfu-games'], ['reines-de-bonta', 'dofus-film'],
  ['demon-i', 'dofus-games'], ['demon-i', 'dofus-books'], ['bellodana', 'dofus-games'],
  ['balance-krosmique', 'dofus-games'], ['bordegann', 'waven'], ['ogrest', 'waven'],
  ['katar', 'wakfu-series'], ['medoroziam', 'wakfu-series'],
]) assert.ok(ids(slug).includes(category), `Une absence de confirmation ne supprime pas l’existant : ${slug}/${category}`);
assert.equal(data.characters.galanthe.profileClass, 'IOP');
assert.equal(data.characters.gonard.profileClass, 'MONSTRE');
assert.equal(data.characters.mou.profileClass, 'ÉCAFLIP');
assert.equal(data.characters.atone.sex, 'Inconnu', 'Asexué ne doit pas être inféré sans preuve.');
assert.equal(data.characters['chevalier-tenebres'].sex, 'Homme', 'Ténèbre est identifié parmi les cinq frères dans le récit du tome 3.');
assert.equal(data.characters['elaine-encre-noir'].sex, 'Inconnu', 'Une fiche collective ne reçoit pas le sexe d’un seul membre.');
const charactersByWork = new Map();
for (const slug of Object.keys(data.characters)) {
  const html = read(`pages/personnages/${slug}.html`);
  const panel = html.match(/<aside class="info-panel"[^>]*>([\s\S]*?)<\/aside>/)?.[1];
  assert.ok(panel, `Panneau présent : ${slug}`);
  const labels = [...panel.matchAll(/class="info-label">([^<]+)<\/div>/g)].map(m => m[1]);
  assert.deepEqual(labels, ['Classe', 'Sexe', 'Rôle', 'Groupe', 'Apparitions'], `Cinq champs ordonnés : ${slug}`);
  const character = data.characters[slug];
  for (const note of character.appearanceReviewNotes ?? []) {
    if (note.status === 'retablie') assert.ok(ids(slug).includes(note.category), `Apparition conservée malgré le doute : ${slug}/${note.category}`);
  }
  for (const correction of character.confirmedAppearanceCorrections ?? []) {
    assert.ok(correction.evidence.length && correction.reason, `Correction documentée : ${slug}`);
    assert.ok(!ids(slug).includes(correction.category), `Correction précise maintenue : ${slug}/${correction.category}`);
    if (correction.replacement) assert.ok(ids(slug).includes(correction.replacement), `Reclassement sans perte : ${slug}`);
  }
  assert.ok(['Homme', 'Femme', 'Inconnu'].includes(character.sex), `Sexe valide : ${slug}`);
  assert.ok(character.sexEvidence.length && character.review.comparison, `Traçabilité de la revue : ${slug}`);
  assert.ok(panel.includes(`<div class="info-label">Sexe</div><div class="info-value">${character.sex}</div>`));
  if (!character.appearances.length) {
    assert.ok(character.reviewNote && character.unconfirmedAppearances.length, `Absence documentée : ${slug}`);
    assert.match(panel, /Apparitions<\/div>\s*<div class="info-value">Non précisé<\/div>/);
  }
  for (const appearance of character.appearances) {
    if (appearance.category === 'waven') {
      assert.ok(appearance.evidence.some(source => !source.includes('/companions')),
        `Un compagnon seul ne compte pas comme apparition dans Waven : ${slug}`);
    }
    assert.ok(!(appearance.category === 'wakfu-books' && appearance.href.includes('/ogrest-')), `Classement d’Ogrest : ${slug}`);
    if (appearance.category === 'wakfu-books') {
      assert.ok(!appearance.evidence.every(source => /Ogrest\s*,\s*manga/i.test(source)),
        'Le manga Ogrest ne peut pas justifier seul la catégorie Wakfu (Livres) de ' + slug);
    }
    assert.ok(!character.unconfirmedAppearances?.some(a => a.category === appearance.category), `Pas de réserve contradictoire : ${slug}`);
  }
  assert.ok(!/<img\b/.test(panel), `Pas de portrait ajouté : ${slug}`);
  assert.ok(!panel.includes('universe='), `Liens vers les œuvres : ${slug}`);
  const links = [...panel.matchAll(/class="character-filter-link character-appearance-link" href="([^"]+)">([^<]+)<\/a>/g)];
  assert.equal(links.length, data.characters[slug].appearances.length, `Toutes les apparitions sont cliquables : ${slug}`);
  const field = panel.match(/class="info-label">Apparitions<\/div>\s*<div class="info-value">([\s\S]*?)<\/div>/)?.[1];
  assert.ok(field, `Champ Apparitions de ${slug}`);
  const destinations = [];
  for (const entry of character.appearances) {
    for (const link of [entry, ...(entry.works ?? [])]) {
      assert.ok(link.evidence?.length, `Source du rôle de ${slug} dans ${link.href}`);
      destinations.push(link.href);
      if (!charactersByWork.has(link.href)) charactersByWork.set(link.href, []);
      charactersByWork.get(link.href).push({ slug, category: entry.category });
    }
  }
  const hrefs = [...field.matchAll(/<a\b[^>]*href="([^"]+)"/g)].map(match => match[1].replaceAll('&amp;', '&'));
  assert.deepEqual(hrefs, destinations, `Liens principaux et œuvres supplémentaires de ${slug}`);
}

// Même limite que le générateur SEO pour charger le catalogue sans le code du DOM.
const catalogue = read('scripts/chronologie-oeuvres.js');
const marker = 'window.KROSMOZ_WORKS = works;';
assert.ok(catalogue.includes(marker), 'Catalogue des œuvres introuvable');
const context = { window: {} };
runInNewContext(catalogue.slice(0, catalogue.indexOf(marker) + marker.length), context, { timeout: 1000 });
const detail = read('scripts/oeuvre-detail.js');
const selector = detail.match(/const selectCharacters = ([\s\S]*?\n  \});/);
assert.ok(selector, 'Sélection des portraits introuvable');
const select = runInNewContext(selector[1], {}, { timeout: 1000 });
const profiles = JSON.parse(read('data/personnages/character-links.json')).relatedCharacters;
const selected = (work, list) => Array.from(select(work, list), ch => ch.href);
assert.deepEqual(selected({ preview: 'Les dragons des deux cités de Bonta et Brâkmar.' }, profiles), []);
const kouto = { preview: 'Kouto Smisse face à un Iop.' };
assert.deepEqual(selected(kouto, profiles), ['kouto-smisse']);
assert.deepEqual(selected(kouto, profiles.filter(card => card.href !== 'kouto-smisse')), []);
assert.deepEqual(selected({ preview: 'Remington et Grany Smisse' }, profiles).sort(), ['grany-smisse', 'remington-smisse']);
assert.deepEqual(selected({ preview: 'Tristepin retrouve Amalia.' }, profiles).sort(), ['amalia-sheran-sharm', 'tristepin']);
assert.deepEqual(selected({ preview: 'Ruel Stroud', characters: [] }, profiles), []);
const leads = {
  boufbowl: ['kriss-la-krass', 'atilah-stroud'],
  'dofus-aux-tresors-kerubim-romans': ['kerubim-crepin', 'joris-jurgen'],
  'dofus-les-mains-eniripsa': ['brumenie', 'elexter'],
  'dofus-livres-jeux': ['meriana', 'dark-vlad'],
  'les-chroniques-de-wakfu': [], // Ruel ramasse la pièce dans la série animée.
  'wakfu-heroes-percimol': ['percimol', 'aureal'],
  'wakfu-ile-de-lorose': ['jeanjean', 'pedili'],
  'wakfu-la-serie-bd': ['yugo', 'ruel-stroud'],
  'wakfu-les-larmes-de-sang': ['silas', 'naima'],
  'wakfu-romans': ['yugo', 'gruffon'],
};
for (const book of Object.keys(leads)) {
  assert.ok(fs.existsSync(new URL(`assets/oeuvres/bannieres/${book}.webp`, root)), `Bannière de ${book}`);
  const entries = context.window.KROSMOZ_WORKS.filter(work => work.slug === book);
  assert.equal(entries.length, 1, `Une seule œuvre dans le catalogue pour ${book}`);
  const [work] = entries;
  assert.equal(work.href, '../histoire/' + book);
  assert.equal(work.heroImage, '../../assets/oeuvres/bannieres/' + book + '.webp');
  const cast = Array.from(work.characters);
  assert.equal(new Set(cast).size, cast.length, `Personnage en double pour ${book}`);
  assert.deepEqual(cast.slice(0, 2), leads[book], `Personnages présentés en premier pour ${book}`);
  assert.deepEqual(selected(work, profiles), leads[book], `Portraits rendus pour ${book}`);
  const story = read(`pages/histoire/${book}.html`);
  const jsonLd = story.match(/<script\b[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/)?.[1];
  assert.ok(jsonLd, `Article JSON-LD de ${book}`);
  const article = JSON.parse(jsonLd);
  assert.deepEqual(article.relatedLink.filter(href => href.includes('/personnages/')),
    cast.map(slug => 'https://univers-krosmoz.fr/pages/personnages/' + slug),
    `Les personnages du JSON-LD correspondent au catalogue pour ${book}`);

  // Bolgrot intervient en esprit et Beldarion commande la quête. Ils ont
  // une référence sur leur fiche sans faire partie des portraits proposés.
  const indirect = book === 'dofus-livres-jeux' ? ['bolgrot', 'roi-beldarion'] : [];
  const category = book.startsWith('dofus-') ? 'dofus-books' : 'wakfu-books';
  const returns = charactersByWork.get(work.href) ?? [];
  for (const entry of returns) assert.equal(entry.category, category, `Catégorie de ${entry.slug} pour ${book}`);
  assert.deepEqual(returns.map(entry => entry.slug).sort(), [...cast, ...indirect].sort(),
    `Liens de retour des fiches pour ${book}`);
}
const dle = JSON.parse(read('data/krosmoz-dle.json'));
// Les notices restent accessibles depuis leur œuvre sans générer de carte personnage.
const lexicon = { window: {} };
runInNewContext(read('data/lexique/entries.js'), lexicon, { timeout: 1000 });
for (const [slug, book] of [
  ['oskar-khas', 'dofus-livres-jeux'],
  ['furye', 'dofus-livres-jeux'],
  ['loutonis', 'wakfu-ile-de-lorose'],
]) {
  const notices = lexicon.window.KROSMOZ_LEXICON_ENTRIES.filter(entry => entry.id === slug);
  assert.equal(notices.length, 1, `Notice unique pour ${slug}`);
  assert.ok(notices[0].links[`histoire/${book}`], `Œuvre liée à la notice de ${slug}`);
  assert.ok(read(`pages/histoire/${book}.html`).includes(`href="/pages/lexique#${slug}"`), `Renvoi du récit vers ${slug}`);
  assert.ok(!Object.hasOwn(data.characters, slug), `Aucune fiche personnage pour ${slug}`);
  assert.ok(!profiles.some(card => card.href === slug), `Aucun portrait proposé pour ${slug}`);
  assert.ok(!dle.some(character => character.slug === slug), `Pas de fiche DLE pour ${slug}`);
}
const categoryLabels = Object.fromEntries(data.categories.map(category => [category.id, category.label]));
for (const character of dle) {
  const profile = data.characters[character.slug];
  if (!profile) continue; // Le DLE conserve aussi des entrées du lexique.
  assert.equal(character.sexe, profile.sex, `Sexe DLE cohérent : ${character.slug}`);
  assert.deepEqual(character.apparitions, profile.appearances.map(a => categoryLabels[a.category]), `Apparitions DLE cohérentes : ${character.slug}`);
  const internalLinks = profile.appearances.filter(a => a.href.startsWith('../histoire/'))
    .map(a => ({ name: categoryLabels[a.category], href: a.href.replace('..', '/pages') }));
  assert.deepEqual(character.appearanceLinks, internalLinks, 'Liens des œuvres du DLE pour ' + character.slug);
  if (profile.profileClass) assert.equal(character.classe, profile.profileClass);
}
execFileSync(process.execPath, [fileURLToPath(new URL('./generate-character-appearances.mjs', import.meta.url)), '--check'], { stdio: 'inherit' });
console.log('Apparitions : catégories, cas de régression et panneaux validés.');
