import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const root = process.cwd();
const sourceDir = path.join(root, 'assets', 'personnages', 'cartes');
const desktopDir = path.join(sourceDir, 'crops', 'd');
const mobileDir = path.join(sourceDir, 'crops', 'm');

// Sur ces illustrations, le recadrage automatique coupe le visage ou le place sous le nom.
// Coordonnées dans l'illustration d'origine, avant réduction pour la carte ordinateur.
const desktopFrames = {
  'demon-xiv': { left: 1060, top: 560, width: 301, height: 520 },
  'demon-xv': { left: 714, top: 0, width: 626, height: 1080 },
  groukakoss: { left: 665, top: 238, width: 488, height: 842 },
  many: { left: 654, top: 0, width: 626, height: 1080 },
  'pym-eoliath': { left: 752, top: 0, width: 626, height: 1080 }
};

const slugs = [
  'ala-babi', 'baraka', 'bilby', 'calypso-di-mettronome',
  'corruption', 'crail', 'demon-i', 'demon-ii', 'demon-iii', 'demon-ix',
  'demon-v', 'demon-vi', 'demon-x', 'demon-xiv', 'demon-xix', 'demon-xv',
  'demon-xvi', 'demon-xvii', 'demon-xviii', 'demon-xxi', 'demon-xxii',
  'demon-xxiii', 'demone-iv', 'demone-vii', 'demone-viii', 'demone-xi',
  'demone-xiii', 'demone-xx', 'ejipe', 'galgarion', 'groukakoss', 'guerre',
  'lily', 'many', 'midi', 'misere', 'noir-jack', 'pym-eoliath', 'servitude'
];

await fs.mkdir(desktopDir, { recursive: true });
await fs.mkdir(mobileDir, { recursive: true });

for (const slug of slugs) {
  const source = path.join(sourceDir, `${slug}.webp`);
  const desktop = sharp(source);
  if (desktopFrames[slug]) desktop.extract(desktopFrames[slug]);
  await desktop
    .resize(512, 884, { fit: 'cover', position: 'attention' })
    .webp({ quality: 82 })
    .toFile(path.join(desktopDir, `${slug}.webp`));
  await sharp(source)
    .resize(232, 232, { fit: 'cover', position: 'attention' })
    .webp({ quality: 82 })
    .toFile(path.join(mobileDir, `${slug}.webp`));
  console.log(slug);
}
