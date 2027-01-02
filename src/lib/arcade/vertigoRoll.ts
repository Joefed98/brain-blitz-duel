/**
 * Vertigo, vertigoRev 4: the rolling race (31 Dec 2026; docs/build-dec-2026/races-final-dec31.md, docs/arcade-standard/vertigo.md
 * "vertigoRev 4"). A heavy ball on a course of three heights: steer, hop, spin in the air, shoot off the kerbs, go over the edge
 * and run along underneath. Its own sim beside revs 1 to 3 (vertigo.ts), which it never touches; the course is vertigoRollCourse.ts.
 *
 * Whole numbers only. Distances are in 1/2^20 of a course unit (VR_U), speeds in those a tick, curves in 1/65536 of a radian a
 * unit. `at` is the way along the piece under the ball, `u` the place across it (right positive), `h` the height over the road's own
 * line (which runs straight from lip to lip over a gap). On a rounded slab `u` carries on round the edge to the underside, so the
 * same push always takes the ball the same way round.
 *
 * One input kind (k2), sent only when something changes: `a` the push held from then on (-100 to 100), `b` 1 to hop, `c` a spin
 * asked for (1 forward, 2 back, 3 left, 4 right). Art, sound and camera read the state and never write to it.
 */
import { inputRange, type ArcadeGame, type ArcadeInputEvent } from "./engine";
import { stdLine, stdPart, stdScore, stdSpeedInt, stdSum, type StdPart, type StdSpec } from "./arcadeStandard";
import { bandCurve, type BandParts } from "./scoreBands";
import { hashInts } from "./cards/cards";
import { VERTIGO_REV_LEVELS, VERTIGO_REV_ROLL, vgLevelOf, type VgLevel, VG_LEVEL_ORDER } from "./vertigo";
import { vrCourse, vrRules, VR_ALL, type VrCourse, type VrPiece } from "./vertigoRollCourse";

export { VERTIGO_REV_LEVELS, VERTIGO_REV_ROLL };
/** The stamps this sim plays. */
export type VrRev = 4 | 5;
export const vrRevOf = (rev: number | null | undefined): VrRev => ((rev ?? 4) >= VERTIGO_REV_LEVELS ? 5 : 4);
export const VR_RUN_TICKS = 60 * 90;
export const VR_INPUT = 2;
export const VR_U = 1 << 20;
const D = (units: number) => Math.round(units * VR_U);
/** Units a second as a speed; units a second a second as a push; a share a second as 1/65536 a tick. */
const V = (perSecond: number) => Math.round((perSecond * VR_U) / 60);
const A = (perSecond2: number) => Math.round((perSecond2 * VR_U) / 3600);
const R = (perSecond: number) => Math.round((perSecond * 65536) / 60);
const mul = (a: number, b: number) => Math.trunc((a * b) / 65536);

/** The ball's radius; the slab's rounded edge (its radius: the slab is twice this thick). */
export const VR_BALL = D(0.3);
export const VR_EDGE = D(0.4);
/** A kerb that starts on a piece is all the way in after this much of it. */
export const VR_FLARE = D(1.2);
/** Half the way round the edge of a slab, from its top to its underside (3.14159 × VR_EDGE). */
export const VR_RIM = D(1.256637);

