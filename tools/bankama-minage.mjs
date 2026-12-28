import { readFileSync } from 'node:fs';

// Garder les adaptations du site reproductibles à chaque import du HTML autonome.
export function integrerMinage(code){
 function edit(a,b){
  if(!code.includes(a))throw Error('Point de minage manquant : '+a);
  code=code.replace(a,()=>b)
 }
 const apres=(a,b)=>edit(a,a+b);
 const avant=(a,b)=>edit(a,b+a);
 avant('function drawCra(',readFileSync('tools/bankama-minage.js','utf8')+'\n');
 edit('const list=assets.frames[clip][frame];',`const mouvement=assets.frames[clip]?assets:gestesMinage;
 const list=mouvement.frames[clip][frame];`);
 edit('const name=assets.table[list[j]];', 'const name=mouvement.table[list[j]];');
 avant("if(name.startsWith('Tete_'))", "if(name[0]==='@')outilMinage(c,name);\n  else ");
 edit("running,index,outfits,face=0){","running,index,outfits,face=0,minage=false){");
 edit("key=(running?'r':'w')+id;", "key=(minage||(running?'r':'w'))+id;");
 edit("const ctx=cv.getContext('2d'), scale=cv.width/320;",`const canne=minage==='l'||minage==='a';
 const ctx=cv.getContext('2d'), scale=cv.width/(canne?800:320);`);
 edit('cv.width/2,228*scale);','cv.width/2,(canne?425:228)*scale);');
 edit('const largeur=Math.min(400,Math.max(112,', 'const largeur=(a.canne?2.5:1)*Math.min(400,Math.max(112,');
 // La pioche levée dépasse le cadre d'une marche normale.
 avant('drawCra(ctx,craData,cloth,craData.fixedImage,palette,key,', 'if(minage)ctx.scale(.86,.86);\n ');
 edit("const facing=a.b.dataset.facing,number=reduce?4:Math.floor(a.phase*16)%16;",`const facing=a.b.dataset.facing;
 const [minage,number]=a.walk?.frappe!=null?gesteRecolte(a.walk):[false,reduce?4:Math.floor(a.phase*16)%16];
 const canne=minage==='l'||minage==='a';
 if(canne!==!!a.canne){
  a.canne=canne;
  const origine=canne?'-75%':'',taille=canne?'250%':'';
  Object.assign(a.canvas.style,{left:origine,top:origine,width:taille,height:taille});
  resolutionBot(a)
 }
 a.geste=minage;`);
 edit("const key=facing+Number(a.running)", "const key=facing+(minage||Number(a.running))");
 edit('a.running,number,a.wear,a.face);','a.running,number,a.wear,a.face,minage);');
 edit('a.running,a.poseIndex,a.wear,a.face);','a.running,a.poseIndex,a.wear,a.face,a.geste);');
 apres('function recycle(a){','\n libererFilon(a);');
 edit(' const profondeur=Math.round(a.walk?.y??y);',` const arbre=a.walk?.filon;
 const profondeur=arbre?.outil==='h'&&!a.walk.route.length
  ?Math.round(arbre.z)+1:Math.round(a.walk?.y??y);`);
 edit('function astrubPaths(map,camera,screenX,screenY){','function astrubPaths(map,camera,screenX,screenY,mine=null){');
 // Le masque de visibilité ferme aussi des cases praticables sous le feuillage
 // et dans la lumière du tunnel. N'ouvrir que les liaisons entre vraies voisines.
 avant('  for(const p of visibles){',`  const passagesMetier=map.level===2?[
   [325,339,338,351,350],[360,388,403,417,432]
  ]:map.level===3?[
   // Entrées des deux champs et sentier vers les bottes de paille.
   [240,226,211,183,155],[226,225,197,169],[226,239,253,266],[226,198,184],
   [388,389,361,333,305,292],[361,362,334,306],[362,349],
   [290,276,263,249,250,237,223,209],[249,264,278,293]
  ]:map.level===4?[
   [424,437,451,450,463,491],[424,452,480,508],[480,481],[495,523,538],
   [151,152,138],[207,208,194,166]
  ]:[];
`);
 edit('   const bits=mask.charCodeAt(p.id);',`   let bits=mask.charCodeAt(p.id);
   for(const chemin of passagesMetier){
    const k=chemin.indexOf(p.id);
    if(k<0)continue;
    for(const e of voisins.get(p)){
     if(e.to.id===chemin[k-1]||e.to.id===chemin[k+1])bits|=1<<dirs.findIndex(d=>d[2]===e.facing)
    }
   }`);
 avant('   if(!allowed.has(w.node)||!edges.get(w.node).includes(w.route[0])){',`   if(w.frappe!=null&&allowed.has(w.node))continue;
`);
 avant('    w.route.length=1;w.exiting=false;', '    libererFilon(a);\n');
 edit('  if(detour)w.route=detour', '  if(detour&&(!w.filon||detour.length<w.route.length))w.route=detour');
 edit('  w.route=path(w.node,goal,others,w.speed);',`  w.route=mine?.reserver(w,cells,allowed,distance,p=>path(w.node,p,others,w.speed))
   ||path(w.node,goal,others,w.speed);`);
 apres(' function begin(a,start){','\n  libererFilon(a);');
 avant('  const travel=dt*w.speed;',`  const phaseAvant=a.phase;
  if(w.filon&&!w.route.length){
   if(w.frappe==null&&evenement?.id!=='fuite'){
    mine.rejoindre(a,dt,camera.scale);pasRecolte(a,phaseAvant);pose(a);sync(a);return
   }
   if(w.frappe!=null&&mine.frapper(a,dt))return;
   libererFilon(a);
   w.depart={x:w.x,y:w.y};
   plan(a);orient(a)
  }
`);
 apres('   const surplus=w.progress-e.length;', '\n   w.depart=null;');
 apres('  a.phase=(a.phase+travel/stride)%1;', '\n  if(mine)pasRecolte(a,phaseAvant);');
 apres('function synchroniserAudio(){', '\n if(st.mute||paused||document.hidden||!st.volumeBruitages)couperRecolte();');
 apres(' function install(){\n  active=null;', '\n  couperRecolte();');
 apres("paused=true;$('scene').classList.add('paused');",'couperRecolte();');
 edit('  w.x=e.from.x+(e.to.x-e.from.x)*t;w.y=e.from.y+(e.to.y-e.from.y)*t;',`  const depart=w.depart||e.from;
  w.x=depart.x+(e.to.x-depart.x)*t;w.y=depart.y+(e.to.y-depart.y)*t;`);
 apres('    if(w.exiting){remove(a);return}',`
    if(w.filon){mine.commencer(a);pose(a);sync(a);return}`);
 edit('    plan(a)\n   }\n   w.progress=surplus;orient(a);',`    plan(a)
   }else if(mine&&!w.filon&&!w.exiting){
    // Un filon peut être devenu disponible depuis le départ du bot.
    const suite=mine.reserver(w,cells,allowed,distance,p=>path(w.node,p,[],w.speed));
    if(suite)w.route=suite
   }
   w.progress=surplus;orient(a);`);
 edit(' if(!w.exiting)w.route.length=1',` if(!w.route.length)return;
 libererFilon(a);
 if(!w.exiting)w.route.length=1`);
 edit('const paths=astrubPaths(m,camera,screenX,screenY);',`const mine=m.level>=2&&m.level<=5?creerMine(calque,m.level,camera):null;
  const paths=astrubPaths(m,camera,screenX,screenY,mine);`);
 apres('camera.left=m.x+(m.w-camera.width)/2;camera.top=m.y+(m.h-camera.height)/2;',`
   // Garder les deux filons centraux dans le cadre sur les écrans étroits.
   if(m.level===2)camera.left=Math.min(camera.left,Math.max(690,974-camera.width/2));`);
 apres('c.globalCompositeOperation=\'source-in\';c.drawImage(source,-dx,-dy)',`;
   if(m.level===2&&z===1202)c.clearRect(68-dx,408-dy,282,150)`);
 apres('  function light(force=false){','\n   mine?.actualiser();');
 apres('   for(const p of m.plans)profondeur(p);',`
   const gisements=[];`);
 apres('    animer(o,time);',`
    if(mine)gisements.push(o);`);
 avant("   field.dataset.pret='1'\n  }).catch",`   if(mine)chargerMinage(m.level).then(images=>{
    if(active===voyage)for(const o of gisements)mine.installer(o,o.ctx,images)
   }).catch(err=>console.error('Récolte indisponible',err));
`);
 return code
}
