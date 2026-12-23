import { readFileSync } from "node:fs";

// Même barème pour le mode local et le mode classé. Les fonctions retenues ici
// ne dépendent ni de la carte animée ni du DOM. Une évolution du jeu source doit
// échouer à l'import si un des repères disparaît.
export function construireMoteur(code) {
  function entre(a,b){
    const i=code.indexOf(a), j=code.indexOf(b,i+1);
    if(i<0||j<0) throw Error("Règle de jeu absente : "+a+" / "+b);
    return code.slice(i,j).trim();
  }
  const visages=JSON.parse(entre("const craData=", ";\n").slice("const craData=".length)).heads.length;
  const extrait = [
    "const craData={heads:{length:"+visages+"}};",
    entre("const outfits=[","const totalWeight="),
    entre("const roundKamas=","function delaiApparition"),
    entre("const versionCarte=","// La fréquence et la prime").replace("chatZaap.messages", "[]"),
    entre("function migrerNowel(","const catalogue="),
    entre("const prixRetires=","function valeur(id,"),
    entre("function preferencesSon(","Object.assign(st,preferencesSon(st));"),
    entre("function nomStudio(","function recreerEntreprise("),
    entre("function premierDuZaap(","function souvenirDuZaap("),
    entre("const effetsChrono=","let attenteSupport,"),
    entre("function validerPartie(","if(ancien.gear){")+"\n normaliseAchats(partie);return normaliseTerritoires(partie)\n}",
    entre("const catalogue=","// Rembourser les rangs"),
    entre("function valeur(id,","let evenement=null"),
    entre("const grades=[","function scoreModo("),
    entre("const forceBrute=","function buy("),
    entre("const incidents=[","function prestigeUI("),
    entre("const rayonsFermes=","function actualiserFermetures(").split("\n")[0],
    entre("function releveCampagne(","function contenuBilan("),
    entre("function progressionSonges(","function validerEtage("),
    entre("function succesFusion(","let st=normaliseTerritoires"),
    entre("const sectionsSucces=","function navDraw("),
    entre("function cours()","function spawn("),
    entre("const dossiersSupport=","const choixSupport="),
    entre("const verdictSupport=","function bilanSupport("),
    entre("function enregistrerReponse(","function resoudreSupport(")
  ].join("\n").replaceAll("Math.random()", "random()");
  const tir = entre("st.ban++;\n // Conserver les cinquièmes","const chance=valeur('semelles')")
    .replaceAll("Math.random()", "random()")
    .replace("porteur===a","a.porteur")
    .replace("afficherSerie()","")
    .replace("finirEffetSupport(st.tickets)","finEffet()")
    .replace("compensation(a,kamas)","game.lots.push(kamas)");
  const fusion = entre("if(!libre){\n const c=fiche();f.og+=","close();reset();sauvegarderProgression();chime()")
    .replace("habillerFinale(0);update();sauvegarderProgression();","")
    .replace("if(f.epilogue)generiqueFinal();else finStudio();","")
    .replace("...preferencesSon(st)","...volumesInitiaux");
  const support=entre("const solde=st.cash,total=st.total;\n const base=revenuRegulier();","checkUI=-1;update();recuSupport(s,code")
    .replaceAll("Math.random()", "random()")
    .replace("const cibles=bots.filter(a=>!a.dore).slice(0,n);","const nombre=Math.min(effectif(),n);")
    .replace("for(const a of cibles)remove(a);","")
    .replace("gain(cibles.length,false,somme)","gain(nombre,false,somme)")
    .replaceAll("bots.length","effectif()")
    .replace("ouvrirFlash(incidents.find(([id])=>id===code))","ouvrirIncident(code)");
  const modele=readFileSync("tools/bankama-core.js","utf8");
  const resultat=modele.replace("/* REGLES */",()=>extrait).replace("/* FRAPPE */",()=>tir)
    .replace("/* FUSION */",()=>fusion).replace("/* TICKET */",()=>support);
  if(/\bdocument\.|\bwindow\.|Math\.random\(/.test(resultat)) throw Error("Moteur classé non déterministe");
  return "// Généré par tools/import-bankama.mjs à partir des règles du jeu et de tools/bankama-core.js.\n"+resultat;
}