/** The feel. Every number here is in course units and seconds. */
export const VR = {
  /** Sideways: the push at a standstill, how much of it each unit a second of speed takes away (its weight), and how fast it settles. */
  steer: A(9.4), heavy: R(0.62), settle: R(1.5), lag: R(9),
  /** Forwards: back up to the level's own speed, and the little lost above it. */
  pull: A(1.35), idle: A(0.25), push: A(1.9), pushTo: V(2.4), keep: R(0.06), slope: A(5.2), scrub: A(0.85), strip: A(4.6), least: V(0.6),
  /** The hop. */
  hop: V(3.3), g: A(8.2), hopCost: V(0.22), buffer: 7, coyote: 5,
  /** Back spin: down to `bite` and a tenth of what was over it, so it makes the corner however fast the ball came, and `gripFor` ticks of grip; then it unwinds, back to `give` of the speed it came with. */
  bite: V(2.1), gripFor: 96, grip: 114688, gripMost: V(3.1), give: 65536, unwind: A(4.2),
  /** Side spin: a push that lasts `hookFor` ticks. */
  hook: A(8), hookFor: 48,
  /** Forward spin: a little on the flat, more for each unit a second it comes down harder than a hop does. */
  runFlat: V(0.2), run: 91750, runMost: V(3.2),
  /** Kerbs: under 20° is a shot (a gain), to 40° costs a third, over it goes over the top. tan × 65536. */
  shallow: 23853, square: 54991, shotLeast: V(0.9), kick: V(0.8), kickMore: V(0.7), kickRest: 40, bounce: 60293, kerbTop: D(0.3),
  /** The speed that holds the ball to the edge and the underside; the slowest it goes round the edge itself. */
  hold: V(4.3), rimLeast: V(1.7),
  /** Through the wall's door. */
  door: V(2.5), doorHalf: D(0.28), wallReach: D(0.35),
  /** A crest throws the ball up if it falls away faster than this under it. */
  crest: V(1.15),
  back: V(1), safe: 60, runUp: D(5.5),
  /** How far a tick a ball that came down on a kerb rolls off it. */
  nudge: D(0.06),
} as const;
/** A fall's hold (ticks), the first to the fifth and after. */
export const VR_HOLD = [30, 45, 60, 75, 90] as const;
/** The launch: the ball waits this long at the start. */
export const VR_LAUNCH_TICKS = 40;

/* Pieces (vertigoRollCourse.ts). */
export const VR_ROAD = 0;
export const VR_GAP = 1;
export const VR_SLAB = 2;

/* What happened last (`ev`), for sounds and effects. */
export const VR_EV = { none: 0, shot: 1, rub: 2, square: 3, fall: 4, land: 5, door: 6, wall: 7, hop: 8, back: 9, hook: 10, run: 11, under: 12, over: 13, strip: 14, again: 15 } as const;
/* Spins. */
export const VR_FORWARD = 1;
export const VR_BACK = 2;
export const VR_LEFT = 3;
export const VR_RIGHT = 4;

export interface VrState {
  tick: number;
  /** 4, or 5: the same race on levels that really differ (its own level table, courses and speed line). */
  rev: VrRev;
  seed: number;
  lv: number;
  /** 0 waiting at the start, 1 rolling, 2 held after a fall. */
  phase: number;
  pi: number;
  at: number;
  u: number;
  v: number;
  vu: number;
  h: number;
  vh: number;
  air: number;
  /** The push asked for (-100 to 100) and the push there is (1/65536). */
  st: number;
  sr: number;
  spin: number;
  hook: number;
  side: number;
  bite: number;
  /** The speed back spin winds up and gives back as the ball rolls out of its bite. */
  wind: number;
  /** A hop asked for just before landing; ticks since the road ended with no hop; ticks since the last kerb shot. */
  buf: number;
  coy: number;
  rest: number;
  hold: number;
  safe: number;
  falls: number;
  /** The road the gap below came after, and whether the ball is over it by a hop of the player's own. */
  near: number;
  own: number;
  /** Where the last fall was: piece, along, across, height, and how it was moving. */
  fp: number;
  fa: number;
  fu: number;
  fh: number;
  fv: number;
  fvu: number;
  hops: number;
  spins: number;
  shots: number;
  bites: number;
  hooks: number;
  runs: number;
  unders: number;
  /** The ways taken, one digit in base 4 a fork (1 left, 2 middle, 3 right). */
  ways: number;
  ev: number;
  evT: number;
  /** How much of it: a shot's gain, a landing's speed down (speed units). */
  evN: number;
  /** The furthest reached, of VR_ALL. */
  best: number;
  acted: number;
  /** 0 running, 1 through the gate, 3 out of time. */
  ended: number;
  endTick: number;
  std: number;
}

