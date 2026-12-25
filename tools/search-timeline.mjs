import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const sourcePath = new URL("../scripts/chronologie.js", import.meta.url);
const source = readFileSync(sourcePath, "utf8");
const start = source.indexOf("const events =");
const end = source.indexOf("window.KROSMOZ.timelineEngine(", start);

assert(start >= 0 && end > start, "Catalogue de la frise historique introuvable");

// Le catalogue contient les événements, les cartes Histoire de repli et leur
// fonction de résolution. Il est exécuté sans DOM, comme la frise elle-même.
const normalize = (value) => String(value ?? "")
  .normalize("NFD")
  .replace(/[\u0300-\u036f]/g, "")
  .toLocaleLowerCase("fr")
  .trim();
const context = vm.createContext({ window: { KROSMOZ: { helpers: { normalize } } } });
const catalogue = vm.runInContext(`${source.slice(start, end)}\n({ events, getHistoryCard });`, context, { timeout: 1000 });

const brief = (event) => {
  const preview = String(event.preview || "").replace(/\s+/g, " ").trim();
  if (!preview) return event.date || "Événement de la chronologie historique.";
  return preview.length <= 170 ? preview : `${preview.slice(0, 169).trimEnd()}…`;
};

export function getTimelineEntries() {
  const entries = catalogue.events.map((event) => {
    const card = catalogue.getHistoryCard(event);
    assert(card?.href, `Fiche Histoire introuvable pour ${event.title}`);
    const href = new URL(card.href, "https://univers-krosmoz.fr/pages/chronologies/chronologie-historique");
    return {
      title: event.title,
      type: "Histoire",
      href: `${href.pathname.slice(1)}${href.search}${href.hash}`,
      summary: brief(event)
    };
  });

  assert(entries.length > 0, "Aucun événement dans la frise historique");
  return entries;
}
