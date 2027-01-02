/** One-sentence strategies for puzzles that the fairness kits' own "spam" plays do not cover (question 4). */
import { puzzleTimeLimitMs } from "../../src/lib/duel/registry";
import { floodFrontsPlayed } from "../../src/lib/duel/agreed/flood";
import { encodeFloodMoves } from "../../src/lib/duel/flood";
import { sendSteps } from "./kit-players";
import type { Step } from "../puzzle-fairness/kit";
import type { Who } from "./lib";

/** Colour Flood: always the pot that takes most squares, a tap every `ms`. */
const greedyFlood = (ms: number, blur = 0): Who => (p, rng) => {
  const moves: number[] = [], steps: Step[] = [];
  const size = (r: any) => (r.solved ? 1e6 : 0) + (r.board.joined ? 500 : 0) + r.held;
  for (let t = ms; t < puzzleTimeLimitMs(p); t += ms) {
    let best = -1, top = -1;
    for (const m of [0, 1, 2, 3, 4, 5, 10, 11, 12, 13, 14, 15]) {
      const r: any = floodFrontsPlayed(p, [...moves, m]);
      if (r.moves <= moves.length) continue;
      const now: any = blur ? floodFrontsPlayed(p, moves) : null;
      // By eye: the squares a pot would take, misjudged by up to `blur`.
      const v = blur ? size(r) + (r.held - now.held) * (rng.next() * 2 - 1) * blur : size(r); if (v > top) { top = v; best = m; }
    }
    if (best < 0) break;
    moves.push(best); steps.push({ atMs: t, answer: encodeFloodMoves(moves) } as Step);
    if (top >= 1e6) break;
  }
  return sendSteps(p, steps);
};
export const RULES: Record<string, Record<string, Who>> = { flood: { "always the pot that takes most, a tap every 1.5 s": greedyFlood(1500), "the pot that looks biggest, judged by eye to 40 in 100, every 2.5 s": greedyFlood(2500, 0.4) } };
