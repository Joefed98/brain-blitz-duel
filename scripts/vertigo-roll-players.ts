/**
 * Vertigo's computer players on vertigoRev 4 (31 Dec 2026): the paper players of the race drawings
 * (docs/design/mockups-dec-2026/races/_rig/plan.ts), playing the real sim through its real input. A player looks `ahead` seconds,
 * tries the moves they know, keeps the best few lines (a beam search), plays a little of the best one with hands `slip` ticks late,
 * now and then missing a move altogether (`lapse`), then looks again. They are a way to test that a course leaves room between
 * players, never a claim about a person.
 *
 * Two things differ from the drawings' players: everyone is marked down for rolling off a gap without a hop (the good player lost
 * most runs that way, which no person who has met one gap would), and the good player takes the short way of two roads.
 */
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import { VR_BALL, VR_FORWARD, VR_GAP, VR_INPUT, VR_LAUNCH_TICKS, VR_ROAD, VR_RUN_TICKS, VR_SLAB, VR_U, vrGirth, vrHalf, vrInit, vrRing, vrRoll, vrUnder, type VrRev, type VrState } from "../src/lib/arcade/vertigoRoll";
import { VR_ALL, vrCourse, type VrCourse } from "../src/lib/arcade/vertigoRollCourse";
import type { VgLevel } from "../src/lib/arcade/vertigo";

export interface Who {
  id: string;
  ahead: number;
  beam: number;
  grain: number;
  commit: number;
  slip: number;
  lapse: number;
  /** Half pushes as well as full ones, and leaning ahead of where the ball is going. */
  fine: boolean;
  /** The spins they know, whether they go over the edge, how much they like speed, the room they leave. */
  spins: number[];
  wraps: boolean;
  greed: number;
  margin: number;
  /** What a change of push has to be worth (1.5 if not said): the intro demo's thumb changes it seldom. */
  calm?: number;
  /** The height taken at three roads and at two. */
  three: number;
  two: number;
}
const base = { grain: 6, commit: 3 }, all = [1, 2, 3, 4];
export const PLAYERS: Record<string, Who> = {
  best: { ...base, id: "best", ahead: 1.9, beam: 220, slip: 0, lapse: 0, fine: true, spins: all, wraps: true, greed: 8, margin: 0.12, three: 0, two: 0 },
  master: { ...base, id: "master", ahead: 1.7, beam: 90, slip: 0.7, lapse: 0.004, fine: true, spins: all, wraps: true, greed: 7, margin: 0.22, three: 0, two: 0 },
  good: { ...base, id: "good", ahead: 1.25, beam: 50, slip: 2.6, lapse: 0.02, fine: true, spins: [1, 2], wraps: false, greed: 4, margin: 0.4, three: 1, two: 0 },
  beginner: { ...base, id: "beginner", ahead: 0.95, beam: 18, grain: 8, slip: 5, lapse: 0.05, fine: false, spins: [], wraps: false, greed: 0, margin: 0.5, three: 2, two: 1 },
};

