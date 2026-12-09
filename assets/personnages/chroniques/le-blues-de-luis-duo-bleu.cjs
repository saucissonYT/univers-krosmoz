// Montage des visuels du site, sans génération ni redessin.
const sharp = require('sharp');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const svg = (w, h, body) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">${body}</svg>`);

async function main() {
  const background = svg(960, 540, `<defs><radialGradient id="blue"><stop stop-color="#285675"/><stop offset="0.7" stop-color="#122e50"/><stop offset="1" stop-color="#080f24"/></radialGradient></defs><rect width="960" height="540" fill="url(#blue)"/>`);
  const fade = svg(580, 540, `<defs><linearGradient id="fade"><stop offset="0.68" stop-color="white"/><stop offset="1" stop-color="white" stop-opacity="0"/></linearGradient></defs><rect width="580" height="540" fill="url(#fade)"/>`);
  const luis = await sharp(path.join(root, 'LUIS.webp'))
    .resize(580, 540, { fit: 'cover' }).modulate({ brightness: 2.4 })
    .ensureAlpha().composite([{ input: fade, blend: 'dest-in' }]).png().toBuffer();
  const mask = svg(1672, 941, `<path fill="white" d="M811 354 L843 300 Q854 247 886 211 L927 174 Q957 165 987 181 L963 143 L1027 169 Q1084 191 1115 270 Q1156 274 1184 284 L1218 270 L1223 301 Q1260 334 1287 332 L1270 351 Q1270 413 1274 456 L1262 455 L1259 508 Q1277 514 1261 539 L1267 614 L1278 651 L1257 648 L1242 660 L1223 637 L1214 665 Q1276 657 1296 706 L1315 803 L1346 941 L1040 941 L1013 775 Q914 805 799 818 L780 628 Q808 654 839 663 L970 669 L1001 661 L1005 645 L1017 651 L1022 644 L1004 566 Q975 553 951 534 Q939 516 958 511 L949 496 Q901 498 876 481 Q842 422 839 339 Z"/>`);
  const simone = await sharp(path.join(root, 'SIMONE.webp')).ensureAlpha()
    .composite([{ input: mask, blend: 'dest-in' }]).png().toBuffer();
  const portrait = await sharp(simone).extract({ left: 790, top: 125, width: 600, height: 816 })
    .resize(397, 540).png().toBuffer();
  await sharp(background).composite([
    { input: luis, left: 0, top: 0 },
    { input: portrait, left: 535, top: 0 }
  ]).webp({ quality: 94 }).toFile(path.join(__dirname, 'le-blues-de-luis-duo-bleu.webp'));
}
main().catch(error => { console.error(error); process.exitCode = 1; });
