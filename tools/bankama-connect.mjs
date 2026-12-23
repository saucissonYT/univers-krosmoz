import { readFileSync } from 'node:fs';

// Le jeu de base vient du fichier autonome. Les points d'entrée réseau sont limités
// à la version du site. Les actions normales restent disponibles en mode invité.
export function connecter(code,version){
  function edit(a,b){
    if (!code.includes(a)) throw Error("Point d'entrée Ban’Kama manquant : "+a);
    code=code.replace(a,()=>b);
  }
  const apres=(a,b)=>edit(a,a+b);
  const avant=(a,b)=>edit(a,b+a);
  const js=['sync','patrol','ui'].map(partie=>readFileSync('tools/bankama-'+partie+'.js','utf8')).join('\n');
  avant('function accueillirModo(){',js+'\n');
  edit("const reprise=lireProgression();","let reprise;");
  apres("const dev=parametres.get('dev')==='1',numero=Number(parametres.get('zone'));",`
 const serveur=await demarrerCompteBK(dev);
 if(compteBK.blocage){demarrage.activer();bloquerCompteBK(compteBK.blocage);return}
 if(serveur){
   try {
     const {createPatrol}=await import('/scripts/bankama-engine.js?v=${version}');
     patrouilleBK=createPatrol(serveur);
     st=serveur.partie;
     reprise=serveur;
   }catch{
     demarrage.activer();bloquerCompteBK('Le moteur de jeu n’a pas pu être chargé.');return
   }
 }else reprise=lireProgression();`);
  edit("if(!dev&&!modal.open&&!dernier)accueillirModo();","if(!dev&&!modal.open&&!dernier&&!reseauBK.bloque)accueillirModo();");
  apres("function statutSauvegarde(){","\n if(compteBK.suivi)return statutCompteBK();\n if(compteBK.message)return compteBK.message+(problemeLocal||'');");
  apres("function sauvegarderProgression(remplacer=false){","\n if(compteBK.suivi){synchroniserBK();return}");
  apres("partiePrete=true;","\n if(compteBK.suivi)return;");
  apres("function quitterDev(){","\n if(sessionDev&&!vueJoueur&&reseauBK.dev)return location.replace('/bankama');");
  apres("function close(){","\n if(reseauBK.bloque||reseauBK.changement)return;");
  edit("action('Retour à Univers-Krosmoz',()=>location.assign(","action('Retour à Univers-Krosmoz',async()=>{if(await synchroniserBK())location.assign(");
  edit(":'/'),'secondary retourKrosmoz')",":'/')},'secondary retourKrosmoz')");
  edit("La nouvelle campagne remplace ta partie locale.","La nouvelle campagne remplace ta partie actuelle.${compteBK.suivi?' Tes records de classement sont conservés.':''}");
  avant("const succesValides=[...new Set([...st.succesValides",`if(patrouilleBK){
   jouerBK('studio',entreprise.replace(/[<>]/g,''));close();reset(patrouilleBK.game);sauvegarderProgression();return
  }
  `);
  avant("const debut=st.levels[i],solde=st.cash;", "if(patrouilleBK)return acheterBK(i,tout);\n ");
  edit("st.zone=i;st.seen[i]=true;", "if(patrouilleBK)jouerBK('voyage',i);else{st.zone=i;st.seen[i]=true}");
  avant("if(c.pacte)c.second=id;", "if(patrouilleBK)jouerBK('pacte',id);else ");
  edit("st.cash=roundKamas(st.cash-prix);c.depenseNoir+=prix;c.achats.push(id);", "if(patrouilleBK)jouerBK('marche',id);else{st.cash=roundKamas(st.cash-prix);c.depenseNoir+=prix;c.achats.push(id)}");
  avant("st.cash=roundKamas(st.cash+montant);c.somme+=montant;", "if(patrouilleBK)return messageBK(true);\n ");
  avant("c.record=Math.max(c.record,++c.serie);gain(1,false,0);","if(patrouilleBK)return messageBK(false);\n ");
  avant("function option(label,statut,detail,fn,sure=false,disabled=false){","let indiceDefenseBK=0;\n ");
  edit("const b=action('',()=>{if(c.controle&&b.isConnected)fn()},'defenseModo'",`const choix=indiceDefenseBK++;
   const b=action('',()=>{
     if(!c.controle||!b.isConnected)return;
     if(!patrouilleBK)return fn();
     const ok=jouerBK('defense',choix);
     c.controle=true;
     verdict(ok?'Affaire classée':choix===4?'Sanction réduite':'Sanction disciplinaire',
       ok?'Le contrôleur accepte ton explication.':choix===4?'Tes aveux ont réduit la sanction de moitié.':'Ton explication n’a pas convaincu le contrôleur.');
     synchroniserBK();
   },'defenseModo'`);
  avant("f.og-=prix;f.depense+=prix;f.rangs[i]++;","if(patrouilleBK)jouerBK('shop',i);else{");
  apres("f.og-=prix;f.depense+=prix;f.rangs[i]++;","}");
  edit("const offres=tirerMondes(),niveau=", "const offres=patrouilleBK?jouerBK('offres'):tirerMondes(),niveau=");
  avant("recuperer('all');\n if(!libre){","if(patrouilleBK)return fusionBK(i);\n ");
  edit("retirerGenerique();F().epilogue=false;", "retirerGenerique();if(patrouilleBK&&F().epilogue)jouerBK('generique',0);else F().epilogue=false;");
  apres("function recuperer(id){",`
 if(patrouilleBK){
   const pts=jouerBK('succes',id);
   if(pts){navDraw();helpChip();chime();synchroniserBK()}
   return pts
 }`);
  avant("const code=courriersSupport[t.id][2+i];","if(patrouilleBK)return effetTicketBK(jouerBK('ticket',i));\n ");
  edit("function compensation(a,somme){","function compensation(a,somme,lotBK){");
  edit("if(jetons.size>=(W<540?6:12)){","if(!patrouilleBK&&jetons.size>=(W<540?6:12)){");
  avant("progresFlash();j.remove();st.cash=","if(patrouilleBK){j.remove();gainFlottant(a,jouerBK('lot',lotBK));update();return}\n  ");
  edit("const outfit=source?.outfit??tenue??tenueLocale();",`const cibleBK=patrouilleBK&&preparerCibleBK();
 const outfit=cibleBK&&!portrait&&!source&&!tenue?tenuesLocales()[cibleBK.slot]:source?.outfit??tenue??tenueLocale();`);
  avant("b.dataset.pseudo=a.pseudo;","if(cibleBK)a.cibleBK=cibleBK;\n ");
  avant("if(!source&&F().n&&Math.random()", "if(patrouilleBK){if(!source&&cibleBK?.gen)equipeGeneration(a,cibleBK.gen)}else ");
  edit("if(!source&&!portrait&&!a.gen)generationSonges(a);", "if(!patrouilleBK&&!source&&!portrait&&!a.gen)generationSonges(a);");
  edit("porteur=candidats[Math.floor(Math.random()*candidats.length)];",`porteur=patrouilleBK?candidats.find(a=>a.cibleBK?.id===patrouilleBK.game.porteur):candidats[Math.floor(Math.random()*candidats.length)];
 if(!porteur)return;`);
  apres("if(defenseBot(a))return;","\n if(patrouilleBK)return bannirBK(a);");
  edit("st.corruption=dossier(st.corruption);\n initSupport();","if(!patrouilleBK)st.corruption=dossier(st.corruption);\n initSupport();");
  edit("horlogeModo(raw);","if(patrouilleBK)avancerBK(raw);else horlogeModo(raw);");
  edit("time+=raw;F().temps+=raw;survolTerrain();","time+=raw;if(!patrouilleBK)F().temps+=raw;survolTerrain();");
  edit("tempsFusion(raw);","if(!patrouilleBK)tempsFusion(raw);");
  avant("if(etapeServices()<80)horlogeFlash();","if(!patrouilleBK){\n ");
  avant("const vitesseSupport=st.tickets?.effet", "}\n ");
  return code;
}
