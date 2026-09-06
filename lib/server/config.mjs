import { join, resolve } from "node:path";

export const root = resolve(".");

const parsedPort = Number.parseInt(process.env.PORT || "3000", 10);
export const port = Number.isInteger(parsedPort) && parsedPort > 0 ? parsedPort : 3000;
export const trustProxy = /^(1|true|yes)$/i.test(process.env.TRUST_PROXY || "");
export const enableLocalAssetSave = /^(1|true|yes)$/i.test(process.env.KROSMOZ_ENABLE_LOCAL_ASSET_SAVE || "");
// Le mode d’écriture ne doit jamais écouter une interface réseau publique.
export const host = enableLocalAssetSave ? "127.0.0.1" : process.env.HOST || "0.0.0.0";
export const localAssetSaveToken = process.env.KROSMOZ_LOCAL_ASSET_TOKEN || "";
if (enableLocalAssetSave && !/^[a-f0-9]{64}$/i.test(localAssetSaveToken)) {
  throw new Error("Sauvegarde locale : KROSMOZ_LOCAL_ASSET_TOKEN doit contenir une clé aléatoire de 64 caractères hexadécimaux.");
}

export const resendApiKey = process.env.RESEND_API_KEY || "";
export const contactTo = process.env.CONTACT_TO || "universkrosmoz@gmail.com";
export const resendFrom = process.env.RESEND_FROM || "Univers Krosmoz <onboarding@resend.dev>";

export const canonicalHost = "univers-krosmoz.fr";
export const legacyWwwHost = "www.univers-krosmoz.fr";

export const splashDleLevelsDirectory = join(root, "assets", "jeux", "assets-dle", "splash-dle");

// Fichier JSON historique du compteur de « j'aime », importé une seule fois.
export const pageLikesFile = join(root, "data", "reactions", "page-likes.json");

// Anciennes bases séparées, migrées vers la base unifiée au premier démarrage.
export const legacyPageLikesDatabaseFile = join(
  process.env.PAGE_LIKES_DATABASE_DIR || join(root, ".data", "reactions"),
  "page-likes.sqlite"
);
export const legacyDleDatabaseFile = join(
  process.env.DLE_DATABASE_DIR || join(root, ".data", "dle"),
  "krosmoz-dle.sqlite"
);

// Base unifiée (likes + victoires DLE).
export const databaseDirectory = process.env.KROSMOZ_DATABASE_DIR || join(root, ".data", "krosmoz");
export const databaseFile = join(databaseDirectory, "krosmoz.sqlite");

export const pageDirectories = [
  "pages/bestiaire",
  "pages/artefacts",
  "pages/chronologies",
  "pages/contact",
  "pages/histoire",
  "pages/jeux",
  "pages/lexique",
  "pages/media",
  "pages/groupes",
  "pages/personnages",
  "pages/regions"
];
