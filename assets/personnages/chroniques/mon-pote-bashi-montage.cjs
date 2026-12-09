// Capture de la série, détourée manuellement : aucun personnage redessiné.
const sharp = require('sharp');
const path = require('node:path');
const svg = body => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="936" height="526">${body}</svg>`);

async function main() {
  const mask = svg(`
    <path fill="white" d="M198 302 L205 299 Q200 268 208 242 Q218 208 253 194 Q288 180 321 185 L351 185 L354 193 L373 191 L378 207 L397 190 L415 179 L406 190 Q438 181 465 189 L430 216 L440 220 Q410 235 386 224 L392 246 L415 251 L409 258 L432 257 L424 264 L439 268 Q414 283 401 314 Q388 354 346 378 L354 408 L362 404 L379 432 L402 442 L426 410 Q444 453 420 471 L435 458 Q428 479 396 492 L388 526 H255 L247 501 L249 479 L253 467 Q225 466 208 454 Q197 466 190 457 L185 448 L189 440 L187 434 L201 425 L210 428 L254 422 L264 382 Q223 383 205 358 Q193 344 194 330 L192 325 L197 319 L193 314 Z"/>
    <path fill="white" d="M477 263 Q474 240 492 218 Q506 204 531 208 Q521 163 534 124 Q536 71 577 53 Q615 32 657 57 Q717 86 769 143 Q796 112 840 116 Q870 112 880 136 Q899 166 865 191 Q849 207 806 214 L825 240 L811 249 L822 271 Q843 317 805 354 Q777 383 742 394 L736 430 L725 461 L739 478 L738 526 H475 Q460 518 470 509 L481 507 Q477 488 492 451 L515 406 Q500 370 516 341 Q521 330 534 328 L552 316 L548 284 Q520 301 491 295 Q473 290 477 263 Z"/>
    <path d="M198 437 Q109 474 0 498 M197 445 Q101 481 0 504" fill="none" stroke="white" stroke-width="7"/>`);
  const {data:pixels, info} = await sharp(path.join(__dirname, 'mon-pote-bashi-source.jpg'))
    .ensureAlpha().composite([{input:mask, blend:'dest-in'}]).raw().toBuffer({resolveWithObject:true});
  // Retirer le bois visible entre les bras et le corps de Bashi.
  for (let i = 0; i < pixels.length; i += 4) {
    const x = (i / 4) % info.width;
    const y = Math.floor(i / 4 / info.width);
    const r = pixels[i], g = pixels[i+1], b = pixels[i+2];
    const outsideBody = y > 330 && (x > 465 && x < 550 || x > 720);
    if (outsideBody && r > g * 1.08 && g > b * 1.12) pixels[i+3] = 0;
  }
  const brighter = await sharp(pixels, {raw:info}).modulate({brightness:1.18}).png().toBuffer();
  const background = svg(`<defs><radialGradient id="olive" cx="50%" cy="42%" r="75%"><stop stop-color="#788448"/><stop offset="1" stop-color="#29321d"/></radialGradient></defs><rect width="100%" height="100%" fill="url(#olive)"/>`);
  const composition = await sharp(background).composite([{input:brighter}]).png().toBuffer();
  for (const [width, suffix] of [[960, ''], [1920, '-hero']]) {
    await sharp(composition).extract({left:120,top:20,width:816,height:459})
      .resize(width, width * 9 / 16).webp({quality:95})
      .toFile(path.join(__dirname, `mon-pote-bashi-olive${suffix}.webp`));
  }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
