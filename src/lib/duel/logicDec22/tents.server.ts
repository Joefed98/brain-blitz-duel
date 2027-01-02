/**
 * Tents and Trees with a way to the gate (tentsRev 1): the boards and their proof. A field is kept only when it has exactly
 * one layout with the gate rule and more than one without it, a person-style solver finishes it inside the clock using the
 * gate as often as the level asks, and its opening clues place a tent at once. Server only.
 */
import { random, randInt, shuffled } from "../random";
import { personEntrySeconds, PERSON_TRIAL_S, solveTentsCamp } from "../logicHuman.server";
import { countTentSolutions, lineCounts, orthNeighbours, tentsAllReach, tentsMatchTrees, tentsOpenGround, tentsTouch, TENTS_SIZE, type TentsGate } from "../tents";
import type { TentsPuzzleData } from "../types";
import BANK from "./tentsBank.server.json";
import PACE_BANK from "./tentsPaceBank.server.json";
import { levelPaceLive } from "../levelPace";
import type { LogicDec22Context } from "./deal.server";
import type { LogicDec22Level } from "./live";
import { TENTS_CAMP_LEVELS, TENTS_PACE_LEVELS, TENTS_REV_CAMP, type TentsCampLevel } from "./tentsRules";

/** A bank entry: trees, tents, row and column counts, gates and hedges. */
export interface TentsCampEntry {
  t: number[];
  s: number[];
  r: number[];
  c: number[];
  g: [number, string][];
  h: [number, number][];
}

export const TENTS_CAMP_BANK = BANK as unknown as Record<LogicDec22Level, TentsCampEntry[]>;
/** The level pace's own boards (scripts/logic-dec22-bank.ts tentsPace); a level without any keeps the bank above. */
const PACE: Partial<Record<LogicDec22Level, TentsCampEntry[]>> = PACE_BANK as unknown as Partial<Record<LogicDec22Level, TentsCampEntry[]>>;
const bankOf = (level: LogicDec22Level) => (levelPaceLive() && PACE[level]?.length ? PACE[level]! : TENTS_CAMP_BANK[level]);
const levels = () => (levelPaceLive() ? TENTS_PACE_LEVELS : TENTS_CAMP_LEVELS);

export function tentsCampPuzzle(level: LogicDec22Level, e: TentsCampEntry): TentsPuzzleData {
  const set = levels()[level];
  return {
    type: "tents",
    tentsRev: TENTS_REV_CAMP,
    size: TENTS_SIZE,
    height: set.height,
    trees: [...e.t],
    rowCounts: [...e.r],
    colCounts: [...e.c],
    gates: e.g.map(([cell, side]) => ({ cell, side: side as TentsGate["side"] })),
    ...(e.h.length ? { hedges: e.h.map(([a, b]) => [a, b] as [number, number]) } : {}),
    solution: [...e.s],
    timeLimitMs: set.timeLimitMs,
    fullByS: set.fullByS,
  };
}

export function dealTentsCamp(base: Record<string, unknown>, context: LogicDec22Context): Record<string, unknown> {
  const { trees: _t, rowCounts: _r, colCounts: _c, solution: _s, height: _h, timeLimitMs: _l, ...stamps } = base;
  const pool = bankOf(context.level);
  return { ...stamps, ...tentsCampPuzzle(context.level, pool[context.pick(pool.length)]!) };
}

/** Trees and tents at random; a tree beside a pocket of trees is favoured, so some squares can be sealed in. */
function layout(height: number, pairs: number): { trees: number[]; tents: number[] } | null {
  const size = TENTS_SIZE;
  const trees = new Set<number>();
  const tents: number[] = [];
  for (const tent of shuffled([...Array(size * height).keys()])) {
    if (tents.length >= pairs) break;
    if (trees.has(tent) || tents.some((o) => o === tent || tentsTouch(o, tent, size))) continue;
    const options = orthNeighbours(tent, size, height).filter((c) => !trees.has(c) && !tents.includes(c));
    if (!options.length) continue;
    // How shut in a tree would leave the squares round it: the more trees and edges near, the better.
    const shut = (c: number) => orthNeighbours(c, size, height).reduce((n, k) => n + (4 - orthNeighbours(k, size, height).length) + orthNeighbours(k, size, height).filter((m) => trees.has(m)).length, 0);
    const best = random() < 0.75 ? options.reduce((a, b) => (shut(b) > shut(a) ? b : a)) : options[randInt(0, options.length - 1)]!;
    tents.push(tent);
    trees.add(best);
  }
  return tents.length === pairs ? { trees: [...trees].sort((a, b) => a - b), tents } : null;
}

