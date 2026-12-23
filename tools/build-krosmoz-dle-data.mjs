import fs from "node:fs";
import path from "node:path";
import { readClassicFicheMetadata } from "../lib/server/classic-fiches.mjs";
import { gameCharacter } from "../lib/server/classic-catalog.mjs";

const root = process.cwd();
const outputFile = path.join(root, "data", "krosmoz-dle.json");
const existing = fs.existsSync(outputFile) ? JSON.parse(fs.readFileSync(outputFile, "utf8")) : [];
const catalog = new Map(existing.map(character => [character.slug, character]));
const { characters: fiches, index } = readClassicFicheMetadata({ baseRoot: root });
if (index.missingPages.length) throw new Error(`Fiches introuvables : ${index.missingPages.join(", ")}`);

// Même lecture des classes, groupes et apparitions que le serveur. Conserver
// l’ordre, les indices et les décisions de publication du catalogue éditorial.
for (const fiche of fiches) {
  const previous = catalog.get(fiche.slug);
  const metadata = gameCharacter(fiche);
  if (!metadata.image && previous?.image) metadata.image = previous.image;
  catalog.set(fiche.slug, previous ? { ...previous, ...metadata } : {
    ...metadata, region: [], status: "a_verifier", hint: "", hintStatus: "a_verifier", availableFrom: ""
  });
}

const characters = [...catalog.values()];
fs.mkdirSync(path.dirname(outputFile), { recursive: true });
fs.writeFileSync(outputFile, JSON.stringify(characters, null, 2) + "\n", "utf8");
console.log(`Krosmoz Dle : ${fiches.length} fiches synchronisées dans ${path.relative(root, outputFile)}.`);

