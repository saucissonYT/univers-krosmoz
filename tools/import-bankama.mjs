// node tools/import-bankama.mjs "D:\banhammer\index.html"
// Importer le jeu d'origine, jamais une sauvegarde de joueur.
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { Script } from "node:vm";
import { repartirTenues } from "./bankama-atlas.mjs";
import { construireMoteur } from "./bankama-rules.mjs";
import { connecter } from "./bankama-connect.mjs";
import { integrerMinage } from "./bankama-minage.mjs";

const source = readFileSync(process.argv[2] || "D:/banhammer/index.html", "utf8").replace(/\r\n?/g, "\n");
const dossier = "assets/jeux/bankama";
const fichiers = new Map();
const hash = contenu => createHash("sha256").update(contenu).digest("hex").slice(0, 10);

function remplacer(texte, avant, apres) {
  if (!texte.includes(avant)) throw new Error("Format Ban’Kama inattendu pour " + avant);
  return texte.replace(avant, () => apres);
}

function remplacerBloc(texte, debut, suite, contenu = "") {
  const i = texte.indexOf(debut);
  const j = texte.indexOf(suite, i + debut.length);
  if (i < 0 || j < 0) throw new Error("Bloc Ban’Kama introuvable entre " + debut + " et " + suite);
  return texte.slice(0, i) + contenu + texte.slice(j);
}

if (!source.includes('<script id="data" type="application/json">null</script>') ||
    !source.includes('data-partie=""')) throw new Error("Le jeu doit être vierge.");

function media(nom, base64) {
  fichiers.set(nom, Buffer.from(base64, "base64"));
  return "/" + dossier + "/" + nom;
}

// Les visuels du sélecteur sont aussi utilisés par le jeu.
const paysage = source.match(/id="paysageDepart"[^>]+src="([^"]+)"/)[1];
const marteau = source.match(/id="bk-hammer-art"[^>]+href="([^"]+)"/)[1];
let html = source.replace(/data:(?:image|font)\/(webp|png|ttf);base64,([a-zA-Z0-9+/=]+)/g,
  (url, extension, contenu) => {
    const nom = url === paysage ? "paysage" : url === marteau ? "marteau" : hash(contenu);
    return media(nom + "." + extension, contenu);
  });
html = html.replace(/(<script type="audio\/mpeg" id="(piste-[a-f0-9]+)">)([^<]+)<\/script>/g,
  (_, ouverture, id, contenu) => ouverture + media(id + ".mp3", contenu) + "</script>");

const debut = html.indexOf("<script>");
if (debut < 0) throw new Error("Script de jeu absent.");
let code = html.slice(debut + "<script>".length, html.lastIndexOf("</script>"));
html = html.slice(0, debut);

// Sortir aussi les données de navigation du HTML pour bénéficier du cache du script.
for (const id of ["cartesData", "astrubData", "craData"]) {
  const bloc = html.match(new RegExp('<script id="' + id + '" type="application/json">([^<]+)</script>'));
  const acces = id === "craData" ? "document.getElementById" : "$";
  if (id === "craData") {
    const cra = JSON.parse(bloc[1]);
    const anciennesPlanches = cra.equipment.sheets;
    await repartirTenues(cra.equipment, url => fichiers.get(url.split("/").pop()), contenu => {
      const nom = "tenue-" + hash(contenu) + ".webp";
      fichiers.set(nom, contenu);
      return "/" + dossier + "/" + nom;
    });
    for (const url of anciennesPlanches) fichiers.delete(url.split("/").pop());
    bloc[1] = JSON.stringify(cra);
  }
  code = remplacer(code, "JSON.parse(" + acces + "('" + id + "').textContent)", bloc[1]);
  html = html.replace(bloc[0], "");
}

