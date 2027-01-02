/**
 * Codebreaker on codebreakerRev 3 (26 Dec 2026, puzzlesB.ts), server only: the deal. The code and both free rows are drawn
 * from the room seed. The first free row is the level's opening shape in random colours and places; the second is one of
 * the rows that split the codes the first leaves most evenly, chosen before looking at what it scores. The whole draw is
 * thrown away and made again when a free row is the code, when the codes left are outside the level's band, or when a
 * player who sees only the marks could need more than the target. Every one of those is judged from what the player can
 * see (the rows and their marks), so every code still possible is equally likely and nothing else narrows it.
 */
import { codebreakerDealProblems, codebreakerMarks, type CodebreakerPuzzleData } from "../codebreaker";
import { randomBelow } from "../random";
import { saltSeed, seededRng, type SeededRng } from "../seededRng";
import type { PuzzlesBLevel } from "../puzzlesB";
import { CODEBREAKER_PROBES_LEVELS, CODEBREAKER_REV_PROBES, type CodebreakerProbesLevel } from "./codebreaker";
import { CODEBREAKER_PACE_LEVELS } from "./codebreakerLevels";
import { levelPaceLive } from "../levelPace";
import { allCodes, codesFitting, cracksWithin, packCode, splitOf, unpackCode, type CodebreakerLine } from "./codebreakerSolve.server";

/** The second free row comes from the rows whose split is within this share of the best one found. */
const NEAR_BEST = 1.1;
/** Big levels judge this many rows of each kind (any row, a row still possible) on a sample this size. */
const SOME_ROWS = 80;
const SAMPLE = 400;
/** Rows the solver may play that are no longer possible: all of them on the small levels, this many on the big ones. */
const OUTSIDE = 40;

function drawCode(rng: SeededRng, l: CodebreakerProbesLevel): number[] {
  const code: number[] = [];
  while (code.length < l.pegs) {
    const c = rng.below(l.colours);
    if (!l.repeats && code.includes(c)) continue;
    code.push(c);
  }
  return code;
}

export interface CodebreakerProbesDeal {
  puzzle: CodebreakerPuzzleData;
  /** The codes both free rows leave, packed. */
  left: Int32Array;
  /** A marks-only line of play that cracks every one of them within the target. */
  line: CodebreakerLine;
  /** Draws made. */
  draws: number;
}

export function dealCodebreakerProbes(seed: number, level: PuzzlesBLevel): CodebreakerProbesDeal {
  const l = (levelPaceLive() ? CODEBREAKER_PACE_LEVELS : CODEBREAKER_PROBES_LEVELS)[level];
  const rng = seededRng(saltSeed(seed, `codebreaker:probes:${level}`));
  const small = l.pegs < 5;
  const every = allCodes(l);
  for (let draws = 1; draws <= 400; draws++) {
    const code = drawCode(rng, l);
    const colours = rng.shuffle(Array.from({ length: l.colours }, (_, i) => i));
    const first = rng.shuffle(l.opening.map((c) => colours[c]!));
    const probe = { pegs: first, ...codebreakerMarks(code, first) };
    if (probe.beads === l.pegs) continue;
    const fits = codesFitting(every, probe);
    if (fits.length < l.left[0]) continue;
    // Chosen from the codes still possible alone; the code itself is not looked at until the row is picked.
    const sample = fits.length > SAMPLE ? fits.filter((_, i) => i % Math.ceil(fits.length / SAMPLE) === 0) : fits;
    const rows = small ? every : Int32Array.from([...Array.from({ length: SOME_ROWS }, () => packCode(drawCode(rng, l))), ...Array.from({ length: SOME_ROWS }, () => fits[rng.below(fits.length)]!)]);
    const split = Array.from(rows, (row) => ({ row, even: splitOf(sample, row, l.pegs).even }));
    const best = Math.min(...split.map((x) => x.even));
    const near = split.filter((x) => x.even <= best * NEAR_BEST);
    const second = near[rng.below(near.length)]!.row;
    const secondPegs = unpackCode(second, l.pegs);
    const probe2 = { pegs: secondPegs, ...codebreakerMarks(code, secondPegs) };
    if (probe2.beads === l.pegs) continue;
    const left = codesFitting(fits, probe2);
    if (left.length < l.left[0] || left.length > l.left[1]) continue;
    const outside = small ? every : Int32Array.from({ length: OUTSIDE }, () => packCode(drawCode(rng, l)));
    const line = cracksWithin(left, l.par, l.pegs, outside);
    if (!line) continue;
    const { opening: _opening, left: _left, ...shape } = l;
    const puzzle: CodebreakerPuzzleData = { type: "codebreaker", codebreakerRev: CODEBREAKER_REV_PROBES, ...shape, code, ...(level !== "normal" ? { level } : {}), probe, probe2 };
    const problems = codebreakerDealProblems(puzzle);
    if (problems.length) throw new Error(`codebreaker deal broke its rules: ${problems.join("; ")}`);
    return { puzzle, left, line, draws };
  }
  throw new Error(`codebreaker: no pair of free rows for seed ${seed}`);
}

/** The old deal's other stamps stay; its code and free row do not. */
export function dealCodebreakerB(puzzle: CodebreakerPuzzleData, level: PuzzlesBLevel, seed: number | undefined): CodebreakerPuzzleData {
  return { ...puzzle, ...dealCodebreakerProbes(seed ?? randomBelow(0x7fff_ffff), level).puzzle };
}
