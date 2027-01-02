/**
 * Rainbow Bridge inkRev 22 (the pluck, 1 Jan 2027; docs/arcade-standard/inkbridge.md "inkRev 22"): six drops in 75 s on
 * inkRev 19's sky, coin and pot, with new ink.
 *
 *  - A bridge is firm. A landing keeps only the speed that runs along it: no bounce, no give, nothing hidden.
 *  - The pluck. Once the coin has dropped, a touch anywhere takes hold of the bridge the coin reaches next. Down is pull,
 *    sideways is lean, and letting go as the coin lands throws it. A longer bridge can be pulled further. It costs no ink.
 *  - Timing. Let go within `win` ticks of the landing and the whole pull reaches the coin; earlier it fades to nothing,
 *    later to a fraction. Held too long, the coin rests in the bent bridge until the thumb lets go.
 *  - The bridges stay after a miss. After two misses on a drop the whole way and a faint line that works are shown.
 *  - Six drops, each another question: a ramp, a gap, a pot above, a pot that moves, a bird in the way, two bridges. Each
 *    is dealt from the seed (inkPluckDeal.ts): a bridge and a pull are picked first and the pot is put where they throw.
 *  - Scoring (rounded once): coins, ink saved, plucks, speed (INK_V22_STD).
 *
 * Whole numbers only: lengths and speeds are 1/4096 px (`U`), directions 1/16384, angles 1/4096 of a turn. What the rest
 * of the game reads from the run's state (`ball`, `segs`, `ink`) is given in its own units, 1/256 px and px.
 *
 * This file and inkBridge.ts import each other, so nothing here reads inkBridge.ts while the module loads.
 */
import { clampInt, inputRange, isqrt, TICKS_PER_SECOND, type ArcadeGame, type ArcadeInputEvent, type InputRange } from "./engine";
import { bandStep, BAND_STRICT_MARK } from "./scoreBands";
import { stdPart, stdRoundOnce, stdScore, type StdPart, type StdSpec } from "./arcadeStandard";
import { icos, isin, TRIG_ONE } from "./trig";
import { inkFlexInit, inkFlexName, type InkFlexLevel } from "./inkFlex";
import { inkPluckCourse } from "./inkPluckDeal";
import * as ink from "./inkBridge";
import type { InkLevel, InkState } from "./inkBridge";

export const U = 4096;
const Q = TRIG_ONE;
const W = 390;
const H = 730;

/* ============================== Trial values (Joe's tuning) ============================== */

/** A change to anything here, or to the levels below, needs a new stamp. */
export const INK_PLUCK_DROPS = 6;
export const INK_PLUCK_RUN_S = 75;
export const INK_PLUCK = {
  /** px: the coin, half the ink's width, and the two together. */
  coin: 18,
  half: 6,
  reach: 24,
  /** U a tick²: 0.15 px. */
  gravity: 614,
  /** The share of its speed a rolling coin loses a tick (/256). */
  drag: 3,
  /** The hardest throw, U a tick (10.3 px: some 350 px straight up). */
  throwMax: 42_189,
  fallMax: 14 * U,
  /** px: a bridge this short has next to no pull, one this long all of it. */
  shortest: 28,
  longest: 200,
  /** 4096ths of a turn a throw leans when the coin lands at a bridge's end (48°). */
  lean: 546,
  /** Ticks the coin rattles in the spout after Drop, and the ticks a potted coin is watched before the next drop. */
  rattle: 34,
  cheer: 30,
  /** px: no ink above or below these. */
  ceiling: 60,
  floor: 655,
  /** Most bridges on a drop, and the shortest that counts, px. */
  bridges: 4,
  least: 22,
  /** Ticks over which an early pull fades to nothing and a late one to `lateFloor` (/1024). */
  fadeEarly: 12,
  fadeLate: 18,
  lateFloor: 307,
  /** px: a touch this close to a bridge takes hold of that one. */
  near: 44,
  /** A pull under this (/1024) is a touch, not a pluck. */
  touch: 51,
  /** Misses on a drop before the whole way and a line that works are shown. */
  nudge: 2,
} as const;
/** A whole pull. */
export const PULL_ONE = 1024;

export interface InkPluckRules {
  /** The pot's width on each drop, rim to rim, px. */
  potW: readonly number[];
  /** Ticks either side of the landing that throw at full strength. */
  win: number;
  /** Ticks either side of the landing that count as a perfect pluck. */
  perfect: number;
  /** Ticks past those over which a pluck's points fall to nothing. */
  fade: number;
  /** Ticks of the throw shown while pulling. */
  see: number;
  /** A drop's ink target as a share of the proved bridge's ink, percent, and its ink as a share of the target. */
  parPct: number;
  inkPct: number;
  /** The ink at which a coin's ink points reach nothing, as a percent of its target. */
  inkZero: number;
  speedFullLeftS: number;
  /** px a swaying bird and a sliding pot move each way. */
  sway: number;
  slide: number;
  slidePeriod: number;
}
export const INK_PLUCK_LEVELS: Readonly<Record<InkFlexLevel, InkPluckRules>> = {
  easy: { potW: [130, 112, 108, 108, 108, 130], win: 8, perfect: 2, fade: 8, see: 400, parPct: 112, inkPct: 290, inkZero: 165, speedFullLeftS: 36, sway: 0, slide: 34, slidePeriod: 330 },
  normal: { potW: [130, 94, 88, 86, 82, 130], win: 6, perfect: 1, fade: 5, see: 90, parPct: 105, inkPct: 240, inkZero: 136, speedFullLeftS: 40, sway: 0, slide: 44, slidePeriod: 320 },
  hard: { potW: [130, 80, 78, 76, 74, 110], win: 5, perfect: 1, fade: 5, see: 48, parPct: 105, inkPct: 210, inkZero: 138, speedFullLeftS: 37, sway: 18, slide: 52, slidePeriod: 280 },
  expert: { potW: [130, 70, 68, 66, 64, 98], win: 4, perfect: 1, fade: 5, see: 30, parPct: 104, inkPct: 185, inkZero: 135, speedFullLeftS: 36, sway: 28, slide: 58, slidePeriod: 250 },
};

