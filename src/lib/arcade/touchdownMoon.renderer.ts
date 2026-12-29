/**
 * Touchdown's signed December 2026 look for touchdownRev 2 (docs/arcade-standard/touchdown.md): the whole screen is one
 * pixel dusk over the moon; the sim's 390 px world stands at its foot, its pads where the signed picture has them; three
 * dials, the five pad lights and the fuel over it; and the finishes: five beacons up off the last pad, the empty tank's
 * last spark run down to the lander, or the clock's rings coming down over it. The three keys are the stage's own
 * (puzzles/touchdown.tsx).
 *
 * The ground, the pad and the craft are drawn within 2 px of the sim's cells. Display only: it reads the state and never
 * writes to it.
 */
import { arcadeReducedEffects } from "@/lib/fx/lowEnd";
import { reducedMotion } from "./art.renderer";
import { banked, endClock, type EndClock } from "./retroEnd.renderer";
import type { ArenaSceneView } from "./arenaScene.renderer";
import { sidePanel, type FootSize } from "./retroFoot.renderer";
import { bits, clamp, css, easeIn, easeOut, glow, hash, lerp, puff, smooth, spark, type Ctx } from "./retroGlow.renderer";
import {
  touchdownGrade, touchdownGroundTop, touchdownGustAt, touchdownPad, touchdownPadTick, touchdownPerfects, touchdownRevOf, TD2_CRASH_TICKS, TD2_FALL, TD2_LEAN, TD2_SIDE, TD_COL_PX, TD_FP, TD_HOLD_TICKS, TD_MAX_Q, TD_WORLD_H, TD_WORLD_W,
  type TouchdownPad, type TouchdownState,
} from "./touchdown";
import {
  AMBER, backdrop, CYAN, dialArt, DIAL, drawBeacon, drawBlast, drawCraft, drawGust, drawPad, drawPiece, drawRing, groundArt, groundRow, lampArt, PX, RED, STARS, type DialKind, type GroundCut, type Piece,
} from "./touchdownArt.renderer";

/** The finish's length (ms), win or loss. */
export const TOUCHDOWN_FINISH_MS = 2_700;
const FONT = "'Archivo', system-ui, sans-serif";

/* ───────────────────────── where things are ───────────────────────── */

export interface MoonView {
  /** CSS px a unit; the picture in units; where the world's own (0, 0) stands in it. */
  u: number;
  W: number;
  H: number;
  x0: number;
  off: number;
  /** The horizon's row and the picture's size, art px. */
  hz: number;
  LW: number;
  LH: number;
}
const snap = (v: number) => Math.round(v / PX) * PX;
/** `still`: the world's own box alone (the intro, the reveal), its foot on the picture's. */
export function touchdownMoonView(size: FootSize, still: boolean): MoonView {
  const h = size.height + (size.foot ?? 0);
  const u = Math.min(size.width / TD_WORLD_W, h / (still ? TD_WORLD_H : 560));
  const W = size.width / u;
  const H = h / u;
  const off = snap(still ? H - TD_WORLD_H : H - lerp(514, 534, clamp((H - 615) / 160)));
  const LH = Math.ceil(H / PX);
  return { u, W, H, x0: snap((W - TD_WORLD_W) / 2), off, LW: Math.ceil(W / PX), LH, hz: Math.round(still ? (off + 300) / PX : LH * 0.705) };
}
/** The ground as drawn, in the picture's art px: the sim's own columns, their edges broken by no more than one art px. */
export function touchdownGroundCut(pad: TouchdownPad, v: MoonView): GroundCut {
  const at = (i: number) => touchdownGroundTop(pad, Math.floor(((i + 0.5) * PX - v.x0) / TD_COL_PX));
  const padL = Math.round((pad.padL + v.x0) / PX);
  const padR = Math.round((pad.padR + v.x0) / PX);
  const top = Array.from({ length: v.LW }, (_, i) => {
    const t = at(i);
    const row = Math.round((v.off + t) / PX);
    if (i >= padL && i < padR) return row;
    // A step's corner is worn off, and the lip is never quite straight.
    if (at(i - 1) > t + 2 || at(i + 1) > t + 2) return row + 1;
    const h = hash(i >> 1, pad.padY, 7);
    return row + (h < 0.22 ? 1 : h > 0.8 ? -1 : 0);
  });
  return { top, padL, padR, padTop: Math.round((v.off + pad.padY) / PX) };
}
/** Out past the picture (the wide computer layout's sides and foot): the night, and the ground's own dark. */
export function touchdownMoonScene(ctx: Ctx, view: ArenaSceneView): void {
  const g = ctx.createLinearGradient(0, view.top, 0, view.bottom);
  for (const [k, c] of [[0, "#0a0824"], [0.4, "#2f1a6c"], [0.66, "#972f9c"], [0.74, "#26124e"], [1, "#0d0722"]] as const) g.addColorStop(k, c);
  ctx.fillStyle = g;
  ctx.fillRect(view.left, view.top, view.right - view.left, view.bottom - view.top);
}

