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
  /* REGLES */

  function gain(n,auto=false,kamas=n) {
    avancerVoyage(n,auto);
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
    /* FRAPPE */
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
    /* TICKET */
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
    game.psFraction+=productionVoyage(dt);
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
    /* FUSION */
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
  if(snapshot){
    st=game.partie;
    if(st.carteVersion!==versionCarte)reprendreVoyage(st);
  }
  else {
    if(legacy)reprendre(legacy);
    else {st=fresh();initialiserPatrouille()}
    persister();
  }
  return {game,act};
}
