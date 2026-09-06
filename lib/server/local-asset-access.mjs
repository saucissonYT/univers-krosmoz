import { timingSafeEqual } from "node:crypto";
import { enableLocalAssetSave, localAssetSaveToken } from "./config.mjs";
import { isLocalPreviewRequest } from "./http.mjs";

export function canSaveLocalAsset(request) {
  if (!enableLocalAssetSave || !isLocalPreviewRequest(request)) return false;
  const headers = request.headers;
  // Cet outil se consulte directement, pas à travers un proxy.
  if (Object.keys(headers).some((name) => name === "forwarded" || name.startsWith("x-forwarded-"))) return false;
  if (headers["sec-fetch-site"] && headers["sec-fetch-site"] !== "same-origin") return false;
  if (headers.origin && headers.origin !== `http://${headers.host}`) return false;
  if (!/^application\/json(?:\s*;|$)/i.test(headers["content-type"] || "")) return false;
  const authorization = headers.authorization;
  if (typeof authorization !== "string" || !/^Bearer [a-f0-9]{64}$/i.test(authorization)) return false;
  const provided = Buffer.from(authorization.slice(7), "hex");
  const expected = Buffer.from(localAssetSaveToken, "hex");
  return provided.length === expected.length && timingSafeEqual(provided, expected);
}
