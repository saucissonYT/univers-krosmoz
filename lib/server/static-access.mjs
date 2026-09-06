import { realpathSync } from "node:fs";
import { extname, isAbsolute, posix, relative, sep } from "node:path";
import { root } from "./config.mjs";

const publicRootFiles = new Set(["index.html", "404.html", "favicon.ico", "robots.txt", "sitemap.xml"]);
const publicDataFiles = new Set([
  "almanax/merydes.json", "artefacts-items.js", "artefacts-wakfu-items.js",
  "gallery/bannieres.js", "games/krosmoz-quiz.csv", "home-rail.json",
  "krosmoz-dle.json", "latest-fiches.js", "card-images.js", "lexique/entries.js",
  "oeuvres/works-crops.js", "personnages/character-links.json", "personnages/crops.json",
  "repliques/repliques.json", "search/search-data.js", "splash-dle.json",
  "splash-dle-settings.json", "krosmoz-fighting/artifacts.js",
  "krosmoz-fighting/combatants.js", "krosmoz-fighting/locations.js",
  "krosmoz-fighting/relationships.js"
]);
const assetExtensions = new Set([
  ".webp", ".png", ".jpg", ".jpeg", ".jfif", ".gif", ".avif", ".svg", ".ico",
  ".woff2", ".woff", ".ttf", ".otf", ".eot", ".css",
  ".ogg", ".mp3", ".wav", ".mp4", ".webm"
]);
const localFiles = new Set([
  "pages/jeux/krosmoz-fighting-cadrage.html", "pages/jeux/krosmoz-fighting-cadrage-2.html",
  "scripts/krosmoz-fighting/cadrage.js", "scripts/krosmoz-fighting/cadrage-2.js",
  "styles/jeux/krosmoz-fighting-cadrage.css", "styles/jeux/krosmoz-fighting-cadrage-2.css"
]);

export function normalizeStaticPath(pathname) {
  const decoded = decodeURIComponent(pathname);
  // Un seul décodage ; les antislashs et caractères de contrôle ne sont pas des chemins publics.
  if (/[\\\x00-\x1f\x7f]/.test(decoded)) return null;
  return posix.normalize(decoded);
}

export function isLocalStaticRequest(request) {
  const address = request.socket?.remoteAddress;
  const host = String(request.headers.host || "").toLowerCase();
  return ["127.0.0.1", "::1", "::ffff:127.0.0.1"].includes(address)
    && /^(localhost|127\.0\.0\.1|\[::1\])(?::\d+)?$/.test(host);
}

function isAllowedRelativeFile(file, local) {
  const segments = file.split("/");
  if (segments.some((part) => !part || part.startsWith(".") || /[:\\]/.test(part))) return false;
  if (localFiles.has(file.toLowerCase())) return local;
  const extension = extname(file);
  if (publicRootFiles.has(file)) return true;
  if (file.startsWith("pages/")) return extension === ".html";
  if (file.startsWith("assets/")) return assetExtensions.has(extension);
  if (file.startsWith("styles/")) return extension === ".css";
  if (file.startsWith("scripts/")) return extension === ".js" || (local && extension === ".mjs");
  if (file.startsWith("data/")) return publicDataFiles.has(file.slice(5));
  return local && file.startsWith("tools/") && [".js", ".mjs"].includes(extension);
}

export function isAllowedStaticFile(filePath, request) {
  const local = isLocalStaticRequest(request);
  const allowed = (base, target) => {
    const file = relative(base, target);
    return !isAbsolute(file) && isAllowedRelativeFile(file.split(sep).join("/"), local);
  };
  if (!allowed(root, filePath)) return false;
  try {
    // Un lien symbolique dans assets/ ne doit pas exposer un fichier privé ou extérieur.
    return allowed(realpathSync(root), realpathSync(filePath));
  } catch {
    return false;
  }
}