/* ───────────────────────── the dials ───────────────────────── */

/** The fall dial: green to the last good landing speed, amber to the last safe one, red past it. */
const fallAt = (t: number) => (t <= TD2_FALL[1] ? (0.5 * t) / TD2_FALL[1] : t <= TD2_FALL[2] ? 0.5 + (0.25 * (t - TD2_FALL[1])) / (TD2_FALL[2] - TD2_FALL[1]) : 0.75 + 0.25 * clamp((t - TD2_FALL[2]) / 15));
/** A dial read from its middle, either way. */
const leanAt = (t: number, lim: readonly [number, number, number], far: number) => {
  const a = Math.abs(t);
  const k = a <= lim[1] ? (0.14 * a) / lim[1] : a <= lim[2] ? 0.14 + (0.16 * (a - lim[1])) / (lim[2] - lim[1]) : 0.3 + 0.2 * clamp((a - lim[2]) / (far - lim[2]));
  return 0.5 + (t < 0 ? -k : k);
};
/** Where the three needles stand, 0 to 1 along their arcs: the colours are the landing's own limits. */
export function touchdownDials(s: Pick<TouchdownState, "vx" | "vy" | "ang">): Record<DialKind, number> {
  return { down: fallAt((Math.max(0, s.vy) * 30) / 4096), side: leanAt((s.vx * 30) / 4096, TD2_SIDE, 25), tilt: leanAt(s.ang, TD2_LEAN, TD_MAX_Q) };
}
const CELLS = 22;
const FUEL_Y = 62;
const fuelFoot = (v: MoonView) => FUEL_Y + v.H * 0.33;
function hud(ctx: Ctx, s: TouchdownState, v: MoonView, end: EndClock | null): void {
  const at = touchdownDials(s);
  const was = ctx.imageSmoothingEnabled;
  ctx.imageSmoothingEnabled = false;
  (["down", "side", "tilt"] as const).forEach((k, i) => {
    const art = dialArt(k, at[k]);
    if (art) ctx.drawImage(art, snap(v.W / 2 + (i - 1) * 68 - (DIAL * PX) / 2), snap(39 - (DIAL * PX) / 2), DIAL * PX, DIAL * PX);
  });
  const done = s.landings.length;
  const landed = s.ended ? (end ? end.t * 60 : 99) : s.phase === 1 ? s.tick - (s.holdEnd - TD_HOLD_TICKS) : 99;
  for (let i = 0; i < s.lv.pads; i++) {
    const x = v.W / 2 - 46 + i * 23;
    const on = i < done;
    if (on) glow(ctx, x, 84, 17, "#4BFF7A", 0.75);
    const pop = on && i === done - 1 && landed < 14 && !reducedMotion() ? 1 + 0.5 * (1 - landed / 14) : 1;
    const art = lampArt(on ? "done" : i === done && !s.ended ? "now" : "next");
    if (art) ctx.drawImage(art, x - 9 * pop, 84 - 9 * pop, 18 * pop, 18 * pop);
  }
  ctx.imageSmoothingEnabled = was;
  // The tank. A landing's fuel climbs back into it.
  const back = s.phase === 1 && s.refill > 0 && !reducedMotion() ? s.refill * (1 - smooth(8, 36, landed)) : 0;
  const fuel = clamp((s.fuel - back) / s.lv.tank);
  const h = (v.H * 0.33) / CELLS;
  const x = v.W - 15;
  const col = fuel > 0.45 ? CYAN : fuel > 0.2 ? AMBER : RED;
  const full = s.fuel > 0 ? Math.max(1, Math.round(fuel * CELLS)) : 0;
  const lost = end && !end.won && end.cause === "fuel";
  for (let i = 0; i < CELLS; i++) {
    const on = i >= CELLS - full;
    const y = FUEL_Y + i * h;
    ctx.fillStyle = "rgba(8,5,38,0.75)";
    ctx.fillRect(x - 5.5, y - 1, 11, h);
    ctx.fillStyle = on ? css(col) : !full && (lost || i === CELLS - 1) ? (lost ? "rgba(255,59,92,0.42)" : RED) : "rgba(150,130,220,0.28)";
    ctx.fillRect(x - 4, y, 8, h - 2);
    if (!on) continue;
    ctx.fillStyle = "rgba(255,255,255,0.6)";
    ctx.fillRect(x - 4, y, 3, h - 2);
  }
  if (full) glow(ctx, x, FUEL_Y + (CELLS - full / 2) * h, 30, col, 0.3, Math.max(1, full * 0.12));
  else glow(ctx, x, FUEL_Y + (CELLS - 0.5) * h, 24, RED, 0.9);
}

/* ───────────────────────── the world ───────────────────────── */

