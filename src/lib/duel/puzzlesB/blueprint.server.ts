/** Blueprint on blueprintRev 3 (26 Dec 2026, puzzlesB/blueprint.ts): the deal. Server only. */
import { blueprintDealProblems, blueprintFewest, blueprintPeaks, blueprintShadows, blueprintShape, type BlueprintPuzzleData } from "../blueprint";
import { BLUEPRINT_HARD_PEAKS } from "../blueprint.server";
import type { PuzzlesBLevel } from "../puzzlesB";
import { randomBelow } from "../random";
import { saltSeed, seededRng } from "../seededRng";
import { BLUEPRINT_KEPT_LEVELS, BLUEPRINT_REV_KEPT, BLUEPRINT_SHAVES, blueprintFullest, blueprintShaved } from "./blueprint";

const sum = (a: readonly number[]) => a.reduce((x, y) => x + y, 0);

/** New shadows for the level from the room's seed, kept only where few cubes is a real hunt (BLUEPRINT_KEPT_LEVELS). */
export function dealBlueprintB(puzzle: BlueprintPuzzleData, levelName: PuzzlesBLevel, seed: number | undefined): BlueprintPuzzleData {
  const level = BLUEPRINT_KEPT_LEVELS[levelName];
  const { n, hm } = level;
  const rng = seededRng(saltSeed(seed ?? randomBelow(2 ** 31), `blueprint:kept:${levelName}`));
  for (let tries = 0; tries < 200_000; tries++) {
    const H = Array.from({ length: n * n }, () => (rng.next() < level.fill ? 1 + rng.below(hm) : 0));
    H[rng.below(n * n)] = hm;
    const s = blueprintShadows(H, n);
    // A skyline of one height says nothing.
    if (new Set(s.front).size < 2 || new Set(s.side).size < 2) continue;
    if (levelName === "hard" && Math.min(blueprintPeaks(s.front), blueprintPeaks(s.side)) < BLUEPRINT_HARD_PEAKS) continue;
    const top = level.views === 3 ? s.top : null;
    const best = blueprintFewest(s.front, s.side, top, n);
    if (!best || best.count < level.par[0] || best.count > level.par[1]) continue;
    const { stack: _stack, ...rest } = puzzle;
    const next: BlueprintPuzzleData = { ...rest, ...blueprintShape(level), blueprintRev: BLUEPRINT_REV_KEPT, front: s.front, side: s.side, top, par: best.count, stack: best.stack };
    const full = blueprintFullest(next);
    if (sum(full) - best.count < level.spare) continue;
    const cells = full.flatMap((h, c) => (h > 0 ? [c] : []));
    let atPar = 0;
    for (let k = 0; k < BLUEPRINT_SHAVES; k++) if (sum(blueprintShaved(next, full, rng.shuffle(cells))) === best.count) atPar++;
    if (atPar > level.shavedToPar) continue;
    const problems = blueprintDealProblems(next);
    if (problems.length) throw new Error(`blueprint deal broke its rules: ${problems.join("; ")}`);
    return next;
  }
  throw new Error("blueprint: no deal found");
}
