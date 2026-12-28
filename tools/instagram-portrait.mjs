// node tools/instagram-portrait.mjs kerubim-crepin "Le premier bluff de Papycha" "Kérubim Crépin"
import { existsSync, readFileSync, writeFileSync, mkdtempSync, mkdirSync, unlinkSync, rmdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { execFileSync } from "node:child_process";

const [slug, ...args] = process.argv.slice(2);
const series = slug === "--serie";
const cards = [
  ["abysses-sufokia", "Abysses de Sufokia", "Sous les eaux du Monde des Douze"],
  ["brassica", "Brassica", "Le secret de l’héritier de Bonta"],
  ["ecaflipus", "Ecaflipus", "Les miausolées du dieu Écaflip"],
  ["bilbyza", "Bilbyza", "Les secrets du Grand Glucide"],
  ["bibliotemple", "Bibliotemple", "Le sanctuaire des Mérydes"],
  ["domaine-sauvage", "Domaine Sauvage", "Sur les terres du Bworkball"],
  ["crocuzko", "Crocuzko", "L’île où le soleil ne se lève plus"],
  ["foire-du-trool", "Foire du Trool", "Frissons et jeux de hasard à Cania"],
  ["arbre-vagabonds", "Arbre des Vagabonds", "Une halte entre deux dimensions"],
  ["enutrosor", "Enutrosor", "Le coffre-fort du dieu Enutrof"],
  ["kabrok", "Kabrok", "Sous le masque du Corbeau Noir"],
  ["bakara-jurgen", "Bakara Jurgen", "Le prix de la vengeance"],
  ["kriss-la-krass", "Kriss la Krass", "Des plages de Sidimote au Boufbowl"],
  ["grany-smisse", "Grany Smisse", "Le Roublard devenu Chacha"],
  ["percimol", "Percimol", "L’héritier de l’Épouvantail"],
  ["missiz-frizz", "Missiz Frizz", "La forgemage de Frigost"],
  ["simone", "Simone", "La gouvernante et le Shushu"],
  ["maskemane", "Maskemane", "Sauvé par le Masque du Pleutre"],
  ["atcham-crepin", "Atcham Crépin", "Un piège pour Kérubim"]
];
if (series) {
  for (const [id, name, subtitle] of cards) {
    if (args.length && !args.includes(id)) continue;
    execFileSync(process.execPath, [process.argv[1], id, subtitle, name, "--illustration"], { stdio: "inherit" });
  }
  process.exit(0);
}
const custom = args.includes("--illustration");
const region = cards.slice(0, 10).some(([id]) => id === slug);
if (/^\d+$/.test(args[0]) && args.length > 1) args.shift();
const [subtitle, title] = args;
if (!/^[a-z0-9-]+$/.test(slug || "") || !subtitle) {
  throw Error('Usage : node tools/instagram-portrait.mjs <personnage> "Sous-titre" ["Nom"]');
}
const page = readFileSync("pages/" + (region ? "regions/" + slug + "-biographie" : "personnages/" + slug) + ".html", "utf8");
const photo = custom ? "output/instagram/illustrations/" + slug + ".png"
  : page.match(/<meta property="og:image" content="https:\/\/univers-krosmoz\.fr\/(assets\/[^"?]+)/)?.[1];
const name = title || page.match(/<h1[^>]*>([^<]+)<\/h1>/)?.[1];
if (!photo || !name) throw Error("Portrait ou titre absent de la fiche.");
const uri = (path, mime) => "data:" + mime + ";base64," + readFileSync(path).toString("base64");
const inputs = {
  photo: uri(photo, "image/" + photo.split(".").pop()),
  logo: uri("assets/logo-krosmoz.webp", "image/webp"),
  roman: uri("assets/fonts/cinzel-700-normal.woff2", "font/woff2"),
  italic: uri("assets/fonts/im-fell-english-400-italic.woff2", "font/woff2"),
  name, subtitle, region
};

