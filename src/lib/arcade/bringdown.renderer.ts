/**
 * Bring It Down's picture (bringdownRev 1, 27 Dec 2026; display only; the signed new-games stage 2c picture in Joe's dusk
 * setting): the city from straight above in the last light, teal shade at the top turning to peach where the sun is, low at the
 * bottom left. The ground, walls, roofs, wreckage, homes and the box are baked pictures (public/action/bringdown/, models in
 * docs/design/new-games-f-dec27/blender/bringdown_art.py). The towers are real boxes seen from the sim's own camera, 62 storeys
 * over the middle: they stand, lean and come down in depth, their feet exactly where the sim has them.
 *
 * 30 Dec 2026: the ground is dusk, softer and darker, and rubble goes cold, so the towers still up are the brightest things
 * on it. While one rocks (or a finger rests on one still standing) the ground shows how far it falls, and each tower it can
 * reach says so on its roof: whole gold for any fall, broken gold for the long fall with the lean. A hit jolts, a landing
 * throws dust along its whole length, the chain's count grows, and a chain that dies says why.
 */
import type { ArcadeFxSpec } from "./arcadeFx.renderer";
import { hudInWorld, noteHud } from "@/lib/arcade/hudPlacement";
import { reducedMotion } from "@/lib/arcade/art.renderer";
import { arcadeReducedEffects } from "@/lib/fx/lowEnd";
import { livesSlot } from "@/lib/gameFrame/placement";
import { prefersMoreContrast } from "@/lib/motion";
import type { RoundOutcome } from "@/lib/roundEnd/types";
import { actionArtVersion, actionCanvas, actionGlow, actionHash, actionImage, actionSprite, clamp01, ramp } from "./actionArt";
import {
  bdDir, bdHits, bdReach, BD_BLOCKS, BD_CAM, BD_DOWN, BD_FALL, BD_FALL_TICKS, BD_H, BD_HALF, BD_MID_X, BD_MID_Y, BD_PICK_UP, BD_POP, BD_ROCK, BD_UP, BD_W, BRINGDOWN_LEVELS, bringdownBlock, bringdownInit, bringdownLean, bringdownOff, bringdownStep, bringdownWon,
  type BdBlock, type BdStanding, type BdTower, type BringdownState,
} from "./bringdown";
import type { ArenaSceneView } from "./arenaScene.renderer";
import type { ArcadeGame, ArcadeInputEvent, CanvasSize } from "./engine";
import { lampRow, lightRing, lightText, lit, neonLine, rgba, softTint, sparkBurst } from "./lightKit.renderer";

export const BRINGDOWN_BG = "#143c42";
const GOLD = "#ffd45e";
const FIRE = "#ff9a3a";
/** Shade at dusk: every shadow is this, never black. */
const SHADE = "#0a343c";
const PEACH = "#ffb488";
const TAU = Math.PI * 2;
const CITY = { x: -55, y: -100, w: 500, h: 900 } as const;
/** The parapet round each roof, catching the light. */
const NEON = ["#ffe3c4", "#ffcfa4", "#fff1dc", "#ffd9b8"] as const;
const LEAN = 0.17;

export const BRINGDOWN_FINISH_MS = { win: 3200, loss: 2800 } as const;

export function bringdownOutcome(s: Readonly<BringdownState>): RoundOutcome {
  return bringdownWon(s) ? { result: "win" } : { result: "loss", cause: s.ended === 2 ? "charges" : "clock" };
}

export interface BringdownView {
  k: number;
  ox: number;
  oy: number;
  left: number;
  top: number;
  right: number;
  bottom: number;
}
/** The street plan at its largest even scale, in the middle of the play area; the city runs on past it. */
export function bringdownFit(w: number, h: number): BringdownView {
  const k = Math.min(w / BD_W, h / BD_H) || 1;
  const ox = (w - BD_W * k) / 2;
  const oy = (h - BD_H * k) / 2;
  return { k, ox, oy, left: -ox / k, top: -oy / k, right: (w - ox) / k, bottom: (h - oy) / k };
}

/* ---- A tower as a box in the sim's camera ---- */

type V3 = readonly [number, number, number];
interface Face {
  /** Its foot's two corners and its top's two, on the plan (px). */
  a: readonly [number, number];
  b: readonly [number, number];
  c: readonly [number, number];
  d: readonly [number, number];
  shade: number;
}

const project = (p: V3): [number, number] => {
  const k = BD_CAM / (BD_CAM - Math.max(0, p[2]));
  return [BD_MID_X + (p[0] - BD_MID_X) * k, BD_MID_Y + (p[1] - BD_MID_Y) * k];
};

interface Pose {
  x: number;
  y: number;
  /** Which way it leans (unit) and how far from upright (radians). */
  ux: number;
  uy: number;
  phi: number;
}

/** A point of a leaning tower: `a`, `b` across its sides (px from its middle), `h` up its own height. */
function place(p: Pose, a: number, b: number, h: number): V3 {
  const c = Math.cos(p.phi);
  const s = Math.sin(p.phi);
  const along = a * p.ux + b * p.uy;
  const px = a - along * p.ux;
  const py = b - along * p.uy;
  const out = along * c + h * s;
  return [p.x + px + p.ux * out, p.y + py + p.uy * out, h * c - along * s];
}

const SIDES = [[1, 0], [0, 1], [-1, 0], [0, -1]] as const;

/** The walls of a stage of a tower (from `h0` to `h1` up it, `w` half wide) the camera can see, far ones first. */
function walls(p: Pose, w: number, h0: number, h1: number): Face[] {
  const out: { f: Face; z: number }[] = [];
  for (const [nx, ny] of SIDES) {
    const tx = -ny;
    const ty = nx;
    const mid = place(p, nx * w, ny * w, (h0 + h1) / 2);
    const inner = place(p, 0, 0, (h0 + h1) / 2);
    const n: V3 = [mid[0] - inner[0], mid[1] - inner[1], mid[2] - inner[2]];
    const see = n[0] * (BD_MID_X - mid[0]) + n[1] * (BD_MID_Y - mid[1]) + n[2] * (BD_CAM - mid[2]);
    if (see <= 0) continue;
    const q = (t: number, h: number) => project(place(p, nx * w + tx * w * t, ny * w + ty * w * t, h));
    // The sun is low at the lower left: walls that face it are peach, the rest in teal shade.
    const len = Math.hypot(n[0], n[1], n[2]) || 1;
    const light = (-n[0] * 0.62 + n[1] * 0.68 + n[2] * 0.4) / len;
    out.push({ f: { a: q(-1, h0), b: q(1, h0), c: q(1, h1), d: q(-1, h1), shade: 0.3 - light * 0.44 }, z: mid[2] });
  }
  return out.sort((a, b) => a.z - b.z).map((o) => o.f);
}

