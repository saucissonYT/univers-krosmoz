// Illustration officielle de l’épisode : détourage manuel, dessin conservé.
const sharp = require('sharp');
const path = require('node:path');
const svg = body => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1920" height="1080">${body}</svg>`);

async function main() {
  const mask = svg(`<path fill="white" d="M280 145 Q297 102 328 109 Q383 119 468 171 L654 244 Q709 228 754 263 L953 368 L951 324 L974 338 L1000 300 Q1032 257 1035 227 L1057 180 Q1088 166 1101 190 L1137 229 L1167 222 L1174 162 L1186 175 Q1202 131 1242 105 L1233 126 Q1287 77 1383 81 L1385 106 L1392 90 Q1401 132 1389 168 L1426 145 L1420 162 L1438 145 Q1447 162 1435 183 Q1450 203 1454 246 Q1490 274 1539 257 L1524 277 L1551 266 L1547 286 L1561 270 Q1557 338 1522 391 Q1509 443 1468 489 L1501 506 L1465 506 L1452 522 L1426 532 L1426 559 Q1481 575 1513 618 Q1579 546 1698 495 L1674 532 L1713 531 L1688 576 L1717 579 L1659 641 L1649 675 Q1698 675 1697 711 L1695 761 Q1683 798 1653 800 L1652 889 L1663 893 L1658 958 L1634 1019 L1575 1004 L1559 1080 H1220 Q1200 1000 1140 885 Q1060 923 974 958 Q925 981 874 1000 Q822 1020 770 992 Q604 944 531 827 Q491 760 456 574 Q407 585 372 563 Q332 540 335 473 L342 438 Q328 415 344 391 L363 363 Q366 323 414 296 Q336 271 301 240 Q267 203 280 145 Z"/>`);
  const character = await sharp(path.join(__dirname, 'le-proces-source.webp'))
    .ensureAlpha().composite([{input:mask, blend:'dest-in'}]).png().toBuffer();
  const background = svg(`<defs><radialGradient id="copper" cx="55%" cy="40%" r="75%"><stop stop-color="#c78049"/><stop offset="0.6" stop-color="#884521"/><stop offset="1" stop-color="#371b15"/></radialGradient></defs><rect width="1920" height="1080" fill="url(#copper)"/>`);
  const full = await sharp(background).composite([{input:character}]).png().toBuffer();
  await sharp(full).webp({quality:95}).toFile(path.join(__dirname, 'le-proces-cuivre-hero.webp'));
  await sharp(full).resize(960,540).webp({quality:94}).toFile(path.join(__dirname, 'le-proces-cuivre.webp'));
}
main().catch(error => { console.error(error); process.exitCode = 1; });
