// Le moteur local prédit les résultats des mêmes commandes que celles rejouées sur le serveur.
// Les objets du moteur ne sont jamais envoyés par le navigateur.
let patrouilleBK=null, resteBK=0;
function jouerBK(...event) {
  const avant=st.voyage;
  const r=patrouilleBK.act(event);
  const jeu=patrouilleBK.game;
  if(st!==jeu.partie)Object.assign(jeu.partie,preferencesSon(st));
  st=jeu.partie;
  psFraction=jeu.psFraction;
  attenteSupport=jeu.attenteSupport;
  envoyerActionBK(event);
  if(st.voyage>avant){
    const t=territoires.find(t=>avant<t.seuil&&st.voyage>=t.seuil&&!st.accesAnciens?.includes(t.id));
    if(t){const note=t.nom+' disponible dans Territoires !';log(note);toast(note)}
  }
  return r;
}
function preparerCibleBK(){
  const pool=patrouilleBK.game.pool;
  const prises=new Set(bots.map(b=>b.cibleBK));
  return pool.find(t=>!prises.has(t)) || null;
}
function bannirBK(a){
  const jeu=patrouilleBK.game, fin=etapeFinale(), premierBan=st.zone===0&&!F().premier;
  if(jeu.clicks<1)return;
  const cible=jeu.pool.includes(a.cibleBK)?a.cibleBK:(preparerCibleBK()||jeu.pool[0]);
  const type=a.dore&&jeu.flash?.or?'or':a.copie&&jeu.clones?'copie':a.ancien&&jeu.flash?.id==='anciens'?'ancien':'base';
  const event=['h',cible.id,type];
  if(premierBan){
    const p=premierDuZaap({pseudo:a.pseudo,face:a.face,tenue:a.outfit.id,colors:a.colors});
    if(p)event.push([p.pseudo.replace(/[<>&]/g,''),p.face,p.colors]);
  }
  const effet=st.tickets?.effet;
  const r=jouerBK(...event);
  if(effet==='jackpot')$('ticket').hidden=true;
  serie=r.serie;finSerie=time+(jeu.finSerie-jeu.ticks/10);afficherSerie();
  if(jeu.flash?.id==='cadeau')compensation(a,r.kamas,r.lot);
  if(r.copies&&nombreCopies()<maxCopies)navigation.dedoubler(a);
  if(r.voisin){const b=proche(a);if(b){burst(b,'Victime collatérale');remove(b)}}
  if(fin<90&&(a.gen===3||a.gen===8))for(let i=0;i<(a.gen===3?1:3)&&bots.length<populationMax()+6;i++)navigation.populate().renfort=true;
  gainFlottant(a,r.kamas,r.copies?'Clones !':a===porteur?'Butin !':'');
  remove(a);confierBourse();spawnTimer=Math.min(delaiApparition(.32),Math.max(0,spawnTimer));
  if(fin<80)sound(305,.117,'triangle',735);
  if(premierBan){log('Premier ban au Zaap d’Astrub · '+a.pseudo+' · '+a.outfit.label);sauvegarderProgression()}
  else if(st.ban%6===0)log(journalTerritoire());
  if(r.niveau)validerEtage(r.niveau);
  if(fin===99&&pretFusion()&&dernier?.a===a){fusionner(-1);return}
  const palier=etapeFinale();
  if(palier)avancerFinale(palier,fin);
  update();helpChip();
}
function incidentBK(){
  const jeu=patrouilleBK.game,flash=jeu.flash;
  if(evenement?.id!==flash?.id){
    if(evenement)terminerFlash();
    if(flash)ouvrirFlash(incidents.find(a=>a[0]===flash.id));
  }
  if(!flash)return;
  evenement.fin=time+(flash.fin-jeu.ticks)/10;
  afficherFlash();
  if(flash.id==='or'&&bots.filter(a=>a.dore).length<flash.or){
    const a=navigation.populate();a.dore=true;a.walk.legs=100;a.b.classList.add('dore');
    a.b.setAttribute('aria-label','Bot doré, prime ×5');
  }
}
function effetTicketBK(r){
  if(r?.code){
    recuSupport(st.tickets,r.code,r.kamas,r.bans);
    if(r.code==='rafle'||r.code==='reseau'){
      const cibles=bots.filter(a=>!a.dore).slice(0,r.bans);
      for(const a of cibles)remove(a);
    }
    incidentBK();
  }else recuSupport(st.tickets);
  checkUI=-1;update();
}
function messageBK(accepte){
  const controles=fiche().controles;
  jouerBK('message',accepte);
  if(fiche().controle)controleModo();
  else if(fiche().controles>controles)recuModo('Contrôle annulé','Ta protection a fonctionné.');
  else recuModo(accepte?'Virement reçu':'Vendeur banni',accepte?'Le marché est conclu.':'Le vendeur a été exclu de la patrouille.');
  update();
}
function avancerBK(raw){
  resteBK+=raw;
  while(resteBK>=.1&&!paused){
    resteBK-=.1;
    const c=fiche(),offre=c.offre,controle=c.controles,renforts=c.vague,s=st.tickets,t=s?.actif,effet=s?.effet,vague=s?.vague;
    const r=jouerBK('t',1);
    if(c.controle){controleModo();return}
    if(controle!==c.controles)toast('Contrôle annulé · Ta protection a fonctionné.');
    if(c.offre&&!offre)lireMP();
    else if(finModo&&time>=finModo)restaurerModo();
    if(c.vague<renforts&&bots.length<populationMax()+30)navigation.populate().renfort=true;
    if(r?.code)effetTicketBK(r);
    if(!t&&st.tickets?.actif)afficherTicket();
    if(vague&&s.vague<vague&&bots.length<populationMax()+8)navigation.populate().renfort=true;
    if(effet&&!s.effet){$('ticket').hidden=true;finRecu=0}
    if(finRecu&&time>=finRecu){finRecu=0;if(s?.effet)plierSupport(true);else $('ticket').hidden=true}
    if(s?.effet)$('ticketHead').querySelector('span').textContent='Support · '+Math.ceil(s.secondes)+' s';
    incidentBK();
  }
}
function acheterBK(i,tout){
  const debut=st.levels[i],avant=st.cash;
  jouerBK('achat',i,!!tout);
  const p=achats[i][st.levels[i]-1],id=familles[i].id;
  if(id==='affluence'||id==='faille')bots.forEach(a=>{size(a);navigation.sync(a)});
  if(id==='bail')confierBourse();
  log(p.nom+' · '+(st.levels[i]-debut)+' rang(s) · '+fmtKamas(avant-st.cash)+' kamas.');
  sound(470,.18,'triangle',950);checkUI=-1;update();return true;
}
function fusionBK(i){
  jouerBK('fusion',i);sauvegarderProgression();
  if(i===-1){
    habillerFinale(0);update();
    if(F().epilogue)generiqueFinal();else finStudio();
  }else{
    close();reset(patrouilleBK.game);chime();log(mondes[i][0]+' · '+etatsStudio[F().n]);
  }
}
