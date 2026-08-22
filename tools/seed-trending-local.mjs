/*
  Seed local des tendances — uniquement pour le travail en local.

  Injecte des visites aléatoires dans POST /api/trending/visit afin que le
  bloc "TENDANCES" de l'accueil soit visible sans attendre du vrai trafic
  (le moteur exige 10 visiteurs uniques par contenu, cf. lib/trending-config.mjs).

  Usage (Node 18+ ou Bun, serveur local déjà lancé) :
    node tools/seed-trending-local.mjs
    bun tools/seed-trending-local.mjs

  Variables d'env :
    TRENDING_BASE_URL    URL du serveur local (défaut : http://localhost:3000)
    TRENDING_SEED_PAGES  Nombre de pages à seeder (défaut : 8)
*/

const BASE_URL = process.env.TRENDING_BASE_URL || "http://localhost:3000";
const PAGES_TO_SEED = Number.parseInt(process.env.TRENDING_SEED_PAGES || "8", 10) || 8;
const MIN_VISITS = 10;
const MAX_VISITS = 25;

// Pages réelles du catalogue (résolues par /api/trending/visit).
const CATALOG_PAGES = [
  "pages/personnages/yugo",
  "pages/personnages/adamai",
  "pages/personnages/tristepin",
  "pages/personnages/evangelyne",
  "pages/personnages/amalia-sheran-sharm",
  "pages/personnages/joris-jurgen",
  "pages/personnages/agard",
  "pages/regions/amakna",
  "pages/regions/bonta",
  "pages/regions/brakmar",
  "pages/regions/sufokia",
  "pages/regions/vulkania",
  "pages/regions/astrub",
  "pages/regions/srambad",
  "pages/histoire/histoire-age-des-dofus",
  "pages/histoire/histoire-ere-du-wakfu",
  "pages/almanax/almanax",
  "pages/media/arbre-affinites",
  "pages/groupes/bontariens",
  "pages/groupes/brakmariens"
];

const USER_AGENT =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36";

const randomInt = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;

const randomVisitorId = () =>
  `seed-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}-${randomInt(1000, 9999)}`;

async function postVisit(page) {
  try {
    const response = await fetch(`${BASE_URL}/api/trending/visit`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "user-agent": USER_AGENT
      },
      body: JSON.stringify({ page: `/${page}`, visitorId: randomVisitorId() })
    });
    return response.status;
  } catch {
    return 0;
  }
}

async function seedPage(page) {
  const visits = randomInt(MIN_VISITS, MAX_VISITS);
  const statuses = await Promise.all(Array.from({ length: visits }, () => postVisit(page)));
  const ok = statuses.filter((status) => status === 200).length;
  console.log(`  ${page} : ${ok}/${visits} visites`);
  return ok;
}

async function main() {
  const pages = CATALOG_PAGES.slice(0, PAGES_TO_SEED);
  console.log(`Seed des tendances : ${pages.length} pages sur ${BASE_URL}`);
  let total = 0;
  for (const page of pages) {
    total += await seedPage(page);
  }
  console.log(`Total : ${total} visites enregistrées. Recharge l'accueil pour voir le bloc.`);
}

main().catch((error) => {
  console.error("Seed impossible :", error.message);
  process.exitCode = 1;
});
