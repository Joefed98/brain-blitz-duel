/**
 * High Rise's run summary for the answer reveal (the Action overhaul, stage 2, 15 Nov 2026; display only).
 *
 * The stored log replayed through the real sim exactly as `replaySkylineRun` does (the same taps, the same end), noting
 * each floor as it lands: a perfect drop, a trim, a wide block (the rescue after five trims, or a scheduled one) or a
 * gold block, and where each life was lost. Nothing here grades or scores: the reveal's score is the stored one.
 */
import { checkInputLog } from "@/lib/arcade/engine";
import {
  skylineGameFor,
  skylineKindAt,
  skylineStands,
  SKYLINE_KIND_GOLD,
  SKYLINE_KIND_WIDE,
  SKYLINE_RUN_TICKS,
  type SkylineState,
} from "@/lib/arcade/skyline";
import { decodeSkylineRun } from "./skyline";

export type SkylineFloorKind = "base" | "perfect" | "trim" | "wide" | "gold";

export interface SkylineSummaryFloor {
  /** Left edge and width, fixed point (the sim's own block). */
  x: number;
  w: number;
  kind: SkylineFloorKind;
}

export interface SkylineSummary {
  /** Bottom-up; index 0 is the base. */
  floors: SkylineSummaryFloor[];
  /** Each lost life: the floor it was lost above (the tower's height then) and the block that missed. */
  losses: { floor: number; x: number; w: number }[];
  placed: number;
  perfects: number;
  bestStreak: number;
  livesLost: number;
  rescues: number;
  golds: number;
  /** skylineRev 16: pairs balanced and overhangs snapped (null before it). */
  thrown: { pairs: number; snaps: number } | null;
  /** skylineRev 15: narrow floors landed flush, and every pair's supports ([floor, left edge, width] each). */
  flush: number;
  steel: readonly number[];
  survived: boolean;
  /** The floors (indices into `floors`) of the longest run of perfect drops, or null without one. */
  bestRun: { from: number; to: number } | null;
}

/**
 * skylineRev 16: the tower as it stands at the end (a snap takes back what hung over), each storey's floor with its steel
 * beside it; a level floor (flush, balanced or paired) is a "perfect" one, a setback's new base a "wide" one.
 */
function thrownTower(state: SkylineState, level: ReadonlySet<number>): Pick<SkylineSummary, "floors" | "steel"> {
  const t = state.thr!;
  const steel: number[] = [];
  const floors = t.floors.map((f, n): SkylineSummaryFloor => {
    if (f.i > 0) for (const [x, w] of [[f.l, f.x - f.l], [f.x + f.w, f.r - f.x - f.w]] as const) if (w > 0) steel.push(n, x, w);
    return f.i < 0 ? { x: f.l, w: f.r - f.l, kind: "wide" } : { x: f.x, w: f.w, kind: n === 0 ? "base" : level.has(f.i) ? "perfect" : "trim" };
  });
  return { floors, steel };
}

export function skylineRunSummary(seed: number, raw: string, rev?: number | null, level?: string | null): SkylineSummary {
  const game = skylineGameFor(rev, level);
  const run = decodeSkylineRun(raw);
  const endTick = run.endTick && run.endTick > 0 ? Math.min(run.endTick, SKYLINE_RUN_TICKS) : 0;
  const lastTick = endTick > 0 && endTick < SKYLINE_RUN_TICKS ? endTick : SKYLINE_RUN_TICKS;
  const taps = new Set(checkInputLog(run.inputs, SKYLINE_RUN_TICKS).ticks);
  let state: SkylineState = game.init(seed);
  const floors: SkylineSummaryFloor[] = [{ ...state.blocks[0]!, kind: "base" }];
  const losses: SkylineSummary["losses"] = [];
  let runFrom = -1;
  let bestRun: SkylineSummary["bestRun"] = null;
  const levels = new Set<number>();
  for (let tick = 1; tick <= lastTick; tick++) {
    const before = state;
    state = game.step(state, taps.has(tick));
    if (state.thr) {
      const t = state.thr;
      const was = before.thr!;
      if (t.flush + t.both > was.flush + was.both) levels.add(was.fly >= 0 ? was.fly : was.i);
      // A settled pair: the floor that settled it and the one that tipped the tower.
      if (t.pairs > was.pairs) for (const f of [t.floors[t.marks.levelAt]!, t.floors.filter((q) => q.i > 0).at(-1)!]) levels.add(f.i);
    } else if (state.blocks.length > before.blocks.length) {
      const block = state.blocks[state.blocks.length - 1]!;
      const kind = skylineKindAt(before, before.placed);
      floors.push({
        x: block.x,
        w: block.w,
        kind: kind === SKYLINE_KIND_GOLD && state.perfects > before.perfects ? "gold" : state.perfects > before.perfects ? "perfect" : kind === SKYLINE_KIND_WIDE ? "wide" : "trim",
      });
      const at = floors.length - 1;
      if (state.perfects > before.perfects) {
        if (runFrom < 0) runFrom = at;
        if (!bestRun || at - runFrom > bestRun.to - bestRun.from) bestRun = { from: runFrom, to: at };
      } else runFrom = -1;
    }
    const lostNow = (state.livesLost ?? 0) > (before.livesLost ?? 0) || (state.missed && !before.missed && state.livesLost === undefined);
    if (lostNow) {
      losses.push(state.thr ? { floor: state.blocks.length, x: state.lostX!, w: state.lostW! } : { floor: state.blocks.length, x: before.x, w: before.w });
      runFrom = -1;
    }
    if (game.isOver(state)) break;
  }
  const tower = state.thr ? thrownTower(state, levels) : null;
  return {
    floors: tower?.floors ?? floors,
    thrown: state.thr ? { pairs: state.thr.pairs, snaps: state.thr.snaps } : null,
    losses,
    placed: state.placed,
    perfects: state.perfects,
    // Unstamped rounds keep no streak: the longest run counted here.
    bestStreak: state.bestStreak ?? (bestRun ? bestRun.to - bestRun.from + 1 : 0),
    livesLost: state.livesLost ?? (state.missed ? 1 : 0),
    rescues: state.rescues ?? 0,
    golds: state.golds ?? 0,
    flush: state.thr?.flush ?? state.pairs?.flush ?? 0,
    steel: tower?.steel ?? state.pairs?.steel ?? [],
    survived: skylineStands(state),
    // skylineRev 15 has no streak: no bracket.
    bestRun: state.pairs || state.thr ? null : bestRun,
  };
}
