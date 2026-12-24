import { readdirSync, statSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { validSplashLevels } from "../../scripts/splash-framing.js";
import { characterChoices, readCharacterFiches } from "./character-fiches.mjs";
import { isLocalContentFile } from "./content-files.mjs";
import { versionImages } from "./published-images.mjs";
import { cacheCatalog } from "./catalog-cache.mjs";

import { root, splashDleLevelsDirectory } from "./config.mjs";
import { getParisDayKey, sendJson } from "./http.mjs";
import { createLogger } from "./logger.mjs";

const logger = createLogger("splash");

const splashStatuses = new Set(["a_verifier", "actif", "inactif"]);
const SPLASH_LEVEL_COUNT = 10;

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
  const dailyGapDays = 50;
  const dailyEpoch = Date.UTC(1970, 0, 1);
  const dailyMilliseconds = 86400000;
  const selectDailyItem = (pool, key, options = {}) => {
    const { namespace = "dle", minGapDays = dailyGapDays, previousTargets = [], onPreviousOccurrences,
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
        // Une cible tirée le jour J reste exclue de J+1 à J+gap inclus.
        if (day - last > gap) { chosen = id; break; }
        // Catalogue trop petit : retenir la cible absente depuis le plus longtemps.
        if (last < oldest) { oldest = last; chosen = id; }
      }
      if (overrides.has(date) && eligible.includes(overrides.get(date))) chosen = overrides.get(date);
      calendar.selected.push(chosen);
      calendar.lastSeen.set(chosen, day);
    }
    const selectedId = calendar.selected[dayIndex];
    if (selectedId && typeof onPreviousOccurrences === "function") {
      const occurrences = [];
      for (let day = 0; day < dayIndex; day++) {
        if (calendar.selected[day] === selectedId) {
          occurrences.push(new Date(dailyEpoch + day * dailyMilliseconds).toISOString().slice(0, 10));
        }
      }
      onPreviousOccurrences(occurrences);
    }
    return byId.get(selectedId) || null;
  };

export function selectDailySplash(pool, key, minGapDays = dailyGapDays) {
  return selectDailyItem(pool, key, { namespace: "splash", minGapDays, getId: (item) => item.id || item.characterSlug });
}

function getSplashDleLevelImages(characterSlug) {
  const slug = String(characterSlug || "").trim();
  if (!/^[a-z0-9-]+$/i.test(slug)) return [];

  const directory = join(splashDleLevelsDirectory, slug);
  // Un seul parcours du dossier au lieu de deux vérifications par niveau.
  let entries;
  try { entries = readdirSync(directory, { withFileTypes: true }); }
  catch { return []; }
  const files = new Map(entries.map(entry => [entry.name, entry]));
  const paths = [];
  for (let index = 1; index <= SPLASH_LEVEL_COUNT; index++) {
    const name = `niveau-${String(index).padStart(2, "0")}.webp`;
    const entry = files.get(name);
    if (!entry?.isFile() && !(entry?.isSymbolicLink() && statSync(join(directory, name), { throwIfNoEntry: false })?.isFile())) return [];
    paths.push(`/assets/jeux/assets-dle/splash-dle/${slug}/${name}`);
  }
  return paths;
}

const publishedSplash = cacheCatalog(buildSplashCatalog);
let splashKey;
export function readSplashDleCatalog() {
  const today = getParisDayKey();
  const fiches = readCharacterFiches();
  // Dès que les fiches changent, reconstruire Splash sans attendre sa propre expiration.
  if (splashKey?.today !== today || splashKey.fiches !== fiches) {
    splashKey = { today, fiches };
  }
  return publishedSplash(splashKey);
}

