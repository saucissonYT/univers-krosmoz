import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import vm from "node:vm";

const read = path => readFileSync(new URL(path, import.meta.url), "utf8");
const workSource = read("../scripts/chronologie-oeuvres.js");
const marker = "window.KROSMOZ_WORKS = works;";
const markerIndex = workSource.indexOf(marker);
assert(markerIndex >= 0, "Catalogue des œuvres introuvable");

const context = { window: {} };
vm.runInNewContext(workSource.slice(0, markerIndex + marker.length), context, { timeout: 1000 });
const works = context.window.KROSMOZ_WORKS;
assert(works.length, "Catalogue des œuvres vide");

const entities = {
  amp: "&", apos: "'", eacute: "é", Eacute: "É", egrave: "è", Egrave: "È",
  ecirc: "ê", Ecirc: "Ê", agrave: "à", Agrave: "À", acirc: "â", Acirc: "Â",
  icirc: "î", Icirc: "Î", oelig: "œ", OElig: "Œ", rsquo: "’", lsquo: "‘",
  ndash: "-", mdash: "-", nbsp: " "
};
const text = value => String(value || "")
  .replace(/<[^>]+>/g, " ")
  .replace(/&(#x[\da-f]+|#\d+|[a-z]+);/gi, (match, entity) => {
    if (entity.startsWith("#x")) return String.fromCodePoint(Number.parseInt(entity.slice(2), 16));
    if (entity.startsWith("#")) return String.fromCodePoint(Number.parseInt(entity.slice(1), 10));
    return entities[entity] || match;
  })
  .replaceAll(String.fromCodePoint(0x2013), "-")
  .replaceAll(String.fromCodePoint(0x2014), "-")
  .replace(/\s+/g, " ")
  .trim();

const readingUrl = work => new URL(
  work.readingHref || work.href,
  "https://univers-krosmoz.fr/pages/chronologies/oeuvre-detail"
);
const localFile = url => new URL(".." + url.pathname + ".html", import.meta.url);
const passageFor = (work, heading) => {
  const raw = text(heading);
  const label = raw
    .replace(/^(?:tome|récit|volume)\s+(?:\d+|[ivxlcdm]+)\s*[:.-]?\s*/i, "")
    .trim();
  if (!raw || label === "Chroniques") {
    return null;
  }
  const generic = /^(?:tome|récit|volume|numéro)\s+(?:\d+|[ivxlcdm]+)$/i.test(raw);
  const title = generic ? work.title + " - " + raw : label;
  const type = /^(?:tome|volume)\b/i.test(raw) ? "Tome" : "Récit";
  const shortAlias = /^(.*?),\s*première partie$/i.exec(title)?.[1];
  return {
    title,
    type,
    raw,
    aliases: shortAlias ? [shortAlias] : []
  };
};

function passageEntries(work) {
  const url = readingUrl(work);
  const file = localFile(url);
  assert(existsSync(file), "Lecture introuvable : " + url.pathname);
  const html = readFileSync(file, "utf8");
  return [...html.matchAll(/<h2\b[^>]*\bid=["']([^"']+)["'][^>]*>([\s\S]*?)<\/h2>/gi)]
    .map(([, id, heading]) => {
      const passage = passageFor(work, heading);
      return passage && { id, ...passage };
    })
    .filter(Boolean)
    .map(({ id, title, type, raw, aliases }) => ({
      title,
      type,
      href: url.pathname.slice(1) + url.search + "#" + id,
      summary: raw === title ? work.title : work.title + " · " + raw,
      ...(aliases.length ? { aliases } : {})
    }));
}

export function getReadingEntries() {
  const readings = works.map(work => {
    const url = readingUrl(work);
    return {
      title: work.title,
      type: "Lecture",
      href: url.pathname.slice(1) + url.search,
      summary: "Accéder à la fiche complète de l’œuvre.",
      keywords: [work.type, work.category, "lecture complète"].filter(Boolean).join(" ")
    };
  });
  const passages = works.flatMap(passageEntries);
  const entries = [...readings, ...passages];
  assert.equal(new Set(entries.map(entry => entry.href)).size, entries.length, "Adresse de lecture en double");
  assert(entries.every(entry => entry.title && entry.type && entry.href), "Lecture incomplète");
  return entries;
}
