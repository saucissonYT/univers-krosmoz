import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { compressBuffer, pickEncoding } from "./compression.mjs";
import { getInlineCspHashes, getSecurityHeaders } from "./http.mjs";

const works = new Map(JSON.parse(readFileSync(new URL("./works-seo.json", import.meta.url), "utf8")).map((work) => [work.slug, work]));
export const workCanonicalPath = (slug) => "/pages/chronologies/oeuvre-detail?work=" + encodeURIComponent(slug);
export const hasWork = (slug) => works.has(slug);
export const workSlugs = () => works.keys();
const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char]));

export function renderWorkHtml(template, slug) {
  const work = works.get(slug);
  if (!work) return null;
  const title = work.title + " | Univers Krosmoz";
  const canonical = "https://univers-krosmoz.fr" + workCanonicalPath(slug);
  const values = { "og:title": title, "og:description": work.description, "og:url": canonical, "og:image": work.image, "twitter:title": title, "twitter:description": work.description, "twitter:image": work.image, description: work.description };
  return template
    .replace(/<title>[\s\S]*?<\/title>/, () => "<title>" + escapeHtml(title) + "</title>")
    .replace(/<link rel="canonical" href="[^"]*">/, () => '<link rel="canonical" href="' + escapeHtml(canonical) + '">')
    .replace(/<meta (name|property)="([^"]+)" content="[^"]*">/g, (tag, attr, name) => name in values ? '<meta ' + attr + '="' + name + '" content="' + escapeHtml(values[name]) + '">' : tag)
    .replace(/(<script type="application\/ld\+json" data-seo="univers-krosmoz">)([\s\S]*?)(<\/script>)/, (_, open, json, close) => {
      const data = JSON.parse(json);
      Object.assign(data, { name: title, headline: title, description: work.description, url: canonical, image: work.image });
      return open + JSON.stringify(data).replace(/</g, "\\u003c") + close;
    })
    .replace(/(id="oeuvre-hero-name">)[^<]*/, (_, prefix) => prefix + escapeHtml(work.title))
    .replace('<p id="oeuvre-preview"></p>', () => '<p id="oeuvre-preview">' + escapeHtml(work.description) + '</p>');
}

export async function sendWorkHtml(request, response, html) {
  const body = Buffer.from(html);
  const etag = '"' + createHash("sha256").update(body).digest("hex") + '"';
  // Le validateur faible reste commun aux variantes du même contenu.
  const headers = { ...getSecurityHeaders("html", request, getInlineCspHashes(html)), "content-type": "text/html; charset=utf-8", "cache-control": "no-cache", vary: "Accept-Encoding", etag: "W/" + etag };
  // L'empreinte dépend du contenu spécifique à l'œuvre, pas seulement du template.
  if (String(request.headers["if-none-match"] || "").split(",").some((value) => value.trim().replace(/^W\//, "") === etag || value.trim() === "*")) {
    response.writeHead(304, headers); response.end(); return;
  }
  const encoding = pickEncoding(request, ".html", body.length);
  if (encoding) headers["content-encoding"] = encoding;
  const content = request.method === "HEAD" ? undefined : encoding ? await compressBuffer(encoding, body) : body;
  response.writeHead(200, headers);
  response.end(content);
}
