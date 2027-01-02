/**
 * What both of Downhill's views show of the race (downhillRev 5, 31 Dec 2026; display only, never read by the sim): the snow with its rolls,
 * which gates are still to come on his way, how far over each pole is knocked, and where he is in a push. Pure numbers in metres and seconds,
 * no canvas and no three.js. What a view has to remember between frames (his tracks, when he lifted, where the poles bit) is RaceMemory's:
 * read from the states it is shown, so a replay shows the same picture.
 */
import { DH_START_X, downhillGatePassed, type DownhillState } from "./downhill";
import { DR_HOLDS, DR_LIP_AFTER, DR_LIP_BEFORE, DR_MS, DR_SKID_TICKS, downhillLipShare, downhillLipSlope, type DownhillRacePlan } from "./downhillRace";
import { dvHill, type DvHill } from "./downhillView";

const PX = 20;
const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const raceEase = (t: number, a: number, b: number): number => {
  const k = clamp((t - a) / (b - a));
  return k * k * (3 - 2 * k);
};

/* ================================ The snow ================================ */

const lifts = new WeakMap<DownhillRacePlan, Float64Array[]>();
/** How high each roll stands over the plain slope at its middle, every half metre from its start. */
function rollsOf(p: DownhillRacePlan): Float64Array[] {
  let rolls = lifts.get(p);
  if (!rolls) {
    rolls = p.lips.map((l) => {
      const n = (DR_LIP_BEFORE + DR_LIP_AFTER) / 10, up = new Float64Array(n + 1);
      for (let i = 1; i <= n; i++) {
        const at = (k: number) => downhillLipSlope(l, -DR_LIP_BEFORE + k * 10);
        up[i] = up[i - 1]! - ((at(i - 1) + at(i)) / 2 / 1000) * 0.5;
      }
      return up;
    });
    lifts.set(p, rolls);
  }
  return rolls;
}
/** What the rolls add to the snow's height at (x, s) metres. */
export function raceLift(p: DownhillRacePlan, x: number, s: number): number {
  let up = 0;
  const y = s * PX;
  p.lips.forEach((l, i) => {
    const d = (y - l.y + DR_LIP_BEFORE) / 10, roll = rollsOf(p)[i]!;
    if (d <= 0 || d >= roll.length - 1) return;
    const k = Math.floor(d), share = downhillLipShare(l, x * PX + DH_START_X) / 256;
    up += share * (roll[k]! + (roll[k + 1]! - roll[k]!) * (d - k));
  });
  return up;
}
/** The hill with its rolls as they lie `x` metres across (a view that draws one height a row). */
export function raceHillAt(s: Pick<DownhillState, "plan">, x: number): DvHill {
  const hill = dvHill(s.plan), p = s.plan.race;
  if (!p) return hill;
  const y = (z: number) => hill.y(z) + raceLift(p, x, z);
  return { y, slope: (z) => (y(z - 0.4) - y(z + 0.4)) / 0.8 };
}

/* ================================ The gates ================================ */

/** Which row of the course each gate stands in, along its own way: rows take red and blue in turn. */
const rows = new WeakMap<DownhillRacePlan, number[]>();
export function raceRows(p: DownhillRacePlan): number[] {
  let out = rows.get(p);
  if (!out) {
    const n = [0, 0];
    out = p.gates.map((g, i) => {
      const twin = p.gates[i - 1]?.twin;
      if (twin) return n[0]! - 1;
      if (!g.way || g.twin) n[0] = n[1] = Math.max(n[0]!, n[1]!) + 1;
      else n[g.way - 1]! += 1;
      return (g.way && !g.twin ? n[g.way - 1]! : n[0]!) - 1;
    });
    rows.set(p, out);
  }
  return out;
}
/** How many gates he takes before each: −1 behind him, 0 the next (either of a pair, or each way's first), and 9 on the way he did not take. */
export function raceRank(s: Pick<DownhillState, "plan" | "ski">): (i: number) => number {
  const p = s.plan.race!, q = s.ski!, row = raceRows(p), here = q.next < p.gates.length ? row[q.next]! : 0;
  const first = p.gates[q.next], open = first?.way && !first.twin && !p.gates[q.next - 1]?.twin && !q.way;
  // Before the trees either way's first gate is next.
  const start: [number, number] = [here, here];
  if (open) for (const w of [1, 2] as const) start[w - 1] = row[p.gates.findIndex((g, i) => i >= q.next && !g.twin && g.way === w)] ?? here;
  return (i) => {
    if (i < q.next) return -1;
    const g = p.gates[i]!, split = g.way && !g.twin && !p.gates[i - 1]?.twin;
    if (split && q.way && g.way !== q.way) return 9;
    return Math.max(0, row[i]! - (split ? start[g.way! - 1]! : here));
  };
}
/** Whether gate `i` was taken. */
export const raceTaken = (s: Pick<DownhillState, "gmask" | "gmaskHi">, i: number): boolean => downhillGatePassed(s, i);

