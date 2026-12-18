/**
 * Summit's runs: real deals (the server's generator, tripeaksRev 7 as main deals today) played by the skill-band bots.
 * The page draws today's frames from these states with main's renderer, and the new frames from the same states with
 * the faint ranks added (display only; the new rules are proposals, not code). The bots draw on Math.random, so each
 * run is played with it seeded (the same pictures every run).
 */
import { botRun, seedRandom, type BotRunOpts } from "../runs";

/** A tripeaksRev 7 deal (the bank index the server stores as the seed), at a level as the server stamps it. The
 *  generator draws its bank index from the platform's random source, so the gallery names its deals outright. */
const deal = (seed: number, level?: "easy" | "hard" | "expert") => ({
  type: "tripeaks", seed, tripeaksRev: 7, speedPar: 1, puzzleScoreRev: 3,
  ...(level ? { level, timeLimitMs: { easy: 93000, hard: 48000, expert: 35000 }[level] } : {}),
});

async function run(opts: BotRunOpts, seed: number) {
  const restore = seedRandom(seed);
  try {
    const r = await botRun("tripeaks", { every: 6, ...opts });
    return { rev: r.rev, puzzle: r.puzzle, states: r.states, lastTick: r.lastTick, score: r.score, runTicks: r.runTicks };
  } finally {
    restore();
  }
}

export async function plan() {
  return {
    near: await run({ bot: "near", puzzle: deal(5) }, 101),
    // A stuck end (stock spent, nothing playable, eight cards left on the peaks): the good bot on deal 37.
    stuck: await run({ bot: "good", puzzle: deal(37) }, 102),
    // The bank's par line (a clear at stock par with a run of ten or more) on deal 7: 200, with a run of 11 whose
    // cards were six of them face down when it began (the signature: a run read through faint ranks).
    flaw: await run({ bot: "perfect", puzzle: deal(7), every: 3 }, 103),
    easy: await run({ bot: "near", puzzle: deal(5, "easy") }, 104),
    hard: await run({ bot: "near", puzzle: deal(5, "hard") }, 105),
    expert: await run({ bot: "near", puzzle: deal(5, "expert") }, 106),
  };
}
