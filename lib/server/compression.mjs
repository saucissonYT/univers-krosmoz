import { promisify } from "node:util";
import { brotliCompress, constants, createBrotliCompress, createGzip, gzip } from "node:zlib";

// Le niveau par défaut de zlib est adapté à une compression hors ligne.
// En HTTP, même la première réponse doit laisser la boucle Node disponible.
const brotliOptions = { params: { [constants.BROTLI_PARAM_QUALITY]: 4 } };
const encodeBrotli = promisify(brotliCompress);
const encodeGzip = promisify(gzip);

// Types textuels compressibles. Les formats déjà compressés (webp, jpg, png,
// mp4, ogg, ico…) sont exclus : la recompression serait inutile et coûteuse.
const COMPRESSIBLE_EXTENSIONS = new Set([
  "",
  ".html",
  ".css",
  ".js",
  ".mjs",
  ".json",
  ".csv",
  ".xml",
  ".txt",
  ".svg"
]);

export function isCompressible(extension) {
  return COMPRESSIBLE_EXTENSIONS.has(String(extension || "").toLowerCase());
}

export function pickEncoding(request, extension, size = Infinity) {
  if (!isCompressible(extension)) {
    return "";
  }

  const accept = String(request?.headers?.["accept-encoding"] || "").toLowerCase();
  if (!accept) return "";
  const weights = new Map();
  for (const token of accept.split(",")) {
    const [encoding, quality] = token.trim().split(/\s*;\s*q\s*=\s*/);
    weights.set(encoding, quality === undefined ? 1 : Number(quality));
  }
  const fallback = weights.get("*") ?? 0;
  // Ne pas mobiliser une tâche zlib pour une petite réponse, sauf si le
  // client refuse une représentation non compressée.
  if (size < 1024 && (weights.get("identity") ?? weights.get("*")) !== 0) return "";
  const br = weights.get("br") ?? fallback;
  const gz = weights.get("gzip") ?? fallback;
  if ((weights.get("identity") ?? 0) > Math.max(br, gz)) return "";
  if (br > 0 && br >= gz) return "br";
  return gz > 0 ? "gzip" : "";
}

export function createCompressionStream(encoding) {
  return encoding === "br" ? createBrotliCompress(brotliOptions) : createGzip();
}

export function compressBuffer(encoding, buffer) {
  return encoding === "br" ? encodeBrotli(buffer, brotliOptions) : encodeGzip(buffer);
}