/** How far over a pole knocked flat goes (radians). */
export const RACE_FLAT = 1.3;

/* ================================ What a view remembers ================================ */

export interface RaceSpot {
  tick: number;
  x: number;
  s: number;
  v: number;
  edge: number;
  skid: boolean;
  /** Off the snow, or down on it: no track. */
  off: boolean;
}
export interface RacePush {
  /** Seconds since the poles went in, and since he let go of them (−1 while he is still pressing). */
  age: number;
  let: number;
  /** How much of a push it was: 1 in full, less off the beat, 0.35 a jab. */
  worth: number;
  /** Where the poles bit (m). */
  x: number;
  s: number;
}

/** The room another skier leaves him, across (m): what the start line has, then two leaning men's width once they are away. */
const ROOM = { start: 1.25, away: 2, by: 45 } as const;

/** Ticks of his way kept. */
const KEEP = 240;

export class RaceMemory {
  /** Newest last. */
  way: RaceSpot[] = [];
  private lift = -1;
  private last = -1;
  /** Each gate whose pole he has knocked: when, and which side. */
  readonly flat = new Map<number, { tick: number; side: -1 | 1 }>();

  /** Shows it a state. True when the run has jumped (a new run, a replay moved): the view drops what it eased. */
  see(state: Readonly<DownhillState>): boolean {
    const q = state.ski!, jumped = state.tick < this.last || state.tick > this.last + 90;
    if (jumped) {
      this.way = [];
      this.flat.clear();
      this.lift = -1;
    }
    if (state.tick === this.last) return false;
    const before = this.way[this.way.length - 1];
    this.last = state.tick;
    if (!q.down && q.since <= 40 && (this.lift < state.tick - q.since || this.lift < 0)) this.lift = state.tick;
    this.way.push({ tick: state.tick, x: (q.x / 256 - DH_START_X) / PX, s: q.y / 256 / PX, v: q.v / DR_MS, edge: q.edge / 4096, skid: q.skid > 0, off: q.air > 0 || q.hold > 0 });
    if (this.way.length > KEEP) this.way.splice(0, this.way.length - KEEP);
    // The arm meets the pole on the gate's own line.
    if (q.gate >= 0 && (!before || !this.flat.has(q.gate))) {
      const g = state.plan.race!.gates[q.gate]!, hit = [...state.pops].reverse().find((p) => p.k === 3 && p.y === g.y);
      if (hit) this.flat.set(q.gate, { tick: hit.t, side: hit.x < g.x ? -1 : 1 });
    }
    return jumped;
  }
  private readonly beside = new Map<number, { side: number; off: number; tick: number }>();
  /**
   * How far across (m) skier `i` is drawn from his own line, so that nobody skis through him or stands between him and the camera. A man
   * keeps the side he came up on; where their ways cross he slides over, and never jumps. `dx` and `ds`: how far he is across and ahead.
   */
  aside(i: number, dx: number, ds: number, s: number, tick: number): number {
    const need = (ROOM.start + (ROOM.away - ROOM.start) * raceEase(s, 8, ROOM.by)) * Math.exp(-((ds / (ds < 0 ? 4.5 : 3)) ** 2));
    let was = this.beside.get(i);
    const step = was ? tick - was.tick : -1, cut = step < 0 || step > 90;
    if (!was || cut) this.beside.set(i, (was = { side: dx < 0 ? -1 : 1, off: 0, tick }));
    else if (need < 0.3 || dx * was.side < -1.6) was.side = dx < 0 ? -1 : 1;
    const want = Math.max(0, need - dx * was.side) * was.side, most = cut ? 99 : (step / 60) * 4;
    was.off += Math.max(-most, Math.min(most, want - was.off));
    was.tick = tick;
    return was.off;
  }
  /** Where he was at a tick. */
  at(tick: number): RaceSpot | null {
    for (let i = this.way.length - 1; i >= 0; i--) if (this.way[i]!.tick <= tick) return this.way[i]!;
    return this.way[0] ?? null;
  }
  /** The push he is in, or null. */
  push(state: Readonly<DownhillState>): RacePush | null {
    const p = [...state.pops].reverse().find((q) => q.k === 7 || q.k === 8 || q.k === 9), q = state.ski!;
    if (!p || q.hold > 0 || state.tick - p.t > 60) return null;
    const bit = this.at(p.t), age = (state.tick - p.t) / 60;
    return { age, let: this.lift >= p.t ? (state.tick - this.lift) / 60 : -1, worth: p.k === 7 ? 1 : p.k === 8 ? 0.7 : 0.35, x: bit?.x ?? 0, s: bit?.s ?? 0 };
  }
  /** How far over gate `i`'s knocked pole is now (radians, 0 upright) and which side's it is. */
  over(state: Readonly<DownhillState>, i: number): { a: number; side: -1 | 1; since: number } | null {
    const hit = this.flat.get(i);
    if (!hit) return null;
    const since = (state.tick - hit.tick) / 60;
    if (since > 2.4) return { a: 0, side: hit.side, since };
    const g = state.plan.race!.gates[i]!, past = state.ski!.y / 256 / PX - g.y / PX;
    // Down ahead of his fist, flat as he goes over it, and up again with a shiver.
    if (past < 2.6 && since < 0.4) return { a: Math.min(RACE_FLAT, Math.atan(Math.max(0, past + 0.62) / 1.02) * 1.15), side: hit.side, since };
    const e = Math.max(0, since - 0.16);
    return { a: RACE_FLAT * Math.exp(-4.2 * e) * Math.cos(e * 13), side: hit.side, since };
  }
}