/* ============================== Inputs ============================== */

/** A finger drawing: a and b its place in quarter px, c 1 at the touch. */
export const INK_INPUT_PEN = 18;
/** A finger takes hold (quarter px), moves (a the pull /1024, b the lean in 4096ths of a turn) and lets go (the same). */
export const INK_INPUT_GRAB = 19;
export const INK_INPUT_PULL = 20;
export const INK_INPUT_LET = 21;
/** The most lean asked for: what the longest reach allows (INK_PLUCK.lean × 1.25). */
export const LEAN_MOST = 682;
const KIND = { release: 13, undo: 14, clear: 15, lift: 17 } as const;
export const INK_PLUCK_INPUT_RANGES: readonly InputRange[] = [
  inputRange(INK_INPUT_PEN, [0, W * 4], [0, H * 4], [0, 1]),
  inputRange(KIND.lift, [0, 255]),
  inputRange(KIND.release, [0, 255]),
  inputRange(KIND.undo, [0, 255]),
  inputRange(KIND.clear, [0, 255]),
  inputRange(INK_INPUT_GRAB, [0, W * 4], [0, H * 4], [0, 255]),
  inputRange(INK_INPUT_PULL, [0, PULL_ONE], [-LEAN_MOST, LEAN_MOST]),
  inputRange(INK_INPUT_LET, [0, PULL_ONE], [-LEAN_MOST, LEAN_MOST], [0, 255]),
];

/* ============================== A bridge ============================== */

/** One straight piece: where it starts, its direction (Q) and its length (U). */
export interface PluckSeg {
  x: number;
  y: number;
  tx: number;
  ty: number;
  l: number;
}
/** A drawn bridge, always held left to right, in U. `tx`, `ty` are its ends' direction; (ty, −tx) is up off it. */
export interface PluckBridge {
  pts: { x: number; y: number }[];
  segs: PluckSeg[];
  len: number;
  chord: number;
  tx: number;
  ty: number;
  /** The furthest it can be pulled (/1024). */
  most: number;
}

const over = (a: number, b: number) => Math.trunc(a / b);
const gap = (ax: number, ay: number, bx: number, by: number) => isqrt((bx - ax) * (bx - ax) + (by - ay) * (by - ay));

/** A finger's points (x, y, x, y … in U) into a bridge. A nearly straight stroke is pulled taut, so a shaky hand never makes a bump. */
export function pluckBridge(raw: readonly number[]): PluckBridge | null {
  const p: { x: number; y: number }[] = [];
  for (let i = 0; i < raw.length; i += 2) {
    const last = p[p.length - 1];
    if (!last || Math.abs(raw[i]! - last.x) > U / 2 || Math.abs(raw[i + 1]! - last.y) > U / 2) p.push({ x: raw[i]!, y: raw[i + 1]! });
  }
  if (p.length < 2) return null;
  const a = p[0]!;
  const b = p[p.length - 1]!;
  const chord = gap(a.x, a.y, b.x, b.y);
  if (chord < 6 * U) return null;
  let off = 0;
  for (const q of p) off = Math.max(off, over(Math.abs((q.x - a.x) * (b.y - a.y) - (q.y - a.y) * (b.x - a.x)), chord));
  let pts: { x: number; y: number }[];
  if (off <= Math.max(8 * U, over(chord * 2, 25))) pts = [a, b];
  else {
    // A real curve: even steps, then smoothed.
    const step = 10 * U;
    pts = [a];
    let left = step;
    for (let i = 1; i < p.length; i++) {
      const from = p[i - 1]!;
      const to = p[i]!;
      const d = gap(from.x, from.y, to.x, to.y);
      let at = left;
      for (; at <= d; at += step) pts.push({ x: from.x + over((to.x - from.x) * at, d), y: from.y + over((to.y - from.y) * at, d) });
      left = at - d;
    }
    const end = pts[pts.length - 1]!;
    if (gap(end.x, end.y, b.x, b.y) < 3 * U && pts.length > 1) pts.pop();
    pts.push(b);
    for (let k = 0; k < 3; k++) pts = pts.map((q, i) => (i === 0 || i === pts.length - 1 ? q : { x: over(pts[i - 1]!.x + 2 * q.x + pts[i + 1]!.x, 4), y: over(pts[i - 1]!.y + 2 * q.y + pts[i + 1]!.y, 4) }));
  }
  if (b.x < a.x) pts.reverse();
  const from = pts[0]!;
  const to = pts[pts.length - 1]!;
  const segs: PluckSeg[] = [];
  let len = 0;
  for (let i = 1; i < pts.length; i++) {
    const u = pts[i - 1]!;
    const v = pts[i]!;
    const l = gap(u.x, u.y, v.x, v.y);
    if (l < 64) continue;
    segs.push({ x: u.x, y: u.y, tx: over((v.x - u.x) * Q, l), ty: over((v.y - u.y) * Q, l), l });
    len += l;
  }
  if (!segs.length) return null;
  const most = clampInt(over((chord - INK_PLUCK.shortest * U) * PULL_ONE, (INK_PLUCK.longest - INK_PLUCK.shortest) * U), 41, PULL_ONE);
  return { pts, segs, len, chord, tx: over((to.x - from.x) * Q, chord), ty: over((to.y - from.y) * Q, chord), most };
}
/** A straight bridge between two places given in px. */
export const pluckLine = (ax: number, ay: number, bx: number, by: number): PluckBridge | null => pluckBridge([ax * U, ay * U, bx * U, by * U]);

