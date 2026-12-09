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
  const baronMask = svg(806, 533, `<path fill="white" d="M277 0 H513 L507 66 Q631 76 702 132 Q729 156 683 195 L634 276 Q643 275 655 277 Q631 315 658 339 Q694 349 695 279 Q744 267 761 364 Q778 443 696 457 L631 460 L663 533 H161 L194 455 Q71 474 48 404 Q29 345 73 289 Q85 274 110 276 Q110 343 139 342 Q162 340 180 297 L130 215 Q88 161 105 137 Q162 82 282 64 Z"/>`);
  const baron = await sharp(path.join(__dirname, 'ecaflip-city-baron-source.jpg')).ensureAlpha()
    .composite([{ input: baronMask, blend: 'dest-in' }]).png().toBuffer();
  await sharp(background('#794399', '#190f2c')).composite([
    await layer(await sharp(baron).resize({ height: 540 * scale }).toBuffer(), -120, 0),
    await layer(cat, 435, 20)
  ]).webp({ quality: 94 }).toFile(path.join(__dirname, `ecaflip-city-violet${suffix}.webp`));

  const louMask = svg(1672, 941, `<path fill="white" d="M634 941 Q577 941 551 941 Q474 879 439 763 Q411 674 439 563 Q461 454 524 350 Q564 272 586 187 Q615 66 710 34 Q809 2 908 22 Q1006 45 1046 146 Q1064 193 1075 271 Q1099 428 1241 565 L1216 552 Q1257 642 1235 721 Q1226 818 1145 886 L1092 941 Z"/>`);
  const { data: lou, info: louInfo } = await sharp(path.join(root, 'LOU.webp')).ensureAlpha()
    .composite([{ input: louMask, blend: 'dest-in' }]).raw().toBuffer({resolveWithObject:true});
  // Retirer les dernières franges du mur rouge, hors du livre et du visage.
  for (let y = 0; y < 700; y++) {
    for (let x = 420; x < 1260; x++) {
      if (x > 690 && x < 1020 && y > 290) continue;
      const i = (y * louInfo.width + x) * 4;
      if (lou[i] > lou[i+1] * 1.8 && lou[i+1] < 100 && lou[i+2] < 110) lou[i+3] = 0;
    }
  }
  const louPortrait = await sharp(lou, {raw:louInfo}).extract({left:420,top:0,width:840,height:941})
    .resize({height:700 * scale}).png().toBuffer();
  await sharp(background('#bc568a', '#491b36')).composite([
    await layer(louPortrait, 400, -15),
    await layer(cat, -10, 20)
  ]).webp({quality:94}).toFile(path.join(__dirname, `justiciers-de-chacharme-rose${suffix}.webp`));
}
main().catch(error => { console.error(error); process.exitCode = 1; });
