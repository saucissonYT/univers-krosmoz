import assert from "node:assert/strict";
import { getInlineCspHashes, getSecurityHeaders } from "../lib/server/http.mjs";

const html = '<style>body{color:red}</style><script>window.ok=true;</script><script src="/app.js"></script>';
const hashes = getInlineCspHashes(html);
assert.equal(hashes.scriptHashes.length, 1);
assert.equal(hashes.styleHashes.length, 1);
const headers = getSecurityHeaders("html", { headers: { host: "univers-krosmoz.fr" }, socket: { remoteAddress: "203.0.113.42" } }, hashes);
const csp = headers["content-security-policy"];
assert.match(csp, /script-src 'self' 'sha256-/);
assert.doesNotMatch(csp, /script-src[^;]*'unsafe-inline'/);
assert.match(csp, /style-src-elem 'self' 'sha256-/);
assert.match(csp, /style-src-attr 'unsafe-inline'/);
assert.deepEqual(getInlineCspHashes("<script>a\r\nb</script>"), getInlineCspHashes("<script>a\nb</script>"));
console.log("CSP vérifiée : scripts inline autorisés par empreinte, injections inline bloquées.");
