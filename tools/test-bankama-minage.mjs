import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';
import gestes from '../scripts/bankama-gestes.js';

// Exercer le graphe et les animations du jeu généré, sans ouvrir de navigateur.
const js=readFileSync('scripts/bankama.js','utf8');
function bloc(debut,fin){
 const i=js.indexOf(debut),j=js.indexOf(fin,i+1);
 assert.ok(i>=0&&j>i,debut);
 return js.slice(i,j)+'\n'
}
const cartes=JSON.parse(bloc('const banque=','],vues=new Map()').slice('const banque='.length).trim()+']');
const source=bloc('const modelesRecolte','function drawCra(')+bloc('function astrubPaths(','\nconst astrub=')+
 bloc('function fuir(a)','function afficherFlash')+'gestesMinage=gestes;';

function jouer(W,H,reduce=false,niveau=2,secondes=60){
 const carte=cartes[niveau-2];
 const bots=[],camera={},images=new Map(),minages=new Map(),repousses=new Map();
 let graine=13;
 const maths=Object.create(Math);
 maths.random=()=>((graine=graine*16807%2147483647)/2147483647);
 const jeu={W,H,gestes,bots,reduce,time:0,audio:null,evenement:null,dernier:null,Math:maths,atob,
  etapeFinale:()=>0,populationMax:()=>20,territoire:()=>({}),pose(){},place(){},
  spawn(x,lane,dir,node){
   const a={x,depth:.65,phase:0,b:{style:{setProperty(){}},dataset:{},animate(){}},canvas:{}};
   bots.push(a);nav.size(a);nav.begin(a,node);return a
  },
  remove(a){jeu.libererFilon(a);bots.splice(bots.indexOf(a),1)}
 };
 runInNewContext(source,jeu);
 const mine=jeu.creerMine((x,y,width,height)=>{
  const canvas={dataset:{},width,height};
  return {canvas,clearRect(){},save(){},restore(){},translate(){},scale(){},fillRect(){},drawImage(img,x,y){
   if(niveau!==2){
    assert.ok(img.src&&x>=0&&y>=0);
    images.set(img.src,x+'/'+y);
    return
   }
   assert.equal(img,gestes.filons);
   images.set(canvas.dataset.filon,y/144*16+x/112)
  }}
 },niveau,camera);
 const nav=jeu.astrubPaths(carte,camera,x=>(x-camera.left)*camera.scale,y=>(y-camera.top)*camera.scale,mine);
 runInNewContext(bloc('   camera.scale=Math.max(W/m.w','   fond.width=Math.max(1100,Math.ceil(camera.width)'),{camera,W,H,m:carte,mine});
 nav.prepareRoutes();
 nav.completer(20);
 for(const item of carte.objets)mine.installer(item,{clearRect(){},canvas:{style:{}}},gestes.recoltes);
 if(niveau===2)assert.equal(images.size,4);
 let annule=false,banni=false;
 for(let n=0;n<secondes*25;n++){
  jeu.time+=.04;
  const reserves=new Set();
  for(const a of bots.slice()){
   const w=a.walk,f=w.filon;
   if(f){
    if(niveau===2||niveau===3||niveau===5){
     assert.ok(f.x>=camera.left&&f.x<=camera.left+camera.width,'Cible hors du cadre horizontal');
     assert.ok(f.y>=camera.top&&f.y<=camera.top+camera.height,'Cible hors du cadre vertical')
    }
    assert.ok(!reserves.has(f.caseId),'Deux mineurs sur le même filon');
    reserves.add(f.caseId);
    if((!annule&&w.frappe==null)||(!banni&&w.frappe>.55)){
     if(w.frappe==null)annule=true;else banni=true;
     jeu.remove(a);assert.equal(f.reserve,false);assert.equal(f.epuise,null);
     continue
    }
   }
   nav.advance(a,.04);
   if(w.frappe!=null){
    assert.equal(w.node.id,w.filon.caseId);
    const [geste,index]=jeu.gesteRecolte(w);
    const angle=niveau===5?1:5;
    assert.ok(gestes.frames[geste+angle][index].length);
    if(niveau===5)assert.equal(w.y,w.node.y,'Le pêcheur doit rester sur la berge')
   }
   if(f?.epuise===jeu.time){
    const cle=niveau===2?f.id:f;
    const dates=minages.get(cle)||[];
    assert.ok(!repousses.has(f));
    assert.ok(f.delai>=7&&f.delai<=15);
    if(dates.length)assert.notEqual(f.delai,dates.at(-1).delai);
    repousses.set(f,{debut:jeu.time,delai:f.delai});
    dates.push(repousses.get(f));minages.set(cle,dates)
   }
  }
  mine.actualiser();
  for(const [f,{debut,delai}] of repousses){
   const age=jeu.time-debut;
   assert.equal(f.epuise==null,age>=delai,'Retour de la ressource en zone '+niveau);
   if(f.epuise==null)repousses.delete(f)
  }
  while(bots.length<20)nav.populate()
 }
 assert.ok(annule&&banni);
 if(niveau!==2)assert.ok(images.size>0);
 return minages
}