export function vrInit(seed: number, level: VgLevel = "normal", rev: VrRev = 4): VrState {
  return {
    tick: 0, rev, seed, lv: VG_LEVEL_ORDER.indexOf(level), phase: 0, pi: 0, at: D(0.6), u: 0, v: 0, vu: 0, h: 0, vh: 0, air: 0,
    st: 0, sr: 0, spin: 0, hook: 0, side: 0, bite: 0, wind: 0, buf: 0, coy: 0, rest: 99, hold: 0, safe: 0, falls: 0, near: 0, own: 0, fp: 0, fa: 0, fu: 0, fh: 0, fv: 0, fvu: 0,
    hops: 0, spins: 0, shots: 0, bites: 0, hooks: 0, runs: 0, unders: 0, ways: 0, ev: 0, evT: -99, evN: 0, best: 0, acted: 0, ended: 0, endTick: 0, std: 1,
  };
}
export const vrCourseOf = (s: Pick<VrState, "seed" | "lv" | "rev">): VrCourse => vrCourse(s.seed, VG_LEVEL_ORDER[s.lv] ?? "normal", s.rev);

/** Half the road's width here (a fork widens along its length). */
export const vrHalf = (p: VrPiece, at: number): number => (p.hw === p.hw2 ? p.hw : p.hw + Math.trunc(((p.hw2 - p.hw) * at) / p.len));
/** All the way round a slab. */
export const vrGirth = (hw: number): number => 4 * hw + 2 * VR_RIM;
/** The same place on a slab, measured the short way from the middle of its top. */
export function vrRing(u: number, hw: number): number {
  const g = vrGirth(hw), half = g / 2;
  let q = (u + half) % g;
  if (q < 0) q += g;
  return q - half;
}
/** Past the middle of the edge: on the underside. */
export const vrUnder = (u: number, hw: number): boolean => Math.abs(vrRing(u, hw)) > hw + VR_RIM / 2;
/** How far along the whole course, of VR_ALL. */
export const vrProgress = (c: VrCourse, s: Pick<VrState, "pi" | "at">): number => {
  const p = c.pieces[s.pi]!;
  return p.p0 + Math.trunc(((p.p1 - p.p0) * Math.min(s.at, p.len)) / p.len);
};

function mark(s: VrState, ev: number, n = 0): void {
  s.ev = ev; s.evT = s.tick; s.evN = n;
}

function lose(c: VrCourse, s: VrState, ev: number): void {
  s.fp = s.pi; s.fa = s.at; s.fu = s.u; s.fh = s.h; s.fv = s.v; s.fvu = s.vu;
  s.hold = VR_HOLD[Math.min(VR_HOLD.length - 1, s.falls)]!;
  s.falls++;
  s.phase = 2;
  mark(s, ev);
  const own = s.own;
  s.own = 0;
  s.v = s.vu = s.h = s.vh = s.air = s.spin = s.hook = s.bite = s.wind = s.buf = s.coy = s.sr = 0;
  const p = c.pieces[s.pi]!;
  // Back on the road where it went over; past the wall it is back on the far side, and so past a gap it hopped for and fell
  // short of. A ball that only rolled off the end is back on the near side with a run at it: a race is never rolled home by falling.
  if (p.kind === VR_GAP) {
    if (own) { s.pi = p.nx[0]!.to; s.at = D(0.1); }
    else { s.pi = s.near; s.at = Math.max(0, c.pieces[s.near]!.len - VR.runUp); }
  }
  else if (p.walls) for (const w of p.walls) if (Math.abs(s.at - w.at) < D(0.3)) { s.at = w.at + D(0.1); break; }
  s.u = 0;
}

