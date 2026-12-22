/**
 * Blueprint's deal (Dec 2026, blueprintRev 1), server only. One call builds a target stack from the room seed (the caller
 * salts it by type, as every generator's seed is: generate.server.ts `gameSeed`), as the design page's deal does: each
 * column stands at the level's fill, at a random height, and one column reaches the tallest; a stack inside the level's
 * cube range whose shadows are not mostly full is kept. Its shadows are the clue; the par is the fewest cubes casting
 * them (blueprintFewest, exact) and one such stack goes to the private half (secrets.ts `stack`) for the reveal.
 */
import { seededRng } from "./seededRng";
import { prePatternDec22Pinned } from "./patternDec22";
import { BLUEPRINT_REV_CHECKED, blueprintDealProblems, blueprintFewest, blueprintPeaks, blueprintShadows, blueprintShape, type BlueprintPuzzleData } from "./blueprint";
import { blueprintLevelOf, type BlueprintLevelName } from "./blueprintLevels";

/** Whether a shadow grid is mostly full (fewer than three more lit squares than dark ones is kept; the page's rule). */
function heavy(lit: number, all: number): boolean {
  return lit >= all - lit + 3;
}

/** TRIAL (Joe tunes): the peaks Hard's front and side skylines each need at least (blueprintRev 2). */
export const BLUEPRINT_HARD_PEAKS = 2;

export function generateBlueprint(seed: number, levelName?: BlueprintLevelName | null): BlueprintPuzzleData {
  const level = blueprintLevelOf(levelName);
  const checked = !prePatternDec22Pinned();
  const rng = seededRng(seed);
  const { n, hm } = level;
  for (let tries = 0; tries < 20_000; tries++) {
    const H = new Array<number>(n * n).fill(0);
    for (let i = 0; i < n * n; i++) if (rng.next() < level.fill) H[i] = 1 + rng.below(hm);
    H[rng.below(n * n)] = hm;
    const cubes = H.reduce((a, b) => a + b, 0);
    if (cubes < level.lo || cubes > level.hi) continue;
    const s = blueprintShadows(H, n);
    const litFront = s.front.reduce((a, b) => a + b, 0);
    const litSide = s.side.reduce((a, b) => a + b, 0);
    const litTop = [...s.top].filter((c) => c === "1").length;
    if (heavy(litFront, n * hm) || heavy(litSide, n * hm) || (level.views === 3 && heavy(litTop, n * n))) continue;
    if (checked && level.name === "hard" && Math.min(blueprintPeaks(s.front), blueprintPeaks(s.side)) < BLUEPRINT_HARD_PEAKS) continue;
    const top = level.views === 3 ? s.top : null;
    const best = blueprintFewest(s.front, s.side, top, n);
    if (!best) continue;
    const puzzle: BlueprintPuzzleData = {
      type: "blueprint",
      ...blueprintShape(level),
      ...(checked ? { blueprintRev: BLUEPRINT_REV_CHECKED } : {}),
      front: s.front,
      side: s.side,
      top,
      par: best.count,
      stack: best.stack,
      ...(level.name !== "normal" ? { level: level.name } : {}),
    };
    const problems = blueprintDealProblems(puzzle);
    if (problems.length) throw new Error(`blueprint deal broke its rules: ${problems.join("; ")}`);
    return puzzle;
  }
  throw new Error("blueprint: no deal found");
}
