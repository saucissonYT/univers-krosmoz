import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { isAllowedStaticFile, publicDataFiles } from "../lib/server/static-access.mjs";

// U+2013 et U+2014, y compris les entités HTML, les échappements JS/CSS et les URL.
const forbidden = new RegExp([
  /[\u2013\u2014]/,
  /&[nm]dash;|&#0*(?:821[12]|15[01])(?!\d)|&#x0*(?:201[34]|9[67])(?![\da-f])/,
  /\\u(?:201[34]|\{0*201[34]\})|\\(?:00201[34]|0?201[34](?![\da-f]))/,
  /%e2%80%9[34]/
].map(pattern => pattern.source).join("|"), "i");

// Ces catalogues alimentent les API sans être servis directement comme fichiers.
const serverData = [
  "classique/legacy-catalog.json", "dle/legacy-content-targets.json",
  "games/quizdle-versions.json", "splash-dle-reference.json"
];

export function checkSiteDashes(generated = new Map()) {
  const root = process.cwd();
  const files = new Set(generated.keys());
  const publicRequest = { headers: {}, socket: {} };
  const data = [...publicDataFiles, ...serverData].map(name => join("data", name));
  for (const name of ["index.html", "404.html", "robots.txt", "sitemap.xml", "server.js", ...data]) {
    const file = join(root, name);
    if (existsSync(file)) files.add(file);
  }
  for (const name of ["pages", "scripts", "styles", "assets", "lib"]) {
    const directory = join(root, name);
    if (!existsSync(directory)) continue;
    for (const entry of readdirSync(directory, { recursive: true, withFileTypes: true })) {
      if (!entry.isFile() || !/\.(?:html|css|m?js|json|svg)$/i.test(entry.name)) continue;
      const file = join(entry.parentPath, entry.name);
      if (name === "lib" || isAllowedStaticFile(file, publicRequest)) files.add(file);
    }
  }

  const errors = [];
  for (const file of files) {
    const text = generated.get(file) ?? readFileSync(file, "utf8");
    const index = text.search(forbidden);
    if (index < 0) continue;
    const line = text.slice(0, index).split(/\r\n?|\n/).length;
    errors.push(relative(root, file).split(sep).join("/") + ":" + line);
  }
  if (errors.length) {
    throw new Error("Publication bloquée. Remplacer chaque cadratin ou demi-cadratin par un tiret simple (-).\n" + errors.join("\n"));
  }
  console.log("Aucun cadratin ni demi-cadratin détecté dans " + files.size + " fichiers du site.");
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    checkSiteDashes();
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
