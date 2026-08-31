import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const root = process.cwd();
const sourceDir = path.join(root, 'assets', 'personnages', 'cartes');
const desktopDir = path.join(sourceDir, 'crops', 'd');
const mobileDir = path.join(sourceDir, 'crops', 'm');

const slugs = [
  'acidrik-fenlapanse', 'ala-babi', 'baraka', 'bilby', 'calypso-di-mettronome',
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
  await sharp(source)
    .resize(512, 884, { fit: 'cover', position: 'attention' })
    .webp({ quality: 82 })
    .toFile(path.join(desktopDir, `${slug}.webp`));
  await sharp(source)
    .resize(232, 232, { fit: 'cover', position: 'attention' })
    .webp({ quality: 82 })
    .toFile(path.join(mobileDir, `${slug}.webp`));
  console.log(slug);
}
