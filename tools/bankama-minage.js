// Les gestes des quatre métiers réutilisent le visage et les vêtements du marcheur.
const modelesRecolte={2:[4918,4920,4921],3:[660,664],4:[650,651,654],5:[1018]};
let gestesMinage;
async function chargerMinage(niveau){
 const {default:gestes}=await import('/scripts/bankama-gestes.js?v=39bb1a069b');
 gestesMinage??={...gestes};
 preparerSonsRecolte();
 const images={};
 const chargements=niveau===2?[]:modelesRecolte[niveau].map(async id=>{
  const image=sourceImage(gestes.recoltes[id].src);
  await image.decode();
  images[id]=image
 });
 await Promise.all([...chargements,...(niveau===2?['pioche','filons']:['outils']).map(async cle=>{
  if(typeof gestesMinage[cle]!=='string')return;
  const image=sourceImage(gestes[cle]);
  await image.decode();
  gestesMinage[cle]=image
 })]);
 return images
}
function outilMinage(c,name){
 const [id,alpha]=name.split('_');
 const [x,y,w,h,dx,dy,largeur,hauteur]=gestesMinage.tools[id];
 c.globalAlpha*=Number(alpha)/255;
 c.drawImage(largeur?gestesMinage.outils:gestesMinage.pioche,x,y,w,h,dx,dy,largeur||w,hauteur||h)
}
function libererFilon(a){
 const w=a.walk;
 if(!w?.filon)return;
 w.filon.reserve=false;
 w.filon=null;
 w.frappe=null
}

