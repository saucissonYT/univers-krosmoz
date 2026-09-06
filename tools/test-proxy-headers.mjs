import assert from "node:assert/strict";
import { getRequestHost } from "../lib/server/redirects.mjs";

if (!/^(1|true|yes)$/i.test(process.env.TRUST_PROXY || "")) {
  assert.equal(getRequestHost({ headers: { host: "univers-krosmoz.fr", "x-forwarded-host": "www.univers-krosmoz.fr" } }), "univers-krosmoz.fr");
} else {
  assert.equal(getRequestHost({ headers: { host: "service.internal", "x-forwarded-host": "www.univers-krosmoz.fr" } }), "www.univers-krosmoz.fr");
}
console.log("En-têtes proxy vérifiés : X-Forwarded-Host suit la configuration TRUST_PROXY.");
