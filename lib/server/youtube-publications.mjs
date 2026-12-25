const enDash = String.fromCodePoint(0x2013);
const emDash = String.fromCodePoint(0x2014);
const namedEntities = {
  amp: "&", apos: "'", gt: ">", lt: "<", quot: '"', nbsp: " ",
  agrave: "à", acirc: "â", auml: "ä", ccedil: "ç", eacute: "é", egrave: "è", ecirc: "ê", euml: "ë",
  icirc: "î", iuml: "ï", ocirc: "ô", ouml: "ö", ugrave: "ù", ucirc: "û", uuml: "ü",
  rsquo: "’", lsquo: "‘", hellip: "…", ndash: enDash, mdash: emDash
};

function decodeXml(value) {
  return String(value || "").replace(/&(#x[\da-f]+|#\d+|[a-z]+);/gi, (entity, code) => {
    if (code[0] !== "#") return namedEntities[code.toLowerCase()] || entity;
    const point = code[1].toLowerCase() === "x" ? Number.parseInt(code.slice(2), 16) : Number.parseInt(code.slice(1), 10);
    return Number.isSafeInteger(point) && point >= 0 && point <= 0x10ffff ? String.fromCodePoint(point) : entity;
  });
}

function cleanText(value, limit = 240) {
  const text = decodeXml(String(value || "").replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1").replace(/<[^>]*>/g, " "))
    .replaceAll(enDash, "-").replaceAll(emDash, "-").replace(/\s+/g, " ").trim();
  return text.length > limit ? `${text.slice(0, limit - 1).trimEnd()}…` : text;
}

function capture(entry, expression) {
  const match = entry.match(expression);
  return match ? match[1] : "";
}

function getDate(value) {
  const date = new Date(cleanText(value, 80));
  return Number.isFinite(date.getTime()) ? date.toISOString() : "";
}

function entryKind(entry, requestedKind) {
  if (requestedKind === "short") return "short";
  if (requestedKind === "video") return "video";
  return /(?:href|url)=["'][^"']*\/shorts\//i.test(entry) ? "short" : "video";
}

function youtubeLink(attributes) {
  const href = decodeXml(capture(attributes, /\shref\s*=\s*["']([^"']+)["']/i));
  if (!href || !URL.canParse(href)) return null;
  const url = new URL(href);
  if (!["https:", "http:"].includes(url.protocol)) return null;
  let id;
  if (url.hostname === "youtu.be") {
    id = url.pathname.slice(1);
  } else if (["youtube.com", "www.youtube.com", "m.youtube.com", "www.youtube-nocookie.com"].includes(url.hostname)) {
    id = url.pathname === "/watch" ? url.searchParams.get("v")
      : capture(url.pathname, /^\/(?:shorts|embed|live)\/([\w-]{11})\/?$/);
  }
  if (!/^[\w-]{11}$/.test(id || "")) return null;
  const link = { id, kind: url.pathname.startsWith("/shorts/") ? "short" : "video" };
  // Certaines chaînes autorisent uniquement la lecture sur YouTube.
  if (/\sdata-youtube-external(?:\s|=|$)/i.test(attributes)) link.href = url.href;
  return link;
}

function citationTitle(html, index, label, character) {
  // Les références d'une même liste peuvent ne lier que le numéro d'épisode.
  const before = html.slice(Math.max(0, index - 2000), index);
  const item = before.split(/<\/?(?:li|p)\b[^>]*>/i).at(-1);
  const work = cleanText([...item.matchAll(/<cite\b[^>]*>([\s\S]*?)<\/cite>/gi)].at(-1)?.[1]);
  const number = capture(label, /^(?:épisode\s*)?(\d+)$/i);
  if (number && work) return work + " - Épisode " + number;
  if (work && /^film intégral\b/i.test(label)) return work + " - Film intégral";
  if (!label || number) return (work || character) + " - Vidéo" + (number ? " " + number : "");
  // Le passage cité reste recherchable, mais le titre est commun aux différents minutages.
  return label.replace(/,\s*(?:vers|à partir de)\s+\d+\s*min\b.*$/i, "");
}

// Réutiliser les liens des cartes Médias et des sources des fiches, sans appel réseau.
export function characterPublications(html, character) {
  const publications = [];
  if (!/youtu(?:be|\.be)/i.test(html)) return publications;
  for (const match of html.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/gi)) {
    const [, attributes, body] = match;
    const link = youtubeLink(attributes);
    if (!link) continue;
    const card = /\bcharacter-media-card\b/.test(attributes);
    const label = cleanText(card ? capture(body, /<strong\b[^>]*>([\s\S]*?)<\/strong>/i) : body);
    const description = attributes.match(/\s(?:title|aria-label)\s*=\s*(["'])(.*?)\1/i)?.[2];
    const title = card && label ? label : cleanText(description) || citationTitle(html, match.index, label, character);
    publications.push({
      ...link, title, character, citation: !card && label !== title ? label : "",
      source: "YouTube", date: getDate(capture(body, /<time\b[^>]*datetime=["']([^"']+)["']/i))
    });
  }
  return publications;
}

/**
 * Lit le sous-ensemble Atom produit par YouTube et les flux de secours du site.
 * Les entrées invalides sont ignorées pour ne jamais polluer l'historique.
 */
export function parseYouTubePublications(xml, requestedKind = "") {
  if (typeof xml !== "string") return [];
  const publications = [];
  const seen = new Set();
  for (const match of xml.matchAll(/<entry\b[^>]*>([\s\S]*?)<\/entry>/gi)) {
    const entry = match[1];
    const id = cleanText(capture(entry, /<yt:videoId\b[^>]*>([\s\S]*?)<\/yt:videoId>/i), 30)
      || cleanText(capture(entry, /<id\b[^>]*>\s*yt:video:([\s\S]*?)<\/id>/i), 30)
      || capture(entry, /<link\b[^>]*\bhref=["']https:\/\/(?:www\.)?youtube\.com\/(?:watch\?v=|shorts\/)([\w-]{11})(?=["'&?/])/i);
    if (!/^[\w-]{11}$/.test(id) || seen.has(id)) continue;
    const title = cleanText(capture(entry, /<title\b[^>]*>([\s\S]*?)<\/title>/i), 200);
    if (!title) continue;
    seen.add(id);
    publications.push({
      kind: entryKind(entry, requestedKind),
      id,
      title,
      source: "Zaki Wakfu",
      date: getDate(capture(entry, /<published\b[^>]*>([\s\S]*?)<\/published>/i)
        || capture(entry, /<updated\b[^>]*>([\s\S]*?)<\/updated>/i)),
      text: cleanText(capture(entry, /<(?:summary|content|media:description)\b[^>]*>([\s\S]*?)<\/(?:summary|content|media:description)>/i))
    });
  }
  return publications;
}
