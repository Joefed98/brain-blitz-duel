/**
 * Shikaku's harder boards (shikakuRev 1): the classic rules, graded by how a person must reason. A board is kept only when
 * it has exactly one answer, a person-style solver reaches it without guessing, and its starting moves, choices and depth sit
 * in the level's band. A deal may show a stored board mirrored, which changes nothing about it. Server only.
 */
import { personEntrySeconds, PERSON_TRIAL_S, solveLikePerson } from "../logicHuman.server";
import { pick, randInt, random } from "../random";
import { countShikakuSolutions, rectArea, rectCells, rectHas, rectsOverlap, rectValid, shikakuHeightOf, type ShikakuClue, type ShikakuRect } from "../shikaku";
import { clueCell, tryPartition } from "../shikaku.server";
import type { ShikakuPuzzleData } from "../types";
import type { LogicDec22Context } from "./deal.server";
import type { LogicDec22Level } from "./live";
import BANK from "./shikakuBank.server.json";
import PACE_BANK from "./shikakuPaceBank.server.json";
import { levelPaceLive } from "../levelPace";
import { SHIKAKU_LEVELS, SHIKAKU_PACE_LEVELS, SHIKAKU_REV_DEEPER, SHIKAKU_WIDE } from "./shikakuRules";

/** A bank entry: each answer rectangle as [top, left, bottom, right, its number's square]. */
export interface ShikakuEntry {
  b: [number, number, number, number, number][];
}
const SHIKAKU_BANK = BANK as unknown as Record<LogicDec22Level, ShikakuEntry[]>;
/** The level pace's own boards (scripts/logic-dec22-bank.ts shikakuPace); a level without any keeps the bank above. */
const PACE: Partial<Record<LogicDec22Level, ShikakuEntry[]>> = PACE_BANK as unknown as Partial<Record<LogicDec22Level, ShikakuEntry[]>>;
const bankOf = (level: LogicDec22Level) => (levelPaceLive() && PACE[level]?.length ? PACE[level]! : SHIKAKU_BANK[level]);
const levels = () => (levelPaceLive() ? SHIKAKU_PACE_LEVELS : SHIKAKU_LEVELS);

export function shikakuPuzzle(level: LogicDec22Level, entry: ShikakuEntry, flipRows = false, flipCols = false): ShikakuPuzzleData {
  const set = levels()[level];
  const [h, w] = [set.height, SHIKAKU_WIDE];
  const boxes = entry.b.map(([r0, c0, r1, c1, cell]) => {
    const row = Math.floor(cell / w);
    const col = cell % w;
    const rect = { r0: flipRows ? h - 1 - r1 : r0, c0: flipCols ? w - 1 - c1 : c0, r1: flipRows ? h - 1 - r0 : r1, c1: flipCols ? w - 1 - c0 : c1 };
    return { rect, clue: { cell: (flipRows ? h - 1 - row : row) * w + (flipCols ? w - 1 - col : col), n: rectArea(rect) } };
  });
  return {
    type: "shikaku",
    shikakuRev: SHIKAKU_REV_DEEPER,
    size: w,
    height: h,
    clues: boxes.map((b) => b.clue).sort((a, b) => a.cell - b.cell),
    solution: boxes.map((b) => b.rect),
    timeLimitMs: set.timeLimitMs,
    fullByS: set.fullByS,
  };
}

export function dealShikaku(base: Record<string, unknown>, context: LogicDec22Context): Record<string, unknown> {
  const { clues: _c, solution: _s, height: _h, timeLimitMs: _t, ...stamps } = base;
  const pool = bankOf(context.level);
  const at = context.pick(pool.length * 4);
  return { ...stamps, ...shikakuPuzzle(context.level, pool[at >> 2]!, (at & 1) > 0, (at & 2) > 0) };
}

/** Every rectangle that fits each number on the empty board. */
export function shikakuOptions(p: ShikakuPuzzleData): ShikakuRect[][] {
  const w = p.size;
  const h = shikakuHeightOf(p);
  return p.clues.map((clue: ShikakuClue) => {
    const out: ShikakuRect[] = [];
    const r = Math.floor(clue.cell / w);
    const c = clue.cell % w;
    for (let rh = 1; rh <= clue.n; rh++) {
      if (clue.n % rh) continue;
      const rw = clue.n / rh;
      for (let r0 = Math.max(0, r - rh + 1); r0 <= r && r0 + rh <= h; r0++)
        for (let c0 = Math.max(0, c - rw + 1); c0 <= c && c0 + rw <= w; c0++) {
          const rect = { r0, c0, r1: r0 + rh - 1, c1: c0 + rw - 1 };
          if (rectValid(rect, p.clues, w)) out.push(rect);
        }
    }
    return out;
  });
}