// Le navigateur sert uniquement de moteur de rendu Canvas pour les polices WOFF2 du site.
async function draw(input) {
  const canvas = document.createElement("canvas");
  canvas.width = 1080;
  canvas.height = 1350;
  const c = canvas.getContext("2d");
  const gold = input.region ? "#74ccff" : "#ffda68", cream = input.region ? "#f5fcff" : "#fff8df";
  async function image(src) {
    const img = document.getElementById(src);
    if (!img.complete) await new Promise(resolve => img.onload = resolve);
    return img;
  }
  async function font(family, src) {
    const bytes = Uint8Array.from(atob(src.split(",")[1]), ch => ch.charCodeAt(0));
    document.fonts.add(await new FontFace(family, bytes).load());
  }
  const [photo, logo] = await Promise.all([image(input.photo), image(input.logo),
    font("Roman", input.roman), font("Fell", input.italic)]);
  const scale = Math.max(1080 / photo.width, 1350 / photo.height);
  c.imageSmoothingQuality = "high";
  c.drawImage(photo, (1080 - photo.width * scale) / 2, 0, photo.width * scale, photo.height * scale);
  function veil(gradient, stops) {
    for (const [offset, color] of stops) gradient.addColorStop(offset, color);
    c.fillStyle = gradient;
    c.fillRect(0, 0, 1080, 1350);
  }
  veil(c.createRadialGradient(90, 60, 0, 90, 60, 470), [[0,"#031e24e0"],[1,"#031e2400"]]);
  veil(c.createLinearGradient(0, 840, 0, 1350), input.region
    ? [[0,"#02183500"],[.46,"#021835ec"],[1,"#010e24"]]
    : [[0,"#00242c00"],[.46,"#00252bee"],[1,"#00151f"]]);

  function line(points, width = 2) {
    c.beginPath();
    for (const [x,y] of points) c.lineTo(x,y);
    c.strokeStyle = gold;
    c.lineWidth = width;
    c.stroke();
  }
  function star(x, y, w, h) {
    c.fillStyle = gold;
    c.beginPath();
    for (let i=0; i<8; i++) {
      const angle = i * Math.PI / 4, r = i%2 ? .38 : 1;
      c.lineTo(x + Math.cos(angle)*w*r, y + Math.sin(angle)*h*r);
    }
    c.fill();
  }
  c.save();
  c.shadowColor = "#031629";
  c.shadowBlur = 4;
  for (const dx of [1,-1]) for (const dy of [1,-1]) {
    c.save();
    c.translate(dx < 0 ? 1080 : 0, dy < 0 ? 1350 : 0);
    c.scale(dx, dy);
    for (const m of [23,32]) {
      line([[m,654],[m,66],[47,66],[47,47],[66,47],[66,m],[519,m]],m===23?3:1.5);
    }
    c.restore();
  }
  star(540,27,13,16);
  star(540,1323,13,16);
  for (const x of [27,1053]) star(x,675,11,15);
  c.restore();
  function label(text, x, y, maxWidth, size, family, color, tracking = 0, align = "center") {
    c.save();
    c.letterSpacing = tracking + "px";
    c.textAlign = align;
    c.fillStyle = color;
    c.shadowColor = "#00131ac0";
    c.shadowBlur = 7;
    do { c.font = size-- + "px " + family; } while (c.measureText(text).width > maxWidth && size > 20);
    c.fillText(text,x,y);
    c.restore();
  }
  c.drawImage(logo, 66, 73, 101, 101 * logo.height / logo.width);
  label("UNIVERS",174,122,265,36,"Roman",cream,1,"left");
  label("KROSMOZ",174,162,265,36,"Roman",cream,1,"left");
  line([[300,1040],[513,1040]]);
  line([[567,1040],[780,1040]]);
  star(540,1040,12,15);
  label(input.name.toLocaleUpperCase("fr"),540,1175,930,110,"Roman",cream);
  label(input.subtitle,540,1253,900,56,"Fell",gold);
  document.body.textContent = canvas.toDataURL("image/png");
}

const browser = [process.env.CHROME_PATH,
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "/usr/bin/chromium", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
].find(path => path && existsSync(path));
if (!browser) throw Error("Indique le chemin du navigateur Chromium dans CHROME_PATH.");
const temp = mkdtempSync(join(tmpdir(), "uk-portrait-"));
const file = join(temp,"poster.html");
try {
  const payload = JSON.stringify({...inputs, photo:"photo", logo:"logo"}).replaceAll("<", "\\u003c");
  const images = `<img id="photo" src="${inputs.photo}"><img id="logo" src="${inputs.logo}">`;
  writeFileSync(file, '<!doctype html><meta charset="utf-8"><body>' + images + '<script>(' + draw.toString() + ')(' + payload + ').catch(e=>document.body.textContent=e.message)</script>', "utf8");
  const html = execFileSync(browser, ["--headless", "--disable-gpu", "--no-first-run",
    "--disable-background-networking", "--virtual-time-budget=5000", "--dump-dom", pathToFileURL(file).href],
    { encoding: "utf8", windowsHide: true, timeout: 30000, maxBuffer: 16000000, stdio: ["ignore","pipe","pipe"] });
  const result = html.match(/<body>data:image\/png;base64,([A-Za-z0-9+/=]+)<\/body>/);
  if (!result) throw Error("Échec du rendu : " + html.slice(0,140));
  mkdirSync("output/instagram", { recursive: true });
  if (custom) mkdirSync("output/instagram/serie", { recursive: true });
  const path = "output/instagram/" + (custom ? "serie/" : "") + slug + ".png";
  writeFileSync(path, Buffer.from(result[1], "base64"));
  console.log(path);
} finally {
  unlinkSync(file);
  rmdirSync(temp);
}
