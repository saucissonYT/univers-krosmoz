import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

const ROOT = process.cwd();
const DRY_RUN = process.argv.includes("--dry-run");
const VARIANT_WIDTH = 640;
const MIN_BYTES_FOR_SRCSET = 200 * 1024; // ne générer srcset que pour les images > 200 Ko

function walk(dir, exts) {
  const out = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.name === "node_modules" || e.name === ".git" || e.name === ".data") continue;
    const p = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...walk(p, exts));
    else if (exts.has(path.extname(e.name).toLowerCase())) out.push(p);
  }
  return out;
}

const htmlFiles = ["index.html", ...walk(path.join(ROOT, "pages"), new Set([".html"]))];

// ---- 1. Extraire tous les <img src> et résoudre les chemins ----------------
const imgTagRe = /<img\b[^>]*>/g;
const srcRe = /\bsrc="([^"]+)"/;

// src normalisé (chemin relatif ROOT) -> { file, occurrences }
const srcMap = new Map();
for (const f of htmlFiles) {
  const text = fs.readFileSync(f, "utf8");
  let m;
  const r = new RegExp(imgTagRe.source, "g");
  while ((m = r.exec(text))) {
    const tag = m[0];
    const sm = tag.match(srcRe);
    if (!sm) continue;
    let src = sm[1];
    if (/^(https?:|data:|#|\/\/)/.test(src)) continue;
    src = src.split("?")[0].split("#")[0];
    const abs = src.startsWith("/")
      ? path.resolve(ROOT, "." + src)
      : path.resolve(path.dirname(path.resolve(f)), src);
    const rel = path.relative(ROOT, abs).split(path.sep).join("/");
    if (!srcMap.has(rel)) srcMap.set(rel, { file: abs, count: 0 });
    srcMap.get(rel).count++;
  }
}

// ---- 2. Dimensions + taille de fichier ------------------------------------
console.log(`Lecture des dimensions pour ${srcMap.size} images...`);
const dims = new Map();
const missing = [];
const tasks = [...srcMap.entries()];
for (const [rel, info] of tasks) {
  if (!fs.existsSync(info.file)) {
    missing.push(rel);
    continue;
  }
  try {
    const meta = await sharp(info.file).metadata();
    if (meta.width && meta.height) {
      dims.set(rel, {
        width: meta.width,
        height: meta.height,
        size: fs.statSync(info.file).size,
      });
    } else {
      missing.push(rel);
    }
  } catch {
    missing.push(rel);
  }
}

console.log(`Dimensions lues : ${dims.size}`);
if (missing.length) {
  console.log(`Impossible de lire : ${missing.length}`);
  missing.slice(0, 20).forEach((x) => console.log("  " + x));
}

// ---- 3. Générer les variantes srcset --------------------------------------
const heavy = [...dims.entries()].filter(
  ([, d]) => d.size >= MIN_BYTES_FOR_SRCSET && d.width > VARIANT_WIDTH
);
console.log(`\nVariantes srcset à générer : ${heavy.length}`);

const variants = new Map(); // rel -> { variantRel, variantWidth }
for (const [rel, d] of heavy) {
  const ext = path.extname(rel);
  const base = rel.slice(0, -ext.length);
  const variantRel = `${base}-${VARIANT_WIDTH}w${ext}`;
  const variantAbs = path.join(ROOT, variantRel);
  const lowerExt = ext.toLowerCase();
  const isPng = lowerExt === ".png";
  const isJpg = lowerExt === ".jpg" || lowerExt === ".jpeg";

  if (!DRY_RUN && !fs.existsSync(variantAbs)) {
    const pipeline = sharp(path.join(ROOT, rel))
      .resize({ width: VARIANT_WIDTH, withoutEnlargement: true });
    if (isPng) {
      await pipeline.png({ compressionLevel: 9 }).toFile(variantAbs);
    } else if (isJpg) {
      await pipeline.jpeg({ quality: 80, mozjpeg: true }).toFile(variantAbs);
    } else {
      await pipeline.webp({ quality: 80 }).toFile(variantAbs);
    }
  }
  variants.set(rel, { variantRel, variantWidth: VARIANT_WIDTH });
}

// ---- 4. Réécrire les <img> dans le HTML -----------------------------------
let htmlRewrites = 0;
let imgTouched = 0;
let filesTouched = 0;

for (const f of htmlFiles) {
  const text = fs.readFileSync(f, "utf8");
  const r = new RegExp(imgTagRe.source, "g");
  let firstImg = true;
  let fileChanged = false;

  const newText = text.replace(r, (tag) => {
    const sm = tag.match(srcRe);
    if (!sm) return tag;
    let src = sm[1];
    if (/^(https?:|data:|#|\/\/)/.test(src)) return tag;
    const cleanSrc = src.split("?")[0].split("#")[0];
    const abs = cleanSrc.startsWith("/")
      ? path.resolve(ROOT, "." + cleanSrc)
      : path.resolve(path.dirname(path.resolve(f)), cleanSrc);
    const rel = path.relative(ROOT, abs).split(path.sep).join("/");
    const d = dims.get(rel);
    if (!d) return tag;

    let attrs = "";

    // width/height
    if (!/\bwidth=/.test(tag) && !/\bheight=/.test(tag)) {
      attrs += ` width="${d.width}" height="${d.height}"`;
    }

    // loading
    if (!/\bloading=/.test(tag)) {
      if (!firstImg) attrs += ` loading="lazy"`;
    }

    // srcset
    const v = variants.get(rel);
    if (v && !/\bsrcset=/.test(tag)) {
      // La variante vit dans le même dossier que l'original : on insère
      // "-640w" avant l'extension du src tel qu'écrit dans la page, ce qui
      // préserve le préfixe relatif (../../) ou absolu (/assets/...).
      const srcNoQuery = src.split("?")[0];
      const dot = srcNoQuery.lastIndexOf(".");
      const variantSrc =
        dot > -1
          ? srcNoQuery.slice(0, dot) + `-${VARIANT_WIDTH}w` + srcNoQuery.slice(dot)
          : srcNoQuery;
      attrs += ` srcset="${variantSrc} ${VARIANT_WIDTH}w, ${src} ${d.width}w"`;
      attrs += ` sizes="(max-width: ${VARIANT_WIDTH}px) 100vw, ${d.width}px"`;
    }

    if (!attrs) {
      firstImg = false;
      return tag;
    }

    // insérer les attributs avant le > final (gérer />)
    const selfClosing = tag.endsWith("/>");
    const trimmed = selfClosing ? tag.slice(0, -2) : tag.slice(0, -1);
    const newTag = trimmed + attrs + (selfClosing ? "/>" : ">");

    imgTouched++;
    htmlRewrites++;
    fileChanged = true;
    firstImg = false;
    return newTag;
  });

  if (fileChanged) {
    filesTouched++;
    if (!DRY_RUN) fs.writeFileSync(f, newText);
  }
}

console.log(`\n${DRY_RUN ? "=== DRY-RUN ===" : "=== APPLIQUÉ ==="}`);
console.log(`Images traitées : ${imgTouched}`);
console.log(`Pages modifiées : ${filesTouched}`);
console.log(`Variantes srcset : ${variants.size} (générées si absentes)`);
