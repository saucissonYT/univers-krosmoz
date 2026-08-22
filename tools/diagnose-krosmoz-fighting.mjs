import { KF_ARTIFACTS } from "../data/krosmoz-fighting/artifacts.js";
import { KF_COMBATANTS } from "../data/krosmoz-fighting/combatants.js";
import { KF_LOCATIONS } from "../data/krosmoz-fighting/locations.js";
import { createNewGame, ensureBattleResult, selectOffer, advanceAfterBattle } from "../scripts/krosmoz-fighting/engine/game-state.js";
import { createRng } from "../scripts/krosmoz-fighting/engine/random.js";

const iterations = Number.parseInt(process.argv[2] || "200", 10);
const data = { combatants: KF_COMBATANTS, locations: KF_LOCATIONS, artifacts: KF_ARTIFACTS };

const stageWins = [0, 0, 0, 0];
const stageCounts = [0, 0, 0, 0];
let playerScores = [];
let enemyScores = [[], [], [], []];

for (let index = 0; index < iterations; index += 1) {
  const seed = `diag-${index}`;
  const rng = createRng(seed);
  let game = createNewGame({ seed, gameId: seed, data });
  while (game.phase === "draft") {
    const pickIndex = Math.floor(rng() * game.currentOffers.length);
    game = selectOffer(game, game.currentOffers[pickIndex].id, data);
  }
  while (game.phase === "battle") {
    const stage = game.currentStage;
    game = ensureBattleResult(game, stage);
    const battle = game.battleResults[stage];
    stageCounts[stage] += 1;
    enemyScores[stage].push(battle.result.enemyProfile.intrinsicScore);
    playerScores.push(battle.result.playerProfile.intrinsicScore);
    if (battle.result.winner === "player") stageWins[stage] += 1;
    game = advanceAfterBattle(game);
  }
}

const avg = (arr) => arr.length ? arr.reduce((s, v) => s + v, 0) / arr.length : 0;
const avgPlayer = avg(playerScores);
console.log(`Itérations : ${iterations}`);
console.log(`Score intrinsèque moyen joueur (hors facteur aléatoire) : ${avgPlayer.toFixed(1)}`);
["Qualification", "Quart", "Demi", "Finale"].forEach((label, stage) => {
  console.log(`${label} : victoire ${(stageWins[stage] / stageCounts[stage] * 100).toFixed(1)}% | score ennemi moyen ${avg(enemyScores[stage]).toFixed(1)}`);
});
