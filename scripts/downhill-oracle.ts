/**
 * Downhill's oracle and its planner (downhillRev 1; docs/arcade-standard/downhill.md).
 *
 * The planner is a receding-horizon skier: every couple of ticks it tries a fan of leans, holds each for a few ticks
 * and then follows a pursuit line (aim at the next objective's place, a gate's centre bent toward the gate after it or
 * a gold flag, at the sideways speed that reaches it in the ticks left), rolling the real sim forward (downhillStep)
 * past the next two objectives, and keeps the lean whose rollout passes the most gates, takes the most gold, clips no
 * pole and keeps the most speed. Its inputs are what a phone sends: a lean (kind 7) only on ticks where it changes.
 *
 * The pole push and the tuck (#724): on flat skis it pushes on the ring's meeting (a full push), in its rollouts too,
 * unless it changes the lean on that tick; and at each plan it also tries tucking on the lean it holds for a while
 * (`TUCK_HOLDS`) and tucks when that rollout is worth at least the best standing one.
 *
 * What it sees (Dec 2026, the chase camera): the oracle and the bots see only what the camera shows (downhillView.ts
 * `downhillSees`, the same picture the phone draws), remembering each objective once it has been on screen; with
 * DH_SEE_ALL=1 they see the whole course, as before, for the comparison in the doc.
 *
 * The oracle (`downhillOracleRun`) plays as well as it can on what it sees; downhill-deal.ts keeps only
 * seeds on which its log, encoded as the phone encodes it, scores exactly 200 through the server replay. The skill-band
 * bots (scripts/downhill-bots.ts) use the same pursuit line with a Human's limits.
 *
 *   bun scripts/downhill-oracle.ts [--level=hard] [seed…]
 *
 * Script-only: floats and Math are fine here; the result is an input log the sim replays.
 */
import { recordInput, type ArcadeInputEvent } from "../src/lib/arcade/engine";
import {
  downhillCheckpoint, downhillGameFor, downhillGatePassed, downhillPushGrade, downhillStep, DH_CHECKPOINT_INTERVAL, DH_GATES, DH_GOLD_R, DH_INPUT_ACT, DH_INPUT_LEAN, DH_LEAN_MAX, DH_POLE_R,
  DH_PUSH, DH_SKIER_R, DH_TUCK, DOWNHILL_LEVELS, DOWNHILL_REV_V3, type DownhillState,
} from "../src/lib/arcade/downhill";
import { encodeDownhillRun, replayDownhillRun } from "../src/lib/duel/downhill";
import type { Level } from "../src/lib/levels/levels";
import { downhillSees, downhillStateCam } from "../src/lib/arcade/downhillView";

/** See the whole course (the pre-camera measurement): DH_SEE_ALL=1. */
export const DH_SEE_ALL = process.env["DH_SEE_ALL"] === "1";

/**
 * The objectives the camera has shown so far (updated with what it shows now): `memory` holds the indexes into `objs`
 * seen on any earlier call. With DH_SEE_ALL, the whole course.
 */
export function cameraSeen(s: DownhillState, objs: readonly Objective[], memory: Set<number>): Objective[] {
  if (DH_SEE_ALL) return objs as Objective[];
  const cam = downhillStateCam(s);
  const y = s.py / 256;
  for (let i = 0; i < objs.length; i++) {
    const ob = objs[i]!;
    if (memory.has(i) || ob.y < y - 40) continue;
    if (downhillSees(cam, ob.x, ob.y)) memory.add(i);
  }
  return objs.filter((_, i) => memory.has(i));
}

/** One thing to ride through: a gate (its pass window) or a gold flag. */
export interface Objective {
  kind: "gate" | "gold";
  index: number;
  x: number;
  y: number;
  /** Half the window the skier's centre may cross in (px). */
  half: number;
}

/** The course's objectives in order down the hill (gates and gold flags). */
export function downhillObjectives(s: DownhillState): Objective[] {
  const lv = s.lv;
  const gateHalf = (lv.gateW >> 1) - DH_POLE_R - DH_SKIER_R - 3;
  const out: Objective[] = [
    ...s.plan.gates.map((g, i) => ({ kind: "gate" as const, index: i, x: g.x, y: g.y, half: gateHalf })),
    ...s.plan.gold.map((g, i) => ({ kind: "gold" as const, index: i, x: g.x, y: g.y, half: DH_GOLD_R + DH_SKIER_R - 4 })),
  ];
  return out.sort((a, b) => a.y - b.y);
}

