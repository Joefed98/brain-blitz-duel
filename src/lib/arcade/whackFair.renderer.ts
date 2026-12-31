/**
 * Bonk at the fairground (whackRev 8's signed look, December 2026): a dusk lawn under string lights that runs edge to edge
 * from the Now / Next banner to the foot of the screen, its burrows on an even grid (one column is 0.92 burrow wide, every
 * row the same height), and the round's finish on the same lawn. whackRev 7 and older keep whackLawn.renderer.ts.
 *
 * Display only: the sim never reads any of it. A tap names the burrow whose row band and column it falls in (`fairHoleAt`)
 * and every character is drawn inside its burrow's band, so what is drawn is what the tap names. The art is in
 * whackFairArt.renderer.ts, painted once per size into sprites.
 */
import { arcadeReducedEffects } from "@/lib/fx/lowEnd";
import type { RoundOutcome } from "@/lib/roundEnd/types";
import { arcadeFx, arcadeFxMomentUntil, arcadeFxNow, type ArcadeFxSpec } from "./arcadeFx.renderer";
import { reducedMotion } from "./art.renderer";
import { artCanvas, artContext, type ArtCanvas } from "./cache.renderer";
import type { CanvasSize } from "./engine";
import { SUCCESS_TICKS, successFrame } from "./success.renderer";
import { sparkle, WHACK_FLIP_RIM_TICKS, whackFlipRimAge } from "./whack.renderer";
import {
  FAIR_BURROW_BOX, FAIR_CROWN_DROP, FAIR_HAT_BOX, FAIR_MOUTH, FAIR_RIM, FAIR_SKY, FAIR_UNIT, fairBulbs, paintFairBurrow, paintFairCrown,
  paintFairGopher, paintFairGround, paintFairHat, paintFairHatShade, paintFairHedgehog, paintFairMallet, paintFairPaws, type FairCtx, type FairHat,
} from "./whackFairArt.renderer";
import {
  whackColsOf, whackGame, whackRowsOf, whackRule,
  WHACK_BOMB, WHACK_RED, WHACK_STATUS_HIT, WHACK_STATUS_RETIRED, WHACK_STATUS_UP, WHACK_STATUS_WRONG, type WhackState,
} from "./whack";

/* ---------------- the lawn's grid ---------------- */

export interface FairHole { x: number; y: number; top: number; bottom: number }
export interface FairLayout { cols: number; rows: number; colW: number; rowH: number; /** px per hole unit. */ s: number; holes: FairHole[] }

/** A burrow's centre sits this far down its row, so a risen gopher's hat stays inside the row. */
const HOLE_AT = 0.7;

/** The lawn's burrows for a canvas of this size (the lawn below the banner, down to the foot of the screen). */
export function fairLayout(width: number, height: number, cols: number, rows: number): FairLayout {
  // The last row's burrows keep their rims out of the screen's last 16 px (the lawn itself runs to the edge).
  const colW = width / cols, rim = 16 + FAIR_RIM.ry * (Math.min(colW, ((height / rows) * HOLE_AT) / 0.812) / FAIR_UNIT) - (height / rows) * (1 - HOLE_AT);
  const rowH = (height - Math.max(0, rim) / (1 - (1 - HOLE_AT) / rows)) / rows;
  // A burrow is as wide as its column allows; on a short, wide lawn (a computer) as tall as its row does.
  const s = Math.min(colW, (rowH * HOLE_AT) / 0.812) / FAIR_UNIT;
  const holes: FairHole[] = [];
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++) holes.push({ x: colW * (c + 0.5), y: rowH * (r + HOLE_AT), top: rowH * r, bottom: rowH * (r + 1) });
  return { cols, rows, colW, rowH, s, holes };
}

/** The burrow a tap at (x, y) names: its row band, then its column. Every point of the lawn names exactly one burrow. */
export function fairHoleAt(layout: FairLayout, x: number, y: number): number {
  const at = (v: number, step: number, n: number) => Math.max(0, Math.min(n - 1, Math.floor(v / step)));
  return at(y, layout.rowH, layout.rows) * layout.cols + at(x, layout.colW, layout.cols);
}

/** The burrow nearest the middle of the lawn: where the winner is crowned and the loser's mallet comes to rest. */
export function fairMiddle(cols: number, rows: number): number {
  return Math.floor((rows - 1) / 2) * cols + Math.floor((cols - 1) / 2);
}

/* ---------------- sprites ---------------- */

type Box = readonly [number, number, number, number];
interface Sprite { canvas: ArtCanvas; box: Box }
const sprites = new Map<string, Sprite | null>();

