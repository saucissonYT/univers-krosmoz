#!/usr/bin/env node
// Calcule les dépendances avant leurs chargeurs, puis les pages HTML.
// --check effectue exactement le même calcul en mémoire, sans écriture.
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { dirname, extname, isAbsolute, join, relative, resolve } from "node:path";

const root = process.cwd();
const dryRun = process.argv.includes("--check");
const originals = new Map();
const computed = new Map();
const hashes = new Map();
const visiting = new Set();
const jsPattern = /(["'])([^"'\r\n]*\.(?:css|m?js))((?:[?#][^"'\r\n]*)?)\1/g;
const htmlPattern = /\b(href|src)=(['"])([^'"\r\n]+\.(?:css|m?js))((?:[?#][^'"\r\n]*)?)\2/gi;

function walk(dir) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name)).flatMap((entry) => {
    if (entry.isSymbolicLink() || ["node_modules", ".git", ".data", ".freebuff"].includes(entry.name)) return [];
    const file = join(dir, entry.name);
    return entry.isDirectory() ? walk(file) : [file];
  });
}
function read(file) {
  if (!originals.has(file)) originals.set(file, readFileSync(file, "utf8"));
  return originals.get(file);
}
function target(path, from, script) {
  if (/^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(path)) return null;
  const candidates = path.startsWith("/") ? [resolve(root, "." + path)] : [resolve(dirname(from), path), ...(script ? [resolve(root, path)] : [])];
  return candidates.find((file) => {
    const rel = relative(root, file);
    return !rel.startsWith("..") && !isAbsolute(rel) && existsSync(file) && statSync(file).isFile();
  }) || null;
}
function version(suffix, hash) {
  const hashAt = suffix.indexOf("#");
  const fragment = hashAt < 0 ? "" : suffix.slice(hashAt);
  const query = (hashAt < 0 ? suffix : suffix.slice(0, hashAt)).replace(/^\?/, "");
  const params = query ? query.split("&").filter((part) => !/^v(?:=|$)/.test(part)) : [];
  return "?" + [...params, "v=" + hash].join("&") + fragment;
}
function assetHash(file) {
  if (hashes.has(file)) return hashes.get(file);
  if (visiting.has(file)) throw new Error("Cycle de dépendances : " + [...visiting, file].map((path) => relative(root, path)).join(" → "));
  visiting.add(file);
  let content;
  if ([".js", ".mjs"].includes(extname(file))) {
    content = read(file).replace(jsPattern, (match, quote, path, suffix) => {
      const dependency = target(path, file, true);
      return dependency ? quote + path + version(suffix, assetHash(dependency)) + quote : match;
    });
    computed.set(file, content);
  } else {
    content = readFileSync(file);
  }
  visiting.delete(file);
  const hash = createHash("sha256").update(content).digest("hex").slice(0, 10);
  hashes.set(file, hash);
  return hash;
}

// Aucune écriture tant que tout le graphe n'a pas été calculé sans erreur.
try {
  for (const file of walk(join(root, "scripts")).filter((file) => /\.m?js$/.test(file))) assetHash(file);
  const pages = [join(root, "index.html"), ...walk(join(root, "pages")).filter((file) => file.endsWith(".html"))].filter(existsSync);
  for (const file of pages) {
    computed.set(file, read(file).replace(htmlPattern, (match, attr, quote, path, suffix) => {
      const dependency = target(path, file, false);
      return dependency ? attr + "=" + quote + path + version(suffix, assetHash(dependency)) + quote : match;
    }));
  }
  const changes = [...computed].filter(([file, content]) => read(file) !== content);
  if (!dryRun) for (const [file, content] of changes) writeFileSync(file, content, "utf8");
  const htmlCount = changes.filter(([file]) => file.endsWith(".html")).length;
  console.log((dryRun ? "Contrôle sans écriture" : "Versionnement effectué") + " : " + htmlCount + " page(s), " + (changes.length - htmlCount) + " script(s) à actualiser.");
  if (dryRun && changes.length) {
    for (const [file] of changes) console.error(relative(root, file));
    process.exitCode = 1;
  } else if (!changes.length) console.log("Toutes les versions sont à jour.");
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
