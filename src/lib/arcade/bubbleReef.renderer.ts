/**
 * Coral Pop's signed look, "Sunlit reef" (December 2026; docs/build-dec-2026/arcade-finals.md, Coral Pop): glass bubbles
 * with a creature in each, hanging from twisted coral roots in open water, a brass launcher with its speed ring, the two
 * bubbles waiting on its arm, the chamber on its left, and the rescued chests on the sand beneath it. Render only, for
 * bubbleRev 16 (coral roots) and 17, whose earned shots fill the chamber and whose double roots let a cluster swing; older
 * revisions keep bubble.renderer.ts's own painters.
 *
 * The pictures in public/strategy/reef-*.webp are the signed mockup's own layers (its drawing code and Blender sprites).
 * One layout (`reefLayout`) serves the drawing, the pointer and the finishes; the sim's world is never read any other way.
 */
import { cutSince } from "./demoFeed";
import type { CanvasSize } from "./engine";
import type { ArenaSceneView } from "./arenaScene.renderer";
import { artHash, reducedMotion } from "./art.renderer";
import { hudInWorld } from "./hudPlacement";
import { seaClock, seaDeviceScale, seaNow, seaSprite } from "./seas.renderer";
import { steadyLayer } from "./steadyLayer.renderer";
import { strategyArtVersion, strategyImage } from "./strategyArt";
import { strategyStats } from "./strategyFrame.renderer";
import { arcadeReducedEffects } from "@/lib/fx/lowEnd";
import {
  BUB_CHEST, BUB_COLS, BUB_LAGOON_H, BUB_LEFT, BUB_R, BUB_ROW_H, BUB_SHOOTER_LIFT, BUB_SHOOTER_X, BUB_SHORT_TRAIL_PX, BUB_SIXTH, BUB_TOP,
  BUB_BOMB, BUB_JOKER, BUB_LINE, BUB_SPECIALS, BUB_V17_EARN, BUB_V17_MINE_REACH, BUB_V8_CHESTS, BUB_WALL, BUB_WORLD_W,
  bubCellX, bubCellY, bubColour, bubNextColour, bubRowCols, bubRowsOf, bubStdCleared, bubSwapHit, bubV16Forecast, bubV17See,
  type BubLastShot, type BubState, type BubV17Seen,
} from "./bubble";
import { colOf, fates, rootAfter, swingStage, waveTimes, type Swinging } from "./bubbleShots";

type Ctx = CanvasRenderingContext2D;
const TAU = Math.PI * 2;
const D = BUB_R * 2;
/** World y of the launcher's centre. */
const GUN_Y = BUB_LAGOON_H - BUB_SHOOTER_LIFT;
/** The signed picture is drawn 390 units wide with bubbles 38 units apart: this many of its units to a world pixel. */
const UNIT = 38 / D;

