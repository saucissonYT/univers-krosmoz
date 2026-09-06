import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { root } from "./config.mjs";
import { selectDailyItem } from "./dle-target.mjs";
import { readSplashDleCatalog, selectDailySplash } from "./splash.mjs";
import { resolveDleTarget } from "./storage.mjs";

// Deux jours recevables ; cache borné pour éviter de reconstruire Splash à chaque POST.
const targets = new Map();
export async function expectedWinTarget(db, game, day) {
  if (game === "classique") return resolveDleTarget(db, game, day);
  // Ce compteur mesure les participations au Quiz, pas les bonnes réponses.
  if (game === "quiz-dle") return "quiz-dle";
  if (!["citation", "splash"].includes(game)) throw new Error("invalid_dle_game");
  const key = game + ":" + day;
  if (!targets.has(key)) {
    if (targets.size >= 4) targets.delete(targets.keys().next().value);
    const pending = (async () => {
      if (game === "citation") {
        const questions = JSON.parse(await readFile(join(root, "data/repliques/repliques.json"), "utf8"));
        return selectDailyItem(questions, day, { namespace: "citation", minGapDays: 10,
          getId: (q) => q.id || q.slug + ":" + q.quote })?.slug;
      }
      const catalog = await readSplashDleCatalog();
      const playable = catalog.splashes.filter(s => s.characterSlug && s.status !== "inactif"
        && Array.isArray(s.levelImages) && s.levelImages.length === 10);
      return selectDailySplash(playable, day)?.characterSlug;
    })();
    targets.set(key, pending);
    pending.catch(() => { if (targets.get(key) === pending) targets.delete(key); });
  }
  const target = await targets.get(key);
  if (!target) throw new Error("dle_target_unavailable");
  return target;
}
