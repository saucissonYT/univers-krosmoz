#!/usr/bin/env node
/*
  Recalcule les versions (?v=…) des CSS/JS locaux référencés dans les pages
  HTML, à partir du hash de contenu de chaque fichier.

  Pourquoi : le serveur sert les .css/.js versionnés (?v=…) en cache
  immutable pendant 1 an. Après avoir modifié un fichier, relance ce script
  pour que les pages pointent vers la nouvelle version (sinon les visiteurs
  gardent l'ancienne en cache).

  Usage :
    node tools/version-assets.mjs            # applique les changements
    node tools/version-assets.mjs --check    # dry-run : affiche sans modifier

  Couverture :
    - <link href="*.css"> et <script src="*.js"> dans index.html et pages/**.
    - Chargements dynamiques dans scripts/*.js (new URL("…"), chaînes locales).
*/

import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, normalize, sep } from "node:path";

const root = process.cwd();
const DRY_RUN = process.argv.includes("--check");
const HASH_LENGTH = 10;

const IGNORE = /(^|[\\/])(node_modules|\.git|\.data|\.freebuff)([\\/]|$)/;

function walk(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    return entry.isDirectory() ? walk(path) : [path];
  });
}

function toPosix(path) {
  return path.split(sep).join("/");
}

function stripQuery(ref) {
  return ref.split("?")[0].split("#")[0];
}

function hashFile(relPath) {
  if (!existsSync(relPath)) {
    return "";
  }
  return createHash("sha256").update(readFileSync(relPath)).digest("hex").slice(0, HASH_LENGTH);
}

// Résout une référence HTML (relative à la page, ou absolue depuis la racine).
function resolveHtmlRef(htmlFile, ref) {
  if (/^https?:\/\//i.test(ref) || ref.startsWith("//")) {
    return "";
  }
  if (ref.startsWith("/")) {
    return ref.replace(/^\/+/, "");
  }
  return toPosix(normalize(join(dirname(htmlFile), ref)));
}

// Résout une référence trouvée dans un script : d'abord relative au script,
// puis relative à la racine (cas de new URL("data/…", siteRoot)).
function resolveJsRef(jsFile, ref) {
  if (/^https?:\/\//i.test(ref) || ref.startsWith("//")) {
    return "";
  }
  if (ref.startsWith("/")) {
    return ref.replace(/^\/+/, "");
  }
  const fromScript = toPosix(normalize(join(dirname(jsFile), ref)));
  if (existsSync(fromScript)) {
    return fromScript;
  }
  const fromRoot = toPosix(normalize(join(root, ref)));
  return existsSync(fromRoot) ? fromRoot : "";
}

const htmlFiles = ["index.html", ...walk(join(root, "pages")).filter((p) => p.endsWith(".html"))];
const topLevelJsFiles = readdirSync(join(root, "scripts"))
  .filter((name) => name.endsWith(".js"))
  .map((name) => join(root, "scripts", name));

// ---------------------------------------------------------------------------
// 1) Inventaire : tous les fichiers locaux référencés, avec leur hash.
// ---------------------------------------------------------------------------
const hashes = new Map();

function register(ref, fromFile) {
  if (!ref || ref.startsWith("data:")) {
    return "";
  }
  const file = resolveHtmlRef(fromFile, ref);
  if (!file) {
    return "";
  }
  if (hashes.has(file)) {
    return hashes.get(file);
  }
  const hash = hashFile(file);
  if (!hash) {
    return "";
  }
  hashes.set(file, hash);
  return hash;
}

function registerJs(ref, fromFile) {
  if (!ref || ref.startsWith("data:")) {
    return "";
  }
  const file = resolveJsRef(fromFile, ref);
  if (!file) {
    return "";
  }
  if (hashes.has(file)) {
    return hashes.get(file);
  }
  const hash = hashFile(file);
  if (!hash) {
    return "";
  }
  hashes.set(file, hash);
  return hash;
}

// ---------------------------------------------------------------------------
// 2) Réécriture HTML : <link href> et <script src>.
// ---------------------------------------------------------------------------
const htmlAttrRe = /(href|src)="([^"]+\.(?:css|js))(?:\?[^"]*)?"/gi;
let htmlRewrites = 0;
let htmlFilesTouched = 0;

for (const file of htmlFiles) {
  const source = readFileSync(file, "utf8");
  const updated = source.replace(htmlAttrRe, (match, attr, path) => {
    if (/^https?:\/\//i.test(path) || path.startsWith("//")) {
      return match;
    }
    const hash = register(stripQuery(path), file);
    if (!hash) {
      return match;
    }
    const replacement = `${attr}="${path}?v=${hash}"`;
    if (replacement !== match) {
      htmlRewrites += 1;
    }
    return replacement;
  });

  if (updated !== source) {
    htmlFilesTouched += 1;
    if (!DRY_RUN) {
      writeFileSync(file, updated);
    }
  }
}

// ---------------------------------------------------------------------------
// 3) Réécriture des chargements dynamiques dans scripts/*.js.
// ---------------------------------------------------------------------------
const jsRefRe = /(["'])([^"'\n]*\.(?:css|js))(\?[^"'\n]*)?\1/g;
let jsRewrites = 0;
let jsFilesTouched = 0;

for (const file of topLevelJsFiles) {
  const source = readFileSync(file, "utf8");
  const updated = source.replace(jsRefRe, (match, quote, path, query) => {
    if (/^https?:\/\//i.test(path) || path.startsWith("//")) {
      return match;
    }
    const hash = registerJs(stripQuery(path), file);
    if (!hash) {
      return match;
    }
    const replacement = `${quote}${path}?v=${hash}${quote}`;
    if (replacement !== match) {
      jsRewrites += 1;
    }
    return replacement;
  });

  if (updated !== source) {
    jsFilesTouched += 1;
    if (!DRY_RUN) {
      writeFileSync(file, updated);
    }
  }
}

// ---------------------------------------------------------------------------
// 4) Résumé.
// ---------------------------------------------------------------------------
console.log(DRY_RUN ? "Mode dry-run : aucun fichier modifié." : "Versions mises à jour.");
console.log(`Fichiers suivis : ${hashes.size}`);
console.log(`Références HTML mises à jour : ${htmlRewrites} (dans ${htmlFilesTouched} pages)`);
console.log(`Références dynamiques JS mises à jour : ${jsRewrites} (dans ${jsFilesTouched} scripts)`);

const totalRewrites = htmlRewrites + jsRewrites;
if (totalRewrites === 0) {
  console.log("Aucun changement nécessaire : tous les ?v= sont à jour.");
} else if (DRY_RUN) {
  console.error(`Échec du contrôle : ${totalRewrites} référence(s) doivent être mises à jour.`);
  process.exitCode = 1;
}
