import {selectDailyItem} from './dle-target.mjs';
import {getClassicCatalog} from './classic-catalog.mjs';
import {getParisDayKey,sendJson} from './http.mjs';

const previousDay=day=>new Date(Date.parse(day+'T00:00:00Z')-86400000).toISOString().slice(0,10);
function ensureSchema(db){
  db.exec(`CREATE TABLE IF NOT EXISTS classic_dle_sessions (day TEXT PRIMARY KEY, target TEXT NOT NULL, snapshot TEXT NOT NULL, catalog TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS classic_dle_migrations (id TEXT PRIMARY KEY, day TEXT NOT NULL, legacy_days TEXT NOT NULL);`);
}
export function resolveClassicSession(db,day,{today=getParisDayKey(),workshop,baseRoot,allowLegacy=true}={}){
  ensureSchema(db);
  const saved=db.prepare('SELECT snapshot,catalog FROM classic_dle_sessions WHERE day=?').get(day);
  if(saved){
    const target=JSON.parse(saved.snapshot);
    db.prepare('INSERT OR IGNORE INTO dle_targets(game,day,target) VALUES(?,?,?)').run('classique',day,target.slug);
    return {target,characters:JSON.parse(saved.catalog),preserved:true};
  }
  const {characters:current,legacyCharacters:legacy}=getClassicCatalog({baseRoot,workshop,allowLegacy});
  let migration=db.prepare('SELECT day,legacy_days FROM classic_dle_migrations WHERE id=?').get('fiche-metadata-v1');
  if(!migration){
    const hasEarlierGame=legacy.length&&db.prepare('SELECT target FROM dle_targets WHERE game=? AND day<=? LIMIT 1').get('classique',today);
    const days=hasEarlierGame?[previousDay(today),today]:[];
    db.prepare('INSERT OR IGNORE INTO classic_dle_migrations(id,day,legacy_days) VALUES(?,?,?)').run('fiche-metadata-v1',today,JSON.stringify(days));
    migration=db.prepare('SELECT day,legacy_days FROM classic_dle_migrations WHERE id=?').get('fiche-metadata-v1');
  }
  const historical=legacy.length&&JSON.parse(migration.legacy_days).includes(day);
  let comparisonCatalog=historical?legacy:current;
  const existing=db.prepare('SELECT target FROM dle_targets WHERE game=? AND day=?').get('classique',day);
  let target=existing&&comparisonCatalog.find(c=>c.slug===existing.target);
  if(!target&&existing){target=current.find(c=>c.slug===existing.target)||legacy.find(c=>c.slug===existing.target);if(target&&!comparisonCatalog.some(c=>c.slug===target.slug))comparisonCatalog=[...comparisonCatalog,target];}
  if(!target){
    const history=db.prepare('SELECT day,target FROM dle_targets WHERE game=? AND day<=? ORDER BY day').all('classique',day);
    target=selectDailyItem(comparisonCatalog.filter(c=>c.playable),day,{namespace:'classique',minGapDays:10,previousTargets:history,getId:c=>c.slug});
    if(!target)throw new Error('Aucun personnage validé pour cette date.');
    db.prepare('INSERT OR IGNORE INTO dle_targets(game,day,target) VALUES(?,?,?)').run('classique',day,target.slug);
    const actual=db.prepare('SELECT target FROM dle_targets WHERE game=? AND day=?').get('classique',day).target;
    if(actual!==target.slug){const other=current.find(c=>c.slug===actual)||legacy.find(c=>c.slug===actual);if(!other)throw new Error('Cible historique absente ; aucune donnée existante modifiée.');target=other;}
  }
  db.prepare('INSERT OR IGNORE INTO classic_dle_sessions(day,target,snapshot,catalog) VALUES(?,?,?,?)').run(day,target.slug,JSON.stringify(target),JSON.stringify(comparisonCatalog));
  const locked=db.prepare('SELECT snapshot,catalog FROM classic_dle_sessions WHERE day=?').get(day);
  return {target:JSON.parse(locked.snapshot),characters:JSON.parse(locked.catalog),preserved:Boolean(historical)};
}
export function handleClassicSession(req,res,url,db){
  if(req.method!=='GET')return sendJson(res,405,{ok:false,message:'Lecture uniquement.'});
  const today=getParisDayKey(),day=url.searchParams.get('day')||today;
  if(![today,previousDay(today)].includes(day))return sendJson(res,400,{ok:false,message:'Date de session invalide.'});
  try{
    const session=resolveClassicSession(db,day,{today});
    let yesterday=null;try{yesterday=resolveClassicSession(db,previousDay(day),{today}).target;}catch{}
    return sendJson(res,200,{ok:true,day,...session,yesterday});
  }catch(error){return sendJson(res,503,{ok:false,message:'Classique indisponible : '+error.message});}
}
