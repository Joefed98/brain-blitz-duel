/**
 * Three Cups' deal (Dec 2026, cupsRev 1), server only. One call builds the whole run from the room seed (the caller
 * salts it by type, as every generator's seed is: generate.server.ts `gameSeed`), so every player watches the same
 * shuffles.
 *
 * Each round: the cups on the table (3, then 4 from the level's `fourthFrom`, 5 from `fifthFrom`), the starting cup,
 * the real swaps (the level's count on a straight line from the first round to the last, never the same pair twice
 * running) and the swap time (faster each round, on a straight line). The level's fakes are dealt into rounds from
 * `fakesFrom` on, at most two a round, never first. The clock is the level's fixed one (cupsLevels.ts); the slowest legal
 * run fits it on every deal. Integers only; no Math.random.
 */
import { seededRng } from "./seededRng";
import { CUPS_REV, cupsDealProblems, type CupsMove, type CupsPuzzleData, type CupsRound } from "./cups";
import { cupsLevelOf, type CupsLevelName } from "./cupsLevels";

const lerp = (a: number, b: number, i: number, n: number) => (n <= 1 ? a : Math.round(a + ((b - a) * i) / (n - 1)));

export function generateCups(seed: number, levelName?: CupsLevelName | null): CupsPuzzleData {
  const level = cupsLevelOf(levelName);
  const rng = seededRng(seed);
  const n = level.rounds;
  // Fakes: which rounds hold them (at most two a round).
  const fakeCount = new Array<number>(n).fill(0);
  const eligible = Array.from({ length: n }, (_, i) => i).filter((i) => i >= level.fakesFrom);
  for (let k = 0; k < level.fakes && eligible.length; k++) {
    const open = eligible.filter((i) => fakeCount[i]! < 2);
    if (!open.length) break;
    fakeCount[rng.pick(open)]! += 1;
  }
  const rounds: CupsRound[] = [];
  for (let r = 0; r < n; r++) {
    const cups = level.fifthFrom !== null && r >= level.fifthFrom ? 5 : level.fourthFrom !== null && r >= level.fourthFrom ? 4 : 3;
    const swaps = lerp(level.swaps0, level.swaps1, r, n);
    const swapMs = lerp(level.swapMs0, level.swapMs1, r, n);
    const start = rng.below(cups);
    const moves: CupsMove[] = [];
    let last = "";
    const pair = (): [number, number] => {
      for (;;) {
        const a = rng.below(cups);
        let b = rng.below(cups - 1);
        if (b >= a) b++;
        const lo = Math.min(a, b);
        const hi = Math.max(a, b);
        if (`${lo}-${hi}` === last) continue;
        last = `${lo}-${hi}`;
        return [lo, hi];
      }
    };
    for (let s = 0; s < swaps; s++) {
      const [a, b] = pair();
      moves.push([a, b, 0]);
    }
    for (let f = 0; f < fakeCount[r]!; f++) {
      const [a, b] = pair();
      // Never first: the round opens with a real swap.
      moves.splice(1 + rng.below(moves.length), 0, [a, b, 1]);
    }
    rounds.push({ cups, start, swapMs, moves });
  }
  const puzzle: CupsPuzzleData = {
    type: "cups",
    cupsRev: CUPS_REV,
    timeLimitMs: level.timeLimitMs,
    rounds,
    allowedErrors: level.allowedErrors,
    ...(level.name !== "normal" ? { level: level.name } : {}),
  };
  const problems = cupsDealProblems(puzzle);
  if (problems.length) throw new Error(`cups deal broke its rules: ${problems.join("; ")}`);
  return puzzle;
}