export interface LineOpts {
  /** Seek gold flags. */
  gold: boolean;
  /** Bend a gate's aim toward the next objective by this share of the gate's safe half (0 … 1). */
  bend: number;
  /** Lean gain on the sideways error. */
  gain: number;
  /** Gates left out on purpose (the shortcut test on downhillRev 3): neither passing nor missing one counts in a rollout. */
  free?: (gate: number) => boolean;
}

export const ORACLE_LINE: LineOpts = { gold: true, bend: 0.6, gain: 1.15 };

/** The objectives still ahead of the skier (by its place down the hill), gold left out when not sought. */
function ahead(s: DownhillState, objs: readonly Objective[], o: LineOpts): Objective[] {
  const y = s.py / 256;
  return objs.filter((ob) => ob.y > y && (ob.kind === "gate" ? ob.index >= s.next : o.gold && !(s.got & (1 << ob.index))));
}

/** Where the line aims for an objective, given the one after it. */
function aimX(ob: Objective, after: Objective | undefined, o: LineOpts): number {
  if (!after || ob.kind === "gold") return ob.x;
  const lean = Math.max(-1, Math.min(1, (after.x - ob.x) / 120));
  return ob.x + lean * ob.half * o.bend;
}

/** The pursuit line's lean at `s`: the sideways speed that reaches the next objective's aim in the ticks left. */
export function downhillLineLean(s: DownhillState, objs: readonly Objective[], o: LineOpts, aimErr = 0): number {
  const next = ahead(s, objs, o);
  const ob = next[0];
  if (!ob) return 0;
  const tx = aimX(ob, next[1], o) + aimErr;
  const x = s.px / 256;
  const vy = Math.max(1, s.vy / 256);
  const ticks = Math.max(4, (ob.y - s.py / 256) / vy);
  const want = (tx - x) / ticks;
  // Allow for the turn: the sideways speed already carried keeps going while it turns.
  const lag = (s.vx / 256) * Math.min(1, (Math.abs(s.vx) / s.lv.turn) / ticks);
  const lean = ((want - lag * 0.5) * 256 * o.gain * DH_LEAN_MAX) / s.lv.lat;
  return Math.max(-DH_LEAN_MAX, Math.min(DH_LEAN_MAX, Math.round(lean)));
}

const FAN = [-64, -48, -32, -20, -10, 0, 10, 20, 32, 48, 64];
/** How long a tried tuck holds the lean before the line takes over (ticks). */
const TUCK_HOLDS = [12, 24, 48];

/**
 * The event a skier sends this tick for the lean it wants: the lean when it changes; else a tuck while `tuck` asks
 * for one; else, untucked on flat skis, a push on the ring's meeting (when `push`).
 */
export function downhillActFor(s: DownhillState, want: number, tuck: boolean, push = true): { k: number; a: number } | null {
  if (want !== s.lean) return { k: DH_INPUT_LEAN, a: want };
  if (tuck) return s.tuck ? null : { k: DH_INPUT_ACT, a: DH_TUCK };
  if (push && !s.tuck && downhillPushGrade(s.flat, s.beat) === 2) return { k: DH_INPUT_ACT, a: DH_PUSH };
  return null;
}

/**
 * Rolls `lean` for `hold` ticks then the line, until two objectives are behind (or `cap` ticks); its value. With
 * `tuckFor`, it holds today's lean tucked for that many ticks instead (`lean` is then the lean held).
 */
function rollout(s0: DownhillState, objs: readonly Objective[], lean: number, hold: number, o: LineOpts, cap: number, tuckFor = 0, push = true): number {
  const lineNext = ahead(s0, objs, o);
  const stopY = (lineNext[2] ?? lineNext[1] ?? lineNext[0])?.y ?? s0.plan.finish;
  let s = s0;
  for (let i = 0; i < cap && !s.ended && s.py / 256 <= stopY + 2; i++) {
    const tucking = i < tuckFor;
    const want = tucking ? s0.lean : i < hold ? lean : downhillLineLean(s, objs, o);
    // Standing on the line keeps a tuck it already has until the lean changes.
    const act = downhillActFor(s, want, tucking || (s.tuck === 1 && want === s.lean), push);
    s = downhillStep(s, act ? { t: s.tick + 1, k: act.k, a: act.a, b: 0, c: 0, d: 0 } : null);
  }
  let passed = s.passed - s0.passed;
  let missed = s.missed - s0.missed;
  if (o.free) for (let g = s0.next; g < s.next; g++) if (o.free(g)) downhillGatePassed(s, g) ? passed-- : missed--;
  return passed * 10_000 - missed * 20_000 + (o.gold ? (s.gold - s0.gold) * 6_000 : 0) - (s.poles - s0.poles) * 8_000 - (s.fences - s0.fences) * 3_000 + s.vy + (s.py - s0.py) / 64;
}