/**
 * How deep the deduction runs: the waves needed when each wave uses only what the last one settled (squares every fit of a
 * number covers; squares only one number can reach). Where that stops, a wave rules out every rectangle that would leave
 * another number no room. Null when even that stops.
 */
export function shikakuWaves(p: ShikakuPuzzleData): number | null {
  const w = p.size;
  const cells = w * shikakuHeightOf(p);
  const size = (s: ShikakuRect[][]) => s.reduce((n, list) => n + list.length, 0);
  const wave = (s: ShikakuRect[][]): ShikakuRect[][] => {
    const sure = s.map((list) =>
      list.reduce<ShikakuRect>((a, b) => ({ r0: Math.max(a.r0, b.r0), c0: Math.max(a.c0, b.c0), r1: Math.min(a.r1, b.r1), c1: Math.min(a.c1, b.c1) }), { r0: 0, c0: 0, r1: 99, c1: 99 }),
    );
    const by = new Array<number>(cells).fill(-1);
    s.forEach((list, i) => {
      for (const rect of list) for (const cell of rectCells(rect, w)) by[cell] = by[cell] === -1 || by[cell] === i ? i : -2;
    });
    if (by.includes(-1)) return s.map(() => []);
    const mine: number[][] = s.map(() => []);
    by.forEach((i, cell) => i >= 0 && mine[i]!.push(cell));
    return s.map((list, i) =>
      list.filter((rect) => mine[i]!.every((cell) => rectHas(rect, cell, w)) && !sure.some((box, j) => j !== i && box.r0 <= box.r1 && box.c0 <= box.c1 && rectsOverlap(rect, box))),
    );
  };
  const settle = (s: ShikakuRect[][]): boolean => {
    for (;;) {
      const next = wave(s);
      if (next.some((list) => !list.length)) return false;
      if (size(next) === size(s)) return true;
      s = next;
    }
  };
  let state = shikakuOptions(p);
  for (let waves = 1; waves < 200; waves++) {
    if (size(state) === state.length) return waves;
    let next = wave(state);
    if (size(next) === size(state)) next = state.map((list, i) => (list.length < 2 ? list : list.filter((rect) => settle(state.map((l, j) => (j === i ? [rect] : l))))));
    if (size(next) === size(state) || next.some((list) => !list.length)) return null;
    state = next;
  }
  return null;
}

/** One try at a level's board under the caller's seeded randomness. */
export function tryShikaku(name: LogicDec22Level): ShikakuEntry | null {
  const level = levels()[name];
  const within = (n: number, [lo, hi]: readonly [number, number]) => n >= lo && n <= hi;
  // The largest rectangle and where numbers sit vary from board to board, so layouts don't repeat a pattern.
  const rects = tryPartition(level.height, randInt(Math.max(8, level.maxArea - 6), level.maxArea));
  if (!rects || !within(rects.length, level.rects)) return null;
  const anywhere = random();
  const entry: ShikakuEntry = { b: rects.map((r) => [r.r0, r.c0, r.r1, r.c1, random() < anywhere ? pick(rectCells(r)) : clueCell(r)]) };
  const p = shikakuPuzzle(name, entry);
  const fits = shikakuOptions(p).map((list) => list.length);
  if (!within(fits.filter((n) => n === 1).length, level.openings)) return null;
  if (!within(fits.reduce((a, b) => a + b, 0) / fits.length, level.options)) return null;
  const waves = shikakuWaves(p);
  if (waves === null || !within(waves, level.waves)) return null;
  const person = solveLikePerson(p);
  if (!person.solved || !within(person.eliminations, level.person)) return null;
  if (personEntrySeconds(p) + person.eliminations * PERSON_TRIAL_S > level.fullByS) return null;
  return countShikakuSolutions(p.clues, 2, p.size, level.height) === 1 ? entry : null;
}
