import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join, relative } from "node:path";

const root = process.cwd();
const siteOrigin = "https://univers-krosmoz.fr";
const maxRelatedLinks = 12;
const targetDirectories = [
  "pages/personnages",
  "pages/groupes",
  "pages/regions",
  "pages/histoire",
  "pages/chronologies"
];
const targetFiles = [
  "pages/artefacts/artefacts.html",
  "pages/bestiaire/bestiaire.html",
  "pages/almanax/almanax.html",
  "pages/lexique/lexique.html",
  "pages/personnages/personnages.html",
  "pages/regions/regions.html"
];

const skipFiles = new Set([
  "pages/chronologies/oeuvre-detail.html"
]);

const allowedPathPatterns = [
  /^\/personnages$/i,
  /^\/bestiaire$/i,
  /^\/artefacts$/i,
  /^\/almanax$/i,
  /^\/pages\/(?:personnages|groupes|regions|histoire|chronologies|lexique)\//i,
  /^\/pages\/(?:regions|lexique)$/i
];

function walk(dir) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir).flatMap((entry) => {
    const filePath = join(dir, entry);
    const stat = statSync(filePath);
    return stat.isDirectory() ? walk(filePath) : [filePath];
  });
}

function decodeHtml(value) {
  return String(value || "")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#x27;/gi, "'")
    .replace(/&#39;/gi, "'")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&rsquo;/gi, "'")
    .replace(/&lsquo;/gi, "'")
    .replace(/&ldquo;/gi, '"')
    .replace(/&rdquo;/gi, '"')
    .replace(/&eacute;/gi, "é")
    .replace(/&Eacute;/g, "É")
    .replace(/&egrave;/gi, "è")
    .replace(/&agrave;/gi, "à")
    .replace(/&ccedil;/gi, "ç")
    .replace(/&ocirc;/gi, "ô")
    .replace(/&icirc;/gi, "î")
    .replace(/&ucirc;/gi, "û")
    .replace(/&oelig;/gi, "œ")
    .replace(/&OElig;/g, "Œ")
    .replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(Number(code)))
    .replace(/&#x([0-9a-f]+);/gi, (_, code) => String.fromCodePoint(Number.parseInt(code, 16)));
}

function stripTags(value) {
  return decodeHtml(String(value || "").replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim());
}

function getAttribute(tag, name) {
  const match = tag.match(new RegExp(`${name}\\s*=\\s*(["'])(.*?)\\1`, "i"));
  return match ? decodeHtml(match[2]) : "";
}

function getCanonical(html) {
  const match = html.match(/<link\b[^>]*rel=["']canonical["'][^>]*>/i);
  return match ? getAttribute(match[0], "href") : "";
}

function filePageUrl(filePath) {
  const rel = relative(root, filePath).replace(/\\/g, "/").replace(/\.html$/i, "");
  if (rel === "index") return `${siteOrigin}/`;
  if (rel === "pages/personnages/personnages") return `${siteOrigin}/personnages`;
  return `${siteOrigin}/${rel}`;
}

function isAllowedInternalPath(pathname) {
  return allowedPathPatterns.some((pattern) => pattern.test(pathname));
}

function normalizeInternalUrl(href, pageUrl) {
  if (!href || href.startsWith("#") || /^(?:mailto|tel|javascript):/i.test(href)) return "";

  let url;
  try {
    url = new URL(href, pageUrl);
  } catch {
    return "";
  }

  if (url.origin !== siteOrigin || !isAllowedInternalPath(url.pathname)) return "";

  url.search = "";
  url.hash = "";
  const clean = url.href.replace(/\/$/, "");
  return clean === siteOrigin ? `${siteOrigin}/` : clean;
}

function collectRelatedLinks(html, pageUrl) {
  const canonical = pageUrl.replace(/\/$/, "");
  const related = new Map();
  const body = html.split(/<body\b[^>]*>/i)[1] || html;
  const anchorRegex = /<a\b[^>]*href\s*=\s*(["'])(.*?)\1[^>]*>([\s\S]*?)<\/a>/gi;
  let match;

  while ((match = anchorRegex.exec(body))) {
    const url = normalizeInternalUrl(decodeHtml(match[2]), pageUrl);
    if (!url || url === canonical || url === `${canonical}/`) continue;

    const label = stripTags(match[3]);
    if (!label || label.length > 80) continue;
    if (!related.has(url)) related.set(url, url);
    if (related.size >= maxRelatedLinks) break;
  }

  return [...related.values()];
}

function getPrimaryNode(schema) {
  if (Array.isArray(schema?.["@graph"])) {
    return schema["@graph"].find((node) => node && (node["@type"] === "Article" || node["@type"] === "WebPage" || node["@type"] === "CollectionPage")) || null;
  }

  return schema && typeof schema === "object" ? schema : null;
}

function createBreadcrumbList(pageUrl, title) {
  const url = new URL(pageUrl);
  const path = url.pathname.replace(/\/$/g, "");
  const sections = [
    { pattern: /^\/personnages$/i, name: "Personnages", url: `${siteOrigin}/personnages` },
    { pattern: /^\/pages\/personnages\//i, name: "Personnages", url: `${siteOrigin}/personnages` },
    { pattern: /^\/pages\/groupes\//i, name: "Groupes", url: `${siteOrigin}/personnages#groupes` },
    { pattern: /^\/pages\/regions(?:\/|$)/i, name: "Régions", url: `${siteOrigin}/pages/regions` },
    { pattern: /^\/pages\/histoire\//i, name: "Histoire", url: `${siteOrigin}/pages/histoire/histoire-krosmoz` },
    { pattern: /^\/pages\/chronologies\//i, name: "Chronologie", url: `${siteOrigin}/pages/chronologies/chronologie-historique` },
    { pattern: /^\/artefacts$/i, name: "Artefacts", url: `${siteOrigin}/artefacts` },
    { pattern: /^\/bestiaire$/i, name: "Bestiaire", url: `${siteOrigin}/bestiaire` },
    { pattern: /^\/almanax$/i, name: "Almanax", url: `${siteOrigin}/almanax` },
    { pattern: /^\/pages\/lexique$/i, name: "Lexique", url: `${siteOrigin}/pages/lexique` }
  ];
  const section = sections.find((entry) => entry.pattern.test(path));
  if (!section) return null;

  const items = [
    { "@type": "ListItem", position: 1, name: "Accueil", item: `${siteOrigin}/` }
  ];

  if (section.url.replace(/#.*$/g, "") === pageUrl.replace(/#.*$/g, "")) {
    items.push({ "@type": "ListItem", position: 2, name: section.name, item: pageUrl });
  } else {
    items.push({ "@type": "ListItem", position: 2, name: section.name, item: section.url });
    items.push({ "@type": "ListItem", position: 3, name: title.replace(/\s+\|\s+.*$/g, ""), item: pageUrl });
  }

  return {
    "@type": "BreadcrumbList",
    itemListElement: items
  };
}

function mergeIntoSchema(schema, relatedLinks, breadcrumb) {
  const pageNode = getPrimaryNode(schema);
  if (!pageNode) return false;

  if (!schema || typeof schema !== "object") return false;

  if (relatedLinks.length) {
    pageNode.relatedLink = relatedLinks;
  }
  if (breadcrumb) {
    pageNode.breadcrumb = breadcrumb;
  }

  return Boolean(relatedLinks.length || breadcrumb);
}

function enrichFile(filePath) {
  const rel = relative(root, filePath).replace(/\\/g, "/");
  if (!filePath.endsWith(".html") || skipFiles.has(rel)) return false;

  const html = readFileSync(filePath, "utf8");
  const scriptRegex = /<script\b(?=[^>]*type=["']application\/ld\+json["'])(?=[^>]*data-seo=["']univers-krosmoz["'])[^>]*>([\s\S]*?)<\/script>/i;
  const match = html.match(scriptRegex);
  if (!match) return false;

  const pageUrl = getCanonical(html) || filePageUrl(filePath);
  const relatedLinks = collectRelatedLinks(html, pageUrl);

  let schema;
  try {
    schema = JSON.parse(match[1]);
  } catch (error) {
    console.warn(`JSON-LD ignoré (${rel}) : ${error.message}`);
    return false;
  }

  const pageNode = getPrimaryNode(schema);
  const title = String(pageNode?.headline || pageNode?.name || "").trim();
  const breadcrumb = createBreadcrumbList(pageUrl, title || "Univers Krosmoz");
  const previousSchema = JSON.stringify(schema);

  if (!mergeIntoSchema(schema, relatedLinks, breadcrumb)) return false;
  if (JSON.stringify(schema) === previousSchema) return false;

  const nextScript = match[0].replace(match[1], JSON.stringify(schema));
  if (nextScript === match[0]) return false;

  writeFileSync(filePath, html.replace(scriptRegex, nextScript), "utf8");
  return true;
}

const files = [
  ...targetDirectories.flatMap((dir) => walk(join(root, dir))),
  ...targetFiles.map((file) => join(root, file)).filter((file) => existsSync(file))
];
let changed = 0;

for (const file of files) {
  if (enrichFile(file)) changed += 1;
}

console.log(`JSON-LD enrichis : ${changed} fichier${changed > 1 ? "s" : ""}.`);
