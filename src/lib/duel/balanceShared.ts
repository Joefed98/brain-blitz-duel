/**
 * Counterweight's agreed gameplay (docs/gameplay/games/balance.md, 22 Dec 2026), `balanceRev` 6: a group of scales
 * shares one tray, and only one way of sharing the weights out balances them all. Shared by phone and server, pure; the
 * deals are balanceShared.server.ts.
 *
 * The answer is the round's own log, joined by ",": "w:b:p" hangs or moves tray weight `w` to notch `p` of scale `b` of
 * the group being played, "w" alone puts it back on the tray. The server replays it, so the hangs are its own count. A
 * group is confirmed the moment every one of its scales is level with every weight hung, and the next group starts. On
 * Expert one weight has to stay on the tray, so the last one can't be hung.
 */
import type { Level } from "../levels/levels";
import { balanceTorque, pegIsLeft, pegDistance, scalePegs, type Placement } from "./balance";
import { stripTimeline } from "./standard/timeline";
import type { BalanceGroup, BalancePuzzleData, BalanceScale } from "./types";

export const BALANCE_REV_SHARED = 6;

/* ---- Trial numbers (Joe's tuning) ---- */
export const BALANCE_SHARED_SPEED = 30;
export const BALANCE_SHARED_PAR = 20;
/** Unfinished: the share of scales level pays up to this, and being early with them up to this more. */
export const BALANCE_SHARED_SHARE = 120;
export const BALANCE_SHARED_EARLY = 10;
/** Hangs a group allows beyond its tray's weights. */
export const BALANCE_SHARED_SPARE_HANGS = 8;

export interface BalanceSharedLevel {
  /** The round's clock and its "full speed by" time, in seconds. */
  clockS: number;
  fullByS: number;
  groups: number;
  scales: number;
  pegs: 6 | 8 | 10;
  /** Weights on a group's tray, all different (1–9). */
  tray: number;
  /** One weight has to stay on the tray, so the last one can never be hung. */
  spare?: boolean;
  /** No numbers for the turning force: only the tilt and the bars. */
  hide?: boolean;
  /** Grey weights on a scale, fewest and most. */
  fixed: readonly [number, number];
  /** How far out the weights of the balanced sharing hang (the furthest of this many draws). */
  lean: number;
  /** The fewest weights a scale of the one balanced sharing holds. */
  least: number;
  /** Dead ends a person-like player meets before the right sharing (balanceShared.server.ts), fewest and most. */
  deadEnds: readonly [number, number];
}

export const BALANCE_SHARED_LEVELS: Record<Level, BalanceSharedLevel> = {
  easy: { clockS: 90, fullByS: 60, groups: 1, scales: 2, pegs: 6, tray: 4, fixed: [1, 1], lean: 2, least: 1, deadEnds: [0, 2] },
  normal: { clockS: 90, fullByS: 60, groups: 2, scales: 2, pegs: 8, tray: 5, fixed: [1, 2], lean: 2, least: 2, deadEnds: [1, 2] },
  hard: { clockS: 120, fullByS: 75, groups: 1, scales: 3, pegs: 10, tray: 7, fixed: [2, 3], lean: 7, least: 2, deadEnds: [4, 8] },
  expert: { clockS: 120, fullByS: 86, groups: 1, scales: 3, pegs: 10, tray: 8, spare: true, hide: true, fixed: [3, 4], lean: 9, least: 2, deadEnds: [5, 14] },
};

export type BalanceSharedPuzzle = BalancePuzzleData & { groups: BalanceGroup[] };

export function balanceSharedDealt(puzzle: { type?: string; balanceRev?: number; groups?: unknown } | null | undefined): puzzle is BalanceSharedPuzzle {
  return puzzle?.type === "balance" && (puzzle.balanceRev ?? 0) >= BALANCE_REV_SHARED && Array.isArray(puzzle.groups);
}

/** Where a tray weight hangs, or null on the tray. */
export type Spot = { scale: number; peg: number } | null;

/** The weights a group needs hung: all of them, or all but the one spare. */
export function balanceGroupPar(group: BalanceGroup): number {
  return group.tray.length - (group.spare ? 1 : 0);
}

/** Weights the group still needs hung. */
export function balanceNeedsHung(group: BalanceGroup, spots: readonly Spot[]): number {
  return balanceGroupPar(group) - spots.filter(Boolean).length;
}

export function balanceSharedPar(puzzle: BalanceSharedPuzzle): number {
  return puzzle.groups.reduce((sum, g) => sum + balanceGroupPar(g), 0);
}

/** The scales of group `g`, in the puzzle's one list. */
export function balanceGroupScales(puzzle: BalanceSharedPuzzle, g: number): BalanceScale[] {
  const from = puzzle.groups.slice(0, g).reduce((n, x) => n + x.scales, 0);
  return puzzle.scales.slice(from, from + (puzzle.groups[g]?.scales ?? 0));
}