function twinkle(ctx: Ctx, v: MoonView, tick: number): void {
  if (arcadeReducedEffects() || reducedMotion()) return;
  STARS.forEach(([x, y], i) => {
    const a = Math.sin(tick / 34 + i * 2.1);
    if (a > 0.2) glow(ctx, ((x * v.LW) / 260 + 0.5) * PX, ((y * v.LH) / 528 + 0.5) * PX, 13, "#CFE0FF", 0.55 * (a - 0.2));
  });
}
/** The steady wind across the sky, and a gust's own body, front first, down to the ground. */
function winds(ctx: Ctx, s: TouchdownState, v: MoonView): void {
  const still = reducedMotion();
  const tick = still ? 0 : s.tick;
  const wind = s.deal.wind;
  const few = arcadeReducedEffects() ? 0.6 : 1;
  if (wind) {
    const m = Math.abs(wind) / 750;
    const dir = Math.sign(wind);
    const span = v.W + 90;
    for (let i = 0, n = Math.round((6 + 11 * m) * few); i < n; i++) {
      const at = (hash(i, 1, 16) * span + tick * (0.7 + 2.1 * m) * (0.8 + 0.4 * hash(i, 4, 16))) % span;
      drawGust(ctx, dir > 0 ? at - 60 : v.W + 60 - at, v.H * lerp(0.14, 0.6, hash(i, 2, 16)), 12 + hash(i, 3, 16) * 26, dir, 1);
    }
  }
  const pt = touchdownPadTick(s);
  for (const g of s.deal.gusts) {
    const at = touchdownGustAt(g, pt);
    if (!at) continue;
    ctx.save();
    ctx.beginPath();
    ctx.rect(v.x0 + at.l, 0, at.r - at.l, v.H);
    ctx.clip();
    const wide = at.r - at.l;
    const back = g.dir > 0 ? at.l : at.r;
    for (let i = 0, n = Math.round(26 * few); i < n; i++) {
      const p = i < 7 ? 0.72 + 0.2 * hash(i, 6, 5) : (hash(i, 1, 5) + (still ? 0 : pt / 90)) % 1;
      const len = 14 + hash(i, 3, 5) * 26;
      drawGust(ctx, v.x0 + back + g.dir * (p * (wide + 40) - 40), lerp(v.off + 6, v.off + TD_WORLD_H * 0.9, (i + hash(i, 2, 5)) / n), len, g.dir, 1);
      if (i % 2) drawGust(ctx, v.x0 + back + g.dir * (p * (wide + 40) - 34), lerp(v.off + 6, v.off + TD_WORLD_H * 0.9, (i + hash(i, 2, 5)) / n) + 3, len * 0.7, g.dir, 0.8);
    }
    ctx.restore();
  }
}
/** One pad's ground and deck, `dx` along from its place. */
function land(ctx: Ctx, s: TouchdownState, k: number, pad: TouchdownPad, v: MoonView, dx: number, on: number, sweep: number): void {
  const cut = touchdownGroundCut(pad, v);
  const art = groundArt(`${s.seed}:${s.level}:${k}:${v.off}`, v.LH, cut);
  if (art) {
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(art, dx, groundRow(cut) * PX, art.width * PX, art.height * PX);
    ctx.imageSmoothingEnabled = true;
  }
  drawPad(ctx, v.x0 + pad.padL + dx, v.off + pad.padY, pad.padR - pad.padL, on, sweep);
}
/** Ticks at the end of a pad's hold over which the next one slides in. */
const PAN = 24;

