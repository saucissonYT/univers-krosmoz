import {
  brotliCompressSync,
  createBrotliCompress,
  createGzip,
  gzipSync
} from "node:zlib";

// Types textuels compressibles. Les formats déjà compressés (webp, jpg, png,
// mp4, ogg, ico…) sont exclus : la recompression serait inutile et coûteuse.
const COMPRESSIBLE_EXTENSIONS = new Set([
  "",
  ".html",
  ".css",
  ".js",
  ".mjs",
  ".json",
  ".xml",
  ".txt",
  ".svg"
]);

export function isCompressible(extension) {
  return COMPRESSIBLE_EXTENSIONS.has(String(extension || "").toLowerCase());
}

export function pickEncoding(request, extension) {
  if (!isCompressible(extension)) {
    return "";
  }

  const accept = String(request?.headers?.["accept-encoding"] || "").toLowerCase();
  if (!accept) {
    return "";
  }
  if (accept.includes("br")) {
    return "br";
  }
  if (accept.includes("gzip")) {
    return "gzip";
  }
  return "";
}

export function createCompressionStream(encoding) {
  return encoding === "br" ? createBrotliCompress() : createGzip();
}

export function compressBuffer(encoding, buffer) {
  return encoding === "br" ? brotliCompressSync(buffer) : gzipSync(buffer);
}
