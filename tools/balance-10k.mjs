import { KF_ARTIFACTS } from "../data/krosmoz-fighting/artifacts.js";
import { KF_COMBATANTS } from "../data/krosmoz-fighting/combatants.js";
import { KF_LOCATIONS } from "../data/krosmoz-fighting/locations.js";
import { createNewGame, ensureBattleResult, selectOffer, advanceAfterBattle } from "../scripts/krosmoz-fighting/engine/game-state.js";
import { createRng } from "../scripts/krosmoz-fighting/engine/random.js";

const iterations = Number.parseInt(process.argv[2] || "10000", 10);
const data = { combatants: KF_COMBATANTS, locations: KF_LOCATIONS, artifacts: KF_ARTIFACTS };

const stageWins = [0, 0, 0, 0];
const stageCounts = [0, 0, 0, 0];
const runWins = [0, 0, 0, 0, 0];

const started = Date.now();

for (let index = 0; index < iterations; index += 1) {
  const seed = `bal-${index}`;
  const rng = createRng(seed);
  let game = createNewGame({ seed, gameId: seed, data });

  while (game.phase === "draft") {
    const pickIndex = Math.floor(rng() * game.currentOffers.length);
    game = selectOffer(game, game.currentOffers[pickIndex].id, data);
  }

  let victories = 0;
  while (game.phase === "battle") {
    const stage = game.currentStage;
    game = ensureBattleResult(game, stage);
    const battle = game.battleResults[stage];
    stageCounts[stage] += 1;
    if (battle.result.winner === "player") {
      stageWins[stage] += 1;
      victories += 1;
    }
    game = advanceAfterBattle(game);
  }
  runWins[victories] += 1;

  if ((index + 1) % 1000 === 0) {
    console.error(`progress ${index + 1}/${iterations} (${((Date.now() - started) / 1000).toFixed(0)}s)`);
  }
}

console.log(`Itérations : ${iterations}`);
console.log("Taux de victoire par manche :");
["Qualification", "Quart", "Demi", "Finale"].forEach((label, stage) => {
  console.log(`- ${label}: ${((stageWins[stage] / stageCounts[stage]) * 100).toFixed(2)}%`);
});
console.log("Répartition des parcours :");
runWins.forEach((count, victories) => {
  const label = victories === 4 ? "champion" : `${victories} victoire(s)`;
  console.log(`- ${label}: ${count} (${((count / iterations) * 100).toFixed(2)}%)`);
});