function quad(ctx: CanvasRenderingContext2D, f: Pick<Face, "a" | "b" | "c" | "d">): void {
  ctx.beginPath();
  ctx.moveTo(f.a[0], f.a[1]);
  ctx.lineTo(f.b[0], f.b[1]);
  ctx.lineTo(f.c[0], f.c[1]);
  ctx.lineTo(f.d[0], f.d[1]);
  ctx.closePath();
}

const BODY = ["#b9ada0", "#a59f98", "#c8a78c", "#a8b8c0"] as const;

/** A wall picture laid onto a face in slices up its height (each slice an even slant). `t0`…`t1`: the part of the picture used, foot to top. */
function skin(ctx: CanvasRenderingContext2D, img: HTMLImageElement | null, f: Face, t0: number, t1: number, style: number, slices: number): void {
  quad(ctx, f);
  ctx.fillStyle = BODY[style]!;
  ctx.fill();
  const lay = (img: HTMLImageElement) => {
    const H = img.height;
    const W = img.width;
    for (let q = 0; q < slices; q++) {
      const u0 = q / slices;
      const u1 = (q + 1) / slices;
      const lx0 = f.a[0] + (f.d[0] - f.a[0]) * u0;
      const ly0 = f.a[1] + (f.d[1] - f.a[1]) * u0;
      const rx0 = f.b[0] + (f.c[0] - f.b[0]) * u0;
      const ry0 = f.b[1] + (f.c[1] - f.b[1]) * u0;
      const lx1 = f.a[0] + (f.d[0] - f.a[0]) * u1;
      const ly1 = f.a[1] + (f.d[1] - f.a[1]) * u1;
      const sh = ((t1 - t0) * H) / slices;
      const sy = H - (t0 + (t1 - t0) * u1) * H;
      ctx.save();
      // Picture space: x along the foot (0…1), y down the slice from its upper edge (0…1).
      ctx.transform(rx0 - lx0, ry0 - ly0, lx0 - lx1, ly0 - ly1, lx1, ly1);
      ctx.drawImage(img, 0, Math.max(0, sy), W, sh, -0.01, -0.02, 1.02, 1.06);
      ctx.restore();
    }
  };
  if (img) lay(img);
  if (f.shade > 0.02 || f.shade < -0.02) {
    quad(ctx, f);
    ctx.fillStyle = f.shade > 0 ? rgba(SHADE, f.shade) : rgba(PEACH, -f.shade * 1.5);
    ctx.fill();
  }
}

/** The height a whole wall picture stands for (px): its windows are as big as the mockup's. */
const STOREYS = 290;
/** Stories of a tower: style 1 steps in two thirds of the way up. */
const stages = (style: number, h: number): readonly (readonly [number, number, number])[] =>
  style === 1 ? [[0, h * 0.64, BD_HALF], [h * 0.64, h, BD_HALF * 0.74]] : [[0, h, BD_HALF]];

function paintTower(ctx: CanvasRenderingContext2D, p: Pose, h: number, style: number, neon: string, hot: number, slices = 5): void {
  const wall = actionImage(`bringdown/wall${style as 0 | 1 | 2 | 3}`);
  const roof = actionImage(`bringdown/roof${style as 0 | 1 | 2 | 3}`);
  const face = place(p, 0, 0, 1);
  const lying = Math.cos(p.phi) < 0.02 && face[2] < 0.03;
  for (const [h0, h1, w] of stages(style, h)) {
    for (const f of walls(p, w, h0, h1)) skin(ctx, wall, f, (h0 / STOREYS) % 0.2, Math.min(1, (h0 / STOREYS) % 0.2 + (h1 - h0) / STOREYS), style, slices);
    // The roof, when the camera is over it.
    const c = place(p, 0, 0, h1);
    const up: V3 = [p.ux * Math.sin(p.phi), p.uy * Math.sin(p.phi), Math.cos(p.phi)];
    if (lying || up[0] * (BD_MID_X - c[0]) + up[1] * (BD_MID_Y - c[1]) + up[2] * (BD_CAM - c[2]) <= 0) continue;
    const P = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => project(place(p, a! * w, b! * w, h1)));
    const f = { a: P[0]!, b: P[1]!, c: P[2]!, d: P[3]! };
    quad(ctx, f);
    ctx.fillStyle = style === 3 ? "#8aa0a8" : "#8f877d";
    ctx.fill();
    if (roof) {
      ctx.save();
      ctx.transform(f.b[0] - f.a[0], f.b[1] - f.a[1], f.d[0] - f.a[0], f.d[1] - f.a[1], f.a[0], f.a[1]);
      ctx.drawImage(roof, 0, 0, 1, 1);
      ctx.restore();
    }
    // The last of the sun is on the roofs.
    quad(ctx, f);
    ctx.fillStyle = "rgba(255,226,192,0.34)";
    ctx.fill();
    if (h1 < h) continue;
    // The roof's rim of light.
    const inset = P.map(([x, y]) => {
      const m = project(c);
      return [m[0] + (x - m[0]) * 0.93, m[1] + (y - m[1]) * 0.93] as const;
    });
    ctx.lineJoin = "round";
    for (const [w0, c0] of [[6.2, rgba(SHADE, 0.8)], [3.2, neon]] as const) {
      ctx.beginPath();
      inset.forEach((q, i) => (i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1])));
      ctx.closePath();
      ctx.strokeStyle = c0;
      ctx.lineWidth = w0;
      ctx.stroke();
    }
    if (hot > 0) {
      const m = project(c);
      actionGlow(ctx, m[0], m[1], 46, neon, 0.55 * hot);
    }
    // Its mast, with a red lamp.
    const foot = project(place(p, 3, -3, h1));
    const tip = project(place(p, 3, -3, h1 + 16));
    ctx.strokeStyle = "#5d5a56";
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(foot[0], foot[1]);
    ctx.lineTo(tip[0], tip[1]);
    ctx.stroke();
    ctx.fillStyle = "#ff5a6a";
    ctx.beginPath();
    ctx.arc(tip[0], tip[1], 1.5, 0, TAU);
    ctx.fill();
    actionGlow(ctx, tip[0], tip[1], 7, "#ff2f4a", 0.8);
  }
}

const styleOf = (t: BdTower, block: number, k: number): number => (t.steel ? 3 : (block * 2 + k) % 3);
const neonOf = (t: BdTower, block: number, k: number): string => (t.steel ? "#f4fbff" : NEON[(block + k * 3) % 4]!);

/** The long shadow a tower throws up and to the right, away from the sun. */
function shadow(ctx: CanvasRenderingContext2D, x: number, y: number, h: number): void {
  const l = h * 0.5;
  const w = BD_HALF + 1;
  const g = ctx.createLinearGradient(x, y, x + l, y - l * 1.15);
  g.addColorStop(0, rgba(SHADE, 0.62));
  g.addColorStop(1, rgba(SHADE, 0.22));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(x - w, y - w);
  ctx.lineTo(x - w, y + w);
  ctx.lineTo(x + w, y + w);
  ctx.lineTo(x + w + l, y + w - l * 1.15);
  ctx.lineTo(x + w + l, y - w - l * 1.15);
  ctx.lineTo(x - w + l, y - w - l * 1.15);
  ctx.closePath();
  ctx.fill();
}