/** One tick of a run in place: the push held, a hop and a spin asked for (0 none). */
export function vrRoll(c: VrCourse, s: VrState, hop: number, spin: number): void {
  s.tick++;
  if (s.phase === 0) {
    if (s.tick < VR_LAUNCH_TICKS) return;
    s.phase = 1; s.v = V(0.8);
  }
  if (s.phase === 2) {
    if (--s.hold > 0) return;
    s.phase = 1; s.v = VR.back; s.safe = VR.safe;
    mark(s, VR_EV.again);
    return;
  }
  if (s.safe > 0) s.safe--;
  if (s.rest < 99) s.rest++;
  let p = c.pieces[s.pi]!, hw = vrHalf(p, s.at);
  const base = c.base, turn = mul(p.k, Math.trunc((s.v * s.v) / VR_U));
  s.sr += mul(Math.trunc((s.st * 65536) / 100) - s.sr, VR.lag);
  if (hop) s.buf = VR.buffer;
  const onRim = p.kind === VR_SLAB && Math.abs(vrRing(s.u, hw)) > hw;
  // The hop: from the road, or a moment after rolling off its end.
  if (s.buf > 0 && !onRim && (!s.air || s.coy > 0)) {
    s.air = 1; s.own = 1; s.coy = 0; s.buf = 0; s.spin = 0; s.vh = VR.hop; s.hops++;
    s.v -= VR.hopCost;
    mark(s, VR_EV.hop);
  }
  if (s.buf > 0) s.buf--;
  if (s.coy > 0) s.coy--;
  if (s.air) {
    if (spin && !s.spin) { s.spin = spin; s.spins++; }
    s.vu -= turn;
    // It flies straight on while the road turns away: never faster across than it was going.
    if (s.vu > s.v) s.vu = s.v; else if (s.vu < -s.v) s.vu = -s.v;
    s.vh -= VR.g;
    s.h += s.vh + mul(s.v, p.down);
  } else {
    if (s.hook > 0) s.hook--;
    if (s.bite > 0) s.bite--;
    else if (s.wind > 0 && s.v >= s.wind) s.wind = 0;
    // The push: less the faster it rolls, more while back spin bites.
    let push = mul(VR.steer - mul(s.v, VR.heavy), s.sr);
    if (s.bite > 0) push = mul(push, VR.grip);
    if (s.hook > 0) push += s.side * VR.hook;
    s.vu += push - turn - mul(s.vu, VR.settle);
    if (s.v < base) {
      if (s.bite <= 0 && s.wind > s.v) s.v += VR.unwind;
      else if (s.bite <= 0) s.v += Math.trunc((VR.pull * (base - s.v)) / base) + VR.idle + (s.v < VR.pushTo ? VR.push : 0);
      else if (s.v < VR.gripMost) s.v += VR.idle;
    } else s.v -= mul(s.v - base, VR.keep);
    s.v += mul(VR.slope, p.down);
    if (s.hook <= 0) s.v -= mul(VR.scrub, mul(s.sr, s.sr));
    const st = p.strip;
    if (st && s.at > st.a && s.at < st.b) {
      const x = st.under ? Math.abs(vrRing(s.u, hw)) - vrGirth(hw) / 2 : s.u;
      const top = Math.trunc((base * (st.under ? 195 : 175)) / 100);
      if (x > st.lo - D(0.12) && x < st.hi + D(0.12) && s.v < top) {
        s.v += Math.trunc((VR.strip * (st.under ? 8 : 5) * (top - s.v)) / (5 * top));
        if (s.ev !== VR_EV.strip || s.tick - s.evT > 1) { if (s.tick - s.evT > 12) mark(s, VR_EV.strip); } else s.evT = s.tick;
      }
    }
    // Round the edge itself it never stops: it carries on the way it was going.
    if (onRim && !s.safe) { const e = s.vu < 0 || (s.vu === 0 && s.u < 0) ? -1 : 1; if (s.vu * e < VR.rimLeast) s.vu = e * VR.rimLeast; }
  }
  if (s.v < VR.least) s.v = VR.least;
  const was = s.at, wasUnder = p.kind === VR_SLAB && vrUnder(s.u, hw);
  s.at += s.v; s.u += s.vu;
  // A wall across a slab: under it, through its door, or into it.
  if (p.walls) for (const w of p.walls) if (was < w.at && s.at >= w.at && Math.abs(vrRing(s.u, hw)) < hw + VR.wallReach) {
    if (Math.abs(vrRing(s.u, hw) - w.door) < VR.doorHalf || s.safe > 0) { if (s.v > VR.door) s.v = VR.door; mark(s, VR_EV.door); }
    else return lose(c, s, VR_EV.wall);
  }
  if (s.at >= p.len) {
    if (p.gate) { s.at = p.len; s.best = VR_ALL; s.ended = 1; s.endTick = s.tick; return; }
    if (p.kind === VR_SLAB) { if (vrUnder(s.u, hw)) return lose(c, s, VR_EV.fall); s.u = vrRing(s.u, hw); }
    if (p.kind === VR_GAP && s.safe <= 0 && s.h < -D(0.06)) return lose(c, s, VR_EV.fall);
    let e = p.nx[0]!;
    if (p.nx.length > 1) { for (const q of p.nx) if (s.u >= q.lo) e = q; s.ways = s.ways * 4 + 1 + (p.nx.length === 2 ? (e === p.nx[0] ? 0 : 2) : p.nx.indexOf(e)); }
    const n = c.pieces[e.to]!, before = p;
    if (n.kind === VR_GAP) s.near = s.pi;
    s.at -= p.len; s.u -= e.off; s.pi = e.to; p = n; hw = vrHalf(p, s.at);
    if (!s.air) {
      if (n.kind === VR_GAP) { s.air = 1; s.own = 0; s.vh = -mul(s.v, before.down); s.h = 0; s.coy = VR.coyote; s.spin = 0; }
      else { const lift = mul(s.v, n.down - before.down); if (lift > VR.crest) { s.air = 1; s.own = 0; s.vh = -mul(s.v, before.down); s.h = 0; s.spin = 0; } }
    }
  }
  const reached = vrProgress(c, s);
  if (reached > s.best) s.best = reached;
  if (p.kind === VR_GAP) {
    if (s.h < -D(0.55) && s.safe <= 0) return lose(c, s, VR_EV.fall);
    return;
  }
  if (s.air && s.h <= 0 && (s.vh + mul(s.v, p.down) < 0 || s.h < 0)) {
    // Down: how hard, against the road.
    const down = -(s.vh + mul(s.v, p.down));
    if (p.kind === VR_SLAB && Math.abs(vrRing(s.u, hw)) > hw + D(0.2) && s.safe <= 0) return lose(c, s, VR_EV.fall);
    s.air = 0; s.h = 0; s.vh = 0; s.coy = 0;
    mark(s, VR_EV.land, Math.max(0, down));
    if (s.spin === VR_FORWARD) {
      const gain = Math.min(VR.runMost, VR.runFlat + (down > VR.hop ? mul(down - VR.hop, VR.run) : 0));
      s.v += gain; s.runs++; mark(s, VR_EV.run, gain);
    } else if (s.spin === VR_BACK) {
      const slow = VR.bite + Math.trunc((s.v - VR.bite) / 10);
      s.wind = mul(s.v, VR.give);
      if (slow < s.v) s.v = slow;
      s.vu = Math.trunc(s.vu / 2); s.bite = VR.gripFor; s.hook = 0; s.bites++; mark(s, VR_EV.back, Math.max(0, down));
    } else if (s.spin) { s.hook = VR.hookFor; s.side = s.spin === VR_LEFT ? -1 : 1; s.hooks++; mark(s, VR_EV.hook, Math.max(0, down)); }
    s.spin = 0;
  }
  if (p.kind === VR_SLAB) {
    if (s.air) return;
    const now = vrUnder(s.u, hw);
    if (now !== wasUnder) { if (now) s.unders++; mark(s, now ? VR_EV.under : VR_EV.over); }
    // Round the edge and underneath, only a quick ball is held.
    if (Math.abs(vrRing(s.u, hw)) > hw && s.v < VR.hold && s.safe <= 0) return lose(c, s, VR_EV.fall);
    if (s.safe > 0 && Math.abs(s.u) > hw) { s.u = s.u < 0 ? -hw : hw; s.vu = 0; }
    return;
  }
  // A kerb that starts here comes in from outside, so nothing is shoved across.
  const lim = p.kerb ? hw - (p.flare && s.at < VR_FLARE ? Math.trunc((VR_BALL * s.at) / VR_FLARE) : VR_BALL) : hw;
  if (s.u <= lim && s.u >= -lim) return;
  if (s.air && !(p.kerb && s.h < VR.kerbTop)) return;
  const e = s.u < 0 ? -1 : 1;
  if (!p.kerb) {
    if (s.safe > 0) { s.u = e * lim; s.vu = 0; return; }
    return lose(c, s, VR_EV.fall);
  }
  const out = s.vu * e;
  // Over the top of the kerb already (a hop came down past it).
  if (s.u * e > hw && !s.air && s.safe <= 0) return lose(c, s, VR_EV.fall);
  // In the air it meets a kerb only from inside: one it has flown over is behind it.
  const past = s.u * e - lim;
  if (s.air && past > Math.max(0, out) + VR.nudge) return;
  // Come down on the kerb itself, it rolls off the inner side; it is never put across in one go.
  if (past > Math.max(0, out) + VR.nudge) { s.u -= e * VR.nudge; if (out > 0) s.vu = 0; return; }
  s.u = e * lim;
  if (out <= 0) return;
  if (out > mul(s.v, VR.square) && s.safe <= 0) return lose(c, s, VR_EV.fall);
  if (out > mul(s.v, VR.shallow)) { s.v = mul(s.v, 40632); s.vu = -e * mul(out, 22938); if (s.v < VR.back) s.v = VR.back; mark(s, VR_EV.square, out); return; }
  if (out > VR.shotLeast) {
    // The kerb shot: banked off with more than it came with, the most for the fullest shallow angle.
    let gain = 0;
    if (s.rest >= VR.kickRest) {
      const top = Math.trunc(base * 2), full = mul(s.v, VR.shallow);
      gain = VR.kick + Math.trunc((VR.kickMore * out) / Math.max(1, full));
      gain = s.v >= top ? 0 : Math.trunc((gain * Math.min(top, 2 * (top - s.v))) / top);
      s.shots++;
      mark(s, VR_EV.shot, gain);
    }
    s.rest = 0; s.v += gain; s.vu = -e * mul(out, VR.bounce);
    return;
  }
  s.vu = 0; s.v -= V(0.05); if (s.v < VR.back) s.v = VR.back;
  if (s.tick - s.evT > 18) mark(s, VR_EV.rub);
}