/** Draws `paint` (in hole units, the origin at the burrow's centre) from a cached sprite at the context's own scale. */
function sprite(ctx: FairCtx, name: string, box: Box, paint: (c: FairCtx) => void): void {
  const m = typeof ctx.getTransform === "function" ? ctx.getTransform() : null;
  const px = m ? Math.hypot(m.a, m.b) : 0;
  // Rounded up in steps, so a hat growing or turning in the finish reuses a sprite instead of painting one a frame.
  const scale = Math.ceil(px * 4) / 4;
  const key = `${name}@${scale}`;
  let made = sprites.get(key);
  if (made === undefined && scale > 0) {
    if (sprites.size > 64) sprites.clear();
    const canvas = artCanvas(Math.ceil(box[2] * scale), Math.ceil(box[3] * scale));
    const c = canvas ? artContext(canvas) : null;
    if (canvas && c) {
      c.scale(scale, scale);
      c.translate(-box[0], -box[1]);
      paint(c);
      made = { canvas, box };
    } else made = null;
    sprites.set(key, made);
  }
  if (made) ctx.drawImage(made.canvas as CanvasImageSource, box[0], box[1], made.canvas.width / scale, made.canvas.height / scale);
  else paint(ctx);
}

const GOPHER_BOX: Box = [-46, -66, 92, 104];
const HOG_BOX: Box = [-64, -84, 128, 122];
const PAWS_BOX: Box = [-46, 4, 96, 24];
const CROWN_BOX: Box = [-47, -111, 94, 60];
const drawHat = (ctx: FairCtx, hat: FairHat) => sprite(ctx, `hat-${hat}`, FAIR_HAT_BOX[hat], (c) => paintFairHat(c, hat));

/** The same drawing fallen `dim` (0 to 1) of the way into the dusk: its shaded twin faded in over it. */
function dimmed(ctx: FairCtx, name: string, box: Box, paint: (c: FairCtx) => void, dim: number): void {
  sprite(ctx, name, box, paint);
  if (dim <= 0) return;
  ctx.save();
  ctx.globalAlpha *= dim;
  sprite(ctx, `${name}-dusk`, box, (c) => {
    paint(c);
    c.save();
    c.globalCompositeOperation = "source-atop";
    c.fillStyle = "rgba(16,20,24,0.62)";
    c.fillRect(...box);
    c.restore();
  });
  ctx.restore();
}

/** How far down a character sits when it is wholly inside its burrow, in hole units. */
const DROP = 122;
type Figure = FairHat | "hedgehog" | "crown" | "bare";

/** A character in the burrow at (x, y), `s` px a unit, risen `rise` (0 inside, 1 up). The burrow's mouth hides the rest. */
function figure(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, who: Figure, rise: number, shake = 0, dim = 0): void {
  if (rise <= 0) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(-200, -300);
  ctx.lineTo(200, -300);
  ctx.lineTo(200, 0);
  ctx.lineTo(FAIR_MOUTH.rx, 0);
  ctx.ellipse(0, 0, FAIR_MOUTH.rx, FAIR_MOUTH.ry, 0, 0, Math.PI);
  ctx.lineTo(-200, 0);
  ctx.closePath();
  ctx.clip();
  ctx.translate(shake, (1 - rise) * DROP);
  if (who === "hedgehog") dimmed(ctx, "hedgehog", HOG_BOX, paintFairHedgehog, dim);
  else {
    const name = who === "gold" || who === "red" ? `gopher-${who}` : "gopher";
    dimmed(ctx, name, GOPHER_BOX, (c) => {
      paintFairGopher(c);
      if (who === "gold" || who === "red") paintFairHatShade(c, who);
    }, dim);
    if (who === "gold" || who === "red") dimmed(ctx, `hat-${who}`, FAIR_HAT_BOX[who], (c) => paintFairHat(c, who), dim);
    else if (who === "crown") {
      ctx.translate(0, FAIR_CROWN_DROP);
      sprite(ctx, "crown", CROWN_BOX, paintFairCrown);
    }
  }
  ctx.restore();
  // The character's own shade on the rim in front of it.
  ctx.save();
  ctx.beginPath();
  ctx.rect(-40, 0, 80, 40);
  ctx.clip();
  ctx.beginPath();
  ctx.ellipse(0, 0, (FAIR_MOUTH.rx + FAIR_RIM.rx) / 2, (FAIR_MOUTH.ry + FAIR_RIM.ry) / 2, 0, 0.12 * Math.PI, 0.88 * Math.PI);
  ctx.strokeStyle = who === "crown" ? `rgba(110,72,34,${0.5 * Math.min(1, rise)})` : `rgba(52,40,14,${0.62 * Math.min(1, rise * 1.6)})`;
  ctx.lineWidth = 5.4;
  ctx.stroke();
  ctx.restore();
  const hold = Math.min(1, Math.max(0, (rise - 0.9) / 0.1));
  if (hold > 0) {
    ctx.globalAlpha *= hold;
    dimmed(ctx, "paws", PAWS_BOX, paintFairPaws, dim);
  }
  ctx.restore();
}

/* ---------------- the ground ---------------- */