test('Les quatre filons restent exploitables après un ban, même si leur case de travail sort du cadre',()=>{
 for(const [w,h] of [[1210,590],[1500,540],[1440,480],[617,400]]){
  const cycles=jouer(w,h);
  for(const id of [284,338,350,432])assert.ok(cycles.get(id)?.length>=2,'Filon '+id+' en '+w+' x '+h)
 }
});

test('Les deux filons centraux restent accessibles en portrait, y compris avec mouvements réduits',()=>{
 for(const [w,h,reduce] of [[384,610,true],[412,740,false],[390,844,false]]){
  const cycles=jouer(w,h,reduce);
  assert.equal(cycles.size,2);
  for(const id of [284,338])assert.ok(cycles.get(id)?.length>=2,'Filon '+id+' en '+w+' x '+h)
 }
});

test('Chaque tronc dans le cadre est exploité, y compris sous le feuillage',()=>{
 for(const [w,h,n] of [[1050,650,9],[1210,590,7],[384,610,3]]){
  const arbres=jouer(w,h,false,4);
  assert.equal(arbres.size,n,'Arbres exploités en '+w+' x '+h);
  for(const dates of arbres.values())assert.ok(dates.length>=2)
 }
});

test('Toutes les parcelles visibles sont fauchées, y compris celles près des bottes de paille',()=>{
 for(const [w,h,n] of [[1210,590,52],[1500,540,52],[800,770,36],[384,610,2]]){
  const cycles=jouer(w,h,false,3,180);
  assert.equal(cycles.size,n,'Parcelles fauchées en '+w+' x '+h);
  assert.ok([...cycles.values()].some(dates=>dates.length>=2))
 }
});

test('Tous les bancs visibles sont pêchés depuis la berge',()=>{
 for(const [w,h,n] of [[1570,902,6],[1210,590,5],[1500,540,4],[384,610,3]]){
  const cycles=jouer(w,h,false,5);
  assert.equal(cycles.size,n,'Bancs pêchés en '+w+' x '+h);
  assert.ok([...cycles.values()].some(dates=>dates.length>=2))
 }
});

test('Les pas et les récoltes utilisent la banque locale et respectent le canal des bruitages',async()=>{
 const lectures=[],arretes=[];
 const jeu={
  gestes,paused:false,document:{hidden:false},st:{mute:false,volumeBruitages:50},
  fetch:async url=>{
   assert.equal(url,gestes.audio.src);
   return {ok:true,arrayBuffer:async()=>readFileSync('.'+url)}
  },
  sortieAudio(cle){assert.equal(cle,'volumeBruitages')},
  audio:{
   state:'running',currentTime:0,
   async decodeAudioData(buf){assert.ok(buf.length>0);return buf},
   createGain(){return {gain:{},connect(){}}},
   createBufferSource(){return {
    connect(){},
    start(t,debut,duree){
     assert.ok(this.buffer.length);
     lectures.push(Object.keys(gestes.audio.sons).find(cle=>
      gestes.audio.sons[cle].some(([x,d])=>x===debut&&d===duree)))
    },
    stop(){arretes.push(this)}
   }}
  }
 };
 runInNewContext(source,jeu);
 await runInNewContext('preparerSonsRecolte();decodageRecolte',jeu);
 for(const running of [false,true]){
  for(let n=0;n<10;n++)jeu.pasRecolte({running,phase:.51},.49);
  jeu.audio.currentTime++
 }
 assert.deepEqual(lectures,['pas','course']);
 for(const outil of ['p','f','h','a']){
  for(let i=1;i<=145;i++){
   jeu.audio.currentTime+=1/30;
   jeu.sonTravail(outil,i-1,i,runInNewContext('travauxBK',jeu)[outil])
  }
  jeu.couperRecolte()
 }
 assert.deepEqual(new Set(lectures),new Set(Object.keys(gestes.audio.sons)));
 assert.equal(arretes.length,lectures.length);
 jeu.st.mute=true;
 jeu.bruitRecolte('pas',1,'pas',.2);
 jeu.st.mute=false;jeu.paused=true;
 jeu.bruitRecolte('pas',1,'pas',.2);
 assert.equal(arretes.length,lectures.length)
});
