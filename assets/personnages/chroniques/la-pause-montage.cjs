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
  // Détourage du dessin original utilisé par la page d’Indie.
  const mask = svg(1672, 941, `<path fill="white" d="M1103 31 L1152 0 H1382 L1394 35 Q1452 54 1494 148 L1552 205 L1524 204 Q1562 286 1539 354 Q1520 402 1474 423 Q1516 470 1547 527 Q1616 601 1605 699 Q1603 772 1565 818 Q1540 845 1533 814 Q1517 823 1497 806 L1503 782 Q1473 733 1450 689 L1409 669 Q1378 699 1373 752 Q1418 762 1443 811 Q1451 839 1427 873 L1451 941 H1204 L1192 919 L1172 901 Q1180 821 1171 778 Q1154 704 1114 627 L1080 701 L1070 736 Q1081 765 1075 788 Q1069 812 1047 783 Q1033 770 1020 774 L1001 842 Q987 877 968 865 Q945 877 936 858 Q903 812 886 754 Q865 682 876 620 Q880 541 933 487 L1038 386 Q988 367 988 292 Q980 231 1029 174 L1008 164 L1031 160 L1118 55 Z"/>`);
  const {data:pixels, info} = await sharp(path.join(root, 'indie-delagrandaventure.webp')).ensureAlpha()
    .composite([{input:mask, blend:'dest-in'}]).raw().toBuffer({resolveWithObject:true});
  // Le bleu du ciel n’appartient pas au personnage : retirer les franges du détourage.
  for (let i = 0; i < pixels.length; i += 4) {
    const r = pixels[i], g = pixels[i+1], b = pixels[i+2];
    const sky = g > 100 && b > 100 && b > r * 1.12 && g > r * 1.12;
    const cloud = r > 180 && g > r * 1.02 && b > r * 1.02;
    const grass = g > 100 && g > r * 1.18 && g > b * 1.06;
    if (sky || cloud || grass) pixels[i+3] = 0;
  }
  const indie = await sharp(pixels, {raw:info}).extract({left:860,top:0,width:760,height:941})
    .resize({height:760 * scale}).png().toBuffer();
  await sharp(background('#288d96', '#0d343c')).composite([
    await layer(indie, 430, 0),
    await layer(cat, 0, 30)
  ]).webp({quality:94}).toFile(path.join(__dirname, `la-pause-turquoise${suffix}.webp`));
}
main().catch(error => { console.error(error); process.exitCode = 1; });
