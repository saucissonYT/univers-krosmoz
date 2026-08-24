import { existsSync, mkdirSync, statSync } from "node:fs";
import { readFile, readdir, writeFile } from "node:fs/promises";
import { join, normalize } from "node:path";

import { enableLocalAssetSave, root, splashDleLevelsDirectory } from "./config.mjs";
import { isInsideRoot, isLocalPreviewRequest, readBody, sendJson } from "./http.mjs";
import { createLogger } from "./logger.mjs";

const logger = createLogger("splash");

const splashStatuses = new Set(["a_verifier", "actif", "inactif"]);
const SPLASH_LEVEL_COUNT = 10;

function parisDayKey(date = new Date()) {
  const parts = new Intl.DateTimeFormat("fr-FR", {
    timeZone: "Europe/Paris",
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  }).formatToParts(date);
  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return `${values.year}-${values.month}-${values.day}`;
}

function previousDayKey(key) {
  const [year, month, day] = String(key || "").split("-").map(Number);
  const previous = new Date(Date.UTC(year, month - 1, day - 1));
  return `${previous.getUTCFullYear()}-${String(previous.getUTCMonth() + 1).padStart(2, "0")}-${String(previous.getUTCDate()).padStart(2, "0")}`;
}

function indexForKey(key, length) {
  if (!Number.isInteger(length) || length <= 0) return 0;
  let hash = 2166136261;

  for (const ch of String(key || "")) {
    hash ^= ch.charCodeAt(0);
    hash = Math.imul(hash, 16777619);
  }

  return Math.abs(hash) % length;
}

function simpleDayIndex(key, length) {
  const currentIndex = indexForKey(key, length);
  const previousIndex = indexForKey(previousDayKey(key), length);

  if (currentIndex !== previousIndex) {
    return currentIndex;
  }

  return (currentIndex + 1) % length;
}