/** One scale of a group with the weights hung on it, in the shape the board and the torque sums take. */
export function balanceSharedBeam(scale: BalanceScale, tray: readonly number[], spots: readonly Spot[], index: number): { scale: BalanceScale; placement: Placement } {
  return { scale: { ...scale, tray: [...tray] }, placement: spots.map((s) => (s?.scale === index ? s.peg : null)) };
}

export function balanceSharedForces(scale: BalanceScale, tray: readonly number[], spots: readonly Spot[], index: number): { left: number; right: number } {
  const beam = balanceSharedBeam(scale, tray, spots, index);
  return balanceTorque(beam.scale, beam.placement);
}

export interface BalanceSharedRun {
  /** Groups confirmed. */
  secured: number;
  /** Where every weight of every group hangs, and each group's hangs. */
  spots: Spot[][];
  hangs: number[];
  /** Each group's scales standing level now. */
  level: boolean[][];
}

/** What a hang or a move costs: nothing along the same scale, one hang from the tray or from another scale. */
export function balanceSharedCost(from: Spot, scale: number): 0 | 1 {
  return from?.scale === scale ? 0 : 1;
}

/** Whether weight `w` may go to a notch: the notch is free, and a hang is left if it costs one. */
export function balanceSharedAllows(group: BalanceGroup, scales: readonly BalanceScale[], spots: readonly Spot[], hangs: number, w: number, scale: number, peg: number): boolean {
  const beam = scales[scale];
  if (!beam || !(w >= 0 && w < group.tray.length) || !(peg >= 0 && peg < scalePegs(beam))) return false;
  if (beam.fixed.some((f) => f.peg === peg) || spots.some((s) => s?.scale === scale && s.peg === peg)) return false;
  if (balanceSharedCost(spots[w] ?? null, scale) === 0) return true;
  if (!spots[w] && balanceNeedsHung(group, spots) <= 0) return false;
  return hangs < group.limit;
}

function levels(group: BalanceGroup, scales: readonly BalanceScale[], spots: readonly Spot[]): boolean[] {
  return scales.map((s, i) => {
    const t = balanceSharedForces(s, group.tray, spots, i);
    return t.left === t.right;
  });
}

/** Replays a round's log. Anything that isn't a legal move is passed over. */
export function replayBalanceShared(puzzle: BalanceSharedPuzzle, log: string): BalanceSharedRun {
  const sets = puzzle.groups.map((_, g) => balanceGroupScales(puzzle, g));
  const run: BalanceSharedRun = {
    secured: 0,
    spots: puzzle.groups.map((g) => g.tray.map(() => null)),
    hangs: puzzle.groups.map(() => 0),
    level: puzzle.groups.map((g, i) => levels(g, sets[i]!, g.tray.map(() => null))),
  };
  for (const event of stripTimeline(log).split(",")) {
    const g = run.secured;
    const group = puzzle.groups[g];
    if (!group) break;
    const m = /^(\d{1,2})(?::(\d{1,2}):(\d{1,2}))?$/.exec(event);
    if (!m) continue;
    const w = Number(m[1]);
    const spots = run.spots[g]!;
    if (w >= group.tray.length) continue;
    if (m[2] === undefined) spots[w] = null;
    else {
      const scale = Number(m[2]);
      const peg = Number(m[3]);
      if (!balanceSharedAllows(group, sets[g]!, spots, run.hangs[g]!, w, scale, peg)) continue;
      run.hangs[g]! += balanceSharedCost(spots[w]!, scale);
      spots[w] = { scale, peg };
    }
    run.level[g] = levels(group, sets[g]!, spots);
    if (run.level[g]!.every(Boolean) && balanceNeedsHung(group, spots) === 0) run.secured++;
  }
  return run;
}

/** Scales standing level, over every group. */
export function balanceSharedLevel(run: BalanceSharedRun): number {
  return run.level.reduce((n, g) => n + g.filter(Boolean).length, 0);
}

/** A stored solution (one number a weight: scale × 16 + notch, −1 the spare). */
export const balanceSpotCode = (spot: Spot): number => (spot ? spot.scale * 16 + spot.peg : -1);
export const balanceSpotOf = (code: number): Spot => (code < 0 ? null : { scale: Math.floor(code / 16), peg: code % 16 });

/** The log that hangs a stored solution straight up, group after group. */
export function balanceSharedSolution(puzzle: BalanceSharedPuzzle): string[] {
  return (puzzle.solutions ?? []).flatMap((codes) => codes.flatMap((code, w) => (code < 0 ? [] : [`${w}:${Math.floor(code / 16)}:${code % 16}`])));
}

/** A notch's turning force for a weight: right is positive. */
export const balanceTurn = (peg: number, pegs: number): number => (pegIsLeft(peg, pegs) ? -1 : 1) * pegDistance(peg, pegs);