let ground: { key: string; canvas: ArtCanvas } | null = null;
function paintGround(c: FairCtx, w: number, h: number, layout: FairLayout): void {
  paintFairGround(c, w, h);
  layout.holes.forEach((hole, i) => {
    c.save();
    c.translate(hole.x, hole.y);
    c.scale(layout.s, layout.s);
    paintFairBurrow(c, i);
    c.restore();
  });
}
function drawGround(ctx: CanvasRenderingContext2D, w: number, h: number, layout: FairLayout): void {
  const m = typeof ctx.getTransform === "function" ? ctx.getTransform().a : 1;
  const scale = Math.min(3, Math.max(0.5, Math.round(m * 4) / 4));
  const key = `${w}x${h}@${scale}:${layout.cols}x${layout.rows}`;
  if (ground?.key !== key) {
    const canvas = artCanvas(Math.ceil(w * scale), Math.ceil(h * scale)), c = canvas ? artContext(canvas) : null;
    if (!canvas || !c) return paintGround(ctx, w, h, layout);
    c.scale(scale, scale);
    paintGround(c, w, h, layout);
    ground = { key, canvas };
  }
  ctx.drawImage(ground.canvas as CanvasImageSource, 0, 0, w, h);
}

/* ---------------- light ---------------- */

/** A warm (or cold) light inside a burrow and on the grass round it, 0 to 1. */
function burrowGlow(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, inside: number, halo: number, rgb = "214,170,78"): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  if (halo > 0) {
    ctx.save();
    ctx.scale(1, 0.56);
    const g = ctx.createRadialGradient(0, 0, 34, 0, 0, 84);
    g.addColorStop(0, `rgba(${rgb},${0.5 * halo})`);
    g.addColorStop(0.62, `rgba(${rgb},${0.3 * halo})`);
    g.addColorStop(1, `rgba(${rgb},0)`);
    ctx.fillStyle = g;
    ctx.fillRect(-84, -84, 168, 168);
    ctx.restore();
  }
  if (inside > 0) {
    ctx.beginPath();
    ctx.ellipse(0, 0, FAIR_MOUTH.rx, FAIR_MOUTH.ry, 0, 0, Math.PI * 2);
    ctx.clip();
    ctx.scale(1, FAIR_MOUTH.ry / FAIR_MOUTH.rx);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, FAIR_MOUTH.rx);
    g.addColorStop(0, `rgba(${rgb},${0.92 * inside})`);
    g.addColorStop(0.45, `rgba(${rgb},${0.52 * inside})`);
    g.addColorStop(1, `rgba(${rgb},${0.1 * inside})`);
    ctx.fillStyle = g;
    ctx.fillRect(-60, -60, 120, 120);
  }
  ctx.restore();
}

/** The bright ring that runs out of a burrow as its hat leaves it. */
function burrowRing(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, size: number, alpha: number): void {
  if (alpha <= 0) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.globalAlpha *= alpha;
  ctx.beginPath();
  ctx.ellipse(0, 0, 47 * size, 19.6 * size, 0, 0, Math.PI * 2);
  ctx.strokeStyle = "#ffeec2";
  ctx.lineWidth = 2.6;
  ctx.stroke();
  ctx.restore();
}

/** A cone of light from (x, y), its two edges falling `from` and `to` px sideways for each px down. */
function beam(ctx: CanvasRenderingContext2D, x: number, y: number, half: number, from: number, to: number, bottom: number, rgb: string, alpha: number): void {
  if (alpha <= 0) return;
  const g = ctx.createLinearGradient(0, y, 0, bottom);
  g.addColorStop(0, `rgba(${rgb},${alpha})`);
  g.addColorStop(0.45, `rgba(${rgb},${alpha * 0.85})`);
  g.addColorStop(1, `rgba(${rgb},0)`);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(x - half, y);
  ctx.lineTo(x + half, y);
  ctx.lineTo(x + half + to * (bottom - y), bottom);
  ctx.lineTo(x - half + from * (bottom - y), bottom);
  ctx.closePath();
  ctx.fill();
}

/** The finish's second string of bulbs over the hedge: thirteen across, hung from the two sides. */
function finishBulbs(w: number): { x: number; y: number }[] {
  return Array.from({ length: 13 }, (_, i) => ({ x: (w * (15 + i * 30)) / 390, y: 32.5 - 20.5 * ((i - 6) / 6) ** 2 }));
}

/* ---------------- the frame ---------------- */

const clamp = (v: number): number => Math.min(1, Math.max(0, v));
/** Where `p` has got to between two moments, 0 to 1. */
const span = (p: number, from: number, to: number): number => clamp((p - from) / (to - from));
const easeOut = (v: number): number => 1 - (1 - v) ** 3;
const easeInOut = (v: number): number => (v < 0.5 ? 4 * v ** 3 : 1 - (-2 * v + 2) ** 3 / 2);
const easeBack = (v: number): number => 1 + 2.4 * (v - 1) ** 3 + 1.4 * (v - 1) ** 2;

const figureOf = (kind: number): Figure => (kind === WHACK_BOMB ? "hedgehog" : kind === WHACK_RED ? "red" : "gold");

