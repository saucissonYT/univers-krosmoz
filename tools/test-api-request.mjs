import assert from "node:assert/strict";
import { rejectUnsafeApiWrite } from "../lib/server/api-request.mjs";

function attempt(headers = {}, method = "POST") {
  const request = {
    method,
    headers: { host: "univers-krosmoz.fr", ...headers },
    socket: { remoteAddress: "203.0.113.42" }
  };
  const response = {
    req: request,
    writeHead(status) { this.status = status; },
    end() {}
  };
  const rejected = rejectUnsafeApiWrite(request, response, new URL("https://univers-krosmoz.fr/api/contact"));
  return { rejected, status: response.status };
}

assert.deepEqual(attempt({ "content-type": "application/json", origin: "https://univers-krosmoz.fr", "sec-fetch-site": "same-origin" }), { rejected: false, status: undefined });
assert.deepEqual(attempt({ "content-type": "application/json; charset=utf-8" }), { rejected: false, status: undefined });
assert.deepEqual(attempt({ "content-type": "text/plain" }), { rejected: true, status: 415 });
assert.deepEqual(attempt({ "content-type": "application/json", origin: "https://evil.example" }), { rejected: true, status: 403 });
assert.deepEqual(attempt({ "content-type": "application/json", "sec-fetch-site": "cross-site" }), { rejected: true, status: 403 });
assert.deepEqual(attempt({}, "GET"), { rejected: false, status: undefined });
if (/^(1|true|yes)$/i.test(process.env.TRUST_PROXY || "")) {
  assert.deepEqual(attempt({
    host: "service.internal",
    "x-forwarded-host": "univers-krosmoz.fr",
    "content-type": "application/json",
    origin: "https://univers-krosmoz.fr"
  }), { rejected: false, status: undefined });
}
console.log("Écritures API vérifiées : JSON requis, origines tierces et requêtes cross-site refusées.");
