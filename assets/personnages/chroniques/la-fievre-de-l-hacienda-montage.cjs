// Portraits de l’épisode détourés manuellement, sans redessiner les personnages.
const sharp = require('sharp');
const path = require('node:path');
const svg = (w, h, body) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">${body}</svg>`);

async function portrait(name, outline, crop) {
  const cutout = await sharp(path.join(__dirname, name)).ensureAlpha().composite([
    { input: svg(800, 450, `<path fill="white" d="${outline}"/>`), blend: 'dest-in' }
  ]).png().toBuffer();
  return sharp(cutout).extract(crop).png().toBuffer();
}

async function main() {
  const cat = await portrait('hacienda-kerubim-source.jpg',
    'M181 425 Q190 389 217 370 L274 331 Q269 310 275 299 L295 298 Q257 274 252 198 L270 203 L265 193 Q286 194 308 182 Q299 161 313 147 L327 146 Q327 99 377 25 L376 40 Q389 14 403 4 Q401 27 417 49 Q475 113 476 149 Q492 139 497 153 Q504 168 498 185 Q518 195 539 193 L531 202 L553 198 Q551 268 514 299 Q535 291 531 319 L527 333 Q583 364 610 425 Z',
    { left: 180, top: 0, width: 435, height: 425 });
  const lou = await portrait('hacienda-lou-source.jpg',
    'M341 0 H438 Q457 26 459 76 L466 81 L462 86 Q478 113 482 168 Q486 191 457 198 L453 181 L445 183 L446 217 Q461 226 459 252 L461 283 L449 289 L444 337 L448 361 Q461 393 465 425 H291 Q295 392 313 367 L335 347 L332 316 Q324 309 328 286 Q320 258 326 232 Q329 216 352 216 L354 198 Q328 188 321 166 Q318 243 333 297 L341 322 Q317 297 312 251 Q299 170 308 112 Q313 44 341 0 Z',
    { left: 290, top: 0, width: 200, height: 425 });

  for (const scale of [1, 2]) {
    const base = svg(960 * scale, 540 * scale, '<defs><radialGradient id="coral"><stop stop-color="#ac6857"/><stop offset="1" stop-color="#38212b"/></radialGradient></defs><rect width="100%" height="100%" fill="url(#coral)"/>');
    async function layer(input, height, left, top) {
      const resized = await sharp(input).resize({ height: height * scale }).png().toBuffer();
      const meta = await sharp(resized).metadata();
      const y = Math.max(0, -top * scale);
      return { input: await sharp(resized).extract({ left: 0, top: y,
        width: Math.min(meta.width, (960 - left) * scale),
        height: Math.min(meta.height - y, (540 - Math.max(0, top)) * scale) }).toBuffer(),
        left: left * scale, top: Math.max(0, top) * scale };
    }
    await sharp(base).composite([
      await layer(cat, 580, 5, 4),
      await layer(lou, 710, 605, -45)
    ]).webp({ quality: 95 }).toFile(path.join(__dirname, `la-fievre-de-l-hacienda-corail${scale === 2 ? '-hero' : ''}.webp`));
  }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