/** How far along a bridge's straight line (x, y) lies, U. */
export function pluckAlong(br: PluckBridge, x: number, y: number): number {
  const a = br.pts[0]!;
  return clampInt(over((x - a.x) * br.tx + (y - a.y) * br.ty, Q), 0, br.chord);
}
/** How far a throw can lean each way when the coin lands `at` along the bridge. */
export function pluckLeanRoom(br: PluckBridge, at: number): [number, number] {
  const side = (d: number) => over(INK_PLUCK.lean * clampInt(over((d - 8 * U) * 1024, over(br.chord, 2)), 0, 1280), 1024);
  return [-side(at), side(br.chord - at)];
}
/** Where along the bridge it is held for a lean, U. */
export function pluckHoldAt(br: PluckBridge, at: number, lean: number): number {
  return clampInt(at + over(lean * over(br.chord, 2), INK_PLUCK.lean), 4 * U, br.chord - 4 * U);
}
/** The speed a pluck gives the coin. `share` (/1024) is how much of the pull reaches it. */
export function pluckThrow(br: PluckBridge, pull: number, lean: number, share: number): { vx: number; vy: number } {
  const v = isqrt(over(over(INK_PLUCK.throwMax * INK_PLUCK.throwMax * clampInt(pull, 0, br.most), PULL_ONE) * share, 1024));
  const c = icos(lean * 16);
  const s = isin(lean * 16);
  const nx = br.ty;
  const ny = -br.tx;
  return { vx: over(over(nx * c - ny * s, Q) * v, Q), vy: over(over(nx * s + ny * c, Q) * v, Q) };
}

/* ============================== The coin ============================== */

export interface PluckCoin {
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** The bridge and the piece of it the coin is on (−1: in the air), how far along that piece, and its speed along it. */
  on: number;
  seg: number;
  u: number;
  sp: number;
  /** Ticks it has stood still. */
  still: number;
}
/** What a tick of the coin came to. */
export type PluckHit = "land" | "pot" | "bird" | "gone" | null;

export const pluckSpoutY = (lvl: InkLevel) => lvl.spoutY ?? ink.INK_RIBBON_SPOUT_Y;
export const pluckSpoutCoin = (lvl: InkLevel): PluckCoin => ({ x: lvl.spoutX * U, y: pluckSpoutY(lvl) * U, vx: 0, vy: 0, on: -1, seg: 0, u: 0, sp: 0, still: 0 });

const turn = (tick: number, period: number, phase: number) => (phase + over((((tick % period) + period) % period) * 65536, period)) & 65535;
/** The pot's middle on a tick, U. */
export function pluckPotX(lvl: InkLevel, tick: number): number {
  return lvl.bucketX * U + (lvl.slideAmp ? over(lvl.slideAmp * U * isin(turn(tick, lvl.slidePeriod, lvl.slidePhase)), Q) : 0);
}
/** How far a swaying bird is from its place on a tick, U. */
export function pluckBirdDx(lvl: InkLevel, b: InkLevel["blocks"][number], tick: number): number {
  return b.sway ? over(b.sway.amp * U * isin(turn(tick, lvl.slidePeriod, b.sway.phase)), Q) : 0;
}

interface Touch {
  i: number;
  seg: number;
  u: number;
  px: number;
  py: number;
  nx: number;
  ny: number;
  d: number;
  land: boolean;
}
function touching(c: PluckCoin, bridges: readonly PluckBridge[]): Touch | null {
  const R = INK_PLUCK.reach * U;
  let best: Touch | null = null;
  for (let i = 0; i < bridges.length; i++) {
    const segs = bridges[i]!.segs;
    for (let j = 0; j < segs.length; j++) {
      const s = segs[j]!;
      const rx = c.x - s.x;
      const ry = c.y - s.y;
      // Further than the piece is long: no touch.
      if (Math.abs(rx) >= s.l + R || Math.abs(ry) >= s.l + R) continue;
      const u = clampInt(over(rx * s.tx + ry * s.ty, Q), 0, s.l);
      const px = s.x + over(s.tx * u, Q);
      const py = s.y + over(s.ty * u, Q);
      const dx = c.x - px;
      const dy = c.y - py;
      if (Math.abs(dx) >= R || Math.abs(dy) >= R) continue;
      const d = isqrt(dx * dx + dy * dy);
      if (d >= R - 40 || (best && d >= best.d)) continue;
      const nx = d > 40 ? over(dx * Q, d) : s.ty;
      const ny = d > 40 ? over(dy * Q, d) : -s.tx;
      const end = (u === 0 && j === 0) || (u === s.l && j === segs.length - 1);
      const vn = c.vx * nx + c.vy * ny;
      const t: Touch = { i, seg: j, u, px, py, nx, ny, d, land: vn < 0 && ny < -Q / 4 && (!end || Math.abs(over(nx * s.tx + ny * s.ty, Q)) < over(Q * 3, 10)) };
      // Already leaving it upwards.
      best = vn >= 0 && ny < 0 && !end ? null : t;
    }
  }
  return best;
}

