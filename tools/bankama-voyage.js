// Les bans restent intégralement rémunérés et comptés au classement. Seule
// leur contribution automatique au trajet est plafonnée, même sans voyager.
const dureeTrajetAuto=600;
const seuilVoyage=i=>territoires[i]?.seuil;
function productionVoyage(dt){
 const taux=passive();
 if(taux){
  const i=territoires.findIndex(t=>t.seuil>st.voyage);
  if(i>0){
   const distance=seuilVoyage(i)-seuilVoyage(i-1);
   st.resteVoyage+=Math.min(taux,distance/dureeTrajetAuto)*dt
  }
 }
 return taux*dt
}
function avancerVoyage(n,auto){
 if(auto){
  n=Math.min(n,Math.floor(st.resteVoyage+1e-9));
  st.resteVoyage=Math.max(0,st.resteVoyage-n)
 }
 st.voyage=Math.min(territoires.at(-1).seuil,st.voyage+n)
}

// Replacer la partie au même pourcentage entre les deux anciens seuils.
// Les versions 4 et 6 partageaient le même barème, avec un décalage possible.
function reprendreVoyage(save){
 const version=save.carteVersion,ancien=version===5?seuilsV5:seuilsV4;
 const seuils=version===3?seuilsV3:version===2
  ?[0,40,180,500,1100,2200,4100,7200,12000,20500,33500,51500,80000,120000,180000,270000,400000,600000,850000,1150000]
  :ancien.map((s,i)=>Math.min(seuilsV5[i],Math.max(seuilsV3[i],s-(save.avanceTerritoires||0))));
 const i=seuils.findIndex(s=>s>save.total);
 save.voyage=territoires.at(-1).seuil;
 if(i>0){
  const parcouru=save.total-seuils[i-1],distance=seuilVoyage(i)-seuilVoyage(i-1);
  save.voyage=seuilVoyage(i-1)+Math.floor(parcouru*distance/(seuils[i]-seuils[i-1]))
 }
 save.resteVoyage=0;
 save.carteVersion=versionCarte;
 delete save.avanceTerritoires
}
function normaliseTerritoires(save){
 migrerNowel(save);
 const ancien=['zaap','mines','croca','songes','frigost'];
 const visites=save.seen||[],migration=!save.carteVersion&&visites.length===5;
 if(migration){
  const seuils=[0,40,800,10000,120000];
  save.accesAnciens=ancien.filter((id,i)=>save.total>=seuils[i]);
  save.zone=indexTerritoire(ancien[save.zone]||'zaap')
 }
 if(save.carteVersion!==versionCarte)reprendreVoyage(save);
 save.seen=territoires.map((t,i)=>!i||!!visites[migration?ancien.indexOf(t.id):i]);
 if(!territoires[save.zone]||!accessible(save.zone,save))save.zone=0;
 save.seen[save.zone]=true;
 return save
}