export function vrStep(state: VrState, input: ArcadeInputEvent | null): VrState {
  if (state.ended) return state;
  const s = { ...state };
  let hop = 0, spin = 0;
  if (input && input.k === VR_INPUT) {
    s.st = Math.max(-100, Math.min(100, input.a ?? 0));
    hop = input.b ? 1 : 0;
    spin = input.c ?? 0;
    s.acted = 1;
  }
  vrRoll(vrCourseOf(s), s, hop, spin);
  if (!s.ended && s.tick >= VR_RUN_TICKS) { s.ended = 3; s.endTick = s.tick; }
  return s;
}

/* ================================ Scoring ================================ */

export const VR_FINISH = 150;
export const VR_SPEED = 50;
export const VG_STD_SPEC_ROLL: StdSpec = {
  field: "vertigoRev",
  rev: VERTIGO_REV_ROLL,
  parts: [
    { key: "core", label: "Course", max: VR_FINISH, how: "a straight line over the furthest point reached, 150 at the gate and never more than 149 short of it" },
    { key: "pace", label: "Speed", max: VR_SPEED, how: "a finish only: all of it at the course’s target time, none at the 90-second buzzer" },
  ],
};
/** vertigoRev 5: the same parts, the speed all paid to a finish close behind the course's best run. */
export const VG_STD_SPEC_LEVELS: StdSpec = {
  ...VG_STD_SPEC_ROLL,
  rev: VERTIGO_REV_LEVELS,
};
/** The finish that pays all of the speed part (ticks): the best run on vertigoRev 4, the level's `grace` later on 5. */
export const vrTarget = (s: Pick<VrState, "seed" | "lv" | "rev">): number => vrCourseOf(s).par + (vrRules(VG_LEVEL_ORDER[s.lv] ?? "normal", s.rev).grace ?? 0);
const secs = (t: number) => (Math.floor((t * 100) / 60) / 100).toFixed(2);

