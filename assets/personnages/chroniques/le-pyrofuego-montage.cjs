// Montages des dessins existants : détourage manuel, aucun personnage redessiné.
const sharp = require('sharp');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const scale = process.argv.includes('--hero') ? 2 : 1;
const suffix = scale === 2 ? '-hero' : '';
const svg = (w, h, body) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">${body}</svg>`);

async function kerubim() {
  // Réutiliser exactement le détourage déjà validé pour la vignette rouge.
  const source = fs.readFileSync(path.join(__dirname, 'shushu-et-lulu-duo-rouge.cjs'), 'utf8');
  const start = source.indexOf('  const catMask =');
  const end = source.indexOf('  const catPortrait =');
  if (start < 0 || end < start) throw new Error('Détourage de Kerubim introuvable');
  const AsyncFunction = Object.getPrototypeOf(async function () {}).constructor;
  return new AsyncFunction('sharp', 'path', 'root', 'svg', 'scale', source.slice(start, end) +
    'return sharp(catPixels, { raw: catInfo }).extract({left:855,top:180,width:540,height:761}).resize({height:800*scale}).png().toBuffer();')(sharp, path, root, svg, scale);
}

async function layer(input, left, top) {
  left *= scale;
  top *= scale;
  const { width, height } = await sharp(input).metadata();
  const x = Math.max(0, -left), y = Math.max(0, -top);
  return { input: await sharp(input).extract({ left: x, top: y,
    width: Math.min(width - x, 960 * scale - Math.max(0, left)),
    height: Math.min(height - y, 540 * scale - Math.max(0, top)) }).toBuffer(),
  left: Math.max(0, left), top: Math.max(0, top) };
}

function background(light, dark) {
  return svg(960 * scale, 540 * scale, `<defs><radialGradient id="color"><stop stop-color="${light}"/><stop offset="1" stop-color="${dark}"/></radialGradient></defs><rect width="100%" height="100%" fill="url(#color)"/>`);
}

async function main() {
  const original = path.join(__dirname, 'le-pyrofuego-source.jpg');
  // Portrait de Bash dans sa tenue de fête, extrait de l’épisode.
  const mask = svg(936, 526, `<path fill="white" d="M132 138 Q142 108 170 117 L211 147 Q264 82 330 76 L349 29 Q372 43 384 78 Q456 97 506 151 Q525 111 551 116 Q580 117 585 151 Q591 175 557 183 L534 182 Q565 225 551 266 Q572 286 577 325 L593 380 L580 420 H329 L328 394 Q334 371 308 369 L282 353 Q251 350 232 376 L211 350 Q192 345 177 343 L167 322 Q158 345 151 360 L113 359 Q129 310 161 281 Q150 245 161 209 L177 175 Q146 190 134 171 Q126 157 132 138 Z"/>`);
  const {data:pixels, info} = await sharp(original).ensureAlpha()
    .composite([{input:mask, blend:'dest-in'}]).raw().toBuffer({resolveWithObject:true});
  // Éliminer les fins restes orangés du décor autour de la silhouette grise.
  for (let i = 0; i < pixels.length; i += 4) {
    const r = pixels[i], g = pixels[i+1], b = pixels[i+2];
    if (r > 70 && r > g * 1.15 && g > b * 1.08) pixels[i+3] = 0;
  }
  const bash = await sharp(pixels, {raw:info}).extract({left:110,top:20,width:490,height:400})
    .resize({height:580*scale}).png().toBuffer();
  const cat = await sharp(await kerubim()).resize({height:600*scale}).png().toBuffer();
  // Le cadeau au premier plan provient de la même capture, sans réinterprétation.
  const objectMask = svg(936, 526, `<path fill="white" d="M416 483 V451 Q416 424 444 425 Q473 423 475 451 V484 L482 488 V502 H407 V490 Z"/>`);
  const object = await sharp(original).ensureAlpha()
    .composite([{input:objectMask, blend:'dest-in'}]).png().toBuffer();
  const pyro = await sharp(object).extract({left:405,top:420,width:80,height:85})
    .resize({height:160*scale}).png().toBuffer();
  await sharp(background('#792e48', '#2e1024')).composite([
    await layer(bash, -40, 10),
    await layer(cat, 605, 25),
    {input:svg(960*scale,540*scale, `<defs><linearGradient id="shade" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#2e1024" stop-opacity="0"/><stop offset="1" stop-color="#2e1024"/></linearGradient></defs><rect y="${470*scale}" width="100%" height="${70*scale}" fill="url(#shade)"/>`)},
    await layer(pyro, 550, 410)
  ]).webp({quality:95}).toFile(path.join(__dirname, `le-pyrofuego-bordeaux${suffix}.webp`));
}
main().catch(error => { console.error(error); process.exitCode = 1; });
