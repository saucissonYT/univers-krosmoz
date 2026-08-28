import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const root = process.cwd();
const overrides = {
  "pages/regions/abysses-sufokia-biographie.html": ["Wally Elconom : Voyager sans jamais perdre le nord", "DOFUS"],
  "pages/groups/guilde-des-murmures-biographie.html": [],
  "pages/personnages/maude.html": ["WAKFU", "WAKFU : La Grande Vague"],
  "pages/personnages/orgonax.html": ["Islands of Wakfu", "Krosmoz Corner : l'histoire du Krosmoz de A à Z", "DOFUS"]
};

for (const [relative, titles] of Object.entries(overrides)) {
  const path = join(root, relative);
  let html;
  try { html = readFileSync(path, "utf8"); } catch { continue; }
  const details = html.match(/\s*<details class="bio-sources">[\s\S]*?<\/details>/i);
  if (!details) continue;
  const items = titles.map((title) => `          <li><cite>${title}</cite>.</li>`).join("\n");
  const replacement = `\n\n      <details class="bio-sources">\n        <summary id="sources">Sources bibliographiques</summary>\n        <ul>\n${items}\n        </ul>\n      </details>\n`;
  writeFileSync(path, html.replace(details[0], replacement), "utf8");
}