async function buildSplashCatalog({ today, fiches: fichesPromise }) {
  const dataFile = join(root, "data", "splash-dle.json");
  const charactersFile = join(root, "data", "krosmoz-dle.json");
  const [existing, classic, fiches, referenceNames] = await Promise.all([
    readFile(dataFile, "utf8").then(JSON.parse),
    readFile(charactersFile, "utf8").then(JSON.parse),
    fichesPromise,
    readFile(join(root,"data/splash-dle-reference.json"),"utf8").catch(()=>"{}").then(JSON.parse)
  ]);
  if (!Array.isArray(existing)) throw new Error("Le catalogue Splash doit être une liste.");
  const characters = fiches.characters;
  const characterBySlug = new Map(characters.map((character) => [character.slug, character]));
  const primaryUsers = new Map();
  for (const c of characters) if (c.primaryImage) { const list=primaryUsers.get(c.primaryImage)||[];list.push(c);primaryUsers.set(c.primaryImage,list); }
  const usedIds = new Set();
  const associated = new Set(existing.map(entry => entry.characterSlug || entry.slug).filter(Boolean));
  const describe = (old, isSaved) => {
    if (typeof old.id !== "string" || !old.id || usedIds.has(old.id)) throw new Error("Identifiant Splash manquant ou dupliqué.");
    usedIds.add(old.id);
    const { id, image } = old;
    const characterSlug = old.characterSlug || old.slug || null;
    const hasSavedFocus = Number.isFinite(Number(old.focusX)) && Number.isFinite(Number(old.focusY));
    const status = splashStatuses.has(old.status) ? old.status : "a_verifier";
    // Les niveaux historiques restent inchangés. Un nouveau fond de fiche ne
    // réutilise jamais un dossier orphelin (ex. ancien dossier Lotie/Mica).
    const levelImages = isSaved && old.configurationOrigin !== "fiche-personnage"
      ? getSplashDleLevelImages(characterSlug) : [];
    const exists = isLocalContentFile(image);
    const configured = validSplashLevels(old.levels) || levelImages.length === SPLASH_LEVEL_COUNT;
    const errors = [];
    const warnings = [];
    if (!exists) errors.push("Fichier image introuvable");
    if (!characterSlug || !characterBySlug.has(characterSlug)) errors.push(characterSlug ? "Personnage absent de l’onglet Personnages" : "Personnage à associer");
    if (!configured) errors.push("10 cadrages à configurer");
    if (old.levels && !validSplashLevels(old.levels)) errors.push("Cadrages invalides");
    if (!isSaved) {
      const shared=(primaryUsers.get(image)||[]).filter(c=>c.slug!==characterSlug);
      if(shared.length) warnings.push(`Illustration principale partagée avec ${shared.map(c=>c.nom).join(', ')} : attribution à vérifier avant validation.`);
    }
    return {
      ...old,
      id,
      filename: String(image || "").split("/").pop(),
      image,
      levelImages,
      source: isSaved ? "configuration" : "fiche",
      sourceCategory: isSaved ? "configuration enregistrée" : "illustration principale de la fiche",
      isSaved,
      fiche: characterBySlug.get(characterSlug)?.lien || null,
      primaryImageSource: characterBySlug.get(characterSlug)?.imageSource || null,
      characterSlug,
      status,
      focusX: hasSavedFocus ? Math.max(0, Math.min(100, Number(old.focusX))) : 50,
      focusY: hasSavedFocus ? Math.max(0, Math.min(100, Number(old.focusY))) : 50,
      focusDone: typeof old.focusDone === "boolean" ? old.focusDone : hasSavedFocus,
      imageExists: exists,
      configurationComplete: !errors.length,
      errors,
      warnings,
      playable: status === "actif" && !errors.length
    };
  };
  // La sélection enregistrée est prioritaire, même si l’image de la fiche a
  // changé ou si une illustration a été exclue. Aucun original n’est supprimé.
  const splashes = existing.map(entry => describe(entry, true));
  const missingCharacters = characters.filter(character => !associated.has(character.slug));
  const missingPrimaryImages = [];
  for (const character of missingCharacters) {
    if (!character.primaryImage || !character.imageExists || character.isPlaceholder) {
      missingPrimaryImages.push({slug:character.slug,nom:character.nom,lien:character.lien,errors:character.errors});
      continue;
    }
    let id = `fiche-${character.slug}`;
    let suffix = 2;
    while (usedIds.has(id)) id = `fiche-${character.slug}-${suffix++}`;
    splashes.push(describe({id,image:character.primaryImage,characterSlug:character.slug,status:"a_verifier",
      configurationOrigin:"fiche-personnage",sourceFiche:character.lien,sourceImage:character.primaryImage,
      notes:"Illustration principale issue de la fiche ; vérifier et configurer les dix cadrages."},false));
  }

  const choices = characterChoices(fiches);
  const choiceSlugs = new Set(choices.map(character => character.slug));
  return {
    splashes,
    characters: [
      ...choices,
      ...[...associated].filter(slug=>!choiceSlugs.has(slug)).map(slug=>({slug,nom:characterBySlug.get(slug)?.nom || referenceNames[slug]?.nom || slug,lien:null,portrait:existing.find(e=>e.characterSlug===slug)?.image || null,missingFiche:true}))
    ],
    audit: {
      illustrations: splashes.length, characters: characters.length,
      classicCharacters: classic.length,
      savedConfigurations: existing.length,
      newCandidates: splashes.filter(splash => !splash.isSaved).length,
      playable: splashes.filter(splash => splash.playable).length,
      availableToday: splashes.filter(splash => splash.playable && (!splash.availableFrom || splash.availableFrom <= today)).length,
      excluded: splashes.filter(splash => splash.status === "inactif").length,
      toVerify: splashes.filter(splash => splash.status === "a_verifier").length,
      incomplete: splashes.filter(splash => !splash.configurationComplete).length,
      missingCharacters: missingCharacters.map(({ slug, nom, lien }) => ({ slug, nom, lien })),
      missingPrimaryImages,
      orphanConfigurations: splashes.filter(s=>s.characterSlug && !characterBySlug.has(s.characterSlug)).map(s=>({id:s.id,slug:s.characterSlug,nom:referenceNames[s.characterSlug]?.nom || s.characterSlug,status:s.status,errors:s.errors})),
      classicWithoutSplash: classic.filter(character=>!associated.has(character.slug)).map(({slug,nom})=>({slug,nom})),
      index: fiches.index
    }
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
    return sendJson(response, 200, { ok: true, ...catalog });
  } catch (error) {
    logger.error("Impossible de charger le catalogue Splash Dle.", { error });
    return sendJson(response, 500, { ok: false, message: "Impossible de charger les Splash." });
  }
}

export async function handleSplashDleTodayImage(request, response, resolveTarget = null) {
  if (request.method !== "GET" && request.method !== "HEAD") {
    response.writeHead(405, { "content-type": "text/plain; charset=utf-8" });
    response.end("Method not allowed");
    return;
  }

  try {
    let target;
    if (resolveTarget) {
      target = await resolveTarget();
    } else {
      const catalog = await readSplashDleCatalog();
      const playable = catalog.splashes.filter(splash => splash.playable);
      if (!playable.length) throw new Error("Aucun Splash jouable");
      target = selectDailySplash(playable, getParisDayKey());
    }
    const image = validSplashLevels(target?.levels) ? target.image : target?.levelImages?.[0];

    if (!image) {
      throw new Error("Image quotidienne introuvable");
    }

    response.writeHead(302, {
      location: versionImages(image),
      "cache-control": "no-store"
    });
    response.end();
  } catch (error) {
    logger.error("Impossible de précharger l'image Splash Dle du jour.", { error });
    sendJson(response, 500, { ok: false, message: "Impossible de charger l'image Splash du jour." });
  }
}
