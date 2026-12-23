import { readFileSync, statSync } from "node:fs";
import { join, normalize } from "node:path";

const oldRepliquePath = /^\/assets\/audio\/repliques\/(?:[a-z0-9]+(?:-[a-z0-9]+)*\/)*[a-z0-9]+(?:[.-][a-z0-9]+)*\.(?:ogg|mp3)$/;
const catalogueRepliquePath = /^\/assets\/audio\/repliques\/catalogue\/[a-z0-9]+(?:-[a-z0-9]+)*\/[a-z0-9]+(?:-[a-z0-9]+)*\/q\d+\.\d+\.(?:ogg|mp3)$/;
let cachedFile, cachedVersion, aliases;

export function movedRepliqueFile(root, pathname) {
  if (!oldRepliquePath.test(pathname)) return null;
  try {
    const file = join(root, "data/repliques/anciens-chemins-audio.json");
    const stat = statSync(file);
    const version = [stat.ino, stat.mtimeMs, stat.ctimeMs, stat.size].join(":");
    if (cachedFile !== file || cachedVersion !== version) {
      aliases = JSON.parse(readFileSync(file, "utf8"));
      cachedFile = file;
      cachedVersion = version;
    }
    const target = aliases?.[pathname];
    return typeof target === "string" && catalogueRepliquePath.test(target)
      ? normalize(join(root, target)) : null;
  } catch {
    return null;
  }
}