function splashIdFromFilename(filename) {
  return String(filename || "")
    .replace(/\.[^.]+$/, "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "") || "splash";
}

function getSplashDleLevelImages(characterSlug) {
  const slug = String(characterSlug || "").trim();
  if (!/^[a-z0-9-]+$/i.test(slug)) return [];

  const directory = join(splashDleLevelsDirectory, slug);
  const files = Array.from({ length: 10 }, (_, index) => {
    const level = String(index + 1).padStart(2, "0");
    return {
      path: `/assets/jeux/assets-dle/splash-dle/${slug}/niveau-${level}.webp`,
      filePath: join(directory, `niveau-${level}.webp`)
    };
  });

  return files.every(file => existsSync(file.filePath) && statSync(file.filePath).isFile())
    ? files.map(file => file.path)
    : [];
}

async function readSplashDleCatalog() {
  const dataFile = join(root, "data", "splash-dle.json");
  const charactersFile = join(root, "data", "krosmoz-dle.json");
  const assetsDirectory = join(root, "assets", "personnages");

  let existing = [];
  try {
    const parsed = JSON.parse(await readFile(dataFile, "utf8"));
    if (Array.isArray(parsed)) existing = parsed;
  } catch {}

  const charactersRaw = JSON.parse(await readFile(charactersFile, "utf8"));
  const characters = Array.isArray(charactersRaw) ? charactersRaw : [];
  const characterBySlug = new Map(characters.map((character) => [character.slug, character]));
  const existingByImage = new Map(existing.filter((entry) => entry?.image).map((entry) => [entry.image, entry]));

  const characterSources = (await readdir(assetsDirectory, { withFileTypes: true }))
    .filter((entry) => entry.isFile() && /\.(?:webp|png|jpe?g|avif)$/i.test(entry.name))
    .map((entry) => ({
      filename: entry.name,
      image: `/assets/personnages/${entry.name}`,
      source: "personnage",
      sourceCategory: "personnages",
      suggestedCharacterSlug: characterBySlug.has(splashIdFromFilename(entry.name)) ? splashIdFromFilename(entry.name) : null
    }))
    .sort((a, b) => a.filename.localeCompare(b.filename, "fr", { sensitivity: "base" }));

  const sources = characterSources;
  const usedIds = new Set();
  const splashes = sources.map((source) => {
    const { filename, image } = source;
    const old = existingByImage.get(image) || {};
    const generatedId = source.source === "galerie"
      ? `galerie-${splashIdFromFilename(image.replace(/^\/assets\//, ""))}`
      : splashIdFromFilename(filename);
    const oldId = typeof old.id === "string" ? old.id : "";
    const baseId = source.source === "personnage" && oldId.startsWith("galerie-")
      ? generatedId
      : String(oldId || generatedId);
    let id = baseId;
    let suffix = 2;
    while (usedIds.has(id)) id = `${baseId}-${suffix++}`;
    usedIds.add(id);

    const legacySlug = typeof old.slug === "string" ? old.slug : "";
    const requestedCharacterSlug = typeof old.characterSlug === "string" ? old.characterSlug : legacySlug;
    const characterSlug = characterBySlug.has(requestedCharacterSlug)
      ? requestedCharacterSlug
      : source.suggestedCharacterSlug;
    const hasSavedFocus = Number.isFinite(Number(old.focusX)) && Number.isFinite(Number(old.focusY));
    const status = splashStatuses.has(old.status) ? old.status : "a_verifier";
    const levelImages = getSplashDleLevelImages(characterSlug);

    return {
      id,
      filename,
      image,
      levelImages,
      source: source.source,
      sourceCategory: source.sourceCategory,
      characterSlug,
      status,
      focusX: hasSavedFocus ? Math.max(0, Math.min(100, Number(old.focusX))) : 50,
      focusY: hasSavedFocus ? Math.max(0, Math.min(100, Number(old.focusY))) : 50,
      focusDone: typeof old.focusDone === "boolean" ? old.focusDone : hasSavedFocus
    };
  });

  return {
    splashes,
    characters: characters.map(({ slug, nom, image, lien }) => ({ slug, nom, portrait: image, lien }))
  };
}

export async function handleSplashDleCatalog(request, response) {
  if (request.method !== "GET") {
    response.writeHead(405, { "content-type": "text/plain; charset=utf-8" });
    response.end("Method not allowed");
    return;
  }
  try {
    const catalog = await readSplashDleCatalog();
    sendJson(response, 200, { ok: true, ...catalog });
  } catch (error) {
    logger.error("Impossible de charger le catalogue Splash Dle.", { error });
    sendJson(response, 500, { ok: false, message: "Impossible de charger les Splash." });
  }
}

export async function handleSplashDleTodayImage(request, response) {
  if (request.method !== "GET" && request.method !== "HEAD") {
    response.writeHead(405, { "content-type": "text/plain; charset=utf-8" });
    response.end("Method not allowed");
    return;
  }

  try {
    const catalog = await readSplashDleCatalog();
    const playable = catalog.splashes.filter((splash) =>
      splash.characterSlug &&
      splash.status !== "inactif" &&
      Array.isArray(splash.levelImages) &&
      splash.levelImages.length === SPLASH_LEVEL_COUNT
    );

    if (!playable.length) {
      throw new Error("Aucun Splash jouable");
    }

    const target = playable[simpleDayIndex(parisDayKey(), playable.length)];
    const image = target?.levelImages?.[0];

    if (!image) {
      throw new Error("Image quotidienne introuvable");
    }

    response.writeHead(302, {
      location: image,
      "cache-control": "no-store"
    });
    response.end();
  } catch (error) {
    logger.error("Impossible de précharger l'image Splash Dle du jour.", { error });
    sendJson(response, 500, { ok: false, message: "Impossible de charger l'image Splash du jour." });
  }
}

function cleanFighterAssetCategory(value) {
  const category = String(value || "").trim().toLowerCase();
  // Dossiers de personnages/lieux + gabarits rectangulaires des affiches (cadrage-2).
  return /^[a-z0-9-]{2,40}$/.test(category) ? category : "";
}

function cleanFighterAssetId(value) {
  const id = String(value || "").trim().toLowerCase();
  return /^[a-z0-9-]{2,80}$/.test(id) ? id : "";
}

export async function handleKrosmozFightingAssetSave(request, response) {
  if (request.method !== "POST") {
    response.writeHead(405, { "content-type": "text/plain; charset=utf-8" });
    response.end("Method not allowed");
    return;
  }

  if (!enableLocalAssetSave || !isLocalPreviewRequest(request)) {
    sendJson(response, 403, { ok: false, message: "Outil local désactivé." });
    return;
  }

  let payload = null;
  try {
    payload = JSON.parse(await readBody(request, 12_000_000));
  } catch {
    sendJson(response, 400, { ok: false, message: "Image invalide." });
    return;
  }

  const category = cleanFighterAssetCategory(payload?.category);
  const id = cleanFighterAssetId(payload?.id);
  const image = String(payload?.image || "");
  const match = image.match(/^data:image\/webp;base64,([a-z0-9+/=]+)$/i);

  if (!category || !id || !match) {
    sendJson(response, 400, { ok: false, message: "Export invalide." });
    return;
  }

  const outputDirectory = normalize(join(root, "assets", "jeux", "assets-fighter", category));
  const outputFile = normalize(join(outputDirectory, `${id}.webp`));
  if (!isInsideRoot(outputFile) || !outputFile.startsWith(outputDirectory)) {
    sendJson(response, 400, { ok: false, message: "Chemin invalide." });
    return;
  }

  try {
    mkdirSync(outputDirectory, { recursive: true });
    await writeFile(outputFile, Buffer.from(match[1], "base64"));
    sendJson(response, 200, { ok: true, path: `/assets/jeux/assets-fighter/${category}/${id}.webp` });
  } catch (error) {
    logger.error("Impossible d'enregistrer l'image Krosmoz Fighting.", { error });
    sendJson(response, 500, { ok: false, message: "Impossible d'enregistrer l'image." });
  }
}
