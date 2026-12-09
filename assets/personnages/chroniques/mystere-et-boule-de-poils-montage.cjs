// Montages des dessins existants : détourage manuel, aucun personnage redessiné.
const sharp = require('sharp');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const scale = process.argv.includes('--hero') ? 2 : 1;
const suffix = scale === 2 ? '-hero' : '';
const svg = (w, h, body) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">${body}</svg>`);

async function kerubim() {
  // Réutiliser exactement le détourage déjà validé pour la vignette rouge.
  const source = fs.readFileSync(path.join(__dirname, 'shushu-et-lulu-duo-rouge.cjs'), 'utf8');
  const start = source.indexOf('  const catMask =');
  const end = source.indexOf('  const catPortrait =');
  if (start < 0 || end < start) throw new Error('Détourage de Kerubim introuvable');
  const AsyncFunction = Object.getPrototypeOf(async function () {}).constructor;
  return new AsyncFunction('sharp', 'path', 'root', 'svg', 'scale', source.slice(start, end) +
    'return sharp(catPixels, { raw: catInfo }).extract({left:855,top:180,width:540,height:761}).resize({height:800*scale}).png().toBuffer();')(sharp, path, root, svg, scale);
}

async function layer(input, left, top) {
  left *= scale;
  top *= scale;
  const { width, height } = await sharp(input).metadata();
  const x = Math.max(0, -left), y = Math.max(0, -top);
  return { input: await sharp(input).extract({ left: x, top: y,
    width: Math.min(width - x, 960 * scale - Math.max(0, left)),
    height: Math.min(height - y, 540 * scale - Math.max(0, top)) }).toBuffer(),
  left: Math.max(0, left), top: Math.max(0, top) };
}

function background(light, dark) {
  return svg(960 * scale, 540 * scale, `<defs><radialGradient id="color"><stop stop-color="${light}"/><stop offset="1" stop-color="${dark}"/></radialGradient></defs><rect width="100%" height="100%" fill="url(#color)"/>`);
}

async function main() {
  const cat = await kerubim();
  const louMask = svg(1672, 941, `<path fill="white" d="M634 941 Q577 941 551 941 Q474 879 439 763 Q411 674 439 563 Q461 454 524 350 Q564 272 586 187 Q615 66 710 34 Q809 2 908 22 Q1006 45 1046 146 Q1064 193 1075 271 Q1099 428 1241 565 L1216 552 Q1257 642 1235 721 Q1226 818 1145 886 L1092 941 Z"/>`);
  const { data: lou, info: louInfo } = await sharp(path.join(root, 'LOU.webp')).ensureAlpha()
    .composite([{ input: louMask, blend: 'dest-in' }]).raw().toBuffer({resolveWithObject:true});
  // Retirer les dernières franges du mur rouge, hors du livre et du visage.
  for (let y = 0; y < 700; y++) {
    for (let x = 420; x < 1260; x++) {
      if (x > 690 && x < 1020 && y > 290) continue;
      const i = (y * louInfo.width + x) * 4;
      if (lou[i] > lou[i+1] * 1.8 && lou[i+1] < 100 && lou[i+2] < 110) lou[i+3] = 0;
    }
  }
  const louPortrait = await sharp(lou, {raw:louInfo}).extract({left:420,top:0,width:840,height:941})
    .resize({height:620 * scale}).png().toBuffer();
  // Silhouette du portrait JORIS.webp déjà utilisé sur sa fiche.
  const jorisMask = svg(1672, 941, `<path fill="white" d="M924 582 Q934 522 978 475 L1012 422 L1011 440 Q1040 428 1063 430 Q1048 452 1017 468 L1029 469 L1031 474 Q1017 482 1000 484 Q966 519 948 582 L945 536 Q984 525 1028 528 Q1041 566 1021 600 L1010 608 L1024 627 L1019 639 L1033 645 Q1027 684 982 724 L973 731 Q1003 741 1013 754 L981 771 L986 789 L971 781 L973 801 L957 791 Q974 806 990 807 L997 821 L990 843 L978 848 Q988 858 986 866 L970 866 L972 878 L961 877 L955 864 L950 873 L943 869 L939 858 L929 866 L922 860 L923 840 L935 826 L923 798 L909 796 L895 850 L947 897 L969 917 L954 941 H840 L850 898 L862 835 L850 809 L833 823 L824 820 L824 813 Q807 829 798 819 L807 809 Q792 817 792 808 L811 797 Q791 802 787 794 L807 789 Q787 782 791 774 Q807 784 816 780 L817 766 Q820 759 827 774 L832 785 L847 777 L860 762 Q809 754 786 716 L795 661 Q765 654 747 636 L736 620 L747 620 L737 605 L741 598 L751 611 L749 577 Q761 591 759 615 L768 611 L767 625 Q783 643 798 645 Q802 590 820 574 L844 572 Q876 547 924 540 Z"/>`);
  const jorisCutout = await sharp(path.join(root, 'JORIS.webp')).ensureAlpha()
    .composite([{input:jorisMask, blend:'dest-in'}]).png().toBuffer();
  const jorisPortrait = await sharp(jorisCutout)
    .extract({left:730,top:420,width:340,height:521})
    .resize({height:520 * scale}).png().toBuffer();
  await sharp(background('#386b53', '#102b24')).composite([
    await layer(await sharp(cat).resize({height:660 * scale}).toBuffer(), 570, 45),
    await layer(louPortrait, -65, 5),
    await layer(jorisPortrait, 315, 100)
  ]).webp({quality:94}).toFile(path.join(__dirname, `mystere-et-boule-de-poils-trio-vert${suffix}.webp`));
}
main().catch(error => { console.error(error); process.exitCode = 1; });
