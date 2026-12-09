// Détourage du groupe original de l’épisode, sans redessiner les personnages.
const sharp = require('sharp');
const path = require('node:path');
const svg = (w, h, body) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">${body}</svg>`);

async function main() {
  const outline = 'M224 6 Q273 35 363 37 Q370 56 352 61 L339 64 Q370 104 381 146 L394 154 L389 132 Q408 147 432 125 Q429 113 438 101 L439 89 Q477 83 497 96 Q511 107 518 123 L528 139 L511 145 Q538 153 567 158 L562 174 L589 140 L614 84 L645 67 Q629 50 630 32 Q631 22 639 20 L665 40 Q717 35 763 17 Q772 13 766 27 Q759 43 738 54 Q757 69 784 80 Q790 87 776 91 Q755 93 739 85 L720 122 Q720 178 690 213 L666 248 L689 248 L708 245 L709 263 L721 268 L723 291 L735 306 L752 307 L748 318 L756 317 Q751 346 724 365 L735 389 Q745 419 760 433 Q737 448 714 440 L692 434 L690 460 L711 526 H211 L210 514 Q186 505 185 482 Q189 450 208 421 L225 402 L218 394 L237 382 L238 355 L243 338 L237 332 L242 303 L239 287 L249 278 L252 257 L260 271 L274 250 L279 254 L300 243 Q320 224 331 231 Q338 238 340 251 L349 265 L364 292 L374 313 L388 324 L381 258 Q325 264 268 239 Q248 198 244 165 L232 83 Q216 82 212 74 Q190 80 182 71 Q182 63 203 62 L229 48 Q239 45 240 34 Q223 22 224 6 Z';
  const { data: pixels, info } = await sharp(path.join(__dirname, 'la-ceinture-ding-dong-source.jpg')).ensureAlpha()
    .composite([{ input: svg(936, 526, `<path fill="white" d="${outline}"/><path fill="white" d="M330 230 L395 250 L405 345 L345 340 Z"/>`), blend: 'dest-in' }])
    .raw().toBuffer({ resolveWithObject: true });
  // Retirer les restes très lumineux du décor, sans toucher aux tons des dessins.
  for (let y = 0; y < info.height; y++) {
    for (let x = 0; x < info.width; x++) {
      const i = (y * info.width + x) * 4;
      const r = pixels[i], g = pixels[i + 1], b = pixels[i + 2];
      const kerubimFace = x > 600 && x < 700 && y > 275 && y < 330;
      const yellowBackdrop = !kerubimFace && r > 225 && g > 100 && b < 190;
      const whiteBackdrop = x < 400 && r > 240 && g > 240 && b > 230;
      if (yellowBackdrop || whiteBackdrop) pixels[i + 3] = 0;
    }
  }
  const crop = await sharp(pixels, { raw: info }).extract({ left: 180, top: 0, width: 610, height: 526 }).png().toBuffer();
  for (const scale of [1, 2]) {
    const backdrop = svg(960 * scale, 540 * scale, '<defs><radialGradient id="slate"><stop stop-color="#71808b"/><stop offset="1" stop-color="#202833"/></radialGradient></defs><rect width="100%" height="100%" fill="url(#slate)"/>');
    const group = await sharp(crop).resize({ height: 660 * scale }).png().toBuffer();
    const meta = await sharp(group).metadata();
    const visible = await sharp(group).extract({ left: 0, top: 25 * scale, width: meta.width, height: 540 * scale }).png().toBuffer();
    await sharp(backdrop).composite([{ input: visible, left: 97 * scale, top: 0 }])
      .webp({ quality: 95 }).toFile(path.join(__dirname, `la-ceinture-ding-dong-ardoise${scale === 2 ? '-hero' : ''}.webp`));
  }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
