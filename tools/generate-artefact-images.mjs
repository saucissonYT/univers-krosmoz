import { existsSync, mkdirSync, readFileSync } from "node:fs";
import { basename, join } from "node:path";
import vm from "node:vm";
import sharp from "sharp";

const root = process.cwd();
const outputRoot = join(root, "assets", "artefacts");
const API_ROOT = "https://api.dofusdu.de/dofus3/v1/fr";
const WAKFU_API = "https://wakfu.wiki.gg/api.php";
const WAKFU_HEADERS = { "user-agent": "UniversKrosmoz/1.0 (local asset importer)" };
const REQUEST_TIMEOUT = 20_000;

const context = { window: {} };
vm.createContext(context);
vm.runInContext(readFileSync(join(root, "data", "artefacts-items.js"), "utf8"), context);
vm.runInContext(readFileSync(join(root, "data", "artefacts-wakfu-items.js"), "utf8"), context);

const normalize = (value) => String(value || "")
  .normalize("NFD")
  .replace(/[\u0300-\u036f]/g, "")
  .toLowerCase()
  .replace(/[^a-z0-9]+/g, " ")
  .trim();

const canonicalName = (value) => normalize(value).replace(/^(?:le|la|les|l)\s+/, "");
const slugify = (value) => canonicalName(value).replace(/\s+/g, "-");

const sources = [
  ...(Array.isArray(context.window.KROSMOZ_ARTEFACT_ITEMS) ? context.window.KROSMOZ_ARTEFACT_ITEMS : []),
  ...(Array.isArray(context.window.KROSMOZ_WAKFU_ARTEFACT_ITEMS) ? context.window.KROSMOZ_WAKFU_ARTEFACT_ITEMS : [])
].reduce((unique, item) => {
  const key = canonicalName(item.name);
  if (key && !unique.some((entry) => canonicalName(entry.name) === key)) unique.push(item);
  return unique;
}, []);

const fetchJson = async (url, options = {}) => {
  const response = await fetch(url, {
    ...options,
    headers: { ...WAKFU_HEADERS, ...(options.headers || {}) },
    signal: AbortSignal.timeout(REQUEST_TIMEOUT)
  });
  if (!response.ok) throw new Error(`${response.status} ${url}`);
  return response.json();
};

const sleep = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds));

const fetchBuffer = async (url) => {
  let lastError;
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      const response = await fetch(url, {
        headers: WAKFU_HEADERS,
        redirect: "follow",
        signal: AbortSignal.timeout(REQUEST_TIMEOUT)
      });
      if (!response.ok) throw new Error(`${response.status} ${url}`);
      return Buffer.from(await response.arrayBuffer());
    } catch (error) {
      lastError = error;
      await sleep(500 * (attempt + 1));
    }
  }
  throw lastError;
};

const getResults = (data) => {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.items)) return data.items;
  if (Array.isArray(data?.results)) return data.results;
  if (Array.isArray(data?.data)) return data.data;
  return [];
};

const getImageUrl = (item) => {
  const imageUrls = item?.image_urls || item?.imageUrls || item?.item_fields?.image_urls;
  if (imageUrls && typeof imageUrls === "object") {
    return imageUrls.hd || imageUrls.hq || imageUrls.sd || imageUrls.icon || "";
  }
  return item?.image_url || item?.image || item?.icon || "";
};

const imageCache = new Map();
const getCachedImage = async (url) => {
  if (!url) return null;
  if (!imageCache.has(url)) {
    imageCache.set(url, fetchBuffer(url).catch(() => null));
  }
  return imageCache.get(url);
};

