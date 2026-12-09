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
  const cat = await kerubim();
  // Capture originale de l’épisode 7 : détourer Bash sans le redessiner.
  const mask = svg(936, 526, `<path fill="white" d="M291 219 Q303 189 330 158 L335 159 L331 190 L344 209 Q355 201 370 211 L384 207 L393 208 L391 191 Q381 190 384 178 Q387 164 399 166 Q411 165 415 178 L417 191 L430 196 Q453 182 479 195 Q517 134 545 86 Q532 177 498 210 L522 244 L543 234 Q550 221 560 229 L568 241 Q568 253 556 257 L544 255 L532 274 L547 292 L543 281 Q567 284 589 338 L583 346 L553 331 L540 336 L524 365 L525 430 L437 430 L426 368 Q405 334 392 307 L375 280 Q328 257 291 227 Z"/>`);
  const cutout = await sharp(path.join(__dirname, 'bash-squale-source.jpg'))
    .ensureAlpha().composite([{input:mask, blend:'dest-in'}]).png().toBuffer();
  const bash = await sharp(cutout).extract({left:285,top:80,width:310,height:350})
    .modulate({brightness:1.15}).resize({height:700 * scale}).png().toBuffer();
  await sharp(background('#2d6475', '#102b3b')).composite([
    await layer(bash, -25, -155),
    await layer(cat, 470, 25)
  ]).webp({quality:94}).toFile(path.join(__dirname, `bash-squale-petrole${suffix}.webp`));
}
main().catch(error => { console.error(error); process.exitCode = 1; });