/** The score's bands: a straight line over the course, as the race's. */
export const VR_CURVE = bandCurve([0, 1], [0, VR_FINISH]);

/** The share of the course reached, in `of` parts. */
export const vrShare = (s: VrState, of: number): number => Math.floor((Math.min(s.best, VR_ALL) * of) / VR_ALL);

export function vrStdParts(s: VrState): StdPart[] {
  const won = s.ended === 1, par = vrTarget(s), spec = s.rev >= VERTIGO_REV_LEVELS ? VG_STD_SPEC_LEVELS : VG_STD_SPEC_ROLL;
  return [
    stdPart(spec, "core", stdLine(VR_FINISH, won ? VR_ALL : Math.min(s.best, VR_ALL - 1), VR_ALL), won ? "through the gate" : `${vrShare(s, 100)}% of the course`),
    stdPart(spec, "pace", won ? stdSpeedInt(VR_SPEED, s.endTick, par, VR_RUN_TICKS) : 0, won ? `${secs(s.endTick)} s, target ${secs(par)} s` : "no finish"),
  ];
}
export const vrScore = (s: VrState): number => stdScore(vrStdParts(s), Boolean(s.acted));
export function vrBandParts(s: VrState): BandParts {
  const parts = vrStdParts(s), core = parts[0]!.points, pct = vrShare(s, 100);
  return { units: pct, points: core, bonus: stdSum(parts) - core, penalty: 0, finished: s.ended === 1, text: `${pct}% of the course` };
}