/** One tick of a coin on firm bridges. Changes `c`; `speed`, where given, takes how hard it landed (U a tick). */
export function pluckMove(c: PluckCoin, lvl: InkLevel, bridges: readonly PluckBridge[], tick: number, note?: { into: number }): PluckHit {
  const R = INK_PLUCK.coin * U;
  const REACH = INK_PLUCK.reach * U;
  let landed = false;
  if (c.on >= 0) {
    const segs = bridges[c.on]!.segs, was = { seg: c.seg, u: c.u };
    let s = segs[c.seg]!;
    c.sp += over(INK_PLUCK.gravity * s.ty, Q);
    c.sp -= over(c.sp * INK_PLUCK.drag, 256);
    if (Math.abs(c.sp) < 86 && Math.abs(s.ty) < 492) c.sp = 0;
    c.u += c.sp;
    let off = false;
    while (c.u > s.l || c.u < 0) {
      const back = c.u < 0;
      const j = back ? c.seg - 1 : c.seg + 1;
      const n = segs[j];
      const dot = n ? over(s.tx * n.tx + s.ty * n.ty, Q) : 0;
      if (!n || dot < over(Q, 5)) {
        off = true;
        break;
      }
      c.u = back ? n.l + c.u : c.u - s.l;
      if (dot < 16138) c.sp = over(c.sp * dot, Q);
      c.seg = j;
      s = n;
    }
    const u = clampInt(c.u, 0, s.l), right = c.sp > 0;
    const x = s.x + over(s.tx * u + s.ty * REACH, Q);
    // The screen's sides stop a rolling coin too, and so does a gap beside them too narrow to drop through: it waits there.
    const side = s.x + over(s.tx * u, Q);
    const shut = off && (right ? s.ty >= 0 && side > W * U - R - REACH : s.ty <= 0 && side < R + REACH);
    if (shut || (x < R && x < c.x) || (x > W * U - R && x > c.x)) {
      c.seg = was.seg;
      c.u = was.u;
      c.sp = 0;
      off = false;
    } else {
      c.x = x;
      c.y = s.y + over(s.ty * u - s.tx * REACH, Q);
    }
    c.still = Math.abs(c.sp) < 205 ? c.still + 1 : 0;
    if (off) {
      c.vx = over(s.tx * c.sp, Q);
      c.vy = over(s.ty * c.sp, Q);
      c.on = -1;
    }
  } else {
    c.vy = Math.min(INK_PLUCK.fallMax, c.vy + INK_PLUCK.gravity);
    const was = c.y;
    const n = Math.max(1, Math.ceil(isqrt(c.vx * c.vx + c.vy * c.vy) / (4 * U)));
    for (let k = 0; k < n; k++) {
      c.x += over(c.vx, n);
      c.y += over(c.vy, n);
      // The top of the screen and its sides are walls.
      if (c.y < R) {
        c.y = R;
        c.vy = Math.max(0, c.vy);
      }
      if (c.x < R) {
        c.x = R;
        c.vx = Math.max(0, c.vx);
      }
      if (c.x > W * U - R) {
        c.x = W * U - R;
        c.vx = Math.min(0, c.vx);
      }
      const hit = touching(c, bridges);
      if (!hit) continue;
      const vn = over(c.vx * hit.nx + c.vy * hit.ny, Q);
      if (hit.land) {
        const s = bridges[hit.i]!.segs[hit.seg]!;
        if (note) note.into = -vn;
        c.on = hit.i;
        c.seg = hit.seg;
        c.u = hit.u;
        // Firm: only the speed along the bridge is kept, nothing springs back.
        c.sp = over(c.vx * s.tx + c.vy * s.ty, Q);
        c.still = 0;
        c.x = s.x + over(s.tx * hit.u + s.ty * REACH, Q);
        c.y = s.y + over(s.ty * hit.u - s.tx * REACH, Q);
        landed = true;
        break;
      }
      c.x = hit.px + over(hit.nx * REACH, Q);
      c.y = hit.py + over(hit.ny * REACH, Q);
      if (vn < 0) {
        c.vx -= over(vn * hit.nx, Q);
        c.vy -= over(vn * hit.ny, Q);
      }
    }
    const rim = lvl.bucketY * U;
    // The rim is kind: a coin that comes down on it tips in.
    if (!landed && was < rim && c.y >= rim && Math.abs(c.x - pluckPotX(lvl, tick)) <= (ink.inkPotHalf(lvl) + 4) * U) return "pot";
  }
  for (const b of lvl.blocks) {
    const dx = b.sway ? pluckBirdDx(lvl, b, tick) : 0;
    const ox = c.x - clampInt(c.x, b.x0 * U + dx, b.x1 * U + dx);
    const oy = c.y - clampInt(c.y, b.y * U, b.y * U + (b.h ?? 0) * 16);
    if (ox * ox + oy * oy < R * R) return "bird";
  }
  if (c.y > (H + 40) * U) return "gone";
  return landed ? "land" : null;
}

/* ============================== Looking ahead (reads, never writes) ============================== */