/** The planner's lean now: the best of the fan (and the line's own lean). */
export function downhillPlanLean(s: DownhillState, objs: readonly Objective[], o: LineOpts = ORACLE_LINE, holds: readonly number[] = [4, 10, 20], cap = 170): number {
  return downhillPlan(s, objs, o, holds, cap, false, false).lean;
}

/** The planner's choice now: the best lean of the fan and, with `tucks`, whether to tuck on the lean held. */
export function downhillPlan(s: DownhillState, objs: readonly Objective[], o: LineOpts = ORACLE_LINE, holds: readonly number[] = [4, 10, 20], cap = 170, tucks = true, pushes = true): { lean: number; tuck: boolean; push: boolean } {
  const line = downhillLineLean(s, objs, o);
  let best = line;
  let bestV = rollout(s, objs, line, holds[0]!, o, cap, 0, pushes);
  for (const hold of holds)
    for (const c of FAN) {
      if (c === line && hold === holds[0]) continue;
      const v = rollout(s, objs, c, hold, o, cap, 0, pushes);
      if (v > bestV) {
        bestV = v;
        best = c;
      }
    }
  // The push: kept only when the chosen line is worth at least as much with it as without.
  let push = pushes;
  const without = pushes ? rollout(s, objs, best, holds[0]!, o, cap, 0, false) : -Infinity;
  if (without > bestV) {
    bestV = without;
    push = false;
  }
  let tuck = false;
  if (tucks)
    for (const t of TUCK_HOLDS) {
      const v = rollout(s, objs, s.lean, 0, o, cap, t, pushes);
      if (v >= bestV) {
        bestV = v;
        tuck = true;
      }
    }
  return { lean: tuck ? s.lean : best, tuck, push };
}

/** Which of the new moves a run of the oracle may use. */
export interface OracleMoves {
  push: boolean;
  tuck: boolean;
}
/** The oracle tries these in turn and keeps the first run that scores 200 (all of them, the push alone, the tuck alone, neither). */
export const ORACLE_MOVES: readonly OracleMoves[] = [
  { push: true, tuck: true },
  { push: true, tuck: false },
  { push: false, tuck: true },
  { push: false, tuck: false },
];

/** The oracle's log on `seed` (it plans every `every` ticks on what the camera has shown). */
export function downhillOracleEvents(seed: number, level?: Level | null, every = 2, moves: OracleMoves = ORACLE_MOVES[0]!, rev = 1, skip: (gate: number) => boolean = () => false): { events: ArcadeInputEvent[]; state: DownhillState; at: (next: number) => DownhillState } {
  const game = downhillGameFor(level, rev);
  let s = game.init(seed);
  // `skip`: gates left out on purpose (the shortcut test, downhillRev 2).
  const skipping = s.plan.gates.some((_, i) => skip(i));
  const objs = downhillObjectives(s).filter((o) => o.kind !== "gate" || !skip(o.index));
  const line: LineOpts = rev >= DOWNHILL_REV_V3 && skipping ? { ...ORACLE_LINE, free: skip } : ORACLE_LINE;
  const memory = new Set<number>();
  const events: ArcadeInputEvent[] = [];
  /** The run as each gate came next (`at(n)`: the moment n gates were behind him). */
  const behind: DownhillState[] = [];
  let plan = { lean: 0, tuck: false, push: true };
  while (!game.isOver(s)) {
    behind[s.next] ??= s;
    if (s.tick % every === 0) plan = downhillPlan(s, cameraSeen(s, objs, memory), line, [4, 10, 20], 170, moves.tuck, moves.push);
    const act = downhillActFor(s, plan.lean, plan.tuck || (s.tuck === 1 && plan.lean === s.lean), plan.push);
    const ev = act ? recordInput(events, { t: s.tick + 1, k: act.k, a: act.a, b: 0, c: 0, d: 0 }, game.inputRanges) : null;
    s = game.step(s, ev);
  }
  return { events, state: s, at: (next) => behind[next] ?? s };
}