/* ── the crash ── */
interface Bit {
  k: Piece;
  /** Where it flies to at its furthest (the signed picture's own spread), how it turns, its size, and where it lies. */
  x: number;
  y: number;
  turn: number;
  size: number;
  rest: number;
  lie: number;
}
const BITS: readonly Bit[] = [
  { k: "dome", x: -18, y: -168, turn: -0.5, size: 1.5, rest: 34, lie: 0.24 },
  { k: "left", x: -148, y: -72, turn: -0.8, size: 1.45, rest: -86, lie: 0.42 },
  { k: "right", x: 78, y: -112, turn: 0.7, size: 1.35, rest: 74, lie: -0.32 },
  { k: "leg", x: -112, y: 34, turn: -1.3, size: 1.2, rest: -44, lie: 1.52 },
  { k: "leg", x: 92, y: 10, turn: 1.1, size: 1.15, rest: 112, lie: -1.4 },
  { k: "noz", x: -78, y: -148, turn: 0.6, size: 1.4, rest: -8, lie: -0.5 },
];
/** The lander broken up: the flash, the fireball and its ring, the pieces out and down, the smoke. `t` seconds in. */
function wreck(ctx: Ctx, s: TouchdownState, v: MoonView, t: number, fade: number): void {
  const X = v.x0 + s.crashX / TD_FP;
  const Y = v.off + s.crashY / TD_FP;
  const still = reducedMotion();
  ctx.save();
  ctx.globalAlpha *= fade;
  const smoke = clamp(t / 0.6) * (still ? 0.7 : 1);
  for (let i = 0; i < 4; i++) {
    const p = still ? i / 4 : (i / 4 + t / 2.4) % 1;
    puff(ctx, X + 6 * Math.sin(i * 2 + p * 3), Y - 10 - p * 150, 16 + 24 * p, 0.7 * smoke * (1 - p) * smooth(0, 0.12, p), 0.5 * (1 - p), i);
  }
  const ball = 1 - smooth(0.3, 0.85, t);
  drawBlast(ctx, X, Y, lerp(18, 60, easeOut(t / 0.22)) * (0.7 + 0.3 * ball), ball);
  if (t < 0.6 && !still) {
    glow(ctx, X, Y, 90, "#FFFFFF", 1 - smooth(0, 0.14, t));
    const r = 24 + 118 * easeOut(t / 0.6);
    ctx.strokeStyle = css("#FFB04A", 0.9 * (1 - t / 0.6));
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(X, Y, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  const ember = clamp(1 - t / 1.4);
  if (ember > 0) glow(ctx, X, Y + 10, 60, "#FF6A1E", 0.8 * ember);
  for (const b of BITS) {
    const gx = clamp(X + b.rest, v.x0 + 14, v.x0 + TD_WORLD_W - 14);
    const gy = v.off + touchdownGroundTop(s.deal, Math.floor((gx - v.x0) / TD_COL_PX)) - (b.k === "leg" ? 4 : 7);
    const out = easeOut(t / 0.42);
    const down = easeIn(clamp((t - 0.36) / 0.5));
    const x = lerp(lerp(X, clamp(X + b.x, v.x0 - 10, v.x0 + TD_WORLD_W + 10), out), gx, still ? 1 : down);
    const y = lerp(lerp(Y, Y + b.y * 0.8, out), gy, still ? 1 : down);
    if (t < 0.6 && !still) {
      for (let i = 4; i > 0; i--) {
        const z = 12 - i * 2;
        ctx.fillStyle = css(i < 3 ? "#FFC24A" : "#FF6A2A", (0.9 - i * 0.17) * (1 - t / 0.6));
        ctx.fillRect(lerp(x, X, i / 6) - z / 2, lerp(y, Y, i / 6) - z / 2, z, z);
      }
    }
    drawPiece(ctx, b.k, x, y, lerp(b.turn * (0.4 + out), b.lie, still ? 1 : down), lerp(b.size, 0.85, still ? 1 : down));
  }
  ctx.restore();
}

/** What the craft leaves behind: the burn's dust off the ground, and the cough of a dry engine. */
function exhaust(ctx: Ctx, s: TouchdownState, v: MoonView, x: number, y: number): void {
  if (s.dry && s.phase === 0) {
    const n = s.trail.length / 3;
    for (let i = 1; i <= 5; i++) {
      const k = (n - i) * 3;
      if (k < 0) break;
      const p = (i - 1 + (touchdownPadTick(s) % 6) / 6) / 5;
      puff(ctx, v.x0 + s.trail[k]!, v.off + s.trail[k + 1]! + 12 - p * 10, 8 + 13 * p, 0.95 * (1 - p), 0.8 * (1 - p), n - i);
    }
    if (s.tick % 26 < 9 && !reducedMotion()) for (const d of [-1, 1]) spark(ctx, x + d * (6 + (s.tick % 26) * 1.6), y + 22 + (s.tick % 26) * 2.2, 6, "#FFB52E", 1 - (s.tick % 26) / 9);
  }
  if (!s.burning || reducedMotion()) return;
  const lean = Math.tan(((s.ang / 4) * Math.PI) / 180);
  const top = touchdownGroundTop(s.deal, Math.floor(s.x / TD_FP / TD_COL_PX));
  const gap = v.off + top - y - 16;
  if (gap > 86) return;
  const gx = x - lean * gap;
  for (let i = 0; i < 4; i++) {
    const p = (s.tick / 26 + i / 4) % 1;
    const d = i % 2 ? 1 : -1;
    puff(ctx, gx + d * (6 + 40 * p), v.off + top - 5 - 9 * p, 7 + 8 * p, 0.62 * (1 - gap / 86) * (1 - p), 0.25, i);
  }
}
/** The landing: a ring off the pad, dust each side, and sparks, more of them the better it was. */
function landing(ctx: Ctx, s: TouchdownState, v: MoonView, age: number): void {
  const l = s.landings.at(-1);
  if (!l || age < 0 || age > 40 || reducedMotion()) return;
  const t = age / 40;
  const x = v.x0 + s.x / TD_FP;
  const y = v.off + s.deal.padY;
  const g = touchdownGrade(l);
  const tone = g === 2 ? "gold" : g === 1 ? "green" : "red";
  drawRing(ctx, x, y + 2, 16 + 74 * easeOut(t), 1 - t, tone);
  for (const d of [-1, 1]) puff(ctx, x + d * (20 + 34 * easeOut(t)), y - 5 - 8 * t, 9 + 9 * t, 0.7 * (1 - t), 0.15, d + 1);
  const n = [2, 5, 9][g]!;
  for (let i = 0; i < n; i++) {
    const q = -Math.PI * ((i + 0.5) / n);
    const d = (34 + 26 * hash(i, 3, 9)) * easeOut(t * 1.4);
    spark(ctx, x + Math.cos(q) * (18 + d), y - 4 + Math.sin(q) * d + 26 * t * t, 6 * (1 - t * 0.7), g === 2 ? "#FFC23A" : g === 1 ? "#6AF0A0" : "#FF8A5A", 1 - t);
  }
}

/* ───────────────────────── the finishes ───────────────────────── */

type P = readonly [number, number];
/** A line of light in squares along `pts`, drawn as far as `upTo` (0 to 1) of its length. */
function run(ctx: Ctx, pts: readonly P[], upTo: number, col: string, size: number, a: number): P {
  let left = pts.reduce((s, p, i) => (i ? s + Math.hypot(p[0] - pts[i - 1]![0], p[1] - pts[i - 1]![1]) : 0), 0) * clamp(upTo);
  const step = arcadeReducedEffects() ? 4.5 : 3;
  let head: P = pts[0]!;
  const squares: P[] = [];
  for (let i = 1; i < pts.length && left > 0; i++) {
    const [ax, ay] = pts[i - 1]!;
    const [bx, by] = pts[i]!;
    const d = Math.hypot(bx - ax, by - ay) || 1;
    const to = Math.min(d, left);
    for (let k = 0; k < to; k += step) squares.push([snap(ax + ((bx - ax) * k) / d), snap(ay + ((by - ay) * k) / d)]);
    head = [ax + ((bx - ax) * to) / d, ay + ((by - ay) * to) / d];
    left -= to;
  }
  if (a <= 0.01) return head;
  squares.forEach(([x, y], i) => i % 5 === 0 && glow(ctx, x, y, size * 3.4, col, 0.32 * a));
  ctx.fillStyle = css(col, a);
  for (const [x, y] of squares) ctx.fillRect(x - size / 2, y - size / 2, size, size);
  ctx.fillStyle = css("#FFFBE0", 0.95 * a);
  for (const [x, y] of squares) ctx.fillRect(x - size / 4, y - size / 4, size / 2, size / 2);
  return head;
}
/** Every pad is down: the deck turns gold, five beacons go up off it, and a line of light joins them into a crown. */
function finishWon(ctx: Ctx, s: TouchdownState, v: MoonView, c: EndClock): void {
  const w = s.deal.padR - s.deal.padL;
  const mid = v.x0 + (s.deal.padL + s.deal.padR) / 2;
  const y = v.off + s.deal.padY;
  for (const from of [0.3, 0.75, 1.2]) {
    const k = clamp((c.t - from) / 0.9);
    if (k > 0 && k < 1) drawRing(ctx, mid, y + 3, w * 0.4 + 90 * easeOut(k), 1 - k, "gold");
  }
  // The deck lies in its own gold light.
  const lit = smooth(0.1, 0.6, c.t);
  glow(ctx, mid, y, w * 0.85, "#FFC23A", 0.85 * lit, 0.42);
  const base = Math.min(v.H * 0.5, y - 96);
  const high = Math.min(v.H * 0.295, base - 60);
  const sink = smooth(1.85, 2.6, c.t);
  const arch = [0, 42, 88, 43, -3];
  const at = [-2, -1, 0, 1, 2].map((i, n): P => {
    const up = easeOut((c.t - 0.35 - 0.13 * n) / 0.75);
    const x = lerp(mid + (i * 0.4 * w) / 2, clamp(mid, v.x0 + 100, v.x0 + TD_WORLD_W - 100) + i * 42, up);
    return [x, lerp(y - 4, lerp(high, base, sink) - arch[n]!, up)];
  });
  const beat = c.rest || reducedMotion() || arcadeReducedEffects() ? 0 : 1;
  at.forEach((p, n) => {
    const up = clamp((c.t - 0.35 - 0.13 * n) / 0.75);
    if (up > 0) drawBeacon(ctx, mid + ((n - 2) * 0.4 * w) / 2, y, p[0], p[1], clamp(up * 5), 1 + 0.12 * beat * Math.sin(c.t * 11 + n));
  });
  const crown: P[] = [];
  at.forEach((p, n) => {
    if (n) {
      const q = at[n - 1]!;
      crown.push([(p[0] + q[0]) / 2, Math.min(Math.max(p[1], q[1]) + 62, y - 58)]);
    }
    crown.push(p);
  });
  const drawn = clamp((c.t - 1.6) / 0.62);
  if (drawn > 0) {
    const [hx, hy] = run(ctx, crown, drawn, "#FFC23A", 6, 0.95);
    if (drawn < 1) spark(ctx, hx, hy, 11, "#FFE07A", 1);
  }
}
/** The tank is dry: the lander lies lit where it came down, and the last spark runs down the empty column and out to it. */
function finishDry(ctx: Ctx, s: TouchdownState, v: MoonView, c: EndClock, x: number, y: number): void {
  const X = v.W - 15;
  const foot = fuelFoot(v);
  const down = clamp((c.t - 0.1) / 0.75);
  const cx = Math.min(x + 16, X - 6);
  const cy = y + 2;
  const elbow = Math.max(foot + 8, cy - Math.min(46, (X - cx) * 0.7 + 6));
  const line: P[] = [[X, foot], [X, elbow], [cx, cy]];
  const along = clamp((c.t - 0.85) / 0.5);
  if (along > 0) {
    const [hx, hy] = run(ctx, line, along, "#FF7A4A", 4.5, lerp(1, 0.8, clamp(c.t - 1.4)));
    if (along < 1) spark(ctx, hx, hy, 11, "#FFB45A", 1);
  }
  if (down > 0 && down < 1) spark(ctx, X, lerp(FUEL_Y, foot, easeIn(down)), 13, "#FF8A5A", 1);
  // Down where it ran out: gold rings go out over the ground, its last vapour goes up, and sparks climb out of it on long tails.
  const hit = c.t - 0.15;
  if (hit <= 0 || c.rest || reducedMotion()) return;
  for (const from of [0, 0.3]) {
    const k = clamp((hit - from) / 1.5);
    if (k > 0 && k < 1) drawRing(ctx, x, y + 17, 24 + 170 * easeOut(k), (1 - k) * 0.95, "gold");
  }
  // Keep the last plume over the court when the final pad is on the left.
  const drift = x - v.x0 < 118 ? 1 : -1;
  const roll = clamp(hit / 1.6);
  glow(ctx, x + drift * 130 * easeOut(roll), y + 10, 74, "#FFB070", 1.1 * Math.sin(Math.PI * roll), 0.7);
  for (let i = 0; i < 6; i++) {
    const p = clamp((hit - i * 0.1) / 1.6);
    if (p <= 0 || p >= 1) continue;
    const px = x + drift * (14 + 70 * p) + 18 * Math.sin(i * 2.3);
    const py = y - 20 - 215 * easeOut(p) + i * 14;
    glow(ctx, px, py, 34 + 26 * p, "#A45CFF", 0.95 * (1 - p));
    puff(ctx, px, py, 11 + 15 * p, 0.7 * (1 - p), 0.1, i);
  }
  for (let i = 0; i < 8; i++) {
    const p = clamp((hit - 0.1 - i * 0.1) / 1.6);
    if (p <= 0 || p >= 1) continue;
    const up = (300 - 30 * i + 40 * hash(i, 1, 3)) * easeOut(p);
    const dx = drift * (22 + 74 * hash(i, 2, 3)) * easeOut(p);
    const a = 1 - smooth(0.6, 1, p);
    const long = Math.min(up, 101) * (1 - 0.35 * p);
    const n = Math.max(1, Math.round(long / 3));
    const [hx, hy] = [x + dx, y - 10 - up];
    for (const [w, col, k] of [[7, "#FF8A6A", 0.35], [3, "#FFE3C0", 0.9]] as const) {
      ctx.fillStyle = css(col, k * a);
      for (let j = 0; j < n; j++) {
        const t = j / n;
        const wide = w * (1 - 0.75 * t);
        ctx.fillRect(snap(hx - (dx / Math.max(up, 1)) * long * t) - wide / 2, hy + long * t, wide, long / n + 0.5);
      }
    }
    glow(ctx, hx, hy, 26, "#FFB070", 0.8 * a);
    // A star of pixels: a white heart and four thin arms.
    ctx.fillStyle = css("#FFD9B8", 0.9 * a);
    ctx.fillRect(snap(hx) - 9, snap(hy) - 0.75, 18, 1.5);
    ctx.fillRect(snap(hx) - 0.75, snap(hy) - 12, 1.5, 24);
    ctx.fillStyle = css("#FFFFFF", a);
    ctx.fillRect(snap(hx) - 4.5, snap(hy) - 1.5, 9, 3);
    ctx.fillRect(snap(hx) - 1.5, snap(hy) - 4.5, 3, 9);
  }
}
/** The clock: its rings come down over the craft, one behind another, and lie still on the pad it never reached. */
function finishTime(ctx: Ctx, s: TouchdownState, v: MoonView, c: EndClock, x: number, y: number, front: boolean): void {
  const mid = v.x0 + (s.deal.padL + s.deal.padR) / 2;
  const floor = v.off + s.deal.padY - 5;
  const top = 116;
  const N = 8;
  for (let i = 0; i < N; i++) {
    const p = clamp((c.t - 0.12 - i * 0.17) / 1.25);
    if (p <= 0) continue;
    const k = p * p * (3 - 2 * p);
    const ry = lerp(top, floor - (N - 1 - i) * 1.5, k);
    // The near half of the column passes in front of the craft, the far half behind it.
    if (front !== ry > y) continue;
    const wide = Math.sin(Math.PI * clamp((ry - top) / Math.max(1, floor - top))) ** 0.8;
    const lying = p >= 1 ? (i >= N - 2 ? 1 : 1 - smooth(0, 0.45, c.t - 0.12 - i * 0.17 - 1.25)) : 1;
    drawRing(ctx, lerp(x, mid, k), ry, 30 + 60 * wide, 0.95 * lying * clamp(p * 8), "cyan");
  }
}
/** The wind that closes in as the clock goes. */
function rush(ctx: Ctx, v: MoonView, c: EndClock): void {
  const a = smooth(0, 0.35, c.t) * lerp(1, 0.45, smooth(1.9, 2.6, c.t));
  const t = reducedMotion() || c.rest ? 2.7 : c.t;
  // Long violet runs lean across behind it, as the picture's do.
  for (let i = 0, n = arcadeReducedEffects() ? 12 : 30; i < n; i++) {
    const len = 80 + 150 * hash(i, 5, 43);
    const at = (hash(i, 1, 43) * (v.W + 240) + t * (190 + 120 * hash(i, 2, 43))) % (v.W + 240) - 200;
    const y = v.H * lerp(0.12, 0.76, (i + hash(i, 3, 43)) / n);
    const rise = (hash(i, 4, 43) - 0.5) * 0.24;
    const thick = i % 3 ? 3 : 4.5;
    for (let k = 0; k < len; k += 6) {
      ctx.fillStyle = css(i % 3 ? "#A884FF" : "#FF9CF6", a * (0.1 + 0.8 * Math.sin((Math.PI * (k + 3)) / (len + 6)) ** 0.7));
      ctx.fillRect(snap(at + k), snap(y + k * rise), 6, thick);
    }
  }
  for (let i = 0, n = arcadeReducedEffects() ? 14 : 30; i < n; i++) {
    const span = v.W + 160;
    const at = (hash(i, 1, 41) * span + t * (150 + 160 * hash(i, 2, 41))) % span;
    const y = v.H * lerp(0.13, 0.74, (i + hash(i, 3, 41)) / n);
    drawGust(ctx, at - 110, y, 30 + 42 * hash(i, 4, 41), 1, a);
    if (i % 3 === 0) drawGust(ctx, at - 122, y + 3, 24 + 36 * hash(i, 5, 41), 1, a);
  }
}

/* ───────────────────────── the draw ───────────────────────── */

export interface MoonOpts {
  /** The world's own box alone, as the intro and the reveal show it. */
  still?: boolean;
  /** The reveal's map: the last pad's flight traced, its start and gust marked, no dials. */
  reveal?: boolean;
}

function frame(ctx: Ctx, s: TouchdownState, size: FootSize, o: MoonOpts): void {
  const v = touchdownMoonView(size, Boolean(o.still));
  const end = o.still ? null : endClock("touchdown", s.ended !== 0, TOUCHDOWN_FINISH_MS / 1000);
  ctx.save();
  ctx.scale(v.u, v.u);
  const sky = backdrop(v.LW, v.LH, v.hz);
  if (sky) {
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(sky, 0, 0, v.LW * PX, v.LH * PX);
    ctx.imageSmoothingEnabled = true;
  } else {
    ctx.fillStyle = "#2f1a6c";
    ctx.fillRect(0, 0, v.W, v.H);
  }
  // Once it is down the next pad slides in under the same sky, and is there before the craft is.
  const holding = s.phase === 1 && !s.ended && !o.still;
  const next = holding ? touchdownPad(s.seed, s.level, s.pad + 1, touchdownRevOf(s.rev)) : null;
  const pan = holding && !reducedMotion() ? smooth(PAN, 2, s.holdEnd - s.tick) : 0;
  const slide = -snap(pan * v.W);
  if (size.strip) {
    land(ctx, s, s.pad, s.deal, v, slide, 1, 0);
    if (next && pan > 0) land(ctx, s, s.pad + 1, next, v, slide + snap(v.W), 1, 0);
    ctx.restore();
    return;
  }
  twinkle(ctx, v, s.tick);
  if (!o.reveal) winds(ctx, s, v);
  const lost = end && !end.won ? end.cause : "";
  if (lost === "clock") rush(ctx, v, end!);
  const on = lost ? 1 - smooth(0.25, 1.15, end!.t) : 1;
  land(ctx, s, s.pad, s.deal, v, slide, on, end?.won ? clamp(end.t / 0.4) : 0);
  if (next) {
    // The next pad's ground is painted while the craft stands still, a few ticks before it is seen.
    if (pan > 0) land(ctx, s, s.pad + 1, next, v, slide + snap(v.W), 1, 0);
    else if (s.tick - (s.holdEnd - TD_HOLD_TICKS) === 14) groundArt(`${s.seed}:${s.level}:${s.pad + 1}:${v.off}`, v.LH, touchdownGroundCut(next, v));
  }
  if (o.reveal) traced(ctx, s, v);

  const x = v.x0 + s.x / TD_FP + slide;
  let y = v.off + s.y / TD_FP;
  if (s.phase === 3) {
    const t = (s.tick - (s.holdEnd - TD2_CRASH_TICKS)) / 60 + (end ? end.t : o.still ? 3 : 0);
    const leave = s.ended ? 1 : 1 - smooth(TD2_CRASH_TICKS / 60 - 0.3, TD2_CRASH_TICKS / 60, t);
    if (lost === "clock") finishTime(ctx, s, v, end!, x, y, false);
    wreck(ctx, s, v, t, leave);
    if (lost === "clock") finishTime(ctx, s, v, end!, x, y, true);
    if (lost === "fuel") finishDry(ctx, s, v, end!, x, y);
  } else {
    if (end?.won) finishWon(ctx, s, v, end);
    const down = s.phase === 1 || s.phase === 2;
    let q = s.ang;
    if (lost === "clock" && !down && !reducedMotion() && !end!.rest) {
      const sway = smooth(0.9, 1.3, end!.t) * (1 - smooth(2, 2.6, end!.t));
      q += Math.sin(end!.t * 5.2) * 34 * sway;
      y += Math.sin(end!.t * 4) * 5 * sway;
    }
    if (lost === "clock") finishTime(ctx, s, v, end!, x, y, false);
    if (!o.reveal) exhaust(ctx, s, v, x, y);
    const flight = touchdownPadTick(s);
    // Back at the top of an approach it comes in out of a flash of light.
    if (flight < 16 && s.phase === 0 && s.tick > 16 && !reducedMotion()) glow(ctx, x, y, 90, "#9BEBFF", 0.9 * (1 - flight / 16));
    // The plume keeps its full length in open flight. Close to the
    // surface the dust takes over without a flame through the deck.
    let burn = 0;
    const calm = reducedMotion() || arcadeReducedEffects();
    if (s.burning && !s.ended) {
      const surface = v.off + touchdownGroundTop(s.deal, Math.floor(s.x / TD_FP / TD_COL_PX));
      const thrust = calm ? 1.14 : 1.04 + 0.1 * (Math.floor(s.tick / 2) % 3);
      burn = Math.min(thrust, Math.max(0, surface - y - 13) / 44);
    }
    drawCraft(ctx, x, y, q, { burn, beat: calm ? 0 : Math.floor(s.tick / 3) });
    if (s.phase === 1) landing(ctx, s, v, end ? 40 * Math.min(1, end.t / 0.7) : s.tick - (s.holdEnd - TD_HOLD_TICKS));
    if (lost === "clock") finishTime(ctx, s, v, end!, x, y, true);
    if (lost === "fuel") finishDry(ctx, s, v, end!, x, y);
  }
  if (!o.reveal) hud(ctx, s, v, end);
  if (end) banked(ctx, v.W, v.H, end, 124);
  ctx.restore();
}
/** The play picture. */
export function drawTouchdownMoon(ctx: Ctx, s: TouchdownState, size: FootSize): void {
  sidePanel(size, () => [["Pad", `${Math.min(s.pad + 1, s.lv.pads)}/${s.lv.pads}`], ["", `${s.level[0]!.toUpperCase()}${s.level.slice(1)}`], ["Perfect", touchdownPerfects(s.landings)]]);
  frame(ctx, s, size, {});
}
/** The world's own box alone: the intro still, a replay's last frame, and (`reveal`) the last approach traced. */
export function drawTouchdownWorld(ctx: Ctx, s: TouchdownState, size: FootSize, reveal = false): void {
  frame(ctx, s, size, { still: true, reveal });
}

/* ───────────────────────── the reveal's trace ───────────────────────── */

function tag(ctx: Ctx, v: MoonView, x: number, y: number, text: string, col: string): void {
  ctx.font = `800 13px ${FONT}`;
  const w = ctx.measureText(text).width + 14;
  const l = clamp(x - w / 2, 4, v.W - w - 4);
  ctx.fillStyle = "rgba(10,6,38,0.9)";
  ctx.fillRect(l, y, w, 21);
  ctx.fillStyle = col;
  ctx.fillRect(l, y, w, 1.5);
  ctx.fillRect(l, y + 19.5, w, 1.5);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, l + w / 2, y + 11);
}
/** The last pad's flight: cyan squares coasting, amber burning, with its start and the gust it met. */
function traced(ctx: Ctx, s: TouchdownState, v: MoonView): void {
  const t = s.trail;
  if (t.length < 3) return;
  for (let i = 0; i < t.length; i += 3) {
    const col = t[i + 2] ? "#FFB52E" : "#58E8FF";
    const x = snap(v.x0 + t[i]!);
    const y = snap(v.off + t[i + 1]!);
    glow(ctx, x, y, 10, col, 0.35);
    ctx.fillStyle = "#0A0626";
    ctx.fillRect(x - 3, y - 3, 6, 6);
    ctx.fillStyle = col;
    ctx.fillRect(x - 2.25, y - 2.25, 4.5, 4.5);
  }
  tag(ctx, v, v.x0 + t[0]!, Math.max(4, v.off + t[1]! - 34), "START", "#7CF0FF");
  bits(ctx, v.x0 + t[0]!, v.off + t[1]!, 2, ["010", "111", "010"], "#7CF0FF");
  if (s.gustX >= 0) {
    // Clear of START where the gust met the craft at the very top.
    const y = v.off + s.gustY - 34;
    const near = Math.abs(s.gustY - t[1]!) < 26 && Math.abs(s.gustX - t[0]!) < 130;
    tag(ctx, v, v.x0 + s.gustX, Math.max(4, near ? y - 26 : y), s.gustLean ? "GUST: LEANT IN" : "GUST: DRIFTED", "#FFC23A");
  }
}
