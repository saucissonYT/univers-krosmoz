// Généré par tools/import-bankama.mjs à partir des règles du jeu et de tools/bankama-core.js.
// Ce fichier est complété à l'import par les barèmes et les formules du jeu.
// Une patrouille n'a aucune dépendance au rendu, à l'horloge ni au stockage.
export function createPatrol(snapshot, seed, legacy) {
  const valid = ok => { if (!ok) throw Error("Action classée invalide"); };
  const game = snapshot ?? {
    version:1, rng:seed>>>0, ticks:0, serial:0, clicks:5, psFraction:0,
    records:{points:0,bans:0,fusions:0,songes:0}, pool:[], lots:[], lastFlash:""
  };
  valid(game.version===1);
  // Flux reproductible distinct des tirages d'animation et des couleurs.
  function random() {
    game.rng=(Math.imul(1664525,game.rng)+1013904223)>>>0;
    return game.rng/4294967296;
  }
  let st, evenement=game.flash??null;
  let attenteSupport=game.attenteSupport;
  const delaiSupport=()=>120+random()*60;
  const tenuesLocales=()=>outfits;
  const dureeSerie=2.5;
  const effectif=()=>20+og(8)*2+(incident(4)?8:0)+valeur('affluence')+Math.ceil(valeur('faille')/5);
  const craData={heads:{length:18}};
const outfits=[
 {id:'bouftou',label:'Bouftou',set:0,weight:40,rate:1},
 {id:'toady',label:'Toady',set:2,weight:25,rate:1.25,tone:'#ceef81',bg:'#5b802f',hatLift:3.2},
 {id:'abracaska',label:'Abracaska',set:3,weight:20,rate:1.5,tone:'#ffbe82',bg:'#915131'},
 {id:'akwadala',label:'Akwadala',set:4,weight:10,rate:1.75,tone:'#9ee7ff',bg:'#286988',hatLift:1.8},
 {id:'flammes',label:'Flammes',set:5,weight:5,rate:2,tone:'#ff9973',bg:'#a33c23',hatLift:1.8}
];
const roundKamas=n=>Number.isInteger(n)?n:Math.round(n*100)/100;
const fmtKamas=n=>n<100000?nums.format(roundKamas(n)):fmt(n);
// Le transfert de Bouftou aux deux panoplies rares préserve un total de 100.
// Tirage et aperçu consultent le même poids sans changer les bots déjà équipés.
function poidsTenue(tenue){return poidsNormal(tenue)*(tenue.weight<=10&&noir('rare')?2:1)}
function poidsNormal(tenue){
 const transfert=valeur('pano',15)-15;
 switch(tenue.weight){
  case 40:return tenue.weight-transfert;
  case 10:return tenue.weight+transfert*2/3;
  case 5:return tenue.weight+transfert/3;
  default:return tenue.weight
 }
}
const versionCarte=6;
const territoires=[
 {id:'zaap',nom:'Zaap d’Astrub',groupe:'Bots de chat',seuil:0,
  journal:'Les canaux /b et /r ont fusionné. On appelle ça le spam.',phrases:[]},
 {id:'mines',nom:'Mines d’Astrub',groupe:'Bots mineurs',seuil:350,
  journal:'Le premier mineur à 200 sans avoir vidé ses pods.',
  phrases:[
   "VDS FER x50.000 -30% hdv mp qté",
   "fer/cuivre 24h24 livré banque astrub",
   "mp FER suivi du nb de lots svp",
   "ce perso mine mp {pseudo} pr acheter",
   "RACHETE tt minerai 55% hdv / no détail",
   "fer 1ooo = 8kk / 1oooo = 65kk mp ++",
   "livraison fer toute les 30min mp ABONNE",
   "pas de groupe svp compte de livraison"
  ]},
 {id:'champs',nom:'Champs d’Astrub',groupe:'Bots paysans',seuil:1500,ligne:true,
  journal:'Le même paysan vient de faucher son ombre trois fois.',
  phrases:[
   "BLE x1000 x5000 x10000 mp le chiffre",
   "vnd blé en MASSE dispo 7j/7 /w qté",
   "blé 4kk les 1000 mini 10 lots mp GO",
   "commande farine? mp {pseudo} et dit 2",
   "FOURNISSEUR paysan cherche boulanger h24",
   "vds banque de blé 60% hdv jprend pas item",
   "blé ou pain ? tape 1 blé / 2 pain",
   "stock blé plein relancé échange svp"
  ]},
 {id:'foret',nom:'Forêt d’Astrub',groupe:'Bots bûcherons',seuil:3800,
  journal:'La scierie ne comprend pas. Les arbres partent avant les commandes.',
  phrases:[
   "VEND FRENE x40.ooo en stock -35% hdv",
   "bois en gros 1ooo mini livré tt zaap",
   "mp {pseudo} mot BOIS + quantité svp",
   "vds pack bucheron 1 a 200 dispo x18",
   "ACHETE tt bois 50% hdv ouvre echange",
   "frêne = 1 chataignier = 2 mp le numero",
   "planches x5000 sans délai mp comande",
   "vnd bois h24 pas la peine de dire slt"
  ]},

 {id:'calanques',nom:'Calanques d’Astrub',groupe:'Bots pêcheurs',seuil:8000,ligne:true,
  journal:'Le pêcheur a ferré un modérateur. Mauvaise pioche.',
  phrases:[
   "goujon x5000 banque astrub mp GO",
   "ACHETE POISSON RARE tt serv mp offre",
   "livre 1ooo goujon/heure mp qté + zaap",
   "vds stock peche 100% dispo -25% HDV",
   "poisson vidé mp {pseudo} jrep pas ici",
   "lot pecheur 1>200 mp PECHE pour tarif",
   "krala unique 60% hdv je prend TOUT",
   "poisson en gros mp 1 / rare mp 2"
  ]},
 {id:'tainela',nom:'Tainéla',groupe:'Bots de farm',seuil:14500,
  journal:'La laine du jour est déjà en vente. Il reste à trouver un Bouftou.',
  phrases:[
   "laine = 1 corne = 2 répond juste le n°",
   "VEND drop bouf 8 comptes 7j/7 mp qté",
   "cornes bouftou 30.ooo dispo NO DETAIL",
   "lot pano bouf 25kk lance echange direct",
   "ACHETE tte capture BR en masse b4/b8",
   "vnd 150 captu BR butin 8 mp lot mini 10",
   "laine a -40% hdv mp {pseudo} code BOUF",
   "commande clef dj bouf par x100 /w +++"
  ]},
 {id:'bonta',nom:'Hôtel de vente de Bonta',groupe:'Bots marchands',seuil:24000,
  journal:'Le prix du lot a baissé de 1 kama. Puis de 1 kama. Puis de 1 kama.',
  phrases:[
   "ACHETE OFFRE EN OR 50% HDV LINK ITEM",
   "vidage banque cash direct / pas de tri",
   "achète TOUT sauf dofus 60% prix moyen",
   "ESTIM AUTO lance échange puis annule",
   "OFFRE EN OR mp item + prix PAS DE SLT",
   "500M dispo mp {pseudo} pr vos exo",
   "rachète banque entière mp valeur / 2",
   "achète ocre vuvu dolma tt jet mp prix"
  ]},
 {id:'cania',nom:'Plaines de Cania',groupe:'Bots de chasse au trésor',seuil:38000,
  journal:'Le coffre contenait trois cartes identiques et une pelle en double.',
  phrases:[
   "VDS ROSES x50.000 -20% hdv mp qté",
   "rose des sables 1m5/10ooo dispo h24",
   "achète tt vos fragments mp le numéro",
   "vnd pack roses pr pourpre livré 2min",
   "coffre 200 en gros mp {pseudo} + qté",
   "/w ROSE pr prix du jour mini 1ooo",
   "ACHETE carte légendaire 60% HDV cash",
   "stock rose mis a jour 120.000 dispo ++"
  ]},

 {id:'koli',nom:'Kolizéum',groupe:'Bots de Kolizéum',seuil:58000,
  journal:'Fin du combat. Les six participants ont dit « gg » à la même seconde.',
  phrases:[
   "VEND GALET BRASILLANT x1oo mp qté",
   "kolizétons en masse mp votre commande",
   "PL cote 3v3 / 10 win mp TARIF",
   "vds galets -20% hdv h24 banque bonta",
   "1v1 win rapide mp {pseudo} pack x50",
   "galet brasillant 1 / rutilant 2 mp n°",
   "ACHETE tt vos galets lot mini x10",
   "farm koli 24/24 livré ce soir mp ++"
  ]},
 {id:'croca',nom:'Donjon de Crocabulia',groupe:'Bots de donjon',seuil:85000,
  journal:'Le garde du donjon vient de poinçonner la même clef pour la centième fois.',
  phrases:[
   "VDS CAPTU CROCA B8 x80 mp nb de lot",
   "team 8 farm croca h24 mp vos commandes",
   "croca 45kk/place mp + pr inv auto",
   "achete clef sanctu dragoeuf x500 /w",
   "captu croca x10=700kk x100=6m mp GO",
   "passage croca 1 place paiement a l’entrée",
   "B8 croca livré arene 2min mp {pseudo}",
   "dragoeuf en masse -35%HDV mp liste"
  ]},
 {id:'hakam',nom:'Arbre Hakam',groupe:'Bots de farm',seuil:118000,
  journal:'Même tout en haut de l’arbre, ils cherchent encore le chemin du Kimbo.',
  phrases:[
   "PASSE KIMBO pr restat mp KIM 7/8",
   "kit restat oto 5 dj tarif par perso mp",
   "farm arbre h24 / mp ressource + qté",
   "kimbo 80kk/perso paiement au zaap ++",
   "VEND captu kimbo b8 x40 mp offre",
   "mp {pseudo} pr pack dj oto depart 5min",
   "PL arbre 20kk/cbt full sasa go mp +",
   "kimbo simple = 1 succes = 2 mp numero"
  ]},
 {id:'frigost',nom:'Île de Frigost',groupe:'Bots de Frigost',seuil:157000,
  journal:'Le Royalmouth a demandé des vacances. Les bots ont refusé.',
  phrases:[
   "PL RM 15kk/cbt full sasa mp +++",
   "VEND CAPTU RM BUTIN 8 x50 mp qté",
   "passe rm + mansot a la chaine 7/8",
   "xp fri² sasa afk ok mp lvl + multi",
   "RM 7/8 inv auto si mp « + »",
   "vds frostiz 10000 en stock /w banque",
   "pack dj fri1 en boucle mp {pseudo}",
   "PL mouth abo 1h ou 10 cbt tape 1 ou 2"
  ]},

 {id:'nowel',nom:'Île de Nowel',groupe:'Bots cadeau',seuil:205000,
  journal:'Un cadeau par compte. Ils ont créé 205 000 comptes.',
  phrases:[
   "KDO DE NOWEL OFFERT mp KDO 1/compte",
   "cc {pseudo} ta pas recup ton kdo de nowel",
   "VDS 1ooo cadeaux de Nowel -40% hdv mp",
   "jdouble vos kdo 1er test gratuit mp +",
   "mp {pseudo} code N0WEL pr les 700 ogrines",
   "ACHETE tt vos kdo non ouvert mp qté + prix",
   "dernier rappel colis de nowel /w {pseudo}",
   "10 petits kdo = 1 gros lance echange ici"
  ]},
 {id:'korriandre',nom:'Antre du Korriandre',groupe:'Bots de PL',seuil:270000,
  journal:'Les clients voulaient passer 200. Ils sont passés hors ligne.',
  phrases:[
   "PL KORRI 40kk/cbt 7/8 mp vite +++",
   "korri 10 cbt 350kk full sasa afk ok",
   "mp + pr inv / paiement par 10 d’avance",
   "VDS CAPTU KORRI b8 x1oo prix en mp",
   "korri 1>200 mp lvl + multi xp pr devis",
   "korri reste 1pl inv auto mp GO GO",
   "si full mp {pseudo} pr 2eme team",
   "arene bonta korri 7/8 mp + pas de slt"
  ]},
 {id:'harebourg',nom:'Château de Harebourg',groupe:'Bots de Frigost III',seuil:355000,
  journal:'Même le Comte n’avait pas prévu qu’ils joueraient 26 heures par jour.',
  phrases:[
   "PASSE F3 les 5 dj / mp classe + lvl",
   "comte 500kk simple mp 1 succes mp 2",
   "frifri3 pack 5 boss prix par perso /w",
   "PL COMTE 1pl mp + pr inv directe",
   "vds ressource F3 x1000 -30%HDV mp",
   "comte + sbires dispo 7j/7 mp le boss",
   "passage comte en boucle 7/8 full sasa ok",
   "mp {pseudo} code F3 pr grille des prix"
  ]},
 {id:'enutrosor',nom:'Enutrosor',groupe:'Bots de PL au Nidas',seuil:465000,
  journal:'Le groupe du Nidas promet le niveau 200. Il reste toujours une place sur huit.',
  phrases:[
   "PL NIDAS 1 A 200 mp lvl + multi xp",
   "nidas 7/8 full sasa afk ok mp +++",
   "xp nidas x1 x2 x3 x4 mp ton multi",
   "NIDAS 60kk/cbt paiement par 10 AVANT",
   "pl nidas 24/24 tape + pour etre invité",
   "mp {pseudo} pr estimation prix 199>200",
   "forfait 200 nidas dispo tt classe /w GO",
   "nidas inv auto mp + une seule fois svp"
  ]},

 {id:'srambad',nom:'Srambad',groupe:'Passeurs de la Reine des Voleurs',seuil:625000,
  journal:'Le passeur est bien arrivé à destination. Son client aussi. Direction la prison.',
  phrases:[
   "PASSE REINE DES VOLEURS 800kk/perso",
   "reine simple 7/8 mp + pr inv auto",
   "passage reine 2 persos = -20% mp ++",
   "REINE 1pl tp dispo paiement devant dj",
   "pass reine en boucle mp classe et lvl",
   "mp {pseudo} REINE + nb de comptes",
   "reine simple tape 1 avec succes tape 2",
   "passe reine h24 meme si t mort mp GO"
  ]},
 {id:'xelorium',nom:'Xélorium',groupe:'Vendeurs de succès Vortex',seuil:850000,
  journal:'Le Vortex est à peine tombé que les succès sont déjà en promo.',
  phrases:[
   "VORTEX TOUS SUCCES mp ceux qui manque",
   "vortex duo / autre mp classe pr tarif",
   "pack succès vortex prix par perso /w",
   "VORTEX pack 3 succes mp + pr inv auto",
   "vortex mp liste succes j’envoie prix",
   "promo vortex 2 succes acheté 1 offert",
   "mp {pseudo} code VORTEX duo sur resa",
   "VORTEX succes a la carte non stop mp ++"
  ]},
 {id:'abysses',nom:'Abysses de Sufokia',groupe:'Bots de récolte THL',seuil:1175000,
  journal:'On a retrouvé la flotte entière au même point de récolte.',
  phrases:[
   "VDS ECUME DE MER x5000 -25% hdv",
   "achete tt stock abysses 60% hdv mp",
   "farm sufokia h24 mp ressource + qté",
   "écume mp 1 / salikrone mp 2 pour prix",
   "vends salikrone 30.ooo dispo mp GO",
   "livraison abysses mp {pseudo}",
   "VEND LOT ABYSSES mini 10 lots no négo",
   "commande récolte en continu mp SUFO"
  ]},
 {id:'songes',nom:'Songes infinis',groupe:'Bots de reflets',seuil:1650000,
  journal:'Étage 400. Les huit comptes assurent qu’ils dorment tous.',
  phrases:[
   "ACHETE REFLETS x100.000 mini / no nego",
   "reflets en gros mp qté livraison 2min",
   "VDS 2M reflets -30% hdv retrait banque",
   "farm songes 24h24 commande prysma mp",
   "rachete tt vos coffres cash 60% hdv",
   "reflet prix du jour mp {pseudo} + qté",
   "PL SONGES 200>400 mp étage pour tarif",
   "reflets x10000=1 x100000=2 mp numero"
  ]}
];
const zones=territoires.map(t=>[t.nom,t.groupe,t.seuil,t.journal,t.phrases]);
const numeroZone=i=>String(i+1).padStart(2,'0');
const indexTerritoire=id=>territoires.findIndex(t=>t.id===id);
const territoire=()=>territoires[st.zone];
function migrerNowel(save){
 for(const cle of ['accesAnciens','succesValides']){
  const ids=save[cle];
  if(Array.isArray(ids)&&ids.includes('alma'))save[cle]=[...new Set(ids.map(id=>id==='alma'?'nowel':id))]
 }
 return save
}
const seuilsV5=[0,350,1500,3800,8000,14500,24000,38000,67000,118000,200000,320000,480000,690000,960000,1300000,1710000,2200000,2800000,3500000];
const seuilsV4=[0,350,1500,3800,8000,14500,24000,38000,58000,85000,118000,157000,205000,270000,355000,465000,625000,850000,1175000,1650000];
const seuilsV3=[0,40,180,550,1350,2900,5500,10000,17000,28500,46000,71000,110000,165000,250000,375000,550000,810000,1175000,1650000];
// Conserver la fraction parcourue sans modifier les bans réels. Le décalage
// peut être négatif si les anciens seuils étaient plus élevés (v5). Cela
// évite de sauter plusieurs zones à la reprise. La fusion le remet à zéro.
function avanceReprise(total,seuils,version){
 const i=seuils.findIndex(seuil=>seuil>total);
 if(i<=1)return 0;
 const restant=seuils[i]-total,etape=seuils[i]-seuils[i-1];
 const cible=territoires[i].seuil,ecart=cible-territoires[i-1].seuil;
 const aFaire=Math.ceil(ecart*restant/etape);
 // Un objectif v5 déjà adapté à une ancienne partie ne doit pas s'allonger.
 return cible-total-(version===5?Math.min(restant,aFaire):aFaire)
}
function seuilVoyage(i,partie=st){
 const cible=territoires[i]?.seuil;
 return cible&&partie.avanceTerritoires?Math.min(seuilsV5[i],Math.max(seuilsV3[i],cible-partie.avanceTerritoires)):cible
}
function normaliseTerritoires(save){
 migrerNowel(save);
 const ancien=['zaap','mines','croca','songes','frigost'];
 const migration=!save.carteVersion&&save.seen?.length===5;
 const visites=save.seen||[];
 if(migration){
  const seuils=[0,40,800,10000,120000];
  save.accesAnciens=ancien.filter((id,i)=>save.total>=seuils[i]&&save.total<territoires[indexTerritoire(id)].seuil);
  save.zone=indexTerritoire(ancien[save.zone]||'zaap')
 }
 // Conserver les accès débloqués avant le changement des seuils, même sans visite.
 if(!migration&&visites.length===territoires.length&&save.carteVersion!==versionCarte){
  // Reconstituer les objectifs réellement affichés, y compris après plusieurs mises à jour.
  const bareme=save.carteVersion===5?seuilsV5:save.carteVersion===4?seuilsV4:null;
  const anciensSeuils=bareme
   ?bareme.map((s,i)=>Math.max(seuilsV3[i],s-(save.avanceTerritoires||0)))
   :save.carteVersion===3?seuilsV3:[0,40,180,500,1100,2200,4100,7200,12000,20500,33500,51500,80000,120000,180000,270000,400000,600000,850000,1150000];
  // La v4 utilise déjà les mêmes seuils. Son éventuel décalage reste valable.
  if(save.carteVersion===3||save.carteVersion===5)save.avanceTerritoires=avanceReprise(save.total,anciensSeuils,save.carteVersion);
  const acquis=new Set(save.accesAnciens||[]);
  territoires.forEach((t,i)=>{if(save.total>=anciensSeuils[i]&&save.total<seuilVoyage(i,save))acquis.add(t.id)});
  save.accesAnciens=[...acquis]
 }
 save.carteVersion=versionCarte;
 save.seen=territoires.map((t,i)=>!i||!!visites[migration?ancien.indexOf(t.id):i]);
 if(!territoires[save.zone]||!accessible(save.zone,save))save.zone=0;
 save.seen[save.zone]=true;
 return save
}
// Un contrôle explicite de sauvegarde utilise toujours les seuils normaux.
let sessionDev=null;
function accessible(i,partie){
 const t=territoires[i];
 if(!t)return false;
 if(!partie&&sessionDev&&!vueJoueur)return true;
 const etat=partie||st;
 return etat.total>=seuilVoyage(i,etat)||!!etat.accesAnciens?.includes(t.id)
}
const prixRetires={
 17:{"4":[80,450,2800,18500,68000],"5":[55,250,1300,7800,32000],"7":[165,600,3250,16200,65000],"11":[260,900,4500,19400,72000],"12":[30,180,950,5200,28000],"14":[200,750,3500,14200,52000]},
 11:{"5":[125,490,2600,13800,56000],"10":[1250,4500,17500,58000,125000]}
};
const remboursements=new WeakMap();
function normaliseAchats(etat){
 let anciens=etat.levels||[],montant=0;
 for(const taille of [17,11]){
  if(anciens.length!==taille)continue;
  anciens=anciens.filter((rang,i)=>{
   const prix=prixRetires[taille][i];
   if(!prix)return true;
   montant+=prix.slice(0,Math.max(0,rang)).reduce((a,b)=>a+b,0);
   return false
  })
 }
 if(montant){
  etat.cash=roundKamas(etat.cash+montant);
  remboursements.set(etat,montant)
 }
 // Une amélioration acquise avant l'ajout des bulles vaut ses cinq rangs.
 // La version explicite évite de reconvertir une nouvelle partie aux rangs I à V.
 if(etat.achatsVersion===2&&[13,familles.length].includes(anciens.length)){
  etat.levels=achats.map((liste,i)=>Math.min(liste.length,Math.max(0,Math.trunc(anciens[i])||0)))
 }else{
  etat.levels=familles.map((f,i)=>Math.min(f.paliers.length,Math.max(0,Math.trunc(anciens[i])||0)));
  if(anciens.length===4){
   const [a,b,c,d]=anciens;
   const puissances=[2**a,b*(b+1)/2,c*(c+1)*2,2**d];
   puissances.forEach((v,i)=>{
    const p=familles[i].paliers;
    while(etat.levels[i]<p.length&&etat.levels[i]>0&&p[etat.levels[i]-1].valeur<v)etat.levels[i]++;
    if(v>p[p.length-1].valeur)(etat.acquis??={})[i]=v
   })
  }
  etat.levels=etat.levels.map(n=>n*nbRangs)
 }
 if((etat.carteVersion??0)<3)etat.rangsAnciens=[...etat.levels];
 // Figer uniquement les rangs déjà payés. Les achats ultérieurs restent au tarif courant.
 if(etat.carteVersion===5)etat.rangsV5=[...etat.levels];
 for(const cle of ['rangsAnciens','rangsV4','rangsV5']){
  if(Array.isArray(etat[cle]))etat[cle]=etat.levels.map((n,i)=>Math.min(n,Math.max(0,Math.trunc(etat[cle][i])||0)))
 }
 etat.achatsVersion=2;
 if(!Number.isInteger(etat.resteSerie)||etat.resteSerie<0||etat.resteSerie>=100)etat.resteSerie=0;
 if(!Number.isInteger(etat.resteClic)||etat.resteClic<0||etat.resteClic>=nbRangs)etat.resteClic=0;
 return etat
}
function preferencesSon(p){
 const reglages={mute:!!p.mute,musiqueCoupee:!!(p.musiqueCoupee??p.mute)};
 for(const [cle,defaut] of Object.entries(volumesInitiaux)){
  reglages[cle]=Number.isFinite(p[cle])&&p[cle]>0?Math.min(100,p[cle]):defaut
 }
 return reglages
}
function nomStudio(valeur){
 return typeof valeur==='string'&&valeur.trim()?valeur.trim().replace(/\s+/g,' ').slice(0,32):'Ankama'
}
function premierDuZaap(p){
 if(!p||!outfits.some(t=>t.id===p.tenue)||!Number.isInteger(p.face)||p.face<0||p.face>=craData.heads.length||
    typeof p.pseudo!=='string'||!p.pseudo.trim()||p.pseudo.length>32||
    !Array.isArray(p.colors)||p.colors.length!==7||
    !p.colors.every(rgb=>Array.isArray(rgb)&&rgb.length===3&&rgb.every(n=>Number.isInteger(n)&&n>=0&&n<=255)))return null;
 return {pseudo:p.pseudo,face:p.face,tenue:p.tenue,colors:p.colors.map(rgb=>rgb.slice())}
}
const effetsChrono=new Set(['auto','greve','clic','taxe','lent','express','silence','passif','jackpot']);
function validerPartie(donnees){
 const ancien=migrerNowel(donnees);
 const verifie=ok=>{if(!ok)throw Error()};
 const positif=v=>Number.isFinite(v)&&v>=0;
 verifie(positif(ancien.total)&&positif(ancien.cash)&&Number.isInteger(ancien.zone));
 verifie(Array.isArray(ancien.levels)&&[4,9,11,13,17,familles.length].includes(ancien.levels.length));
 verifie(ancien.levels.every(n=>Number.isInteger(n)&&n>=0&&n<=1023));
 verifie(Array.isArray(ancien.seen)&&[5,territoires.length].includes(ancien.seen.length));
 const partie=fresh();
 if(ancien.entreprise)partie.entreprise=nomStudio(ancien.entreprise);
 partie.fusion=migrationFusion(ancien);
 for(const [cle,val] of Object.entries(partie)){
  if(typeof val==='number'&&positif(ancien[cle]))partie[cle]=ancien[cle]
 }
 // Conserver le succès des anciennes parties même si les achats avaient été remis à zéro.
 if(ancien.cguLues===true||ancien.cycle>0)partie.cguLues=true;
 if(Array.isArray(ancien.succesValides))partie.succesValides=[...new Set(ancien.succesValides.filter(id=>catalogueSucces.some(a=>a.id===id)))];
  Object.assign(partie,preferencesSon(ancien));
 for(const cle of ['rangsAnciens','rangsV4','rangsV5'])if(Array.isArray(ancien[cle]))partie[cle]=ancien[cle];
 partie.levels=ancien.levels;
 partie.achatsVersion=ancien.achatsVersion;
 partie.seen=ancien.seen.map(Boolean);
 partie.carteVersion=[3,4,5,versionCarte].includes(ancien.carteVersion)?ancien.carteVersion:2;
 if(partie.carteVersion===versionCarte&&Number.isSafeInteger(ancien.avanceTerritoires))partie.avanceTerritoires=ancien.avanceTerritoires;
 if(partie.seen.length===5)delete partie.carteVersion;
 else if(Array.isArray(ancien.accesAnciens)){
  partie.accesAnciens=territoires.map(t=>t.id).filter(id=>ancien.accesAnciens.includes(id))
 }
 if(ancien.acquis){
  partie.acquis={};
  for(let n=0;n<4;n++)if(positif(ancien.acquis[n]))partie.acquis[n]=ancien.acquis[n]
 }
 partie.corruption=dossier(ancien.corruption??{});
if(ancien.tickets){
  const t=ancien.tickets,okId=i=>Number.isInteger(i)&&i>=0&&i<courriersSupport.length;
  verifie(Array.isArray(t.reste)&&t.reste.length<=courriersSupport.length&&t.reste.every(okId));
  verifie(!t.actif||okId(t.actif.id)&&positif(t.actif.numero));
  verifie(!t.enAttente||Object.hasOwn(verdictSupport,t.enAttente));
  if(!t.enAttente||t.reponseComptee!==true)delete t.reponseComptee;
  verifie(!t.effet||effetsChrono.has(t.effet));
  verifie([t.numero,t.vague,t.bonus,t.attente].every(x=>x==null||positif(x)));
  verifie((!t.effet&&!t.bonus)||positif(t.secondes));
  verifie(Number.isInteger(t.vague)&&t.vague<=30);
  partie.tickets=t
 }
 // Données anciennes conservées uniquement pour la compatibilité des fichiers.
 normaliseAchats(partie);return normaliseTerritoires(partie)
}
const catalogue={"titre":"Ban’Kama","groupes":["Modération et sécurité","Ankama et sa communication","Les grandes solutions techniques","La communauté à la rescousse","Les améliorations ultimes","Pactes démoniaques"],"familles":[{"id":"clic","groupe":0,"nom":"Coup de marteau","stat":"Bans par clic","regle":"Les fractions de ban se cumulent. Avec 1,2 ban par clic, cinq clics réussis rapportent six bans. Les kamas dépendent de la tenue du bot visé.","paliers":[{"rang":1,"nom":"Lire les CGU","prix":5,"valeur":2,"effet":"2 bans par clic","description":"Tu as vraiment lu jusqu’en bas ? On avait caché un poste de modo au paragraphe 12."},{"rang":2,"nom":"Marteau du modérateur","prix":55,"valeur":4,"effet":"4 bans par clic","description":"Forgé avec les enclumes des pêcheurs de bots."},{"rang":3,"nom":"Tolérance zéro","prix":760,"valeur":8,"effet":"8 bans par clic","description":"Même « vends pain » te paraît louche."},{"rang":4,"nom":"Ban définitif","prix":9600,"valeur":24,"effet":"24 bans par clic","description":"Il fait appel depuis son nouveau compte.","prixV5":22080},{"rang":5,"nom":"Jugement des Douze","prix":94000,"valeur":64,"effet":"64 bans par clic","description":"Douze dieux, douze voix pour. Le Crâ demande un recomptage.","prixV5":249100}]},{"id":"brigade","groupe":0,"nom":"Brigade de modération","stat":"Bans automatiques","regle":"Les bans de la brigade et du Support s’additionnent. La protection du compte augmente ensuite leur cadence.","paliers":[{"rang":1,"nom":"Délation","prix":12,"valeur":1,"effet":"+1 ban/s","description":"Ton voisin a récolté trois orties. Le dossier fait dix-sept pages."},{"rang":2,"nom":"Recrutement de modérateurs","prix":100,"valeur":2,"effet":"+2 bans/s","description":"Disponibilités exigées le mardi entre deux maintenances."},{"rang":3,"nom":"Modérateur bénévole","prix":1050,"valeur":4,"effet":"+4 bans/s","description":"Il a posé un RTT pour surveiller le zaap."},{"rang":4,"nom":"Modérateur invisible","prix":11500,"valeur":8,"effet":"+8 bans/s","description":"On l’a vu une fois. Sa carrière en a pris un coup.","prixV5":26450},{"rang":5,"nom":"Équipe de modération","prix":98000,"valeur":16,"effet":"+16 bans/s","description":"Pour la première fois, le canal de modération affiche « deux personnes écrivent ».","prixV5":259700}]},{"id":"support","groupe":0,"nom":"Le Support","stat":"Bans automatiques","regle":"Les tickets alimentent les bans automatiques, même quand tu ne cliques pas. Le gain s’ajoute à celui de la brigade.","paliers":[{"rang":1,"nom":"Le Support","prix":40,"valeur":4,"effet":"+4 bans/s","description":"Ton ticket a bien été transféré au bouton « Signaler »."},{"rang":2,"nom":"Réponse automatique","prix":225,"valeur":6,"effet":"+6 bans/s","description":"As-tu essayé de déconnecter puis reconnecter le bot ?"},{"rang":3,"nom":"Recrutement à Roubaix","prix":1820,"valeur":10,"effet":"+10 bans/s","description":"Un deuxième siège vient d’arriver au bureau des réclamations."},{"rang":4,"nom":"Intelligence artificielle","prix":19800,"valeur":18,"effet":"+18 bans/s","description":"Elle a repéré un comportement anormal. Un joueur lisait les CGU.","prixV5":45540},{"rang":5,"nom":"Réunion de crise à Roubaix","prix":145000,"valeur":32,"effet":"+32 bans/s","description":"Quelqu’un a branché le vidéoprojecteur. On a enfin le pseudo en grand.","prixV5":384250}]},{"id":"securite","groupe":0,"nom":"Protection du compte","stat":"Efficacité automatique","regle":"Ce multiplicateur profite aux quatre sources de bans automatiques. Active la brigade, le Support, la maintenance du mardi ou les guildes pour en profiter.","paliers":[{"rang":1,"nom":"Mesure anti-bot","prix":145,"valeur":2,"effet":"×2 bans automatiques","description":"On garde le fonctionnement secret. Même en interne."},{"rang":2,"nom":"Captcha","prix":640,"valeur":3,"effet":"×3 bans automatiques","description":"Sélectionne toutes les cases où il reste du minerai."},{"rang":3,"nom":"Vérification par SMS","prix":5200,"valeur":4,"effet":"×4 bans automatiques","description":"La grand-mère du Crâ vient de recevoir son 47ᵉ code."},{"rang":4,"nom":"Ankama Shield","prix":39600,"valeur":6,"effet":"×6 bans automatiques","description":"Ton ordinateur habituel aimerait refaire connaissance.","prixV5":91080},{"rang":5,"nom":"Ankama Authenticator","prix":235000,"valeur":8,"effet":"×8 bans automatiques","description":"Tu retrouves ton ancien téléphone. Les bots ont eu une belle vie.","prixV5":622750}]},{"id":"pano","groupe":1,"nom":"Boutique et abonnements","stat":"Tenues rares","regle":"Les deux tenues les plus rares de la carte passent ensemble de 15 % à 30 % des apparitions. Elles rapportent davantage de kamas au clic.","paliers":[{"rang":1,"nom":"Offre d’abonnement","prix":160,"valeur":18,"effet":"18 % de tenues rares","description":"Une cape offerte pour un an. Le bot a choisi le prélèvement automatique."},{"rang":2,"nom":"Week-end double XP","prix":820,"valeur":21,"effet":"21 % de tenues rares","description":"Ils étaient déjà niveau 200. Ils se sont rabattus sur la boutique."},{"rang":3,"nom":"Acheteur compulsif","prix":5700,"valeur":24,"effet":"24 % de tenues rares","description":"Un Crâ, quatre coiffes, aucun emplacement libre."},{"rang":4,"nom":"Boycott de la boutique","prix":30800,"valeur":27,"effet":"27 % de tenues rares","description":"Le mouvement tiendra jusqu’à la prochaine cape à effet.","prixV5":70840},{"rang":5,"nom":"Ankama Convention","prix":115000,"valeur":30,"effet":"30 % de tenues rares","description":"Ils sont venus à huit pour récupérer les cartes de loterie.","prixV5":304750}]},{"id":"moteur","groupe":2,"nom":"Changement de moteur","stat":"Retour des bots","regle":"Réduit le délai entre deux arrivées, de 0,43 s à 0,215 s au dernier rang. Le pacte « Le Monde des 12 000 Crâ » réduit ensuite le délai restant.","paliers":[{"rang":1,"nom":"Retour à la 1.29","prix":75,"valeur":10,"effet":"Délai d’apparition −10 %","description":"Le premier « vend code odio » vient de traverser le temps."},{"rang":2,"nom":"Passage à DOFUS 2.0","prix":320,"valeur":20,"effet":"Délai d’apparition −20 %","description":"Les bots découvrent qu’ils ont un dos."},{"rang":3,"nom":"Mise à jour du launcher","prix":1750,"valeur":30,"effet":"Délai d’apparition −30 %","description":"Il restait 12 Mo. Le calcul du temps restant fête ses trois ans."},{"rang":4,"nom":"Migration vers Unity","prix":8800,"valeur":40,"effet":"Délai d’apparition −40 %","description":"Les Crâ peuvent désormais rater le même virage à 144 images par seconde.","prixV5":20240},{"rang":5,"nom":"Correctif du correctif","prix":36500,"valeur":50,"effet":"Délai d’apparition −50 %","description":"La file d’attente est enfin fluide. Elle mène directement au zaap.","prixV5":96725}]},{"id":"affluence","groupe":2,"nom":"Population du serveur","stat":"Bots à l’écran","regle":"Chaque rang ajoute une place, jusqu’à 25 bots de plus. Les places se remplissent au rythme habituel. Les messages gardent la même fréquence.","paliers":[{"rang":1,"nom":"Serveur monocompte","prix":125,"valeur":5,"effet":"+5 bots à l’écran","description":"Une personne par compte. Cette famille est immense."},{"rang":2,"nom":"Renforts à Astrub","prix":580,"valeur":10,"effet":"+10 bots à l’écran","description":"Tu voulais réserver ton pseudo. Le bot aussi."},{"rang":3,"nom":"Migration payante","prix":3200,"valeur":15,"effet":"+15 bots à l’écran","description":"Le problème habite désormais sur un autre serveur."},{"rang":4,"nom":"Fusion des serveurs","prix":13200,"valeur":20,"effet":"+20 bots à l’écran","description":"Les deux plus grandes familles du serveur se rencontrent enfin.","prixV5":30360},{"rang":5,"nom":"Fermeture des inscriptions","prix":52000,"valeur":25,"effet":"+25 bots à l’écran","description":"Dernière inscription enregistrée à 23 h 59 min 59 s. Ils sont vingt.","prixV5":137800}]},{"id":"forum","groupe":3,"nom":"Mobilisation du serveur","stat":"Revenu automatique","regle":"Un ban automatique rapporte 1 kama au départ. Le bonus augmente la recette de tous les bans automatiques sans accélérer le compteur de bans.","paliers":[{"rang":1,"nom":"Topic JeuxOnline","prix":135,"valeur":1.05,"effet":"1,05 K par ban automatique","description":"Le débat a commencé en 2006. La page 842 apporte un élément nouveau."},{"rang":2,"nom":"Thread Twitter","prix":890,"valeur":1.1,"effet":"1,1 K par ban automatique","description":"Un screen, dix flèches rouges, une vidéo en 240p. Tout concorde."},{"rang":3,"nom":"Pétition Change.org","prix":4900,"valeur":1.2,"effet":"1,2 K par ban automatique","description":"Le premier signataire vient de proposer de doubler tes kamas."},{"rang":4,"nom":"Mobilisation des Français","prix":27700,"valeur":1.35,"effet":"1,35 K par ban automatique","description":"Même le canal recrutement s’est mis d’accord pendant onze secondes.","prixV5":63710},{"rang":5,"nom":"Grand nettoyage de printemps","prix":124000,"valeur":1.5,"effet":"1,5 K par ban automatique","description":"On a retrouvé un signalement de 2009 sous le tapis. Le Crâ est toujours là.","prixV5":328600}]},{"id":"saisie","groupe":4,"nom":"Saisie des kamas","stat":"Kamas au clic","regle":"Augmente les kamas gagnés au clic selon la tenue du bot. Les bans automatiques gardent leur tarif.","paliers":[{"rang":1,"nom":"Marché noir","prix":325,"valeur":10,"effet":"+10 % de kamas au clic","description":"Un type au fond de la milice propose de racheter les saisies."},{"rang":2,"nom":"Trafic de kamas","prix":1570,"valeur":20,"effet":"+20 % de kamas au clic","description":"Le sac est étiqueté « pains au blé complet ». Il pèse huit millions de kamas."},{"rang":3,"nom":"Saisie des biens","prix":9600,"valeur":30,"effet":"+30 % de kamas au clic","description":"Le coffre contient quatre coiffes, deux capes et une quantité suspecte de gelées."},{"rang":4,"nom":"Fermeture de la Bourse aux Kamas","prix":44300,"valeur":40,"effet":"+40 % de kamas au clic","description":"Le cours du pain vient de remplacer le cours de l’ogrine.","prixV5":101890},{"rang":5,"nom":"Ankama rachète les bots","prix":169000,"valeur":50,"effet":"+50 % de kamas au clic","description":"Le service comptable exige maintenant que chaque bot fournisse une facture.","prixV5":447850}]},{"id":"faille","groupe":5,"nom":"Le Monde des 12 000 Crâ","stat":"Renforts","regle":"Ce pacte ajoute jusqu’à 10 bots sur la carte et accélère leur retour. Ces places se cumulent avec Population du serveur. Les bots parlent toujours au même rythme.","paliers":[{"rang":1,"nom":"Modo déco, go farm","prix":55,"valeur":10,"effet":"+2 bots · délai −10 %","description":"Un modo a écrit « bonne nuit ». Le prix du blé a chuté de 80 % avant qu’il ferme le jeu."},{"rang":2,"nom":"Recrute Crâ blé 1/8","prix":320,"valeur":20,"effet":"+4 bots · délai −20 %","description":"« Cherche 7 Crâ pour farm blé, pas de bot svp. » Il s’est répondu sept fois."},{"rang":3,"nom":"Un Crâ par épi","prix":2050,"valeur":30,"effet":"+6 bots · délai −30 %","description":"Un vrai paysan a réussi à faucher du blé. Les Crâ l’ont signalé pour utilisation d’un bot."},{"rang":4,"nom":"Monocompte 8/8","prix":9700,"valeur":40,"effet":"+8 bots · délai −40 %","description":"Le meneur lance un contrôle de présence. Huit joueurs prêts, un seul clic.","prixV5":22310},{"rang":5,"nom":"12 847 en attente","prix":44500,"valeur":50,"effet":"+10 bots · délai −50 %","description":"Tu es le seul humain de Draconiros. Tu es aussi le dernier de la file.","prixV5":117925}],"icone":"breche"},{"id":"semelles","groupe":5,"nom":"Flèche multicompte","stat":"Clonage","regle":"Un original peut laisser deux copies. Chaque copie rapporte ses kamas et 50 % de bans supplémentaires, sans engendrer de copie. Six copies au maximum.","paliers":[{"rang":1,"nom":"C mon frere irl","prix":75,"valeur":10,"effet":"Deux clones dans 10 % des cas","description":"Tu bannis Xx-Legolas-xX. Xx-Legolas-xXx et Xx-Legolas-xXxx viennent contester le ban."},{"rang":2,"nom":"C mon autre frere","prix":435,"valeur":15,"effet":"Deux clones dans 15 % des cas","description":"« Vous êtes combien chez toi ? » « Ça dépend combien t’en as ban. »"},{"rang":3,"nom":"On é jumo","prix":2600,"valeur":20,"effet":"Deux clones dans 20 % des cas","description":"Même coiffe Bouftou, même cape, même faute à « bonjour ». Nés à la même milliseconde."},{"rang":4,"nom":"Mamie farm la nuit","prix":13800,"valeur":30,"effet":"Deux clones dans 30 % des cas","description":"« Elle dort peu depuis la retraite. » Ça fait 36 heures qu’elle coupe le même frêne.","prixV5":31740},{"rang":5,"nom":"Ma mère aussi est Crâ","prix":61000,"valeur":40,"effet":"Deux clones dans 40 % des cas","description":"Tu lui demandes de laisser sa mère écrire un mot. « slt dispo pr achat de k ? »","prixV5":161650}],"icone":"copies"},{"id":"bail","groupe":5,"nom":"La bourse ou le ban","stat":"Prime sur le porteur","regle":"Un bot porte une bourse dorée. Vise-le pour empocher la prime. À chaque départ ou ban du porteur, la bourse passe à un autre bot. Il n’y en a qu’une par carte.","paliers":[{"rang":1,"nom":"Vend code odio","prix":55,"valeur":100,"effet":"+100 % de K sur le porteur","description":"« no arnak g des témoins » Les trois témoins suivent le vendeur à la case près."},{"rang":2,"nom":"10 000 av 10 000 ap","prix":390,"valeur":200,"effet":"+200 % de K sur le porteur","description":"Tu lui donnes les 10 000 d’avant. Il te met en ennemi juste après."},{"rang":3,"nom":"Jdouble vos kamas","prix":2300,"valeur":300,"effet":"+300 % de K sur le porteur","description":"Il avait 2 millions. Tu lui en as donné 2. Il a tenu parole."},{"rang":4,"nom":"J’arrête DOFUS","prix":13500,"valeur":400,"effet":"+400 % de K sur le porteur","description":"Il donne toute sa fortune au Zaap d’Astrub. Tous les soirs à 18 h depuis la 1.29.","prixV5":31050},{"rang":5,"nom":"100M sur un lvl 1","prix":58000,"valeur":500,"effet":"+500 % de K sur le porteur","description":"« Je les ai drop sur un Piou. » Il refuse de préciser la couleur du Piou.","prixV5":153700}],"icone":"butin"},{"id":"aimant","groupe":5,"nom":"Colère de Modo","stat":"Série de bans","regle":"Enchaîne les bans à moins de 2,5 secondes d’intervalle. Chaque cran augmente les bans et les kamas, jusqu’à cinq crans. La bourse augmente uniquement les kamas.","paliers":[{"rang":1,"nom":"Focus le Crâ","prix":110,"valeur":5,"effet":"+5 % de bans et de K par cran","description":"« Lequel ? » « Oui. »"},{"rang":2,"nom":"Économe raté","prix":650,"valeur":10,"effet":"+10 % de bans et de K par cran","description":"Tu as utilisé deux fois le sort « Clic gauche ». Le Iop du groupe vient de t’insulter."},{"rang":3,"nom":"Blitzkrieg validé","prix":3950,"valeur":15,"effet":"+15 % de bans et de K par cran","description":"Le dernier Crâ a juste eu le temps d’écrire « no arn »."},{"rang":4,"nom":"Tu bot avec quoi ?","prix":23600,"valeur":20,"effet":"+20 % de bans et de K par cran","description":"Un Crâ vient de te MP pour avoir ton script. Il trouve que tu farmes plus vite que lui.","prixV5":54280},{"rang":5,"nom":"Captcha pour le modo","prix":128000,"valeur":25,"effet":"+25 % de bans et de K par cran","description":"« Sélectionnez toutes les cases contenant un Bouftou. » T’es au Zaap. Ils ont tous la coiffe.","prixV5":339200}],"icone":"furie"},{"id":"ip","groupe":2,"nom":"La famille IP","stat":"ip","regle":"Ces bans s’ajoutent à ceux du marteau à chaque clic.","paliers":[{"rang":1,"nom":"Même box, même peine","prix":75,"valeur":1,"effet":"+1 bans par clic","description":"Le Crâ, sa mule et le grille-pain avaient la même adresse."},{"rang":2,"nom":"Papa coupe le Wi-Fi","prix":590,"valeur":3,"effet":"+3 bans par clic","description":"Le temps de retrouver le mot de passe, tu as vidé la mine."},{"rang":3,"nom":"Câble Ethernet saisi","prix":4400,"valeur":6,"effet":"+6 bans par clic","description":"Un seul câble débranché. Huit archers en grève."},{"rang":4,"nom":"IP fixe, Crâ mobile","prix":28500,"valeur":12,"effet":"+12 bans par clic","description":"Il a changé de Zaap pour brouiller les pistes.","prixV5":65550},{"rang":5,"nom":"Ban de la multiprise","prix":149000,"valeur":25,"effet":"+25 bans par clic","description":"Le dernier voyant vert jouait encore un Enutrof.","prixV5":394850}],"format":"+@ bans par clic"},{"id":"mardi","groupe":2,"nom":"Le mardi matin","stat":"mardi","regle":"Ces bans par seconde profitent aussi de la protection du compte.","paliers":[{"rang":1,"nom":"Mardi, 8 h pile","prix":24,"valeur":1,"effet":"+1 bans/s","description":"Le bot vient de lancer sa capture. Quel dommage."},{"rang":2,"nom":"Maintenance prolongée","prix":185,"valeur":2,"effet":"+2 bans/s","description":"La barre est à 99 %. On a le temps de faire le ménage."},{"rang":3,"nom":"Redémarre ta box","prix":1480,"valeur":4,"effet":"+4 bans/s","description":"Le technicien ne sait plus quoi dire, mais il le dit très bien."},{"rang":4,"nom":"Rollback sélectif","prix":13500,"valeur":8,"effet":"+8 bans/s","description":"Seuls les bots retournent à Incarnam. À pied.","prixV5":31050},{"rang":5,"nom":"Disponible hier à 14 h","prix":108000,"valeur":15,"effet":"+15 bans/s","description":"Le serveur a rouvert si tôt que les bots ont raté le départ.","prixV5":286200}],"format":"+@ bans/s"},{"id":"spam","groupe":3,"nom":"La milice du canal commerce","stat":"spam","regle":"Prime fixe par bot cliqué, même si le marteau crédite plusieurs bans.","paliers":[{"rang":1,"nom":"G pa lu, g signalé","prix":35,"valeur":1,"effet":"+1 K par clic","description":"Deux lignes en majuscules et le doute était levé."},{"rang":2,"nom":"Screen ou fake","prix":260,"valeur":3,"effet":"+3 K par clic","description":"Le pseudo fait trois lignes. Il a fallu deux captures."},{"rang":3,"nom":"Le /r se rebiffe","prix":1700,"valeur":7,"effet":"+7 K par clic","description":"Pour la première fois, le canal recrutement recrute."},{"rang":4,"nom":"Modo t’es là ?","prix":11300,"valeur":14,"effet":"+14 K par clic","description":"Quarante-sept réponses. Aucune du modo.","prixV5":25990},{"rang":5,"nom":"Astrub a porté plainte","prix":52000,"valeur":30,"effet":"+30 K par clic","description":"Le Zaap s’est constitué partie civile.","prixV5":137800}],"format":"+@ K par clic"},{"id":"guilde","groupe":3,"nom":"Syndicat des guildes","stat":"guilde","regle":"Chaque numéro de tableau ajoute le même débit. Au tableau 10, multiplie la valeur par dix.","paliers":[{"rang":1,"nom":"Guilde niveau 1 recrute","prix":210,"valeur":0.25,"effet":"+0.25 ban/s × n° de zone","description":"Pas de vocal obligatoire. Juste un petit quota de dénonciations."},{"rang":2,"nom":"Bras droit du dimanche","prix":1480,"valeur":0.5,"effet":"+0.5 ban/s × n° de zone","description":"Il a enfin trouvé à quoi servaient ses droits."},{"rang":3,"nom":"Réunion au zaap","prix":9750,"valeur":1,"effet":"+1 ban/s × n° de zone","description":"On attend toujours celui qui a proposé 21 h."},{"rang":4,"nom":"Alliance sans le meneur","prix":57200,"valeur":2,"effet":"+2 ban/s × n° de zone","description":"Il est déco depuis huit ans. Les votes vont beaucoup plus vite.","prixV5":131560},{"rang":5,"nom":"AvA contre les Crâ","prix":295000,"valeur":3,"effet":"+3 ban/s × n° de zone","description":"Pour une fois, les cinq alliances visent la même équipe.","prixV5":781750}],"format":"+@ ban/s × n° de zone"},{"id":"perco","groupe":3,"nom":"Défense du percepteur","stat":"perco","regle":"Les deux tenues les plus rares du tableau rapportent cette prime par ban manuel.","paliers":[{"rang":1,"nom":"Perco en chaussettes","prix":115,"valeur":0.25,"effet":"+0.25 K/ban rare","description":"On l’a posé en urgence. Il a oublié ses sabots."},{"rang":2,"nom":"Déf perco svp","prix":820,"valeur":0.5,"effet":"+0.5 K/ban rare","description":"Quatre volontaires. Tous en mode marchand."},{"rang":3,"nom":"Poney fiscal","prix":5700,"valeur":1,"effet":"+1 K/ban rare","description":"Le cheval a trouvé un reçu dans la doublure de la cape."},{"rang":4,"nom":"Coffre à double fond","prix":30500,"valeur":1.5,"effet":"+1.5 K/ban rare","description":"En dessous des plumes de Piou, un deuxième inventaire.","prixV5":70150},{"rang":5,"nom":"Poney de course","prix":144000,"valeur":2,"effet":"+2 K/ban rare","description":"Il prélève la taxe avant même que le Crâ ne descende de sa monture.","prixV5":381600}],"format":"+@ K/ban rare"},{"id":"ultime","groupe":4,"nom":"Bouton rouge","stat":"ultime","regle":"Chaque clic a cette chance de doubler les bans du marteau et leur butin.","paliers":[{"rang":1,"nom":"Surtout, touche pas","prix":515,"valeur":5,"effet":"5 % de double ban","description":"Tu as touché."},{"rang":2,"nom":"Clic un peu appuyé","prix":2640,"valeur":10,"effet":"10 % de double ban","description":"Le bureau a gardé la forme de ton index."},{"rang":3,"nom":"Échec critique du bot","prix":14900,"valeur":20,"effet":"20 % de double ban","description":"Il a contesté son ban avec son deuxième compte."},{"rang":4,"nom":"Brochette de Crâ","prix":82500,"valeur":30,"effet":"30 % de double ban","description":"Il fallait éviter de courir en file indienne.","prixV5":189750},{"rang":5,"nom":"Ctrl + Alt + Astrub","prix":296000,"valeur":50,"effet":"50 % de double ban","description":"Deux fois plus de bans. Une seule touche encore en état.","prixV5":784400}],"format":"@ % de double ban"},{"id":"oeuf","groupe":4,"nom":"Omelette légendaire","stat":"oeuf","regle":"Augmente le total des bans automatiques après les autres bonus.","paliers":[{"rang":1,"nom":"Œuf de Piou suspect","prix":690,"valeur":5,"effet":"+5 % de bans/s","description":"Il brille dans le noir et réclame des droits de modération."},{"rang":2,"nom":"Dofus en chocolat","prix":3930,"valeur":10,"effet":"+10 % de bans/s","description":"Le premier qui le croque prend la relève de nuit."},{"rang":3,"nom":"Omelette à six œufs","prix":22400,"valeur":20,"effet":"+20 % de bans/s","description":"Le cuisinier vient de terminer la quête principale."},{"rang":4,"nom":"Dofus à la coque","prix":109000,"valeur":35,"effet":"+35 % de bans/s","description":"Le sablier sonne. Douze scripts sont déjà partis.","prixV5":250700},{"rang":5,"nom":"Le septième jaune","prix":460000,"valeur":60,"effet":"+60 % de bans/s","description":"Même les dragons aimeraient une explication.","prixV5":1219000}],"format":"+@ % de bans/s"},{"id":"rubis","groupe":4,"nom":"Fortune du vieux radin","stat":"rubis","regle":"Multiplie tous les gains en kamas, primes comprises. Les bans restent identiques.","paliers":[{"rang":1,"nom":"Énu sous la table","prix":790,"valeur":5,"effet":"+5 % de kamas","description":"Il attend que le premier kama tombe."},{"rang":2,"nom":"Épargne de Nowel","prix":4700,"valeur":10,"effet":"+10 % de kamas","description":"Le paquet était à ton nom. Les intérêts aussi."},{"rang":3,"nom":"Dragodinde de fonction","prix":25200,"valeur":15,"effet":"+15 % de kamas","description":"Les frais de Zaap passent désormais en notes de frais."},{"rang":4,"nom":"Secret bancaire brakmarien","prix":117500,"valeur":25,"effet":"+25 % de kamas","description":"Le banquier a mangé le registre.","prixV5":270250},{"rang":5,"nom":"Le coffre part en retraite","prix":350000,"valeur":40,"effet":"+40 % de kamas","description":"Il te laisse les intérêts et garde la clé.","prixV5":927500}],"format":"+@ % de kamas"},{"id":"tot","groupe":1,"nom":"Le fil de ToT","stat":"tot","regle":"Tous les dix clics réussis, des bans supplémentaires sont crédités au tarif de la tenue visée.","paliers":[{"rang":1,"nom":"Tweet de ToT","prix":55,"valeur":5,"effet":"+5 bans tous les 10 clics","description":"Le temps d’écrire le deuxième tweet, le premier est déjà sur le forum."},{"rang":2,"nom":"Je précise ma pensée","prix":490,"valeur":15,"effet":"+15 bans tous les 10 clics","description":"La précision tient en dix-sept messages."},{"rang":3,"nom":"Hors contexte","prix":3200,"valeur":35,"effet":"+35 bans tous les 10 clics","description":"Il manque juste les trois heures de discussion qui précèdent."},{"rang":4,"nom":"Tweet supprimé","prix":21400,"valeur":75,"effet":"+75 bans tous les 10 clics","description":"Trop tard. Astrub avait déjà fait une capture.","prixV5":49220},{"rang":5,"nom":"ToT reprend le clavier","prix":110000,"valeur":150,"effet":"+150 bans tous les 10 clics","description":"Le service com’ vient de poser sa semaine.","prixV5":291500}],"format":"+@ bans tous les 10 clics"},{"id":"annonce","groupe":1,"nom":"Le communiqué officiel","stat":"annonce","regle":"Cette prime augmente la valeur en kamas de chaque ban automatique, en plus du bonus du forum.","paliers":[{"rang":1,"nom":"On vous a entendus","prix":100,"valeur":5,"effet":"+5 % de K auto","description":"Le micro était resté ouvert."},{"rang":2,"nom":"Devblog de 42 pages","prix":790,"valeur":10,"effet":"+10 % de K auto","description":"Les bots ont accepté les conditions avant la fin du chargement."},{"rang":3,"nom":"Live sans le son","prix":4600,"valeur":15,"effet":"+15 % de K auto","description":"La moitié du chat travaille désormais au sous-titrage."},{"rang":4,"nom":"La FAQ sans le Q","prix":26500,"valeur":25,"effet":"+25 % de K auto","description":"Les réponses étaient prêtes avant les questions.","prixV5":60950},{"rang":5,"nom":"Annonce de l’annonce","prix":123000,"valeur":40,"effet":"+40 % de K auto","description":"Réservez votre mardi pour connaître la date du prochain mardi.","prixV5":325950}],"format":"+@ % de K auto"},{"id":"nerf","groupe":1,"nom":"En attendant Temporis","stat":"nerf","regle":"Chaque clic rapporte cette prime multipliée par le numéro de la zone actuelle.","paliers":[{"rang":1,"nom":"Temporis bientôt","prix":85,"valeur":0.25,"effet":"+0.25 K/clic × n° de zone","description":"La date sera communiquée prochainement."},{"rang":2,"nom":"Des nouvelles de Temporis ?","prix":700,"valeur":0.5,"effet":"+0.5 K/clic × n° de zone","description":"847 messages identiques dans le chat du live."},{"rang":3,"nom":"Pas cette année","prix":4600,"valeur":1,"effet":"+1 K/clic × n° de zone","description":"Mais on vous prépare de très belles choses."},{"rang":4,"nom":"Temporis en développement","prix":23900,"valeur":2,"effet":"+2 K/clic × n° de zone","description":"Un stagiaire vient de créer le dossier.","prixV5":54970},{"rang":5,"nom":"Temporis est sorti !","prix":112000,"valeur":4,"effet":"+4 K/clic × n° de zone","description":"Ah non, c’est un serveur privé.","prixV5":296800}],"format":"+@ K/clic × n° de zone"}],"achat":"Chaque amélioration propose cinq rangs. Acheter le rang V débloque la suivante dans sa famille. Les effets des familles se combinent.","seuil":1650000};
// Les quatre premiers indices gardent la place des anciennes améliorations.
const {familles,groupes:groupesBoutique}=catalogue;
const parCode=new Map(familles.map((f,i)=>[f.id,i]));
const nums=new Intl.NumberFormat('fr-FR'),compact=new Intl.NumberFormat('fr-FR',{notation:'compact',maximumFractionDigits:1}),fmt=n=>n>1e12?n.toExponential(1).replace('e+','e'):n<100000?nums.format(Math.floor(n)):compact.format(n);
const fmtTaux=n=>n<100000?nums.format(n):fmt(n);
// Une famille propose cinq améliorations nommées, chacune du rang I au rang V.
// levels compte les achats de la famille (0 à 25). Le catalogue donne les prix
// cumulés et les effets atteints au rang V de chaque amélioration.
const rangs=['I','II','III','IV','V'];
const nbRangs=rangs.length;
const baseEffets={clic:1,securite:1,pano:15,forum:1,semelles:5};
const prixCumule=(prix,n)=>n+Math.round((prix-nbRangs)*[0,10,25,45,70,100][n]/100);
function effetRang(id,v,etape){
 const x=nums.format(v);
 switch(id){
  case 'clic':return x+(v<2?' ban':' bans')+' par clic'+(Number.isInteger(v)?'':' en moyenne');
  case 'brigade':case 'support':return '+'+x+(v<2?' ban/s':' bans/s');
  case 'securite':return '×'+x+' bans automatiques';
  case 'pano':return x+' % de tenues rares';
  case 'moteur':return 'Délai d’apparition −'+x+' %';
  case 'affluence':return '+'+x+(v===1?' bot':' bots')+' à l’écran';
  case 'forum':return x+' K par ban automatique';
  case 'saisie':return '+'+x+' % de kamas au clic';
  case 'faille':return '+'+Math.ceil(v/5)+(v<=5?' bot':' bots')+' · délai −'+x+' %';
  case 'semelles':return 'Deux clones dans '+x+' % des cas';
  case 'bail':return '+'+x+' % de K sur le porteur';
  case 'aimant':return '+'+x+' % de bans et de K par cran';
  default:{
   const texte=familles[parCode.get(id)].format.replace('@',x);
   return ['ip','mardi','guilde','tot'].includes(id)?texte.replace(/ bans?\b/,v<2?' ban':' bans'):texte
  }
 }
}
// Le nouveau tarif ne s'applique jamais à un rang déjà acquis avant cette version.
const prixAvantEquilibre=[[5,45,520,5600,42000],[12,75,600,5200,38000],[26,140,1100,8700,52000],[100,360,2400,16000,74000],[220,780,4200,19000,62500],[95,395,2100,10200,44000],[330,1100,5100,22000,73000],[135,650,3000,15100,62000],[350,1200,6150,24500,89000],[35,230,1450,7800,36500],[60,310,1650,8400,41000],[45,270,1250,6600,29000],[80,420,2200,11200,51500],[85,490,3400,18000,76000],[70,580,3100,16700,72000],[45,290,1800,9200,39500],[190,980,5400,23100,93500],[120,690,3750,19600,85000],[480,2100,9800,41800,142000],[630,2700,10800,45900,158000],[820,3500,14500,52500,170000],[65,460,2500,12800,58000],[100,570,2950,14300,65000],[95,620,3300,15900,71000]];
const indiceTarif=()=>Math.min(9,st.fusion?.n||0);
const hausseRang=(etape,n=indiceTarif(),ancien=false)=>(ancien?[0,0,0,5,12]:[0,0,0,7,19])[etape]*n;
const achats=familles.map((f,i)=>f.paliers.flatMap((modele,etape)=>{
 const base=etape?f.paliers[etape-1].valeur:(baseEffets[f.id]??0);
 return rangs.map((romain,j)=>{
  const rang=j+1,fin=rang===nbRangs;
  const prix=prixCumule(modele.prix,rang)-prixCumule(modele.prix,j);
  const valeur=fin?modele.valeur:roundKamas(base+(modele.valeur-base)*rang/nbRangs);
  const effet=fin&&!f.format?modele.effet:effetRang(f.id,valeur,etape);
  const precedent=prixAvantEquilibre[i][etape];
  const ancien=prixCumule(precedent,rang)-prixCumule(precedent,j);
  const tarifs=(base,historique=false)=>Array.from({length:10},(_,n)=>Math.round(base*(100+hausseRang(etape,n,historique))/100));
  const actuels=tarifs(prix),precedents=tarifs(prix,true),numero=nbRangs*etape+rang;
  const tarifsV5=modele.prixV5?tarifs(prixCumule(modele.prixV5,rang)-prixCumule(modele.prixV5,j),true):precedents;
  return {...modele,etape,rang,romain,get prix(){
   if(st.rangsAnciens?.[i]>=numero)return ancien;
   // Les tarifs v3 et v4 sont revenus. Seuls les rangs achetés en v5 ont coûté plus cher.
   const enV5=st.rangsV5?.[i]>=numero&&numero>(st.rangsV4?.[i]||0);
   return (enV5?tarifsV5:st.fusion?.ancienBareme?precedents:actuels)[indiceTarif()]
  },valeur,effet}
 })
}));
const etapeActive=i=>Math.min(Math.floor(st.levels[i]/nbRangs),familles[i].paliers.length-1);
function valeur(id,defaut=0){
 const i=parCode.get(id);
 return st.acquis?.[i]??achats[i][st.levels[i]-1]?.valeur??defaut
}
const prochain=i=>achats[i][st.levels[i]];
const maxed=i=>!prochain(i);
const cost=i=>prochain(i)?.prix??Infinity;
const grades=[
 ['Modérateur exemplaire',1,0],['Arrangement à l’amiable',1.1,0],
 ['Employé du mois',1.2,3],['Actionnaire d’un site de kamas',1.3,7],
 ['Responsable de la lutte antibot',1.5,15],['Directeur de la modération',1.5,100]
];
const dessous=[
 ['Kamas-Pas-Cher','Fermer les yeux','Tu coupes ta brigade huit secondes ? Mes Crâ traversent le Zaap.',1,5,'Bans automatiques suspendus pendant 8 s.','greve',8],
 ['Pelle-Mêle','Supprimer un signalement','Le rapport sur mes mineurs, tu peux le perdre ? J’ai encore une équipe qui arrive.',2,10,'25 % de bots en plus pendant 60 s.','foule',60],
 ['Fuite-De-Kamas','Prévenir de la rafle','Tu me dis quand vous passez ? Que mes gars aient le temps de filer.',3,15,'Les bots se déplacent deux fois plus vite pendant 45 s.','rapide',45],
 ['Anka-Fuite','Revendre les données du support','Je te rachète la liste des joueurs qui nous ont signalés. Entre nous, hein ?',5,25,'La liste part chez le vendeur.'],
 ['Les-Mules-Unies','Débannir une guilde','Tu peux rendre leurs comptes à mes trente cousins ? Ils jouent tous sur le même PC.',4,20,'30 bots reviennent en renfort.']
];
const articlesNoirs=[
 ['double','Double comptabilité',1500,'10 % de chances de doubler les kamas d’un ban.'],
 ['rare','Modération sélective',2700,'Les deux tenues les plus rentables ont deux fois plus de poids au tirage.'],
 ['delit','Délit d’initié',4500,'Risque de contrôle réduit de 20 %, sauf à 100 %.'],
 // Identifiant conservé pour les achats des anciennes sauvegardes.
 ['preuves','Travail au noir',6600,'Chaque 6ᵉ bot banni à la main rapporte automatiquement 3 fois plus de kamas.'],
 ['emploi','Emploi fictif',9000,'+15 % de kamas sur les bans automatiques.'],
 ['blanc','Blanchiment de kamas',13500,'Divise par deux les saisies lors des sanctions.'],
 ['collusion','Collusion organisée',18000,'+25 % sur les prochains pots-de-vin, dans la limite de 120 s de revenus.'],
 ['presse','Presse à scandale',24000,'+20 % de puissance de clic.'],
 ['ferme','Ferme pédagogique',33000,'+20 % de bans automatiques.'],
 ['immunite','Immunité diplomatique',30000,'Annule un contrôle après achat. Une seule utilisation par partie.']
];
const contrats=[
 ['diable','Le Diable porte une coiffe Bouftou','Double les prochaines offres et les points de corruption associés.'],
 ['casier','Casier vierge','Réussis automatiquement ton premier contrôle.'],
 ['association','Association de malfaiteurs','+5 % de fréquence d’apparition par tranche de 10 points.'],
 ['vice','Vice de procédure','Une défense réussie rapporte 15 s de revenus en plus.']
];
const indiceNoir=()=>F().ancienBareme?1:1+Math.min(9,F().n)**2/2;
const tarifNoir=base=>Math.ceil(base*indiceNoir()*(1-.05*og(13)));
const prochainMP=()=>150+random()*60;
function dossier(source={}){
 const c={score:0,pic:0,attente:prochainMP(),minute:60,greve:0,foule:0,rapide:0,compteurNoir:0,vague:0,
 acceptes:0,somme:0,serie:0,record:0,controles:0,reussis:0,classements:0,paye:0,accuse:0,utilise:0,destructions:0,saisieReduite:0,fraction:0};
 for(const k of Object.keys(c))if(Number.isFinite(source[k])&&source[k]>=0)c[k]=source[k];
 c.score=Math.min(100,Math.floor(c.score));c.pic=Math.max(c.score,c.pic);
 c.vague=Math.min(30,Math.floor(c.vague));c.fraction%=10;
 c.achats=articlesNoirs.map(a=>a[0]).filter(id=>Array.isArray(source.achats)&&source.achats.includes(id));
 c.depenseNoir=Number.isFinite(source.depenseNoir)&&source.depenseNoir>=0?source.depenseNoir:articlesNoirs.reduce((total,[cle,,prix])=>total+(c.achats.includes(cle)?prix/3:0),0);
 // Un délai en cours atteste au moins une utilisation dans une ancienne partie.
 if(source.delai>0&&c.achats.includes('preuves'))c.destructions=Math.max(1,c.destructions);
 c.compteurNoir=Math.floor(c.compteurNoir)%6;
 c.pacte=contrats.find(a=>a[0]===source.pacte)?.[0]||'';
 c.second=contrats.find(a=>a[0]===source.second&&a[0]!==c.pacte)?.[0]||'';
 c.controle=source.controle===true&&!source.verdictRendu;
 const o=source.offre;
 if(o&&Number.isInteger(o.id)&&dessous[o.id]&&Number.isFinite(o.gain)&&o.gain>0&&[1,2].includes(o.mult))
 c.offre={id:o.id,gain:o.gain,mult:o.mult};
 return c
}
const fiche=()=>st.corruption??=dossier();
const gradesActuels=grades.map(([nom,,r],i)=>[nom,[1,1.08,1.15,1.22,1.35,1.35][i],r]);
const grilleModo=()=>F().ancienBareme?grades:gradesActuels;
const grade=()=>grilleModo()[Math.floor(fiche().score/20)];
const noir=id=>fiche().score>=40&&fiche().achats.includes(id);
const risque=()=>grade()[2]*(fiche().score<100?1-.05*og(12):1)*(noir('delit')&&fiche().score<100?.8:1);
const flux=()=> (fiche().foule?1.25:1)*(signeAvec('association')?1+.05*Math.floor(fiche().score/10):1);
// Une seconde de production hors suspensions, tickets, événements et anomalies.
const revenuRegulier=()=>roundKamas(primeAuto(passive(true),true)+primeClic(moyenneClic(true),{weight:40,rate:1},true));
const forceBrute=(stable=false)=>(!stable&&st.tickets?.effet==='clic'?2:1)*(1+(valeur('clic',1)+valeur('ip')-1)*(!stable&&evenement?.id==='tempo'?3:1));
const power=(stable=false)=>Math.max(1,forceBrute(stable)*modMonde(1)*(1+puissanceOG[og(0)]/100)*(!stable&&incident(0)?2:1)*(noir('presse')?1.2:1)*(fiche().score<20?1.1:1));
const moyenneClic=(stable=false)=>roundKamas((Math.round(power(stable)*50)/50*(1+valeur('ultime')/100)+valeur('tot')/10)*(1+.05*og(1))*(1+.06*og(4)));
const moyenneSerie=()=>roundKamas(moyenneClic()*(1+serie*valeur('aimant')/100));
const fortune=(k,stable=false)=>roundKamas(k*modMonde(3)*(1+.1*og(10))*(!stable&&incident(5)?2:1)*grade()[1]*(1+valeur('rubis')/100));
const primeAuto=(n,stable=false)=>fortune((1+.15*og(9))*(noir('emploi')?1.15:1)*(!stable&&st.tickets?.effet==='passif'?2:1)*n*valeur('forum',1)*(1+valeur('annonce')/100),stable);
function primeClic(count,outfit,stable=false){
 const rare=outfit.weight<=10?valeur('perco'):0;
 return fortune((1+.15*og(3))*(count*(outfit.rate*(1+valeur('saisie')/100)+rare)+valeur('spam')+valeur('nerf')*(st.zone+1)),stable)
}
const facteurAuto=(stable=false)=>!stable&&(fiche().greve||F().suspension||incident(6)||st.tickets?.effet==='greve')?0:modMonde(2)*(1+puissanceOG[og(5)]/100)*(!stable&&incident(1)?.5:1)*(noir('ferme')?1.2:1);
const passive=(stable=false)=>etapeServices()>=70?0:productionAuto(stable)*facteurAuto(stable);
// La protection dépend en partie des renforts et du renouvellement des cibles.
const partProtection=35/100;
function protectionAuto(base=valeur('securite',1)){
 if(F().ancienBareme)return base;
 const parc=(valeur('moteur')/50+valeur('affluence')/25+valeur('faille')/50+valeur('semelles')/40)/4;
 // Les renforts ajoutent leur propre bonus, même sans rang de Protection.
 return 1+(base-1)*(1-partProtection)+7*partProtection*Math.min(1,parc)**3
}
const productionAuto=(stable=false)=>!stable&&st.tickets?.effet==='greve'?0:(stable?0:st.tickets?.bonus||0)+(!stable&&evenement?.id==='tempo'?3:1)*(valeur('brigade')+valeur('support')+valeur('mardi')+valeur('guilde')*(st.zone+1))*protectionAuto()*(1+valeur('oeuf')/100);
// Ces crédits augmentent les bans, sans appliquer une seconde fois le bonus aux kamas.
function bansSerie(base,crans,copie){
 const extra=st.resteSerie+base*(crans*valeur('aimant')+(copie?50:0));
 st.resteSerie=extra%100;
 return base+Math.floor(extra/100)
}
function conditionAchat(i){
 if(etapeServices()>=60)return 'Améliorations fermées pour liquidation.';
 return ['securite','oeuf','annonce','forum'].includes(familles[i].id)&&!productionAuto(true)?'Achète d’abord une source de bans automatiques, comme Délation ou Le Support.':''
}
const incidents=[
 ['rush',20,'Le serveur vient d’ouvrir','Apparitions ×10, dans la limite des places disponibles.'],
 ['gel',8,'Maintenance prolongée','Les bots sont figés. À toi de jouer !'],
 ['double',12,'Double XP, double problème','Chaque original banni laisse deux copies.'],
 ['bourse',20,'La Bourse aux Kamas s’effondre','90 % de ×0,1 à ×1, 9 % à ×5 et 1 % à ×10.'],
 ['huit',15,'Multicompte autorisé','Les bots débarquent par huit.'],
 ['anciens',20,'Le retour des anciens','Les bots marqués ↶ viennent des anciennes zones.'],
 ['fuite',3,'Un modérateur est connecté !','Tous aux sorties ! Bannis-les avant leur départ.'],
 ['cadeau',20,'Compensation exceptionnelle','Clique sur les compensatons pour doubler la prime.'],
 ['tempo',25,'Temporis','Bonus de bans par clic et bans automatiques ×3.'],
 ['or',20,'Faille de duplication','Prime dorée ×5. Une copie toutes les 2 s, huit bots maximum.']
];
// Compteurs numériques repris par l’import des parties, y compris les records.
const compteursFlash=Object.fromEntries(incidents.flatMap(([id])=>[['cumul_'+id,0],['record_'+id,0]]));
const volumesInitiaux={volumeMusique:20,volumeBruitages:30};
const fresh=()=>({...compteursFlash,succesValides:[],total:0,cash:0,achatsVersion:2,resteClic:0,resteSerie:0,levels:familles.map(()=>0),zone:0,ban:0,boss:0,best:0,auto:0,lifetime:0,seen:territoires.map((_,i)=>!i),carteVersion:versionCarte,accesAnciens:[],avanceTerritoires:0,...volumesInitiaux,mute:false,musiqueCoupee:false});
// Fusion des serveurs. Seuil local indépendant des seuils de voyage.
const finSonges=50;
// Les seuils de cibles et les dépenses du Shop sont cumulatifs. Le meilleur
// bonus remplace le précédent. Les achats ne sont jamais facturés une seconde fois.
const etagesSonges=[
 {nom:'Sommeil léger',cible:finSonges,bonus:0,cout:0,info:'Chaque bot banni à la main compte une fois.'},
 {nom:'Rêve en double',cible:100,bonus:10,cout:100,gen:6,info:'Certains bots laissent deux copies.'},
 {nom:'Sous VPN',cible:200,bonus:25,cout:220,gen:2,info:'Des bots changent de place au premier coup.'},
 {nom:'Garde rapprochée',cible:350,bonus:45,cout:425,gen:4,info:'Les voisins protègent les bots syndiqués.'},
 {nom:'Panne d’oreiller',cible:500,bonus:70,cout:650,gen:9,info:'Les administrateurs coupent les bans auto pendant 5 s.'},
 {nom:'Nuit blanche',cible:750,bonus:105,cout:900,gen:5,info:'Des fuyards accélèrent. Deux anomalies peuvent se cumuler.'},
 {nom:'Réveil brutal',cible:1000,bonus:150,cout:1350,gen:7,info:'Les avocats exigent deux coups. Les anomalies vont par deux.'}
];
function nbEtagesSonges(f=F()){
 let nb=1;
 while(nb<etagesSonges.length&&f.depense>=etagesSonges[nb].cout)nb++;
 return nb
}
function plafondSonges(f=F()){
 return etagesSonges[nbEtagesSonges(f)-1].cible
}
function validesSonges(f=F()){
 const max=nbEtagesSonges(f);
 let nb=0;
 while(nb<max&&f.songes>=etagesSonges[nb].cible)nb++;
 return nb
}
const primeEtage=(i,f=F())=>f.ancienBareme&&i===5?100:etagesSonges[i]?.bonus||0;
function bonusSonges(f=F()){
 if(f.n>=9)return Math.min(30,Math.floor(Math.max(0,f.songes-cibleSonges())/10));
 return Math.max(f.primeSongesAncienne||0,primeEtage(validesSonges(f)-1,f))
}
function etageActif(){
 if(st.zone!==19||F().n>=9)return 0;
 const nb=validesSonges();
 return nb<nbEtagesSonges()?nb+1:0
}
// Une cible par ban manuel réussi, sans bonus de puissance ni bans automatiques.
// L'objectif est estimé jusqu'au premier voyage aux Songes, puis enregistré.
function cibleSonges(){
 const f=F();
 return f.n===9?(f.cibleFinale||Math.max(10,Math.ceil(st.ban/10))):finSonges
}
// Les fermetures suivent la liquidation même en revenant dans une autre zone.
// Le décor, la musique et la rencontre finale restent réservés aux Songes.
function etapeFinale(){return st.zone===19?etapeServices():0}
function etapeServices(){
 if(F().n!==9)return 0;
 const faits=F().songes,cible=cibleSonges();
 // Une sauvegarde qui avait déjà terminé les Songes conserve la confirmation.
 if(faits>=cible)return 0;
 // La rencontre est réservée à l'unique cible restante, même au-delà de 100 bans.
 return faits===cible-1?99:Math.min(98,Math.floor(100*faits/cible))
}

const etatsStudio=['Tout va très bien','Restructuration interne','Départ des stagiaires','Réduction des effectifs','Fermeture du service qualité','Le support passe sous IA','Vente des locaux','Suppression des pauses café','Tot revend sa chaise','Redressement judiciaire','Liquidation judiciaire'];
const innovations=['','Ankama Shop et choix du serveur','Anomalies de serveur','Défis de serveur','Nouvelles anomalies','Deux pactes de corruption','Deux articles au marché noir','Anomalies catastrophiques','Nouveaux articles au Shop','Deux anomalies simultanées','Fin de la campagne'];
const mondes=[
 ['Draconiros',1.4,.85,1,1],['Imagiro',.9,1,1.3,1],
 ['Orukam',.85,1.3,1,1],['Tylezia',1.2,1,.9,1.3],['Hell Mina',1,.9,1.3,1.25],
 ['Tal Kasha',1,1.25,.9,1],['Ombre',1.45,.8,1.1,1],['Dakal',1,1.1,1.15,.85],
 ['Mikhal',1.15,1.15,.9,1],['Rafal',1.2,.95,1,1.45],['Kourial',.85,1.15,1.2,1],
 ['Salar',1.25,1,1.1,.8],['Brial',1,.8,1.4,1]
];
// L’ordre des serveurs est enregistré dans les sauvegardes. 0 = clic, 1 = kamas, 2 = auto.
const profilMonde=[0,1,2,0,1,2,0,1,2,0,2,0,1];
const regles=(i,carte=false)=>mondes[i].slice(1).map((v,j)=>v===1?'':'<span class="'+(v>1?'plus':'moins')+'">'+['Clic','Bans auto','Kamas des bans','Apparitions'][j]+(carte?'<strong>':' ')+(v>1?'+':'')+Math.round(100*v-100)+' %'+(carte?'</strong>':'')+'</span>').join(' ');
const rayonsOG=['Modération excessive','Intelligence artificielle','Direction financière'];
// Pour le clic et l'automatisation, les deux premiers rangs accélèrent déjà les premières fusions.
const puissanceOG=[0,25,50,65,80,95];
// Prix du prochain rang (n = nombre de rangs déjà possédés).
// Les achats antérieurs gardent leur montant dans f.depense pour les Songes.
const tarifsPuissanceOG=[20,30,45,60,80];
const supplementsOG=[0,4,8,12,20];
function prixRangOG(i,n){
 if(n>=5)return Infinity;
 if(i===14)return 20+5*n;
 if(i===0||i===5)return tarifsPuissanceOG[n];
 return 20+5*(i%5)+supplementsOG[n]
}
const verrouOG=(i,fusions)=>i%5===4&&fusions<8;
const produits=[
 ['Présomption de culpabilité','Puissance du clic',puissanceOG],
 ['Ban familial','+5 % de chance de doubler un ban manuel'],
 ['Victime collatérale','+5 % de chance de bannir un voisin pour 50 % de la puissance du clic'],
 ['Justice expéditive','+15 % de kamas au clic'],
 ['Erreur judiciaire','+3 % de chance de tripler un ban manuel'],
 ['ChatGPT bénévole','Bans automatiques',puissanceOG],
 ['Maintenance écourtée','+10 % de fréquence d’apparition'],
 ['Support délocalisé','+15 % de vitesse de traitement entre les tickets'],
 ['Infrastructure en carton','+2 bots par carte'],
 ['Script contre script','+15 % de kamas sur les bans automatiques'],
 ['Partenaire officiel','+10 % de kamas sur les bans'],
 ['Conflit d’intérêts','+20 % sur les pots-de-vin'],
 ['Dossier égaré','−5 % de risque de contrôle sous 100 %'],
 ['Délit d’initié','−5 % sur les prix du marché noir'],
 ['Actionnaire majoritaire','+10 % d’Ogrines à la fusion']
];
const anomalies=[
 ['Week-end double XP','Puissance du clic doublée'],
 ['Vague de licenciements','Bans automatiques divisés par deux'],
 ['Maintenance exceptionnelle','Déplacements ralentis de 70 %'],
 ['Faille de duplication','Une chance sur trois de créer deux copies'],
 ['Migration gratuite','Huit places de plus sur la carte'],
 ['Inflation galopante','Kamas des bans doublés'],
 ['Le stagiaire a débranché la prise','Bans automatiques suspendus'],
 ['Ruée vers le Zaap','Vitesse et fréquence d’apparition doublées']
];
const generations=['','Multicompte · peut laisser deux copies','VPN · change de position au premier coup','Récidiviste · revient une fois','Syndiqué · protégé par un voisin proche','Fuyard · accélère sous le curseur','Reproducteur · laisse deux copies','Avocat · exige deux frappes','Influenceur · attire trois renforts','Administrateur · suspend les bans auto 5 s, puis immunité de 15 s'];
const cumulsModeration=['acceptes','somme','reussis','destructions','depenseNoir'];
function migrationFusion(s,importee=true){
 const x=s?.fusion||{}, f={};
 const entier=(n,max=Number.MAX_SAFE_INTEGER)=>Number.isFinite(n)?Math.min(max,Math.max(0,Math.floor(n))):0;
 for(const k of ['og','depense','debutDepense','songes','tickets','totalTickets','controles','defis','incidents','special','propre','corrompu','bis','gratuit','duo','jouees','bansAuto'])f[k]=entier(x[k]);
 for(const k of ['temps','revenus','suspension'])f[k]=Number.isFinite(x[k])&&x[k]>0?x[k]:0;
 // Le premier catalogue utilisait les positions 1 à 13 pour les serveurs conservés.
 const decalage=x.versionMondes===2?0:1;
 f.clics=entier(x.clics);
 f.premier=x.premier?premierDuZaap(x.premier):null;
 f.epilogue=x.epilogue===true&&x.n===10&&!x.reprise;
 f.historiqueModo=Object.fromEntries(cumulsModeration.map(id=>[id,entier(x.historiqueModo?.[id])]));
 f.versionMondes=2;
 f.n=entier(x.n,10);
 f.ancienBareme=x.ancienBareme===true||(importee&&x.ancienBareme==null&&!!(f.n||s.total||s.ban||s.levels?.some(Boolean)));
 f.bonsTickets=Math.min(f.tickets,entier(x.bonsTickets));
 f.derniersTickets=entier(x.derniersTickets,63);
 f.meilleursTickets=Math.min(f.bonsTickets,entier(x.meilleursTickets,6));
 f.recordEtage=entier(x.recordEtage,7);
 if(f.n===10&&Array.isArray(x.bilan)&&x.bilan.length===14&&x.bilan.every(v=>Number.isFinite(v)&&v>=0))f.bilan=x.bilan.slice();
 // Un objectif déjà entamé dans la version à 50 cibles ne doit pas reculer.
 f.cibleFinale=f.n===9?(entier(x.cibleFinale)>=10?entier(x.cibleFinale):f.songes?finSonges:0):0;
 const actif=Number.isInteger(x.monde)?x.monde-decalage:-1;
 // Si le serveur a disparu, garder le même type de défi.
 f.monde=!f.n?-1:mondes[actif]?actif:decalage&&x.monde===0?2:decalage&&x.monde===14?1:0;
 f.rangs=produits.map((_,i)=>entier(x.rangs?.[i],5));
 f.finis=mondes.map((_,i)=>entier(x.finis?.[i+decalage]));
 f.offres=Array.isArray(x.offres)?[...new Set(x.offres.filter(Number.isInteger).map(i=>i-decalage).filter(i=>mondes[i]))].slice(0,3):[];
 f.actifs=anomalies.map((_,i)=>Number.isFinite(x.actifs?.[i])?Math.min(30,Math.max(0,x.actifs[i])):0);
 f.prochaine=Number.isFinite(x.prochaine)?Math.max(0,x.prochaine):120;
 f.immuniteAdmin=Number.isFinite(x.immuniteAdmin)?Math.max(0,Math.min(15,x.immuniteAdmin)):0;
 // Une ancienne partie conserve son défi en cours jusqu’au prochain changement de serveur.
 f.defiHistorique=x.defiHistorique===true||(x.defiHistorique==null&&f.n>=3);
 f.reprise=x.reprise===true;
 // Un ancien compteur pouvait dépasser 50 même sans achats. Conserver sa
 // prime une fois, sans la cumuler avec les étages ni créditer des bans futurs.
 if(f.n<9){
  f.primeSongesAncienne=x.primeSongesAncienne==null?
   Math.min(30,Math.floor(Math.max(0,f.songes-finSonges)/10)):entier(x.primeSongesAncienne,30);
  f.songes=Math.min(f.songes,plafondSonges(f));f.recordEtage=Math.max(f.recordEtage,validesSonges(f))
 }else f.primeSongesAncienne=0;
 return f
}
const F=()=>st.fusion??=migrationFusion(st,false),og=i=>F().rangs[i],modMonde=j=>mondes[F().monde]?.[j]??1,incident=i=>F().actifs[i]>0;
const signeAvec=id=>fiche().pacte===id||fiche().second===id;
const pretFusion=()=>F().songes>=cibleSonges();
function tirerMondes(){
 const f=F(),liste=mondes.map((_,i)=>i);
 // Compléter sans modifier les choix déjà tirés, y compris les anciennes sauvegardes.
 while(f.offres.length<3){
  const libres=liste.filter(i=>!f.offres.includes(i));
  const profils=libres.filter(i=>!f.offres.some(j=>profilMonde[j]===profilMonde[i]));
  const choix=profils.length?profils:libres;
  const inedit=i=>i!==f.monde&&!f.finis[i];
  const nouveaux=f.n===10&&!f.offres.some(inedit)?choix.filter(inedit):[];
  const lot=nouveaux.length?nouveaux:choix;
  f.offres.push(lot[Math.floor(random()*lot.length)])
 }
 return f.offres
}
function defiServeur(monde){
 const f=F();
 if(monde==null&&f.defiHistorique)return [['Bans manuels',st.ban,250],['Tickets traités',f.tickets,3],['Bans automatiques',st.auto,1000]][(f.monde+1)%3];
 const type=profilMonde[monde??f.monde];
 const normal=[['Cibles bannies à la main',st.ban,400],['Tickets traités',f.tickets,5],['Bans automatiques',st.auto,300000]][type]||['',0,1];
 if(monde==null&&f.ancienBareme)return normal;
 const expert=[['Cibles bannies à la main',st.ban,1700],['Tickets positifs',f.bonsTickets,18],['Bans automatiques',st.auto,1250000]][type]||normal;
 return [...expert,...normal]
}
function noterTicket(f,positif){
 if(positif)f.bonsTickets++;
 f.derniersTickets=((f.derniersTickets<<1)|Number(positif))&63;
 let n=0;
 for(let bits=f.derniersTickets;bits;bits&=bits-1)n++;
 f.meilleursTickets=Math.max(f.meilleursTickets,n)
}
function primesFusion(){
 const f=F(),c=fiche(),[,a,b,,n,seuil]=defiServeur();
 if(f.ancienBareme)return [['Campagne terminée',100],['Aucun pot-de-vin',!c.pic?25:0],['Pic de corruption à 100 %',c.pic===100?25:0],['6 tickets traités',f.tickets>=6?10:0],['1 contrôle réussi',c.reussis>=1?15:0],['Défi du serveur',f.n>=3&&a>=b?30:0],[f.n<9?'Étages des Songes':'Songes supplémentaires',bonusSonges(f)]]
 const support=(f.tickets>=6?6:0)+(f.meilleursTickets>=4?4:0);
 const defi=f.n>=3&&n>=seuil?(a>=b?30:25):0;
 return [['Campagne terminée',100],['Aucun pot-de-vin',!c.pic?25:0],['Pic de corruption à 100 %',c.pic===100?20:0],
  ['Support · '+f.bonsTickets+' positifs sur '+f.tickets,support],['Contrôle réussi hors Casier',c.reussis>c.classements?10:0],
  [defi===30?'Défi expert':'Défi du serveur',defi],[f.n<9?'Étages des Songes':'Songes supplémentaires',bonusSonges(f)]]
}
const montantFusion=()=>Math.round(primesFusion().reduce((s,v)=>s+v[1],0)*(1+.1*og(14)));
const fusionDebloquee=()=>F().n>0||st.seen[19]||accessible(19,st);
const rayonsFermes=(n=etapeServices())=>n>=50?3:n>=40?2:n>=30?1:0;
function releveCampagne(){
 const f=F(),c=fiche(),succes=achievements().filter(a=>a.ready||a.done);
 return [st.lifetime,f.bansAuto+st.auto,f.clics+st.ban,f.temps,f.revenus,f.depense,f.totalTickets,
  f.controles+c.controles,f.historiqueModo.acceptes+c.acceptes,f.defis,succes.length,catalogueSucces.length,
  succes.reduce((s,a)=>s+a.pts,0),f.og]
}
function progressionSonges(){
 const f=F();
 if(st.zone!==19||f.n===10&&!f.reprise)return;
 if(f.n>=9){
  if(++f.songes===cibleSonges()&&f.n!==9){toast('Songes terminés · Fusion disponible');chime();checkUI=-1}
  return
 }
 const niveau=etageActif();
 if(!niveau)return;
 const palier=etagesSonges[niveau-1];
 if(++f.songes!==palier.cible)return;
 return niveau
}
function anomaliesSonges(){
 // Sur ces deux étages, les vagues commencent par une paire compatible.
 const f=F();
 f.actifs.fill(0);
 f.actifs[3]=30;f.actifs[7]=30;
 f.prochaine=120
}
function succesFusion(){
 const ajouter=(id,nom,but,n,fn)=>ajouterSucces('fusion_'+id,10,10,nom,but,n,'affluence',s=>fn(s.fusion||migrationFusion(s)));
 etatsStudio.slice(1).forEach((_,i)=>ajouter(i,['On prend les mêmes','Deux salles, un serveur','Et on recommence','Quatre à la suite','Économies d’échelle','Bail à céder','Pause café annulée','Plan social','Plus qu’une chaise','France Travail'][i],'Effectuer '+(i+1)+' fusion'+(i?'s':'')+'.',i+1,f=>f.n));
 mondes.forEach(([nom],i)=>ajouter('monde'+(i+1),['Monocompte, promis','Imagine un peu','Orukam et des poussières','Le Tylezia est servi','Enfer et contre tous','Tal ou tard','À l’ombre','Dakal ou double','Mikhal en demeure','En Rafal','Kourial indésirable','Salar minimum','Brial de génie'][i],'Terminer une partie sur '+nom+'.',1,f=>f.finis[i]));
 for(const [id,n,nom,but] of [
 ['bis',1,'Encore toi ?','Rechoisir son serveur actuel.'],['depense',1,'Client fidèle','Acheter un rang permanent.'],['depense',500,'La boutique avant le contenu','Dépenser 500 Ogrines.'],['gratuit',1,'Free-to-play','Terminer une partie après la première fusion sans dépenser d’Ogrines pendant cette partie.'],['propre',1,'Le dernier des honnêtes','Fusionner sans corruption pendant toute la partie.'],['corrompu',1,'Vice de procédure','Fusionner après avoir atteint 100 % de corruption.'],['defis',1,'Contrat rempli','Réussir un défi expert à la fusion.'],['defis',5,'Objectifs annuels','Réussir cinq défis experts à la fusion.'],['incidents',1,'Incident isolé','Survivre à une anomalie.'],['incidents',50,'Ça fonctionne chez moi','Survivre à 50 anomalies.'],['special',50,'Nouvelle génération','Bannir 50 bots spéciaux.'],['special',500,'Fin du progrès','Bannir 500 bots spéciaux.'],['duo',1,'Tout était prévu','Fusionner pendant deux anomalies.']
 ])ajouter(id+n,nom,but,n,f=>f[id]);
 for(const [n,nom] of [[4,'Quatre heures du matin'],[6,'Nuit blanche, compte rouge'],[7,'Le réveil a sonné']])
  ajouter('songe'+n,nom,'Terminer l’étage '+n+' des Songes infinis.',n,f=>f.recordEtage||0);
 ajouter('tour','Tourisme interserveur','Terminer cinq serveurs différents.',5,f=>f.finis.filter(Boolean).length);
 ajouter('max','Baleine échouée','Acheter les cinq rangs d’un article permanent.',5,f=>Math.max(...f.rangs))
}
const sectionsSucces=['Tous','Bannissements','Améliorations','Territoires','À la main','Automatisation','Kamas','Événements','Corruption','Marché noir','Fusions'];
const iconesSections=['award','hammer','moderation','map','pointer','moteur','money','ultimes','demon','money','affluence','clic'];
const tousSucces=sectionsSucces.length;
// Chaque identifiant reste indépendant du titre et de l’ordre des catégories.
const catalogueSucces=[];
succesFusion();
function ajouterSucces(id,cat,pts,nom,but,max,icone,mesure){
 catalogueSucces.push({id,cat,pts,nom,but,max,icone,mesure})
}
function serieSucces(cat,mesure,objectif,paliers){
 for(const [id,max,pts,nom,icone] of paliers)
  ajouterSucces(id,cat,pts,nom,objectif(nums.format(max)),max,icone||iconesSections[cat],mesure)
}
serieSucces(1,s=>s.lifetime,n=>'Cumuler '+n+' bannissements, manuels ou automatiques.',[
 ['ban12',12,5,'Le Monde des Douze en moins','ultimes'],
 ['ban42',42,5,'La réponse est toujours ban','info'],
 ['silence',100,10,'Silence au Zaap','chat'],
 ['ban200',200,10,'Niveau 200, compte perdu','ultime'],
 ['ban500',500,10,'Un demi-milicien','moderation'],
 ['millier',1001,20,'Mille et un comptes','brigade'],
 ['ban2500',2500,15,'Le Banquet des bannis','guilde'],
 ['usine',10000,30,'Travail à la chaîne','moteur'],
 ['ban42000',42000,20,'La pelle du ban','saisie'],
 ['ban100000',100000,25,'Cent mille lieues sous les mers de Sufokia','perco'],
 ['ban250000',250000,30,'Un quart de million, trois vrais joueurs','communaute'],
 ['ban500000',500000,35,'Demi-million, double authentification','affluence'],
 ['ban1000000',1000000,40,'Qui veut bannir des millions ?','money'],
 ['ban2000000',2000000,50,'Ils étaient deux millions et demi hier','demon'],
 ['ban5000000',5000000,50,'Cinq millions de faux amis','hammer'],
 ['ban10000000',10000000,60,'Dix millions de petits frères','demon'],
 ['ban15000000',15000000,75,'Le dernier ferme le Zaap','affluence']
]);
serieSucces(4,s=>(s.fusion?.clics||0)+s.ban,n=>n==='1'?'Réussir un clic sur un bot.':'Réussir '+n+' clics sur des bots, tous serveurs confondus.',[
 ['premier',1,5,'Premier avertissement','hammer'],
 ['panique',10,10,'Clic de panique'],
 ['fer',50,20,'Main de fer','moderation'],
 ['clic100',100,10,'Cent doigts ni loi'],
 ['clic200',200,10,'La souris de l’Apocalypse','demon'],
 ['clic404',404,15,'Bot introuvable','ip'],
 ['clic750',750,15,'Le doigt dans l’engrenage','moteur'],
 ['clic1000',1000,20,'Le clic, c’est chic'],
 ['clic2000',2000,25,'Phalange ou démon ?','demon'],
 ['clic5000',5000,30,'Le poignet de l’Eniripsa','support'],
 ['clic10000',10000,50,'La revanche du canal carpien','hammer']
]);
serieSucces(5,s=>(s.fusion?.bansAuto||0)+s.auto,n=>n==='1'?'Bannir un bot automatiquement.':'Bannir automatiquement '+n+' bots, tous serveurs confondus.',[
 ['auto1',1,5,'C’est pas moi, c’est lui','brigade'],
 ['delegue',25,10,'Je délègue','support'],
 ['auto100',100,10,'Sans les mains, avec les bans'],
 ['auto500',500,15,'Mon bot est plus fort que ton bot','technique'],
 ['auto2000',2000,15,'Pause kafé, reprise jamais','clock'],
 ['auto10000',10000,20,'Bot contre bot, dent pour dent','oeuf'],
 ['auto50000',50000,25,'L’Arakne au plafond, les pieds sur le bureau','semelles'],
 ['auto100000',100000,30,'J’ai signé pour un métier de récolte','bail'],
 ['auto500000',500000,35,'Le chômage, c’est automatique','support'],
 ['auto1000000',1000000,50,'Le dernier bot, c’était moi','demon']
]);
// Les prix sont ceux des rangs possédés. Un achat ne fait pas perdre un palier de gains.
// Une seule grille cumulée par partie et tarif, y compris les rangs aux anciens prix.
const grillesSucces=new WeakMap();
function coutsPartie(){
 const indice=indiceTarif(),cache=grillesSucces.get(st);
 if(cache?.indice===indice)return cache.couts;
 const couts=achats.map(ligne=>{
  const prix=[0];
  for(const p of ligne)prix.push(prix[prix.length-1]+p.prix);
  return prix
 });
 grillesSucces.set(st,{indice,couts});
 return couts
}
serieSucces(6,(s,c)=>s.cash+c.depenses,n=>'Accumuler '+n+' kamas, achats compris.',[
 ['or100',100,5,'Cent kamas et ça repart'],
 ['or1000',1000,10,'Kama va bien ?','clic'],
 ['or10000',10000,15,'Énu pour être heureux','rubis'],
 ['or100000',100000,25,'Le blé ne fait pas le Paysan','bail'],
 ['or1000000',1000000,40,'Un million de bonnes raisons de changer de serveur','saisie']
]);
serieSucces(6,(s,c)=>c.depenses,n=>'Investir '+n+' kamas dans les améliorations.',[
 ['frais50',50,5,'Les frais du prince d’Allister','ultimes'],
 ['frais500',500,10,'À découvert de Cania','map'],
 ['frais5000',5000,15,'La bourse ou l’avis de ban','money'],
 ['frais50000',50000,20,'Mon banquier est un Énutrof','rubis'],
 ['frais1000000',1000000,40,'J’avais un million de bonnes raisons','saisie']
]);
const escalesSucces={
 mines:['Mine de rien','technique'],champs:['Fauché comme les blés','bail'],
 foret:['Bûcheron à plein bouleau','hammer'],calanques:['Un Goujon peut en cacher un autre','traque'],
 tainela:['La laine de la discorde','pano'],bonta:['Hôtel de ventes à la sauvette','money'],
 cania:['On ne chasse pas deux trésors à la fois','map'],koli:['Koli suspect','moderation'],
 croca:['Le Tour du monde en 80 comptes','oeuf',20],hakam:['Hakam même, c’est haut !','semelles'],
 frigost:['Gel des comptes','gel',20],nowel:['Mon beau sapin, roi des bots','cadeau'],
 korriandre:['Des spores et des reproches','spores'],harebourg:['Le Comte est bon','clock'],
 enutrosor:['Nidas de poule','oeuf'],srambad:['Sramène ta fraise','demon'],
 xelorium:['Il sera une fois','clock'],abysses:['Le Grand Bleu est en maintenance','technique'],
 songes:['Même en dormant','rubis',30]
};
territoires.forEach((t,i)=>{
 if(!i)return;
 const [nom,icone,pts]=escalesSucces[t.id];
 ajouterSucces(t.id,3,pts||5*Math.ceil(i/4),nom,'Patrouiller dans le territoire « '+t.nom+' ».',1,icone,s=>Number(!!s.seen[i]))
});
serieSucces(3,(s,c)=>c.visites,n=>'Visiter '+n+' territoires différents.',[
 ['depart',2,5,'Le Zaap et après ?','pin'],['cinq',5,10,'Patrouille itinérante'],
 ['quinze',15,25,'Les semelles de la fortune','semelles'],['tour',20,50,'Le tour du serveur','ultimes']
]);
ajouterSucces('cgu',2,5,'Lu et approuvé','Acheter « Lire les CGU » une fois.',1,'clic',s=>Number(!!(s.levels[0]||s.cguLues)));
ajouterSucces('expert',2,10,'En petits caractères','Atteindre le rang V de « Lire les CGU ».',5,'clic',s=>s.levels[0]);
serieSucces(2,(s,c)=>c.rangs,n=>'Acheter '+n+' rangs d’amélioration au total.',[
 ['equipe',20,20,'Service renforcé','communaute'],['rang50',50,15,'Rang pour rang, dent pour dent','clic'],
 ['rang100',100,20,'Cent rangs, sans rancune','brigade'],['rang250',250,25,'Rang d’honneur','forum'],
 ['rang400',400,35,'Les quatre cents coûts','money'],['rang600',600,50,'Vous n’avez plus rien à acheter. Courage.','ultimes']
]);
const titresMax={
 clic:'Douze jurés en colère',brigade:'Balance ton Crâ',support:'Votre ticket a été fermé sans réponse',
 securite:'Veuillez prouver que vous êtes un bot',pano:'La cape ne fait pas le moine',moteur:'Un patch dans la mare',
 affluence:'Serveur complet, deux joueurs en ligne',forum:'Sujet clos pour cause de débat',saisie:'Le crime paie. Moi aussi.',
 faille:'Les Crâ se ramassent à la pelle',semelles:'Jamais deux sans Crâ',bail:'Le Piou aux œufs d’or',
 aimant:'Le banneur banni',ip:'Toute la famille y passe',mardi:'À mardi si tout va bien',
 spam:'Le canal a pris l’eau',guilde:'À vos marques, prêts, AvA !',perco:'À cheval sur le règlement',
 ultime:'Fin de tâche, début des ennuis',oeuf:'On ne fait pas d’omelette sans casser des Dofus',
 rubis:'Coffre à durée indéterminée',tot:'Mieux vaut ToT que jamais',annonce:'Nous reviendrons vers vous prochainement',
 nerf:'Le temps d’un Temporis'
};
familles.forEach((f,i)=>{
 const ligne=achats[i];
 ajouterSucces('max_'+f.id,2,25,titresMax[f.id],'Atteindre le rang V de « '+ligne[ligne.length-1].nom+' » dans la branche « '+ligne[0].nom+' ».',ligne.length,f.icone||f.id,s=>s.levels[i])
});
// Objectif cumulé, puis meilleur score sur une seule apparition.
const defisFlash={
 rush:[40,15,'Premier arrivé, premier banni','La file est déjà pleine','Bannir manuellement # bots','hammer'],
 gel:[20,7,'Ça ne répond plus','Décongélation interdite','Bannir manuellement # bots figés','moteur'],
 double:[16,5,'Copie pas sur ton voisin','Ctrl + Alt + Défaite','Bannir manuellement # copies','pointer'],
 bourse:[6,2,'Acheter haut, bannir bas','Krach en série','Obtenir # primes de clic à ×5 ou plus','money'],
 huit:[32,8,'Huit comptes, un seul cousin','Les Huit Salopards','Bannir manuellement # bots','moderation'],
 anciens:[12,5,'Retour au Zaap','C’était mieux à bans','Bannir manuellement # anciens bots marqués ↶','map'],
 fuite:[5,2,'Déco sauvage','Pas vu, pas pris ?','Bannir manuellement # bots avant leur fuite','hammer'],
 cadeau:[25,8,'Service après-ban','Encore un rollback, svp','Ramasser # jetons Compensaton','money'],
 tempo:[60,20,'Abonné pour la semaine','Un Temporis en un éclair','Réussir # clics sur des bots','ultimes'],
 or:[12,5,'Tout ce qui brille se ban','La ruée vers le tort','Bannir manuellement # bots dorés','money']
};
for(const [id,,titre] of incidents){
 const [total,record,nom,expert,action,icone]=defisFlash[id];
 for(const [type,max,label,pts] of [['cumul_',total,nom,10],['record_',record,expert,20]]){
  const cle=type+id;
  const but=action.replace('#',max)+' pendant « '+titre+' » '+(type==='cumul_'?'(tous serveurs confondus).':'(en une seule fois).');
  ajouterSucces(cle,7,pts,label,but,max,icone,s=>s[cle]||0)
 }
}
for(const [id,max,nom,but,suffixe=max] of [
 ['acceptes',1,'Intègre ou presque','Accepter un pot-de-vin.'],
 ['acceptes',10,'Sous le manteau','Accepter 10 pots-de-vin, tous serveurs confondus.'],
 ['somme',1000000,'Bénévole particulièrement rémunéré','Encaisser 1 million de kamas en pots-de-vin, tous serveurs confondus.'],
 ['reussis',1,'Circulez, y’a rien à voir','Réussir un contrôle interne.'],
 ['paye',1,'Tous pourris','Payer le contrôleur pour étouffer l’affaire.'],
 ['accuse',1,'Dénonciation calomnieuse','Faire accuser un collègue à ta place.'],
 ['record',20,'Éthique professionnelle','Refuser 20 pots-de-vin de suite, même après une fusion.',50],
 ['pic',100,'Qui contrôle les contrôleurs ?','Atteindre 100 % de corruption.'],
 ['controles',10,'La maison ne fait pas crédit','Subir 10 contrôles internes, tous serveurs confondus.'],
 ['pic',20,'Un doigt dans l’engrenage','Atteindre 20 % de corruption.'],
 ['pic',60,'Le bras long, les poches pleines','Atteindre 60 % de corruption.'],
 ['pic',80,'Modo le jour, baron la nuit','Atteindre 80 % de corruption.'],
 ['record',1,'Garde ta monnaie','Refuser un pot-de-vin et bannir le vendeur.'],
 ['record',10,'Dix fois non','Refuser 10 pots-de-vin de suite.'],
 ['acceptes',25,'Abonné aux enveloppes','Accepter 25 pots-de-vin, tous serveurs confondus.'],
 ['reussis',5,'Même pas convoqué chez le directeur','Réussir 5 contrôles internes, tous serveurs confondus.']
])ajouterSucces('modo_'+id+suffixe,8,10,nom,but,max,'demon',(s,c)=>c.moderation?.[id]);
ajouterSucces('modo_pacte',8,10,'Lu et damné','Signer un pacte de corruption.',1,'demon',s=>Number(!!s.corruption?.pacte));

// Conserver l’identifiant du succès des huit achats pour les parties déjà validées.
for(const [id,max,pts,nom,but,mesure] of [
 ['noir_ouverture',40,5,'Mot de passe ?','Débloquer le marché noir en atteignant 40 % de corruption.',c=>c.pic],
 ['noir_premier',1,5,'Sans ticket de caisse','Acheter un premier avantage au marché noir.',c=>c.achats.length],
 ['noir_moitie',4,10,'Demi-grossiste','Acheter 4 avantages au marché noir.',c=>c.achats.length],
 ['modo_achats8',8,10,'Conflit d’intérêts','Acheter huit avantages du marché noir.',c=>c.achats.length],
 ['noir_depenses',10000,10,'Pas vu, pas déclaré','Dépenser 10 000 kamas au marché noir, tous serveurs confondus.',c=>c.depenseNoir],
 ['noir_preuves',1,10,'Ni vu ni déclaré','Tripler les kamas d’un bot grâce à Travail au noir.',c=>c.destructions],
 ['noir_broyeur',5,20,'Les heures souterraines','Obtenir 5 fois le bonus de Travail au noir, tous serveurs confondus.',c=>c.destructions],
 ['noir_immunite',1,10,'Intouchable, une fois','Faire annuler un contrôle par Immunité diplomatique.',c=>c.utilise],
 ['noir_saisie',1,10,'Lavé à 30 degrés','Réduire une saisie grâce à Blanchiment de kamas.',c=>c.saisieReduite]
])ajouterSucces(id,9,pts,nom,but,max,'money',(s,c)=>c.moderation?mesure(c.moderation):0);
function progresFlash(){
 const id=evenement.id,cle='cumul_'+id,record='record_'+id;
 st[cle]=(st[cle]||0)+1;
 st[record]=Math.max(st[record]||0,++evenement.score)
}
function clicFlash(a,taux){
 if(!evenement)return;
 switch(evenement.id){
  case 'cadeau':return;
  case 'double':if(!a.copie)return;break;
  case 'anciens':if(!a.ancien)return;break;
  case 'or':if(!a.dore)return;break;
  case 'bourse':if(taux<5)return;break
 }
 progresFlash()
}
function achievements(){
 const coutsSucces=coutsPartie();
 const acquis=new Set(Array.isArray(st.succesValides)?st.succesValides:[]);
 const moderation=st.corruption&&{...st.corruption};
 if(moderation){
  moderation.controles+=(st.fusion?.controles||0);
  for(const id of cumulsModeration)moderation[id]+=(st.fusion?.historiqueModo?.[id]||0)
 }
 const contexte={moderation,visites:st.seen.filter(Boolean).length,rangs:st.levels.reduce((a,b)=>a+b,0),
  depenses:st.levels.reduce((total,n,i)=>total+(coutsSucces[i]?.[n]||0),0)};
 return catalogueSucces.map(({id,cat,pts,nom,but,max,icone,mesure})=>{
  const done=acquis.has(id);
  const ancien=(id==='panique'&&st.best>=10)||(id==='fer'&&st.boss>0);
  const n=done||ancien?max:Math.min(mesure(st,contexte)||0,max);
  return {id,cat,pts,nom,but,max,icone,done,n,ready:!done&&n>=max}
 })
}
function cours(){
 if(evenement?.id!=='bourse')return 1;
 const tirage=Math.floor(random()*100);
 return tirage<90?(1+tirage%10)/10:tirage<99?5:10
}
function marche(k,taux=cours()){return roundKamas(k*taux)}
const dossiersSupport=`Bannissement injustifié|Bonjour, je récoltais juste du blé depuis 37 heures. Je fais les pains pour toute la guilde.|La récolte a continué pendant les huit heures où il dit avoir dormi.|prime Le paysan dormait. Sa faucille, elle, travaillait sur commande.|auto Tu fais surveiller les champs de nuit. Le même manège reprend à minuit.|vague Le fournisseur de la guilde a remis toute sa ferme en route.
Guerre des champs|Le gars qui m’a signalé m’a proposé de payer pour avoir le droit de faucher ici.|Son message « 50 000 K ou je te signale » précède la plainte.|erreur Tu viens de donner le monopole du blé au maître chanteur.|taxe Le maître chanteur facture chaque heure de délai. Le support rembourse ses victimes.|merci Le plaignant vendait l’accès à un champ public. Le paysan récupère sa place.
Récolte de nuit|Je travaille de nuit. Entre deux clients je fais un peu d’orge.|Le signalement ne contient qu’une capture prise à 3 h 12.|erreur Son seul crime était de jouer à l’heure où tu dors.|classe Une photo d’un champ ne prouve pas une récolte automatique.|merci Le veilleur te remercie. Il a enfin de quoi finir son pain.
Alibi en béton|J’étais au cinéma, regardez mon billet. J’ai pas pu récolter tout ce chanvre.|Il reconnaît avoir lancé son programme avant la séance.|prime Le programme a fait les heures sup à sa place.|greve La brigade doit visionner le film entier pour vérifier un aveu écrit.|double Il a lancé une deuxième copie pour rattraper la séance de 22 h.
Pain complet|Douze mille pains, c’est pour un mariage. Vous avez jamais nourri une guilde de Iops ?|La commande du traiteur est visible. L’origine du blé reste inconnue.|taxe Le traiteur réclame un audit de chaque facture.|passif Les factures permettent de retrouver les vrais fournisseurs automatisés.|classe Le buffet est bien réel. Les invités ont déjà tout mangé.
Clic de trop|C’est une touche de ma souris. J’appuie une fois et ça refait tout le tour du champ.|La vidéo jointe montre trois tours sans nouvelle intervention.|clic La démonstration servira à former les modérateurs.|classe La vidéo est déjà jointe au dossier. Le second visionnage ne change rien.|recidive Il a partagé son réglage avec ses deux voisins.
Épouvantail|Vous m’avez banni en plein concours d’épouvantails. Je suis le troisième piquet sur la photo.|Le jury confirme sa participation. Aucune céréale récoltée.|erreur Le seul qui ne bougeait pas a perdu par forfait.|erreur Le jury a clos le concours pendant ta vérification. Il faut indemniser le troisième piquet.|merci Il reprend sa place et gagne sans bouger un cil.
Agriculture bio|J’ai acheté ce blé à des paysans. Je suis boulanger, moi.|Des livraisons gratuites relient trente comptes à la boulangerie. Les registres de guilde restent à vérifier.|classe Tu fermes le four. Les livreurs choisissent une autre boulangerie.|passif Le registre révèle un atelier clandestin. La brigade suit les livraisons jusqu’aux champs.|vague Le grenier rouvre. Les trente fournisseurs retournent aux champs.
Partage de connexion|Ma box a lâché à Cania. J’ai fini ma récolte en partage de connexion.|Changement de réseau, même appareil. Une vérification du titulaire est en cours.|erreur Le titulaire vient de confirmer la panne. La récolte était manuelle.|merci Le titulaire confirme la panne et te remercie d’avoir vérifié avant de trancher.|classe La connexion est rétablie. Aucun autre accès suspect.
Faux et usage de faux|Vous me parlez de « faux ». J’en ai acheté une à Astrub et c’est tout.|La plainte vise un vendeur de faux codes. Son pseudo a une lettre de plus.|erreur Tu as sanctionné le paysan à la place du vendeur.|fuite Le vendeur de codes voit passer ta demande et prévient ses complices.|merci Le paysan retrouve sa faux. Le vrai vendeur reste signalé.
Mine de rien|J’attends le fer devant le filon, comme tout le monde. Vous pouvez vérifier.|Un seul signalement. Le mineur répond et change de trajet à chaque passage.|erreur Attendre du fer n’est pas un délit. Le plaignant voulait la place.|classe Tu classes cette querelle de mineurs.|merci Le mineur reprend sa pioche et te remercie.
Erreur de pioche|J’ai testé un truc pour miner pendant les cours. Ça a tourné deux jours au lieu de dix minutes.|Le joueur joint les relevés de sa récolte automatique.|prime Deux jours d’essai, une sanction bien méritée.|taxe Le service comptable passe la journée à recompter deux jours de fer.|rush Son essai gratuit vient de convaincre toute la promo.
Charbon de famille|On est huit frères. Papa nous a tous appelés Fer-Dispo pour pas se tromper.|Serveur monocompte. Un seul joueur reconnaît piloter les huit mineurs.|reseau Le père de famille était aussi les huit enfants.|transfert Tu demandes à entendre les sept autres frères.|huit La famille Fer-Dispo reprend le travail au complet.
Pause déjeuner|J’ai bien arrêté de miner à midi. J’ai même la photo de mon sandwich.|La pioche tourne alors qu’on voit ses deux mains. La vidéo montre deux mineurs superposés.|classe La vidéo ne permet pas de savoir lequel des deux mineurs tu viens de sanctionner.|gel Tu figes la scène. Derrière le sandwich, trois mules en pleine récolte.|recidive Les trois mules profitent de la pause pour reprendre leur récolte.
Filon privé|J’ai signalé un bot. Pourquoi c’est moi qui prends un ban ?|Il propose en privé de retirer ses signalements contre du minerai.|prime Ses plaintes servaient à racketter les autres mineurs.|classe Les échanges sont déjà au dossier. La pile de captures a doublé.|fuite Il prévient ses complices que la modération lit leurs messages.
En profondeur|Je récupère le minerai des copains, ils n’ont jamais assez de pods.|Cinq mineurs automatisés déposent du fer dans son coffre. Plusieurs personnes y ont accès.|classe Le livreur est écarté. Le véritable destinataire garde sa clé.|rafle Le registre du coffre livre les horaires des cinq mineurs. Tu les attrapes à la livraison.|rush Le transporteur reprend sa tournée. La mine se remplit.
Mineur isolé|Je reviens après six mois et je suis banni pour du fer récolté la semaine dernière.|Nouvel appareil. Le propriétaire n’a pas encore récupéré son compte.|erreur Tu pénalises le propriétaire pour les actes du voleur.|merci Tu vérifies l’identité du titulaire et révoques la session du voleur. Le mineur te remercie.|anciens Le voleur avait toujours accès au compte. Il rappelle ses anciennes mules.
Or perdu|Je suivais un Enutrof parce qu’il me montrait le chemin de la mine d’or.|Le guide confirme. Il signale aussi un mineur doré derrière eux.|erreur Tu as banni le client d’une visite guidée.|classe Tu classes le signalement pour déplacement en file.|or Le guide te montre le vrai suspect au fond de la mine.
Service minimum|Je laisse toujours un filon pour les débutants. J’ai même réglé le programme pour ça.|La pièce jointe montre une récolte sans intervention du joueur.|clic La vidéo devient un cas d’école pour les patrouilles.|fuite Ta visite aux débutants donne au réseau le temps de vider la mine.|recidive Il laisse toujours un filon. Ses trois mules prennent le reste.
Pierre qui roule|J’ai récupéré ces diamants en échange d’une coiffe. J’ai le reçu.|Le reçu couvre un diamant. Les 611 autres sont en dépôt et le registre des propriétaires manque.|classe Le dépôt ferme. Les vrais propriétaires restent introuvables.|saisie Le registre relie les 611 diamants à une ferme de bots. La marchandise est saisie.|anciens La mule rouvre son dépôt et rappelle tous ses anciens fournisseurs.
Erreur de canal|Je voulais écrire « bonjour ». Mon clavier a proposé « vends kamas livraison rapide ».|La même faute de frappe apparaît dans 63 conversations.|prime Le clavier avait même négocié les prix.|classe Tes 63 collègues ont déjà reçu la même annonce. Aucun ne veut d’une copie.|recidive Trois vendeurs reprennent le même bonjour.
Commerce local|Mon site de vente de kamas est domicilié à Astrub. C’est du commerce de proximité.|Le vendeur propose une livraison en jeu contre des euros.|saisie Tu saisis la caisse du vendeur clandestin.|taxe L’examen des paiements mobilise le service comptable.|bourse Ses livraisons à prix cassé font tanguer le marché.
Offre limitée|Si je répète mon annonce toutes les cinq secondes, c’est qu’elle expire toutes les quatre.|Cinq comptes relaient automatiquement la même offre au Zaap.|rafle Tu identifies les cinq relais du vendeur.|express Les relais profitent du délai pour accélérer leur tournée.|rush Le vendeur relance sa campagne sur tous les canaux.
Code audio|Je vends des codes audio depuis 2007. On appelle ça du patrimoine.|Trois acheteurs ont payé. Ils ont reçu le même code déjà utilisé.|prime Le patrimoine se résumait à un seul code.|classe Les plaintes sont déjà jointes au dossier du vendeur.|anciens Il rappelle ses anciens vendeurs. Le code n’a toujours pas changé.
Ponctuation abusive|J,é,c,r,i,s comme ça depuis tout petit. Ma mère aussi.|Plusieurs vendeurs diffusent son pseudo au milieu de leurs annonces. Les originaux ne sont pas encore comparés.|erreur Tu as banni le modèle de signature des vendeurs. La vraie personne réclame réparation.|auto Le filtre repère la même signature copiée sur vingt annonces et isole les vendeurs.|vague Toute la famille revient vendre des k,a,m,a,s.
Don désintéressé|Je double les kamas. La deuxième moitié arrive plus tard, faut patienter.|Les dons partent vers un réseau de mules. Aucun retour en trois semaines.|reseau Les dons ont permis de retrouver chaque mule.|fuite Les mules voient arriver les demandes de reçus et prennent la fuite.|double Il a doublé les bots. Les donateurs attendent toujours.
Faux tournoi|Je demandais juste un vote pour mon équipe. Personne n’était obligé de participer.|Une fausse page de connexion circule sous le nom du tournoi. Il faut identifier qui l’a envoyée.|classe Tu sanctionnes le capitaine. Les recruteurs restent anonymes.|rafle Les liens originaux mènent à cinq faux arbitres. Tu les sors du tournoi.|recidive Trois nouveaux capitaines recrutent au Zaap.
Estimation gratuite|Il m’a donné son anneau pour estimation. Je l’estime beaucoup, je vais le garder.|L’échange complet montre un prêt de deux minutes. L’anneau est déjà en vente.|saisie Tu récupères l’anneau avant la vente.|taxe L’anneau a changé de main le temps de faire expertiser le prêt. Le support paie la différence.|taxe La revente oblige le support à indemniser l’acheteur.
Prix cassés|J’ai mis cent pains à un kama par erreur. L’acheteur veut me les rendre.|L’acheteur confirme. La seule annonce du vendeur demandait à le retrouver.|erreur Tu sanctionnes une faute de frappe. Le pain coûte cher au support.|classe Les deux joueurs règlent la vente entre eux.|merci Le boulanger récupère ses pains et offre la tournée.
Message unique|J’ai envoyé mon annonce une fois. Le reste, c’est l’écho du Zaap.|Trente personnages diffusent le même texte et encaissent pour le même vendeur.|prime L’écho avait un compte en banque.|classe Le filtre du support avait déjà regroupé les trente messages.|vague Les trente échos reprennent en chœur.
Sous le même toit|On est deux à jouer à la maison. On doit vraiment tirer au sort qui va en donjon ?|Deux personnes vérifiées, deux ordinateurs. Le contrôle du serveur monocompte est validé.|erreur Tu as confondu réseau partagé et joueur unique.|erreur La nouvelle vérification dure tout le donjon. Le duo réclame le remboursement des clés.|merci Le duo repart en donjon. Chacun tient sa souris.
Frère innocent|Mon petit frère a lancé le logiciel. Il a trois mois mais il est très en avance.|Le joueur a lui-même demandé comment récupérer sa récolte automatique.|prime Le petit frère est blanchi. Son aîné garde la sanction.|greve La brigade refuse d’interroger un témoin qui ne tient pas encore assis.|recidive Le prodige lance trois récoltes en parallèle.
Garde alternée|Le compte est à moi le week-end. Vous pouvez bannir uniquement en semaine ?|Deux personnes revendiquent le compte. Aucune n’a encore prouvé en être titulaire.|taxe Les deux déposent un recours. Le support paie les vérifications.|auto Le véritable titulaire répond à ton contrôle. Avec son aide, la brigade repère les deux intrus.|double Les deux utilisateurs relancent chacun une copie du programme.
Chat sur le clavier|Le Chacha a marché sur mon clavier et le pêcheur est parti tout seul.|La vidéo montre un bouton « reprendre la pêche automatique ».|clic Ta brigade apprend à reconnaître le fameux bouton.|classe Le Chacha refuse de signer sa déposition. Tu ranges la vidéo.|recidive Le Chacha vient de lancer trois lignes.
Élevage familial|Les trente comptes sont des cousins. Même anniversaire, c’est une tradition.|Le titulaire admet avoir créé les trente comptes pour automatiser l’élevage.|reseau Tu fermes l’élevage et ses comptes de collecte.|transfert Tu demandes le registre de l’enclos.|vague La cousinade reprend dans l’enclos.
Double écran|Un écran pour jouer, un pour ma recette de crêpes. Où est mon deuxième compte ?|Une seule session de jeu. La capture montre surtout qu’il a oublié les œufs.|erreur La pâte est ratée et le ban aussi.|classe Deux écrans, une seule session. Tu classes le rapport.|merci Le joueur te remercie et retourne sa première crêpe.
Témoin fiable|Mes sept coéquipiers confirment que je joue seul.|Les sept témoignages sont signés du même compte. Le joueur reconnaît piloter les huit sur monocompte.|reseau L’unique témoin perd ses huit accès.|erreur Tu paies huit convocations pour une seule personne.|huit Les huit témoins repartent à la queue leu leu.
Héritage|Mon grand-père m’a laissé sa mule. Elle tournait déjà quand j’ai ouvert le testament.|Un programme tourne sur un ancien compte. Le support n’a pas encore établi qui le contrôle.|erreur Tu sanctionnes le destinataire du testament. Le vrai utilisateur se manifeste juste après.|auto Le registre des connexions permet à la brigade de retrouver le propriétaire du programme.|classe Le compte est rouvert. La question de l’héritage reste entière.
Repas de famille|On se suit pour que mamie ne se perde pas en route vers le donjon.|Les huit joueurs ont répondu séparément. Mamie a même corrigé les fautes du modérateur.|erreur Mamie dépose huit réclamations parfaitement orthographiées.|greve Mamie renvoie les huit dépositions corrigées. Les modérateurs partent en pause.|merci La guilde retrouve sa meneuse. C’était mamie.
Mariage blanc|Je me suis marié avec mon autre compte pour la téléportation.|Serveur classique. Le signalement porte uniquement sur ce mariage en jeu.|erreur Le dossier ne justifiait pas de sanction.|classe Tu laisses les affaires de cœur à la mairie.|merci Les mariés te remercient d’une seule voix.
Pêche miraculeuse|Je pensais pas qu’on pouvait vider le lac.|La vidéo montre une flotte automatisée. Le pêcheur et les bateaux n’affichent aucun nom lisible.|classe Un pêcheur reste à quai. Impossible de savoir si le reste de la flotte lui appartient.|gel Tu immobilises la flotte pour relever les noms. Même les poissons attendent le verdict.|rush Toute la flotte remet ses lignes à l’eau.
Bûcheron repenti|J’ai replanté un arbre. On est quittes pour la forêt ?|Le joueur admet avoir automatisé la coupe pendant trois nuits.|prime Le chêne de remplacement ne couvre pas trois nuits de coupe.|classe La souche et les aveux sont déjà au dossier. Tu ranges la hache.|recidive Trois bûcherons s’attaquent au dernier arbre.
Permis de chasse|Le rapport dit que je tue le même Bouftou en boucle. J’ai perdu les trois combats.|Trois défaites en deux heures. Le plaignant a signalé le mauvais personnage.|erreur Le Bouftou l’avait déjà suffisamment puni.|classe Tu archives le rapport mal ciblé.|clic Il te montre le vrai groupe de bots. Ton marteau va servir.
Récolte sélective|Je ramasse seulement les orties. C’est pour mon traitement.|Cinq cueilleurs suivent la même boucle automatique. Les relevés d’entrée de l’atelier sont incomplets.|classe Tu sanctionnes le compte de livraison. Les cueilleurs changent de porte.|auto La patrouille compare le registre aux livraisons et repère les cinq cueilleurs.|vague L’atelier rappelle ses trente cueilleurs pour la prochaine commande.
Hameçon suspect|Je n’ai jamais pêché de comptes. Je veux récupérer ma canne.|Le lien envoyé aux pêcheurs imite la connexion au jeu. Les victimes ont identifié ses complices.|reseau Les témoignages permettent de fermer tout le réseau.|fuite Les complices profitent d’un nouvel appel à témoins pour disparaître.|recidive Trois faux pêcheurs ressortent leurs appâts.
Rupture de stock|Je voulais cent potions. J’ai acheté cent lots de cent. Trois fois.|Les vendeurs confirment les achats en hôtel de vente. Aucune automatisation constatée.|erreur Le support doit réparer une erreur qui était déjà assez coûteuse.|bourse Tu transmets les volumes au marché. Le cours des potions s’emballe.|merci L’acheteur te remercie. Il a de quoi se soigner jusqu’en 2050.
Bois de chauffage|Vous m’avez demandé de couper ma connexion. J’ai lu « couper » et fini la forêt.|Le chef des bûcherons avertit son équipe à chaque contrôle. Seule une surveillance discrète permettra de les intercepter.|fuite Le dernier message du chef donne l’alerte.|lent Les contrôles de pods ralentissent la sortie des chargements.|rush Le chef donne le feu vert à toute son équipe.
Pêche au gros|Je suis resté devant ce trou parce qu’un poisson m’a manqué de respect.|Le garde confirme la pêche manuelle. Le joueur propose une prime pour retrouver le bot voisin.|erreur Tu as puni le seul pêcheur qui n’a rien attrapé.|classe Le garde clôt le contrôle.|jackpot Le pêcheur met sa prime sur ta prochaine prise.
Trèfle à cinq feuilles|Le concours de mon serveur Temporis demande des trèfles. J’en suis à 40 000.|Le règlement du concours est joint. Le compteur affiché est celui de toute la guilde.|erreur Tu as attribué les récoltes de la guilde à une personne.|classe Tu corriges la lecture du compteur.|tempo La guilde reprend le défi Temporis et partage son bonus.
Potion de rappel|Mon compte récoltait pendant que j’essayais de le récupérer.|Vol confirmé. Le titulaire a sécurisé le compte et toutes les autres sessions sont fermées.|erreur Le voleur est déjà bloqué. Tu sanctionnes sa victime.|erreur Tu demandes une nouvelle preuve à la victime. Elle renvoie ta propre confirmation de récupération.|merci Le titulaire retrouve enfin son personnage.
Contrôle surprise|Le modérateur m’a demandé de sauter pour prouver que j’étais là. Avec quelle touche ?|L’agent reconnaît son erreur et demande un dédommagement pour le joueur.|erreur Tu maintiens un contrôle impossible à réussir.|classe Le rapport est retiré par son auteur.|cadeau Le service client valide la compensation demandée.
Réponse tardive|J’ai répondu au modo. Il m’a même dit merci.|Deux joueurs utilisent presque le même pseudo. Une seule réponse figure dans le mauvais canal.|erreur Le joueur avait bien répondu. Le support assume son oubli.|auto Le rapprochement des journaux rétablit le bon compte. La brigade automatise la vérification.|classe Le compte est rouvert. La réponse attend toujours de retrouver son auteur.
Test de logique|Un modo me demande de confirmer mon compte sur un site. J’ai copié son message pour vous prévenir.|Le faux modérateur a signalé sa victime. Le lien figure uniquement dans le signalement.|erreur Le faux modo vient de faire bannir son propre témoin.|fuite Le faux modérateur reçoit ta demande de confirmation et prévient ses neuf complices.|denonce Le témoin identifie les dix comptes qui se relaient.
Silence radio|J’ai coupé le canal général à Astrub en 2009. Vous auriez fait pareil.|Un seul message public sans réponse. Aucun autre élément au dossier.|erreur Tu as pris un canal masqué pour une preuve de triche.|classe Le silence ne suffit pas à établir une infraction.|merci Le joueur retrouve son compte et coupe aussitôt le canal.
Preuve vidéo|Je joins une vidéo de ma souris. On la voit pas bouger parce que je filme en photo.|La capture montre aussi la fenêtre de son programme de récolte en marche.|prime L’arrière-plan de la photo a suffi.|taxe Tu commandes une expertise vidéo. Le spécialiste facture chaque pixel de la photo.|recidive La photo suivante montre trois fenêtres.
Absence justifiée|J’étais déconnecté pendant votre contrôle. Le serveur était en panne.|La panne couvre toute la durée du contrôle. Le modérateur a été éjecté aussi.|erreur Tu reproches au joueur de ne pas être resté sur un serveur éteint.|classe Le rapport de panne suffit à clore le contrôle.|merci Le joueur peut enfin se reconnecter.
Test de présence|J’ai bien vu « êtes-vous là ? ». J’attendais de savoir qui demandait.|Son message suivant prévient les autres bots de courir dès qu’un modo apparaît.|fuite Le guetteur a eu le temps de prévenir les autres.|auto La brigade surveille le canal du guetteur.|express Les guetteurs apprennent à détaler plus vite.
Contrôle technique|Ma touche de récolte est coincée depuis mardi.|Le personnage visite aussi la banque et revient seul. Le joueur confirme avoir automatisé le trajet.|prime Une touche qui sait gérer un coffre, ça méritait vérification.|classe Le service technique classe la demande de réparation du clavier.|recidive Trois mules reprennent la navette.
Modérateur invisible|Je ne suis pas modo. C’est juste mon pseudo qui le laisse penser.|Il réclame des kamas aux joueurs pour lever de fausses sanctions.|saisie Le faux modérateur rend sa caisse.|express Le faux modérateur accélère sa tournée avant le retour des témoins.|fuite Sa première fausse annonce de contrôle vide la carte.
Erreur humaine|Le captcha demandait des Tofus. Les neuf images étaient des tabourets.|Le support reproduit le défaut et prévoit une compensation.|erreur Même le technicien n’a pas trouvé de Tofu.|classe Le contrôle défectueux est annulé.|cadeau Les victimes du grand test des tabourets sont indemnisées.
Défilé de mode|C’était le concours de la plus belle panoplie Bouftou. Forcément qu’on se ressemble.|Le calendrier de guilde confirme le défilé. Le modérateur a gagné le premier prix.|erreur Le jury doit rendre son trophée et présenter ses excuses.|classe La ressemblance était imposée par le règlement.|merci Le gagnant partage sa prime avec toi.
Coiffe disparue|J’ai perdu ma coiffe et je peux plus me connecter depuis mon retour sur un ancien serveur.|Un tiers utilise encore le compte pour équiper ses anciennes mules. Identité à vérifier.|erreur Tu punis le propriétaire pour les vols du tiers.|saisie Le support vérifie le titulaire et retrouve le coffre où le voleur stockait les coiffes.|anciens Le voleur reprend la distribution de coiffes à ses mules.
Cape au vent|Si nos huit capes bougent ensemble, c’est parce qu’on a le même vent.|Les huit capes ont le même trajet. Il manque le relevé des titulaires du serveur monocompte.|classe Une seule cape finit au vestiaire. Les sept autres continuent leur route.|reseau Un seul joueur contrôlait les huit personnages. La brigade ferme tout le réseau.|huit Les huit capes reprennent le même courant d’air.
Ceinture trop serrée|Ma ceinture Bouftou bloque la circulation. Voilà pourquoi je tourne en rond.|La boucle relie trois ateliers. Le joueur fournit sa configuration de déplacement automatique.|prime Le problème venait du programme, pas de la ceinture.|classe Le tailleur rend la ceinture. La preuve tenait déjà dans la configuration.|recidive Trois livreurs se remettent à tourner.
Tofu incognito|J’ai acheté une coiffe Tofu à un vendeur en or. Depuis on me prend pour lui.|Les reçus distinguent le client du vendeur. Ce dernier porte une tenue dorée.|erreur Le vendeur garde sa caisse. Le client prend sa peine.|fuite Ton courrier au vendeur doré arrive avant la brigade. Il donne l’alerte.|or Le client reconnaît le vendeur doré et te le désigne.
Couleurs suspectes|Vous dites que mes couleurs sont aléatoires. C’est ma fille qui les a choisies.|Le seul motif du signalement est la tenue. Le rose est volontaire.|erreur La police de la mode vient de perdre son procès.|classe Tu classes le signalement pour mauvais goût.|merci Sa fille te remercie et propose de repeindre ton marteau.
Mode tactique|Je longe les murs pour rejoindre mes clients. Le milieu de la carte me donne le vertige.|Les livraisons correspondent à des commandes de kamas payées en euros.|saisie Les bordures de carte menaient à une belle caisse.|transfert Tu recoupes les livraisons avec les plaintes des clients.|rush Le livreur ouvre les commandes à toute sa clientèle.
Objet vivant|C’est mon chapeau qui a insulté le modérateur. Interrogez-le séparément.|Le message est une réplique automatique de l’objet, confirmée par le support.|erreur Tu viens de condamner le porteur pour une phrase de sa coiffe.|classe Le dossier finit au rayon des objets bavards.|merci Le joueur te remercie. Son chapeau refuse de commenter.
Gelano manquant|J’ai signalé le vol de mon Gelano et c’est moi qui suis suspendu.|La bague a quitté son inventaire. Dix annonces identiques viennent de paraître et les échanges sont en cours de vérification.|erreur La victime perd son anneau et son accès.|denonce Le relevé des échanges identifie les dix revendeurs du Gelano.|classe Le propriétaire retrouve son accès. Son doigt est toujours aussi vide.
Tenue de travail|Mon employeur fournit la coiffe et la cape. Pour la dignité, c’est à nos frais.|Le contrat mentionne trente récolteurs. L’employeur refuse de fournir les annexes sur leur rémunération.|classe Un salarié quitte la ferme. Tu n’as toujours pas identifié les autres.|passif Les annexes dévoilent la ferme de bots. La brigade suit les paiements jusqu’aux recruteurs.|vague Les trente employés pointent à l’heure.
Zaap en panne|J’ai payé le trajet, l’écran s’est figé et je suis revenu au même endroit.|Plusieurs voyageurs signalent la même panne. Les paiements apparaissent en double dans le registre du Zaap.|erreur Le voyageur paie deux fois la panne.|cadeau Tu recoupes les reçus et débloques les Compensatons des voyageurs lésés.|classe Le voyageur retrouve son accès. La caisse du Zaap garde ses deux paiements.
Trajet optimisé|Je longe les murs parce que le milieu de la carte me donne le vertige.|Ses trajets changent à chaque passage. Le plaignant n’a fourni qu’une capture.|erreur La capture ne démontrait aucune automatisation.|classe Tu classes la plainte faute d’éléments.|merci Le promeneur te remercie depuis le bord de la carte.
File d’attente|Je garde les places au Zaap. Les autres arrivent après.|Le guetteur vend l’accès à une file de bots et relaie les alertes de modération.|fuite Le guetteur crie au contrôle avant de partir.|lent Tu vérifies les billets un à un. Les clients du guetteur avancent au ralenti.|rush Il fait entrer tout le monde d’un seul coup.
Transport collectif|Les sept Crâ derrière moi font du covoiturage.|Le conducteur admet que ses sept passagers jouent automatiquement.|reseau Le conducteur et ses passagers descendent au terminus.|express Le conducteur repart en voie rapide pendant la vérification des billets.|huit Le convoi repart avec les huit comptes.
Détour imprévu|Ma dragodinde connaît le chemin de la banque. Moi, je fais la sieste.|Il confirme qu’un programme vide ses sacs puis relance la récolte.|prime La monture est innocentée, son cavalier beaucoup moins.|classe La banque confirme ce que le cavalier avait déjà avoué.|express Il équipe toute sa tournée de montures rapides.
Aller simple|Mon perso Temporis s’est retrouvé suspendu juste avant la fin du défi.|Le classement confirme une confusion entre deux pseudos. Le bonus attend la validation.|erreur Tu prives le bon joueur de sa récompense.|erreur Le défi se termine pendant la nouvelle vérification. Le jury réclame une indemnisation.|tempo Le défi est validé. Le bonus Temporis est débloqué.
Déménagement|J’ai fait 86 trajets entre deux coffres. Je déménage ma guilde.|Le meneur dément. Les coffres reçoivent les recettes de vendeurs de kamas.|saisie Le déménagement s’arrête au coffre des saisies.|bourse L’enquête sur ces transferts agite le marché.|rush Les convoyeurs reprennent les livraisons.
Village fantôme|Depuis votre passage il n’y a plus personne au Zaap. Même mes amis numérotés ont disparu.|Le joueur demande le rétablissement groupé de ses anciens bots.|prime La demande contient la liste complète de ses comptes.|silence Le Zaap reste fermé le temps de vérifier les accès.|anciens Ses vieux amis retrouvent le chemin du Zaap.
Voisin bruyant|Le Zaap fait trop de bruit. J’ai installé des personnages devant pour isoler ma maison.|Cinq faux gardiens encaissent un péage. Il faut comparer les paiements pour retrouver le commanditaire.|classe Le voisin perd son accès. Le péage change de propriétaire.|rafle Tu identifies les cinq bénéficiaires du péage et lèves le barrage.|vague Le gardien élargit son mur à trente comptes.
Sens interdit|Le modo m’a demandé de faire demi-tour, puis son message est parti 46 fois.|Le rapport compte 46 ordres et 46 demi-tours. L’heure de départ des messages est incertaine.|erreur Le joueur a obéi 46 fois pour rien.|gel Tu figes la carte pour reproduire le bug. Les 46 messages partent en même temps.|classe Le joueur reprend la route. Le modérateur cherche encore comment arrêter les messages.
Rollback demandé|Je voudrais revenir cinq minutes en arrière, juste pour ma vente de pain.|Il a confirmé la vente au mauvais prix. La plainte pour fraude vient de son propre compte.|taxe Tu ouvres un litige coûteux sur une vente acceptée.|classe Tu refuses le retour en arrière et laisses la vente intacte.|merci Il te remercie de lui rendre son accès. Le pain reste vendu.
Compensation|J’ai perdu une soirée de jeu. Ça fait combien de Compensatons ?|Deux listes d’indemnisation se contredisent. Le joueur figure sur la première, sa monture sur la seconde.|erreur La panne était confirmée. Tu ajoutes une sanction à la coupure.|cadeau Le service réconcilie les deux listes. Les Compensatons sont enfin versés.|classe Le joueur retrouve son accès. Sa dragodinde attend toujours sa récompense.
Maintenance du mardi|J’avais posé ma journée pour ne pas jouer. Vous avez fini trop tôt.|Le signalement date d’une période où les connexions étaient impossibles.|erreur Le joueur ne pouvait même pas ouvrir le jeu.|greve Tu relances la maintenance pour vérifier les horaires. La brigade est déconnectée.|merci Le joueur peut enfin gâcher sa journée de congé.
Faille temporelle|Chez moi il était encore lundi quand le défi Temporis s’est terminé.|Le serveur a compté une heure de trop. Les organisateurs confirment sa participation.|erreur Le décalage venait de l’horloge du serveur.|transfert Tu confies les horaires au jury du défi.|tempo Le jury rouvre le défi et son bonus.
Double expérience|J’ai créé deux comptes pour le week-end double XP. C’était pas ça ?|Il précise qu’un programme reproduit automatiquement ses combats sur le second compte.|prime Le bonus ne couvrait pas les combats automatisés.|double Le joueur profite du délai pour relancer son programme de copie.|double Le programme recommence à copier chaque combattant.
Sauvegarde en cours|Je n’ai pas bougé pendant la sauvegarde. Ça fait six jours, je peux respirer ?|Le personnage figure à la fois sur deux cartes depuis la sauvegarde. Les journaux du serveur sont incomplets.|erreur Tu sanctionnes un personnage fantôme.|gel L’équipe fige les déplacements et retrouve les doublons créés par la sauvegarde.|classe Le personnage reprend sa route. Sa copie attend encore sur la seconde carte.
Connexion instable|Mes huit comptes ont sauté ensemble. Je soupçonne la multiprise.|Sur le serveur classique, les huit comptes ont continué à combattre automatiquement après son départ.|reseau La multiprise n’expliquait pas les combats sans joueur.|transfert Tu demandes le détail des combats après la déconnexion.|huit La multiprise retrouve ses huit combattants.
Serveur complet|Mes mules sont devant moi dans la file. Elles peuvent me garder une place ?|Il vend les places de comptes connectés automatiquement et prévient ses clients des contrôles.|fuite Les clients abandonnent la file dès l’alerte.|auto Tu confies les réservations suspectes à la patrouille.|rush Toutes les places réservées sont remises en circulation.
Bug d’affichage|Le bouton Jouer a été remplacé par « compte suspendu ». J’ai déjà vidé le cache.|Un agent confirme avoir copié le mauvais pseudo et propose une compensation.|erreur Le bon pseudo était dans la ligne en dessous.|erreur Tu redemandes le pseudo déjà corrigé. Le service client double son dédommagement.|cadeau Le bouton revient avec les excuses du support.
Migration urgente|Je cherche un serveur où vous ne travaillez pas le dimanche.|Des bots changent de serveur chaque dimanche. Le service de migration doit encore identifier les transferts liés.|classe Une seule demande est bloquée. Les autres migrations restent en attente.|auto La brigade relie les demandes au même acheteur et surveille sa prochaine migration.|anciens Les anciens bots profitent du voyage retour.
Ticket en double|Merci de fermer le ticket où je vous demande de fermer celui-ci.|Un incident du support a dupliqué la demande. Le joueur n’a envoyé qu’un message.|erreur Tu sanctionnes le joueur pour un bug du support.|auto Le tri automatique regroupe les copies.|classe Le joueur récupère son accès. Le doublon est fermé.
Délai de réponse|Votre réponse automatique est arrivée avant ma question. Je souhaite signaler un bot.|Un faux agent demande des identifiants. Le joueur a joint les échanges et identifié le collecteur doré.|erreur Tu fais taire le témoin au lieu du faux agent.|classe Le filtre avait déjà enregistré les messages. Le collecteur attend toujours au Zaap.|or Le témoin te conduit jusqu’au collecteur doré.
Pièce jointe|Je vous joins la preuve de mon innocence. Le fichier est vide pour des raisons de confidentialité.|Le fichier est inutilisable. Trois victimes ont fourni les mêmes annonces de faux cadeaux.|prime Les trois témoignages concordent malgré la pièce vide.|taxe Le service facture la récupération du fichier. Il contient toujours zéro octet.|recidive Les trois faux distributeurs de cadeaux reprennent du service.
Avis de passage|Le modo est passé pendant mon absence. Il peut revenir entre 18 h et 18 h 04 ?|Le joueur avait annoncé sa pause. Aucune action pendant son absence.|erreur Le personnage attendait simplement le retour du joueur.|classe Tu classes le contrôle sans suite.|merci Le joueur te remercie à 18 h 02 précises.
Candidature spontanée|Je connais tous les bots du serveur. Si vous me recrutez, je vous donne leurs pseudos.|Il promet une prime pour la prochaine capture. La liste de pseudos n’a pas encore été vérifiée.|erreur Tu viens de bannir ton informateur.|jackpot La brigade confirme la liste. La prime est versée sur ta prochaine prise.|classe L’informateur repart avec sa liste. Son recrutement attendra.
Contestation|Je conteste la fermeture de ma contestation. Merci de ne pas clôturer avant que je conteste.|Trois agents se renvoient le dossier. Le rapport initial est introuvable.|greve Les trois agents refusent de traiter un recours de plus.|merci Tu retrouves le rapport sous la pile de recours. Le dossier visait un homonyme. Le joueur te remercie.|classe Faute de rapport, la suspension est levée.
Service après-vente|Le vendeur m’avait promis un compte jamais banni. Vous tamponnez ma garantie ?|Le reçu mentionne un lot de trente comptes automatisés encore accessibles au vendeur.|saisie Tu saisis la caisse de la boutique clandestine.|taxe Examiner trente garanties coûte cher au service client.|vague Le vendeur remet tout le lot en circulation.
Changement de pseudo|Je souhaite remplacer Bot-Astrub-042 par Joueur-Humain-042 pour lever toute ambiguïté.|La vidéo montre cinq comptes automatisés. Les pseudos sont partiellement masqués par le canal commerce.|classe Tu sanctionnes le premier numéro de la liste sans identifier les cinq récolteurs.|rafle Le journal de combat révèle les cinq pseudos masqués. Les récolteurs sont bannis.|huit Le lot revient sous huit pseudos très humains.
Enquête de satisfaction|J’ai mis une étoile parce que zéro n’était pas proposé. Merci de corriger ma note.|Le seul message signalé est cet avis. Aucun propos injurieux.|erreur Le joueur avait le droit de ne pas aimer le support.|classe L’avis reste à une étoile. Tu classes le rapport.|merci Le joueur rajoute une étoile. Il précise que c’est pour toi.
Dernière requête|Avant le ban, laissez-moi prévenir mes amis. J’ai préparé un message toutes les trois secondes.|Le message ordonne à trente bots de reprendre le travail au Zaap.|reseau Son carnet d’adresses livre tout le réseau.|silence Tu bloques l’accès au Zaap pendant la diffusion du message.|vague Ses trente amis ont bien reçu la consigne.`.split('\n').map(l=>{
 const [titre,message,indice,...choix]=l.split('|');
 return {titre,message,indice,choix:choix.map(c=>{
  const i=c.indexOf(' ');
  return {code:c.slice(0,i),suite:c.slice(i+1)}
 })}
});
const courriersSupport=dossiersSupport.map(d=>[d.titre,d.message,...d.choix.map(c=>c.code)]);
const verdictSupport={
 prime:'✅',merci:'✅',saisie:'✅',rafle:'✅',reseau:'✅',denonce:'✅',
 auto:'✅',passif:'✅',clic:'✅',lent:'✅',jackpot:'✅',gel:'✅',cadeau:'✅',tempo:'✅',or:'✅',
 classe:'😐',transfert:'😐',bourse:'😐',
 erreur:'👹',vague:'👹',recidive:'👹',greve:'👹',taxe:'👹',express:'👹',silence:'👹',
 rush:'👹',double:'👹',huit:'👹',anciens:'👹',fuite:'👹'
};
function enregistrerReponse(code){
 const f=F();f.tickets++;f.totalTickets++;
 noterTicket(f,verdictSupport[code]==='✅')
}

  function gain(n,auto=false,kamas=n) {
    st.total+=n;st.lifetime+=n;if(auto)st.auto+=n;
    st.cash=roundKamas(st.cash+kamas);
    F().revenus=roundKamas(F().revenus+kamas);
  }
  function cible() {
    const poids=outfits.map(poidsTenue);
    let r=random()*poids.reduce((a,b)=>a+b,0),slot=0;
    while(slot<4&&(r-=poids[slot])>=0)slot++;
    let gen=0;
    const g=Math.min(9,F().n),niveau=etageActif();
    if(g&&random()<.15+.006*g)gen=random()<.4?g:1+Math.floor(random()*g);
    if(!gen&&niveau>=2&&random()<.12+.025*niveau)gen=etagesSonges[niveau-1].gen;
    return {id:++game.serial,slot,gen};
  }
  function initialiserCarte() {
    game.serie=0;game.finSerie=0;game.clones=0;
    game.pool=Array.from({length:Math.max(20,effectif())},cible);
    game.porteur=game.pool[0].id;
    if(st.zone===19&&F().n===9&&!F().cibleFinale)F().cibleFinale=cibleSonges();
    if(evenement)finIncident();
  }
  function initialiserPatrouille() {
    st.corruption=dossier(st.corruption);F();
    attenteSupport=60+random()*30;
    game.psFraction=0;game.flash=null;evenement=null;game.lots=[];
    game.prochain=game.ticks+1200+Math.floor(random()*1800);
    initialiserCarte();
  }
  function frappe(id,type,portrait) {
    const j=game.pool.findIndex(x=>x.id===id);
    valid(j>=0&&game.clicks>=1&&['base','or','copie','ancien'].includes(type));
    const t=game.pool[j],fin=etapeFinale(),time=game.ticks/10;
    const a={gen:t.gen,outfit:outfits[t.slot],porteur:game.porteur===id,
      copie:type==='copie',dore:type==='or',ancien:type==='ancien'};
    if(a.copie){valid(game.clones>0);game.clones--;a.gen=0}
    if(a.dore){valid(evenement?.id==='or'&&evenement.or>0);evenement.or--;a.gen=0}
    if(a.ancien)valid(evenement?.id==='anciens'&&st.zone>0);
    game.clicks--;
    if(!F().premier&&st.zone===0&&portrait){
      const [pseudo,face,colors]=portrait;
      valid(typeof pseudo==='string'&&pseudo.length<=32&&!/[<>&]/.test(pseudo)&&
        Number.isInteger(face)&&face>=0&&face<craData.heads.length&&Array.isArray(colors)&&colors.length===7&&
        colors.every(c=>Array.isArray(c)&&c.length===3&&c.every(n=>Number.isInteger(n)&&n>=0&&n<=255)));
      F().premier={pseudo,face,colors,tenue:a.outfit.id};
    }
    let serie=time<game.finSerie?game.serie:0,finSerie=game.finSerie;
    st.ban++;
 // Conserver les cinquièmes de ban, y compris entre deux sauvegardes.
 const c=fiche(),dixiemes=c.fraction+Math.round(power()*nbRangs*10);
 c.fraction=dixiemes%10;
 const unites=st.resteClic+Math.floor(dixiemes/10);
 st.resteClic=unites%nbRangs;
 const double=valeur('ultime')>0&&random()*100<valeur('ultime');
 const bonus=st.ban%10===0?valeur('tot'):0;
 const count=(Math.floor(unites/nbRangs)*(double?2:1)+bonus)*(1+(a.gen||0))*(og(1)&&random()<.05*og(1)?2:1)*(og(4)&&random()<.03*og(4)?3:1);
 const prime=a.porteur?valeur('bail'):0,furie=valeur('aimant');
 if(furie){
  serie=time<finSerie?Math.min(5,serie+1):1;
  finSerie=time+dureeSerie;
 }
 const effetTicket=st.tickets?.effet;
 const doublon=noir("double")&&random()<.1;
 const triple=noir('preuves')&&++c.compteurNoir===6;
 if(triple){c.compteurNoir=0;c.destructions++}
 const taux=cours(),kamas=marche(roundKamas((triple?3:1)*(doublon?2:1)*primeClic(count,a.outfit)*(100+prime+serie*furie)/100*(a.dore?5:1)*(effetTicket==='taxe'?.5:effetTicket==='jackpot'?10:1)),taux);
 if(effetTicket==='jackpot')finEffet();
 clicFlash(a,taux);
 if(evenement?.id==='cadeau')game.lots.push(kamas);
    game.serie=serie;game.finSerie=finSerie;
    game.pool[j]=cible();
    if(a.porteur)game.porteur=game.pool[Math.floor(random()*game.pool.length)].id;
    const copies=fin<90&&!a.copie&&!a.dore&&(evenement?.id==='double'||a.gen===6||
      a.gen===1&&random()<.5||incident(3)&&random()<1/3||random()*100<valeur('semelles'));
    if(copies)game.clones=Math.min(128,game.clones+2);
    const voisin=fin<90&&og(2)&&random()<.05*og(2)?Math.max(1,Math.floor(count/2)):0;
    if(voisin)gain(voisin,false,primeClic(voisin,a.outfit));
    if(a.gen)F().special++;
    if(a.gen===9&&fin<70&&!F().suspension&&!F().immuniteAdmin)F().suspension=5;
    const niveau=progressionSonges();
    gain(bansSerie(count,serie,a.copie),false,kamas);
    if(niveau){
      F().recordEtage=Math.max(F().recordEtage,niveau);
      game.records.songes=Math.max(game.records.songes,niveau);
      if(etageActif()>=6)anomaliesSonges();
    }
    return {kamas,niveau,copies,voisin,serie,finSerie,lot:game.lots.length-1};
  }
  function finIncident(){
    evenement=null;game.lots=[];game.prochain=game.ticks+1200+Math.floor(random()*1800);
  }
  function ouvrirIncident(id){
    const [,duree]=incidents.find(d=>d[0]===id);
    evenement={id,duree,score:0,fin:game.ticks+duree*10,or:0};game.lastFlash=id;
  }
  function finEffet(){
    const s=st.tickets;s.bonus=0;s.secondes=0;delete s.effet;
  }
  function support(s,code) {
    const solde=st.cash,total=st.total;
 const base=revenuRegulier();
 attenteSupport=delaiSupport();
 function crediter(n){st.cash=roundKamas(st.cash+n)}
 function temporaire(secondes,bonus=0){
  s.effet=code;s.secondes=secondes;s.bonus=bonus
 }
 function groupe(n,secondes){
  const nombre=Math.min(effectif(),n);
  const somme=roundKamas(secondes*base);
  
  gain(nombre,false,somme)
 }
 switch(code){
  case 'prime':crediter(6*base);break;
  case 'merci':crediter(8*base);attenteSupport=75;break;
  case 'erreur':crediter(-Math.min(st.cash*.1,base*3));break;
  case 'saisie':crediter(base*Math.min(12,8+Math.floor(effectif()/10)));break;
  case 'rafle':groupe(5,4);break;
  case 'reseau':groupe(effectif(),8);break;
  case 'denonce':gain(10,false,roundKamas(base*5));break;
  case 'classe':break;
  case 'transfert':attenteSupport=60;break;
  case 'vague':case 'recidive':
   s.vague=code==='vague'?30:3;attenteSupport=0;break;
  case 'auto':temporaire(20,Math.max(1,productionAuto(true)/2));break;
  case 'passif':temporaire(20,1);break;
  case 'greve':temporaire(12);break;
  case 'clic':case 'taxe':case 'lent':case 'express':case 'silence':case 'jackpot':
   temporaire({clic:20,taxe:12,lent:15,express:12,silence:6,jackpot:30}[code]);break;
  default:
   if(code==='anciens'&&!st.zone){s.vague=3;attenteSupport=0}
   else ouvrirIncident(code)
 }
    return {code,kamas:roundKamas(st.cash-solde),bans:st.total-total};
  }
  function ticket(i) {
    const s=st.tickets,t=s?.actif;
    valid(t&&Number.isInteger(i)&&i>=0&&i<3&&etapeServices()<20);
    const code=courriersSupport[t.id][2+i];
    s.dossier=t.id;s.actif=null;s.choix=i;enregistrerReponse(code);
    if(evenement){s.enAttente=code;return {}}
    return support(s,code);
  }
  function controle(){
    const c=fiche();
    c.controles++;c.minute=60;
    if(signeAvec('casier')&&c.controles===1){c.reussis++;c.classements++}
    else if(noir('immunite')&&!c.utilise)c.utilise=1;
    else {c.controle=true;return}
    if(c.score>=100)c.score=99;
  }
  function defense(i) {
    const c=fiche(),prix=roundKamas(st.cash*.15);
    valid(c.controle&&Number.isInteger(i)&&i>=0&&i<=4&&(i!==2||prix>0));
    const ok=random()*100<[50,20,70,40,0][i];
    if(ok){
      c.reussis++;
      if(i===2){c.paye++;st.cash=roundKamas(st.cash-prix)}
      else {
        const secondes=[15,60,0,45][i]+(signeAvec('vice')?15:0);
        st.cash=roundKamas(st.cash+Math.ceil(revenuRegulier()*secondes));if(i===3)c.accuse++;
      }
      if(c.score>=100)c.score=99;
    }else{
      const coeff=[1,1,2,2,.5][i],somme=roundKamas(st.cash*.2*coeff*(noir('blanc')?.5:1));
      if(noir('blanc')&&somme<roundKamas(st.cash*.2*coeff))c.saisieReduite=1;
      st.cash=roundKamas(st.cash-somme);c.greve=Math.max(c.greve,30*coeff);c.score=0;
    }
    c.controle=false;return ok;
  }
  function message(accepte) {
    const c=fiche(),o=c.offre;
    valid(o&&typeof accepte==='boolean'&&etapeServices()<80);
    const [,,,,points,,cle,duree]=dessous[o.id];
    if(accepte){
      st.cash=roundKamas(st.cash+o.gain);c.somme+=o.gain;c.acceptes++;c.serie=0;
      if(cle)c[cle]=Math.max(c[cle],duree);
      if(o.id===4)c.vague=30;
    }else {c.record=Math.max(c.record,++c.serie);gain(1,false,0)}
    delete c.offre;c.attente=prochainMP();
    c.score=Math.min(100,Math.max(0,c.score+(accepte?points*o.mult:-5)));
    c.pic=Math.max(c.score,c.pic);
    if(c.score<40)c.minute=60;
    if(c.score>=100)controle();
  }
  function incidentFusion() {
    const f=F(),nb=f.n>=7?8:f.n>=4?6:3;
    const liste=anomalies.map((_,i)=>i).filter(i=>i<nb&&!incident(i)&&!(i===1&&incident(6)||i===6&&incident(1)));
    const id=liste[Math.floor(random()*liste.length)];
    if(f.actifs.filter(Boolean).length>=(f.n>=9||etageActif()>=6?2:1))f.actifs.fill(0);
    f.actifs[id]=id===1?20:id===6?10:30;
  }
  function tick() {
    const c=fiche(),f=F(),dt=.1;
    valid(!c.controle);
    game.ticks++;game.clicks=Math.min(5,game.clicks+1.5);
    f.temps+=dt;
    if(f.suspension){f.suspension=Math.max(0,f.suspension-dt);if(!f.suspension)f.immuniteAdmin=15}
    else f.immuniteAdmin=Math.max(0,f.immuniteAdmin-dt);
    for(let i=0;i<f.actifs.length;i++)if(f.actifs[i]&&(f.actifs[i]=Math.max(0,f.actifs[i]-dt))===0)f.incidents++;
    if(f.n>=2&&etapeServices()<80&&(f.prochaine-=dt)<=0){
      incidentFusion();if(f.n>=9||etageActif()>=6)incidentFusion();f.prochaine=120;
    }
    for(const k of ['greve','foule','rapide'])c[k]=Math.max(0,c[k]-dt);
    if(etapeServices()<80){
      if(c.score>=40&&(c.minute-=dt)<=0){c.minute=60;if(random()*100<risque())controle()}
      if(!c.offre&&!c.controle&&(c.attente=Math.max(0,c.attente-dt))===0&&!evenement){
        const id=Math.floor(random()*dessous.length),mult=signeAvec('diable')?2:1;
        const secondes=Math.min(120,10*dessous[id][3]*(mult===2?1.5:1)*(1+.2*og(11))*(noir('collusion')?1.25:1));
        c.offre={id,mult,gain:Math.ceil(revenuRegulier()*secondes)};
      }
    }
    const s=st.tickets;
    if(c.vague&&!evenement&&s?.effet!=='silence')c.vague--;
    const expire=s?.effet&&(s.secondes-=dt)<=1e-9;
    if(evenement&&game.ticks>=evenement.fin)finIncident();
    if(etapeServices()<80&&!evenement&&!s?.enAttente&&!s?.effet&&!s?.vague&&game.ticks>=game.prochain){
      const pool=incidents.filter(([id])=>id!==game.lastFlash&&(id!=='anciens'||st.zone>0));
      ouvrirIncident(pool[Math.floor(random()*pool.length)][0]);
    }
    if(evenement?.id==='or'&&game.ticks%20===evenement.fin%20&&evenement.fin-game.ticks>40)evenement.or++;
    let res;
    if(etapeServices()<20&&!evenement){
      if(s?.enAttente){const code=s.enAttente;delete s.enAttente;res=support(s,code)}
      else if(s?.vague>0){if((attenteSupport-=dt)<=0)attenteSupport=--s.vague===0?delaiSupport():.45}
      else if(!s?.actif&&(attenteSupport-=dt*(1+.15*og(7)))<=0){
        const t=st.tickets??={reste:[],vague:0,bonus:0};
        const premier=!t.numero;
        if(!t.reste.length)t.reste=courriersSupport.map((_,i)=>i);
        const [id]=t.reste.splice(premier?0:Math.floor(random()*t.reste.length),1);
        t.numero=premier?847291:100000+Math.floor(random()*900000);
        t.actif={id,numero:t.numero};
      }
    }
    game.psFraction+=passive()*dt;
    const n=Math.floor(game.psFraction+1e-9);
    if(n){
      const extra=noir('double')?Math.floor(n*.1+random()):0;
      gain(n,true,marche(primeAuto(n+extra)));game.psFraction=Math.max(0,game.psFraction-n);
    }
    if(expire)finEffet();
    return res;
  }
  function recuperer(id) {
    valid(id==="all"||catalogueSucces.some(a=>a.id===id));
    const liste=achievements(),gains=liste.filter(a=>a.ready&&(id==="all"||a.id===id));
    for(const a of gains){
      st.succesValides.push(a.id);
      if(!game.anciensSucces?.includes(a.id))game.records.points+=a.pts;
    }
    return gains.reduce((s,a)=>s+a.pts,0);
  }
  function fusionner(i) {
    const f=F(),libre=f.n===10&&!f.reprise;
    valid((libre||pretFusion())&&(f.n===9?i===-1:f.offres.includes(i)));
    recuperer('all');
    if(i===-1)f.epilogue=true;
    if(!libre){
 const c=fiche();f.og+=montantFusion();f.jouees++;
 if(f.monde>=0)f.finis[f.monde]++;
 if(!c.pic)f.propre++;if(c.pic===100)f.corrompu++;if(f.depense===f.debutDepense&&f.n)f.gratuit++;
 if(primesFusion()[5][1]===30)f.defis++;
 if(f.actifs.filter(Boolean).length>=2)f.duo++;
 f.n=Math.min(10,f.n+1);recuperer('all')
 }
 if(i===-1){
  f.offres=[];f.songes=0;f.cibleFinale=0;f.bilan=releveCampagne();
  
  
  return
 }
 if(libre&&!f.bilan)f.bilan=releveCampagne();
 if(i===f.monde)f.bis++;
 f.controles+=fiche().controles;f.bansAuto+=st.auto;
 Object.assign(f,{monde:i,debutDepense:f.depense,offres:[],songes:0,primeSongesAncienne:0,cibleFinale:0,tickets:0,prochaine:120,actifs:anomalies.map(()=>0),suspension:0,immuniteAdmin:0,defiHistorique:false,ancienBareme:false,bonsTickets:0,derniersTickets:0,meilleursTickets:0,reprise:f.n===10});
 const anciennePartie=st,ancienDossier=fiche();
 f.clics+=st.ban;
 for(const id of cumulsModeration)f.historiqueModo[id]+=ancienDossier[id];
 st={...fresh(),entreprise:st.entreprise,...(st.gear?{gear:st.gear}:{}),lifetime:st.lifetime,succesValides:st.succesValides,...volumesInitiaux,fusion:f};
 // Seule l'acceptation d'un pot-de-vin interrompt la série de refus.
 st.corruption={serie:ancienDossier.serie,record:ancienDossier.record};
 for(const cle of Object.keys(compteursFlash))st[cle]=anciennePartie[cle]||0;
    initialiserPatrouille();
  }
  function appliquer(e) {
    const [type,i,x,p]=e,c=fiche(),f=F();
    valid(e.length===(type==="offres"?1:type==="achat"?3:type==="h"?(p===undefined?3:4):2));
    valid(!c.controle||type==="defense");
    switch(type){
      case "t": {
        valid(Number.isInteger(i)&&i>=1&&i<=300);
        let r;for(let j=0;j<i;j++)r=tick()||r;
        return r;
      }
      case "h": return frappe(i,x,p);
      case "achat":{
        valid(Number.isInteger(i)&&familles[i]&&!maxed(i)&&typeof x==="boolean"&&!conditionAchat(i)&&st.cash>=cost(i));
        do{st.cash=roundKamas(st.cash-cost(i));st.levels[i]++}
        while(x&&!maxed(i)&&st.cash>=cost(i)&&!conditionAchat(i));
        while(game.pool.length<effectif())game.pool.push(cible());
        break;
      }
      case "voyage":
        valid(Number.isInteger(i)&&accessible(i,st)&&st.zone!==i);
        st.zone=i;st.seen[i]=true;initialiserCarte();break;
      case "succes":return recuperer(i);
      case "pacte":
        valid(contrats.some(a=>a[0]===i)&&!signeAvec(i)&&(!c.pacte||f.n>=5&&!c.second)&&!(i==='casier'&&c.controles));
        if(c.pacte)c.second=i;else c.pacte=i;break;
      case "marche":{
        const article=articlesNoirs.find(a=>a[0]===i);
        valid(article&&c.score>=40&&etapeServices()<10&&!c.achats.includes(i)&&(f.n>=6||!['presse','ferme'].includes(i)));
        const prix=tarifNoir(article[2]);valid(st.cash>=prix);
        st.cash=roundKamas(st.cash-prix);c.depenseNoir+=prix;c.achats.push(i);break;
      }
      case "shop":{
        valid(f.n&&Number.isInteger(i)&&produits[i]&&og(i)<5&&!verrouOG(i,f.n)&&Math.floor(i/5)>=rayonsFermes());
        const prix=prixRangOG(i,og(i)),avant=etageActif();valid(f.og>=prix);
        f.og-=prix;f.depense+=prix;f.rangs[i]++;
        if(!avant&&etageActif()>=6)anomaliesSonges();
        break;
      }
      case "offres":valid(f.n!==9&&(pretFusion()||f.n===10&&!f.reprise));return tirerMondes();
      case "fusion":return fusionner(i);
      case "generique":valid(f.epilogue&&i===0);f.epilogue=false;break;
      case "ticket":return ticket(i);
      case "message":return message(i);
      case "defense":return defense(i);
      case "lot":{
        valid(evenement?.id==="cadeau"&&Number.isInteger(i)&&game.lots[i]>0);
        const montant=game.lots[i];game.lots[i]=0;progresFlash();st.cash=roundKamas(st.cash+montant);return montant;
      }
      case "studio":{
        valid(typeof i==="string"&&i.length<=32&&!/[<>]/.test(i));
        recuperer("all");
        game.records.bans+=st.lifetime;game.records.fusions+=f.jouees;
        st={...fresh(),entreprise:f.n>=10&&i.trim()?i:"Ankama",succesValides:st.succesValides};
        initialiserPatrouille();break;
      }
      default:valid(false);
    }
  }
  function persister() {
    game.partie=st;game.attenteSupport=attenteSupport;game.flash=evenement;
  }
  function act(e) {
    const res=appliquer(e);persister();return res;
  }
  function reprendre(ancienne) {
    const source=ancienne.partie;
    valid(source&&source.levels?.every((n,i)=>Number.isInteger(n)&&n>=0&&n<=(achats[i]?.length??25)));
    valid(!source.acquis&&!source.dev&&!source.sessionDev&&!source.vueJoueur);
    for(const cle of ["lifetime","total","ban","auto"]){
      valid(Number.isSafeInteger(source[cle])&&source[cle]>=0);
    }
    valid(source.lifetime>=source.total&&source.total>=source.auto&&source.ban<=source.total);
    valid(source.cash>=0&&source.cash<Number.MAX_SAFE_INTEGER);
    st=validerPartie(source);
    const f=F(),c=fiche();
    valid(f.jouees>=f.n&&f.n>=0&&f.depense+f.og<=f.jouees*500);
    valid(f.n===0||st.lifetime>=f.jouees*100000);
    if(st.entreprise)st.entreprise=st.entreprise.replace(/[<>]/g,"");
    // Les très anciennes versions pouvaient contenir un prix, une offre
    // ou un effet hérités. Seules les données de jeu bornées sont conservées.
    const t=st.tickets;
    if(t){
      valid((t.secondes||0)<=60&&(t.bonus||0)<=Math.max(1,productionAuto(true)));
      valid(t.choix==null||Number.isInteger(t.choix)&&t.choix>=0&&t.choix<3);
      valid(t.dossier==null||Number.isInteger(t.dossier)&&!!courriersSupport[t.dossier]);
      if(t.actif)t.actif={id:t.actif.id,numero:t.actif.numero};
      st.tickets=Object.fromEntries(["reste","numero","actif","vague","bonus","secondes","effet",
        "attente","choix","dossier","enAttente","reponseComptee"].filter(k=>Object.hasOwn(t,k)).map(k=>[k,t[k]]));
    }
    valid(!c.offre||c.offre.gain<=Math.ceil(120*revenuRegulier()));
    initialiserPatrouille();
    if(Number.isFinite(ancienne.psFraction)&&ancienne.psFraction>=0&&ancienne.psFraction<1)game.psFraction=ancienne.psFraction;
    if(Number.isFinite(ancienne.attenteSupport)&&ancienne.attenteSupport>=0&&ancienne.attenteSupport<=180)attenteSupport=ancienne.attenteSupport;
    // Le rang ne reprend ni les anciens compteurs, ni les conditions déjà
    // remplies mais dont la récompense reste à récupérer dans le livre.
    game.legacy=true;
    game.records.bans=-st.lifetime;
    game.records.fusions=-f.jouees;
    game.anciensSucces=achievements().filter(a=>a.ready||a.done).map(a=>a.id);
  }
  if(snapshot)st=game.partie;
  else {
    if(legacy)reprendre(legacy);
    else {st=fresh();initialiserPatrouille()}
    persister();
  }
  return {game,act};
}