const clamp = (v: number, lo = 0, hi = 1): number => Math.max(lo, Math.min(hi, v));
const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
const smooth = (a: number, b: number, v: number): number => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const outBack = (t: number): number => 1 + 2.2 * (t - 1) ** 3 + 1.2 * (t - 1) ** 2;
const rgba = (hex: string, a: number): string => {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`;
};

/* ================================ Layout ================================ */

export interface ReefLayout {
  /** CSS px to a world px, and to one of the signed picture's units. */
  k: number;
  u: number;
  /** The world's origin on the canvas. */
  x: number;
  y: number;
  /** The launcher's centre and the foot of the rescued chests, in canvas px. */
  gx: number;
  gy: number;
  foot: number;
}

/** The well's height in world px, from the roots' feet to the sand. */
const WELL = 650;

export function reefLayout({ width, height }: CanvasSize): ReefLayout {
  // Wall to wall with a small margin each side, as signed; a short screen shrinks until the whole well fits.
  // (650: the feet of the coral roots show above the top row at 375x667, or nobody could see what holds a cluster up.)
  const k = Math.min(width / 349, height / WELL);
  const u = k / UNIT;
  const spare = Math.max(0, height - WELL * k);
  const gy = height - 64 * k - Math.min(spare, 14.5 * u);
  return { k, u, x: (width - BUB_WORLD_W * k) / 2, y: gy - GUN_Y * k, gx: width / 2, gy, foot: height - 1 * u };
}

/** A canvas point in world px (the drag's anchor and its reach are measured there). */
export function reefPoint(x: number, y: number, size: CanvasSize): { x: number; y: number } {
  const at = reefLayout(size);
  return { x: (x - at.x) / at.k, y: (y - at.y) / at.k };
}

/** The next bubble and the one after it on the launcher's arm, from its centre in the signed units. */
const ARM = [
  { x: 98, y: 20, r: 18.5 },
  { x: 145, y: 30.5, r: 14.5 },
] as const;
const LOADED_R = 26;

/** Whether a tap swaps the loaded bubble with the next: the sim module's own reach, and the ring the next one is drawn in. */
export function reefSwapHit(p: { x: number; y: number }): boolean {
  const next = ARM[0];
  return bubSwapHit(p) || Math.hypot(p.x - BUB_SHOOTER_X - next.x / UNIT, p.y - GUN_Y - next.y / UNIT) <= 24;
}

/** The chamber's seats, Joker, Mine and Torpedo from the top: their middles from the launcher's centre, signed units. */
const SEATS = [{ x: -75, y: -47 }, { x: -88.5, y: -0.5 }, { x: -75, y: 46 }] as const;
/** The ball in a seat, and the seat's brass ring, where the way to the next one shows. */
const SEAT_R = 16.6;
const SEAT_RING = 19.4;
/** The seat a tap is on (1 Joker, 2 Mine, 3 Torpedo), or 0: the nearest one, as far as halfway to the launcher's own ring. */
export function reefSeatHit(p: { x: number; y: number }): number {
  const x = (p.x - BUB_SHOOTER_X) * UNIT, y = (p.y - GUN_Y) * UNIT;
  const far = SEATS.map((seat) => Math.hypot(x - seat.x, y - seat.y));
  const k = far.indexOf(Math.min(...far));
  return far[k]! <= 32 && Math.hypot(x, y) > 52 ? k + 1 : 0;
}

/** The middle of a seat (1 to 3), in world px. */
export const reefSeatAt = (seat: 1 | 2 | 3): { x: number; y: number } => ({ x: BUB_SHOOTER_X + SEATS[seat - 1]!.x / UNIT, y: GUN_Y + SEATS[seat - 1]!.y / UNIT });

/* ================================ Light and sprites ================================ */

/** A soft additive light, kept as a sprite (one per colour) and scaled. */
function glow(ctx: Ctx, x: number, y: number, r: number, colour: string, a: number): void {
  if (a <= 0.004 || r <= 0.5) return;
  const sprite = seaSprite(`reef-glow-${colour}`, 96, (c, s) => {
    const g = c.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
    for (let i = 0; i <= 10; i++) g.addColorStop(i / 10, rgba(colour, (1 - i / 10) ** 2));
    c.fillStyle = g;
    c.fillRect(0, 0, s, s);
  });
  if (!sprite) return;
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  ctx.globalAlpha *= clamp(a);
  ctx.drawImage(sprite as CanvasImageSource, x - r, y - r, r * 2, r * 2);
  ctx.restore();
}

/** A soft shadow, wider than tall. */
function shade(ctx: Ctx, x: number, y: number, w: number, h: number, a: number): void {
  const sprite = seaSprite("reef-shade", 64, (c, s) => {
    const g = c.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
    g.addColorStop(0, "rgba(2,20,44,1)");
    g.addColorStop(1, "rgba(2,20,44,0)");
    c.fillStyle = g;
    c.fillRect(0, 0, s, s);
  });
  if (!sprite) return;
  ctx.save();
  ctx.globalAlpha *= a;
  ctx.drawImage(sprite as CanvasImageSource, x - w, y - h, w * 2, h * 2);
  ctx.restore();
}

/** One small air bubble. */
function air(ctx: Ctx, x: number, y: number, r: number, a: number): void {
  const sprite = seaSprite("reef-air", 40, (c, s) => {
    const R = s / 2 - 0.5;
    const g = c.createRadialGradient(s * 0.4, s * 0.4, R * 0.3, s / 2, s / 2, R);
    g.addColorStop(0, "rgba(180,240,255,.05)");
    g.addColorStop(0.8, "rgba(180,240,255,.18)");
    g.addColorStop(1, "rgba(230,252,255,.75)");
    c.fillStyle = g;
    c.beginPath();
    c.arc(s / 2, s / 2, R, 0, TAU);
    c.fill();
    c.fillStyle = "rgba(255,255,255,.9)";
    c.beginPath();
    c.ellipse(s * 0.33, s * 0.3, R * 0.24, R * 0.15, -0.6, 0, TAU);
    c.fill();
  });
  if (!sprite || a <= 0) return;
  const was = ctx.globalAlpha;
  ctx.globalAlpha = was * clamp(a);
  ctx.drawImage(sprite as CanvasImageSource, x - r, y - r, r * 2, r * 2);
  ctx.globalAlpha = was;
}

/** The balls' strip: crab, starfish, fish, jellyfish, shell, seahorse, chest, then the Joker, Mine and Torpedo. */
const BALL_PX = 176;
/** How far a strip cell reaches past the ball's own radius. */
const BALL_REACH = 1.06;
/** Each kind's light, for its pop and its rim. */
const RIM = ["#ff9a92", "#fff0a0", "#a4ffd0", "#aadcff", "#e8c4ff", "#eaf6ff", "#ffe6b0", "#cfc4ff", "#dfeaf4", "#b4fff4"] as const;
const kindOf = (value: number): number => (value >= 1 && value <= 5 ? value - 1 : value === BUB_SIXTH ? 5 : value === BUB_CHEST ? 6 : value + 1);

/** A bubble at canvas px (x, y), radius r. */
function ball(ctx: Ctx, value: number, x: number, y: number, r: number, a = 1, turn = 0): void {
  if (a <= 0.01 || r <= 0.3) return;
  const strip = strategyImage("reef-balls");
  const kind = kindOf(value);
  const dpr = seaDeviceScale(ctx);
  const sprite = seaSprite(`reef-ball-${kind}-${strip ? strategyArtVersion() : "code"}`, Math.ceil(r * BALL_REACH * 2 * dpr), (c, s) => {
    if (strip) {
      c.imageSmoothingQuality = "high";
      c.drawImage(strip, kind * BALL_PX, 0, BALL_PX, BALL_PX, 0, 0, s, s);
      // The cold reflection of the seafloor stays inside the glass.
      c.beginPath();
      c.arc(s / 2, s / 2, s * 0.435 / BALL_REACH, 0.24 * Math.PI, 0.57 * Math.PI);
      c.strokeStyle = "rgba(172,248,255,0.54)";
      c.lineWidth = s * 0.023;
      c.stroke();
      return;
    }
    // Before the pictures arrive (and where there are none): plain glass in the bubble's colour.
    const R = s / 2 / BALL_REACH;
    const g = c.createRadialGradient(s * 0.38, s * 0.3, R * 0.05, s / 2, s / 2, R);
    g.addColorStop(0, "#FFFFFF");
    g.addColorStop(0.3, bubColour(value));
    g.addColorStop(1, bubColour(value));
    c.fillStyle = g;
    c.beginPath();
    c.arc(s / 2, s / 2, R, 0, TAU);
    c.fill();
  });
  if (!sprite) return;
  const q = r * BALL_REACH;
  const was = ctx.globalAlpha;
  ctx.globalAlpha = was * a;
  if (turn) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(turn);
    ctx.drawImage(sprite as CanvasImageSource, -q, -q, q * 2, q * 2);
    ctx.restore();
  } else ctx.drawImage(sprite as CanvasImageSource, x - q, y - q, q * 2, q * 2);
  ctx.globalAlpha = was;
}

/** A rescued chest standing on `foot`, `w` px wide; `open` 0 (shut) to 1 (open, its light standing up out of it). */
function chest(ctx: Ctx, x: number, foot: number, w: number, open = 0, flip = false, light = 1, cone = false): void {
  shade(ctx, x, foot - w * 0.08, w * 0.62, w * 0.2, 0.5);
  const shut = strategyImage("reef-chest");
  const wide = strategyImage("reef-chest-open");
  const put = (img: HTMLImageElement, sy: number, a: number) => {
    const h = (w * img.naturalHeight) / img.naturalWidth;
    ctx.save();
    ctx.globalAlpha *= a;
    ctx.translate(x, foot);
    ctx.scale(flip ? -1 : 1, sy);
    ctx.drawImage(img, -w / 2, -h, w, h);
    ctx.restore();
  };
  if (open <= 0) {
    if (shut) put(shut, 1, 1);
    else {
      ctx.fillStyle = "#8a4a22";
      ctx.fillRect(x - w / 2, foot - w * 0.8, w, w * 0.8);
    }
    return;
  }
  // The lid goes up in one swing: the shut chest gives way to the open one as its light comes out.
  if (light > 0) {
    ctx.save();
    // Its light stands up out of it: a soft haze with no edge, or, off a lost board, a warm cone up the launcher.
    if (cone) {
      ctx.globalCompositeOperation = "screen";
      ctx.translate(x, foot - w * 0.8);
      const beam = ctx.createLinearGradient(0, 0, 0, -w * 3.4);
      beam.addColorStop(0, rgba("#ffd68a", 0.13 * open * light));
      beam.addColorStop(0.5, rgba("#ffe0a4", 0.07 * open * light));
      beam.addColorStop(1, rgba("#ffeac0", 0));
      ctx.fillStyle = beam;
      // Three cones inside one another, so its edge is soft.
      for (const wide of [1.02, 0.94, 0.86]) {
        ctx.beginPath();
        ctx.moveTo(-w * 0.4, 0);
        ctx.lineTo(-w * 1.15 * wide, -w * 3.4);
        ctx.lineTo(w * 1.15 * wide, -w * 3.4);
        ctx.lineTo(w * 0.4, 0);
        ctx.fill();
      }
      glow(ctx, 0, -w * 0.1, w * 1.1, "#ffd890", 0.2 * open * light);
    } else {
      ctx.translate(x, foot - w * 0.75);
      ctx.scale(1, 1.55);
      glow(ctx, 0, -w * 0.62, w * 1.25, "#ffe9c4", 0.2 * open * light);
      glow(ctx, 0, -w * 0.2, w * 0.8, "#ffdfa6", 0.16 * open * light);
    }
    ctx.restore();
    glow(ctx, x, foot - w * 0.7, w * 1.1, "#ffc060", 0.14 * open * light);
  }
  if (wide) put(wide, lerp(0.72, 1, outBack(open)), 1);
  if (light > 0) glow(ctx, x, foot - w * 0.66, w * 0.5, "#ffe6a0", 0.12 * open * light);
}

/* ================================ The water, the far reef and the sand (behind the play canvas) ================================ */

/** The baked floor picture: 390 × 352 signed units, its middle plain sand. */
const FLOOR_H = 352;

export function reefFill(ctx: Ctx, view: Pick<ArenaSceneView, "left" | "right" | "bottom">): void {
  const w = view.right - view.left;
  const h = view.bottom;
  ctx.save();
  ctx.translate(view.left, 0);
  const water = strategyImage("reef-water");
  if (water) {
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(water, 0, 0, w, h);
  } else {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, "#2f9cc4");
    g.addColorStop(0.45, "#0b5a94");
    g.addColorStop(1, "#04254f");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  }
  const floor = strategyImage("reef-floor");
  const s = Math.min(w / 390, h / 640);
  if (floor) {
    const px = floor.naturalWidth / 390;
    const y = h - FLOOR_H * s;
    const side = 195 * s;
    if (w <= 390 * s + 0.5) ctx.drawImage(floor, 0, y, w, FLOOR_H * s);
    else {
      // A wide screen: the two banks of coral at their own size, the plain sand between them drawn out.
      const cut = Math.min(150 * s, side);
      ctx.drawImage(floor, 150 * px, 0, 90 * px, floor.naturalHeight, cut - 0.5, y, w - 2 * cut + 1, FLOOR_H * s);
      ctx.drawImage(floor, 0, 0, 150 * px, floor.naturalHeight, 0, y, cut, FLOOR_H * s);
      ctx.drawImage(floor, 240 * px, 0, 150 * px, floor.naturalHeight, w - cut, y, cut, FLOOR_H * s);
    }
  } else {
    ctx.fillStyle = "#6f7c80";
    ctx.fillRect(0, h - 90 * s, w, 90 * s);
  }
  const edge = ctx.createRadialGradient(w / 2, h * 0.42, 250 * s, w / 2, h * 0.45, Math.max(580 * s, w * 0.75));
  edge.addColorStop(0, "rgba(0,14,40,0)");
  edge.addColorStop(1, "rgba(0,14,40,.4)");
  ctx.fillStyle = edge;
  ctx.fillRect(0, 0, w, h);
  ctx.restore();
}

/** The finish's own light on the whole screen, behind the play canvas (which lights what it draws itself). */
export function reefFinishLight(ctx: Ctx, view: Pick<ArenaSceneView, "left" | "right" | "bottom">, won: boolean, p: number): void {
  const w = view.right - view.left;
  ctx.save();
  ctx.translate(view.left, 0);
  finishLight(ctx, w, view.bottom, won, p);
  ctx.restore();
}

function finishLight(ctx: Ctx, w: number, h: number, won: boolean, p: number): void {
  if (!won) {
    ctx.fillStyle = `rgba(1,12,38,${0.38 * smooth(0.02, 0.24, p)})`;
    ctx.fillRect(0, 0, w, h);
    return;
  }
  const a = 0.2 * smooth(0.04, 0.24, p) + 0.12 * smooth(0.6, 0.9, p);
  const sun = ctx.createLinearGradient(0, 0, 0, h);
  sun.addColorStop(0, `rgba(214,250,255,${a})`);
  sun.addColorStop(0.36, `rgba(190,238,250,${a * 0.58})`);
  sun.addColorStop(0.62, `rgba(170,220,240,${a * 0.14})`);
  sun.addColorStop(1, `rgba(206,232,240,${a * 0.1})`);
  ctx.fillStyle = sun;
  ctx.fillRect(0, 0, w, h);
}

/* ================================ What the drawing remembers ================================ */

interface Gone {
  value: number;
  /** World px, where it hung. */
  x: number;
  y: number;
  born: number;
  /** It bursts (part of the group), or falls (nothing held it any more). */
  falls: boolean;
  seed: number;
  /** A chest: its place on the sand. */
  slot: number;
  /** bubbleRev 17: nothing of it is drawn before this (the reef still holds it). */
  from?: number;
}
/** bubbleRev 17: one root as it was dealt, over one or two of the bubbles it holds. */
interface Braid {
  /** Its middle, world px. */
  x: number;
  feet: { cell: number; x: number; broke: number }[];
  /** How far its twist leans to its last foot, signed units. */
  lean: number;
  seat?: RootSeat;
}
interface Blast {
  value: number;
  x: number;
  y: number;
  born: number;
}
/** Where a root sits on the top row: its middle (world px) and how wide its two arms stand (1 = as painted). */
interface RootSeat {
  x: number;
  wide: number;
}
interface Memo {
  tick: number;
  grid: number[];
  roots: number[];
  descents: number;
  dropAt: number;
  gone: Gone[];
  /** Every root's column, and when it broke (-1 while it holds). */
  stems: { col: number; broke: number; seat?: RootSeat }[];
  /** The last shot: its colour, where it was last seen, and when it stuck. */
  flight: number;
  shot: { x: number; y: number };
  stuck: number;
  stuckAt: number;
  /** The queue's place and the swaps, and when the launcher last loaded or swapped. */
  queueAt: number;
  swaps: number;
  loadAt: number;
  swapAt: number;
  trail: { x: number; y: number }[];
  /** bubbleRev 17: the roots, the last shot played out, what a Torpedo has gone through, blasts, and shots on their way to a seat. */
  braids: Braid[];
  last: BubLastShot | undefined;
  bored: number[];
  blasts: Blast[];
  earns: (Blast & { k: number })[];
  arm: number;
  armAt: number;
  armWas: number;
}
const memos = new WeakMap<object, Memo>();
const POP_MS = 300;
const POP_STEP_MS = 42;
const FALL_G = 1150;
const CHEST_MS = 1150;
const DROP_MS = 170;
const LOAD_MS = 190;

function neighbours(cell: number): number[] {
  const row = Math.floor(cell / BUB_COLS), col = cell % BUB_COLS, odd = row % 2;
  return [[row, col - 1], [row, col + 1], [row - 1, col - 1 + odd], [row - 1, col + odd], [row + 1, col - 1 + odd], [row + 1, col + odd]]
    .filter(([r, c]) => r! >= 0 && c! >= 0 && c! < bubRowCols(r!))
    .map(([r, c]) => r! * BUB_COLS + c!);
}

function memoFor(ctx: Ctx, state: BubState): Memo {
  const now = seaNow();
  const known = memos.get(ctx);
  const m: Memo = known && state.tick >= known.tick && !cutSince(known) ? known : {
    tick: state.tick, grid: state.grid.slice(), roots: [...(state.roots ?? [])], descents: state.descents, dropAt: -1e9, gone: [],
    stems: (state.roots ?? []).map((cell) => ({ col: cell % BUB_COLS, broke: -1 })), flight: state.flightColour,
    shot: { x: state.x / 256, y: state.y / 256 }, stuck: -1, stuckAt: -1e9,
    queueAt: state.queueAt, swaps: state.swaps ?? 0, loadAt: -1e9, swapAt: -1e9, trail: [],
    braids: state.seats ? braidsOf(state) : [], last: state.last, bored: [], blasts: [], earns: [], arm: state.arm ?? 0, armAt: -1e9, armWas: 0,
  };
  if (m !== known) memos.set(ctx, m);
  if (state.tick === m.tick) return m;
  const removed: number[] = [];
  if (state.seats) shotOver(m, state, now);
  else for (let i = 0; i < state.grid.length; i++) {
    if (m.grid[i] && !state.grid[i]) removed.push(i);
    else if (!m.grid[i] && state.grid[i]) {
      m.stuck = i;
      m.stuckAt = now;
    }
  }
  if (removed.length) {
    // The group is what touches the shot in its own colour; the rest was only hanging from it.
    const colour = m.flight;
    const order = new Map<number, number>();
    const shotAt = state.flightColour ? m.shot : { x: state.x / 256, y: state.y / 256 };
    const from = removed.filter((i) => m.grid[i] === colour && Math.hypot(bubCellX(Math.floor(i / BUB_COLS), i % BUB_COLS) - shotAt.x, bubCellY(Math.floor(i / BUB_COLS), m.descents) - shotAt.y) < D * 1.7);
    for (const i of from) order.set(i, 1);
    for (const queue = [...from]; queue.length; ) {
      const at = queue.shift()!;
      for (const n of neighbours(at)) if (!order.has(n) && removed.includes(n) && m.grid[n] === colour) {
        order.set(n, order.get(at)! + 1);
        queue.push(n);
      }
    }
    const last = Math.max(0, ...order.values());
    let slot = (state.chests ?? 0) - removed.filter((i) => m.grid[i] === BUB_CHEST).length;
    if (colour) m.gone.push({ value: colour, x: shotAt.x, y: shotAt.y, born: now, falls: false, seed: state.tick, slot: 0 });
    for (const i of removed) {
      const row = Math.floor(i / BUB_COLS);
      const step = order.get(i);
      const value = m.grid[i]!;
      m.gone.push({
        value, x: bubCellX(row, i % BUB_COLS), y: bubCellY(row, m.descents), falls: step === undefined, seed: artHash(i * 7919 + state.tick),
        born: now + (step === undefined ? last * POP_STEP_MS + 40 + (artHash(i) % 5) * 16 : step * POP_STEP_MS), slot: value === BUB_CHEST ? slot++ : 0,
      });
    }
    if (m.gone.length > 120) m.gone.splice(0, m.gone.length - 120);
  }
  if (!state.seats) for (const cell of m.roots) if (!state.roots?.includes(cell)) {
    const stem = m.stems.find((s) => s.col === cell % BUB_COLS && s.broke < 0);
    if (stem) stem.broke = now;
  }
  if (state.descents > m.descents) m.dropAt = now;
  if (state.queueAt !== m.queueAt) m.loadAt = now;
  if ((state.swaps ?? 0) !== m.swaps) m.swapAt = now;
  if (state.flightColour) {
    if (!m.flight) m.trail = [];
    m.trail.push({ x: state.x / 256, y: state.y / 256 });
    if (m.trail.length > 14) m.trail.shift();
  } else m.trail = [];
  m.tick = state.tick;
  m.grid = state.grid.slice();
  m.roots = [...(state.roots ?? [])];
  m.descents = state.descents;
  m.queueAt = state.queueAt;
  m.swaps = state.swaps ?? 0;
  m.flight = state.flightColour;
  m.shot = { x: state.x / 256, y: state.y / 256 };
  return m;
}

/* ================================ bubbleRev 17: what the memo keeps ================================ */

const TICK = 1000 / 60;
const EARN_MS = 560;
const BLAST_MS = 420;

/** The roots as dealt: the four of two clusters in pairs, and any other number one by one (as is a run joined part way). */
function braidsOf(state: BubState): Braid[] {
  const roots = [...(state.roots ?? [])].sort((a, b) => a - b);
  const each = roots.length === 4 ? 2 : 1;
  const out: Braid[] = [];
  for (let k = 0; k < roots.length; k += each) {
    const feet = roots.slice(k, k + each).map((cell) => ({ cell, x: bubCellX(0, colOf(cell)), broke: -1 }));
    out.push({ x: feet.reduce((n, f) => n + f.x, 0) / feet.length, feet, lean: 0 });
  }
  return out;
}

/** Takes in a shot that has ended since the last frame, and the bubbles a Torpedo is going through. */
function shotOver(m: Memo, state: BubState, now: number): void {
  const pop = (cell: number, value: number, x: number, y: number, born: number, from: number, falls: boolean, slot = 0): void => {
    m.gone.push({ value, x, y, born, falls, seed: artHash(cell * 7919 + state.tick), slot, from });
  };
  const at = (cell: number, descents: number): [number, number] => [bubCellX(Math.floor(cell / BUB_COLS), colOf(cell)), bubCellY(Math.floor(cell / BUB_COLS), descents)];
  for (const cell of state.hits ?? []) if (!m.bored.includes(cell)) {
    m.bored.push(cell);
    pop(cell, state.grid[cell]!, ...at(cell, state.descents), now, now, false);
  }
  if ((state.arm ?? 0) !== m.arm) {
    m.armAt = now;
    m.armWas = m.arm;
    m.arm = state.arm ?? 0;
  }
  const last = state.last;
  if (!last || last === m.last) return;
  m.last = last;
  const x = last.x / 256, y = last.y / 256;
  const special = last.value === BUB_JOKER || last.value === BUB_BOMB || last.value === BUB_LINE;
  // Frames can be far apart (a follower catching up): what ended long ago is not played again.
  const began = now - (state.tick - last.tick) * TICK;
  if (special) m.blasts.push({ value: last.value, x, y, born: began });
  else if (!last.waves[0]?.popped.length) {
    for (let i = 0; i < last.grid.length; i++) if (last.grid[i] && !m.grid[i]) {
      m.stuck = i;
      m.stuckAt = began;
    }
  }
  const times = waveTimes(last.waves);
  const grid = [...last.grid];
  const fallen: { cell: number; value: number; born: number; from: number }[] = [];
  last.waves.forEach((wave, w) => {
    const start = began + times[w]!.pops * TICK;
    const [fx, fy] = w || !wave.popped.length ? (wave.popped.length ? at(wave.popped[0]!, state.descents) : [x, y]) : [x, y];
    let end = 0;
    for (const cell of wave.popped) {
      const [px, py] = at(cell, w ? state.descents : last.descents);
      const wait = last.value === BUB_LINE && !w ? 0 : Math.min(6, Math.hypot(px - fx, py - fy) / D) * POP_STEP_MS;
      end = Math.max(end, wait);
      if (w || !m.bored.includes(cell)) pop(cell, grid[cell]!, px, py, start + wait, start, false);
      grid[cell] = 0;
    }
    for (const cell of wave.fallen) {
      const born = start + end + 40 + (artHash(cell) % 5) * 16;
      if (grid[cell] === BUB_CHEST) fallen.push({ cell, value: BUB_CHEST, born, from: start });
      else pop(cell, grid[cell]!, ...at(cell, w ? state.descents : last.descents), born, start, true);
      grid[cell] = 0;
    }
    for (const { cells, by } of wave.swings) {
      const values = cells.map((i) => grid[i]!);
      for (const i of cells) grid[i] = 0;
      cells.forEach((i, k) => (grid[i + by] = values[k]!));
    }
  });
  let slot = (state.chests ?? 0) - fallen.length;
  for (const f of fallen) pop(f.cell, f.value, ...at(f.cell, last.descents), f.born, f.from, true, slot++);
  for (const k of last.earned) m.earns.push({ k, value: BUB_SPECIALS[k]!, x, y, born: began + 180 });
  // The roots go with their bubbles; a cut one breaks as its bubble pops.
  for (const braid of m.braids) for (const foot of braid.feet) {
    if (foot.broke >= 0) continue;
    const to = rootAfter(foot.cell, last.waves);
    if (to === null) foot.broke = began;
    else foot.cell = to;
  }
  // Shots missed between two frames (a follower catching up): every foot on a root that still stands, or gone.
  const spare = (state.roots ?? []).filter((cell) => !m.braids.some((b) => b.feet.some((f) => f.broke < 0 && f.cell === cell)));
  for (const foot of m.braids.flatMap((b) => b.feet)) {
    if (foot.broke >= 0 || state.roots?.includes(foot.cell)) continue;
    spare.sort((a, b) => Math.abs(a - foot.cell) - Math.abs(b - foot.cell));
    const near = spare.shift();
    if (near === undefined) foot.broke = 0;
    else foot.cell = near;
  }
  m.bored = [];
  if (m.gone.length > 120) m.gone.splice(0, m.gone.length - 120);
}

/* ================================ The pieces ================================ */

/** The root's picture: 170 × 740 signed units, the bubble it holds at (84, 484), its curl of fine tips below. */
const ROOT = { w: 170, h: 740, x: 84, y: 484 };

/**
 * One twisted root down to the top row at canvas (x, y), its arms `wide` times as far apart as painted. Its fine ends
 * show only in the gaps between touching bubbles (`nest`), so none hangs loose in open water.
 */
function root(ctx: Ctx, x: number, y: number, u: number, wide: number, flip: boolean, nest: Path2D | null, broken = 0): void {
  const art = strategyImage("reef-root");
  if (broken >= 1) return;
  const top = -4;
  // A broken one keeps a short stub for a moment, its break still bright, and draws up out of sight.
  const foot = broken > 0 ? y - 16 * u - (y + 40 * u) * broken ** 2 : y;
  if (foot <= top) return;
  ctx.save();
  ctx.beginPath();
  if (broken > 0 || !nest) ctx.rect(x - ROOT.x * u - 4, top, ROOT.w * u + 8, foot - top);
  if (broken > 0 || !nest) ctx.clip();
  else ctx.clip(nest);
  const lift = broken > 0 ? (y + 40 * u) * broken ** 2 : 0;
  if (art) {
    ctx.translate(x, y - lift);
    ctx.scale(flip ? -wide : wide, 1);
    ctx.drawImage(art, -ROOT.x * u, -ROOT.y * u, ROOT.w * u, ROOT.h * u);
  } else {
    ctx.strokeStyle = "#e0523f";
    ctx.lineWidth = 12 * u;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, y - lift);
    ctx.stroke();
  }
  ctx.restore();
  if (broken > 0) glow(ctx, x, foot, 24 * u, "#ffb070", 0.9 * (1 - broken));
}

/** Where the picture's two thick arms end, from its middle, and where they part (signed units down the picture). */
const ARMS = [-27.5, 29.5] as const;
const PART = { from: 425, to: 484, lean: 330 } as const;
/**
 * A double root (bubbleRev 17): the same picture, each arm bent to the bubble it holds (`feet`, canvas px; null once cut).
 * A cut arm draws back to the twist, its break still bright for a moment, and the twist leans to the one that is left.
 */
function fork(ctx: Ctx, x: number, y: number, u: number, feet: readonly ({ x: number } | null)[], cut: readonly number[], lean: number, nest: Path2D | null): void {
  const art = strategyImage("reef-root");
  ctx.save();
  if (nest) ctx.clip(nest);
  if (!art) {
    ctx.strokeStyle = "#e0523f";
    ctx.lineWidth = 11 * u;
    for (const foot of feet) if (foot) {
      ctx.beginPath();
      ctx.moveTo(x, -4);
      ctx.quadraticCurveTo(x, y - 30 * u, foot.x, y);
      ctx.stroke();
    }
    ctx.restore();
    return;
  }
  const px = art.naturalWidth / ROOT.w, half = ROOT.w / 2;
  const top = Math.max(0, Math.floor((ROOT.y - (y + 6) / u) / 4) * 4);
  const was = ctx.globalAlpha;
  // Thin slices where the arms bend, so their edges stay smooth.
  for (let sy = top, step = 4; sy < ROOT.h; sy += step) {
    step = sy >= PART.lean && sy < PART.to ? 1 : 4;
    const h = Math.min(step + 0.6, ROOT.h - sy);
    const leaning = lean * smooth(PART.lean, PART.to, sy), part = smooth(PART.from, PART.to, sy);
    const dy = y + (sy - ROOT.y) * u;
    if (part <= 0) {
      ctx.drawImage(art, 0, sy * px, ROOT.w * px, h * px, x + (leaning - half) * u, dy, ROOT.w * u, h * u);
      continue;
    }
    // The small twig in the middle goes with the left arm, whole.
    const split = half + (sy < 490 ? 8 * smooth(430, 445, sy) : 0);
    feet.forEach((foot, k) => {
      const slice = (from: number, to: number, bend: number): void =>
        ctx.drawImage(art, from * px, sy * px, (to - from) * px, h * px, x + (leaning + bend + from - half) * u, dy, (to - from) * u, h * u);
      if (foot) return slice(k ? split : 0, k ? ROOT.w : split, ((foot.x - x) / u - ARMS[k]! - lean) * part);
      // A cut arm draws back up; the side branch beside it stays.
      const beside = sy < 478 ? (k ? lerp(100, 124, smooth(422, 462, sy)) : lerp(72, 50, smooth(422, 466, sy))) : k ? ROOT.w : 0;
      if (sy < 478) slice(k ? beside : 0, k ? ROOT.w : beside, 0);
      const back = clamp((lerp(PART.to + 16, 446, cut[k] ?? 1) - sy) / 12);
      if (back <= 0) return;
      ctx.globalAlpha = was * back;
      slice(k ? split : beside, k ? beside : split, 0);
      ctx.globalAlpha = was;
    });
  }
  ctx.restore();
  feet.forEach((foot, k) => {
    if (!foot && (cut[k] ?? 1) < 1) glow(ctx, x + (lean + ARMS[k]! * 0.6) * u, y - lerp(4, 36, cut[k]!) * u, 24 * u, "#ffb070", 0.9 * (1 - cut[k]!));
  });
}

/** The rope the reef must not reach, on the sim's own line. `hot` 0 to 1 lights its floats. */
function rope(ctx: Ctx, width: number, y: number, u: number, hot: number, spark = -1): void {
  const Y = (x: number): number => y + (Math.sin((x / width) * Math.PI) * 3 - 1.5) * Math.min(1, u);
  ctx.save();
  for (const [colour, w, d] of [["rgba(2,20,40,.45)", 5, 2], ["#a3543a", 4, 0], ["#ffb08a", 1.5, -0.9]] as const) {
    ctx.strokeStyle = colour;
    ctx.lineWidth = w * u;
    ctx.beginPath();
    for (let x = -8; x <= width + 8; x += 8) ctx.lineTo(x, Y(x) + d * u);
    ctx.stroke();
  }
  ctx.strokeStyle = "rgba(90,24,20,.8)";
  ctx.lineWidth = u;
  ctx.beginPath();
  for (let x = 0; x < width; x += 6 * u) {
    ctx.moveTo(x, Y(x) - 1.8 * u);
    ctx.lineTo(x + 3 * u, Y(x) + 1.8 * u);
  }
  ctx.stroke();
  const float = seaSprite("reef-float", 48, (c, s) => {
    const g = c.createRadialGradient(s * 0.34, s * 0.28, s * 0.03, s / 2, s / 2, s / 2);
    g.addColorStop(0, "#ffd9c8");
    g.addColorStop(0.4, "#ff5244");
    g.addColorStop(1, "#8a1420");
    c.fillStyle = g;
    c.beginPath();
    c.ellipse(s / 2, s / 2, s / 2, s * 0.44, 0, 0, TAU);
    c.fill();
  });
  const count = Math.max(7, Math.round(width / (57 * u)));
  const gap = width / (count - 0.15);
  for (let i = 0; i < count; i++) {
    const x = gap * (i + 0.42);
    const lit = Math.max(hot, spark >= 0 ? 1 - Math.abs(x - spark) / (90 * u) : 0);
    if (lit > 0) glow(ctx, x, Y(x), 26 * u, "#ff4a30", 0.8 * lit);
    if (float) ctx.drawImage(float as CanvasImageSource, x - 7.5 * u, Y(x) - 7.5 * u, 15 * u, 15 * u);
  }
  if (spark >= 0 && spark <= width) {
    glow(ctx, spark, Y(spark), 30 * u, "#ffc060", 0.9);
    glow(ctx, spark, Y(spark), 12 * u, "#ffffff", 1);
  }
  ctx.restore();
}

/** The baked launcher and chamber: 330 × 176 signed units, the launcher's centre at (145, 88). */
const GUN = { w: 330, h: 176, x: 145, y: 88 };
const RING_TICKS = 18;

function launcher(ctx: Ctx, at: ReefLayout, bubbles: { value: number; x: number; y: number; r: number }[], speed: number): void {
  const { gx, gy, u } = at;
  const art = strategyImage("reef-gun");
  if (art) ctx.drawImage(art, gx - GUN.x * u, gy - GUN.y * u, GUN.w * u, GUN.h * u);
  else {
    ctx.strokeStyle = "#c98a35";
    ctx.fillStyle = "#33424a";
    ctx.lineWidth = 7 * u;
    for (const [x, y, r] of [[0, 0, 58], [0, 0, 33], [98, 20, 22], [145, 30.5, 18]] as const) {
      ctx.beginPath();
      ctx.arc(gx + x * u, gy + y * u, r * u, 0, TAU);
      ctx.fill();
      ctx.stroke();
    }
  }
  ring(ctx, at, speed);
  if (!speed && bubbles.length > 1) {
    // A swap symbol above the first reserve, clear of the power ring.
    ctx.save();
    ctx.translate(gx + ARM[0].x * u, gy - 17 * u);
    ctx.scale(u, u);
    ctx.beginPath();
    for (const d of [-1, 1]) {
      ctx.moveTo(-10 * d, -4 * d);
      ctx.lineTo(10 * d, -4 * d);
      ctx.lineTo(5 * d, -9 * d);
    }
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.strokeStyle = "#11254E";
    ctx.lineWidth = 6;
    ctx.stroke();
    ctx.strokeStyle = "#FFF3AE";
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.restore();
  }
  for (const b of bubbles) ball(ctx, b.value, gx + b.x * u, gy + b.y * u, b.r * u);
}

/* The chamber (bubbleRev 17). */

/** Each special's own light: the Joker's violet, the Mine's steel, the Torpedo's teal. */
const LIGHT = ["#c9b6ff", "#e6f0fa", "#7dfbe9"] as const;
/** What the aimed shot would do for a seat: fill it, or how far it would bring it (0 to 1). */
interface SeatAim {
  earns: boolean;
  share: number;
}

/** The way to a seat's next shot, on its brass ring: lit as far as it has come, `aim` further as the aimed shot would. */
function seatRing(ctx: Ctx, at: ReefLayout, k: number, share: number, aim: SeatAim | null): void {
  const { gx, gy, u } = at;
  const seat = SEATS[k]!;
  // A mark for each thing it takes: five matches, ten bubbles in one blow, two chests.
  const marks = BUB_V17_EARN[k]!;
  const gap = marks > 5 ? 0.13 : 0.2;
  const arc = (from: number, to: number, colour: string, width: number): void => {
    ctx.strokeStyle = colour;
    ctx.lineWidth = width * u;
    ctx.beginPath();
    ctx.arc(gx + seat.x * u, gy + seat.y * u, SEAT_RING * u, from - Math.PI / 2, to - Math.PI / 2);
    ctx.stroke();
  };
  ctx.save();
  ctx.lineCap = "butt";
  const reach = Math.max(share, aim?.share ?? 0);
  for (let n = 0; n < marks; n++) {
    const from = (n / marks) * TAU + gap / 2, to = ((n + 1) / marks) * TAU - gap / 2;
    arc(from, to, "rgba(20,28,40,.62)", 4.6);
    const upTo = (v: number): boolean => v >= (n + 1) / marks - 1e-6;
    if (upTo(share)) arc(from, to, LIGHT[k]!, 2.9);
    else if (upTo(reach)) arc(from, to, "#ffffff", 2.9);
  }
  ctx.restore();
}

/** The three seats: a shot that is ready, or how near the next one is. */
function chamber(ctx: Ctx, at: ReefLayout, state: BubState, m: Memo, now: number, still: boolean): void {
  const { gx, gy, u } = at;
  m.earns = still ? [] : m.earns.filter((e) => now - e.born < EARN_MS + 700);
  const share = [(state.run ?? 0) / BUB_V17_EARN[0], 0, (state.pair ?? 0) / BUB_V17_EARN[2]];
  SEATS.forEach((seat, k) => {
    const x = gx + seat.x * u, y = gy + seat.y * u;
    const fly = m.earns.find((e) => e.k === k);
    const landed = fly ? now - fly.born - EARN_MS : 1e9;
    if (!state.seats![k]) return seatRing(ctx, at, k, share[k]!, null);
    // In the gun: its seat stands empty, lit, so it is plain where a second tap puts it back.
    if (state.arm === k + 1) return glow(ctx, x, y, 30 * u, LIGHT[k]!, 0.5);
    if (landed < 0) return;
    if (landed < 700) glow(ctx, x, y, (26 + landed / 28) * u, LIGHT[k]!, 0.9 * (1 - landed / 700));
    glow(ctx, x, y, 27 * u, LIGHT[k]!, 0.28);
    ball(ctx, BUB_SPECIALS[k]!, x, y, SEAT_R * u * (landed < 220 ? outBack(landed / 220) * 0.5 + 0.5 : 1));
  });
}

/** Shots just earned, on their way from the reef to their seats. */
function drawEarned(ctx: Ctx, m: Memo, at: ReefLayout, now: number): void {
  for (const e of m.earns) {
    const t = (now - e.born) / EARN_MS;
    if (t < 0 || t >= 1) continue;
    const seat = SEATS[e.k]!, k = smooth(0, 1, t);
    const x = lerp(at.x + e.x * at.k, at.gx + seat.x * at.u, k);
    const y = lerp(at.y + e.y * at.k, at.gy + seat.y * at.u, k) - Math.sin(Math.PI * t) * 26 * at.u;
    glow(ctx, x, y, 40 * at.u, LIGHT[e.k]!, 0.9);
    ball(ctx, e.value, x, y, lerp(BUB_R * at.k, SEAT_R * at.u, k) * (0.6 + 0.4 * Math.min(1, t * 4)));
  }
}

/** An earned shot going off: the Mine's round blast at its own reach, the Joker's ring of colours, the Torpedo's end. */
function drawBlasts(ctx: Ctx, m: Memo, at: ReefLayout, now: number): void {
  m.blasts = m.blasts.filter((b) => now - b.born < BLAST_MS);
  for (const b of m.blasts) {
    const t = clamp((now - b.born) / BLAST_MS), fade = 1 - t;
    const x = at.x + b.x * at.k, y = at.y + b.y * at.k;
    const kind = BUB_SPECIALS.indexOf(b.value as (typeof BUB_SPECIALS)[number]);
    const reach = (b.value === BUB_BOMB ? BUB_V17_MINE_REACH + BUB_R : D * 1.6) * at.k;
    glow(ctx, x, y, reach * (0.7 + 0.5 * t), b.value === BUB_BOMB ? "#ffd9a0" : LIGHT[kind]!, 0.95 * fade);
    ctx.save();
    ctx.lineWidth = (1 + 5 * fade) * at.u;
    const rings = b.value === BUB_JOKER ? RIM.slice(0, 5) : [LIGHT[kind]!];
    rings.forEach((colour, n) => {
      ctx.strokeStyle = rgba(colour, 0.9 * fade);
      ctx.beginPath();
      ctx.arc(x, y, reach * (0.35 + 0.65 * (1 - (1 - t) ** 3)), (n / rings.length) * TAU, ((n + 1) / rings.length) * TAU);
      ctx.stroke();
    });
    ctx.restore();
  }
}

/** The speed ring round the loaded bubble, lit as far as the drag reaches. */
function ring(ctx: Ctx, { gx, gy, u }: ReefLayout, speed: number): void {
  if (speed > 0) {
    ctx.save();
    ctx.lineCap = "round";
    ctx.lineWidth = 4.6 * u;
    for (let i = 0; i < RING_TICKS; i++) {
      const t = i / (RING_TICKS - 1);
      if (t > speed) break;
      const a = -Math.PI * 1.25 + Math.PI * 1.5 * t;
      const colour = t < 0.4 ? "#5ff0ff" : t < 0.75 ? "#ffd95a" : "#ff7a4a";
      const c = Math.cos(a), s = Math.sin(a);
      ctx.strokeStyle = colour;
      ctx.beginPath();
      ctx.moveTo(gx + c * 44.8 * u, gy + s * 44.8 * u);
      ctx.lineTo(gx + c * 50.8 * u, gy + s * 50.8 * u);
      ctx.stroke();
      glow(ctx, gx + c * 47.8 * u, gy + s * 47.8 * u, 9 * u, colour, 0.5);
    }
    ctx.restore();
  }
}

/** Where the loaded bubble and the two waiting are now: rolling up the arm after a shot, trading places on a swap. */
function loaded(state: BubState, m: Memo, now: number, still: boolean): { value: number; x: number; y: number; r: number }[] {
  const seats = [{ x: 0, y: 0, r: LOADED_R }, ...ARM, { x: 172, y: 44, r: 0 }];
  const load = still ? 1 : smooth(0, 1, (now - m.loadAt) / LOAD_MS);
  const swap = still ? 1 : smooth(0, 1, (now - m.swapAt) / (LOAD_MS + 40));
  const out: { value: number; x: number; y: number; r: number }[] = [];
  // bubbleRev 17: an earned shot in the gun, the coloured bubbles each a place back while it is there.
  const turn = still ? 1 : smooth(0, 1, (now - m.armAt) / LOAD_MS);
  if (state.arm || (turn < 1 && m.armWas)) {
    const k = state.arm ? turn : 1 - turn;
    const which = (state.arm || m.armWas) - 1;
    const back = Boolean(state.arm) || Boolean(state.seats?.[which]);
    for (let ahead = 0; ahead < 3; ahead++) {
      const value = bubNextColour(state, ahead);
      const a = seats[ahead]!, b = seats[ahead + 1]!;
      if (value) out.push({ value, x: lerp(a.x, b.x, k), y: lerp(a.y, b.y, k), r: lerp(a.r, b.r, k) });
    }
    const seat = SEATS[which]!;
    if (back) out.push({ value: BUB_SPECIALS[which]!, x: lerp(seat.x, 0, k), y: lerp(seat.y, 0, k), r: lerp(SEAT_R, LOADED_R, k) });
    return out.filter((b) => b.r > 0.5);
  }
  for (let ahead = 0; ahead < 3; ahead++) {
    const value = bubNextColour(state, ahead);
    if (!value) continue;
    let from = seats[ahead + 1]!, k = load, lift = 0;
    if (swap < 1 && ahead < 2) {
      from = seats[1 - ahead]!;
      k = swap;
      lift = Math.sin(swap * Math.PI) * (ahead ? -26 : 26);
    }
    const to = seats[ahead]!;
    out.push({ value, x: lerp(from.x, to.x, k), y: lerp(from.y, to.y, k) - lift, r: lerp(from.r, to.r, k) });
  }
  return out;
}

/** A rescued chest's place on the sand, in signed units from the launcher's centre line: pairs outward from the middle. */
const slotX = (slot: number, state: BubState): number => (state.seats ? -37 + slot * 30 : (slot % 2 ? 1 : -1) * (19.5 + Math.floor(slot / 2) * 40));
/** With shots to earn (bubbleRev 17) they are smaller, in a row clear of the Torpedo's seat. */
const chestW = (state: BubState): number => (state.seats ? 30 : 38);

/** A bubble gone: a ring of its own light and a little air. */
function burst(ctx: Ctx, value: number, x: number, y: number, r: number, k: number, seed: number): void {
  const rim = RIM[kindOf(value)] ?? "#ffffff";
  const fade = 1 - k;
  glow(ctx, x, y, r * (1.5 + 0.8 * k), rim, 0.8 * fade);
  ctx.save();
  ctx.strokeStyle = rgba(rim, 0.9 * fade);
  ctx.lineWidth = Math.max(0.8, r * 0.11 * fade + 0.4);
  ctx.beginPath();
  ctx.arc(x, y, r * (0.96 + 0.32 * outBack(k)), 0, TAU);
  ctx.stroke();
  ctx.restore();
  const spread = k * (2 - k);
  const rise = r * k * (0.35 + 0.55 * k);
  for (let i = 0; i < 6; i++) {
    const h = artHash(seed + i * 131);
    const a = ((h % 628) / 100), d = r * (0.35 + ((h >> 5) % 90) / 70) * (0.5 + spread);
    air(ctx, x + Math.cos(a) * d, y + Math.sin(a) * d - rise, r * (0.09 + ((h >> 9) % 18) / 100), 0.95 * fade);
  }
}

/** What has left the reef and is still on its way: pops in the order they went, falls, and chests sinking to the sand. */
function drawGone(ctx: Ctx, state: BubState, m: Memo, at: ReefLayout, now: number): void {
  const X = (x: number): number => at.x + x * at.k;
  const Y = (y: number): number => at.y + y * at.k;
  const r = BUB_R * at.k;
  const bed = (at.gy - at.y) / at.k + 22;
  m.gone = m.gone.filter((g) => now - g.born < (g.falls ? (g.value === BUB_CHEST ? CHEST_MS : 1100) : POP_MS));
  for (const g of m.gone) {
    const age = now - g.born;
    if (g.from !== undefined && now < g.from) continue;
    if (!g.falls) {
      if (age < 0) ball(ctx, g.value, X(g.x), Y(g.y), r);
      else {
        if (age < 70) ball(ctx, g.value, X(g.x), Y(g.y), r * (1 + 0.0006 * age), 1 - age / 70);
        burst(ctx, g.value, X(g.x), Y(g.y), r, age / POP_MS, g.seed);
      }
      continue;
    }
    const s = Math.max(0, age) / 1000;
    if (g.value === BUB_CHEST) {
      // Off its bubble, down through the water with a trail of air, and onto the sand beside the others.
      const t = clamp(age / CHEST_MS);
      const fall = t * t * (1.7 - 0.7 * t);
      const x = lerp(X(g.x), at.gx + slotX(g.slot, state) * at.u, smooth(0.05, 0.95, t));
      const y = lerp(Y(g.y), at.foot - chestW(state) * 0.42 * at.u, fall);
      if (t < 0.16) burst(ctx, g.value, X(g.x), Y(g.y), r, t / 0.16, g.seed);
      sinking(ctx, x, y, lerp(30, chestW(state), t) * at.u, Math.sin(t * 9 + g.seed) * 0.16 * (1 - t), 1 - 0.6 * t, g.seed);
      continue;
    }
    const y = g.y + 0.5 * FALL_G * s * s;
    if (y > bed) continue;
    const drift = ((g.seed % 41) - 20) * s;
    const edge = clamp((bed - y) / 46);
    if (edge < 1) burst(ctx, g.value, X(g.x + drift), Y(y), r, 1 - edge, g.seed);
    ball(ctx, g.value, X(g.x + drift), Y(y), r, edge, ((g.seed % 7) - 3) * 0.35 * s);
  }
}

/** A chest on its way down, trailing air. */
function sinking(ctx: Ctx, x: number, y: number, w: number, turn: number, light: number, seed: number): void {
  glow(ctx, x, y, w * 1.25, "#ffc35a", 0.7 * light);
  for (let i = 0; i < 9; i++) {
    const h = artHash(seed + i * 97);
    air(ctx, x + ((h % 90) / 100 - 0.45) * w, y - w * 0.5 - ((h >> 7) % 100) * 0.018 * w, w * (0.03 + ((h >> 3) % 8) / 100), 0.85 * light);
  }
  const art = strategyImage("reef-chest");
  if (!art) return;
  const h = (w * art.naturalHeight) / art.naturalWidth;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(turn);
  ctx.drawImage(art, -w / 2, -h / 2, w, h);
  ctx.restore();
}

/** How close the reef is to the rope: its lowest row within a row of it. */
function reefNear(state: BubState): boolean {
  if (!state.grid.some(Boolean)) return false;
  const lowest = bubCellY(bubRowsOf(state.grid) - 1, state.descents) + BUB_R;
  return lowest + BUB_ROW_H * 1.5 >= (state.danger ?? GUN_Y);
}

/** Slow air rising through the water behind the reef. */
function drift(ctx: Ctx, size: CanvasSize, u: number): void {
  if (reducedMotion() || arcadeReducedEffects()) return;
  const t = seaClock();
  for (let i = 0; i < 14; i++) {
    const h = artHash(i * 557 + 3);
    const rise = 9 + (h % 13);
    const y = size.height * 0.92 - ((t * rise * u + (h % 997)) % (size.height * 0.92));
    air(ctx, ((h >> 4) % 1000) / 1000 * size.width + Math.sin(t * 0.7 + i) * 4 * u, y, (1.1 + ((h >> 8) % 34) / 10) * u, 0.5);
  }
}

interface ReefMood {
  /** World px the reef still has to come down (the finish's last step). */
  above: number;
  /** The reef's own bubbles, dimmed 0 to 1. */
  hot: number;
  empty: boolean;
  chests: boolean;
  spark: number;
}
const PLAYING: ReefMood = { above: 0, hot: 0, empty: false, chests: true, spark: -1 };

/** Everything the play canvas holds, in the signed order: chests, roots, reef, falling things, rope, launcher. */
function drawReef(ctx: Ctx, state: BubState, size: CanvasSize, mood: ReefMood): { at: ReefLayout; m: Memo } {
  const at = reefLayout(size);
  const { k, u } = at;
  const m = memoFor(ctx, state);
  const now = seaNow();
  const still = reducedMotion();
  const drop = still || state.flightColour ? 0 : (1 - smooth(0, 1, (now - m.dropAt) / DROP_MS)) * BUB_ROW_H;
  const X = (x: number): number => at.x + x * k;
  const Y = (y: number): number => at.y + (y - drop - mood.above) * k;
  drift(ctx, size, u);
  const row0 = Y(bubCellY(0, state.descents));
  // bubbleRev 17: a shot's result still swinging, and what a Torpedo in flight has gone through already.
  const stage = state.last && !still ? swingStage(state.last, state.tick) : null;
  const grid = stage?.grid ?? (state.hits?.length ? state.grid.map((v, i) => (state.hits!.includes(i) ? 0 : v)) : state.grid);
  const forks = state.seats ? braids(m, grid, stage?.moving ?? [], now, still) : [];
  const stems = state.seats ? [] : m.stems.flatMap((stem) => {
    const held = state.roots?.some((cell) => cell % BUB_COLS === stem.col) ?? false;
    if (held) {
      const seat = seatOf(state.grid, stem.col), was = stem.seat ?? seat, ease = still ? 1 : 0.16;
      const x = was.x + (seat.x - was.x) * ease, wide = was.wide + (seat.wide - was.wide) * ease;
      // Settled once it is within a hundredth of a px, so a reef at rest is the same picture every frame.
      stem.seat = Math.abs(seat.x - x) < 0.01 && Math.abs(seat.wide - wide) < 0.001 ? seat : { x, wide };
    }
    const { x, wide } = stem.seat ?? { x: bubCellX(0, stem.col), wide: 1 };
    const broken = held ? 0 : still || stem.broke < 0 ? 1 : clamp((now - stem.broke) / 620);
    return broken < 1 ? [{ x, wide, broken, flip: stem.col % 2 === 1 }] : [];
  });
  const r = BUB_R * k;
  const rows = bubRowsOf(grid);
  const nudge = still ? 1 : clamp((now - m.stuckAt) / 180);
  const hung = (c: Ctx, value: number, col: number, row: number, cell: number): void => {
    // A bubble that has just stuck gives a little against what it met (at most 1.5 world px).
    const give = cell === m.stuck && nudge < 1 ? -Math.sin(nudge * Math.PI) * 1.5 : 0;
    ball(c, value, X(bubCellX(row, col)), Y(bubCellY(row, state.descents) + give), r);
  };
  // A reef at rest is one kept picture (steadyLayer); the drops, the shot and the launcher are drawn over it.
  const reef = (c: Ctx): void => {
    const nest = nestOf(grid, state.descents, size.width, row0, X, Y);
    for (const s of stems) root(c, X(s.x), row0, u, s.wide, s.flip, s.broken > 0 ? null : nest, s.broken);
    for (const f of forks) {
      if (f.one) root(c, X(f.one.x), row0, u, f.one.wide, f.one.flip, f.broken > 0 ? null : nest, f.broken);
      else if (f.broken < 1 && f.feet.every((foot) => !foot) && f.cut.every((k) => k >= 1)) continue;
      else fork(c, X(f.x), row0, u, f.feet.map((foot) => foot && { x: X(foot.x) }), f.cut, f.lean, nest);
    }
    for (let row = 0; row < rows; row++) for (let col = 0; col < bubRowCols(row); col++)
      if (grid[row * BUB_COLS + col]) shade(c, X(bubCellX(row, col)) + 2 * u, Y(bubCellY(row, state.descents)) + 5 * u, 22 * u, 22 * u, 0.32);
    for (let row = 0; row < rows; row++) for (let col = 0; col < bubRowCols(row); col++) {
      const cell = row * BUB_COLS + col;
      if (grid[cell]) hung(c, grid[cell]!, col, row, cell);
    }
  };
  const moving = nudge < 1 || drop > 0 || stage !== null || Boolean(state.hits?.length) || stems.some((s) => s.broken > 0) || forks.some((f) => f.busy);
  if (moving) reef(ctx);
  else steadyLayer(ctx, "reef", [strategyArtVersion(), state.descents, mood.above, stems.map((s) => `${s.x},${s.wide}`).join(), forks.map((f) => JSON.stringify(f)).join(), grid.join()].join("|"), reef);
  for (const swing of stage?.moving ?? []) {
    // The cluster swings about the bubble its root still holds: the side that lost its root drops first, then it settles.
    const k = smooth(0, 1, swing.p);
    const px = X(bubCellX(0, colOf(swing.root)) + swing.by * D * k), py = row0;
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(-Math.sign(swing.by) * Math.sin(Math.PI * Math.min(1, swing.p * 1.15)) * 0.13);
    swing.cells.forEach((cell, n) => {
      const row = Math.floor(cell / BUB_COLS);
      ball(ctx, swing.values[n]!, (bubCellX(row, colOf(cell)) - bubCellX(0, colOf(swing.root))) * at.k, (bubCellY(row, state.descents) - bubCellY(0, state.descents)) * at.k, r);
    });
    ctx.restore();
  }
  if (still) m.gone = [];
  else drawGone(ctx, state, m, at, now);
  if (state.flightColour) {
    if (!still && !arcadeReducedEffects()) m.trail.slice(0, -1).forEach((p, i) => {
      const t = (i + 1) / m.trail.length;
      air(ctx, X(p.x) + ((i * 7) % 5 - 2) * u, Y(p.y), (2 + 4.5 * t) * u, 0.75 * t);
    });
    if (!still && !arcadeReducedEffects())
      glow(ctx, X(state.x / 256), at.y + (state.y / 256) * k, r * 2, "#91EDFF", 0.22 + 0.14 * (state.boost ?? 0));
    ball(ctx, state.flightColour, X(state.x / 256), at.y + (state.y / 256) * k, r);
  }
  const near = mood.hot || (reefNear(state) ? (still ? 0.7 : 0.6 + 0.35 * Math.sin(now / 170)) : 0);
  rope(ctx, size.width, at.y + (state.danger ?? GUN_Y - 94) * k, u, near, mood.spark);
  const speed = state.flightColour ? RING_SPEED[state.boost ?? 0] ?? 0 : 0;
  launcher(ctx, at, mood.empty ? [] : loaded(state, m, now, still), speed);
  if (state.seats) {
    chamber(ctx, at, state, m, now, still);
    if (!still) {
      drawBlasts(ctx, m, at, now);
      drawEarned(ctx, m, at, now);
    }
  }
  if (mood.chests) {
    const sinkingNow = still ? 0 : m.gone.filter((g) => g.falls && g.value === BUB_CHEST).length;
    for (let i = 0; i < Math.min(BUB_V8_CHESTS, (state.chests ?? 0) - sinkingNow); i++) chest(ctx, at.gx + slotX(i, state) * u, at.foot, chestW(state) * u, 0, i % 2 === 1);
  }
  return { at, m };
}

/** How much of the ring each speed lights. */
const RING_SPEED = [0.36, 0.7, 1] as const;

interface ForkView {
  x: number;
  lean: number;
  feet: ({ x: number } | null)[];
  cut: number[];
  /** A cluster's single root, drawn as bubbleRev 16 draws one. */
  one: (RootSeat & { flip: boolean }) | null;
  broken: number;
  busy: boolean;
}
/** bubbleRev 17's roots this frame: each foot on its own bubble, through a swing too. */
function braids(m: Memo, grid: readonly number[], moving: readonly Swinging[], now: number, still: boolean): ForkView[] {
  return m.braids.flatMap((braid): ForkView[] => {
    let busy = false;
    const cut = braid.feet.map((foot) => (foot.broke < 0 ? 0 : still ? 1 : clamp((now - foot.broke) / 620)));
    const feet = braid.feet.map((foot) => {
      if (foot.broke >= 0) return null;
      // The cell is where the whole result leaves it; a swing under way starts from where it still hangs.
      const swing = moving.find((s) => s.root + s.by === foot.cell);
      foot.x = swing ? bubCellX(0, colOf(swing.root)) + swing.by * D * smooth(0, 1, swing.p) : bubCellX(0, colOf(foot.cell));
      if (swing) busy = true;
      return { x: foot.x };
    });
    if (cut.some((k) => k > 0 && k < 1)) busy = true;
    if (braid.feet.length === 1) {
      const foot = braid.feet[0]!;
      if (foot.broke >= 0 && cut[0]! >= 1) return [];
      const held = foot.broke < 0;
      const seat = held && !busy ? seatOf(grid, colOf(foot.cell)) : { x: foot.x, wide: braid.seat?.wide ?? 1 };
      const was = braid.seat ?? seat, ease = still ? 1 : 0.16;
      const x = held ? was.x + (seat.x - was.x) * ease : was.x, wide = was.wide + (seat.wide - was.wide) * ease;
      const rest = Math.abs(seat.x - x) < 0.01 && Math.abs(seat.wide - wide) < 0.001;
      braid.seat = rest && held ? seat : { x, wide };
      return [{ x, lean: 0, feet, cut, one: { ...braid.seat, flip: colOf(foot.cell) % 2 === 1 }, broken: held ? 0 : Math.max(0.001, cut[0]!), busy: busy || (held && !rest) }];
    }
    const left = feet.flatMap((foot, k) => (foot ? [(foot.x - braid.x) * UNIT - ARMS[k]!] : []));
    if (!left.length && cut.every((k) => k >= 1)) return [];
    const want = left.length === 1 ? left[0]! * 0.7 : 0;
    const lean = still || Math.abs(want - braid.lean) < 0.05 ? want : braid.lean + (want - braid.lean) * 0.14;
    if (lean !== want) busy = true;
    braid.lean = lean;
    return [{ x: braid.x, lean, feet, cut, one: null, broken: 0, busy }];
  });
}

/** A root sits over the middle of the bubbles it runs into, never more than half a bubble from the one it holds. */
function seatOf(grid: readonly number[], col: number): RootSeat {
  let a = col, b = col;
  while (a > 0 && grid[a - 1]) a--;
  while (b < BUB_COLS - 1 && grid[b + 1]) b++;
  const own = bubCellX(0, col);
  return { x: own + clamp((bubCellX(0, a) + bubCellX(0, b)) / 2 - own, -D / 2, D / 2), wide: b === a ? 0.56 : 1 };
}

/** Where roots may show: the open water above the top row, and the small gaps between bubbles that touch. */
function nestOf(grid: readonly number[], descents: number, width: number, row0: number, X: (x: number) => number, Y: (y: number) => number): Path2D | null {
  if (typeof Path2D === "undefined") return null;
  const path = new Path2D();
  path.rect(-20, -4, width + 40, row0 + 4);
  const at = (cell: number): [number, number] => {
    const row = Math.floor(cell / BUB_COLS);
    return [X(bubCellX(row, cell % BUB_COLS)), Y(bubCellY(row, descents))];
  };
  grid.forEach((value, cell) => {
    if (!value || !grid[cell + 1] || (cell % BUB_COLS) + 1 >= bubRowCols(Math.floor(cell / BUB_COLS))) return;
    // Two side by side make a gap with the bubble that touches both, above and below.
    const beside = neighbours(cell + 1);
    for (const n of neighbours(cell)) if (grid[n] && beside.includes(n)) {
      const [ax, ay] = at(cell), [bx, by] = at(cell + 1), [cx, cy] = at(n);
      path.moveTo(ax, ay);
      path.lineTo(bx, by);
      path.lineTo(cx, cy);
      path.closePath();
    }
  });
  return path;
}

/* ================================ Play ================================ */

/** One frame of play, on a cleared canvas. */
export function drawReefPlay(ctx: Ctx, state: BubState, size: CanvasSize): void {
  drawReef(ctx, state, size, PLAYING);
  // On a computer the side panel lists these; on the phone the reef and the chests on the sand show them.
  if (!hudInWorld()) strategyStats(ctx, size.width, [["Bubbles", `${bubStdCleared(state)} / ${state.startCount}`], ["Treasure", `${state.chests ?? 0} / ${BUB_V8_CHESTS}`]]);
}

/** The aim: dots along the shot's own path, where it lands, and the bubbles that go with it lit. */
export function drawReefAim(ctx: Ctx, size: CanvasSize, shot: { vx: number; vy: number; fast?: number } | null, state: BubState): void {
  if (!shot || state.flightColour) return;
  const at = reefLayout(size);
  const { k, u } = at;
  const X = (x: number): number => at.x + x * k;
  const Y = (y: number): number => at.y + y * k;
  const r = BUB_R * k;
  const seen = state.seats ? bubV17See(state, shot.vx, shot.vy) : null;
  const out = state.seats ? null : bubV16Forecast(state, shot.vx, shot.vy);
  const place = (cell: number): { x: number; y: number } => ({ x: bubCellX(Math.floor(cell / BUB_COLS), cell % BUB_COLS), y: bubCellY(Math.floor(cell / BUB_COLS), state.descents) });
  const popped: number[] = [...(out?.popped ?? [])], fallen: number[] = out?.popped.length ? [...out.fallen] : [];
  if (seen) {
    // Each bubble as the whole shot leaves it, a swing and what it sets off included.
    const ghosts: { value: number; to: number }[] = [];
    for (const [cell, fate] of fates(seen.settled)) {
      if (cell === seen.cell) continue;
      if (fate.kind === "pops") popped.push(cell);
      else if (fate.kind === "falls") fallen.push(cell);
      else if (fate.kind === "swings") ghosts.push({ value: state.grid[cell]!, to: fate.to });
    }
    // Where a cut root lets the cluster swing to: its bubbles faint in the water it will cross.
    for (const { value, to } of ghosts) {
      const p = place(to);
      if (state.grid[to] && !popped.includes(to) && !fallen.includes(to)) continue;
      ball(ctx, value, X(p.x), Y(p.y), r, 0.34);
      ctx.strokeStyle = "rgba(224,252,255,.6)";
      ctx.lineWidth = u;
      ctx.beginPath();
      ctx.arc(X(p.x), Y(p.y), r - 0.6 * u, 0, TAU);
      ctx.stroke();
    }
  }
  if (popped.length) {
    for (const [cells, light, strength, line, width] of [
      [fallen, "#9ff4ff", 0.32, "rgba(214,252,255,.85)", 1.6],
      [popped, "#fff2c0", 0.55, "rgba(255,251,224,.95)", 1.7],
    ] as const) for (const cell of cells) {
      const p = place(cell);
      const value = state.grid[cell];
      if (!value) continue;
      glow(ctx, X(p.x), Y(p.y), r * 1.9, light, strength);
      ball(ctx, value, X(p.x), Y(p.y), r);
      ctx.strokeStyle = line;
      ctx.lineWidth = width * u;
      ctx.beginPath();
      ctx.arc(X(p.x), Y(p.y), r - 0.4 * u, 0, TAU);
      ctx.stroke();
    }
  }
  // The path, as far as the level shows it (Easy two bounces, Hard one, Expert a short way; Normal all of it).
  const left = BUB_WALL + BUB_R, right = BUB_WORLD_W - BUB_WALL - BUB_R;
  const end = out ? place(out.cell) : seen ? { x: seen.x, y: seen.y } : null;
  // A Torpedo runs on through the reef, so its line goes to the very end; anything else stops at its socket.
  const close = (seen?.value === BUB_LINE ? 5 : 22) / UNIT;
  const reach = state.trail;
  let x = BUB_SHOOTER_X, y = GUN_Y, vx = shot.vx / 64;
  const vy = shot.vy / 64;
  const step = Math.hypot(vx, vy);
  let travelled = 0, next = 74 / UNIT, bounces = 0, arrived = false;
  const total = GUN_Y - BUB_TOP;
  for (let i = 0; i < 4000 && y > BUB_TOP; i++) {
    for (let part = 0; part < 4; part++) {
      x += vx / 4;
      y += vy / 4;
      if (x < left || x > right) {
        x = x < left ? 2 * left - x : 2 * right - x;
        vx = -vx;
        bounces++;
      }
      travelled += step / 4;
      if (reach !== undefined && reach > 0 && bounces > reach) break;
      if (reach === 0 && travelled >= BUB_SHORT_TRAIL_PX) break;
      if (end && Math.hypot(x - end.x, y - end.y) < close) {
        arrived = true;
        break;
      }
      if (travelled < next) continue;
      next += 15 / UNIT;
      const t = clamp(travelled / total);
      ctx.fillStyle = `rgba(255,255,255,${0.96 - t * 0.3})`;
      ctx.beginPath();
      ctx.arc(X(x), Y(y), (3.3 - t * 1.1) * u, 0, TAU);
      ctx.fill();
    }
    if (arrived || (reach !== undefined && reach > 0 && bounces > reach) || (reach === 0 && travelled >= BUB_SHORT_TRAIL_PX)) break;
  }
  if (arrived && end && seen?.value === BUB_BOMB) {
    // The Mine's blast, at its own reach.
    ctx.save();
    ctx.fillStyle = "rgba(255,226,170,.14)";
    ctx.strokeStyle = "rgba(255,240,206,.85)";
    ctx.lineWidth = 1.6 * u;
    ctx.beginPath();
    ctx.arc(X(end.x), Y(end.y), (BUB_V17_MINE_REACH + BUB_R * 0.5) * k, 0, TAU);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
  if (arrived && end) {
    // The ghost reads as a socket, distinct from a solid bubble even in
    // front of the sunbeams. Never extend a level's shortened guide.
    const cx = X(end.x), cy = Y(end.y);
    ball(ctx, seen?.value ?? bubNextColour(state, 0), cx, cy, r, seen && seen.value !== bubNextColour(state, 0) ? 0.72 : 0.5);
    ctx.save();
    ctx.lineWidth = u * 1.6;
    ctx.strokeStyle = "rgba(224,252,255,.95)";
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.arc(cx, cy, r - u, (i + 0.15) * TAU / 4, (i + 0.85) * TAU / 4);
      ctx.stroke();
    }
    ctx.restore();
  }
  ring(ctx, at, RING_SPEED[clamp(Math.round(shot.fast ?? 0), 0, 2) as 0 | 1 | 2]);
  if (seen) seatAim(ctx, at, state, seen);
}

/** What the aimed shot would do for the seats: each empty one's ring as far as it would bring it, lit where it would fill. */
function seatAim(ctx: Ctx, at: ReefLayout, state: BubState, seen: BubV17Seen): void {
  const { gx, gy, u } = at;
  const ordinary = !state.arm;
  const matched = seen.settled.waves[0]!.popped.length > 0;
  const now = [(state.run ?? 0) / BUB_V17_EARN[0], 0, (state.pair ?? 0) / BUB_V17_EARN[2]];
  const then = [
    ordinary ? (matched ? ((state.run ?? 0) + 1) / BUB_V17_EARN[0] : 0) : now[0]!,
    Math.min(1, seen.drops / BUB_V17_EARN[1]),
    Math.min(1, ((state.pair ?? 0) + seen.chests) / BUB_V17_EARN[2]),
  ];
  SEATS.forEach((seat, k) => {
    if (state.seats![k] && state.arm !== k + 1) return;
    // A miss would lose the run of matches: its marks go out while the shot is aimed there.
    seatRing(ctx, at, k, Math.min(now[k]!, then[k]!), { earns: seen.earns[k]!, share: then[k]! });
    if (!seen.earns[k]) return;
    glow(ctx, gx + seat.x * u, gy + seat.y * u, 32 * u, LIGHT[k]!, 0.75);
    ball(ctx, BUB_SPECIALS[k]!, gx + seat.x * u, gy + seat.y * u, SEAT_R * u, 0.6);
  });
}

/* ================================ Finishes ================================ */

/** Win: the chests come down in air bubbles and open. Loss: the reef's last step, the rope, and what was saved. */
export const REEF_FINISH_MS = { win: 4000, loss: 4000 } as const;
/** The signed clips put the box up at 4.3 s: their clock is run a little quicker to fit. */
const REEF_CLIP_MS = 4250;

/**
 * The six chests' ways home, in signed units from the launcher: where each floats [x, share of the height], where it settles
 * [x, foot against the sand's], and when it lands and opens (ms of the signed clip).
 */
const FLOATS = [
  [-162, 0.247, -158, -31, 2150, 2560], [-28, 0.235, -94, -7, 2190, 2760], [93, 0.277, -29, 0, 2210, 2960],
  [-97, 0.475, 34.5, 0, 2230, 3180], [36, 0.508, 98.5, -7, 2340, 3560], [141, 0.517, 164.5, -30, 2360, 3760],
] as const;
const FLOAT_W = 54;

export function drawReefRoundEnd(ctx: Ctx, state: BubState, size: CanvasSize, outcome: { result: "win" | "loss"; cause?: string }, p: number): void {
  ctx.clearRect(0, 0, size.width, size.height);
  const won = outcome.result === "win";
  const last = p >= 1;
  const lit = (): void => {
    // The finish's light on what this canvas holds; the arena's own layer lights the water behind it.
    ctx.save();
    ctx.globalCompositeOperation = "source-atop";
    finishLight(ctx, size.width, size.height, won, p);
    ctx.restore();
  };
  if (won) {
    const { at, m } = drawReef(ctx, state, size, { ...PLAYING, empty: true, chests: false });
    if (last) m.gone = [];
    m.gone = m.gone.filter((g) => g.value !== BUB_CHEST);
    lit();
    const { u, gx, foot } = at;
    const ms = clamp(p) * REEF_CLIP_MS;
    const part = (from: number, to: number): number => clamp((ms - from) / (to - from));
    FLOATS.forEach(([fx, fy, ax, dy, land, open], i) => {
      // Up off the sand in a bubble of air, a moment's drift, down again in turn, then the lid.
      const rise = part(180 + i * 60, 960 + i * 64), up = 1 - (1 - rise) ** 2.2;
      const down = part(1330 + (i > 3 ? 150 : 0), land);
      const settle = foot + dy * u;
      const hx = gx + slotX(i, state) * u, hy = foot - chestW(state) * 0.42 * u;
      const tx = gx + fx * u, ty = size.height * fy;
      const ex = gx + ax * u, ey = settle - FLOAT_W * 0.42 * u;
      const fall = down * down * (2.2 - 1.2 * down);
      const x = lerp(lerp(hx, tx, up), ex, fall) + (last ? 0 : Math.sin(ms / 170 + i * 1.7) * 3 * u * up * (1 - fall));
      const y = lerp(lerp(hy, ty, up), ey, fall);
      const ww = lerp(lerp(chestW(state), 46, up), FLOAT_W, smooth(0.6, 1, fall)) * u;
      if (ms >= land || last) {
        const wide = last ? 1 : part(open, open + 260);
        const bump = last ? 0 : Math.sin(Math.PI * part(land, land + 210)) * 6 * u;
        chest(ctx, ex, settle - bump, FLOAT_W * u, wide, i % 2 === 1, 1);
        if (!last && ms - land < 340) puff(ctx, ex, settle, FLOAT_W * u, (ms - land) / 340);
        if (!last && wide > 0 && ms - open < 620) glow(ctx, ex, settle - FLOAT_W * 0.7 * u, FLOAT_W * 1.1 * u, "#fff0b8", 0.8 * (1 - (ms - open) / 620));
        return;
      }
      const art = strategyImage("reef-chest");
      const film = smooth(0.12, 0.45, rise) * (1 - smooth(0.93, 1, fall));
      if (film > 0) glow(ctx, x, y, 72 * u, "#9fe6f6", 0.72 * film);
      if (art) {
        const h = (ww * art.naturalHeight) / art.naturalWidth;
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(Math.sin(ms / 240 + i) * 0.07 * film);
        ctx.drawImage(art, -ww / 2, -h / 2, ww, h);
        ctx.restore();
      }
      if (film > 0) airBubble(ctx, x, y, 35 * u, film);
    });
    return;
  }
  const line = outcome.cause === "line";
  // Only a reef that has just been pushed down has a step to show; a bubble that stuck on the rope is already there.
  const stepped = line && state.shots % (state.every ?? 1) === 0;
  const above = stepped && !last ? (1 - smooth(0.01, 0.13, p)) * BUB_ROW_H : 0;
  const touch = stepped ? 0.1 : 0.04;
  const at0 = reefLayout(size);
  const low = lowest(state);
  const lx = at0.x + low.x * at0.k;
  const ropeY = at0.y + (state.danger ?? GUN_Y) * at0.k;
  const run = line && !last ? (p - touch - 0.05) / 0.2 : -1;
  const { at } = drawReef(ctx, state, size, {
    above, empty: p > 0.12, chests: false, hot: line ? 0.35 * smooth(touch, touch + 0.06, p) + 0.001 : 0.001,
    spark: run > 0 && run < 1 ? lx + (size.width + 20 - lx) * run : -1,
  });
  const { u } = at;
  lit();
  if (line && p > touch) {
    const k = smooth(touch, touch + 0.05, p);
    glow(ctx, lx, ropeY - 4 * u, 40 * u, "#ff8fb0", 0.85 * k);
    glow(ctx, lx, ropeY, 16 * u, "#ffffff", 0.7 * k);
    for (let ring = 0; ring < 3; ring++) {
      const w = last ? -1 : (p - touch - 0.03 - ring * 0.035) / 0.25;
      if (w <= 0 || w >= 1) continue;
      ctx.strokeStyle = `rgba(255,236,200,${0.6 * (1 - w)})`;
      ctx.lineWidth = 1.5 * u;
      ctx.beginPath();
      ctx.ellipse(lx, ropeY, 190 * u * w, 32 * u * w, 0, 0, TAU);
      ctx.stroke();
    }
  }
  for (let i = 0; i < Math.min(BUB_V8_CHESTS, state.chests ?? 0); i++) {
    const open = last ? 1 : clamp((p - ((state.chests ?? 0) === BUB_V8_CHESTS - 1 ? 0.32 : 0.515) - i * 0.05) / 0.06);
    chest(ctx, at.gx + slotX(i, state) * u, at.foot, (chestW(state) + 5 * open) * u, open, i % 2 === 1, 1, true);
  }
}

/** The lowest bubble (the leftmost of its row), world px. */
function lowest(state: BubState): { x: number; y: number } {
  for (let cell = state.grid.length - 1; cell >= 0; cell--) {
    if (!state.grid[cell]) continue;
    const row = Math.floor(cell / BUB_COLS);
    let col = cell % BUB_COLS;
    while (col > 0 && state.grid[row * BUB_COLS + col - 1]) col--;
    return { x: bubCellX(row, col), y: bubCellY(row, state.descents) };
  }
  return { x: BUB_LEFT + BUB_R, y: BUB_TOP };
}

/** Sand thrown up where something lands. */
function puff(ctx: Ctx, x: number, y: number, w: number, k: number): void {
  for (let i = 0; i < 7; i++) {
    const side = (i - 3) / 3;
    glow(ctx, x + side * w * (0.4 + 0.5 * k), y - w * (0.04 + 0.2 * k * (1 - Math.abs(side) * 0.6)), w * (0.16 + 0.2 * k), "#e8cfa0", 0.4 * (1 - k));
  }
}

/** The large bubble of air a chest rides in. */
function airBubble(ctx: Ctx, x: number, y: number, r: number, a: number): void {
  const sprite = seaSprite("reef-air-large", Math.ceil(r * 2 * seaDeviceScale(ctx)), (c, s) => {
    const R = s / 2 - 1;
    const g = c.createRadialGradient(s / 2, s / 2, R * 0.55, s / 2, s / 2, R);
    g.addColorStop(0, "rgba(150,240,250,.10)");
    g.addColorStop(0.72, "rgba(130,226,240,.26)");
    g.addColorStop(0.9, "rgba(180,246,255,.62)");
    g.addColorStop(0.97, "rgba(240,255,255,.95)");
    g.addColorStop(1, "rgba(235,255,255,.8)");
    c.fillStyle = g;
    c.beginPath();
    c.arc(s / 2, s / 2, R, 0, TAU);
    c.fill();
    c.fillStyle = "rgba(255,255,255,.55)";
    c.beginPath();
    c.ellipse(s * 0.3, s * 0.24, R * 0.2, R * 0.09, -0.7, 0, TAU);
    c.fill();
  });
  if (!sprite) return;
  ctx.save();
  ctx.globalAlpha *= a;
  ctx.drawImage(sprite as CanvasImageSource, x - r, y - r, r * 2, r * 2);
  ctx.restore();
}