// Les équipements et les pistes MP3 ont désormais une URL sur le site.
code = remplacerBloc(code, " if(window.createImageBitmap&&", " const image=sourceImage(url);");
code = remplacerBloc(code, "   const texte=$('piste-'+id).textContent;", "   const lecteur=new Audio(url)",
  "   const url=$('piste-'+id).textContent;\n");
code = remplacer(code, ";URL.revokeObjectURL(p.url)", "");
code = remplacer(code, "piste={id,url,lecteur,source,gain}", "piste={id,lecteur,source,gain}");
code = remplacer(code, "async function prepareCra(){", `
const tenuesEnCours=new Map();
craData.equipmentImage=[];
// Une tenue par image pour ne charger que les tenues du territoire actif.
const planchesParTenue=craData.equipment.sets.map(t=>[...new Set(Object.values(t.fixed).map(r=>r[7]))]);
function chargerPlanche(i){
 if(!tenuesEnCours.has(i)){
  const attente=plancheEquipement(craData.equipment.sheets[i]).then(image=>{
   craData.equipmentImage[i]=image
  }).finally(()=>tenuesEnCours.delete(i));
  tenuesEnCours.set(i,attente)
 }
 return tenuesEnCours.get(i)
}
function chargerTenue(set){
 const requises=planchesParTenue[set-2]||[];
 const manquantes=requises.filter(i=>!craData.equipmentImage[i]);
 if(manquantes.length)return Promise.all(manquantes.map(chargerPlanche))
}
function chargerTenues(zone){
 const locales=tenuesParZone[zone].map(t=>t.set);
 const requises=new Set(locales.flatMap(set=>planchesParTenue[set-2]||[]));
 // redraw a déjà retiré les bots de la carte précédente.
 craData.equipmentImage.forEach((image,i)=>{
  if(!requises.has(i)){
   image.close?.();
   delete craData.equipmentImage[i]
  }
 });
 return Promise.all(locales.map(chargerTenue))
}
async function prepareCra(zone){`);
code = remplacer(code, "const equipment=craData.equipment.sheets.map(plancheEquipement);",
  "const equipment=chargerTenues(zone);");
code = remplacer(code, "const [planches]=await Promise.all([Promise.all(equipment),",
  "await Promise.all([equipment,");
code = remplacer(code, " craData.equipmentImage=planches;\n", "");
code = remplacer(code, "a.wear=closet[a.outfit.set];", `const set=a.outfit.set;
 const attente=chargerTenue(set);
 // Une ancienne tenue peut aussi revenir avec le tout premier bot.
 a.wear=closet[attente?0:set];
 if(attente)attente.then(()=>{
  if(!a.sheet||!a.b.isConnected||a.outfit.set!==set)return;
  a.wear=closet[set];a.drawn='';pose(a)
 },()=>{});
 `);
code = remplacer(code, "navigation=cartes.install();resize();", `navigation=cartes.install();resize();
 chargerTenues(st.zone).catch(()=>log('Chargement incomplet des équipements.'));`);
code = remplacer(code, "prepareCra(),", "prepareCra(zone),");
code = remplacer(code, "cartes.prepare()", "cartes.prepare(zone)");
code = remplacer(code, "Les planches de personnages, le Zaap et les miniatures sont partagés par toutes les cartes.",
  "Décoder les tenues et la miniature du territoire de départ.");