/** How far down the lawn the rule flip's sweep runs, in ticks. */
const SWEEP_TICKS = 24;
function drawSweep(ctx: CanvasRenderingContext2D, state: WhackState, w: number, h: number): void {
  const age = whackFlipRimAge(state);
  if (age < 0) return;
  const red = whackRule(state.schedule.flips, state.tick) === WHACK_RED;
  const rgb = red ? "255,78,74" : "255,206,55", light = red ? "255,170,160" : "255,240,176";
  const calm = reducedMotion();
  ctx.save();
  if (!calm && age < SWEEP_TICKS) {
    const p = age / SWEEP_TICKS, band = h * 0.2, at = -band / 2 + p * (h + band);
    ctx.fillStyle = `rgba(${rgb},0.1)`;
    ctx.fillRect(0, 0, w, Math.max(0, at - band / 2));
    const g = ctx.createLinearGradient(0, at - band / 2, 0, at + band / 2);
    g.addColorStop(0, `rgba(${rgb},0.1)`);
    g.addColorStop(0.8, `rgba(${rgb},0.55)`);
    g.addColorStop(0.95, `rgba(${light},0.85)`);
    g.addColorStop(1, `rgba(${light},0)`);
    ctx.fillStyle = g;
    ctx.fillRect(0, at - band / 2, w, band);
  } else {
    const fade = calm ? 0.8 : Math.max(0, 1 - (age - SWEEP_TICKS) / (WHACK_FLIP_RIM_TICKS - SWEEP_TICKS));
    const g = ctx.createLinearGradient(0, 0, 0, 46);
    g.addColorStop(0, `rgba(${rgb},${0.42 * fade})`);
    g.addColorStop(1, `rgba(${rgb},0)`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, 46);
  }
  ctx.restore();
}

const RISE_TICKS = 8;
const SINK_TICKS = 9;

/** The hats a hit knocks off, the light it leaves in the burrow and the ring round it. */
const HIT_TICKS = 18;

/** Bonk on the fairground lawn, filling the canvas. */
export function drawBonkFair(ctx: CanvasRenderingContext2D, state: WhackState, size: CanvasSize): void {
  const w = size.width, h = size.height;
  const layout = fairLayout(w, h, whackColsOf(state), whackRowsOf(state)), { s } = layout;
  const calm = reducedMotion() || arcadeReducedEffects();
  ctx.save();
  drawGround(ctx, w, h, layout);
  const { kind, hole, at: spawn } = state.schedule, tick = state.tick;
  let lastHit = -1;
  // Row by row from the back, so a near gopher's hat stands over the row behind it.
  const order: number[] = [];
  for (let i = 0; i < state.next; i++) {
    const st = state.status[i], done = state.doneTick[i] ?? 0;
    if (st === WHACK_STATUS_HIT && (lastHit < 0 || done > (state.doneTick[lastHit] ?? 0))) lastHit = i;
    if (st === WHACK_STATUS_UP || tick - done < HIT_TICKS) order.push(i);
  }
  order.sort((a, b) => (hole[a] ?? 0) - (hole[b] ?? 0));
  for (const i of order) {
    const from = spawn[i], done = state.doneTick[i] ?? 0, k = kind[i], at = layout.holes[hole[i] ?? -1];
    if (from === undefined || k === undefined || !at || from > tick) continue;
    const st = state.status[i], age = tick - done, who = figureOf(k);
    const redden = (left: number) => {
      ctx.save();
      ctx.translate(at.x, at.y);
      ctx.scale(s, s);
      const g = ctx.createRadialGradient(0, -20, 6, 0, -20, 74);
      g.addColorStop(0, `rgba(255,60,58,${0.6 * left})`);
      g.addColorStop(1, "rgba(255,60,58,0)");
      ctx.fillStyle = g;
      ctx.fillRect(-74, -94, 148, 148);
      ctx.restore();
    };
    if (st === WHACK_STATUS_UP) {
      const up = calm ? 1 : clamp((tick - from + 1) / RISE_TICKS);
      figure(ctx, at.x, at.y, s, who, calm ? 1 : easeBack(up));
      // Tapped before its colour was on: it stays up under the wrong tap's red light.
      if (done > 0 && age < HIT_TICKS) redden(1 - age / HIT_TICKS);
    } else if (st === WHACK_STATUS_RETIRED) {
      if (age < SINK_TICKS && !calm) figure(ctx, at.x, at.y, s, who, 1 - (age / SINK_TICKS) ** 2);
    } else if (st === WHACK_STATUS_HIT) {
      const p = age / HIT_TICKS;
      burrowGlow(ctx, at.x, at.y, s, 0.55 * (1 - p), 0.5 * (1 - p), "255,214,110");
      burrowRing(ctx, at.x, at.y, s, calm ? 1 : 0.8 + 0.42 * easeOut(p), 1 - p);
      if (!calm) {
        if (age < 6) figure(ctx, at.x, at.y, s, "bare", 1 - (age / 6) * 0.9);
        // The hat leaves the head and tumbles.
        ctx.save();
        ctx.globalAlpha = 1 - p ** 3;
        const side = (hole[i] ?? 0) % 2 ? 1 : -1;
        ctx.translate(at.x + side * 22 * p * s, at.y - (71 + 30 * easeOut(p) - 34 * p * p) * s);
        ctx.rotate(side * 0.9 * p);
        ctx.scale(s, s);
        ctx.translate(0, 71);
        drawHat(ctx, k === WHACK_RED ? "red" : "gold");
        ctx.restore();
        ctx.fillStyle = `rgba(255,236,176,${1 - p})`;
        for (let n = 0; n < 6; n++) {
          const a = (n / 6) * Math.PI * 2 + 0.3;
          sparkle(ctx, at.x + Math.cos(a) * s * (36 + 44 * p), at.y - 34 * s + Math.sin(a) * s * (28 + 34 * p), 9 * s * (1 - p));
        }
      }
    } else if (st === WHACK_STATUS_WRONG) {
      const p = age / HIT_TICKS;
      figure(ctx, at.x, at.y, s, who, p < 0.6 ? 1 : 1 - (p - 0.6) / 0.4, calm ? 0 : Math.sin(age * 1.9) * 5 * (1 - p));
      redden(1 - p);
    }
  }
  drawSweep(ctx, state, w, h);
  const lit = layout.holes[hole[lastHit] ?? 0] ?? layout.holes[0]!;
  successFrame(ctx, {
    id: "whack", tick, count: state.hits, misses: state.wrong + state.bombs + state.empty, colour: "#FFCE37", width: w, height: h,
    eventTick: state.doneTick[lastHit], point: { x: lit.x, y: lit.y - 60 * s, shape: "spark" }, enabled: lastHit >= 0 && tick - (state.doneTick[lastHit] ?? -99) < 2,
  });
  ctx.restore();
}