/* A standing tower never changes, so each is painted once to its own small canvas and stamped after that. */
interface Stamp {
  c: HTMLCanvasElement;
  x: number;
  y: number;
  w: number;
  h: number;
}
let stampsKey = "";
const stamps = new Map<string, Stamp | null>();
function standing(ctx: CanvasRenderingContext2D, scope: string, t: BdTower, block: number, k: number, scale: number): void {
  const key = `${scope}|${actionArtVersion()}|${scale.toFixed(2)}`;
  if (key !== stampsKey) {
    stampsKey = key;
    stamps.clear();
  }
  const id = `${block}/${k}`;
  let s = stamps.get(id);
  const paint = (x: CanvasRenderingContext2D) => paintTower(x, { x: t.x, y: t.y, ux: 1, uy: 0, phi: 0 }, t.h, styleOf(t, block, k), neonOf(t, block, k), 0, 8);
  if (s === undefined) {
    const roof = project([t.x, t.y, t.h + 16]);
    const l = Math.min(t.x, roof[0]) - 36;
    const u = Math.min(t.y, roof[1]) - 36;
    const w = Math.abs(roof[0] - t.x) + 72;
    const h = Math.abs(roof[1] - t.y) + 72;
    const made = actionCanvas(w * scale, h * scale);
    if (made) {
      made.ctx.scale(scale, scale);
      made.ctx.translate(-l, -u);
      paint(made.ctx);
      s = { c: made.canvas, x: l, y: u, w, h };
    } else s = null;
    stamps.set(id, s);
  }
  if (s) ctx.drawImage(s.c, s.x, s.y, s.w, s.h);
  else paint(ctx);
}

/* ---- The street ---- */

let quiet: { from: HTMLImageElement; canvas: HTMLCanvasElement } | null = null;
/** The street as play wants it, painted once: trees, roofs and traffic softened into the ground and all of it a stop darker. */
function quietCity(img: HTMLImageElement): HTMLImageElement | HTMLCanvasElement {
  if (quiet?.from === img) return quiet.canvas;
  const N = 2;
  const made = actionCanvas(CITY.w * N, CITY.h * N);
  const small = actionCanvas(CITY.w / 9, CITY.h / 9);
  if (!made || !small) return img;
  small.ctx.drawImage(img, 0, 0, small.canvas.width, small.canvas.height);
  const c = made.ctx;
  c.scale(N, N);
  c.imageSmoothingQuality = "high";
  c.drawImage(img, 0, 0, CITY.w, CITY.h);
  c.globalAlpha = 0.6;
  c.drawImage(small.canvas, 0, 0, CITY.w, CITY.h);
  c.globalAlpha = 1;
  c.globalCompositeOperation = "multiply";
  const dusk = c.createLinearGradient(0, 0, 0, CITY.h);
  for (const [at, a] of [[0, "#92b6bd"], [0.42, "#9db0ae"], [0.72, "#c4a897"], [1, "#d2aa92"]] as const) dusk.addColorStop(at, a);
  c.fillStyle = dusk;
  c.fillRect(0, 0, CITY.w, CITY.h);
  // A little dusk haze takes the edge off the colour.
  c.globalCompositeOperation = "source-over";
  c.fillStyle = "rgba(86,92,98,0.14)";
  c.fillRect(0, 0, CITY.w, CITY.h);
  quiet = { from: img, canvas: made.canvas };
  return made.canvas;
}

function drawCity(ctx: CanvasRenderingContext2D, v: BringdownView): void {
  ctx.fillStyle = BRINGDOWN_BG;
  ctx.fillRect(v.left, v.top, v.right - v.left, v.bottom - v.top);
  const baked = actionImage("bringdown/city");
  const img = baked && quietCity(baked);
  if (!img) {
    ctx.fillStyle = "#8f8880";
    for (let x = -72; x < v.right; x += 90) for (let y = -88; y < v.bottom; y += 91) ctx.fillRect(x, y, 75, 76);
    return;
  }
  const from = Math.floor((v.left - CITY.x) / CITY.w);
  const to = Math.floor((v.right - CITY.x - 0.01) / CITY.w);
  for (let q = from; q <= to; q++) {
    if (q % 2 === 0) ctx.drawImage(img, CITY.x + q * CITY.w, CITY.y, CITY.w, CITY.h);
    else {
      ctx.save();
      ctx.translate(CITY.x + (q + 1) * CITY.w, CITY.y);
      ctx.scale(-1, 1);
      ctx.drawImage(img, 0, 0, CITY.w, CITY.h);
      ctx.restore();
    }
  }
}

const PART = 38;
/** A tower on the ground, in lengths, with its rubble: `age` ticks since it landed. */
function drawFallen(ctx: CanvasRenderingContext2D, t: BdTower, o: BdStanding, style: number, seed: number, age: number, still: boolean): void {
  const ux = o.ux / 16384;
  const uy = o.uy / 16384;
  const turn = Math.atan2(uy, ux);
  const n = Math.max(3, Math.round(o.len / PART));
  const L = o.len / n;
  ctx.save();
  ctx.translate(t.x, t.y);
  ctx.rotate(turn);
  ctx.fillStyle = rgba(SHADE, 0.5);
  ctx.fillRect(-8, -BD_HALF - 1, o.len + 12, 2 * BD_HALF + 5);
  const rub = actionImage("bringdown/rubble");
  if (rub)
    for (let q = 0; q <= n; q++) {
      ctx.save();
      ctx.translate(q * L, 0);
      ctx.rotate(actionHash(seed, q) * TAU);
      ctx.drawImage(rub, -34, -34, 68, 68);
      ctx.restore();
    }
  const part = actionImage(`bringdown/part${style as 0 | 1 | 2 | 3}`);
  for (let q = 0; q < n; q++) {
    ctx.save();
    ctx.translate((q + 0.5) * L + (actionHash(seed, q + 20) - 0.5) * 3, (actionHash(seed, q + 30) - 0.5) * 5);
    ctx.rotate((actionHash(seed, q + 40) - 0.5) * 0.24);
    if (part) ctx.drawImage(part, (-L * 48) / 76, -20, (L * 48) / 38, 40);
    else {
      ctx.fillStyle = BODY[style]!;
      ctx.fillRect(-L / 2, -BD_HALF + 2, L, 2 * BD_HALF - 4);
    }
    ctx.restore();
  }
  // The fire goes out of it: cold rubble sinks into the dusk, and the last to fall stay warm a while.
  const cold = still ? 1 : ramp(40, 220, age);
  ctx.fillStyle = rgba(SHADE, 0.2 + 0.36 * cold);
  ctx.fillRect(-14, -BD_HALF - 7, o.len + 26, 2 * BD_HALF + 14);
  ctx.restore();
  // Dust thrown out along the whole length as it lands, then gone.
  if (!still && age < 34 && !arcadeReducedEffects()) {
    const gone = age / 34;
    const out = 1 - (1 - gone) ** 2;
    for (let q = 0; q < 12; q++) {
      const side = q % 2 ? 1 : -1;
      const d = o.len * ((q + 0.7) / 12.4);
      const w = (12 + 34 * out) * side;
      softTint(ctx, t.x + ux * d - uy * w, t.y + uy * d + ux * w, 15 + 22 * out, "#e8c7a4", 0.62 * (1 - gone));
    }
    softTint(ctx, t.x + ux * (o.len + 16 * out), t.y + uy * (o.len + 16 * out), 26 + 26 * out, "#ffe0b8", 0.75 * (1 - gone));
  }
  // Smoke over it, thinning as it settles.
  const old = still ? 0.6 : clamp01(age / 260);
  const smokes = [actionImage("bringdown/smoke0"), actionImage("bringdown/smoke1")] as const;
  for (let q = 0; q < 4; q++) {
    const s = smokes[q % 2];
    if (!s) continue;
    const d = o.len * (0.12 + q * 0.27);
    const grow = 1 - (1 - clamp01(age / 90)) ** 2;
    actionSprite(ctx, s, t.x + ux * d + (actionHash(seed, q + 50) - 0.5) * 14, t.y + uy * d + (actionHash(seed, q + 60) - 0.5) * 14, 44 + 46 * grow, actionHash(seed, q + 70) * TAU + age * 0.002, (0.62 - 0.5 * old) * (0.4 + 0.6 * grow));
  }
}

