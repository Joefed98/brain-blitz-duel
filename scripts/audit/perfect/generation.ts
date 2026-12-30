/**
 * Warm, deterministic generation times for a single game. Use the same seeds
 * and run count in the reference checkout. No Practice network or database.
 */
import { generatePuzzle } from "../../../src/lib/duel/generate.server";
import { withSeededRandom } from "../../../src/lib/duel/random";
import type { PuzzleType } from "../../../src/lib/duel/types";
import { LEVELS } from "../../../src/lib/levels/levels";

const game = process.argv[2] as PuzzleType;
const n = Number(process.argv[3] ?? 100);
if (!game || !(n > 0) || !Number.isInteger(n)) throw Error("Supply game and positive run count");
for (const level of LEVELS) {
  const times: number[] = [];
  let bytes = 0;
  for (let i = -1; i < n; i++) {
    const seed = 41030 + i * 7919;
    const start = performance.now();
    const deal = withSeededRandom(seed, () => generatePuzzle(game, { bankSeed: seed, level }));
    const ms = performance.now() - start;
    if (deal.type !== game) throw Error("Wrong puzzle");
    if (i < 0) continue;
    times.push(ms);
    bytes += Buffer.byteLength(JSON.stringify(deal));
  }
  times.sort((a, b) => a - b);
  const at = (p: number) => times[Math.ceil(p * n) - 1]!.toFixed(3);
  console.log(
    game,
    level,
    n,
    "deals",
    at(0.5),
    "median",
    at(0.95),
    "p95 ms",
    Math.round(bytes / n),
    "bytes",
  );
}
