/**
 * Kakuro's deals on `kakuroRev` 4 (kakuroSupply.ts). A layout and a fill as every Kakuro deal, its digits changed one at
 * a time until the clues alone leave a few answers; then the supply that leaves exactly one of them, every restricted
 * digit doing some of the work. Kept only when the person-like solver finishes the grid from the clues and the supply.
 * Deterministic from the seed. Server only.
 */
import type { Level } from "../levels/levels";
import { kakuroBlocks, kakuroClueCells, kakuroPersonSolve, kakuroSolutions, layoutPuzzle, leaningFill, levelLayoutWhite, solverOf, usedAround } from "./kakuro.server";
import { kakuroRuns } from "./kakuro";
import { KAKURO_REV_SUPPLY, KAKURO_SUPPLY_LEVELS, type KakuroSupplyLevel } from "./kakuroSupply";
import { kakuroSets } from "./numberRedesign";
import { seededRng, type SeededRng } from "./seededRng";
import type { KakuroPuzzleData, KakuroSupply } from "./types";

const CLIMB = 40;
/** Fills tried on one layout. */
const FILLS = 6;

/** The share of the runs only one set of digits can make. */
export function kakuroForcedShare(puzzle: Pick<KakuroPuzzleData, "size" | "white" | "clues">): number {
  const runs = kakuroRuns(puzzle);
  return runs.filter((r) => kakuroSets(r.sum, r.cells.length).length === 1).length / runs.length;
}

function layout(rng: SeededRng, l: KakuroSupplyLevel): number[] {
  const interior: number[] = [];
  for (let r = 1; r < l.rows; r++) for (let c = 1; c < l.size; c++) interior.push(r * l.size + c);
  for (;;) {
    const blacks = interior.length - rng.int(l.whiteMin, l.whiteMax);
    const white = levelLayoutWhite(l.size, new Set(rng.shuffle(interior).slice(0, blacks)), l.whiteMin, l.whiteMax, l.rows);
    if (white && kakuroBlocks(l.size, white) <= l.maxBlocks) return white;
  }
}

const matches = (counts: readonly number[], supply: readonly KakuroSupply[]) => supply.every((s) => counts[s.digit] === s.copies);

/** Every supply of the level's shape that leaves exactly one of these answers, each digit needed for it. */
function supplies(all: readonly (readonly number[])[], white: readonly number[], shape: KakuroSupplyLevel["supply"]): { supply: KakuroSupply[]; answer: readonly number[] }[] {
  const counts = all.map((v) => {
    const n = new Array<number>(10).fill(0);
    for (const c of white) n[v[c]!]!++;
    return n;
  });
  const out: { supply: KakuroSupply[]; answer: readonly number[] }[] = [];
  const walk = (i: number, picked: KakuroSupply[]): void => {
    if (i === shape.length) {
      const hit = counts.flatMap((n, k) => (matches(n, picked) ? [k] : []));
      if (hit.length !== 1) return;
      if (picked.length > 1 && picked.some((x) => counts.filter((n) => matches(n, picked.filter((y) => y !== x))).length < 2)) return;
      out.push({ supply: [...picked].sort((a, b) => a.digit - b.digit), answer: all[hit[0]!]! });
      return;
    }
    const [lo, hi] = shape[i]!;
    for (let digit = 1; digit <= 9; digit++) {
      if (picked.some((x) => x.digit === digit)) continue;
      // Two entries of the same shape are taken in digit order, so a pair comes up once.
      const before = i > 0 && shape[i - 1]![0] === lo && shape[i - 1]![1] === hi ? picked[i - 1]!.digit : 0;
      if (digit <= before) continue;
      for (let copies = lo; copies <= hi; copies++) walk(i + 1, [...picked, { digit, copies }]);
    }
  };
  walk(0, []);
  return out;
}

export function generateKakuroSupply(seed: number, level: Level): KakuroPuzzleData {
  const l = KAKURO_SUPPLY_LEVELS[level];
  const { size } = l;
  const rng = seededRng((seed ^ 0x6b737570) >>> 0);
  let white: number[] = [];
  for (let attempt = 0; attempt < 20_000; attempt++) {
    if (attempt % FILLS === 0) white = layout(rng, l);
    const s = solverOf(layoutPuzzle(size, white));
    const values = leaningFill(rng, s, size);
    if (!values) continue;
    for (let step = 0; step < CLIMB; step++) {
      const board = { size, white, clues: kakuroClueCells(size, white, values) };
      const all = kakuroSolutions(board, l.most);
      if (all && all.length > 1 && kakuroForcedShare(board) <= l.forcedMax) {
        for (const pick of rng.shuffle(supplies(all, white, l.supply)).slice(0, 6)) {
          const person = kakuroPersonSolve({ ...board, supply: pick.supply });
          if (!person.solved) continue;
          const passes = Math.max(...white.map((c) => person.round[c]!));
          if (passes < l.passes[0] || passes > l.passes[1]) continue;
          return {
            type: "kakuro",
            kakuroRev: KAKURO_REV_SUPPLY,
            size,
            white: [...white],
            clues: board.clues,
            supply: pick.supply,
            grade: passes,
            solution: pick.answer.map((v, c) => (white.includes(c) ? v : 0)),
            ...(l.rows < size ? { rows: l.rows } : {}),
            ...(l.plainSets ? { plainSets: true } : {}),
            speedFullByS: l.fullByS,
          };
        }
      }
      // One digit changed: where the first two answers differ when there are too many, else anywhere.
      const cells = all && all.length > 1 ? white.filter((c) => all[0]![c] !== all[1]![c]) : white;
      const cell = cells[rng.below(cells.length)]!;
      const used = usedAround(s, values, cell);
      const options = [1, 2, 3, 4, 5, 6, 7, 8, 9].filter((d) => d !== values[cell] && !(used & (1 << d)));
      if (options.length) values[cell] = options[rng.below(options.length)]!;
    }
  }
  throw new Error("Kakuro: no grid found");
}