function blast(ctx: CanvasRenderingContext2D, seed: number, x: number, y: number, r: number, t: number): void {
  if (t < 0 || t >= 1) return;
  const f = actionImage(`bringdown/fire${(seed % 3) as 0 | 1 | 2}`);
  const grow = 0.45 + 0.55 * (1 - (1 - t) ** 3);
  actionGlow(ctx, x, y, r * 2.6, FIRE, 0.75 * (1 - t));
  if (f) actionSprite(ctx, f, x, y, r * 2.5 * grow, seed * 1.7, t < 0.35 ? 1 : 1 - (t - 0.35) / 0.65);
  else {
    ctx.fillStyle = rgba(FIRE, 0.8 * (1 - t));
    ctx.beginPath();
    ctx.arc(x, y, r * grow, 0, TAU);
    ctx.fill();
  }
  lit(ctx, () => {
    actionGlow(ctx, x, y, r * 0.9, "#fff0c0", 0.85 * (1 - t * 1.6));
    sparkBurst(ctx, seed * 11, x, y, 26, r * 2.6, "#ffe0a0", t, 1.8);
  });
}

function drawHome(ctx: CanvasRenderingContext2D, x: number, y: number, hit: boolean, tick: number): void {
  const img = actionImage(hit ? "bringdown/homehit" : "bringdown/home");
  const c = hit ? "#ff2f4a" : "#1fe08a";
  actionGlow(ctx, x, y, 44, c, hit ? 0.4 : 0.32 + 0.08 * Math.sin(tick * 0.06));
  ctx.fillStyle = rgba(SHADE, 0.55);
  ctx.fillRect(x - 24, y - 24, 48, 48);
  if (img) ctx.drawImage(img, x - 24, y - 24, 48, 48);
  else {
    ctx.fillStyle = hit ? "#5a1a26" : "#0f3a2a";
    ctx.fillRect(x - 20, y - 20, 40, 40);
    ctx.strokeStyle = c;
    ctx.lineWidth = 2;
    ctx.strokeRect(x - 19, y - 19, 38, 38);
  }
  if (!hit && prefersMoreContrast()) {
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 2.5;
    ctx.strokeRect(x - 21, y - 21, 42, 42);
  }
}

/** How a tower still standing can be hit from another: 1 by any fall that way, 2 only by the long one with the lean, 0 not at all. */
function reachOf(B: BdBlock, k: number, q: number, plain: boolean, lean: boolean): 0 | 1 | 2 {
  const p = B.towers[k]!;
  const t = B.towers[q]!;
  const u = bdDir(t.x - p.x, t.y - p.y);
  if (plain && !p.steel && bdHits(p, u, p.h, t)) return 1;
  return lean && bdHits(p, u, bdReach(p.h), t) ? 2 : 0;
}

