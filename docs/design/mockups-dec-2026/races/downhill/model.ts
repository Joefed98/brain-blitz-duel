/**
 * Downhill on paper: a skier with weight and two whole mountains (a drawing tool, never the game's sim). Metres and seconds: `s` down the
 * hill, `x` across it. A turn is an edge rolled on: slowly it carves and keeps its speed, jerked it skids, turns quicker and pays for it.
 */
import type { Sim, Who } from "../_rig/plan";

export const DT = 1 / 60, HALF = 22;
export interface Gate { s: number; x: number; hw: number; part: number; col: "r" | "b"; slalom?: boolean }
export interface Lip { s: number; k: number }
export interface Way { name: string; gates: Gate[]; lips: Lip[] }
export interface Part { name: string; skill: string; s0: number; s1: number; slope: [number, number][]; ways: Way[] }
export interface Course { level: "normal" | "expert"; len: number; parts: Part[]; slope(s: number): number; y(s: number): number }

export const P = {
  g: 9.81, mu: 0.035, up: 0.0046, tuck: 0.0026, slow: 2.6, fast: 7.5, radius: 13, tuckTurn: 0.45, grip: 15, skidFor: 0.42, skid: 5.4, slide: 0.62,
  push: 1.75, pushTop: 9.5, beat: 0.62, missed: 2, near: 0.62, block: 0.35, blockGain: 0.55, hold: [0.5, 0.75, 1, 1.25, 1.5], air: 0.034, land: 0.05,
};
export function course(level: "normal" | "expert"): Course {
  const X = level === "expert", parts: Part[] = [];
  let s = 0, n = 0;
  const part = (name: string, len: number, skill: string, slope: [number, number][], ways: { name: string; gates: [number, number, number, boolean?][]; lips?: [number, number][] }[]) => {
    const i = parts.length;
    parts.push({ name, skill, s0: s, s1: s + len, slope: slope.map(([a, b]) => [s + a * len, b]), ways: ways.map((w) => ({ name: w.name, lips: (w.lips ?? []).map(([a, k]) => ({ s: s + a, k })), gates: w.gates.map(([a, x, hw, sl]) => ({ s: s + a, x, hw, part: i, col: n++ % 2 ? "b" : "r", slalom: sl })) })) });
    s += len;
  };
  /** Gates swung from side to side: from, how many, how far apart, how far across, how wide. */
  const swing = (from: number, count: number, gap: number, wide: number, hw: number, side = 1, mid = 0, sl = false): [number, number, number, boolean?][] => Array.from({ length: count }, (_, i) => [from + i * gap, mid + side * (i % 2 ? -1 : 1) * wide, hw, sl]);
  part("The hut", 76, "Push", [[0, 0.05], [0.3, 0.08], [1, 0.18]], [{ name: "one way", gates: [[62, 0, 5]] }]);
  part("The wide gates", X ? 345 : 350, "Carve", [[0, 0.2], [0.5, 0.23], [1, 0.2]], [{ name: "one way", gates: swing(40, X ? 7 : 7, X ? 43 : 44, X ? 8.5 : 7.5, X ? 3.6 : 4) }]);
  part("The rolls", 230, "Crouch before the lip", [[0, 0.16], [0.4, 0.2], [1, 0.22]], [
    { name: "over the lips", gates: [[30, -4, 3.6], [110, 4, 3.6], [180, -3, 3.6]], lips: [[62, 1], [132, 1.15], [205, X ? 1.35 : 1.2]] },
    { name: "round them", gates: [[45, 14, 4], [110, 17, 4], [180, 15, 4]], lips: [] }]);
  part("The pitch", X ? 270 : 250, "Set the edge early", [[0, 0.24], [0.2, 0.36], [0.8, 0.36], [1, 0.22]], [
    { name: "the chute", gates: swing(40, X ? 6 : 5, X ? 38 : 42, X ? 5.5 : 5, X ? 3 : 3.4, -1, -6), lips: [] },
    { name: "round the trees", gates: X ? [[45, 9, 4], [95, 17, 4], [150, 8, 4], [215, 6, 4]] : [[50, 9, 4.4], [110, 16, 4.4], [190, 5, 4.4]] }]);
  part("The slalom", X ? 227 : 225, "Block the poles", [[0, 0.19], [1, 0.19]], [{ name: "one way", gates: swing(26, X ? 14 : 13, X ? 14 : 15.5, X ? 2.4 : 2.2, X ? 2 : 2.2, 1, 0, true) }]);
  part("The village", X ? 265 : 310, "Tuck", [[0, 0.17], [0.6, 0.15], [1, 0.1]], [{ name: "one way", gates: [[50, 5, 5], [130, -5, 5], [200, 3, 5], ...(X ? [] : [[262, -4, 5]])] as any, lips: [[222, 0.9]] }]);
  const pts = parts.flatMap((p) => p.slope), slope = (a: number) => { for (let i = 1; i < pts.length; i++) if (a <= pts[i]![0]) { const [p, q] = [pts[i - 1]!, pts[i]!]; return p[1] + (q[1] - p[1]) * ((a - p[0]) / Math.max(1e-6, q[0] - p[0])); } return pts.at(-1)![1]; };
  const ys = [0]; for (let i = 1; i <= s + 60; i++) ys.push(ys[i - 1]! - slope(i));
  return { level, len: s, parts, slope, y: (a) => ys[Math.max(0, Math.min(ys.length - 1, Math.round(a)))]! };
}
/** what: 1 skid, 2 block, 3 straddled or hit upright, 4 missed gate, 5 push, 6 took off high, 7 took off low, 8 landed. */
export interface S { t: number; clock: number; s: number; x: number; v: number; th: number; edge: number; tuck: number; tuckAt: number; skid: number; push: number; air: number; low: number; g: number; l: number; hold: number; safe: number; crashes: number; missed: number; blocks: number; skids: number; pushes: number; hit: number; what: number; side: number; skidT: number }
export const start = (): S => ({ t: 0, clock: 0, s: 0, x: 0, v: 0, th: 0, edge: 0, tuck: 0, tuckAt: -9, skid: 0, push: -9, air: 0, low: 0, g: 0, l: 0, hold: 0, safe: 0, crashes: 0, missed: 0, blocks: 0, skids: 0, pushes: 0, hit: -9, what: 0, side: 0, skidT: 0 });
const mark = (q: S, w: number) => { q.hit = q.t; q.what = w; };
/** Moves: 0..4 the edge (jerk left, roll left, hold, roll right, jerk right); +5 the same in a tuck; 10 let the edge go flat; 11 the same in a tuck; 12 push. */
export function step(c: Course, gates: Gate[], lips: Lip[], q: S, act: number): void {
  q.t += DT; q.clock += DT;
  if (q.hold > 0) { q.hold -= DT; if (q.hold <= 0) { q.v = 3; q.safe = 1; q.th = 0; q.edge = 0; } return; }
  if (q.safe > 0) q.safe -= DT;
  const tuck = (act >= 5 && act < 10) || act === 11 ? 1 : 0, e = act === 12 || act >= 10 ? 0 : act % 5 - 2, flat = act >= 10;
  if (tuck && !q.tuck) q.tuckAt = q.t;
  q.tuck = tuck;
  const sl = c.slope(q.s);
  if (q.air > 0) {
    q.air -= DT; q.v += (P.g * sl * 0.35 - P.up * 0.9 * q.v * q.v) * DT;
    if (q.air <= 0) { mark(q, 8); if (!q.low) q.v *= 1 - P.land; }
  } else {
    if (flat) q.edge -= Math.sign(q.edge) * Math.min(Math.abs(q.edge), P.slow * 1.3 * DT);
    else {
      const jerk = Math.abs(e) === 2, r = (jerk ? P.fast : Math.abs(e) * P.slow) * DT * Math.sign(e);
      const was = q.edge; q.edge = Math.max(-1, Math.min(1, q.edge + r));
      if (jerk && Math.abs(q.edge - was) > 0.02 && q.v > 6) { if (q.skid <= 0) { q.skids++; mark(q, 1); } q.skid = P.skidFor; q.side = Math.sign(e); }
    }
    let k = q.edge / P.radius * (tuck ? P.tuckTurn : 1);
    const a = q.v * q.v * Math.abs(k);
    if (a > P.grip) { k *= P.grip / a; q.v -= (a - P.grip) * 0.22 * DT; } // more edge than the snow will hold: it washes out
    if (q.skid > 0) { q.skid -= DT; q.skidT += DT; q.v -= P.skid * DT * Math.min(1, q.v / 12); k *= 1 + P.slide; }
    q.th += q.v * k * DT; q.th = Math.max(-1.25, Math.min(1.25, q.th)); q.th -= q.th * 0.12 * DT;
    if (act === 12) {
      q.th *= 0.97;
      const since = q.t - q.push;
      if (since > 0.4) { const beat = since > 3 ? 0.8 : since < 0.55 ? 0.05 : Math.max(0.15, 1 - Math.abs(since - P.beat) * 2.6); q.v += P.push * beat * Math.max(0, 1 - q.v / P.pushTop); q.push = q.t; q.pushes++; mark(q, 5); }
    }
    q.v += (P.g * (sl * Math.cos(q.th) - P.mu) - (tuck ? P.tuck : P.up) * q.v * q.v) * DT;
    if (Math.abs(q.x) > HALF) q.v -= 9 * DT; // the soft snow by the trees
    if (q.t - q.push > 1.2 && q.v < 1.2) q.v += 0.8 * DT;
  }
  q.v = Math.max(0, q.v);
  const s0 = q.s, x0 = q.x;
  q.s += q.v * Math.cos(q.th) * DT; q.x += q.v * Math.sin(q.th) * DT; q.x = Math.max(-HALF - 3, Math.min(HALF + 3, q.x));
  const lip = lips[q.l];
  if (lip && q.s >= lip.s) {
    q.l++;
    if (q.v > 11) { const press = q.t - q.tuckAt, held = q.tuck; q.low = held && press < 0.4 ? 1 : 0; q.air = P.air * q.v * lip.k * (q.low ? 0.28 : held ? 0.8 : 1.15); mark(q, q.low ? 7 : 6); }
  }
  const g = gates[q.g];
  if (g && q.s >= g.s) {
    q.g++;
    const x = x0 + (q.x - x0) * ((g.s - s0) / Math.max(1e-6, q.s - s0)), o = x - g.x, out = Math.abs(o);
    if (out > g.hw) { q.missed++; q.clock += P.missed; mark(q, 4); }
    else if (out > g.hw - P.near && q.safe <= 0) {
      // Boots inside the pole: leant in over it, it goes flat; upright, it stops him.
      const toward = q.edge * Math.sign(o);
      q.side = Math.sign(o);
      if (toward > P.block || q.air > 0) { q.blocks++; if (g.slalom && q.air <= 0 && q.skid <= 0) q.v += P.blockGain; mark(q, 2); } else return fall(q);
    }
  }
}
function fall(q: S) { q.hold = P.hold[Math.min(4, q.crashes)]!; q.crashes++; q.v = 0; q.th = 0; q.edge = 0; q.air = 0; q.skid = 0; mark(q, 3); }
export function line(c: Course, take: number[]) { const w = c.parts.map((p, i) => p.ways[Math.min(p.ways.length - 1, take[i]!)]!); return { gates: w.flatMap((v) => v.gates), lips: w.flatMap((v) => v.lips) }; }
export function sim(c: Course, who: Who): Sim<S> {
  const { gates, lips } = line(c, who.take as number[]), acts = who.acts as number[];
  return {
    acts: (q) => (q.air > 0 || q.hold > 0 ? [2] : q.v < P.pushTop - 0.5 && q.t - q.push > (who.beat as number) ? [12] : q.v < 6 ? [0, 2, 4, 10] : acts),
    step: (q, a) => step(c, gates, lips, q, a),
    clone: (q) => ({ ...q }),
    done: (q) => q.s >= c.len,
    key: (q) => ((((Math.floor(q.x / 0.6) + 60) * 40 + Math.floor(q.th / 0.09) + 20) * 14 + Math.floor((q.edge + 1) / 0.25)) * 20 + Math.floor(q.v / 1.6)) * 4 + q.tuck * 2 + (q.skid > 0 ? 1 : 0),
    worth(q) {
      const g = gates[q.g];
      let w = q.s * 1 + q.v * q.v * (who.greed as number) - q.crashes * 60 - q.missed * 45 - Math.max(0, Math.abs(q.x) - HALF + 2) * 4;
      if (q.what === 2 && q.t - q.hit < 0.05) w += 0;
      if (g) { // heading for the inside of the next gate, and turned ready for the one after
        const d = Math.max(4, g.s - q.s), n = gates[q.g + 1], side = n ? Math.sign(n.x - g.x) : 0, aim = g.x + side * (g.hw - (who.room as number));
        const over = Math.abs(q.x + Math.tan(q.th) * d - aim); w -= over * (who.care as number) * Math.min(1, 24 / d);
      }
      return w;
    },
  };
}
const every = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11], calm = [0, 1, 2, 3, 4, 10, 7, 11], short = [0, 0, 0, 0, 0, 0];
export const PLAYERS: Record<string, Who> = {
  best: { id: "best", ahead: 2.4, beam: 300, grain: 6, commit: 3, slip: 0, lapse: 0, acts: every, beat: 0.6, greed: 0.03, room: 0.4, care: 0.7, take: short },
  master: { id: "master", ahead: 2.1, beam: 110, grain: 6, commit: 3, slip: 0.8, lapse: 0.002, acts: every, beat: 0.62, greed: 0.028, room: 0.65, care: 0.7, take: short },
  good: { id: "good", ahead: 1.8, beam: 60, grain: 6, commit: 3, slip: 1.6, lapse: 0.012, acts: calm, beat: 0.75, greed: 0.015, room: 1.3, care: 0.8, take: [0, 0, 0, 0, 0, 0] },
  beginner: { id: "beginner", ahead: 1.6, beam: 22, grain: 8, commit: 3, slip: 3, lapse: 0.035, acts: [0, 1, 2, 3, 4, 10], beat: 0.95, greed: 0, room: 2.4, care: 0.9, take: [0, 0, 1, 1, 0, 0] },
  nocarve: { id: "nocarve", ahead: 2.4, beam: 300, grain: 6, commit: 3, slip: 0, lapse: 0, acts: [0, 2, 4, 5, 7, 9, 10, 11], beat: 0.6, greed: 0.03, room: 0.4, care: 0.7, take: short },
  notuck: { id: "notuck", ahead: 2.4, beam: 300, grain: 6, commit: 3, slip: 0, lapse: 0, acts: [0, 1, 2, 3, 4, 10], beat: 0.6, greed: 0.03, room: 0.4, care: 0.7, take: short },
  noblock: { id: "noblock", ahead: 2.4, beam: 300, grain: 6, commit: 3, slip: 0, lapse: 0, acts: every, beat: 0.6, greed: 0.03, room: 1.1, care: 0.7, take: short },
  nopush: { id: "nopush", ahead: 2.4, beam: 300, grain: 6, commit: 3, slip: 0, lapse: 0, acts: every, beat: 1.5, greed: 0.03, room: 0.4, care: 0.7, take: short },
};