/* ---------------- the finish ---------------- */

interface FinishCast { middle: number; hats: { hole: number; hat: FairHat; up: boolean }[]; hogs: number[] }

/**
 * Who is on the lawn for the finish, all from the run as it ended. A win lifts the hats of the gophers still up, then of
 * the last ones hit; a loss leaves the last targets that got away peeping out of their burrows. Up to three either way.
 */
export function fairFinishCast(state: WhackState, won: boolean): FinishCast {
  const { kind, hole } = state.schedule, middle = fairMiddle(whackColsOf(state), whackRowsOf(state));
  const hats: FinishCast["hats"] = [], hogs: number[] = [], taken = new Set<number>([middle]);
  const add = (i: number, up: boolean) => {
    const at = hole[i]!;
    if (hats.length >= 3 || taken.has(at)) return;
    taken.add(at);
    hats.push({ hole: at, hat: kind[i] === WHACK_RED ? "red" : "gold", up });
  };
  for (let i = 0; i < state.next; i++) {
    if (state.status[i] !== WHACK_STATUS_UP) continue;
    if (kind[i] !== WHACK_BOMB) add(i, true);
    else if (!won && !taken.has(hole[i]!)) { taken.add(hole[i]!); hogs.push(hole[i]!); }
  }
  const target = (i: number) => (state.schedule.to ? state.schedule.to[i]! > state.schedule.from![i]! : kind[i] !== WHACK_BOMB);
  for (let i = state.next - 1; i >= 0 && hats.length < 3; i--) {
    if (kind[i] === WHACK_BOMB) continue;
    if (won ? state.status[i] === WHACK_STATUS_HIT : state.status[i] === WHACK_STATUS_RETIRED && target(i)) add(i, false);
  }
  return { middle, hats, hogs };
}

/** How each lifted hat comes to rest in the air: its turn, in radians. */
const HAT_TURNS = [-0.055, -0.58, -0.87] as const;
const HAT_DRIFT = [[1, 5], [-8, -8], [-16, -7]] as const;