/** On the ground round a tower that can fall: a pool of light as far as it falls, and with a lean the long fall's line beyond it. */
function drawReach(ctx: CanvasRenderingContext2D, t: BdTower, lean: boolean): void {
  const plain = t.h + 13;
  const far = bdReach(t.h) + 13;
  if (!t.steel || !lean) {
    const g = ctx.createRadialGradient(t.x, t.y, 30, t.x, t.y, plain);
    g.addColorStop(0, "rgba(255,206,130,0.05)");
    g.addColorStop(0.85, "rgba(255,206,130,0.12)");
    g.addColorStop(1, "rgba(255,206,130,0.2)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(t.x, t.y, plain, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = "rgba(255,224,170,0.6)";
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
  if (!lean) return;
  ctx.strokeStyle = "rgba(255,224,170,0.55)";
  ctx.lineWidth = 1.5;
  ctx.setLineDash([4, 9]);
  ctx.beginPath();
  ctx.arc(t.x, t.y, far, 0, TAU);
  ctx.stroke();
  ctx.setLineDash([]);
}

/** On the roof of a tower that can be hit now: a whole gold square, or a broken one where only the long fall gets there. */
function drawTarget(ctx: CanvasRenderingContext2D, t: BdTower, how: 1 | 2, tick: number): void {
  const [x, y] = project([t.x, t.y, t.h]);
  const w = (BD_HALF * BD_CAM) / (BD_CAM - t.h) + 5;
  const beat = arcadeReducedEffects() ? 1 : 0.8 + 0.2 * Math.sin(tick * 0.16);
  actionGlow(ctx, x, y, 44, "#ffb52e", (how === 1 ? 0.6 : 0.34) * beat);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  for (const [lw, c] of [[7, rgba(SHADE, 0.9)], [3.6, rgba(how === 1 ? "#ffcf3e" : "#fff0c4", beat)]] as const) {
    ctx.strokeStyle = c;
    ctx.lineWidth = lw;
    if (how === 1) ctx.strokeRect(x - w, y - w, 2 * w, 2 * w);
    else {
      ctx.beginPath();
      for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const) {
        ctx.moveTo(x + a * w, y + b * (w - 9));
        ctx.lineTo(x + a * w, y + b * w);
        ctx.lineTo(x + a * (w - 9), y + b * w);
      }
      ctx.stroke();
    }
  }
}

/** Why a chain has just died, and where, or null: a ring that ran out, or a fall that met nothing. */
function chainDied(s: BringdownState, B: BdBlock): { x: number; y: number; why: string; age: number } | null {
  if (s.wait || s.chain || s.towers.some((t) => t.st === BD_ROCK || t.st === BD_FALL)) return null;
  const p = lastPop(s, BD_POP.settle, BD_POP.land);
  if (!p) return null;
  const t = B.towers[p.z]!;
  const late = p.k === BD_POP.settle;
  return { x: late ? t.x : p.x, y: late ? t.y : p.y, why: late ? "Too late" : "Hit nothing", age: s.tick - p.t };
}

/** A few plain words over the street, kept inside the screen. */
function tag(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, size: number, colour: string, k: number): void {
  if (k <= 0) return;
  const half = text.length * size * 0.32;
  ctx.save();
  ctx.globalAlpha *= k;
  lightText(ctx, text, Math.max(half + 6, Math.min(BD_W - half - 6, x)), Math.max(84, Math.min(BD_H - 24, y)), size, colour);
  ctx.restore();
}

/** A rocking tower's time left, as a ring round its foot, and the way it leans now. */
function drawRocking(ctx: CanvasRenderingContext2D, t: BdTower, left: number, a: number, steel: boolean): void {
  const late = left < 0.28;
  softTint(ctx, t.x, t.y, 78, SHADE, 0.6);
  actionGlow(ctx, t.x, t.y, 70, "#ffb52e", 0.34);
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.arc(t.x, t.y, 45, -Math.PI / 2, -Math.PI / 2 + TAU * clamp01(left));
  for (const [w, k] of [[8.4, rgba(SHADE, 0.9)], [4, late ? "#ff6a3c" : "#ffcf3e"], [1.4, "#fff6d4"]] as const) {
    ctx.strokeStyle = k;
    ctx.lineWidth = w;
    ctx.stroke();
  }
  /* Where a fall with the lean reaches: dashes along the way it leans now to an arc on the ground, the plain fall's part fainter. */
  const plain = t.h + 13;
  const far = bdReach(t.h) + 13;
  ctx.lineCap = "round";
  for (const [w, k, faint] of [[6, rgba(SHADE, 0.75), rgba(SHADE, 0.45)], [2.6, "#ffcf3e", rgba("#ffe9b0", 0.75)]] as const) {
    ctx.lineWidth = w;
    ctx.strokeStyle = faint;
    ctx.beginPath();
    for (let r = 78; r < far - 8; r += 13) {
      if (r > plain) break;
      ctx.moveTo(t.x + Math.cos(a) * r, t.y + Math.sin(a) * r);
      ctx.lineTo(t.x + Math.cos(a) * (r + 5), t.y + Math.sin(a) * (r + 5));
    }
    ctx.stroke();
    ctx.strokeStyle = k;
    ctx.beginPath();
    for (let r = Math.max(78, plain); r < far - 6; r += 11) {
      ctx.moveTo(t.x + Math.cos(a) * r, t.y + Math.sin(a) * r);
      ctx.lineTo(t.x + Math.cos(a) * (r + 5), t.y + Math.sin(a) * (r + 5));
    }
    ctx.moveTo(t.x + Math.cos(a - 0.13) * far, t.y + Math.sin(a - 0.13) * far);
    ctx.arc(t.x, t.y, far, a - 0.13, a + 0.13);
    ctx.stroke();
  }
  const at = (r: number, d = 0): [number, number] => [t.x + Math.cos(a + d) * r, t.y + Math.sin(a + d) * r];
  const tip = at(76);
  const head = (d: number): [number, number] => [tip[0] + Math.cos(a + d) * 13, tip[1] + Math.sin(a + d) * 13];
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  for (const [w, col] of [[8, rgba(SHADE, 0.92)], [3.6, steel ? "#bfe2ff" : "#ffffff"]] as const) {
    ctx.strokeStyle = col;
    ctx.lineWidth = w;
    ctx.beginPath();
    ctx.moveTo(...at(54));
    ctx.lineTo(...tip);
    ctx.moveTo(...head(2.45));
    ctx.lineTo(...tip);
    ctx.lineTo(...head(-2.45));
    ctx.stroke();
  }
}

/** The dusk going out at a loss, `t` seconds in. */
function lossDark(ctx: CanvasRenderingContext2D, v: { left: number; right: number; top: number; bottom: number }, t: number): void {
  ctx.save();
  ctx.globalCompositeOperation = "multiply";
  ctx.fillStyle = `rgba(58,120,132,${0.82 * ramp(0, 1.1, t)})`;
  ctx.fillRect(v.left, v.top, v.right - v.left, v.bottom - v.top);
  ctx.restore();
}

/** The newest thing of these kinds to have happened. */
function lastPop(s: BringdownState, ...kinds: number[]): BringdownState["pops"][number] | null {
  for (let i = s.pops.length - 1; i >= 0; i--) if (kinds.includes(s.pops[i]!.k)) return s.pops[i]!;
  return null;
}

/* ---- The top row ---- */

function charge(ctx: CanvasRenderingContext2D, x: number, y: number, z: number, on: boolean): void {
  const q = z / 16;
  ctx.save();
  ctx.translate(x, y + 1);
  ctx.scale(q, q);
  ctx.fillStyle = on ? "#ff7a2a" : "#2f5f66";
  ctx.beginPath();
  ctx.roundRect(-6, -5, 12, 13, 3);
  ctx.fill();
  if (on) {
    ctx.fillStyle = "rgba(255,240,200,0.55)";
    ctx.fillRect(-4, -3, 2, 9);
  }
  ctx.strokeStyle = on ? "#ffe0a0" : "#7fa8ac";
  ctx.lineWidth = 1.7;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(0, -5);
  ctx.quadraticCurveTo(1, -10, 6, -9);
  ctx.stroke();
  ctx.restore();
}

function drawHud(ctx: CanvasRenderingContext2D, s: BringdownState, size: CanvasSize, over: boolean): void {
  const all = BRINGDOWN_LEVELS[s.level].charges;
  noteHud({ label: "Charges", value: String(s.charges) });
  noteHud({ label: "Block", value: `${Math.min(BD_BLOCKS, s.block + 1)} of ${BD_BLOCKS}` });
  noteHud({ label: "Chain", value: String(s.chain), main: true });
  if (!hudInWorld()) return;
  for (let i = 0; i < all; i++) {
    const at = livesSlot(i, { size: 16, gap: 5 });
    charge(ctx, at.x, at.y, at.size, i < s.charges);
  }
  const y = livesSlot(0, { size: 16 }).y;
  const done = over && bringdownWon(s) ? BD_BLOCKS : s.wait && s.towers.every((t) => t.st === BD_DOWN) ? s.block + 1 : s.block;
  lampRow(ctx, size.width - 12, y, done, BD_BLOCKS, PEACH, 90, 13);
  if (s.chain > 1 && !over) {
    const p = lastPop(s, BD_POP.topple, BD_POP.far);
    const age = p ? s.tick - p.t : 99;
    // Bigger and hotter as it goes on.
    const big = 20 + Math.min(16, s.chain * 1.7);
    lightText(ctx, `Chain ${s.chain}`, size.width / 2, y + 24 + big * 0.2, big + (reducedMotion() ? 0 : 9 * (1 - ramp(0, 12, age))), s.chain >= 8 ? "#ffa53a" : s.chain >= 5 ? "#ffc23a" : GOLD);
  }
}

/** The standing tower a resting finger is on, by the sim's own measure, or -1. */
function pressed(s: BringdownState, B: BdBlock): number {
  let best = -1;
  let bestD = BD_PICK_UP;
  B.towers.forEach((t, k) => {
    const d = s.towers[k]!.st === BD_UP ? bringdownOff(t, s.fx, s.fy) : BD_PICK_UP;
    if (d < bestD) {
      bestD = d;
      best = k;
    }
  });
  return best;
}
/** The block on screen at a tick a pop still remembers. */
const blockAt = (s: BringdownState, t: number): number => s.block - s.pops.filter((p) => p.k === BD_POP.block && p.t > t).length;

/* ---- The frame ---- */

export interface BringdownEnd {
  result: "win" | "loss";
  /** Seconds since the finish began; its last frame holds. */
  t: number;
  still: boolean;
}

export function drawBringdownWorld(ctx: CanvasRenderingContext2D, s: BringdownState, v: BringdownView, scale: number, end: BringdownEnd | null): void {
  const B = bringdownBlock(s);
  const lv = BRINGDOWN_LEVELS[s.level];
  const lost = end?.result === "loss";
  const won = end?.result === "win";
  const calm = reducedMotion();
  /* A hit knocks the street and a landing shakes it, a long tower's most. */
  let shake = 0;
  for (const p of s.pops) {
    const age = s.tick - p.t;
    if (p.k === BD_POP.land && age < 15) shake = Math.max(shake, (0.8 + 0.8 * clamp01(((s.towers[p.z]?.len ?? 100) - 90) / 90)) * (1 - age / 15));
    else if (p.k === BD_POP.hit && age < 7) shake = Math.max(shake, 0.6 * (1 - age / 7));
  }
  ctx.save();
  if (shake > 0 && !calm && !end) ctx.translate((actionHash(s.tick, 1) - 0.5) * 3.4 * shake, (actionHash(s.tick, 2) - 0.5) * 3.4 * shake);
  drawCity(ctx, v);

  /* A new block rises out of the street; the old one sinks into the dark as the next is on its way. */
  const born = lastPop(s, BD_POP.block);
  const rise = end || calm ? 1 : ramp(0, 26, born ? s.tick - born.t : s.tick + 8);
  const away = !end && s.wait && s.block + 1 < BD_BLOCKS ? 1 - ramp(0, 20, s.wait) : 0;

  const tick = end ? s.tick + Math.floor(end.t * 60) : s.tick;
  const ages = (t: BdStanding) => (t.st === BD_DOWN ? tick - t.at : 0);
  B.towers.forEach((t, k) => {
    const o = s.towers[k]!;
    if (o.st === BD_DOWN) drawFallen(ctx, t, o, styleOf(t, s.block, k), s.block * 31 + k, ages(o), end?.still ?? false);
  });
  B.homes.forEach((h, i) => drawHome(ctx, h.x, h.y, Boolean(s.homesHit[i]), tick));

  // Those farther out first: a tower nearer the middle leans over them.
  const order = B.towers.map((t, k) => ({ t, k, d: (t.x - BD_MID_X) ** 2 + (t.y - BD_MID_Y) ** 2 })).filter(({ k }) => s.towers[k]!.st !== BD_DOWN).sort((a, b) => b.d - a.d);
  for (const { t, k } of order) if (s.towers[k]!.st !== BD_FALL) shadow(ctx, t.x, t.y, t.h * rise);
  /* What can be hit now: from each rocking tower, or from the one a finger rests on before its charge. */
  const live = s.towers.some((t) => t.st === BD_ROCK || t.st === BD_FALL);
  const from: { k: number; lean: boolean }[] = [];
  if (!end && !s.wait) {
    s.towers.forEach((o, k) => {
      if (o.st === BD_ROCK && s.towers.some((e, j) => j !== k && e.st !== BD_DOWN)) from.push({ k, lean: true });
    });
    const held = !live && s.grab === 1 && s.charges > 0 ? pressed(s, B) : -1;
    if (held >= 0) from.push({ k: held, lean: false });
  }
  for (const f of from) drawReach(ctx, B.towers[f.k]!, f.lean);

  const moving: (() => void)[] = [];
  for (const { t, k } of order) {
    const o = s.towers[k]!;
    const style = styleOf(t, s.block, k);
    const neon = neonOf(t, s.block, k);
    if (o.st === BD_FALL) {
      const f = clamp01((s.tick - o.at) / BD_FALL_TICKS);
      const phi = (Math.PI / 2) * f * f;
      const h = t.h + (o.len - t.h) * ramp(0, 14, s.tick - o.at);
      const p: Pose = { x: t.x, y: t.y, ux: o.ux / 16384, uy: o.uy / 16384, phi };
      moving.push(() => {
        paintTower(ctx, p, h, style, GOLD, 1, 6);
        const tip = project(place(p, 0, 0, h));
        lit(ctx, () => {
          if (arcadeReducedEffects()) return;
          // Glass and sparks streaming off it as it comes over.
          for (let q = 0; q < 9; q++) {
            const u = 0.3 + 0.7 * actionHash(o.at + q, 1);
            const m = project(place(p, (actionHash(q, 5) - 0.5) * 26, (actionHash(q, 6) - 0.5) * 26, h * u));
            const len = (6 + 30 * u) * f;
            neonLine(ctx, [m, [m[0] - p.ux * len, m[1] - p.uy * len]], 0.7, "#ffcf8a", 0.55 * Math.min(1, f * 2));
          }
          actionGlow(ctx, tip[0], tip[1], 60, FIRE, 0.4);
        });
      });
    } else if (o.st === BD_ROCK) {
      const a = (bringdownLean(s.level, k, o, s.tick) / 65536) * TAU;
      // Struck: it goes over too far, comes back and finds its swing.
      const hit = s.tick - o.at;
      const settle = end ? 0.4 : calm ? 1 : Math.min(1, hit / 4) * (1 + 0.75 * Math.exp(-hit / 7) * Math.cos(hit * 0.42));
      paintTower(ctx, { x: t.x, y: t.y, ux: Math.cos(a), uy: Math.sin(a), phi: LEAN * settle }, t.h, style, "#ffc24a", 1, 7);
    } else if (rise < 1) paintTower(ctx, { x: t.x, y: t.y, ux: 1, uy: 0, phi: 0 }, Math.max(2, t.h * rise), style, neon, 0, 5);
    else standing(ctx, `${s.level}/${s.seed}/${s.block}`, t, s.block, k, scale);
  }
  for (const { t, k } of order) {
    if (s.towers[k]!.st !== BD_UP) continue;
    const how = from.reduce<0 | 1 | 2>((best, f) => {
      const h = f.k === k ? 0 : reachOf(B, f.k, k, true, f.lean);
      return best === 1 || h === 0 ? best : h;
    }, 0);
    if (how) drawTarget(ctx, t, how, s.tick);
    // A swipe that came early waits on this one.
    if (!end && s.kind?.k === k) {
      const [x, y] = project([t.x, t.y, t.h]);
      lightRing(ctx, x, y, 30, 3, "#ffffff", 0.95);
    }
  }
  for (const draw of moving) draw();
  if (!end)
    for (const { t, k } of order) {
      const o = s.towers[k]!;
      if (o.st !== BD_ROCK) continue;
      const last = s.towers.every((e, j) => j === k || e.st === BD_DOWN);
      drawRocking(ctx, t, last ? 1 : 1 - (s.tick - o.at) / lv.rock, (bringdownLean(s.level, k, o, s.tick) / 65536) * TAU, t.steel === 1);
    }

  /* Charges, landings and knocks. */
  for (const p of s.pops) {
    const age = tick - p.t;
    const seed = p.t * 13 + p.k;
    if (p.k === BD_POP.charge) blast(ctx, seed, p.x, p.y, 34, age / 34);
    else if (p.k === BD_POP.topple || p.k === BD_POP.far) {
      blast(ctx, seed, p.x, p.y, 27, age / 40);
      if (p.k === BD_POP.far && age < 26) lit(ctx, () => lightRing(ctx, p.x, p.y, 24 + age * 3.2, 2, GOLD, 1 - age / 26));
    } else if (p.k === BD_POP.land) blast(ctx, seed, p.x, p.y, 34, age / 50);
    else if (p.k === BD_POP.hit && age < 22) {
      // The knock itself: a white flash for a moment, then the fire and a ring of dust.
      softTint(ctx, p.x, p.y, 54, "#ffffff", 0.95 * (1 - age / 5));
      lightRing(ctx, p.x, p.y, 22 + age * 2, 3, "#ffe0b8", 0.85 * (1 - age / 22));
      blast(ctx, seed, p.x, p.y, 19, age / 24);
    } else if (p.k === BD_POP.clang && age < 16) {
      lit(ctx, () => {
        actionGlow(ctx, p.x, p.y, 40, "#ffffff", 0.8 * (1 - age / 16));
        sparkBurst(ctx, seed, p.x, p.y, 18, 70, "#eaf6ff", age / 16, 1.6);
      });
    } else if (p.k === BD_POP.no && age < 14) lit(ctx, () => lightRing(ctx, p.x, p.y, 30, 2, "#ff4a5a", 1 - age / 14));
    else if (p.k === BD_POP.home && age < 40) {
      blast(ctx, seed, p.x, p.y, 26, age / 40);
      lit(ctx, () => lightRing(ctx, p.x, p.y, 26 + age * 1.6, 2, "#ff2f4a", 1 - age / 40));
      if (!end) tag(ctx, "Home hit", p.x, p.y - 40 - age * 0.3, 20, "#ff9aa6", 1 - ramp(28, 40, age));
    } else if (p.k === BD_POP.clear && p.z === 1 && age < 50 && !end) {
      lit(ctx, () => {
        lightRing(ctx, p.x, p.y, 20 + 420 * (1 - (1 - age / 50) ** 2), 2.4, GOLD, 1 - age / 50);
        sparkBurst(ctx, seed, p.x, p.y, 46, 330, "#ffe0a0", age / 50, 1.8);
      });
    }
  }
  if (!end) {
    /* The count goes up off each tower as it goes, and a dead chain says why. */
    const died = chainDied(s, B);
    for (const p of s.pops) {
      const age = s.tick - p.t;
      if ((p.k === BD_POP.topple || p.k === BD_POP.far) && p.z > 1 && age < 40 && s.block === blockAt(s, p.t))
        tag(ctx, String(p.z), p.x, p.y - 34 - (calm ? 0 : age * 0.7), 20 + Math.min(16, p.z * 1.6), p.k === BD_POP.far ? "#fff0c4" : GOLD, 1 - ramp(26, 40, age));
      else if (p.k === BD_POP.clang && age < 44 && !died) tag(ctx, "Steel: swipe with its lean", p.x, p.y - 60, 17, "#e6f4ff", 1 - ramp(32, 44, age));
    }
    if (died && died.age < 88 && s.towers.some((t) => t.st === BD_UP)) tag(ctx, died.why, died.x, died.y - 44, 30 + (calm ? 0 : 6 * (1 - ramp(0, 10, died.age))), "#ffb09a", ramp(0, 5, died.age) * (1 - ramp(74, 88, died.age)));
  }
  ctx.restore();

  if (away > 0 || (rise < 1 && !end)) {
    ctx.fillStyle = `rgba(8,44,50,${Math.max(away * 0.85, 0.6 * (1 - rise))})`;
    ctx.fillRect(v.left, v.top, v.right - v.left, v.bottom - v.top);
  }

  if (won) {
    /* The last block's fires flare up one after another along the chain, and the light goes out over the city. */
    const t = end.t;
    const sun = ramp(0.1, 1.3, t);
    ctx.save();
    ctx.globalCompositeOperation = "multiply";
    ctx.globalAlpha = 0.7 * sun;
    ctx.fillStyle = "#ffc9a0";
    ctx.fillRect(v.left, v.top, v.right - v.left, v.bottom - v.top);
    ctx.restore();
    lit(ctx, () => {
      const x0 = v.left - 40;
      const y0 = v.bottom + 40;
      for (let q = 0; q < 7; q++) {
        const a0 = -0.22 - q * 0.21 + 0.03 * Math.sin(t * 0.9 + q);
        // Three shafts one inside another: a beam with soft sides.
        for (const half of [0.085, 0.055, 0.028]) {
          const g = ctx.createRadialGradient(x0, y0, 0, x0, y0, 980);
          g.addColorStop(0, rgba("#ffb070", 0.17 * sun));
          g.addColorStop(1, rgba("#ff8a50", 0));
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.moveTo(x0, y0);
          ctx.lineTo(x0 + Math.cos(a0 - half) * 980, y0 + Math.sin(a0 - half) * 980);
          ctx.lineTo(x0 + Math.cos(a0 + half) * 980, y0 + Math.sin(a0 + half) * 980);
          ctx.fill();
        }
      }
    });
    const spots = B.towers.map((q, k) => ({ q, o: s.towers[k]! })).sort((a, b) => a.o.at - b.o.at);
    spots.forEach(({ q, o }, k) => {
      const from = 0.1 + (k / spots.length) * 1.3;
      const mx = q.x + (o.ux / 16384) * o.len * 0.6;
      const my = q.y + (o.uy / 16384) * o.len * 0.6;
      if (!end.still) blast(ctx, k + 5, mx, my, 34, (t - from) / 0.9);
      actionGlow(ctx, mx, my, 70, FIRE, 0.42 * ramp(from, from + 0.4, t));
    });
    lit(ctx, () => {
      const k = ramp(0.2, 1.2, t);
      actionGlow(ctx, BD_MID_X, BD_MID_Y, 420, "#ffb24a", 0.42 * k);
      for (const [from, w] of [[1.2, 3], [1.5, 1.8]] as const) {
        const q = clamp01((t - from) / 1.4);
        if (q > 0 && q < 1) lightRing(ctx, BD_MID_X, BD_MID_Y, 30 + 440 * (1 - (1 - q) ** 2), w, GOLD, 1 - q);
      }
      sparkBurst(ctx, 71, BD_MID_X, BD_MID_Y, 110, 430, "#ffe0a0", clamp01((t - 1.2) / 1.7), 1.9);
    });
  }
  if (lost) {
    /* The chain has died: smoke rolls over the block and what still stands goes dark. */
    const k = ramp(0, 1.1, end.t);
    lossDark(ctx, v, end.t);
    for (let q = 0; q < 12; q++) {
      const sm = actionImage(q % 2 ? "bringdown/smoke1" : "bringdown/smoke0");
      if (!sm) break;
      const x = actionHash(q, 81) * BD_W + (end.still ? 10 : end.t * 7) * (actionHash(q, 82) - 0.3);
      actionSprite(ctx, sm, x, 60 + actionHash(q, 83) * 600, 190 + 120 * actionHash(q, 84), actionHash(q, 85) * TAU + end.t * 0.05, 0.17 * ramp(q * 0.05, 0.9 + q * 0.05, end.t));
    }
    /* The last two fires, where the chain stopped: they flare once more and burn low. */
    const last = B.towers.map((q, i) => ({ q, o: s.towers[i]! })).filter(({ o }) => o.st === BD_DOWN).sort((a, b) => b.o.at - a.o.at).slice(0, 2);
    last.forEach(({ q, o }, i) => {
      const x = q.x + (o.ux / 16384) * o.len * 0.7;
      const y = q.y + (o.uy / 16384) * o.len * 0.7;
      const img = actionImage(`bringdown/fire${i as 0 | 1}`);
      const low = 1 - 0.45 * ramp(1, 2.6, end.t);
      actionGlow(ctx, x, y, 66, FIRE, 0.55 * low);
      if (img) actionSprite(ctx, img, x, y, 62 * low, i * 1.7 + (end.still ? 0 : 0.1 * Math.sin(end.t * 5 + i)), 0.95 * low);
      if (!end.still) blast(ctx, 9 + i, x, y, 24, (end.t - 0.25 - i * 0.5) / 1.1);
    });
    ctx.fillStyle = `rgba(4,32,38,${0.18 * k})`;
    ctx.fillRect(v.left, v.top, v.right - v.left, v.bottom - v.top);
  }
}

/** A whole frame at the canvas's own size: the city and the top row. */
export function drawBringdown(ctx: CanvasRenderingContext2D, s: BringdownState, size: CanvasSize, end: BringdownEnd | null = null, hud = true): void {
  const v = bringdownFit(size.width, size.height);
  const m = typeof ctx.getTransform === "function" ? ctx.getTransform() : null;
  const scale = Math.min(3, Math.max(1, (m ? Math.hypot(m.a, m.b) : 1) * v.k));
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, size.width, size.height);
  ctx.clip();
  ctx.translate(v.ox, v.oy);
  ctx.scale(v.k, v.k);
  drawBringdownWorld(ctx, s, v, scale, end);
  ctx.restore();
  const g = ctx.createLinearGradient(0, 0, 0, 64);
  g.addColorStop(0, "rgba(6,40,46,0.94)");
  g.addColorStop(0.5, "rgba(6,40,46,0.72)");
  g.addColorStop(1, "rgba(6,40,46,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size.width, 64);
  if (hud) drawHud(ctx, s, size, Boolean(end));
}

/** The dusk city running on past the play area to the screen's edges, at the play area's own scale (`area`, CSS px). */
export function bringdownScene(ctx: CanvasRenderingContext2D, view: ArenaSceneView, area: { width: number; height: number }, light: { result: "win" | "loss"; t: number } | null = null): void {
  const f = bringdownFit(area.width, area.height);
  ctx.save();
  ctx.scale(1 / view.scale, 1 / view.scale);
  ctx.translate(f.ox, f.oy);
  ctx.scale(f.k, f.k);
  const at = (v: number, o: number) => (v * view.scale - o) / f.k;
  const v = { ...f, left: at(view.left, f.ox), right: at(view.right, f.ox), top: at(view.top, f.oy), bottom: at(view.bottom, f.oy) };
  drawCity(ctx, v);
  if (light?.result === "loss") lossDark(ctx, v, light.t);
  ctx.restore();
}

export function bringdownArtGame(game: ArcadeGame<BringdownState, ArcadeInputEvent | null>): ArcadeGame<BringdownState, ArcadeInputEvent | null> {
  return { ...game, draw: (ctx, s, size) => drawBringdown(ctx, s, size) };
}

/** A fixed still: a proved run part way through, for the intro card and the pictures. */
export function bringdownStill(seed: number, level: BringdownState["level"], events: readonly ArcadeInputEvent[], ticks: number): BringdownState {
  let s = bringdownInit(seed, level);
  let i = 0;
  while (s.tick < ticks && !s.ended) {
    const e = events[i];
    if (e && e.t === s.tick + 1) {
      s = bringdownStep(s, e);
      i++;
    } else s = bringdownStep(s, null);
  }
  return s;
}

/** The reveal's picture: the last block as the run left it, without the top bar. */
export const bringdownRevealArt = {
  draw: (ctx: CanvasRenderingContext2D, state: BringdownState, size: CanvasSize) => drawBringdown(ctx, state, size, null, false),
};

/** Bring It Down's effects entry: the world draws its own light, so only a home hit counts here, as the miss. */
export const BRINGDOWN_FX: ArcadeFxSpec<BringdownState> = {
  game: "bringdown",
  world: "realworld",
  width: BD_W,
  height: BD_H,
  shake: false,
  edgeGlow: false,
  events: [],
  misses: [{ count: (s) => s.homes }],
};