/** The `count` gates that stand furthest off the line between their neighbours for the hill between them: the ones a shortcut would cut. */
export function downhillSharpestGates(state: DownhillState, count: number): number[] {
  const g = state.plan.gates;
  const off = (i: number) => {
    const a = g[i - 1]!, b = g[i]!, c = g[i + 1]!;
    return Math.abs(b.x - (a.x + ((c.x - a.x) * (b.y - a.y)) / (c.y - a.y))) / (c.y - a.y);
  };
  return Array.from({ length: g.length - 4 }, (_, i) => i + 3).sort((a, b) => off(b) - off(a)).slice(0, count);
}

/**
 * The shortcut test (downhillRev 3): what leaving gate `gate` out on purpose saves. Both lines set off from the same
 * moment, three gates above it on the oracle's own run (`from`), and are timed to the sixth gate below it; each is the best
 * of several planning rhythms, so one clumsy plan is not read as a saving. Ticks saved, before the miss is paid for.
 */
export function downhillShortcutSaving(from: DownhillState, gate: number, rhythms: readonly number[] = [2, 3, 4, 5]): number {
  const all = downhillObjectives(from);
  const until = Math.min(from.plan.gates.length - 1, gate + 6);
  const best = (free?: (g: number) => boolean): number => {
    const objs = free ? all.filter((o) => !free(o.index)) : all;
    const line: LineOpts = free ? { ...ORACLE_LINE, free } : ORACLE_LINE;
    let out = Infinity;
    for (const every of rhythms) {
      let s = from;
      let plan = { lean: 0, tuck: false, push: true };
      const memory = new Set<number>();
      while (!s.ended && s.next <= until) {
        if ((s.tick - from.tick) % every === 0) plan = downhillPlan(s, cameraSeen(s, objs, memory), line);
        const act = downhillActFor(s, plan.lean, plan.tuck || (s.tuck === 1 && plan.lean === s.lean), plan.push);
        s = downhillStep(s, act ? { t: s.tick + 1, k: act.k, a: act.a, b: 0, c: 0, d: 0 } : null);
      }
      // Only a clean line counts: every gate but the one left out.
      const missed = s.missed - from.missed;
      if (missed <= (free ? 1 : 0)) out = Math.min(out, s.tick);
    }
    return out;
  };
  return best() - best((g) => g === gate);
}

/** A log played on the live sim, encoded as the phone encodes it, and replayed by the server. */
export function downhillEncodeAndReplay(seed: number, events: ArcadeInputEvent[], level?: Level | null, rev = 1) {
  const game = downhillGameFor(level, rev);
  const at = new Map(events.map((e) => [e.t, e]));
  let s = game.init(seed);
  const checkpoints = [];
  while (!game.isOver(s)) {
    s = game.step(s, at.get(s.tick + 1) ?? null);
    if (s.tick % DH_CHECKPOINT_INTERVAL === 0) checkpoints.push(downhillCheckpoint(s));
  }
  const raw = encodeDownhillRun({ seed, claimedScore: game.score(s), events, endTick: s.tick, checkpoints });
  return { raw, live: s, result: replayDownhillRun(seed, raw, level, rev) };
}

/** The oracle's run on `seed`: the first of ORACLE_MOVES whose run scores 200 through the server replay (else the last). */
export function downhillOracleRun(seed: number, level?: Level | null) {
  let out!: ReturnType<typeof downhillEncodeAndReplay> & { events: ArcadeInputEvent[]; moves: OracleMoves };
  for (const moves of ORACLE_MOVES) {
    const { events } = downhillOracleEvents(seed, level, 2, moves);
    out = { events, moves, ...downhillEncodeAndReplay(seed, events, level) };
    if (!out.result.flagged && out.result.score === 200) break;
  }
  return out;
}

if (import.meta.main) {
  const level = (process.argv.find((a) => a.startsWith("--level="))?.slice(8) ?? "normal") as Level;
  const seeds = process.argv.slice(2).filter((a) => /^\d+$/.test(a)).map(Number);
  for (const seed of seeds.length ? seeds : [1, 2, 3, 4, 5, 6, 7, 8]) {
    const t0 = performance.now();
    const { result: r, events } = downhillOracleRun(seed, level);
    console.log(
      `${level} seed ${seed}: ${r.score}${r.flagged ? " FLAGGED" : ""} · gates ${r.gates}/${DH_GATES} · gold ${r.gold} · poles ${r.poles} · pushes ${r.state.pushes}+${r.state.halfPushes} · tucks ${events.filter((e) => e.k === 10 && e.a === 2).length} · ${r.finished ? `${(r.time / 60).toFixed(1)} s (par ${(r.par / 60).toFixed(1)} s)` : "not finished"} · ${Math.round(performance.now() - t0)} ms`,
    );
  }
  void DOWNHILL_LEVELS;
}
