/**
 * Roofbound's planner on flipRev 16 (offline only). It works back from the end of a course to find every face and tick from
 * which the rest can still be run clean (`caveCan`), then plays forward: at each choice it takes the crossing with the
 * widest run of ticks and presses in the middle of it. A bot or a test can start it from any landed state.
 */
import { caveGameFor, caveSurface, caveTouches, CAVE_CRUMBLE, GATE_TURNED, CV, FLIP_REV_CAVE, type CaveFields, type CaveLevel, type CaveSpan, type CaveState } from "../src/lib/arcade/flipCave";
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";

type Course = Pick<CaveFields, "gates" | "patches">;
const CR = CV.crumble + 1;
export interface CavePlan {
  /** The course it was made for (flipRev 17: turned where its golds turn it). */
  course: Course;
  /** Can the rest be run clean, landed on `w` at the end of tick `t` with `c` ticks on crumbling rock? */
  can(t: number, w: number, c: number): boolean;
  /** Would a crossing to `to` launched on tick `t` from there leave the rest clean? */
  go(t: number, w: number, c: number, to: number): boolean;
}
export const caveInput = (from: number, to: number): number => {
  const d = (to - from + 4) % 4;
  return d === 2 ? 0 : d === 1 ? 1 : -1;
};

/**
 * flipRev 17: the course as it stands for a run that takes the golds in `golds`: a taken gold has turned the gate tied to
 * it, and one left alone is kept clear of (touching it would turn the next gate). flipRev 16's course is itself.
 */
export function turnedCourse(course: Course, golds: (gate: number) => boolean): Course {
  if (!course.gates.some((g) => g.turned || g.kind === GATE_TURNED)) return course;
  return {
    patches: course.patches,
    gates: course.gates.map((g, i) => {
      if (g.turned && golds(i - 1)) return golds(i) ? g.turned : { ...g.turned, gold: null };
      return course.gates[i + 1]?.turned && g.gold && !golds(i) ? { ...g, gold: null, haz: [...g.haz, g.gold] } : g;
    }),
  };
}
/** Everything that can still be won, with the gold landings of the gates in `golds` (all of them by default). */
export function cavePlan(dealt: Course, golds: (gate: number) => boolean = () => true): CavePlan {
  const course = turnedCourse(dealt, golds);
  const end = course.gates[course.gates.length - 1]!.until;
  const N = end + 1;
  const bad = [0, 1, 2, 3].map(() => new Uint8Array(N + 64));
  const surf = [0, 1, 2, 3].map(() => new Uint8Array(N + 64));
  /** On a gold landing's middle tick he must be touching its face. */
  const must = new Int8Array(N + 64).fill(-1);
  const mark = (into: Uint8Array[], h: CaveSpan, v: number) => {
    for (let t = h.a; t < h.b; t++) if (!into[h.w]![t]) into[h.w]![t] = v;
  };
  course.gates.forEach((g, i) => {
    for (const h of g.haz) mark(bad, h, 1);
    if (g.gold && golds(i)) must[(g.gold.a + g.gold.b) >> 1] = g.gold.w;
  });
  for (const p of course.patches) mark(surf, p, p.k);
  /** One tick touching `w` (-1: none): the crumbling count after it, or -1 for a crash. */
  const touch = (t: number, w: number, c: number): number => {
    if (t >= end) return 0;
    if (must[t]! >= 0 && must[t] !== w) return -1;
    if (w < 0) return 0;
    if (bad[w]![t]) return -1;
    if (surf[w]![t] !== CAVE_CRUMBLE) return 0;
    return c + 1 > CV.crumble ? -1 : c + 1;
  };
  const V = Array.from({ length: 4 }, () => new Uint8Array((N + 1) * CR));
  const can = (t: number, w: number, c: number): boolean => t >= end - 1 || V[w]![t * CR + c] === 1;
  const go = (t: number, w: number, c: number, to: number): boolean => {
    const k = surf[w]![t]!;
    const dur = CV.flight[k]!;
    let cr = c;
    for (let left = dur - 1; left >= 0; left--) {
      const at = t + dur - 1 - left;
      cr = touch(at, caveTouches(w, to, left, dur, CV.touch[k]!), cr);
      if (cr < 0) return false;
    }
    return can(t + dur - 1, to, cr);
  };
  for (let t = end - 2; t >= 0; t--)
    for (let w = 0; w < 4; w++) {
      const most = surf[w]![t] === CAVE_CRUMBLE ? CV.crumble : 0;
      for (let c = 0; c <= most; c++) {
        const stay = touch(t + 1, w, c);
        let ok = stay >= 0 && can(t + 1, w, stay);
        for (let to = 0; !ok && to < 4; to++) if (to !== w) ok = go(t + 1, w, c, to);
        if (ok) V[w]![t * CR + c] = 1;
      }
    }
  return { course, can, go };
}

