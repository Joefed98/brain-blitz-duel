/**
 * Wavefront's runs for the gallery: real deals at the live stamp (wavRev 18) played by skill-band bots. Normal near-perfect
 * (every 2 ticks: mid-play, the moment, the clip's formation drift, the win), Normal weak (the loss) and a near-perfect
 * run at Easy, Hard and Expert (each level's frame).
 */
import { botRun, type BotRun } from "../runs";

function keep(r: BotRun) {
  return { rev: r.rev, puzzle: r.puzzle, states: r.states, lastTick: r.lastTick, score: r.score, runTicks: r.runTicks };
}

// The deals are pinned (the puzzles the frames were first drawn from), so a re-run draws the same pictures.
export async function plan() {
  const near = await botRun("wavefront", { bot: "near", puzzle: {type: "wavefront", seed: 537684905, wavRev: 18, speedPar: 1, puzzleScoreRev: 3}, every: 2 });
  const weak = await botRun("wavefront", { bot: "weak", puzzle: {type: "wavefront", seed: 1846799351, wavRev: 18, speedPar: 1, puzzleScoreRev: 3}, every: 30 });
  const easy = await botRun("wavefront", { bot: "near", level: "easy", puzzle: {type: "wavefront", seed: 1583049006, wavRev: 18, speedPar: 1, puzzleScoreRev: 3, level: "easy"}, every: 30 });
  const hard = await botRun("wavefront", { bot: "near", level: "hard", puzzle: {type: "wavefront", seed: 1429214115, wavRev: 18, speedPar: 1, puzzleScoreRev: 3, level: "hard"}, every: 30 });
  const expert = await botRun("wavefront", { bot: "near", level: "expert", puzzle: {type: "wavefront", seed: 841991149, wavRev: 18, speedPar: 1, puzzleScoreRev: 3, level: "expert"}, every: 30 });
  return { near: keep(near), weak: keep(weak), easy: keep(easy), hard: keep(hard), expert: keep(expert) };
}