// Partager le décodage d'un aperçu entre le menu et la carte, sans précharger les 19 autres.
const preparation = code.match(/ function anticiper\(zone\)\{[\s\S]*? function miniature\(el,i,unit\)\{/);
if (!preparation) throw new Error("Initialisation des cartes introuvable.");
code = remplacer(code, preparation[0], ` function anticiper(zone){
  if(zone)decor(zone)
 }
 const vuesEnCours=new Map();
 function prepare(zone){
  if(!zone)return;
  const m=banque[zone-1];
  if(vues.has(m.level))return;
  if(!vuesEnCours.has(m.level)){
   const im=sourceImage(m.mini);
   const pret=decoder(im).then(()=>vues.set(m.level,im)).finally(()=>vuesEnCours.delete(m.level));
   vuesEnCours.set(m.level,pret)
  }
  return vuesEnCours.get(m.level)
 }
 function miniature(el,i,unit){
  el.dataset.carte=String(i);
  const attente=prepare(i);
  if(attente){
   attente.then(()=>{
    if(el.dataset.carte===String(i))miniature(el,i,unit)
   },()=>{});
   return
  }`);
code = remplacer(code, "function peindre(){\n   const base=fond.getContext('2d');",
  "function peindre(){\n   if(!source)return;\n   const base=fond.getContext('2d');");
// Accueil de la version intégrée avec le dialogue, le décor et les sprites du jeu.
// Le K du jeu (PNG de 32 px) est agrandi dans le guide. Garder ici son tracé en SVG.
html = remplacer(html, '<symbol id="bk-p-kamas"', `<linearGradient id="bk-or-accueil" x2="0" y2="1">
 <stop stop-color="#ffe964"/><stop offset=".5" stop-color="#f8d321"/>
 <stop offset=".5" stop-color="#df9810"/><stop offset="1" stop-color="#ffbf13"/>
</linearGradient>
<symbol id="bk-p-kamas-accueil" viewBox="0 0 64 64">
 <path d="M17 13H28V29H30L41 13H53L40 29H51V35H40L53 51H41L30 35H28V51H17V35H11V29H17Z"
  fill="url(#bk-or-accueil)" stroke="#583512" stroke-width="2.4" stroke-linejoin="round"/>
 <path d="M19 27V15H26M33 28L42 15H49M13 31H49" fill="none" stroke="#fff4a3" stroke-width="1.6"/>
</symbol>
<symbol id="bk-p-kamas"`);
html = remplacer(html, "</style>", `
dialog#modal:has(.accueilModo){max-width:min(95vw,680px);max-height:96svh;--pad:clamp(14px,3vw,28px);--pad-y:20px}
#modal:has(.accueilModo) .dialogtop{margin-bottom:0}
#modal:has(.accueilModo) #dt{font-size:clamp(18px,4vw,25px)}
#dialogbody:has(.accueilModo){gap:16px}
#dialogbody:has(.accueilModo) .primary{font-size:17px;padding-block:14px}
.accueilModo{
 position:relative;overflow:hidden;display:flex;align-items:center;
 margin:0 calc(-1 * var(--pad));height:clamp(105px,18svh,148px);padding:0 6% 0 34%;background:#687a41
}
#decorAccueil{object-fit:cover;object-position:50% 34%}
#craAccueil{inset:auto auto 0 18%;translate:-50% 0;width:auto;height:100%;filter:drop-shadow(0 2px 2px #33271655)}
.accueilModo .bubble{position:relative;inset:auto;translate:none;max-width:100%;padding:12px 16px;font-size:17px}
.accueilModo .bubble:after{left:-6px;bottom:35%;transform:rotate(45deg)}
.gestesModo{list-style:none;padding:0;margin:0;display:grid;gap:18px}
.gestesModo li{display:flex;align-items:center;gap:18px;font-size:16px;line-height:1.4;color:#48534d;text-wrap:pretty}
.gestesModo .picto{width:50px;height:50px}
.gestesModo b{display:block;font-size:19px;letter-spacing:-.03em}
.sauvegardeAccueil{display:flex;align-items:center;justify-content:center;gap:10px;padding:10px 12px;background:#e9eee2;border-radius:8px;color:#394b35;font-size:14px;line-height:1.4}
.sauvegardeAccueil .picto{width:26px;height:26px}
.masquerAccueil{display:flex;align-items:center;justify-content:center;gap:8px;font-size:14px;color:var(--muted);cursor:pointer}
.masquerAccueil input{margin:0;width:17px;height:17px;accent-color:#688500;cursor:pointer}
#dialogbody .retourKrosmoz{gap:10px;padding:7px 10px;background:#080810;border:1px solid #c9a84c;color:#e8c97a}
#dialogbody .retourKrosmoz::before{content:"";flex:none;width:29px;height:29px;background:url("/assets/ui/logo-krosmoz.webp") center / contain no-repeat}
#dialogbody .retourKrosmoz:is(:hover,:focus-visible){background:#191925;color:#f6f2e7;border-color:#e8c97a}
dialog#modal:has(.retourKrosmoz){max-height:96svh}
@media(max-width:600px),(max-height:660px){
 dialog#modal:has(.accueilModo){--pad-y:14px}
 #dialogbody:has(.accueilModo){gap:11px}
 #dialogbody:has(.accueilModo) .primary{font-size:15px;padding-block:11px}
 .accueilModo{height:clamp(88px,13svh,112px);padding-right:4%;padding-left:36%}
 .accueilModo .bubble{font-size:14px;padding:9px}
 .gestesModo{gap:12px}
 .gestesModo li{gap:11px;font-size:14px}
 .gestesModo b{font-size:16px}
 .gestesModo .picto{width:38px;height:38px}
 .sauvegardeAccueil{font-size:13px;padding:8px 10px}
 .masquerAccueil{font-size:13px}
}
@media(max-width:359px){
 .gestesModo li{font-size:13px}
 .gestesModo{gap:9px}
 .gestesModo .picto{width:34px;height:34px}
 .sauvegardeAccueil{font-size:12px;padding:7px}
}
@media(max-height:640px){
 #dialogbody:has(.retourKrosmoz){gap:6px}
 #dialogbody:has(.retourKrosmoz) .mixage{gap:4px;padding-block:7px}
 #dialogbody:has(.retourKrosmoz) p{margin:0}
}
@media(min-width:560px) and (max-height:560px){
 #dialogbody:has(.retourKrosmoz){grid-template-columns:1fr 1fr;grid-auto-flow:dense;column-gap:12px}
 #dialogbody:has(.retourKrosmoz) > :not(button){grid-column:1}
 #dialogbody:has(.retourKrosmoz) .mixage{grid-row:span 2}
 #dialogbody:has(.retourKrosmoz) > button{grid-column:2}
}
@media(max-height:560px){
 dialog#modal:has(.retourKrosmoz){--pad:12px;--pad-y:7px;max-width:min(96vw,780px)}
 #modal:has(.retourKrosmoz) .dialogtop{padding-block:5px}
 #dialogbody:has(.retourKrosmoz){font-size:13px;row-gap:5px}
 #dialogbody:has(.retourKrosmoz) #tempsPause{font-size:12px;padding:6px 8px;gap:6px}
 #dialogbody:has(.retourKrosmoz) #tempsPause time{font-size:13px}
 #dialogbody:has(.retourKrosmoz) .mixage input{height:20px}
 #dialogbody:has(.retourKrosmoz) > button{display:flex;align-items:center;min-height:35px;font-size:clamp(12px,2.1vw,14px);padding:5px}
 .accueilModo{display:none}
 dialog#modal:has(.accueilModo){--pad-y:8px}
 #modal:has(.accueilModo) .dialogtop{padding-block:6px}
 .gestesModo{gap:5px}
 .gestesModo li{font-size:13px;gap:10px;line-height:1.32}
 .gestesModo b{font-size:14px}
 .gestesModo .picto{width:32px;height:32px}
 #dialogbody:has(.accueilModo){padding-top:7px;gap:7px}
 .sauvegardeAccueil{padding:4px 8px}
 .sauvegardeAccueil .picto{width:21px;height:21px}
}
</style>`);
const dernierBoutonPause = "action('Recréer l’entreprise',()=>recreerEntreprise(pause),'secondary')";
code = remplacer(code, dernierBoutonPause, dernierBoutonPause + `;
 action('Retour à Univers-Krosmoz',()=>location.assign(location.protocol==='file:'?'https://univers-krosmoz.fr/':'/'),'secondary retourKrosmoz')`);
code = remplacer(code, "async function lancerJeu(){", `
function accueillirModo(){
 const cle='bankama:masquerAccueil';
 try{if(localStorage.getItem(cle)==='1')return}catch{}
 const voyage=accessible(1)?'Chaque ban manuel rapporte un point de voyage. Les bans automatiques font aussi avancer la jauge, à vitesse limitée.':
  'Un ban manuel vaut un point de voyage. À '+nums.format(seuilVoyage(1))+' points, direction les Mines d’Astrub !';
 open('Bienvenue sur Ban’Kama !',
  '<div class="accueilModo" aria-hidden="true"><canvas id="decorAccueil"></canvas>'+
  '<canvas id="craAccueil" width="240" height="216"></canvas>'+
  '<span class="bubble">Moi, un bot ? Je joue juste 25 h par jour !</span></div>'+
  '<ul class="gestesModo">'+
  '<li>'+hammer+'<span><b>À toi de jouer, modo !</b>Clique sur les Crâ pour les bannir et gagner des kamas.</span></li>'+
  '<li>'+icon('kamas-accueil')+'<span><b>Améliore ta patrouille</b>Dépense tes kamas pour bannir plus de bots par clic et débloquer les bans automatiques.</span></li>'+
  '<li>'+icon('map')+'<span><b>Explore les '+territoires.length+' territoires</b>'+voyage+'</span></li>'+
  '</ul><div class="sauvegardeAccueil">'+icon('save')+'<span id="etatLocal" role="status">'+statutSauvegarde()+'</span></div>');
 paysage($('decorAccueil'),0,1);
 const ctx=$('craAccueil').getContext('2d');
 ctx.setTransform(1.8,0,0,1.8,120,338);
 drawCra(ctx,craData,craData.model,craData.fixedImage,craData.standard,'w2',3,closet[0][0],7);
 const jouer=action(st.total?'Reprendre la partie':'Jouer',close);
 if(!problemeLocal){
  body.insertAdjacentHTML('beforeend','<label class="masquerAccueil"><input type="checkbox">Ne plus afficher au démarrage</label>');
  body.querySelector('.masquerAccueil input').onchange=e=>{
   try{localStorage.setItem(cle,e.target.checked?'1':'0')}
   catch{e.target.checked=false;toast('Préférence non enregistrée dans ce navigateur.')}
  }
 }
 jouer.focus({preventScroll:true})
}
async function lancerJeu(){`);
code = remplacer(code, " activerSauvegarde();", ` activerSauvegarde();
 // Un contrôle interne ou la scène finale en cours restent prioritaires.
 if(!dev&&!modal.open&&!dernier)accueillirModo();`);

// L’édition web conserve les sauvegardes locales existantes, sans lecture ni écriture de fichiers.
code = remplacer(code, "const initial='<!doctype html>\\n'+document.documentElement.outerHTML;\n", "");
code = remplacer(code, "  action('Exporter ma partie normale (HTML)',saveMenu,'secondary');\n", "");
code = remplacer(code, "action('Exporter ma partie (HTML)',saveMenu,'secondary');",
  "boutonDiscord();");
code = remplacer(code, "action('Charger une partie',choisirPartie,'secondary');",
  "action('Classement',ouvrirClassement,'secondary');");
code = remplacer(code, "// Seule la partie normale peut être sauvegardée ou exportée.\n", "");
code = remplacerBloc(code, "<p><b>Sauvegarde automatique.</b>", "Les gains passifs s’arrêtent",
  "<p><b>Sauvegarde automatique.</b> Ta partie reste dans ce navigateur. Connecte-toi à Discord depuis la barre du haut ou le menu pause pour la retrouver sur un autre appareil et apparaître au classement. ");
code = remplacerBloc(code, "function snapshot(){", "const cleLocale=");
code = remplacerBloc(code, "const indisponible='Stockage du navigateur", "let dernierEtat=", `const indisponible='Stockage du navigateur indisponible. Ta progression locale ne peut pas être enregistrée.';
const illisible='Sauvegarde locale illisible ou incompatible. Elle reste intacte tant que tu ne recommences pas.';
const conflit='Partie modifiée dans un autre onglet. Sauvegarde suspendue ici. Recharge la page pour reprendre la dernière partie enregistrée.';
`);
code = remplacer(code, "annuler un import ou une remise à zéro", "annuler une remise à zéro");
code = remplacerBloc(code, "// Une ancienne copie contient un jeu entier.", "function validerPartie(donnees){");
code = remplacerBloc(code, "function choisirPartie(){", "function paysage(el,i,unit=1.8)");

// La carte, la jauge et le moteur classé utilisent les mêmes distances.
const seuilsVoyage = [0,350,2100,5700,12500,23000,39000,63000,98000,145000,
  205000,280000,375000,500000,665000,880000,1180000,1600000,2200000,3100000];
let territoire = 0;
code = remplacer(code, "const versionCarte=6;", "const versionCarte=7;");
code = code.replace(/\bseuil:\d+/g, () => "seuil:" + seuilsVoyage[territoire++]);
if (territoire !== seuilsVoyage.length) throw Error("Nombre de territoires inattendu");
code = remplacer(code, '"seuil":1650000', '"seuil":' + seuilsVoyage.at(-1));
code = remplacerBloc(code, "// Conserver la fraction parcourue", "// Un contrôle explicite",
  readFileSync("tools/bankama-voyage.js", "utf8") + "\n");
code = remplacer(code, "etat.total>=seuilVoyage(i,etat)", "etat.voyage>=seuilVoyage(i)");
code = remplacer(code, "avanceTerritoires:0", "voyage:0,resteVoyage:0");
code = remplacer(code, "[3,4,5,versionCarte]", "[3,4,5,6,versionCarte]");
code = remplacer(code, "partie.carteVersion===versionCarte&&Number.isSafeInteger(ancien.avanceTerritoires)",
  "partie.carteVersion<versionCarte&&Number.isSafeInteger(ancien.avanceTerritoires)");
code = remplacer(code, "psFraction+=passive()*raw", "psFraction+=productionVoyage(raw)");
code = remplacer(code, "const a=st.total;st.total+=n;", "const a=st.voyage;avancerVoyage(n,auto);st.total+=n;");
code = remplacer(code, "a<seuil&&st.total>=seuil", "a<seuil&&st.voyage>=seuil");
code = remplacer(code, "zone:19,total:territoires[19].seuil", "zone:19,voyage:territoires[19].seuil,total:territoires[19].seuil");
code = remplacer(code, "st.total=Math.max(st.total,territoires[19].seuil);", "st.voyage=territoires[19].seuil;st.total=Math.max(st.total,st.voyage);");
code = remplacer(code, "<b>Explore les 20 territoires.</b> Après",
  "<b>Explore les 20 territoires.</b> Chaque ban manuel rapporte un point de voyage. La jauge indique le trajet entre deux territoires. Les bans automatiques la font avancer de 10 % par minute au maximum. Ils rapportent toujours autant de kamas et comptent tous au classement.</p>\n<p>Après");
code = remplacer(code, "nums.format(st.total)+' bans'", "nums.format(st.voyage)+' pts de voyage'");
code = remplacer(code, "nums.format(seuilVoyage(i))+' bans requis'", "nums.format(seuilVoyage(i))+' points de voyage requis'");
code = remplacer(code, "nums.format(seuilVoyage(i))+' bans'", "nums.format(seuilVoyage(i))+' pts'");
code = remplacerBloc(code, "const goal=seuilVoyage(st.zone+1);", "if(st.zone===19){", `const goal=seuilVoyage(st.zone+1),depart=seuilVoyage(st.zone);
 const distance=goal-depart,parcouru=Math.max(0,st.voyage-depart);
 const p=!goal||accessible(st.zone+1)?100:parcouru*100/distance;
 $('fill').style.width=p+'%';
 $('percent').textContent=!goal?'100 %':p>=100?'Débloqué !':Math.floor(p)+' %';
 $('objective').textContent=!goal?'20 / 20 territoires':st.voyage<goal&&p===100?'Accès conservé':fmt(Math.min(distance,parcouru))+' / '+fmt(distance)+' pts';
 if(goal)$('goal').title='Points de voyage · 1 point par ban manuel · 10 % du trajet par minute maximum en automatique';
 `);

const moteur = construireMoteur(code);
code = connecter(code,hash(moteur));
code = integrerMinage(code);

// Conserver le curseur natif, y compris dans les boîtes de dialogue.
html = remplacerBloc(html, "/* Le losange reste sur le pixel", "/* Les pactes laissent la silhouette");
html = remplacer(html, ",#marteauSouris", "");
code = remplacerBloc(code, "// Le marteau est purement visuel.", "// Même cible pour le contour blanc");
code = remplacerBloc(code, "  // Le dialogue natif passe au-dessus", " }\n modal.scrollTop=0;");
code = remplacerBloc(code, "\n if(curseur.showPopover)curseur.removeAttribute", "\n}");

html = remplacer(html, '<div class="row tools">', '<div class="row tools">'+
  '<button type="button" id="navClassement" aria-haspopup="dialog">Classement</button>'+
  '<button class="round" type="button" id="navDiscord" title="Mon compte Discord" aria-label="Mon compte Discord" aria-haspopup="dialog"></button>');
const discord = readFileSync("scripts/site-common.js","utf8").match(/label: "Discord",\s*href: "[^"]+",\s*path: "([^"]+)"/);
if(!discord) throw Error("Pictogramme Discord absent du site.");
html = remplacer(html, '<symbol id="bk-p-kamas"', `<symbol id="bk-p-discord" viewBox="0 0 24 24"><path fill="currentColor" fill-rule="evenodd" d="${discord[1]}"/></symbol>
<symbol id="bk-p-kamas"`);
html = remplacer(html, "</style>", readFileSync("tools/bankama-ui.css","utf8")+"\n</style>");

// En aperçu statique sans redirections, conserver la même URL et la même clé
// de sauvegarde que sur le serveur qui connaît la route /bankama.
const jeu = [
  "// Généré par tools/import-bankama.mjs",
  "if (/^\\/pages\\/jeux\\/bankama(?:\\.html)?$/.test(location.pathname)) {",
  "  history.replaceState(null, '', '/bankama' + location.search + location.hash);",
  "}",
  "function banKama(){" + code + "}",
  "banKama();",
  ""
].join("\n");
new Script(jeu);
html = remplacer(html, "</title>", '</title>\n<link rel="canonical" href="https://univers-krosmoz.fr/bankama">\n' +
  '<meta name="description" content="Devenez modérateur dans Ban’Kama. Bannissez les bots au Zaap d’Astrub, gagnez des kamas et parcourez 20 territoires.">\n');
html += '<script id="bankama-script" src="/scripts/bankama.js?v=' + hash(jeu) + '"></script>\n</body></html>\n';

mkdirSync(dossier, { recursive: true });
for (const [nom, contenu] of fichiers) writeFileSync(dossier + "/" + nom, contenu);
writeFileSync("scripts/bankama.js", jeu);
writeFileSync("scripts/bankama-engine.js", moteur);
writeFileSync("pages/jeux/bankama.html", html);
console.log("Ban’Kama importé avec " + fichiers.size + " ressources.");