function drawWin(ctx: CanvasRenderingContext2D, state: WhackState, p: number, w: number, h: number, layout: FairLayout): void {
  const { s, holes, cols } = layout, cast = fairFinishCast(state, true);
  const mid = holes[cast.middle]!;
  const lift = easeOut(span(p, 0.02, 0.3)), rise = easeBack(span(p, 0.3, 0.56)), glow = easeOut(span(p, 0.2, 0.62));
  // The peak holds, then the lights ease back to a glow brighter than play.
  const peak = span(p, 0.42, 0.62) * (1 - 0.6 * easeInOut(span(p, 0.76, 1)));
  // The crowned gopher's burrow: a third bigger than its neighbours, and never small on the crowded lawns.
  const big = 1.34 * Math.min(Math.sqrt(s), s * 1.6) / s, grow = 1 + (big - 1) * easeInOut(span(p, 0.24, 0.46));
  // The string lights come up one after another, from both ends to the middle.
  finishBulbs(w).forEach(({ x, y }, i) => {
    const on = easeOut(span(p, 0.1 + 0.03 * (6 - Math.abs(i - 6)), 0.26 + 0.03 * (6 - Math.abs(i - 6))));
    if (on <= 0) return;
    const g = ctx.createRadialGradient(x, y, 0, x, y, 32);
    g.addColorStop(0, `rgba(255,212,104,${0.62 * on})`);
    g.addColorStop(0.45, `rgba(246,190,84,${0.34 * on})`);
    g.addColorStop(1, "rgba(246,190,84,0)");
    ctx.fillStyle = g;
    ctx.fillRect(x - 32, y - 32, 64, 64);
    ctx.fillStyle = `rgba(255,246,190,${on})`;
    ctx.beginPath();
    ctx.arc(x, y, 5, 0, Math.PI * 2);
    ctx.fill();
  });
  for (let c = 0; c < cols; c++) {
    const at = Math.floor(cast.middle / cols) * cols + c;
    if (at !== cast.middle) burrowGlow(ctx, holes[at]!.x, holes[at]!.y, s, 0.34 * glow, 0.5 * glow);
  }
  const rings = [...cast.hats].sort((a, b) => a.hole - b.hole).map((hat) => ({ ...hat, at: holes[hat.hole]! }));
  rings.forEach(({ at }, i) => {
    burrowGlow(ctx, at.x, at.y, s, 0.24 * glow + 0.4 * peak * (1 - 0.4 * easeInOut(span(p, 0.76, 0.84))), 0);
    burrowRing(ctx, at.x, at.y, s, 0.7 + 0.3 * easeOut(span(p, 0.3 + i * 0.03, 0.6)), span(p, 0.3 + i * 0.03, 0.42) * (1 - span(p, 0.7, 0.84)));
  });
  // Two spotlights sweep in from the sides and meet the straight one on the crown.
  const tip = mid.y - (108 - 5) * s * grow, top = 27;
  const sweep = easeInOut(span(p, 0.26, 0.56)), beams = (0.1 + 0.9 * peak) * span(p, 0.24, 0.44);
  for (const side of [-1, 1]) {
    const x = w / 2 + side * w * 0.326, aim = (mid.x - x) / Math.max(60, tip - top);
    const at = aim * sweep + side * 0.5 * (1 - sweep);
    beam(ctx, x, top, 3.5, at - 0.2, at + 0.2, h * 0.76, "255,232,160", 0.16 * beams);
  }
  beam(ctx, mid.x, top + 6, 5, -0.14, 0.14, Math.min(h, tip + h * 0.5), "255,232,160", 0.2 * beams);
  // The gopher rises crowned out of the middle burrow.
  ctx.save();
  ctx.translate(mid.x, mid.y + 6 * s * (grow - 1) * 3);
  ctx.scale(s * grow, s * grow);
  if (grow > 1) sprite(ctx, "burrow-win", FAIR_BURROW_BOX, (c) => paintFairBurrow(c, 91));
  ctx.restore();
  figure(ctx, mid.x, mid.y + 6 * s * (grow - 1) * 3, s * grow, "crown", rise);
  // The burrow's light falls on whoever stands in it.
  burrowGlow(ctx, mid.x, mid.y + 6 * s * (grow - 1) * 3, s * grow, 0.2 * glow, 0.5 * glow);
  // The light they make on the crown's point.
  const flare = span(p, 0.5, 0.62) * (0.55 + 0.45 * peak);
  if (flare > 0) {
    const g = ctx.createRadialGradient(mid.x, tip, 0, mid.x, tip, 52);
    g.addColorStop(0, `rgba(255,214,110,${0.85 * flare})`);
    g.addColorStop(0.5, `rgba(255,196,84,${0.36 * flare})`);
    g.addColorStop(1, "rgba(255,196,84,0)");
    ctx.fillStyle = g;
    ctx.fillRect(mid.x - 52, tip - 52, 104, 104);
    for (const [dy, half, alpha] of [[2, 80 * (0.5 + 0.5 * peak), 0.75], [13, 46 * (0.6 + 0.4 * peak), 0.9]] as const) {
      ctx.save();
      ctx.translate(mid.x, tip + dy);
      ctx.scale(1, 0.045);
      const line = ctx.createRadialGradient(0, 0, 0, 0, 0, half);
      line.addColorStop(0, `rgba(255,255,248,${alpha * flare})`);
      line.addColorStop(1, "rgba(255,255,248,0)");
      ctx.fillStyle = line;
      ctx.fillRect(-half, -half, half * 2, half * 2);
      ctx.restore();
    }
  }
  // The hats lift off the last gophers and hang turning in the light.
  rings.forEach(({ at, hat, up }, i) => {
    if (up) figure(ctx, at.x, at.y, s, "bare", 1 - easeInOut(span(p, 0.03, 0.2)));
    const drift = HAT_DRIFT[i]!, turn = HAT_TURNS[i]! * (at.x > w / 2 + 4 ? -1 : 1), hop = Math.sin(Math.PI * lift) * 26 * (1 - span(p, 0.3, 0.5));
    ctx.save();
    ctx.globalAlpha = up ? 1 : span(p, 0.02, 0.14);
    ctx.translate(at.x + drift[0] * lift * s, at.y - (71 + hop - drift[1] * lift) * s);
    ctx.rotate(turn * easeOut(span(p, 0.04, 0.5)));
    ctx.scale(s, s);
    ctx.translate(0, 71);
    drawHat(ctx, hat);
    ctx.restore();
  });
}

