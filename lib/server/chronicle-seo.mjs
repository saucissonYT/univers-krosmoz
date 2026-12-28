import { readFileSync } from "node:fs";
import { canonicalHost } from "./config.mjs";

const descriptions = new Map([
  ["la-melodie-dutu", "À la Tour d’Ivoire, les fantômes détiennent chacun une partie de la mélodie d’Utu. Il faut la reconstituer pour franchir les portes du tribunal."],
  ["la-plume-et-les-six-esprits", "Pour apprendre à voler, un aventurier doit d’abord plonger au fond du lac. Sur l’Île des Bellaphones, il suit la piste de Volubilis."],
  ["le-chant-des-trois-soeurs", "Au large de Havreport, le chant de trois sœurs attire les marins. La Confrérie du Tofu approche à son tour de l’Île des Bellaphones."],
  ["le-chevalier-et-le-lac-de-lumiere", "Après la pestemort, les Bontariens se souviennent d’un chevalier et d’un lac aux eaux guérisseuses, caché au pied des Montagnes des Koalaks."],
  ["le-feu-de-guira", "Devant les six statues du temple des Bellaphones, Joris et l’aventurier reviennent sur le destin de Guira, championne du dragon Ignemikhal."],
  ["le-livre-des-six-dragons", "Au temple des Douze, un jeune Bellaphone cherche sa place parmi les disciples d’Astrub. Comment honorer les six Dragons Primordiaux ?"],
  ["le-medaillon-du-champion", "Un médaillon suffit à écarter les racines qui gardent les Archives d’Écorce. Son porteur ignore encore pourquoi le passage lui est ouvert."],
  ["le-refuge-des-chachas-noirs", "Des spectateurs s’effondrent pendant le dernier match de Khan Karkass. La pestemort bouleverse le royaume de Zabelle et le sort des Chachas noirs."],
  ["les-charrettes-du-grand-pont", "Sur le grand pont de Bonta, les marchands se disputent le passage. La prospérité du royaume de Zabelle donne du fil à retordre à la garde."],
  ["les-lecons-de-guira", "Mirédo Peule étudie les fresques du temple de la Source pour retrouver la trace des premiers entraînements des Bellaphones et des leçons de Guira."],
  ["les-quatre-missions-de-patt", "Quatre appels à l’aide attendent Patt devant la milice d’Astrub. Ses compagnons sont déjà occupés et l’heure de sa patrouille approche."],
  ["les-six-pensees-delil", "Sur le Mont Émeraude, le vent a dispersé les six pensées d’Elil. Un aventurier part à leur recherche pour découvrir la cachette de la Vagabonde."],
  ["les-trois-fresques-de-tiama", "Sur le Rocher des Dragons, Aguabrial ne se souvient plus de sa mort. Les trois fresques de Tiama éclairent ce que le dragon a oublié."],
  ["loeuf-aux-six-couleurs", "Même après sa défaite, Tiama refuse de quitter la Source. Son destin reste lié au Lac Originel et au mystérieux Dofus aux six couleurs."],
  ["six-fleurs-pour-les-morts", "Pourquoi Eresh s’absentait-elle si souvent ? À la Source, les souvenirs de la doyenne éclairent la mission de la Psychopompe auprès des morts."],
  ["un-calin-pour-le-krala", "Dans la Tourbière hanchantée, un Gelotus se cache sous une fleur de nénufar. Une rencontre inattendue attend l’aventurier sur l’Île des Bellaphones."]
]);

const origin = `https://${canonicalHost}`;
const catalogue = JSON.parse(readFileSync(new URL("../../data/chroniques/index-public.json", import.meta.url), "utf8"));
const stories = new Map();
for (const entry of catalogue) {
  const url = new URL(entry.href, origin);
  const slug = url.searchParams.get("chronique");
  if (descriptions.has(slug)) stories.set(slug, { ...entry, url: url.href });
}

const escapeHtml = text => text.replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");

export function renderChronicleHtml(html, params) {
  const slug = params.get("chronique");
  const story = stories.get(slug);
  if (!story || params.get("bio") !== "complete") return null;

  // Plusieurs fiches peuvent proposer le même récit. Seule l’URL du catalogue fait référence.
  const marker = `<template id="chronique-${slug}">`;
  const start = html.indexOf(marker);
  const end = html.indexOf("</template>", start);
  const character = html.match(/data-character-name="([^"]+)"/)?.[1];
  if (start < 0 || end < 0 || !character) return null;

  const body = html.slice(start + marker.length, end);
  const title = `${story.title} - ${character} | Univers Krosmoz`;
  const description = descriptions.get(slug);
  const image = new URL(story.image, origin).href;
  const fields = {
    description, "og:description": description, "twitter:description": description,
    "og:title": title, "twitter:title": title, "og:url": story.url,
    "og:image": image, "twitter:image": image, "og:image:alt": story.title
  };
  const article = {
    "@context": "https://schema.org", "@type": "Article", headline: story.title,
    url: story.url, mainEntityOfPage: story.url, image, description, inLanguage: "fr-FR",
    publisher: { "@type": "Organization", name: "Univers Krosmoz", url: origin + "/" }
  };
  return html
    .replace(/<title>.*?<\/title>/, () => `<title>${escapeHtml(title)}</title>`)
    .replace(/<link rel="canonical" href="[^"]+">/, () => `<link rel="canonical" href="${escapeHtml(story.url)}">`)
    .replace(/(<meta (?:name|property)="([^"]+)" content=")[^"]*"/g, (tag, prefix, key) =>
      Object.hasOwn(fields, key) ? prefix + escapeHtml(fields[key]) + '"' : tag)
    .replace(/(<script type="application\/ld\+json" data-seo="univers-krosmoz">)[\s\S]*?<\/script>/,
      (_, open) => open + JSON.stringify(article).replaceAll("<", "\\u003c") + "</script>")
    .replace(/<h1 class="hero-name">.*?<\/h1>/, () => `<h1 class="hero-name">${escapeHtml(story.title)}</h1>`)
    .replace(/<div class="bio-text">[\s\S]*?<\/div>/, () => `<div class="bio-text">${body}</div>`);
}