/* ================================ His body ================================ */

/** How far his arms are forward, ready to go in (0 … 1): it is the beat, as a skier feels it. Slow, his poles come forward again as the last push runs out. */
export function raceReach(state: Readonly<DownhillState>): number {
  const q = state.ski!;
  if (q.hold || q.air || q.down || state.ended) return 0;
  const v = q.v / DR_MS, slow = 1 - raceEase(v, 9.1, 10.1);
  if (v < 1.3 && q.since > 60) return slow;
  return slow * raceEase(q.since, 20, 33) * (1 - raceEase(q.since, 75, 110));
}
/** Between pushes he stands square to the hill: the small steering of a push does not throw him on to his edges. */
export function raceSquare(state: Readonly<DownhillState>): number {
  const q = state.ski!;
  return q.v / DR_MS < 10.5 && !q.hold ? 1 - raceEase(q.since / 60, 0.75, 1.15) : 0;
}
/** The arm over the pole: how much of it (0 … 1), and the side. */
export function raceBlock(state: Readonly<DownhillState>): { k: number; side: -1 | 1 } {
  const p = state.plan.race!, q = state.ski!, x = q.x / 256, s = q.y / 256;
  if (q.hold) return { k: 0, side: 1 };
  for (const i of [q.gate, q.next, q.next + 1]) {
    const g = p.gates[i];
    if (!g) continue;
    const d = (s - g.y) / PX, o = x - g.x;
    if (d < -4 || d > 3 || Math.abs(o) < g.hw - 19 || Math.abs(o) > g.hw + 1 || q.edge * o < 0) continue;
    return { k: Math.exp(-(((d + 0.3) / 2.6) ** 2)), side: o < 0 ? -1 : 1 };
  }
  return { k: 0, side: 1 };
}
/** A fall, `age` seconds in: how far down he is and how far up again (0 … 1 each); null on his feet. */
export function raceFall(state: Readonly<DownhillState>): { age: number; down: number; up: number; side: number } | null {
  const q = state.ski!;
  if (!q.hold) return null;
  const all = DR_HOLDS[Math.min(DR_HOLDS.length - 1, q.falls - 1)]! / 60, age = all - q.hold / 60;
  return { age, down: Math.min(1, age / 0.2), up: raceEase(age, all - 0.24, all), side: q.side || 1 };
}
/** How far the skis are swung across the way he is going (radians, + to his right). */
export function raceSwing(state: Readonly<DownhillState>): number {
  const q = state.ski!;
  return q.skid && !q.hold && !q.air ? clamp((q.edge / 4096) * 3, -1, 1) * 0.62 * Math.sin(Math.PI * clamp(1 - (q.skid - (q.thrown ? 8 : 0)) / DR_SKID_TICKS, 0.1, 0.9)) : 0;
}
/** How much nearer the camera stands: out of the hut and after a fall. */
export const raceNear = (v: number): number => (1 - raceEase(v, 7, 13)) * 0.42;

/* ================================ The gates he has been through ================================ */

/** Every row of the course on the way he took (before the trees, the first way): the gate of it he took or lost, and which. */
export function raceTakenRows(s: Pick<DownhillState, "plan" | "ski" | "gmask" | "gmaskHi">): { gate: number; now: "to come" | "taken" | "lost" }[] {
  const p = s.plan.race!, q = s.ski!, out: { gate: number; now: "to come" | "taken" | "lost" }[] = [], way = q.way || 1;
  p.gates.forEach((g, i) => {
    if (p.gates[i - 1]?.twin) return;
    if (g.way && !g.twin && g.way !== way) return;
    const mine = g.twin && raceTaken(s, i + 1) ? i + 1 : i;
    out.push({ gate: mine, now: i >= q.next ? "to come" : raceTaken(s, mine) ? "taken" : "lost" });
  });
  return out;
}
