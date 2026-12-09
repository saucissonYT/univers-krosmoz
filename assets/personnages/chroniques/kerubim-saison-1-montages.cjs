// Cadrage des captures originales et fond coloré, sans redessin ni flou des personnages.
const fs = require('node:fs');
const path = require('node:path');
const sharp = require('sharp');
const entries = JSON.parse(fs.readFileSync(path.join(__dirname,'kerubim-saison-1-montages.json'),'utf8'));
const svg = (w,h,body) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 960 540">${body}</svg>`);

async function main() {
  const selected = process.argv.slice(2).map(Number);
  for (const entry of entries.filter(e=>!selected.length||selected.includes(e.episode))) {
    let source = sharp(path.join(__dirname,entry.file));
    if (entry.normalize) source = source.resize(800,450,{fit:'fill'});
    const normalized = await source.png().toBuffer();
    const focused = await sharp(normalized).extract(entry.crop).png().toBuffer();
    for (const scale of [1,2]) {
      const w=960*scale,h=540*scale;
      const backdrop=svg(w,h,`<defs><radialGradient id="bg"><stop stop-color="${entry.light}"/><stop offset="1" stop-color="${entry.dark}"/></radialGradient></defs><rect width="960" height="540" fill="url(#bg)"/>`);
      // Le fondu reste sur les bords ; le dessin central et ses expressions restent intacts.
      const edgeMask=svg(w,h,'<defs><linearGradient id="edge"><stop stop-color="white" stop-opacity="0.28"/><stop offset="0.14" stop-color="white"/><stop offset="0.86" stop-color="white"/><stop offset="1" stop-color="white" stop-opacity="0.28"/></linearGradient></defs><rect width="960" height="540" fill="url(#edge)"/>');
      const frame=await sharp(focused).resize(w,h,{fit:'cover',position:'attention'}).ensureAlpha().composite([{input:edgeMask,blend:'dest-in'}]).png().toBuffer();
      const shade=svg(w,h,`<defs><linearGradient id="shade" x1="0" y1="0" x2="0" y2="1"><stop stop-color="${entry.dark}" stop-opacity="0.12"/><stop offset="0.45" stop-color="${entry.dark}" stop-opacity="0"/><stop offset="1" stop-color="${entry.dark}" stop-opacity="0.20"/></linearGradient></defs><rect width="960" height="540" fill="url(#shade)"/>`);
      await sharp(backdrop).composite([{input:frame},{input:shade}]).webp({quality:95}).toFile(path.join(__dirname,`${entry.slug}${scale===2?'-hero':''}.webp`));
    }
    console.log(entry.slug);
  }
}
main().catch(e=>{console.error(e);process.exitCode=1});
