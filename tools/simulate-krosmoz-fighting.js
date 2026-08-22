import { KF_ARTIFACTS } from "../data/krosmoz-fighting/artifacts.js";
import { KF_COMBATANTS } from "../data/krosmoz-fighting/combatants.js";
import { KF_LOCATIONS } from "../data/krosmoz-fighting/locations.js";
import { createNewGame, ensureBattleResult, selectOffer, advanceAfterBattle } from "../scripts/krosmoz-fighting/engine/game-state.js";
import { createRng } from "../scripts/krosmoz-fighting/engine/random.js";

const iterations = Number.parseInt(process.argv[2] || "300", 10);
const data = {
  combatants: KF_COMBATANTS,
  locations: KF_LOCATIONS,
  artifacts: KF_ARTIFACTS
};

const winsByStage = [0, 0, 0, 0, 0];
const winners = new Map();
const locations = new Map();
const artifacts = new Map();
const trios = new Map();

function bump(map, key) {
  map.set(key, (map.get(key) || 0) + 1);
}

function top(map, limit = 8) {
  return [...map.entries()].sort((a, b) => b[1] - a[1]).slice(0, limit);
}

for (let index = 0; index < iterations; index += 1) {
  const seed = `sim-${index}`;
  const rng = createRng(seed);
  let game = createNewGame({ seed, gameId: seed, data });

  while (game.phase === "draft") {
    const pickIndex = Math.floor(rng() * game.currentOffers.length);
    game = selectOffer(game, game.currentOffers[pickIndex].id, data);
  }

  while (game.phase === "battle") {
    game = ensureBattleResult(game, game.currentStage);
    game = advanceAfterBattle(game);
  }

  const victories = game.battleResults.filter((battle) => battle.result.winner === "player").length;
  winsByStage[victories] += 1;

  if (game.status === "champion") {
    game.playerTeam.combatants.forEach((item) => bump(winners, item.name));
    bump(locations, game.playerTeam.location.name);
    bump(artifacts, game.playerTeam.artifact.name);
    bump(trios, game.playerTeam.combatants.map((item) => item.name).sort().join(" + "));
  }
}

console.log(`Simulations Krosmoz Fighting : ${iterations}`);
console.log("Répartition des parcours :");
winsByStage.forEach((count, victories) => {
  const label = victories === 4 ? "champion" : `${victories} victoire(s)`;
  console.log(`- ${label}: ${count} (${((count / iterations) * 100).toFixed(1)}%)`);
});
console.log("Combattants fréquents chez les champions:", top(winners));
console.log("Lieux fréquents chez les champions:", top(locations));
console.log("Artefacts fréquents chez les champions:", top(artifacts));
console.log("Trios fréquents chez les champions:", top(trios, 5));