/** A way the coin would go: its places in U, a tick apart, and what it comes to. */
export interface PluckWay {
  path: { x: number; y: number }[];
  end: PluckHit | "rest" | "more";
  ticks: number;
  /** The coin where the way ends. */
  coin: PluckCoin;
}
/** The firm way on from a coin; `tick` is the clock now, `stop` ends it at the first landing. */
export function pluckWay(from: PluckCoin, lvl: InkLevel, bridges: readonly PluckBridge[], tick: number, ticks = 600, stop = false): PluckWay {
  const coin = { ...from };
  const path = [{ x: coin.x, y: coin.y }];
  for (let i = 1; i <= ticks; i++) {
    const end = pluckMove(coin, lvl, bridges, tick + i);
    path.push({ x: coin.x, y: coin.y });
    if (end && (end !== "land" || stop)) return { path, end, ticks: i, coin };
    if (coin.on >= 0 && coin.still > 60) return { path, end: "rest", ticks: i, coin };
  }
  return { path, end: "more", ticks, coin };
}
/** The way of a throw off bridge `i` by a coin at (x, y). */
export function pluckThrowWay(lvl: InkLevel, bridges: readonly PluckBridge[], i: number, x: number, y: number, pull: number, lean: number, share: number, tick: number, ticks: number): PluckWay {
  const coin: PluckCoin = { x, y, ...pluckThrow(bridges[i]!, pull, lean, share), on: -1, seg: 0, u: 0, sp: 0, still: 0 };
  return pluckWay(coin, lvl, bridges, tick, ticks, true);
}
/** A landing ahead: the bridge, the coin's place on it and the tick. */
export interface PluckLanding {
  i: number;
  x: number;
  y: number;
  at: number;
}
/** Every bridge the coin comes down on if nothing is plucked, in order. `wait` is how long it still rattles in the spout. */
export function pluckLandings(from: PluckCoin, lvl: InkLevel, bridges: readonly PluckBridge[], tick: number, wait: number): PluckLanding[] {
  const c = { ...from };
  const out: PluckLanding[] = [];
  for (let k = 1; k < 500; k++) {
    const end = pluckMove(c, lvl, bridges, tick + wait + k);
    if (end === "land") out.push({ i: c.on, x: c.x, y: c.y, at: tick + wait + k });
    else if (end || c.still > 60) break;
  }
  return out;
}
/** How much of a pull reaches the coin let go `off` ticks after it landed (minus: before), /1024. */
export function pluckShare(win: number, off: number): number {
  if (off < -win) return clampInt(1024 - over((-off - win) * 1024, INK_PLUCK.fadeEarly), 0, 1024);
  if (off > win + 1) return Math.max(INK_PLUCK.lateFloor, 1024 - over((off - win - 1) * 1024, INK_PLUCK.fadeLate));
  return 1024;
}
/** What a potted coin's ink is worth, per mille: all of it within the target, falling straight to nothing at `inkZero`. */
export function pluckInkCredit(rules: Pick<InkPluckRules, "inkZero">, used: number, par: number): number {
  const span = over(par * (rules.inkZero - 100), 100);
  return used <= par ? 1000 : Math.max(0, 1000 - over((used - par) * 1000, span));
}
/** What a pluck let go `off` ticks after the landing is worth, per mille. */
export function pluckCredit(rules: Pick<InkPluckRules, "perfect" | "fade">, off: number): number {
  const past = off < 0 ? -off - rules.perfect : off - rules.perfect - 1;
  return past <= 0 ? 1000 : Math.max(0, 1000 - over(past * 1000, rules.fade));
}

/* ============================== The run ============================== */

/** One pluck as it was made. */
export interface PluckMade {
  i: number;
  pull: number;
  lean: number;
  /** Ticks after the landing it was let go (minus: before), and the share of the pull that reached the coin (/1024). */
  off: number;
  share: number;
  /** The coin's place then, and the tick. */
  x: number;
  y: number;
  tick: number;
}
export interface PluckHold extends PluckLanding {
  pull: number;
  lean: number;
}
export interface PluckThumb {
  x: number;
  y: number;
  pull: number;
  lean: number;
}
/** How a drop ended. */
export type PluckEnd = "pot" | "bird" | "gone" | "rest";

/** What inkRev 22 adds to the run's state (`state.pluck`). Places are in U, ticks are the run's. */
export interface InkPluckState {
  bridges: PluckBridge[];
  /** The stroke under the finger (x, y … in U) and the bridge it makes so far. */
  raw: number[];
  draft: PluckBridge | null;
  /** The tick the ink last ran out under the finger. */
  dryAt: number;
  coin: PluckCoin;
  /** While a drop is on: ticks left in the spout, the finger down, the bridge held, the one let go before its landing,
   * the landing the coin rests at in a held bridge, and the next landing. */
  wait: number;
  thumb: PluckThumb | null;
  hold: PluckHold | null;
  let: PluckHold | null;
  bag: PluckLanding | null;
  next: PluckLanding | null;
  /** Ticks below the rim with no bridge ahead. */
  lost: number;
  /** The drop's landings so far, how hard the last one was (U a tick) and when, and the highest the coin has been since its last throw. */
  lands: number;
  into: number;
  landAt: number;
  top: number;
  /** This drop's plucks, and its way so far, a place a tick. */
  made: PluckMade[];
  trail: number[];
  /** Ticks left of watching a potted coin. */
  cheer: number;
  /** The last drop that missed on this level: how, its plucks and its way. */
  missed: { how: PluckEnd; made: PluckMade[]; trail: number[]; coin: PluckCoin; tick: number; landAt: number; top: number; lands: number } | null;
  /** Each potted coin's pluck points (per mille; 0 where it rolled in) and ink points (per mille). */
  plucks: number[];
  inks: number[];
  /** Perfect plucks that potted. */
  perfect: number;
}

const freshDrop = (lvl: InkLevel) => ({ coin: pluckSpoutCoin(lvl), wait: 0, thumb: null, hold: null, let: null, bag: null, next: null, lost: 0, lands: 0, into: 0, landAt: -100, top: H * U, made: [], trail: [] });
const fresh = (lvl: InkLevel): Omit<InkPluckState, "plucks" | "inks" | "perfect"> => ({ bridges: [], raw: [], draft: null, dryAt: -100, cheer: 0, missed: null, ...freshDrop(lvl) });

const usedU = (bridges: readonly PluckBridge[]) => bridges.reduce((n, b) => n + b.len, 0);
/** The ink on the drop now, px rounded up, the stroke under the finger with it. */
export function inkPluckUsed(state: InkState): number {
  const p = state.pluck;
  return p ? Math.ceil((usedU(p.bridges) + (p.draft?.len ?? 0)) / U) : 0;
}

