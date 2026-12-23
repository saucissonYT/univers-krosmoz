import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { root } from './config.mjs';
import { isLocalContentFile } from './content-files.mjs';
import { cacheCatalog } from './catalog-cache.mjs';

const attrs = text => Object.fromEntries([...String(text).matchAll(/([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g)].map(m => [m[1].toLowerCase(), m[2] ?? m[3]]));
const decode = text => String(text || '').replace(/&#x([0-9a-f]+);/gi,(_,n)=>String.fromCodePoint(parseInt(n,16)))
  .replace(/&#(\d+);/g,(_,n)=>String.fromCodePoint(Number(n))).replace(/&(amp|quot|apos|#39|nbsp|eacute|egrave|ecirc|agrave|acirc|ocirc|icirc|ugrave|ucirc|ccedil);/gi,(_,name)=>({amp:'&',quot:'"',apos:"'",'#39':"'",nbsp:' ',eacute:'é',egrave:'è',ecirc:'ê',agrave:'à',acirc:'â',ocirc:'ô',icirc:'î',ugrave:'ù',ucirc:'û',ccedil:'ç'}[name.toLowerCase()]));
const clean = text => decode(String(text || '').replace(/<[^>]*>/g,' ')).replace(/\s+/g,' ').trim();
const classes = value => new Set(String(value || '').split(/\s+/).filter(Boolean));
const assetUrl = (value, from) => {
  if (!value || /^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(value) && !/^https?:\/\/(?:www\.)?univers-krosmoz\.fr\//i.test(value)) return null;
  try { const url=new URL(decode(value),'https://univers-krosmoz.fr/'+from);return url.pathname.startsWith('/assets/') ? decodeURIComponent(url.pathname) : null; }
  catch { return null; }
};

// Seules les déclarations non conditionnelles sont nécessaires aux bannières
// actuelles. Une règle de vignette mobile ne devient pas une illustration source.
function cssRules(source) {
  const text=source.replace(/\/\*[\s\S]*?\*\//g,'');const rules=[];let cursor=0;
  while(cursor<text.length){
    const open=text.indexOf('{',cursor);if(open<0)break;let depth=1,close=open+1;
    while(close<text.length && depth){if(text[close]==='{')depth++;else if(text[close]==='}')depth--;close++;}
    const selector=text.slice(cursor,open).trim(),body=text.slice(open+1,close-1);
    if(selector.includes('.character-hero-bg') && !selector.startsWith('@') && !body.includes('{')){
      const image=background(body);
      if(image)rules.push({selector,image});
    }
    cursor=close;
  }
  return rules;
}
function background(body) {
  const declarations=[...body.matchAll(/(?:^|;)\s*background(?:-image)?\s*:\s*([^;]+)/gi)];
  if(!declarations.length)return null;
  const value=declarations.at(-1)[1];const match=value.match(/url\(\s*(?:"([^"]*)"|'([^']*)'|([^\s)]+))\s*\)/i);
  return {url:match ? (match[1] ?? match[2] ?? match[3]) : null,important:/!important\s*$/i.test(value)};
}
function matchesSelector(selector, bodyClasses, slug) {
  if(selector.trim()==='.character-hero-bg')return slug==='tristepin' ? {specificity:1,default:true}:null;
  const match=selector.trim().match(/^(body)?((?:\.[a-z0-9_-]+)+)\s+\.character-hero-bg$/i);
  if(!match)return null;
  const required=[...match[2].matchAll(/\.([a-z0-9_-]+)/gi)].map(m=>m[1]);
  if(!required.some(name=>name.startsWith('character-')) || !required.every(name=>bodyClasses.has(name)))return null;
  return {specificity:(required.length+1)*10+(match[1]?1:0),default:false};
}

const readPublishedFiches = cacheCatalog(() => buildCharacterFiches(root));
// Conserver la promesse partagée telle quelle : son identité permet à Splash
// de détecter le renouvellement des fiches, même pendant leur chargement.
export function readCharacterFiches({baseRoot=root}={}) {
  return baseRoot === root ? readPublishedFiches() : buildCharacterFiches(baseRoot);
}

async function buildCharacterFiches(baseRoot) {
  const indexFile='pages/personnages/personnages.html';
  const source=await readFile(join(baseRoot,indexFile),'utf8');
  const grid=[...source.matchAll(/<section\b([^>]*)>([\s\S]*?)<\/section>/gi)].find(m=>attrs(m[1])['data-p2-grid']==='personnages');
  if(!grid)throw new Error('La section Personnages de l’index est introuvable.');
  const seen=new Set(),duplicates=[],invalidLinks=[],references=[];
  for(const match of grid[2].matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/gi)){
    const attributes=attrs(match[1]);if(!classes(attributes.class).has('character-card'))continue;
    const href=decode(attributes.href || '');const path=href.match(/^\/pages\/personnages\/([a-z0-9-]+)(?:\.html)?\/?(?:[?#].*)?$/);
    if(!path){invalidLinks.push(href);continue;}
    const slug=path[1];
    if(seen.has(slug)){duplicates.push(slug);continue;}
    seen.add(slug);
    references.push({slug,nom:clean(match[2].match(/<strong\b[^>]*>([\s\S]*?)<\/strong>/i)?.[1]) || slug});
  }
  const sheetCache=new Map();
  const readSheet=async file=>{if(!sheetCache.has(file))sheetCache.set(file,readFile(join(baseRoot,file),'utf8').then(cssRules).catch(()=>null));return sheetCache.get(file);};
  const missing=new Set();
  async function readCharacter({slug,nom:cardName}){
    const file=`pages/personnages/${slug}.html`,errors=[];let html;
    try{html=await readFile(join(baseRoot,file),'utf8');}catch{missing.add(slug);return {slug,nom:cardName,lien:`/pages/personnages/${slug}`,portrait:null,primaryImage:null,imageSource:null,imageExists:false,isPlaceholder:false,eligibleImage:false,errors:['Fiche référencée introuvable']};}
    const bodyClasses=classes(attrs(html.match(/<body\b([^>]*)>/i)?.[1] || '').class);
    const title=[...html.matchAll(/<h1\b([^>]*)>([\s\S]*?)<\/h1>/gi)].find(m=>classes(attrs(m[1]).class).has('hero-name'));
    const nom=clean(title?.[2]) || cardName;if(!title)errors.push('Nom principal hero-name absent');
    const hero=[...html.matchAll(/<(?:div|figure)\b([^>]*)>/gi)].find(m=>classes(attrs(m[1]).class).has('character-hero-bg'));
    let selected=null,order=0;
    for(const link of html.matchAll(/<link\b([^>]*)>/gi)){
      const attributes=attrs(link[1]);if(!String(attributes.rel || '').split(/\s+/).includes('stylesheet') || !attributes.href || /^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(attributes.href))continue;
      if(attributes.media && !['all','screen'].includes(attributes.media))continue;
      let cssFile;try{cssFile=new URL(attributes.href,'https://univers-krosmoz.fr/'+file).pathname.slice(1);}catch{continue;}
      if(!/^styles\/[a-z0-9/_-]+\.css$/i.test(cssFile))continue;
      const rules=await readSheet(cssFile);if(rules===null){errors.push(`Feuille de style introuvable : ${cssFile}`);continue;}
      for(const rule of rules){const {image}=rule;for(const selector of rule.selector.split(',')){
        const match=matchesSelector(selector,bodyClasses,slug);if(!match)continue;order++;
        const candidate={...image,specificity:match.specificity,order,imageSource:{kind:match.default?'css-default-tristepin':'css',file:cssFile,selector:selector.trim()}};
        if(!selected || Number(candidate.important)>Number(selected.important) || candidate.important===selected.important && (candidate.specificity>selected.specificity || candidate.specificity===selected.specificity && candidate.order>selected.order)) selected=candidate;
      }}
    }
    if(hero){const inline=background(attrs(hero[1]).style || '');if(inline)selected={...inline,imageSource:{kind:'inline',file,selector:'.character-hero-bg'}};}
    else errors.push('Bannière principale character-hero-bg absente');
    const primaryImage=hero && selected ? assetUrl(selected.url,selected.imageSource.file) : null;
    if(!primaryImage)errors.push('Illustration principale non résolue ; aucune vignette secondaire substituée');
    const imageExists=Boolean(primaryImage && isLocalContentFile(primaryImage,baseRoot));if(primaryImage && !imageExists)errors.push('Fichier de l’illustration principale introuvable');
    const isPlaceholder=Boolean(primaryImage && /\/(?:notfound|placeholder)\.(?:webp|png|jpe?g|gif|avif)$/i.test(primaryImage));
    if(isPlaceholder)errors.push('Image de remplacement générique : illustration du personnage manquante');
    const og=[...html.matchAll(/<meta\b([^>]*)>/gi)].map(m=>attrs(m[1])).find(meta=>meta.property==='og:image');
    const portrait=assetUrl(og?.content,file) || primaryImage;
    return {slug,nom,lien:`/pages/personnages/${slug}`,portrait,primaryImage,imageSource:selected?.imageSource || null,imageExists,isPlaceholder,eligibleImage:imageExists && !isPlaceholder && !errors.length,errors};
  }
  // Borner les fichiers ouverts tout en conservant l'ordre exact de l'index.
  const characters=[], batchSize=16;
  for(let i=0;i<references.length;i+=batchSize) {
    characters.push(...await Promise.all(references.slice(i,i+batchSize).map(readCharacter)));
  }
  const missingPages=characters.filter(c=>missing.has(c.slug)).map(c=>c.slug);
  return {characters,index:{file:indexFile,referenceCount:references.length+duplicates.length,uniqueCount:characters.length,duplicateSlugs:duplicates,invalidLinks,missingPages}};
}

export function characterChoices(fiches) {
  const missing = new Set(fiches.index.missingPages);
  return fiches.characters.filter(character => !missing.has(character.slug))
    .map(({ slug, nom, portrait, primaryImage, lien }) => ({ slug, nom, portrait: portrait || primaryImage, lien }));
}
