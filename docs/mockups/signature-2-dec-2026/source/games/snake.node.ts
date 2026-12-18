/**
 * Meteor (`snake`), the gallery's runs: real deals at the live stamp (snakeRev 17), played by the skill-band bots.
 * Normal: the near-perfect player (mid-play and the new frames' base), the perfect player (the win) and the average
 * player (a crash, the loss). Easy, Hard and Expert: the near-perfect player on each level's own deal.
 */
import { botRun, type BotRun } from "../runs";

const R = "../../../../../";

async function scored(run: BotRun) {
  const { GAME_BY_TYPE } = await import(R + "scripts/arcade-skill-bands/games");
  const spec = GAME_BY_TYPE.get("snake" as never) as any;
  const game = spec.gameForPuzzle ? spec.gameForPuzzle(run.puzzle) : spec.gameFor(run.rev, run.seed);
  const scores: Record<number, number> = {};
  for (const [t, s] of Object.entries(run.states)) scores[Number(t)] = game.score(s);
  return { rev: run.rev, puzzle: run.puzzle, states: run.states, scores, lastTick: run.lastTick, runTicks: run.runTicks, score: run.score };
}

// The deals are pinned (the puzzles the frames were first drawn from), so a re-run draws the same pictures.
export async function plan() {
  const near = await botRun("snake", { bot: "near", puzzle: {type: "snake", seed: 1921652007, snakeRev: 17, speedPar: 1, puzzleScoreRev: 3}, every: 30 });
  const perfect = await botRun("snake", { bot: "perfect", puzzle: {type: "snake", seed: 1276757712, snakeRev: 17, speedPar: 1, puzzleScoreRev: 3}, every: 300 });
  const average = await botRun("snake", { bot: "average", puzzle: {type: "snake", seed: 1236791359, snakeRev: 17, speedPar: 1, puzzleScoreRev: 3}, every: 300 });
  const easy = await botRun("snake", { bot: "near", puzzle: {type: "snake", seed: 848776663, snakeRev: 17, speedPar: 1, puzzleScoreRev: 3, level: "easy"}, level: "easy", every: 150 });
  const hard = await botRun("snake", { bot: "near", puzzle: {type: "snake", seed: 375698285, snakeRev: 17, speedPar: 1, puzzleScoreRev: 3, level: "hard"}, level: "hard", every: 150 });
  const expert = await botRun("snake", { bot: "near", puzzle: {type: "snake", seed: 1313370934, snakeRev: 17, speedPar: 1, puzzleScoreRev: 3, level: "expert"}, level: "expert", every: 150 });
  return {
    near: await scored(near),
    perfect: await scored(perfect),
    average: await scored(average),
    easy: await scored(easy),
    hard: await scored(hard),
    expert: await scored(expert),
  };
}