/** Writes the run's shared fields from the pluck's own: the ink as whole-px pieces, the ink left and the coin. */
function share(s: InkState, redraw: boolean): void {
  const p = s.pluck!;
  if (redraw) {
    s.segs = [];
    s.strokeStarts = [];
    for (const br of p.draft ? [...p.bridges, p.draft] : p.bridges) {
      s.strokeStarts.push(s.segs.length);
      for (let i = 1; i < br.pts.length; i++) {
        const [x0, y0, x1, y1] = [br.pts[i - 1]!.x, br.pts[i - 1]!.y, br.pts[i]!.x, br.pts[i]!.y].map((v) => Math.round(v / U)) as [number, number, number, number];
        s.segs.push({ x0, y0, x1, y1, len: Math.max(1, isqrt((x1 - x0) * (x1 - x0) + (y1 - y0) * (y1 - y0))) });
      }
    }
    s.ink = Math.max(0, s.list[s.level]!.ink! * 256 - over(usedU(p.bridges) + (p.draft?.len ?? 0), 16));
  }
  const c = p.coin;
  s.ball = { x: over(c.x, 16), y: over(c.y, 16), vx: over(c.vx, 16), vy: over(c.vy, 16), on: c.on, u: over(c.u, 16), sp: over(c.sp, 16), stall: c.still };
}

/* ---------------- drawing ---------------- */

/** A point of the stroke under the finger. The end of the ink is where the stroke stops, to the px. */
function pen(s: InkState, p: InkPluckState, input: ArcadeInputEvent, tick: number): void {
  const x = clampInt(input.a, 5 * 4, (W - 5) * 4) * (U / 4);
  const y = clampInt(input.b, INK_PLUCK.ceiling * 4, INK_PLUCK.floor * 4) * (U / 4);
  const lvl = s.list[s.level]!;
  if (input.c === 1) {
    p.raw = [];
    p.draft = null;
  } else if (!p.raw.length) return;
  if (p.bridges.length >= INK_PLUCK.bridges) return;
  // Not over the spout.
  if (gap(x, y, lvl.spoutX * U, pluckSpoutY(lvl) * U) <= (INK_PLUCK.reach + 14) * U) return;
  const n = p.raw.length;
  if (n && gap(x, y, p.raw[n - 2]!, p.raw[n - 1]!) < U) return;
  const room = lvl.ink! * U - usedU(p.bridges);
  let raw = [...p.raw, x, y];
  let draft = pluckBridge(raw);
  if (draft && draft.len > room) {
    p.dryAt = tick;
    const fx = p.raw[n - 2]!;
    const fy = p.raw[n - 1]!;
    let lo = 0;
    let hi = 64;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      const t = pluckBridge([...p.raw, fx + over((x - fx) * mid, 64), fy + over((y - fy) * mid, 64)]);
      if (t && t.len > room) hi = mid;
      else lo = mid;
    }
    if (!lo) return;
    raw = [...p.raw, fx + over((x - fx) * lo, 64), fy + over((y - fy) * lo, 64)];
    draft = pluckBridge(raw);
  }
  p.raw = raw;
  p.draft = draft;
}
function lift(p: InkPluckState): void {
  if (p.draft && p.draft.len >= INK_PLUCK.least * U) p.bridges = [...p.bridges, p.draft];
  p.raw = [];
  p.draft = null;
}

/* ---------------- one drop ---------------- */

/** Works out which bridge the coin reaches next, and when. `tick` is the clock the coin is at. */
function look(p: InkPluckState, lvl: InkLevel, tick: number): void {
  const w = pluckWay(p.coin, lvl, p.bridges, tick + p.wait, 500, true);
  p.next = w.end === "land" ? { i: w.coin.on, x: w.coin.x, y: w.coin.y, at: tick + p.wait + w.ticks } : null;
}
function nearLine(br: PluckBridge, x: number, y: number): number {
  const at = pluckAlong(br, x, y);
  const a = br.pts[0]!;
  return gap(a.x + over(br.tx * at, Q), a.y + over(br.ty * at, Q), x, y);
}
/** Takes hold: of the bridge under the finger where the coin will reach it, or else of the next one it reaches, or of the one it is on. */
function grab(p: InkPluckState, lvl: InkLevel, tick: number): void {
  const t = p.thumb!;
  let on: PluckLanding | null = null;
  const near = p.bridges.findIndex((b) => nearLine(b, t.x, t.y) < INK_PLUCK.near * U);
  if (near >= 0 && near !== p.next?.i) on = pluckLandings(p.coin, lvl, p.bridges, tick, p.wait).find((n) => n.i === near) ?? null;
  on ??= p.next;
  if (!on && p.coin.on >= 0) {
    // A coin already on its bridge: caught where it is, late.
    on = { i: p.coin.on, x: p.coin.x, y: p.coin.y, at: tick - 40 };
    p.bag = on;
  }
  if (on) p.hold = { ...on, pull: 0, lean: 0 };
}
function setPull(p: InkPluckState, h: PluckHold, pull: number, lean: number): void {
  const br = p.bridges[h.i]!;
  const [lo, hi] = pluckLeanRoom(br, pluckAlong(br, h.x, h.y));
  h.pull = clampInt(pull, 0, br.most);
  h.lean = clampInt(lean, lo, hi);
}
/** Throws the coin. `off` is how many ticks after its landing. */
function fling(p: InkPluckState, lvl: InkLevel, h: PluckHold, win: number, off: number, tick: number): void {
  const part = pluckShare(win, off);
  p.made = [...p.made, { i: h.i, pull: h.pull, lean: h.lean, off, share: part, x: p.coin.x, y: p.coin.y, tick }];
  p.bag = null;
  if (part < 62) return;
  p.coin = { ...p.coin, ...pluckThrow(p.bridges[h.i]!, h.pull, h.lean, part), on: -1, still: 0 };
  p.top = H * U;
  look(p, lvl, tick);
}
function letGo(p: InkPluckState, lvl: InkLevel, win: number, tick: number): void {
  const h = p.hold;
  p.hold = null;
  p.thumb = null;
  if (!h) return;
  if (h.pull < INK_PLUCK.touch) {
    // Only a touch: a coin resting in the bridge rolls on.
    if (p.bag) p.coin.sp = 0;
    p.bag = null;
  } else if (p.bag) fling(p, lvl, h, win, tick - p.bag.at, tick - 1);
  else p.let = { ...h, at: tick };
}

