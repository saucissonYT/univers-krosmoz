// Montage des visuels du site, sans génération ni redessin.
const sharp = require('sharp');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const svg = (w, h, body) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">${body}</svg>`);

async function main() {
  const background = svg(960, 540, `<defs><radialGradient id="blue"><stop stop-color="#285675"/><stop offset="0.7" stop-color="#122e50"/><stop offset="1" stop-color="#080f24"/></radialGradient></defs><rect width="960" height="540" fill="url(#blue)"/>`);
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
    .resize({ height: 580 }).png().toBuffer();
  const mask = svg(1672, 941, `<path fill="white" d="M811 354 L843 300 Q854 247 886 211 L927 174 Q957 165 987 181 L963 143 L1027 169 Q1084 191 1115 270 Q1156 274 1184 284 L1218 270 L1223 301 Q1260 334 1287 332 L1270 351 Q1270 413 1274 456 L1262 455 L1259 508 Q1277 514 1261 539 L1267 614 L1278 651 L1257 648 L1242 660 L1223 637 L1214 665 Q1276 657 1296 706 L1315 803 L1346 941 L1040 941 L1013 775 Q914 805 799 818 Q730 846 650 827 L550 800 L550 640 Q670 615 740 630 Q808 654 839 663 L970 669 L1001 661 L1005 645 L1017 651 L1022 644 L1004 566 Q975 553 951 534 Q939 516 958 511 L949 496 Q901 498 876 481 Q842 422 839 339 Z"/>`);
  const simone = await sharp(path.join(root, 'SIMONE.webp')).ensureAlpha()
    .composite([{ input: mask, blend: 'dest-in' }]).png().toBuffer();
  const portrait = await sharp(simone).extract({ left: 350, top: 125, width: 1040, height: 816 })
    .resize(688, 540).png().toBuffer();
  await sharp(background).composite([
    { input: portrait, left: 244, top: 0 },
    { input: await sharp(catPortrait).extract({ left: 0, top: 0, width: 412, height: 525 }).toBuffer(), left: 50, top: 15 }
  ]).webp({ quality: 94 }).toFile(path.join(__dirname, 'le-blues-de-luis-kerubim-simone.webp'));
}
main().catch(error => { console.error(error); process.exitCode = 1; });
