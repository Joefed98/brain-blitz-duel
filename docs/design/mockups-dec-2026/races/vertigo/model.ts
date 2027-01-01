/**
 * Vertigo on paper: a heavy ball and two whole courses (a drawing tool, never the game's sim). The game's own units (the road is about two
 * across, the ball 0.3 in radius), seconds. A player's race is the pieces of the ways they take, end to end; `u` is across the road,
 * right positive, and on a rounded stretch it carries on round the edge to the underside.
 */
import type { Sim, Who } from "../_rig/plan";

export const DT = 1 / 60, BALL = 0.3, EDGE = 0.3;
export interface Piece { len: number; k: number; hw: number; down: number; kind: "road" | "gap" | "round"; kerb: boolean; strip?: [number, number]; under?: [number, number]; wall?: { at: number; door: number }; part: number }
export interface Way { name: string; level: number; pieces: Piece[] }
export interface Part { name: string; skill: string; ways: Way[] }
export interface Course { level: "normal" | "expert"; base: number; parts: Part[] }

export const P = {
  steer: 9.4, heavy: 0.62, settle: 1.5, pull: 1.35, keep: 0.085, slope: 5.2, scrub: 0.85, strip: 3.4,
  shallow: 20, square: 40, hop: 3.3, g: 8.2, hopCost: 0.22, back: 0.6, hook: 12, hookFor: 0.8, run: 2.6, grip: 4.3, door: 3.3,
  hold: [0.5, 0.75, 1, 1.25, 1.5],
};
export function course(level: "normal" | "expert"): Course {
  const X = level === "expert", W = X ? 0.86 : 1.08, N = X ? 0.6 : 0.78, parts: Part[] = [];
  const r = (len: number, o: Partial<Piece> = {}): Piece => ({ len, k: 0, hw: W, down: 0.03, kind: "road", kerb: false, part: parts.length, ...o });
  const gap = (len: number, drop = 0.25): Piece => r(len, { kind: "gap", down: drop / len });
  const wrap = (len: number, o: Partial<Piece> = {}): Piece => r(len, { kind: "round", hw: X ? 0.62 : 0.74, ...o });
  const S: [number, number] = [-0.3, 0.3], sharp = X ? 0.46 : 0.36;
  const add = (name: string, skill: string, ways: Way[]) => parts.push({ name, skill, ways });
  add("Roll out", "Feel the weight", [{ name: "one way", level: 1, pieces: [r(10, { kerb: true, down: 0.12 }), r(8, { k: 0.13, down: 0.1, kerb: true }), r(6), r(8, { k: X ? -0.24 : -0.17, kerb: true }), r(8, { strip: S })] }]);
  add("Kerbed bends", "Kerb shots", [{ name: "one way", level: 1, pieces: [r(4, { kerb: true }), r(3.4, { k: sharp, kerb: true }), r(5, { kerb: true }), r(3.4, { k: -sharp, kerb: true }), r(5, { kerb: true }), r(3.4, { k: sharp * 1.1, kerb: true }), ...(X ? [r(4, { kerb: true }), r(3.2, { k: -sharp * 1.2, kerb: true })] : []), r(6, { kerb: true })] }]);
  add("Stepping stones", "Hop, and back spin to stop short", [
    { name: "hop the stones", level: 0, pieces: [r(4), gap(2.0), r(X ? 2.6 : 3.2), r(1.8, { k: X ? 0.62 : 0.5 }), r(3), gap(2.0), r(X ? 2.6 : 3.2), r(1.8, { k: X ? -0.62 : -0.5 }), r(5)] },
    { name: "round the shelf", level: 1, pieces: [r(5), r(7, { k: -0.16, kerb: true }), r(9, { k: 0.17, kerb: true }), r(8, { k: 0.05, kerb: true }), r(7)] }]);
  add("Three roads", "Pick your height", [
    { name: "low road", level: 0, pieces: [r(4), gap(2.4, 0.7), r(7, { hw: N, strip: S, down: 0.06 }), r(5, { k: 0.12, hw: N }), r(8, { hw: N, strip: S }), r(5, { k: -0.12, hw: N }), r(6, { hw: N }), r(6, { down: -0.1 })] },
    { name: "middle road", level: 1, pieces: [r(8), r(6, { k: 0.18, kerb: true }), r(9, { strip: [0.2, 0.7] }), r(7, { k: -0.22, kerb: true }), r(8), r(5, { k: 0.09, kerb: true }), r(5)] },
    { name: "high road", level: 2, pieces: [r(8, { down: -0.12, kerb: true }), r(10, { k: 0.12, kerb: true }), r(14, { k: -0.12, kerb: true }), r(10, { k: 0.1, kerb: true }), r(8, { down: 0.12, kerb: true }), r(6, { kerb: true })] }]);
  add("The wall", "Over the edge", [
    { name: "underneath", level: 1, pieces: [r(6, { strip: S }), wrap(X ? 17 : 18, { wall: { at: X ? 6.5 : 7.5, door: 0.42 }, under: [6, 12] }), ...(X ? [r(3), wrap(16, { wall: { at: 6, door: -0.4 }, under: [5, 10] })] : []), r(7)] },
    { name: "through the door", level: 1, pieces: [r(6, { strip: S }), wrap(X ? 17 : 18, { wall: { at: X ? 6.5 : 7.5, door: 0.42 }, under: [6, 12] }), ...(X ? [r(3), wrap(16, { wall: { at: 6, door: -0.4 }, under: [5, 10] })] : []), r(7)] }]);
  add("The corner", "Side spin to hook round", [
    { name: "hop the corner", level: 0, pieces: [r(6, { down: 0.08 }), gap(2.6, 0.5), r(1.2), r(3, { k: X ? 0.44 : 0.4 }), r(7), gap(2.6, 0.4), r(1.2), r(3, { k: X ? -0.44 : -0.4 }), r(6)] },
    { name: "the long bend", level: 1, pieces: [r(8), r(12, { k: 0.18, kerb: true }), r(9, { kerb: true }), r(12, { k: -0.18, kerb: true }), r(6)] }]);
  add("The climb and the slide", "Keep what the hill gives", [{ name: "one way", level: 2, pieces: [r(9, { down: -0.16, kerb: true }), r(6, { k: 0.14, kerb: true }), r(16, { down: 0.24, kerb: true, strip: X ? undefined : [-0.7, -0.2] }), r(4, { k: -sharp, kerb: true }), r(5, { kerb: true }), r(4, { k: sharp, kerb: true }), r(6)] }]);
  add("Three roads again", "Choose at speed", [
    { name: "low road", level: 0, pieces: [r(4), gap(2.6, 0.8), r(6, { hw: N, strip: S }), r(5, { k: -0.13, hw: N }), r(5, { hw: N }), gap(2.3), r(8, { hw: N, strip: S }), r(5, { k: 0.13, hw: N }), r(7, { down: -0.1 })] },
    { name: "middle road", level: 1, pieces: [r(6), r(4, { k: -0.26, kerb: true }), r(9, { strip: [-0.7, -0.2] }), r(5, { k: 0.3, kerb: true }), r(7), r(4, { k: -0.2, kerb: true }), r(8)] },
    { name: "high road", level: 2, pieces: [r(8, { down: -0.12, kerb: true }), r(11, { k: -0.12, kerb: true }), r(12, { k: 0.12, kerb: true }), r(12, { k: -0.05, kerb: true }), r(8, { down: 0.12, kerb: true }), r(4)] }]);
  add("Under and home", "Over the edge, and forward spin off the last drop", [
    { name: "underneath", level: 1, pieces: [wrap(X ? 24 : 22, { wall: { at: X ? 6 : 8, door: -0.42 }, under: [6, X ? 18 : 16] }), r(5, { down: 0.1 }), gap(2.6, 0.9), r(14, { strip: X ? undefined : S }), r(9)] },
    { name: "through the door", level: 1, pieces: [wrap(X ? 24 : 22, { wall: { at: X ? 6 : 8, door: -0.42 }, under: [6, X ? 18 : 16] }), r(5, { down: 0.1 }), gap(2.6, 0.9), r(14, { strip: X ? undefined : S }), r(9)] }]);
  parts.forEach((p, i) => p.ways.forEach((w) => w.pieces.forEach((q) => (q.part = i))));
  return { level, base: X ? 4.55 : 4.05, parts };
}
export interface Track { pieces: Piece[]; ends: number[]; len: number; partEnd: number[] }
export function track(c: Course, take: number[]): Track {
  const pieces: Piece[] = [], partEnd: number[] = [];
  c.parts.forEach((p, i) => { pieces.push(...p.ways[Math.min(p.ways.length - 1, take[i]!)]!.pieces); partEnd.push(pieces.reduce((a, q) => a + q.len, 0)); });
  let e = 0; const ends = pieces.map((p) => (e += p.len));
  return { pieces, ends, len: e, partEnd };
}
/** spin: 0 none, 1 forward, 2 back, 3 left, 4 right. what: the last thing that happened (1 kerb shot, 2 rub, 3 square kerb, 4 fall, 5 landing, 6 door, 7 bump of the wall). */
export interface S { t: number; s: number; u: number; v: number; vu: number; h: number; vh: number; air: boolean; spin: number; hook: number; side: number; steer: number; i: number; hold: number; safe: number; falls: number; shots: number; squares: number; unders: number; hops: number; spins: number; hit: number; what: number; fallSide: number; where: string }
export const start = (): S => ({ t: 0, s: 0.6, u: 0, v: 0.8, vu: 0, h: 0, vh: 0, air: false, spin: 0, hook: 0, side: 0, steer: 0, i: 0, hold: 0, safe: 0, falls: 0, shots: 0, squares: 0, unders: 0, hops: 0, spins: 0, hit: -9, what: 0, fallSide: 1, where: "" });
/** The way round a rounded stretch: its whole girth, and whether a place on it is the underside. */
export const girth = (hw: number) => 4 * hw + 2 * Math.PI * EDGE;
export const ring = (u: number, hw: number) => { const g = girth(hw); return ((((u + g / 2) % g) + g) % g) - g / 2; };
export const under = (u: number, hw: number) => Math.abs(ring(u, hw)) > hw + Math.PI * EDGE * 0.5;
const mark = (s: S, w: number) => { s.hit = s.t; s.what = w; };
/** Moves: 0..4 steer (hard left, left, straight, right, hard right); 5 hop; 6 forward spin, 7 back, 8 left, 9 right (in the air). */
export const STEER = [-1, -0.5, 0, 0.5, 1];
export function stepBall(tr: Track, base: number, s: S, act: number): void {
  s.t += DT;
  if (s.hold > 0) { s.hold -= DT; if (s.hold <= 0) { s.v = 1.6; s.safe = 0.9; s.u = 0; s.vu = 0; s.h = 0; } return; }
  if (s.safe > 0) s.safe -= DT;
  const p = tr.pieces[s.i]!, a = act < 5 ? STEER[act]! : 0;
  s.steer += (a - s.steer) * Math.min(1, DT * 9);
  if (s.air) {
    if (act >= 6 && !s.spin) { s.spin = act - 5; s.spins++; }
    s.vu -= p.k * s.v * s.v * DT;
    s.vh -= P.g * DT; s.h += s.vh * DT;
  } else {
    if (act === 5 && !under(s.u, p.hw)) { s.air = true; s.vh = P.hop; s.hops++; s.v -= P.hopCost; s.spin = 0; }
    s.hook = Math.max(0, s.hook - DT);
    const force = (P.steer - P.heavy * s.v) * s.steer + (s.hook > 0 ? P.hook * s.side : 0);
    s.vu += (force - p.k * s.v * s.v - P.settle * s.vu) * DT;
    s.v += (s.v < base ? P.pull * (1 - s.v / base) + 0.25 + (s.v < 3 ? 2.2 : 0) : -P.keep * (s.v - base)) * DT + P.slope * p.down * DT - P.scrub * s.steer * s.steer * (s.hook > 0 ? 0 : 1) * DT;
    if (p.strip && s.u > p.strip[0] - 0.12 && s.u < p.strip[1] + 0.12) s.v += P.strip * DT * Math.max(0, 1 - s.v / (base * 1.75));
    if (p.under && under(s.u, p.hw)) { const o = s.s - (tr.ends[s.i]! - p.len); if (o > p.under[0] && o < p.under[1]) s.v += P.strip * 1.2 * DT * Math.max(0, 1 - s.v / (base * 1.85)); }
  }
  s.v = Math.max(0.6, s.v);
  const was = s.s, inside = under(s.u, p.hw);
  s.s += s.v * DT; s.u += s.vu * DT;
  // The wall across a rounded stretch: under it, through its door, or into it.
  if (p.wall) {
    const w = tr.ends[s.i]! - p.len + p.wall.at;
    if (was < w && s.s >= w && Math.abs(ring(s.u, p.hw)) < p.hw + 0.35) {
      if (Math.abs(s.u - p.wall.door) < 0.26 || s.safe > 0) { s.v = Math.min(s.v, P.door); mark(s, 6); }
      else return lose(s, tr, 7);
    }
  }
  if (s.s >= tr.ends[s.i]! && s.i < tr.pieces.length - 1) {
    const n = tr.pieces[s.i + 1]!;
    if (p.kind === "round") { if (under(s.u, p.hw)) return lose(s, tr, 4); s.u = ring(s.u, p.hw); }
    s.i++;
    if (p.kind === "gap" && s.h <= -0.05 - p.down * p.len && s.safe <= 0) return lose(s, tr, 4);
    if (p.kind === "gap") s.h += p.down * p.len;
    void n;
  }
  const q = tr.pieces[s.i]!;
  if (q.kind === "gap") { if (!s.air) { s.air = true; s.vh = 0; } if (s.h < -(q.down * q.len) - 0.5 && s.safe <= 0) return lose(s, tr, 4); return; }
  if (s.air && s.h <= 0 && s.vh < 0) {
    const fell = -s.vh; s.air = false; s.h = 0; s.vh = 0; mark(s, 5);
    if (s.spin === 1) s.v += P.run * Math.max(0.1, (fell - P.hop) * 0.55 + 0.1);
    if (s.spin === 2) s.v = Math.max(2, s.v * P.back);
    if (s.spin > 2) { s.hook = P.hookFor; s.side = s.spin === 3 ? -1 : 1; }
    s.spin = 0;
  }
  if (s.air) return;
  if (q.kind === "round") {
    if (inside !== under(s.u, q.hw) && !inside) s.unders++;
    // Round the edge the road only holds a ball that is quick enough.
    if (Math.abs(ring(s.u, q.hw)) > q.hw && s.v < P.grip) return lose(s, tr, 4);
    return;
  }
  const lim = q.hw - (q.kerb ? BALL : 0);
  if (Math.abs(s.u) <= lim) return;
  const e = Math.sign(s.u);
  if (!q.kerb) { if (s.safe > 0) { s.u = e * lim; s.vu = 0; return; } s.fallSide = e; return lose(s, tr, 4); }
  const out = s.vu * e, deg = (Math.atan2(out, s.v) * 180) / Math.PI;
  s.u = e * lim;
  if (out <= 0) return;
  if (deg > P.square && s.safe <= 0) { s.fallSide = e; return lose(s, tr, 4); }
  if (deg > P.shallow) { s.v *= 0.62; s.vu = -out * 0.35 * e; s.squares++; mark(s, 3); return; }
  if (out > 0.9) { if (Math.abs(q.k) < 0.1) s.v *= 0.96; s.vu = -out * 0.92 * e; s.shots++; mark(s, 1); return; }
  s.vu = 0; s.v = Math.max(1.5, s.v - 0.1); if (s.t - s.hit > 0.3) mark(s, 2);
}
function lose(s: S, tr: Track, why: number) {
  s.where = `${tr.pieces[s.i]!.part + 1}${tr.pieces[s.i]!.kind}@${(s.s - tr.ends[s.i]! + tr.pieces[s.i]!.len).toFixed(1)} u${s.u.toFixed(2)} v${s.v.toFixed(1)}`;
  s.hold = P.hold[Math.min(4, s.falls)]!; s.falls++; s.v = 0; s.vu = 0; mark(s, why); s.air = false; s.spin = 0; s.hook = 0; s.vh = 0; s.steer = 0;
  const p = tr.pieces[s.i]!;
  // Back on the road where it went over; past the gap, or past the wall by its door.
  if (p.kind === "gap" && s.i < tr.pieces.length - 1) { s.s = tr.ends[s.i]! + 0.1; s.i++; }
  if (p.wall && Math.abs(s.s - (tr.ends[s.i]! - p.len + p.wall.at)) < 0.3) s.s = tr.ends[s.i]! - p.len + p.wall.at + 0.1;
}
export function sim(c: Course, who: Who): Sim<S> & { tr: Track } {
  const tr = track(c, who.take as number[]), spins = (who.spins as number[]) ?? [];
  const next = (s: S) => tr.pieces[s.i + 1];
  return {
    tr,
    acts(s) {
      if (s.air) return s.spin || !spins.length ? [2] : [2, ...spins];
      const p = tr.pieces[s.i]!, left = tr.ends[s.i]! - s.s, st = who.fine ? [0, 1, 2, 3, 4] : [0, 2, 4];
      return next(s)?.kind === "gap" && left < 1.6 && p.kind !== "gap" ? [...st, 5] : st;
    },
    step: (s, a) => stepBall(tr, c.base, s, a),
    clone: (s) => ({ ...s }),
    done: (s) => s.s >= tr.len - 0.2,
    key: (s) => ((((Math.floor(s.u / 0.13) + 60) * 40 + Math.floor(s.vu / 0.5) + 20) * 24 + Math.floor(s.v / 0.35)) * 12 + (s.air ? 5 + s.spin : Math.ceil(s.hook * 4))) * 4 + Math.min(3, s.falls % 4),
    worth(s) {
      const p = tr.pieces[s.i]!;
      let w = s.s * 10 + s.v * (who.greed as number) - s.falls * 170;
      if (p.kind === "round") {
        const o = s.s - (tr.ends[s.i]! - p.len), at = p.wall?.at ?? 0, u = ring(s.u, p.hw);
        if (who.wraps) { const far = o > p.len - 6 ? Math.max(0, Math.abs(u + s.vu * 0.2) - 0.2) * 26 : 0; w -= far; if (o < at && !under(s.u, p.hw)) w += Math.min(o, Math.abs(u)) * 2; }
        else if (o < at) w -= Math.abs(u - (p.wall?.door ?? 0)) * 9; else w -= Math.abs(u) * 2;
      } else { const room = p.hw - Math.abs(s.u + (who.fine ? s.vu * (s.air ? 0.3 : 0.18) : 0)), m = who.margin as number; if (!p.kerb || !who.fine || s.air) w -= Math.max(0, m - room) * 24; }
      return w;
    },
  };
}
const base = { grain: 6, commit: 3 }, all = [6, 7, 8, 9], short = [0, 0, 0, 0, 0, 0, 0, 0, 0];
export const PLAYERS: Record<string, Who> = {
  best: { ...base, id: "best", ahead: 1.9, beam: 260, slip: 0, lapse: 0, fine: true, spins: all, wraps: true, greed: 8, margin: 0.12, take: short },
  master: { ...base, id: "master", ahead: 1.7, beam: 150, slip: 0.7, lapse: 0.004, fine: true, spins: all, wraps: true, greed: 7, margin: 0.22, take: short },
  good: { ...base, id: "good", ahead: 1.25, beam: 60, slip: 2.6, lapse: 0.02, fine: true, spins: [6, 7], wraps: false, greed: 4, margin: 0.4, take: [0, 0, 0, 1, 1, 1, 0, 1, 1] },
  beginner: { ...base, id: "beginner", ahead: 0.95, beam: 18, grain: 8, slip: 5, lapse: 0.05, fine: false, spins: [], wraps: false, greed: 0, margin: 0.5, take: [0, 0, 1, 2, 1, 1, 0, 2, 1] },
  safe: { ...base, id: "safe", ahead: 1.9, beam: 260, slip: 0, lapse: 0, fine: true, spins: all, wraps: false, greed: 8, margin: 0.12, take: [0, 0, 1, 2, 1, 1, 0, 2, 1] },
  nospin: { ...base, id: "nospin", ahead: 1.9, beam: 260, slip: 0, lapse: 0, fine: true, spins: [], wraps: true, greed: 8, margin: 0.12, take: short },
  noedge: { ...base, id: "noedge", ahead: 1.9, beam: 260, slip: 0, lapse: 0, fine: true, spins: all, wraps: false, greed: 8, margin: 0.12, take: [0, 0, 0, 0, 1, 0, 0, 0, 1] },
};
