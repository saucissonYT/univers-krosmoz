import { existsSync, mkdirSync, statSync } from "node:fs";
import { readFile, readdir, writeFile } from "node:fs/promises";
import { join, normalize } from "node:path";

import { root, splashDleLevelsDirectory } from "./config.mjs";
import { isInsideRoot, readBody, sendJson } from "./http.mjs";
import { canSaveLocalAsset } from "./local-asset-access.mjs";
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

function hashString(value) {
  let hash = 2166136261;
  for (const ch of String(value || "")) {
    hash ^= ch.charCodeAt(0);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function gcd(a, b) {
  let left = Math.abs(a);
  let right = Math.abs(b);
  while (right) {
    [left, right] = [right, left % right];
  }
  return left || 1;
}

function selectionStep(length, namespace) {
  if (length <= 1) return 1;
  let step = hashString(`${namespace}:step`) % length || 1;
  while (gcd(step, length) !== 1) {
    step = (step % length) + 1;
  }
  return step;
}

function baseDailyIndex(key, length, namespace) {
  if (!Number.isInteger(length) || length <= 0) return 0;
  const start = hashString(`${namespace}:${key}:start`) % length;
  return (start + selectionStep(length, namespace)) % length;
}

  // Un calendrier continu depuis une date fixe : chaque jour réutilise l'historique réel du calcul.
  // Le cache est borné et ne change pas le résultat après un redémarrage.
  const dailyCalendars = new Map();
  const dailyEpoch = Date.UTC(1970, 0, 1);
  const dailyMilliseconds = 86400000;
  const selectDailyItem = (pool, key, options = {}) => {
    const { namespace = "dle", minGapDays = 10, previousTargets = [],
      getId = (item) => item?.id || item?.slug || item?.characterSlug || "" } = options;
    const byId = new Map();
    for (const item of Array.isArray(pool) ? pool : []) {
      if (!item) continue;
      const id = String(getId(item) || "").trim();
      if (id && !byId.has(id)) byId.set(id, item);
    }
    const ids = [...byId.keys()].sort();
    if (!ids.length) return null;
    const timestamp = Date.parse(key + "T00:00:00Z");
    if (!Number.isFinite(timestamp) || new Date(timestamp).toISOString().slice(0, 10) !== key || timestamp < dailyEpoch) {
      throw new Error("invalid_daily_date");
    }
    const dayIndex = Math.floor((timestamp - dailyEpoch) / dailyMilliseconds);
    const gap = Math.max(0, Number.parseInt(minGapDays, 10) || 0);
    const availability = ids.map((id) => String(byId.get(id).availableFrom || ""));
    const overrides = new Map(previousTargets.filter((entry) => entry.day <= key && byId.has(entry.target)).map((entry) => [entry.day, entry.target]));
    const signature = JSON.stringify([namespace, gap, ids, availability, [...overrides].sort()]);
    let calendar = dailyCalendars.get(signature);
    if (!calendar) {
      if (dailyCalendars.size >= 8) dailyCalendars.delete(dailyCalendars.keys().next().value);
      calendar = { selected: [], lastSeen: new Map() };
      dailyCalendars.set(signature, calendar);
    }
    for (let day = calendar.selected.length; day <= dayIndex; day++) {
      const date = new Date(dailyEpoch + day * dailyMilliseconds).toISOString().slice(0, 10);
      const eligible = ids.filter((id, index) => !availability[index] || availability[index] <= date);
      if (!eligible.length) { calendar.selected.push(null); continue; }
      const start = baseDailyIndex(date, eligible.length, namespace);
      const step = selectionStep(eligible.length, namespace + ":" + date + ":walk");
      let chosen = null;
      let oldest = Infinity;
      for (let offset = 0; offset < eligible.length; offset++) {
        const id = eligible[(start + offset * step) % eligible.length];
        const last = calendar.lastSeen.get(id) ?? -Infinity;
        // Exclure les dix jours précédents, donc retour au plus tôt à J+11.
        if (day - last > gap) { chosen = id; break; }
        // Catalogue trop petit : retenir la cible absente depuis le plus longtemps.
        if (last < oldest) { oldest = last; chosen = id; }
      }
      if (overrides.has(date) && eligible.includes(overrides.get(date))) chosen = overrides.get(date);
      calendar.selected.push(chosen);
      calendar.lastSeen.set(chosen, day);
    }
    return byId.get(calendar.selected[dayIndex]) || null;
  };

export function selectDailySplash(pool, key, minGapDays = 10) {
  return selectDailyItem(pool, key, { namespace: "splash", minGapDays, getId: (item) => item.id || item.characterSlug });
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

export async function readSplashDleCatalog() {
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

    const target = selectDailySplash(playable, parisDayKey());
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

  if (!canSaveLocalAsset(request)) {
    sendJson(response, 403, { ok: false, message: "Sauvegarde refusée : accès local direct et clé valide requis." });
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