/** One tick of a drop. */
function dropTick(s: InkState, p: InkPluckState, win: number, tick: number): PluckEnd | null {
  const lvl = s.list[s.level]!;
  if (p.thumb && !p.hold) grab(p, lvl, tick - 1);
  if (p.thumb && p.hold) setPull(p, p.hold, p.thumb.pull, p.thumb.lean);
  if (p.wait > 0) {
    p.wait--;
    return null;
  }
  const c = p.coin;
  p.trail = [...p.trail, over(c.x, U), over(c.y, U)];
  if (p.bag) return tick - p.bag.at > 420 ? "rest" : null;
  const note = { into: 0 };
  const hit = pluckMove(c, lvl, p.bridges, tick, note);
  p.top = Math.min(p.top, c.y);
  if (hit === "land") {
    p.lands++;
    p.into = note.into;
    p.landAt = tick;
    p.next = null;
    const l = p.let;
    p.let = null;
    if (p.hold && p.hold.i === c.on) p.bag = { i: c.on, x: c.x, y: c.y, at: tick };
    else if (l && l.i === c.on) fling(p, lvl, l, win, l.at - tick, tick);
    if (!p.bag && p.coin.on >= 0) look(p, lvl, tick);
    return null;
  }
  if (hit) return hit;
  // Wedged between ink and a wall, or still going after fifteen seconds: no drop lasts for ever.
  const t = p.trail;
  const n = t.length;
  if (c.on < 0 && n > 180 && Math.abs(t[n - 2]! - t[n - 182]!) < 4 && Math.abs(t[n - 1]! - t[n - 181]!) < 4) return "rest";
  if (n > 1800) return "rest";
  if (c.on >= 0) return c.still > 150 && !p.hold ? "rest" : null;
  // Below the rim with no bridge ahead: it is over, so it ends at once.
  p.lost = !p.next && c.vy > 0 && c.y > (lvl.bucketY + 26) * U ? p.lost + 1 : 0;
  return p.lost > 9 ? "gone" : null;
}

function settle(s: InkState, p: InkPluckState, how: PluckEnd, tick: number): void {
  s.dropping = 0;
  if (how !== "pot") {
    s.fails++;
    s.tries = (s.tries ?? 0) + 1;
    s.flashKind = 2;
    s.flashTick = tick;
    s.failedBall = { x: over(p.coin.x, 16), y: over(p.coin.y, 16) };
    p.missed = { how, made: p.made, trail: p.trail, coin: p.coin, tick, landAt: p.landAt, top: p.top, lands: p.lands };
    Object.assign(p, freshDrop(s.list[s.level]!));
    return;
  }
  const rules = INK_PLUCK_LEVELS[inkFlexName(s.flex)];
  const par = s.list[s.level]!.inkPar!;
  const used = Math.ceil(usedU(p.bridges) / U);
  const last = p.made[p.made.length - 1];
  const inkGot = pluckInkCredit(rules, used, par);
  const pluckGot = last && last.share >= 62 ? pluckCredit(rules, last.off) : 0;
  s.flashKind = 1;
  s.flashTick = tick;
  s.lastInk = used;
  s.inkPar = (s.inkPar ?? 0) + inkGot;
  if (used <= par) s.parLevels = (s.parLevels ?? 0) + 1;
  p.inks = [...p.inks, inkGot];
  p.plucks = [...p.plucks, pluckGot];
  if (pluckGot >= 1000) p.perfect++;
  s.levels++;
  p.hold = p.let = p.thumb = p.bag = null;
  if (s.levels >= s.list.length) {
    s.ended = 1;
    s.endedTick = tick;
  } else p.cheer = INK_PLUCK.cheer;
}

function step(state: InkState, input: ArcadeInputEvent | null, runTicks: number): InkState {
  if (state.ended) return state;
  const tick = state.tick + 1;
  const was = state.pluck!;
  const p: InkPluckState = { ...was, coin: { ...was.coin }, ...(was.thumb ? { thumb: { ...was.thumb } } : {}), ...(was.hold ? { hold: { ...was.hold } } : {}) };
  const s: InkState = { ...state, tick, pluck: p };
  const win = INK_PLUCK_LEVELS[inkFlexName(s.flex)].win;
  if (p.cheer > 0) {
    if (--p.cheer === 0) {
      s.level++;
      s.tries = 0;
      Object.assign(p, fresh(s.list[s.level]!));
    }
  } else if (!s.dropping) {
    if (input?.k === INK_INPUT_PEN) pen(s, p, input, tick);
    else if (input?.k === KIND.lift) lift(p);
    else if (input?.k === KIND.undo) p.bridges = p.bridges.slice(0, -1);
    else if (input?.k === KIND.clear) p.bridges = [];
    else if (input?.k === KIND.release && p.bridges.length) {
      p.raw = [];
      p.draft = null;
      p.wait = INK_PLUCK.rattle;
      p.missed = null;
      s.dropping = 1;
      s.dropTicks = 0;
      look(p, s.list[s.level]!, tick - 1);
    }
  } else if (input) {
    if (input.k === INK_INPUT_GRAB && !p.thumb) p.thumb = { x: input.a * (U / 4), y: input.b * (U / 4), pull: 0, lean: 0 };
    else if (p.thumb && (input.k === INK_INPUT_PULL || input.k === INK_INPUT_LET)) {
      p.thumb.pull = input.a;
      p.thumb.lean = input.b;
      if (input.k === INK_INPUT_LET) {
        if (!p.hold) grab(p, s.list[s.level]!, tick - 1);
        if (p.hold) setPull(p, p.hold, input.a, input.b);
        letGo(p, s.list[s.level]!, win, tick);
      }
    }
  }
  if (s.dropping) {
    s.dropTicks++;
    const how = dropTick(s, p, win, tick);
    if (how) settle(s, p, how, tick);
  }
  if (tick >= runTicks && !s.ended) {
    // The buzzer: a coin already dropped is played out, with no more pulls.
    if (s.dropping) {
      p.hold = p.thumb = p.bag = null;
      let how: PluckEnd | null = null;
      for (let t = tick + 1; !how; t++) how = dropTick(s, p, win, t);
      settle(s, p, how, tick);
    }
    s.ended = 1;
    s.endedTick = tick;
  }
  if (p.bridges !== was.bridges || p.draft !== was.draft || s.level !== state.level) {
    share(s, true);
  } else share(s, false);
  return s;
}