/* ============================== Checkpoints and the game ============================== */

export const VR_CHECKPOINT_INTERVAL = 300;
export const VR_CHECKPOINT_KEYS = ["tick", "gems", "ended", "checksum"] as const;
export function vrCheckpoint(s: VrState): { tick: number; gems: number; ended: number; checksum: number } {
  return {
    tick: s.tick, gems: 0, ended: s.ended,
    checksum: hashInts([s.tick, s.phase, s.pi, s.at, s.u, s.v, s.vu, s.h, s.vh, s.air, s.st, s.sr, s.spin, s.hook, s.bite, s.wind, s.hold, s.safe, s.falls, s.near, s.own, s.hops, s.spins, s.shots, s.unders, s.ways, s.best, s.ended, s.lv, ...(s.rev > VERTIGO_REV_ROLL ? [s.rev] : [])]),
  };
}
const ranges = [inputRange(VR_INPUT, [-100, 100], [0, 1], [0, 4])];
const games = new Map<string, ArcadeGame<VrState, ArcadeInputEvent | null>>();
export function vertigoRollGameFor(level?: unknown, stamp?: number | null): ArcadeGame<VrState, ArcadeInputEvent | null> {
  const lv = vgLevelOf(level), rev = vrRevOf(stamp), key = `${rev}:${lv}`;
  let g = games.get(key);
  if (!g) games.set(key, (g = { key: "vertigo", runTicks: VR_RUN_TICKS, init: (seed) => vrInit(seed, lv, rev), step: vrStep, isOver: (s) => s.ended !== 0, score: vrScore, draw: () => {}, inputRanges: ranges }));
  return g;
}
