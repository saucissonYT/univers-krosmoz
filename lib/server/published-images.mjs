import { readFileSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { root } from "./config.mjs";

// Seule la copie produite pour le déploiement utilise ces URL. Les outils
// éditoriaux et les sauvegardes des jeux conservent leurs chemins d'origine.
const directory = join(root, "output", "publication");
const manifest = join(directory, "manifest.json");
const published = process.argv.includes("--published") ? JSON.parse(readFileSync(manifest, "utf8")) : null;
const files = new Set(published?.files);

export function publishedFile(source) {
  const key = relative(root, source).split(sep).join("/");
  return files.has(key) ? join(directory, key) : source;
}

// Chemins du site uniquement, y compris les URL absolues des métadonnées,
// les srcset, les images de fond CSS et les valeurs des catalogues JSON.
const reference = /(^|["'`(=,\s])((?:https?:\/\/(?:www\.)?univers-krosmoz\.fr\/|\/|(?:\.\.?\/)*)(assets\/[\w./%+ -]+?\.(?:webp|png|jpe?g|gif|avif|svg|ico)))(?:\?v=[\w.-]+)?(?=$|["'`),#\s])/gi;

export function versionImages(text, versions = published?.images) {
  if (!versions || !text.includes("assets/")) return text;
  return text.replace(reference, (match, before, url, path) => {
    let key;
    try { key = decodeURIComponent(path); } catch { return match; }
    const hash = versions[key];
    // Les fichiers qui portent déjà leur empreinte dans le nom sont autonomes.
    if (!hash || key.slice(0, key.lastIndexOf(".")).endsWith(hash)) return match;
    return before + url + "?v=" + hash;
  });
}

// Les catalogues Classique et Splash contiennent aussi des parties sauvegardées.
// Limiter la conversion aux champs d'image, sans modifier les textes des API.
export function publicJson(payload) {
  if (!published) return JSON.stringify(payload);
  return JSON.stringify(payload, (key, value) => {
    if (key === "levelImages" && Array.isArray(value)) {
      return value.map(url => typeof url === "string" ? versionImages(url) : url);
    }
    return (key === "image" || key === "portrait" || key === "primaryImage") && typeof value === "string"
      ? versionImages(value) : value;
  });
}
