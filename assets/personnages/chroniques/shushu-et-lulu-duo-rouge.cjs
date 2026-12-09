// Composition des images du site : masques manuels, sans redessin.
const sharp = require('sharp');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const scale = process.argv.includes('--hero') ? 2 : 1;
const suffix = scale === 2 ? '-hero' : '';
const svg = (w, h, body) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">${body}</svg>`);

async function main() {
  const catMask = svg(1672, 941, `<path fill="white" d="M971 240 Q990 222 1034 220 L1084 207 L1140 211 L1196 204 Q1222 192 1247 190 Q1253 209 1243 239 L1302 236 L1321 220 L1320 238 L1344 229 L1338 243 L1370 246 L1349 263 Q1334 281 1330 311 Q1337 383 1292 452 L1261 489 L1283 485 L1251 514 L1218 524 Q1292 560 1306 617 Q1336 654 1333 691 Q1326 736 1279 759 L1285 782 L1303 789 L1274 793 L1304 811 L1278 812 L1293 843 L1269 830 L1259 941 L894 941 Q889 875 893 803 L907 738 Q887 686 902 643 Q906 608 938 585 L961 568 L960 535 L947 502 L941 477 L916 463 L920 448 L899 430 L909 418 L887 404 L895 388 L877 375 L888 361 L876 351 L894 342 L885 332 L904 319 L917 297 L928 284 L914 281 L943 272 L950 257 L979 250 Z"/>`);
  const cat = await sharp(path.join(root, 'KERUBIM.webp')).ensureAlpha()
    .composite([{ input: catMask, blend: 'dest-in' }]).png().toBuffer();
  const { data: catPixels, info: catInfo } = await sharp(cat).raw().toBuffer({ resolveWithObject: true });
  const count = catInfo.width * catInfo.height;
  const torso = await sharp(svg(1672, 941, `<path fill="white" d="M995 558 Q1090 532 1170 520 Q1250 535 1287 578 Q1322 631 1332 676 Q1346 720 1280 762 L1250 941 L900 941 L900 800 Q900 750 912 710 Q890 662 912 610 Z"/>`)).ensureAlpha().raw().toBuffer();
  const queue = new Int32Array(count);
  const visited = new Uint8Array(count);
  let head = 0, tail = 0;
  for (let p = 0; p < count; p++) {
    if (catPixels[p * 4 + 3] === 0) { queue[tail++] = p; visited[p] = 1; }
  }
  while (head < tail) {
    const p = queue[head++];
    const x = p % catInfo.width;
    for (const next of [x > 0 ? p - 1 : -1, x + 1 < catInfo.width ? p + 1 : -1, p - catInfo.width, p + catInfo.width]) {
      if (next < 0 || next >= count || visited[next]) continue;
      visited[next] = 1;
      const i = next * 4;
      if (torso[i + 3] > 0) continue;
      if (catPixels[i + 1] > catPixels[i + 2] * 1.8 && catPixels[i] > catPixels[i + 2] * 1.7 && catPixels[i + 1] > catPixels[i] * 0.9) {
        catPixels[i + 3] = 0;
        queue[tail++] = next;
      }
    }
  }
  const catPortrait = await sharp(catPixels, { raw: catInfo }).extract({ left: 855, top: 180, width: 540, height: 761 })
    .resize(412 * scale, 580 * scale, { fit: 'fill' }).png().toBuffer();
  // Conserver la capture complète de Luis, porte et architecture comprises.
  const luisFade = svg(560 * scale, 540 * scale, `<defs><linearGradient id="fade"><stop offset="0.75" stop-color="white"/><stop offset="1" stop-color="white" stop-opacity="0"/></linearGradient></defs><rect width="100%" height="100%" fill="url(#fade)"/>`);
  const { data: pixels, info } = await sharp(path.join(root, 'LUIS.webp'))
    .resize(560 * scale, 540 * scale, { fit: 'cover', position: 'centre' })
    .modulate({ brightness: 2.4 }).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  // Harmoniser les murs bleus avec le fond rouge sans modifier l'œil.
  for (let y = 0; y < info.height; y++) {
    for (let x = 0; x < info.width; x++) {
      const i = (y * info.width + x) * 4;
      const distance = ((x / scale - 280) / 108) ** 2 + ((y / scale - 132) / 72) ** 2;
      const tint = Math.max(0, Math.min(1, (distance - 1) * 2));
      const value = pixels[i] * 0.3 + pixels[i + 1] * 0.59 + pixels[i + 2] * 0.11;
      pixels[i] = pixels[i] * (1 - tint) + Math.min(255, value * 1.7) * tint;
      pixels[i + 1] = pixels[i + 1] * (1 - tint) + value * 0.48 * tint;
      pixels[i + 2] = pixels[i + 2] * (1 - tint) + value * 0.61 * tint;
    }
  }
  const luis = await sharp(pixels, { raw: info }).composite([{ input: luisFade, blend: 'dest-in' }]).png().toBuffer();
  const background = svg(960 * scale, 540 * scale, `<defs><radialGradient id="red"><stop stop-color="#9b292b"/><stop offset="0.65" stop-color="#60151e"/><stop offset="1" stop-color="#260810"/></radialGradient></defs><rect width="100%" height="100%" fill="url(#red)"/>`);
  await sharp(background).composite([
    { input: luis, left: 0, top: 0 },
    { input: await sharp(catPortrait).extract({ left: 0, top: 0, width: 412 * scale, height: 525 * scale }).toBuffer(), left: 510 * scale, top: 15 * scale }
  ]).webp({ quality: 94 }).toFile(path.join(__dirname, `shushu-et-lulu-duo-rouge${suffix}.webp`));
}
main().catch(error => { console.error(error); process.exitCode = 1; });