const rand = (seed: number) => { let s = (seed * 2654435761) >>> 0; return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const FIELDS = Object.keys(vrInit(1)) as (keyof VrState)[];
const copy = new Function("a", "b", FIELDS.map((f) => `b.${f}=a.${f};`).join("") + "return b;") as (a: VrState, b: VrState) => VrState;
const STEER = [-100, -50, 0, 50, 100];
/* Moves: 0 to 4 steer; 5 hop (the push kept); 6 to 9 spin. */
const play = (c: VrCourse, s: VrState, a: number, first: boolean) => {
  if (a < 5) s.st = STEER[a]!;
  vrRoll(c, s, first && a === 5 ? 1 : 0, first && a > 5 ? a - 5 : 0);
};
/** Which edge out of a fork leads to the height this player takes. */
const pick = (c: VrCourse, pi: number, who: Who) => { const p = c.pieces[pi]!, want = p.nx.length === 3 ? who.three : who.two; return p.nx.find((e) => c.pieces[e.to]!.height === want) ?? p.nx[0]!; };

export class Planner {
  private readonly pool: VrState[] = [];
  private used = 0;
  private readonly target: (number | null)[];
  private readonly perP: number;
  /** The pieces of the ways this player does not take. */
  private readonly wrong: boolean[];
  constructor(readonly c: VrCourse, readonly who: Who) {
    // From a little before a fork, where across the road this player's way is.
    this.target = c.pieces.map(() => null);
    c.pieces.forEach((p, i) => { if (p.nx.length > 1) { const off = pick(c, i, who).off; this.target[i] = off; c.pieces.forEach((q, j) => { if (q.nx.some((e) => e.to === i)) this.target[j] = off; }); } });
    this.wrong = c.pieces.map((p) => p.way > 0 && p.height !== (c.sections[p.sec]!.kind === "three" ? who.three : who.two));
    this.perP = (c.units * 10) / VR_ALL;
  }
  private take(a: VrState): VrState { const b = (this.pool[this.used] ??= {} as VrState); this.used++; return copy(a, b); }
  acts(s: VrState): number[] {
    const w = this.who;
    if (s.phase !== 1) return [2];
    if (s.air) return s.spin || !w.spins.length ? [2] : [2, ...w.spins.map((q) => q + 5)];
    const p = this.c.pieces[s.pi]!, st = w.fine ? [0, 1, 2, 3, 4] : [0, 2, 4];
    const left = p.len - s.at, n = this.c.pieces[p.nx[0]?.to ?? s.pi]!;
    return p.nx.length === 1 && n.kind === VR_GAP && p.kind !== VR_GAP && left < 1.6 * VR_U ? [...st, 5] : st;
  }
  key(s: VrState): number {
    const u = Math.floor(s.u / (0.13 * VR_U)) + 60, vu = Math.floor((s.vu * 60) / (0.5 * VR_U)) + 20, v = Math.floor((s.v * 60) / (0.35 * VR_U));
    return ((((u * 40 + vu) * 40 + v) * 14 + (s.air ? 8 + s.spin : s.bite > 0 ? 1 + ((s.bite / 27) | 0) : s.hook > 0 ? 4 + ((s.hook / 17) | 0) : 0)) * 4 + (s.falls & 3)) * 2 + (s.rest >= 40 ? 1 : 0);
  }
  worth(s: VrState): number {
    const c = this.c, w = this.who, p = c.pieces[s.pi]!, at = Math.min(s.at, p.len);
    let q = (p.p0 + ((p.p1 - p.p0) * at) / p.len) * this.perP + ((s.v * 60) / VR_U) * w.greed - s.falls * 170;
    if (s.ended) return q + 2000 - s.tick * 0.5;
    if (this.wrong[s.pi] && at < 12 * VR_U) q -= 60;
    // Everyone knows a gap is hopped: a ball that only rolls off its edge goes back to try again.
    if (p.kind === VR_GAP && !s.own) q -= 120;
    const hw = vrHalf(p, at) / VR_U, u = s.u / VR_U, vu = (s.vu * 60) / VR_U;
    const t = this.target[s.pi];
    if (t !== null && t !== undefined) { const far = Math.abs(u - t / VR_U); q -= Math.max(0, far - 0.5) * (p.nx.length > 1 ? 34 : 9); }
    if (p.kind === VR_SLAB) {
      const o = at / VR_U, next = p.walls?.find((q) => q.at > at), wall = (p.walls?.at(-1)?.at ?? 0) / VR_U, r = vrRing(s.u, hw * VR_U) / VR_U, len = p.len / VR_U;
      if (w.wraps) {
        if (o > len - 6.5) q -= Math.max(0, Math.abs(r + vu * 0.2) - 0.2) * 26;
        else if (o < wall) { if (!vrUnder(s.u, hw * VR_U)) q += Math.min(o, Math.abs(r)) * 3; }
      } else if (next) q -= Math.abs(r - next.door / VR_U) * 9; else q -= Math.abs(r) * 2;
    } else if (!p.kerb || !w.fine || s.air) {
      const room = hw - Math.abs(u + (w.fine ? vu * (s.air ? 0.3 : 0.18) : 0));
      q -= Math.max(0, w.margin - room) * 24;
    }
    return q;
  }
  best(from: VrState): number[] {
    this.used = 0;
    type N = { s: VrState; back: N | null; a: number; w: number };
    const c = this.c, w = this.who, calm = w.calm ?? 1.5, deep = Math.round((w.ahead * 60) / w.grain);
    let row: N[] = [{ s: this.take(from), back: null, a: -1, w: 0 }];
    for (let d = 0; d < deep; d++) {
      const seen = new Map<number, N>();
      for (const n of row) {
        if (n.s.ended) { seen.set(-1 - n.s.tick, n); continue; }
        for (const a of this.acts(n.s)) {
          const s = this.take(n.s);
          for (let i = 0; i < w.grain && !s.ended; i++) play(c, s, a, i === 0);
          const v = this.worth(s) - (n.a >= 0 && n.a !== a ? calm : 0), k = this.key(s), h = seen.get(k);
          if (!h) seen.set(k, { s, back: n, a, w: v });
          else if (v > h.w) { h.s = s; h.back = n; h.a = a; h.w = v; this.used--; const last = this.pool[this.used]!; void last; this.used++; }
          else this.used--;
        }
      }
      row = [...seen.values()].sort((p, q) => q.w - p.w);
      if (row.length > w.beam) row.length = w.beam;
      if (row[0]!.s.ended) break;
    }
    const out: number[] = [];
    for (let n: N | null = row[0]!; n && n.a >= 0; n = n.back) out.push(n.a);
    return out.reverse();
  }
}

export interface Race { s: VrState; events: ArcadeInputEvent[]; states?: VrState[] }
/** A whole race by a player: the last state and the input log the phone would have sent. */
export function race(seed: number, level: VgLevel, who: Who, dice = 1, watch?: (s: VrState) => void, rev: VrRev = 4): Race {
  const c = vrCourse(seed, level, rev), s = vrInit(seed, level, rev), plan = new Planner(c, who), events: ArcadeInputEvent[] = [];
  const r = rand(dice), gauss = () => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(6.283185 * r());
  let held = 0;
  const tick = (a: number, first: boolean) => {
    const st = a < 5 ? STEER[a]! : held, hop = first && a === 5 ? 1 : 0, spin = first && a > 5 ? a - 5 : 0;
    if (st !== held || hop || spin) { events.push({ t: s.tick + 1, k: VR_INPUT, a: st, b: hop, c: spin, d: 0 }); held = st; s.acted = 1; }
    play(c, s, a, first);
    watch?.(s);
  };
  while (s.tick < VR_LAUNCH_TICKS - 1) tick(2, false);
  let last = 2;
  const over = () => s.ended !== 0 || s.tick >= VR_RUN_TICKS;
  while (!over()) {
    if (s.phase !== 1) { tick(2, false); last = 2; continue; }
    const path = plan.best(s), n = who.commit * who.grain;
    // Each change of move comes late by the slip of the hands; now and then a move is not made at all.
    const moves: [number, number][] = [];
    for (let i = 0, was = last; i < who.commit && i < path.length; i++) if (path[i] !== was || path[i]! >= 5) { was = path[i]!; if (r() >= who.lapse) moves.push([i * who.grain + Math.round(Math.abs(gauss()) * who.slip), was]); }
    for (let i = 0; i < n && !over(); i++) {
      let first = false;
      for (const m of moves) if (m[0] === i) { last = m[1]; first = true; }
      tick(last, first);
      if (s.phase !== 1) break;
    }
  }
  if (!s.ended) { s.ended = 3; s.endTick = s.tick; }
  return { s, events };
}
void VR_BALL; void VR_FORWARD; void VR_ROAD; void vrGirth;