export interface CaveChoice {
  t: number;
  to: number;
  /** Ticks in a row this crossing can start on. */
  room: number;
}
/** Every run of ticks on which he can leave face `w` for another, up to the last tick he can stay on it. */
export function caveRuns(course: Course, plan: CavePlan, t0: number, w: number, c0: number): { from: number; to: number; room: number; crumb: number[] }[] {
  const end = course.gates[course.gates.length - 1]!.until;
  const out: { from: number; to: number; room: number; crumb: number[] }[] = [];
  const open: (null | { from: number; to: number; room: number; crumb: number[] })[] = [null, null, null, null];
  let c = c0;
  for (let t = t0 + 1; t <= end; t++) {
    for (let to = 0; to < 4; to++) {
      if (to !== w && plan.go(t, w, c, to)) {
        const run = (open[to] ??= { from: t, to, room: 0, crumb: [] });
        run.room += 1;
        run.crumb.push(c);
      } else if (open[to]) {
        out.push(open[to]!);
        open[to] = null;
      }
    }
    // Staying one more tick.
    c = caveSurface(course.patches, w, t) === CAVE_CRUMBLE ? c + 1 : 0;
    if (c > CV.crumble || !plan.can(t, w, c) || course.gates.some((g) => t >= g.at && t < g.until && g.haz.some((h) => h.w === w && t >= h.a && t < h.b))) break;
    if (t === end) return [];
  }
  for (const run of open) if (run) out.push(run);
  return out;
}
/**
 * The next crossing from a landed state, or null when he can stay to the end. Each crossing is tried at a few places in its
 * run of ticks and judged by the smaller of its own room and the room it leaves the crossing after it.
 */
export function caveNext(course: Course, plan: CavePlan, t0: number, w: number, c0: number): CaveChoice | null {
  let best: CaveChoice | null = null;
  let top = -1;
  for (const run of caveRuns(course, plan, t0, w, c0)) {
    for (const [n, d] of [[1, 2], [1, 3], [2, 3], [1, 5], [4, 5]] as const) {
      const i = Math.trunc(((run.room - 1) * n) / d);
      const t = run.from + i;
      const room = 2 * Math.min(i, run.room - 1 - i) + 1;
      if (Math.min(room, 40) <= top) continue;
      const dur = CV.flight[caveSurface(course.patches, w, t)]!;
      const land = t + dur - 1;
      const after = caveRuns(course, plan, land, run.to, caveSurface(course.patches, run.to, land) === CAVE_CRUMBLE ? 4 : 0);
      const next = after.length ? Math.max(...after.map((r) => r.room)) : 40;
      const value = Math.min(room, next, 40);
      if (value > top) {
        top = value;
        best = { t, to: run.to, room };
      }
    }
  }
  return best;
}

/** A whole clean run with every gold landing asked for: its inputs and its tightest crossing, or null if there is none. */
export function caveSolve(seed: number, level: CaveLevel, golds: (gate: number) => boolean = () => true, rev = FLIP_REV_CAVE): { events: ArcadeInputEvent[]; least: number; rooms: number[] } | null {
  const g = caveGameFor(level, rev);
  let s = g.init(seed) as CaveState;
  const plan = cavePlan(s.cave, golds);
  const events: ArcadeInputEvent[] = [];
  const rooms: number[] = [];
  if (!plan.can(0, 0, 0)) return null;
  while (!s.ended) {
    const next = s.flipT === 0 ? caveNext(plan.course, plan, s.tick, s.side, s.cave.crumb) : null;
    if (!next) {
      s = g.step(s, null) as CaveState;
      continue;
    }
    while (s.tick < next.t - 1) s = g.step(s, null) as CaveState;
    const e = { t: next.t, k: 0, a: caveInput(s.side, next.to), b: 0, c: 0, d: 0 };
    events.push(e);
    rooms.push(next.room);
    s = g.step(s, e) as CaveState;
  }
  return { events, least: Math.min(...rooms), rooms };
}