const wikiImageCache = new Map();
const getWikiImageUrl = async (filename) => {
  const key = filename.trim();
  if (!key) return "";
  if (!wikiImageCache.has(key)) {
    const params = new URLSearchParams({
      action: "query",
      titles: `File:${key}`,
      prop: "imageinfo",
      iiprop: "url",
      format: "json",
      formatversion: "2"
    });
    wikiImageCache.set(key, fetchJson(`${WAKFU_API}?${params}`, { headers: WAKFU_HEADERS })
      .then((data) => data?.query?.pages?.[0]?.imageinfo?.[0]?.url || "")
      .catch(() => ""));
  }
  return wikiImageCache.get(key);
};

const filenameFromWakfuUrl = (url) => {
  try {
    const marker = "/file/";
    const index = url.indexOf(marker);
    return index >= 0 ? decodeURIComponent(url.slice(index + marker.length)) : "";
  } catch {
    return "";
  }
};

const getWakfuCandidates = async (item) => {
  for (const sourceUrl of Array.isArray(item.imageUrls) ? item.imageUrls : []) {
    const filename = filenameFromWakfuUrl(sourceUrl);
    const resolvedUrl = await getWikiImageUrl(filename);
    if (resolvedUrl) return resolvedUrl;
  }
  return "";
};

const getDofusCandidate = async (name) => {
  const query = encodeURIComponent(name);
  const urls = [
    `${API_ROOT}/items/equipment/search?query=${query}&limit=10`,
    `${API_ROOT}/search?query=${query}&limit=10`
  ];

  for (const url of urls) {
    let list;
    try {
      list = getResults(await fetchJson(url));
    } catch {
      continue;
    }

    const exact = list.find((item) => canonicalName(item.name) === canonicalName(name));
    const exactImage = getImageUrl(exact);
    if (exactImage && await getCachedImage(exactImage)) return exactImage;

    const wantedTokens = new Set(canonicalName(name).split(" "));
    const fuzzy = list
      .map((item) => {
        const candidateTokens = new Set(canonicalName(item.name).split(" "));
        const score = [...wantedTokens].filter((token) => candidateTokens.has(token)).length;
        return { item, score };
      })
      .sort((a, b) => b.score - a.score)[0];
    const fuzzyImage = getImageUrl(fuzzy?.item);
    if (fuzzy?.score >= Math.max(2, wantedTokens.size - 1) && fuzzyImage && await getCachedImage(fuzzyImage)) {
      console.warn(`Image approchante utilisée pour ${name} : ${fuzzy.item.name}`);
      return fuzzyImage;
    }
  }

  return "";
};

const resolveSourceUrl = async (item) => {
  const wakfuImage = await getWakfuCandidates(item);
  if (wakfuImage) return wakfuImage;
  return getDofusCandidate(item.name);
};

const writeWebp = async (sourceUrl, outputPath) => {
  const buffer = await getCachedImage(sourceUrl);
  if (!buffer) return false;
  try {
    await sharp(buffer).webp({ quality: 90, effort: 5 }).toFile(outputPath);
    return true;
  } catch {
    return false;
  }
};

const unresolved = [];
let nextIndex = 0;
const worker = async () => {
  while (true) {
    const index = nextIndex++;
    if (index >= sources.length) return;
    const item = sources[index];
    const category = item.type === "a" ? "reliques" : "objets";
    const directory = join(outputRoot, category);
    const outputPath = join(directory, `${slugify(item.name)}.webp`);
    mkdirSync(directory, { recursive: true });

    if (existsSync(outputPath)) continue;

    const sourceUrl = await resolveSourceUrl(item);
    if (!sourceUrl || !(await writeWebp(sourceUrl, outputPath))) {
      unresolved.push(`${category}/${slugify(item.name)} — ${item.name}`);
      continue;
    }

    console.log(`OK ${category}/${slugify(item.name)}.webp`);
  }
};

await Promise.all(Array.from({ length: 2 }, worker));

if (unresolved.length) {
  console.error(`\nImages introuvables (${unresolved.length}) :`);
  unresolved.forEach((item) => console.error(`- ${item}`));
  process.exitCode = 1;
} else {
  console.log(`\n${sources.length} images WebP disponibles.`);
}
