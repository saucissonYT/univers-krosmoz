import {readFileSync,existsSync} from 'node:fs';
import {join} from 'node:path';
import {root} from './config.mjs';
import {isLocalContentFile} from './content-files.mjs';

const decode=value=>String(value??'').replace(/&#x([0-9a-f]+);/gi,(_,n)=>String.fromCodePoint(parseInt(n,16)))
  .replace(/&#(\d+);/g,(_,n)=>String.fromCodePoint(Number(n)))
  .replace(/&(amp|quot|apos|nbsp|eacute|egrave|ecirc|agrave|acirc|ocirc|icirc|ugrave|ucirc|ccedil);/gi,(_,n)=>({amp:'&',quot:'"',apos:"'",nbsp:' ',eacute:'é',egrave:'è',ecirc:'ê',agrave:'à',acirc:'â',ocirc:'ô',icirc:'î',ugrave:'ù',ucirc:'û',ccedil:'ç'}[n.toLowerCase()]));
const clean=value=>decode(String(value??'').replace(/<br\s*\/?>/gi,', ').replace(/<[^>]*>/g,' ')).replace(/\s+/g,' ').trim();
const normalized=value=>clean(value).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const unknown=value=>!value||/^(inconnue?|non precisee?s?|non renseignee?s?|aucune information|aucun groupe(?: connu)?|n\/a)$/.test(normalized(value));
const values=html=>[...new Set(clean(html).split(/\s*,\s*/).filter(Boolean))];
const attrs=text=>Object.fromEntries([...String(text).matchAll(/([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g)].map(m=>[m[1].toLowerCase(),decode(m[2]??m[3])]));
const hasClass=(text,name)=>String(text||'').split(/\s+/).includes(name);
function assetUrl(href,slug){
  try{
    const url=new URL(href,`https://univers-krosmoz.fr/pages/personnages/${slug}.html`);
    if(!['univers-krosmoz.fr','www.univers-krosmoz.fr'].includes(url.hostname)||!url.pathname.startsWith('/assets/'))return null;
    return decodeURIComponent(url.pathname);
  }catch{return null;}
}
export function parseClassicFicheInfo(html,slug){
  const aside=[...html.matchAll(/<aside\b([^>]*)>([\s\S]*?)<\/aside>/gi)].find(m=>hasClass(attrs(m[1]).class,'info-panel'))?.[2]||'';
  const fields=new Map();
  for(const match of aside.matchAll(/<div\b[^>]*class=["'][^"']*\binfo-label\b[^"']*["'][^>]*>([\s\S]*?)<\/div>\s*<div\b[^>]*class=["'][^"']*\binfo-value\b[^"']*["'][^>]*>([\s\S]*?)<\/div>/gi))
    fields.set(normalized(match[1]),{label:clean(match[1]),html:match[2],text:clean(match[2])});
  const sex=fields.get('sexe'),classification=fields.get('classe'),group=fields.get('groupe'),appearances=fields.get('apparitions'),role=fields.get('role');
  // Le jeu compare les catégories, indépendamment du nombre de titres associés.
  if(appearances) appearances.html=appearances.html.replace(/<span class="character-appearance-works">[\s\S]*?<\/span>/g,'');
  const links=(field,section)=>[...String(field?.html||'').matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/gi)].flatMap(match=>{
    try{
      const url=new URL(attrs(match[1]).href,`https://univers-krosmoz.fr/pages/personnages/${slug}.html`);
      if(url.origin!=='https://univers-krosmoz.fr'||!new RegExp(`^/pages/${section}/[a-z0-9-]+(?:\\.html)?$`).test(url.pathname))return [];
      return [{name:clean(match[2]),href:url.pathname.replace(/\.html$/,'')+url.hash}];
    }catch{return [];}
  });
  return {sexe:sex&&!unknown(sex.text)?sex.text:'Inconnu',classe:classification&&!unknown(classification.text)?classification.text:'Inconnu',
    role:role?.text||'Inconnu',groupe:group&&!unknown(group.text)?values(group.html):[],groupLinks:links(group,'groupes'),
    apparitions:appearances&&!unknown(appearances.text)?values(appearances.html):[],appearanceLinks:links(appearances,'histoire'),
    fieldSources:Object.fromEntries([['sexe',sex],['classe',classification],['groupe',group],['apparitions',appearances]].map(([key,field])=>[key,field?{file:`pages/personnages/${slug}.html`,label:field.label}:null]))};
}
export function readClassicFicheMetadata({baseRoot=root}={}){
  const file='pages/personnages/personnages.html',html=readFileSync(join(baseRoot,file),'utf8');
  const grid=[...html.matchAll(/<section\b([^>]*)>([\s\S]*?)<\/section>/gi)].find(m=>attrs(m[1])['data-p2-grid']==='personnages');
  if(!grid)throw new Error('Index Personnages introuvable.');
  const records=[],seen=new Set(),duplicates=[],invalidLinks=[];
  for(const match of grid[2].matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/gi)){
    const properties=attrs(match[1]);if(!hasClass(properties.class,'character-card'))continue;
    const slug=String(properties.href||'').match(/^\/pages\/personnages\/([a-z0-9-]+)(?:\.html)?\/?(?:[?#].*)?$/)?.[1];
    if(!slug){invalidLinks.push(properties.href);continue;}
    if(seen.has(slug)){duplicates.push(slug);continue;}seen.add(slug);
    records.push({slug,groupLabels:properties['data-group-label']?.split('||').filter(Boolean),cardName:clean(match[2].match(/<strong\b[^>]*>([\s\S]*?)<\/strong>/i)?.[1])||slug,
      cardImage:assetUrl(attrs(match[2].match(/<img\b([^>]*)>/i)?.[1]||'').src,slug)});
  }
  if(duplicates.length||invalidLinks.length)throw new Error('Liens ou slugs en double dans l’index Personnages.');
  const missingPages=[];
  const characters=records.map(record=>{
    const {slug}=record,sourceFile=`pages/personnages/${slug}.html`;
    if(!existsSync(join(baseRoot,sourceFile))){missingPages.push(slug);return {...record,nom:record.cardName,lien:`/pages/personnages/${slug}`,image:null,issues:['Fiche personnage introuvable']};}
    const source=readFileSync(join(baseRoot,sourceFile),'utf8'),info=parseClassicFicheInfo(source,slug);
    if (record.groupLabels) info.groupe = record.groupLabels;
    const h1=[...source.matchAll(/<h1\b([^>]*)>([\s\S]*?)<\/h1>/gi)].find(m=>hasClass(attrs(m[1]).class,'hero-name'));
    const og=[...source.matchAll(/<meta\b([^>]*)>/gi)].map(m=>attrs(m[1])).find(m=>m.property==='og:image');
    const image=[assetUrl(og?.content,slug),record.cardImage].find(url=>url&&isLocalContentFile(url,baseRoot))||null;
    const issues=[];if(!image)issues.push('Portrait local introuvable');
    if(!Object.values(info.fieldSources).every(Boolean))issues.push('Un champ comparé manque dans le panneau de la fiche');
    return {slug,nom:clean(h1?.[2])||record.cardName,lien:`/pages/personnages/${slug}`,image,sourceFile,...info,issues};
  });
  return {characters,index:{file,uniqueCount:characters.length,duplicateSlugs:duplicates,invalidLinks,missingPages}};
}