/* ============================== Scoring ============================== */

const N = INK_PLUCK_DROPS;
const CORE_MAX = 60;
const INK_MAX = 54;
const PLUCK_MAX = 55;
const SPEED_MAX = 31;
/** The plucks that count: the best five, so the first drop may be rolled in. */
export const INK_PLUCKS_PAID = 5;

export const INK_V22_STD: StdSpec = {
  field: "inkRev",
  rev: 22,
  parts: [
    { key: "core", label: "Coins potted", max: CORE_MAX, how: `${CORE_MAX / N} for each coin in the pot` },
    { key: "ink", label: "Ink saved", max: INK_MAX, how: `${INK_MAX / N} for each coin potted within its ink target, less for more ink` },
    { key: "pluck", label: "Plucks", max: PLUCK_MAX, how: `${PLUCK_MAX / INK_PLUCKS_PAID} for letting go right on the landing and potting it, less the further off, your best ${INK_PLUCKS_PAID}` },
    { key: "speed", label: "Speed", max: SPEED_MAX, how: `pot all six with ${INK_PLUCK_LEVELS.normal.speedFullLeftS} s left for all of it (Easy ${INK_PLUCK_LEVELS.easy.speedFullLeftS} s, Hard ${INK_PLUCK_LEVELS.hard.speedFullLeftS} s, Expert ${INK_PLUCK_LEVELS.expert.speedFullLeftS} s), falling to 0 at the buzzer` },
  ],
};

/** The pluck points that count, per mille: the best INK_PLUCKS_PAID of them. */
export function inkPluckPaid(state: InkState): number {
  return [...(state.pluck?.plucks ?? [])].sort((a, b) => b - a).slice(0, INK_PLUCKS_PAID).reduce((n, v) => n + v, 0);
}

export function inkPluckParts(state: InkState): StdPart[] {
  const levels = clampInt(state.levels, 0, N);
  const full = INK_PLUCK_LEVELS[inkFlexName(state.flex)].speedFullLeftS * TICKS_PER_SECOND;
  const left = INK_PLUCK_RUN_S * TICKS_PER_SECOND - (state.endedTick || state.tick);
  const done = levels >= N;
  const { points } = stdRoundOnce([
    { max: CORE_MAX, got: levels, of: N },
    { max: INK_MAX, got: state.inkPar ?? 0, of: 1000 * N },
    { max: PLUCK_MAX, got: inkPluckPaid(state), of: 1000 * INK_PLUCKS_PAID },
    { max: SPEED_MAX, got: done ? left : 0, of: full },
  ]);
  const perfect = state.pluck?.perfect ?? 0;
  return [
    stdPart(INK_V22_STD, "core", points[0]!, `${levels} of ${N} coins`),
    stdPart(INK_V22_STD, "ink", points[1]!, `${state.parLevels ?? 0} of ${N} within target`),
    stdPart(INK_V22_STD, "pluck", points[2]!, `${perfect} perfect`),
    stdPart(INK_V22_STD, "speed", points[3]!, done ? `${Math.floor(left / TICKS_PER_SECOND)} s left` : "not every coin"),
  ];
}

const games = new Map<InkFlexLevel, ArcadeGame<InkState, ArcadeInputEvent | null>>();
/** inkRev 22 at a level (anything else is Normal). */
export function inkPluckGame(level?: unknown): ArcadeGame<InkState, ArcadeInputEvent | null> {
  const name = inkFlexName(level);
  let game = games.get(name);
  if (!game) {
    const runTicks = INK_PLUCK_RUN_S * TICKS_PER_SECOND;
    game = {
      ...ink.inkBridgeGame,
      runTicks,
      init: (seed) => {
        const list = inkPluckCourse(seed, name);
        return { ...inkFlexInit(seed, name, ink.INK_REV_PLUCK, list), band: BAND_STRICT_MARK, tries: 0, pluck: { ...fresh(list[0]!), plucks: [], inks: [], perfect: 0 } };
      },
      step: bandStep((s: InkState, e: ArcadeInputEvent | null) => step(s, e, runTicks)),
      score: (state) => stdScore(inkPluckParts(state), Boolean(state.acted)),
      inputRanges: INK_PLUCK_INPUT_RANGES,
    };
    games.set(name, game);
  }
  return game;
}

/** The numbers a checkpoint folds in (inkCheckpoint). */
export function inkPluckValues(p: InkPluckState): number[] {
  const c = p.coin;
  const out = [p.bridges.length, p.raw.length, usedU(p.bridges), c.x, c.y, c.vx, c.vy, c.on, c.seg, c.u, c.sp, p.wait, p.cheer, p.lands, p.hold?.pull ?? -1, p.hold?.lean ?? 0, p.bag?.at ?? -1, p.let?.at ?? -1, ...p.plucks, ...p.inks];
  for (const b of p.bridges) out.push(b.len, b.most);
  return out;
}