function borderGates(height: number): TentsGate[] {
  const size = TENTS_SIZE;
  const out: TentsGate[] = [];
  for (let c = 0; c < size; c++) out.push({ cell: c, side: "n" }, { cell: (height - 1) * size + c, side: "s" });
  for (let r = 0; r < height; r++) out.push({ cell: r * size, side: "w" }, { cell: r * size + size - 1, side: "e" });
  return out;
}

/** Whether `p` passes the level's proof. */
export function provesTentsCamp(level: TentsCampLevel, p: TentsPuzzleData): boolean {
  if (countTentSolutions(p, 2) !== 1) return false;
  const { gates: _g, hedges: _h, ...without } = p;
  if (countTentSolutions(without, 2) < 2) return false;
  const person = solveTentsCamp(p);
  if (!person.solved || person.access < level.access || person.opening < 1) return false;
  // The gate rule must do more than keep a gate's own square clear, and it never lives in the corners alone.
  const size = p.size;
  const height = p.height ?? size;
  const corner = (c: number) => (c % size === 0 || c % size === size - 1) && (c < size || c >= size * (height - 1));
  const real = person.accessCells.filter((c) => !p.gates!.some((g) => g.cell === c));
  if (!real.length || real.every(corner)) return false;
  const trials = person.eliminations + person.access;
  if (trials < level.person[0] || trials > level.person[1]) return false;
  // Clean and inside the full-speed time at a person's pace.
  return personEntrySeconds(p) + trials * PERSON_TRIAL_S <= level.fullByS;
}

/** One try at a level's field under the caller's seeded randomness. */
export function tryTentsCamp(name: LogicDec22Level): TentsCampEntry | null {
  const level = levels()[name];
  const size = TENTS_SIZE;
  const { height } = level;
  const made = layout(height, randInt(level.pairs[0], level.pairs[1]));
  if (!made) return null;
  const { trees, tents } = made;
  if (!tentsMatchTrees(trees, tents, size, height)) return null;
  const { rows, cols } = lineCounts(tents, size, height);
  for (const line of shuffled([...Array(size + height).keys()]).slice(0, Math.round((size + height) * level.hidden))) {
    if (line < height) rows[line] = -1;
    else cols[line - height] = -1;
  }
  const board = { size, height, trees, rowCounts: rows, colCounts: cols };
  // Every layout the older rules allow: more than one, and few enough that the gate can settle it.
  const all: number[][] = [];
  countTentSolutions(board, 40, (t) => all.push([...t].sort((a, b) => a - b)));
  if (all.length < 1 + level.access || all.length >= 40) return null;
  const treeSet = new Set(trees);
  const open = borderGates(height).filter((g) => !treeSet.has(g.cell));
  for (let k = 0; k < 12; k++) {
    const gates = shuffled(open).slice(0, level.gates);
    if (level.gates > 1 && Math.abs(Math.floor(gates[0]!.cell / size) - Math.floor(gates[1]!.cell / size)) < height / 2) continue;
    let hedges: [number, number][] = [];
    if (level.hedges[1]) {
      const edges = shuffled([...Array(size * height).keys()]).flatMap((c) =>
        orthNeighbours(c, size, height).filter((n) => n > c && !treeSet.has(c) && !treeSet.has(n)).map((n) => [c, n] as [number, number]));
      hedges = shuffled(edges).slice(0, randInt(level.hedges[0], level.hedges[1])).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    }
    const camp = { ...board, gates, ...(hedges.length ? { hedges } : {}) };
    const fit = all.filter((t) => tentsAllReach(camp, t));
    if (fit.length !== 1) continue;
    const answer = fit[0]!;
    // Hard's gates serve separate parts of the field: each has tents the other cannot reach.
    if (level.gates > 1) {
      const [a, b] = gates.map((g) => tentsOpenGround({ ...camp, gates: [g] }, answer));
      if (!a!.size || !b!.size || a!.has(gates[1]!.cell)) continue;
    }
    const entry: TentsCampEntry = { t: trees, s: answer, r: rows, c: cols, g: gates.map((g) => [g.cell, g.side]), h: hedges };
    if (provesTentsCamp(level, tentsCampPuzzle(name, entry))) return entry;
  }
  return null;
}