function drawLoss(ctx: CanvasRenderingContext2D, state: WhackState, p: number, w: number, h: number, layout: FairLayout): void {
  const { s, holes } = layout, cast = fairFinishCast(state, false);
  const mid = holes[cast.middle]!;
  const dusk = easeInOut(span(p, 0.02, 0.5)), warm = easeOut(span(p, 0.22, 0.6)), late = easeInOut(span(p, 0.7, 1));
  // The dusk closes in.
  ctx.fillStyle = `rgba(16,24,26,${0.46 * dusk})`;
  ctx.fillRect(0, 0, w, h);
  // The string lights go out: cold bulbs over the warm ones.
  finishBulbs(w).forEach(({ x, y }, i) => {
    const on = easeOut(span(p, 0.06 + i * 0.012, 0.22 + i * 0.012)) * (1 - 0.28 * late);
    const g = ctx.createRadialGradient(x, y, 0, x, y, 30);
    g.addColorStop(0, `rgba(96,140,160,${0.5 * on})`);
    g.addColorStop(1, "rgba(104,140,178,0)");
    ctx.fillStyle = g;
    ctx.fillRect(x - 30, y - 30, 60, 60);
    ctx.fillStyle = `rgba(146,156,190,${0.95 * on})`;
    ctx.beginPath();
    ctx.arc(x, y, 5, 0, Math.PI * 2);
    ctx.fill();
  });
  const held = new Set([...cast.hats.map((hat) => hat.hole), ...cast.hogs]);
  holes.forEach((at, i) => { if (!held.has(i)) burrowGlow(ctx, at.x, at.y, s, 1.08 * warm, 0.6 * warm * (1 - 0.7 * late)); });
  for (const i of cast.hogs) {
    const at = holes[i]!;
    figure(ctx, at.x, at.y, s, "hedgehog", 1, 0, 0.42 * dusk);
    burrowGlow(ctx, at.x, at.y, s, 0.95 * warm, 0.55 * warm * (1 - 0.6 * late));
  }
  // The hats that got away sink to their eyes and stay there.
  for (const hat of cast.hats) {
    const at = holes[hat.hole]!, sink = easeInOut(span(p, 0.05, 0.42));
    figure(ctx, at.x, at.y, s, hat.hat, hat.up ? 1 - 0.335 * sink : 0.665 * easeOut(span(p, 0.02, 0.2)), 0, 0.36 * sink + 0.42 * late);
  }
  // The mallet drops on the middle burrow, too late.
  const fall = span(p, 0.14, 0.34), land = fall < 1 ? fall * fall : 1, bounce = Math.sin(Math.PI * span(p, 0.34, 0.46)) * 7;
  if (fall > 0) {
    const size = Math.max(s, 0.72);
    ctx.save();
    ctx.translate(mid.x - 4 * size + (1 - land) * 70 * size, mid.y - (19 + bounce) * size - (1 - land) * 190 * size);
    ctx.rotate(-0.4 + (1 - land) * 0.9);
    ctx.scale(size, size);
    ctx.globalAlpha = Math.min(1, fall * 4);
    dimmed(ctx, "mallet", [-52, -30, 104, 142], paintFairMallet, 0.3);
    ctx.restore();
    burrowGlow(ctx, mid.x, mid.y, s, 0.8 * warm, 0.85 * warm * (1 - 0.6 * late));
    const streak = span(p, 0.3, 0.38) * (1 - span(p, 0.6, 0.76));
    if (streak > 0) {
      ctx.save();
      ctx.translate(mid.x, mid.y);
      ctx.scale(size, size);
      ctx.strokeStyle = `rgba(214,206,176,${0.5 * streak})`;
      ctx.lineWidth = 2.6;
      ctx.lineCap = "round";
      ctx.beginPath();
      for (const dx of [0, 13, 26]) { ctx.moveTo(14 + dx, -69); ctx.lineTo(41 + dx, -101); }
      ctx.stroke();
      ctx.restore();
    }
  }
  // Three cold beams fade down through it.
  const cold = span(p, 0.12, 0.4) * (1 - 0.8 * late);
  for (const x of [w / 6, w / 2, (w * 5) / 6]) beam(ctx, x, 26, 5.5, -0.155, 0.155, h * 0.92, "104,136,190", 0.2 * cold);
}

/** The round's finish on the lawn, over the ended run: `p` runs 0 to 1 and 1 is the settled frame. */
export function drawBonkFinish(ctx: CanvasRenderingContext2D, state: WhackState, outcome: RoundOutcome, p: number, size: CanvasSize): void {
  const w = size.width, h = size.height, layout = fairLayout(w, h, whackColsOf(state), whackRowsOf(state));
  ctx.save();
  drawGround(ctx, w, h, layout);
  if (outcome.result === "win") drawWin(ctx, state, clamp(p), w, h, layout);
  else drawLoss(ctx, state, clamp(p), w, h, layout);
  ctx.restore();
}

