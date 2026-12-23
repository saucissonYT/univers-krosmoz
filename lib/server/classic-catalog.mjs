import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {root} from './config.mjs';
import {readClassicFicheMetadata} from './classic-fiches.mjs';
import {getParisDayKey,sendJson} from './http.mjs';
import {cacheCatalog} from './catalog-cache.mjs';
import '../../scripts/classic-rules.js';

export function readClassicWorkshop({baseRoot=root,data:provided}={}){
  const data=provided||JSON.parse(readFileSync(join(baseRoot,'data/krosmoz-dle.json'),'utf8'));
  if(!Array.isArray(data)||!data.length||new Set(data.map(c=>c.slug)).size!==data.length)throw new Error('Catalogue Classique vide ou slugs en double.');
  const {characters:fiches,index}=readClassicFicheMetadata({baseRoot}),known=new Map(fiches.map(c=>[c.slug,c])),bySlug=new Map(data.map(c=>[c.slug,c]));
  const characters=[...fiches.map(fiche=>{
    const raw=bySlug.get(fiche.slug)||{slug:fiche.slug,status:'a_verifier',region:[],hint:'',hintStatus:'a_verifier',reviewStatus:'a_revoir'};
    const result={...raw,...fiche,metadataSource:'fiche',groupMode:'fiche',status:raw.status||'a_verifier'};
    const errors=[...globalThis.KROSMOZ.classicRules.problems(result),...(fiche.issues||[])];
    // readClassicFicheMetadata ne conserve que les portraits locaux vérifiés.
    if(!result.image)errors.push('Portrait absent ou extérieur');
    const warnings=[];
    if(!result.region.length)warnings.push('Région inconnue ou à revoir');
    if(!result.hint.trim())warnings.push('Indice à compléter');else if(result.hintStatus!=='actif')warnings.push('Indice à vérifier');
    if(result.sexe==='Inconnu')warnings.push('Sexe non précisé sur la fiche');
    if(result.classe==='Inconnu')warnings.push('Classe non précisée sur la fiche');
    return {...result,errors:[...new Set(errors)],warnings,playable:result.status==='actif'&&!errors.length};
  }),...data.filter(c=>!known.has(c.slug)).map(c=>({...c,playable:false,errors:['Personnage absent du nouvel index'],warnings:[],metadataSource:'archive'}))];
  const audit=characters.map(c=>({slug:c.slug,errors:c.errors,warnings:c.warnings,playable:c.playable,metadataSource:c.metadataSource}));
  return {data,fiches,index,characters,audit,totals:{characters:fiches.length,playable:characters.filter(c=>c.playable).length,
    active:characters.filter(c=>c.status==='actif').length,pending:characters.filter(c=>c.status==='a_verifier').length,disabled:characters.filter(c=>c.status==='inactif').length,
    exceptions:characters.filter(c=>c.exceptionKind&&c.exceptionKind!=='levee').length,
    hintsActive:characters.filter(c=>c.playable&&c.hintStatus==='actif'&&c.hint.trim()).length,hintsToReview:characters.filter(c=>c.playable&&c.hintStatus==='a_verifier').length,
    hintsMissing:characters.filter(c=>!c.hint.trim()&&c.exceptionKind!=='exclusion').length,errors:characters.filter(c=>c.errors.length).length}};
}
export function gameCharacter(c){
  return Object.fromEntries(['slug','nom','image','lien','sexe','classe','groupe','groupLinks','region','apparitions','appearanceLinks','status','playable','availableFrom','hint','hintStatus'].filter(key=>c[key]!==undefined).map(key=>[key,c[key]]));
}
export function readClassicLegacy({baseRoot=root,current=[]}={}){
  try{
    const parsed=JSON.parse(readFileSync(join(baseRoot,'data/classique/legacy-catalog.json'),'utf8'));
    const hints=new Map(current.map(c=>[c.slug,c]));
    return (parsed.characters||parsed).map(c=>gameCharacter({...c,apparitions:c.apparitions||c.univers||[],status:'actif',playable:true,
      hint:hints.get(c.slug)?.hint||'',hintStatus:hints.get(c.slug)?.hintStatus||'a_verifier'}));
  }catch{return [];}
}
function projectCatalog({baseRoot,workshop,allowLegacy=true}={}) {
  const catalog=workshop||readClassicWorkshop({baseRoot});
  const characters=catalog.characters.map(gameCharacter);
  const legacyCharacters=allowLegacy?readClassicLegacy({baseRoot,current:characters}):[];
  return {characters,legacyCharacters};
}

const readPublishedCatalog=cacheCatalog(()=>projectCatalog());

// Les ateliers et racines fournis explicitement restent indépendants du site.
export function getClassicCatalog({baseRoot,workshop,allowLegacy=true}={}) {
  return !baseRoot && !workshop && allowLegacy
    ? readPublishedCatalog()
    : projectCatalog({baseRoot,workshop,allowLegacy});
}

export function handleClassicCatalog(req,res){
  if(req.method!=='GET')return sendJson(res,405,{ok:false,message:'Lecture uniquement.'});
  try{return sendJson(res,200,{ok:true,...getClassicCatalog(),legacyThrough:getParisDayKey()});}
  catch(error){return sendJson(res,503,{ok:false,message:'Catalogue Classique indisponible : '+error.message});}
}
