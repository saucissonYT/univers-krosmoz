// Assemblage des dessins d’origine, avec détourage manuel des deux portraits.
const sharp = require('sharp');
const path = require('node:path');
const svg = (w, h, body) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">${body}</svg>`);

async function portrait(file, width, height, outline, crop) {
  const cutout = await sharp(file).ensureAlpha().composite([
    { input: svg(width, height, `<path fill="white" d="${outline}"/>`), blend: 'dest-in' }
  ]).png().toBuffer();
  return sharp(cutout).extract(crop).png().toBuffer();
}

async function main() {
  const young = await portrait(path.join(__dirname, 'point-de-depart-source.jpg'), 800, 450,
    'M231 180 Q251 181 267 170 L269 157 L277 148 L291 151 Q307 147 329 148 Q316 135 321 117 L325 107 L331 113 L337 104 Q353 113 369 130 Q378 142 371 148 Q383 153 388 167 Q401 164 414 167 Q418 185 410 199 Q430 209 446 205 L438 213 L453 219 L439 225 Q422 253 413 269 L398 283 L405 299 Q423 292 438 294 Q454 291 463 294 Q470 298 466 306 Q480 311 473 322 Q483 331 472 338 L465 337 Q461 350 451 341 Q441 352 432 341 Q441 359 425 379 L411 388 L388 399 L316 382 L323 351 Q313 359 308 350 Q303 365 295 352 Q286 362 283 348 Q273 342 286 333 Q280 327 291 323 L307 317 L302 288 Q273 280 260 266 Q246 250 240 225 L234 198 L239 190 Z',
    { left: 225, top: 100, width: 260, height: 300 });
  const god = await portrait(path.join(__dirname, '..', 'dieu-ecaflip.webp'), 1672, 941,
    'M699 321 L721 331 L716 318 L734 320 Q716 308 716 294 Q756 293 778 270 L770 251 Q764 229 779 218 L809 198 Q821 169 848 159 Q817 168 823 146 Q828 133 853 132 Q879 127 898 104 L906 115 L904 136 Q930 117 953 114 L979 85 Q995 88 1009 102 L1025 96 L1043 73 Q1055 94 1046 121 Q1095 96 1127 67 Q1190 113 1187 249 Q1247 225 1296 262 L1330 710 L680 710 Q695 650 756 600 Q781 550 783 510 L800 482 L761 454 Q704 421 699 321 Z',
    { left: 680, top: 60, width: 650, height: 650 });

  for (const scale of [1, 2]) {
    const base = svg(960 * scale, 540 * scale, '<defs><radialGradient id="gold"><stop stop-color="#987b37"/><stop offset="1" stop-color="#302411"/></radialGradient></defs><rect width="100%" height="100%" fill="url(#gold)"/>');
    async function layer(input, height, left, top) {
      const resized = await sharp(input).resize({ height: height * scale }).png().toBuffer();
      const meta = await sharp(resized).metadata();
      return { input: await sharp(resized).extract({ left: 0, top: 0,
        width: Math.min(meta.width, (960 - left) * scale),
        height: Math.min(meta.height, (540 - top) * scale) }).toBuffer(), left: left * scale, top: top * scale };
    }
    await sharp(base).composite([
      await layer(god, 650, 450, 20),
      await layer(young, 540, 25, 18)
    ]).webp({ quality: 95 }).toFile(path.join(__dirname, `point-de-depart-or${scale === 2 ? '-hero' : ''}.webp`));
  }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