/* ---------------- through the shared arcade layer ---------------- */

function missAt(state: WhackState, width: number, height: number): { x: number; y: number } | null {
  let last = -1;
  for (let i = 0; i < state.next; i++) if (state.status[i] === WHACK_STATUS_WRONG && (last < 0 || (state.doneTick[i] ?? 0) > (state.doneTick[last] ?? 0))) last = i;
  const hole = state.schedule.hole[last];
  if (last < 0 || hole === undefined || state.tick - (state.doneTick[last] ?? 0) > 6) return null;
  const at = fairLayout(width, height, whackColsOf(state), whackRowsOf(state)).holes[hole];
  return at ? { x: at.x, y: at.y - 30 } : null;
}
// Only the live canvas owns its previous pixels. The shared FX layer must
// still observe every frame, especially a miss on an otherwise empty lawn.
interface SettledLawn extends CanvasSize {
  ratio: number;
  state: WhackState | null;
}
const lawns = new WeakMap<CanvasRenderingContext2D, SettledLawn>();

function settled(state: WhackState): boolean {
  const { tick, next, schedule, status, doneTick } = state;
  if (whackFlipRimAge(state) >= 0 || arcadeFxMomentUntil("whack") > arcadeFxNow()) return false;
  for (let i = next - 1; i >= 0; i--) {
    if (tick - schedule.at[i]! < RISE_TICKS) return false;
    const done = doneTick[i];
    if (!done) continue;
    const duration =
      status[i] === WHACK_STATUS_HIT
        ? SUCCESS_TICKS
        : status[i] === WHACK_STATUS_RETIRED
          ? SINK_TICKS
          : HIT_TICKS;
    if (tick - done < duration) return false;
  }
  return true;
}

function paintLive(
  ctx: CanvasRenderingContext2D,
  state: WhackState,
  size: CanvasSize,
  ratio: number,
): void {
  const { width, height } = size;
  const canvas = ctx.canvas;
  let frame = lawns.get(ctx);
  if (!frame) {
    frame = { width, height, ratio, state: null };
    lawns.set(ctx, frame);
    canvas.addEventListener("contextrestored", () => lawns.delete(ctx), { once: true });
  }
  const last = frame.state;
  // A partly covered backing pixel can still blend on the next draw.
  const still = width * ratio >= canvas.width && height * ratio >= canvas.height && settled(state);
  if (
    still &&
    last &&
    frame.width === width &&
    frame.height === height &&
    frame.ratio === ratio &&
    last.schedule === state.schedule &&
    last.tick <= state.tick &&
    last.next === state.next &&
    last.taps === state.taps &&
    last.status.every((v, i) => v === state.status[i])
  )
    return;

  drawBonkFair(ctx, state, size);
  frame.width = width;
  frame.height = height;
  frame.ratio = ratio;
  frame.state = still ? state : null;
}

let spec: ArcadeFxSpec<WhackState> | null = null;
function drawFairFrame(
  ctx: CanvasRenderingContext2D,
  state: WhackState,
  size: CanvasSize,
  liveRatio?: number,
): void {
  if (!spec || spec.width !== size.width || spec.height !== size.height) {
    const { width, height } = size;
    spec = { game: "whack", world: "realworld", width, height, events: [], shake: false, fit: "world", misses: [{ count: (s) => s.wrong + s.bombs + s.empty, at: (s) => missAt(s, width, height) }] };
  }
  arcadeFx(
    ctx,
    spec,
    state,
    () => {
      if (liveRatio === undefined) drawBonkFair(ctx, state, size);
      else paintLive(ctx, state, size, liveRatio);
    },
    size,
  );
}

export function drawBonkLive(
  ctx: CanvasRenderingContext2D,
  state: WhackState,
  size: CanvasSize,
  ratio: number,
): void {
  drawFairFrame(ctx, state, size, ratio);
}

export function drawBonkFairWithFx(
  ctx: CanvasRenderingContext2D,
  state: WhackState,
  size: CanvasSize,
): void {
  drawFairFrame(ctx, state, size);
}

export const whackFairArtGame = { ...whackGame, draw: drawBonkFairWithFx };

/** One figure on a small canvas of its own (the banner's hats, the intro's still): the box in hole units it fills. */
export function drawFairFigure(ctx: CanvasRenderingContext2D, who: FairHat | "burrow" | "gopher-gold" | "gopher-red" | "hedgehog"): void {
  if (who === "gold" || who === "red") return drawHat(ctx, who);
  sprite(ctx, "burrow-still", FAIR_BURROW_BOX, (c) => paintFairBurrow(c, 3));
  if (who !== "burrow") figure(ctx, 0, 0, 1, who === "hedgehog" ? "hedgehog" : who === "gopher-red" ? "red" : "gold", 1);
}
export { FAIR_HAT_BOX, FAIR_RIM, FAIR_SKY, fairBulbs };
