// Montage des visuels existants du site, sans génération ni redessin.
const sharp = require('sharp');
const path = require('node:path');

async function main() {
  const root = path.resolve(__dirname, '..');
  const kerubim = await sharp(path.join(root, 'KERUBIM.webp'))
    .extract({ left: 780, top: 0, width: 892, height: 941 })
    .resize(528, 540, { fit: 'cover' })
    .png().toBuffer();
  const fade = Buffer.from(`<svg width="528" height="540" xmlns="http://www.w3.org/2000/svg">
    <defs><linearGradient id="fade"><stop offset="0" stop-color="white" stop-opacity="0"/><stop offset="0.182" stop-color="white"/><stop offset="1" stop-color="white"/></linearGradient></defs>
    <rect width="528" height="540" fill="url(#fade)"/>
  </svg>`);
  const luis = await sharp(path.join(root, 'LUIS.webp'))
    .extract({ left: 480, top: 0, width: 1000, height: 1080 })
    .resize(528, 540, { fit: 'cover' })
    .modulate({ brightness: 1.8 })
    .ensureAlpha()
    .composite([{ input: fade, blend: 'dest-in' }])
    .png().toBuffer();
  await sharp({ create: { width: 960, height: 540, channels: 3, background: '#080a12' } })
    .composite([{ input: kerubim, left: 0, top: 0 }, { input: luis, left: 432, top: 0 }])
    .webp({ quality: 94 })
    .toFile(path.join(__dirname, 'shushu-et-lulu-duo-site.webp'));
}

main().catch(error => { console.error(error); process.exitCode = 1; });
