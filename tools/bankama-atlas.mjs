import sharp from "sharp";

// Les planches du jeu d'origine mélangent les équipements de tous les territoires.
// Regrouper les rectangles par tenue, sans redimensionner ni modifier les points d'ancrage.
export async function repartirTenues(equipement, lire, ecrire) {
  const sources = await Promise.all(equipement.sheets.map(url =>
    sharp(lire(url)).ensureAlpha().raw().toBuffer({ resolveWithObject: true })
  ));
  const planches = [];
  const bord = 1;
  for (const [index, tenue] of equipement.sets.entries()) {
    const sprites = Object.values(tenue.fixed).sort((a, b) => b[3] - a[3]);
    let x = bord, y = bord, largeur = 0, hauteur = 0;
    const copies = [];
    for (const sprite of sprites) {
      const [sx, sy, w, h, , , , feuille] = sprite;
      const image = sources[feuille];
      if (!image || image.info.channels !== 4 || ![sx, sy, w, h].every(Number.isInteger) ||
          sx < 0 || sy < 0 || w < 1 || h < 1 || sx + w > image.info.width || sy + h > image.info.height) {
        throw new Error("Rectangle de tenue incorrect " + index);
      }
      if (x + w + bord > 1024) {
        x = bord;
        y = hauteur + bord;
      }
      copies.push({ image, sx, sy, w, h, x, y });
      sprite[0] = x;
      sprite[1] = y;
      sprite[7] = index;
      largeur = Math.max(largeur, x + w + bord);
      hauteur = Math.max(hauteur, y + h + bord);
      x += w + 2 * bord;
    }
    const pixels = Buffer.alloc(largeur * hauteur * 4);
    for (const { image, sx, sy, w, h, x, y } of copies) {
      for (let j = 0; j < h; j++) {
        const depart = ((sy + j) * image.info.width + sx) * 4;
        image.data.copy(pixels, ((y + j) * largeur + x) * 4, depart, depart + w * 4);
      }
    }
    const raw = { width: largeur, height: hauteur, channels: 4 };
    const webp = await sharp(pixels, { raw }).webp({ lossless: true, effort: 3 }).toBuffer();
    const controle = await sharp(webp).ensureAlpha().raw().toBuffer();
    // WebP peut ignorer les canaux RVB des pixels intégralement transparents.
    for (let i = 0; i < pixels.length; i += 4) {
      if (pixels[i + 3] !== controle[i + 3] ||
          (pixels[i + 3] && pixels.readUInt32LE(i) !== controle.readUInt32LE(i))) {
        throw new Error("Rendu de tenue modifié " + index + " au pixel " + i / 4);
      }
    }
    planches.push(ecrire(webp));
  }
  equipement.sheets = planches;
}