// Images de contact des outils. Le pêcheur lance sa ligne une seule fois.
const travauxBK={
 p:{cycle:18,elan:9,duree:72,impact:63},
 f:{cycle:24,elan:12,duree:72,impact:60},
 h:{cycle:20,elan:10,duree:80,impact:70},
 a:{cycle:58,elan:0,duree:144,impact:137}
};
function gesteRecolte(w){
 const outil=w.filon.outil,profil=travauxBK[outil];
 const i=Math.floor(w.frappe*30);
 if(reduce)return [outil,outil==='a'?0:profil.elan-1];
 if(outil==='a')return i<28?['l',i]:['a',(i-28)%58];
 return [outil,(i+profil.elan)%profil.cycle]
}
// Une seule banque locale de bruitages, avec les variantes de chaque geste.
let sonsRecolte,decodageRecolte;
const sonsActifs=new Set(),prochainSon={};
function preparerSonsRecolte(){
 if(!gestesMinage||!audio||decodageRecolte||st.mute||!st.volumeBruitages)return;
 decodageRecolte=fetch(gestesMinage.audio.src).then(rep=>{
  if(!rep.ok)throw Error('Banque de bruitages indisponible');
  return rep.arrayBuffer()
 }).then(buf=>audio.decodeAudioData(buf)).then(buf=>{sonsRecolte=buf})
 .catch(err=>console.warn('Bruitages des métiers indisponibles',err))
}
function couperRecolte(){
 for(const source of sonsActifs)source.stop();
 sonsActifs.clear()
}
function bruitRecolte(id,volume,groupe,delai){
 if(!audio||audio.state!=='running'||paused||document.hidden||st.mute||!st.volumeBruitages)return;
 if(!sonsRecolte){preparerSonsRecolte();return}
 const t=audio.currentTime;
 if(t<prochainSon[groupe]||sonsActifs.size>=7)return;
 const clips=gestesMinage.audio.sons[id];
 const [debut,duree]=clips[Math.floor(Math.random()*clips.length)];
 const source=audio.createBufferSource(),gain=audio.createGain();
 source.buffer=sonsRecolte;
 gain.gain.value=volume;
 source.connect(gain);gain.connect(sortieAudio('volumeBruitages'));
 source.onended=()=>sonsActifs.delete(source);
 source.start(t,debut,duree);
 sonsActifs.add(source);
 prochainSon[groupe]=t+delai
}
function pasRecolte(a,avant){
 // Ne sonoriser qu'un pas à la fois, même quand la carte est pleine.
 if(!gestesMinage||Math.floor(avant*2)===Math.floor(a.phase*2))return;
 bruitRecolte(a.running?'course':'pas',.055,'pas',a.running?.23:.33)
}
function sonTravail(outil,avant,i,profil){
 if(outil==='a'){
  if(avant<7&&i>=7)bruitRecolte('l',.23,'outil',.35);
  if(avant<115&&i>=115)bruitRecolte('a',.19,'outil',.35)
 }else{
  const elan=profil.elan-(outil==='f'?4:outil==='p'?2:1);
  if(Math.floor((avant-elan)/profil.cycle)!==Math.floor((i-elan)/profil.cycle))
   bruitRecolte(outil,.23,'outil',.23)
 }
 if(avant<profil.impact&&i>=profil.impact)
  bruitRecolte(({p:'terre',f:'ble',h:'bois',a:'eau'})[outil],.19,'ressource',.34)
}
function creerMine(calque,niveau=2,camera){
 // Deux filons partagent le dessin 4920. La case d'origine identifie
 // le filon même quand le cadrage impose une autre case d'approche.
 const filons=[];
 const outil=({2:'p',3:'f',4:'h',5:'a'})[niveau];
 const modeles=modelesRecolte[niveau];
 function installer(item,statique,images={}){
  const ligne=modeles.indexOf(item.gfx);
  if(ligne<0)return;
  if(outil!=='p'){
   const modele=gestesMinage.recoltes[item.gfx];
   const position=modele.poses[item.x+'/'+item.z];
   // Les branches du premier plan masquent trois troncs et leurs souches.
   const devant=outil==='h'&&[1,7,8].includes(item.index);
   const z=devant?item.z+1202:item.z;
   if(devant)statique.canvas.style.zIndex=Math.round(z);
   filons.push({outil,modele,position,image:images[item.gfx],canvas:statique.canvas,
    x:position[0],y:item.z,z,reserve:false,epuise:null,derniereCoupe:-Infinity});
   return
  }
  const id=ligne===0?284:ligne===2?432:item.x<700?350:338;
  const ctx=calque(item.x-6,item.z-104,112,144,item.z);
  ctx.canvas.dataset.filon=id;
  statique.clearRect(0,0,item.w,item.h);
  const f={outil,ctx,id,ligne,x:item.x+item.w/2,y:item.z+2,reserve:false,epuise:null};
  filons.push(f);
  dessiner(f,0)
 }
 function dessiner(f,i){
  const frame=gestesMinage.indices[f.ligne*105+i];
  if(f.frame===frame)return;
  const c=f.ctx;
  c.clearRect(0,0,112,144);
  c.drawImage(gestesMinage.filons,frame%16*112,Math.floor(frame/16)*144,112,144,0,0,112,144);
  f.frame=frame
 }
 // Le décor de base reste visible tant que la ressource est disponible.
 // Le calque agrandi laisse passer la cime de l'arbre pendant sa chute.
 function imageRecolte(f,etat,i){
  const {modele,position}=f;
  const frame=modele.clips[etat][i];
  if(f.frame===frame)return;
  const [x,sens,teinte]=position,[g,h,W,H]=modele.cadre;
  if(!f.ctx)f.ctx=calque(x+(sens>0?g:-g-W),f.y+h,W,H,f.z);
  const c=f.ctx;
  const [u,v,w,h0,dx,dy]=modele.frames[frame];
  const rect=[u,v,w,h0,dx-g,dy-h,w,h0];
  c.clearRect(0,0,W,H);
  c.save();
  if(sens<0){c.translate(W,0);c.scale(-1,1)}
  c.drawImage(f.image,...rect);
  if(teinte!=='#ffffff'){
   c.globalCompositeOperation='multiply';
   c.fillStyle=teinte;c.fillRect(dx-g,dy-h,w,h0);
   c.globalCompositeOperation='destination-in';
   c.drawImage(f.image,...rect)
  }
  c.restore();
  f.canvas.style.visibility='hidden';
  f.frame=frame
 }
 function restaurer(f){
  if(f.frame==null)return;
  f.ctx.clearRect(0,0,f.ctx.canvas.width,f.ctx.canvas.height);
  f.canvas.style.visibility='';
  f.frame=null
 }
 function actualiserPlante(f){
  if(f.epuise==null){
   if(!f.reserve)restaurer(f);
   return
  }
  const {clips,fps}=f.modele,age=time-f.epuise;
  const chute=Math.floor(age*fps),retour=clips[4].length+Math.floor((age-f.delai)*fps);
  if(retour>=clips[4].length){
   restaurer(f);f.epuise=null
  }else if(!reduce&&retour>=0)imageRecolte(f,4,retour);
  else if(!reduce&&chute<clips[2].length)imageRecolte(f,2,chute);
  else imageRecolte(f,3,0)
 }
 // 24 images/s : plein, vibration (15), chute (38), vide, retour (50).
 function actualiser(){
  for(const f of filons){
   if(f.canvas){actualiserPlante(f);continue}
   if(f.epuise==null){
    if(!f.reserve)dessiner(f,0);
    continue
   }
   const age=time-f.epuise;
   const retour=50+Math.floor((age-f.delai)*24);
   if(retour>=50){f.epuise=null;dessiner(f,0)}
   else if(reduce)dessiner(f,54);
   else if(retour>=0)dessiner(f,55+retour);
   else dessiner(f,Math.min(54,16+Math.floor(age*24)))
  }
 }
 // Les cases praticables changent avec la caméra. Rester sur la berge
 // pour la pêche et devant le tronc pour que le Crâ reste visible.
 function choisirPoste(f,allowed,cells){
  if(f.grille===allowed)return;
  f.grille=allowed;f.caseId=null;
  const peche=outil==='a';
  if(f.x<camera.left||f.x>camera.left+camera.width||f.y<camera.top||f.y>camera.top+camera.height)return;
  if(outil==='p'){
   const secours={338:[325],350:[351],432:[417,403]};
   const p=[f.id,...(secours[f.id]||[])].map(id=>cells.get(id)).find(p=>allowed.has(p));
   if(p){f.caseId=p.id;f.dir=p.x<f.x?1:-1}
   return
  }
  if(!peche){
   // Sur une vue large, se rapprocher de la ressource sans sortir du cadre.
   f.pied=Math.min(camera.top+camera.height-20,f.y+46,Math.max(f.y+16,camera.top+130))
  }
  // La canne atteint aussi les bancs au large, depuis une case de la berge.
  let meilleur=outil==='h'?155:185;
  for(const p of allowed){
   if(p.exit||peche&&p.cache>35)continue;
   const dx=Math.abs(f.x-p.x),dy=p.y-f.y;
   if(peche?(dy>=-10||dx<74):dx<15)continue;
   const score=Math.hypot(dx-(peche?150:70),1.25*(peche?dy+65:p.y-f.pied));
   if(score>=meilleur)continue;
   meilleur=score;f.caseId=p.id;f.dir=p.x<f.x?1:-1
  }
 }
 function reserver(w,cells,allowed,distance,trajet){
  if(w.exiting||evenement?.id==='fuite')return;
  let choix,meilleur=360;
  for(const f of filons){
   if(f.reserve||f.epuise!=null)continue;
   choisirPoste(f,allowed,cells);
   const p=cells.get(f.caseId);
   if(!allowed.has(p)||p===w.node||p.area!==w.node.area)continue;
   const d=distance(w.node,p);
   if(f.canvas){
    if(d>650||choix&&(f.derniereCoupe>choix.derniereCoupe||
     f.derniereCoupe===choix.derniereCoupe&&d>=meilleur))continue
   }else if(d>=meilleur)continue;
   // Sur mobile, les deux filons centraux peuvent se travailler du même côté.
   if(outil==='p'&&filons.some(b=>b.reserve&&b.dir===f.dir&&distance(b,f)<105))continue;
   if(f.canvas&&filons.some(b=>b.reserve&&distance(p,cells.get(b.caseId))<105))continue;
   choix=f;meilleur=d
  }
  if(!choix)return;
  const route=trajet(cells.get(choix.caseId));
  if(!route)return;
  choix.reserve=true;
  w.filon=choix;
  return route
 }
 // Le point de contact de la pioche est à 57 % de la taille du bot.
 // Prolonger la marche entre la grille et le pied du filon, puis en revenir.
 function rejoindre(a,dt,echelle){
  const w=a.walk,f=w.filon;
  const taille=a.sz/echelle;
  const x=outil==='a'?w.node.x:f.x-f.dir*Math.min(75,.57*taille);
  const y=outil==='a'?w.node.y:f.pied??f.y;
  const avance=Math.min(1,dt*w.speed/Math.max(.01,Math.hypot(x-w.x,2*(y-w.y))));
  w.x+=(x-w.x)*avance;w.y+=(y-w.y)*avance;
  if(avance<1){
   a.phase=(a.phase+dt*w.speed*echelle/a.sz)%1;
   return
  }
  w.frappe=0;
  a.b.dataset.gait=({p:'minage',a:'peche',h:'bucheronnage',f:'fauchage'})[outil]
 }
 function commencer(a){
  const w=a.walk;
  w.x=w.node.x;w.y=w.node.y;w.progress=0;
  a.running=false;
  a.dir=w.filon.dir;
  a.b.dataset.facing=(outil==='a'?'S':'N')+(a.dir>0?'E':'W');
  a.b.dataset.gait='marche'
 }
 function frapper(a,dt){
  const w=a.walk,f=w.filon;
  const avant=w.frappe*30;
  w.frappe+=dt;
  const profil=travauxBK[outil],i=w.frappe*30;
  if(evenement?.id!=='fuite'){
   sonTravail(outil,avant,i,profil);
   if(i>=profil.impact&&f.epuise==null){
    f.epuise=time;
    if(f.canvas)f.derniereCoupe=time;
    // Nouveau délai à chaque récolte, animation de retour comprise.
    f.delai=7+Math.random()*8
   }
   if(i<profil.duree){
    if(!reduce&&f.epuise==null&&i>=profil.elan){
     if(outil==='p')dessiner(f,1+Math.floor((w.frappe-.3)*24)%15);
     else{
      const {fps,clips}=f.modele;
      const frame=Math.floor((i-profil.elan)*fps/30)%clips[1].length;
      imageRecolte(f,1,frame)
     }
    }
    pose(a);
    return true
   }
  }
  return false
 }
 return {installer,actualiser,reserver,commencer,rejoindre,frapper}
}
