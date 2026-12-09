const fs = require('node:fs');
const path = require('node:path');
const sharp = require('sharp');
const root = path.resolve(__dirname, '..');
const assets = path.join(root, 'assets/personnages/chroniques');

async function main() {
  // Vector silhouettes retain the original site artwork and remove its background.
  const cat = 'M971 240 Q990 222 1034 220 L1084 207 L1140 211 L1196 204 Q1222 192 1247 190 Q1253 209 1243 239 L1302 236 L1321 220 L1320 238 L1344 229 L1338 243 L1370 246 L1349 263 Q1334 281 1330 311 Q1337 383 1292 452 L1261 489 L1283 485 L1251 514 L1218 524 Q1292 560 1306 617 Q1336 654 1333 691 Q1326 736 1279 759 L1285 782 L1303 789 L1274 793 L1304 811 L1278 812 L1293 843 L1269 830 L1259 941 L894 941 Q889 875 893 803 L907 738 Q887 686 902 643 Q906 608 938 585 L961 568 L960 535 L947 502 L941 477 L916 463 L920 448 L899 430 L909 418 L887 404 L895 388 L877 375 L888 361 L876 351 L894 342 L885 332 L904 319 L917 297 L928 284 L914 281 L943 272 L950 257 L979 250 Z';
  const warrior = 'M307 0 L375 0 Q390 100 398 174 Q443 157 480 181 L491 0 L518 0 Q542 122 572 184 Q617 212 635 275 Q643 311 632 359 L626 432 L850 609 L898 602 Q933 586 964 619 Q1004 646 1021 690 Q1010 718 991 728 L1010 751 L1110 715 L1110 1080 L72 1080 Q125 979 169 914 L183 868 L169 796 Q138 739 164 679 Q163 596 195 527 Q212 449 256 402 L301 378 L10 182 L245 226 L275 188 L247 148 L273 117 L287 57 Z';
  async function cutout(file, w, h, silhouette, background, protectedShape, interiorSeeds = []) {
    const mask = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><path fill="white" d="${silhouette}"/></svg>`);
    const {data,info} = await sharp(path.join(root,file)).ensureAlpha().composite([{input:mask,blend:'dest-in'}]).raw().toBuffer({resolveWithObject:true});
    const protect = await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><path fill="white" d="${protectedShape}"/></svg>`)).ensureAlpha().raw().toBuffer();
    const queue=new Int32Array(w*h), seen=new Uint8Array(w*h);
    let first=0,last=0;
    for(let p=0;p<w*h;p++)if(!data[p*4+3]){queue[last++]=p;seen[p]=1;}
    for(const [x,y] of interiorSeeds){const p=y*w+x;if(!seen[p]){queue[last++]=p;seen[p]=1;data[p*4+3]=0;}}
    while(first<last){
      const p=queue[first++], x=p%w;
      for(const n of [x?p-1:-1,x<w-1?p+1:-1,p-w,p+w]){
        if(n<0||n>=w*h||seen[n])continue;
        seen[n]=1;
        const i=n*4;
        if(protect[i+3]>0)continue;
        if(background(data[i],data[i+1],data[i+2])){data[i+3]=0;queue[last++]=n;}
      }
    }
    return (await sharp(data,{raw:info}).png().toBuffer()).toString('base64');
  }
  const cleanAtcham = await cutout('assets/personnages/ATCHAM.webp',1920,1080,warrior,(r,g,b)=>g>r*.985 && g>b*1.1 && g>105,
    'M490 0 L516 0 Q530 95 559 147 Q583 195 607 212 L540 234 L487 199 Z M10 182 L224 221 L951 658 L916 688 Z M477 484 L524 526 L685 615 L732 622 L701 695 Q580 657 478 590 Z', [[523,650],[644,552]]);
  const cleanKerubim = await cutout('assets/personnages/KERUBIM.webp',1672,941,cat,(r,g,b)=>g>b*1.8 && r>b*1.7 && g>r*.9,
    'M995 558 Q1090 532 1170 520 Q1250 535 1287 578 Q1322 631 1332 676 Q1346 720 1280 762 L1250 941 L900 941 L900 800 Q900 750 912 710 Q890 662 912 610 Z');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1920" height="1080" viewBox="0 0 1920 1080">
    <defs>
      <radialGradient id="wine" cx="53%" cy="36%" r="77%"><stop stop-color="#8d384b"/><stop offset=".5" stop-color="#4c172b"/><stop offset="1" stop-color="#190b1a"/></radialGradient>
      <radialGradient id="glow"><stop stop-color="#cf8074" stop-opacity=".19"/><stop offset="1" stop-color="#cf8074" stop-opacity="0"/></radialGradient>
      <linearGradient id="lower" x2="0" y2="1"><stop offset=".6" stop-color="#130816" stop-opacity="0"/><stop offset="1" stop-color="#130816" stop-opacity=".34"/></linearGradient>
      <pattern id="grain" width="7" height="7" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r=".6" fill="#f5d9c6" opacity=".055"/></pattern>
      <clipPath id="atcham"><path d="${warrior}"/></clipPath>
      <clipPath id="kerubim"><path d="${cat}"/></clipPath>
    </defs>
    <rect width="1920" height="1080" fill="url(#wine)"/>
    <ellipse cx="1050" cy="340" rx="1000" ry="700" fill="url(#glow)"/>
    <rect width="1920" height="1080" fill="url(#grain)"/>
    <g transform="translate(25,-20) scale(1.16)"><image href="data:image/png;base64,${cleanAtcham}" width="1920" height="1080"/></g>
    <g transform="translate(-265,-330) scale(1.5)"><image href="data:image/png;base64,${cleanKerubim}" width="1672" height="941"/></g>
    <rect width="1920" height="1080" fill="url(#lower)"/>
  </svg>`;
  fs.writeFileSync(path.join(assets, 'sources/un-frere-a-defendre-v2.svg'), svg, 'utf8');
  await sharp(Buffer.from(svg)).webp({quality: 95}).toFile(path.join(assets, 'un-frere-a-defendre-v2-hero.webp'));
  await sharp(Buffer.from(svg)).resize(960,540).webp({quality:94}).toFile(path.join(assets, 'un-frere-a-defendre-v2.webp'));
  console.log('Illustration exportée : miniature 960 × 540 et bandeau 1920 × 1080.');
}
main().catch(error => {console.error(error);process.exitCode=1;});
