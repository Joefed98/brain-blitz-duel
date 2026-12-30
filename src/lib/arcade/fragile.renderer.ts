/**
 * Fragile's picture (fragileRev 1, 27 Dec 2026; display only; the signed new-games stage 2c picture in Joe's ice setting): a pale hall
 * of frosted glass, the ice spikes, the gold ring on its rail and the box are baked pictures (public/action/fragile/, models in
 * docs/design/new-games-f-dec27/blender/fragile_art.py); the globes, their light and everything that moves are drawn here from
 * the sim's state, the globes at exactly the size they collide at. On a pale ground added light is lost, so what glows here is a
 * tint laid over it (softTint), and every globe has a deep edge and a shadow behind it.
 *
 * 30 Dec 2026: the hall sits back (its detail softened, its round snowflakes all but gone, deeper blue down the middle where
 * play is) so the globes, the ring and the floor are what the eye finds; a globe near the floor pulses and marks where it will
 * land; the finger shows its press and its flick; the ring's rail shows where the ring is going while a gold globe is up.
 */
import { noteHud, hudInWorld } from "@/lib/arcade/hudPlacement";
import { arcadeReducedEffects } from "@/lib/fx/lowEnd";
import { livesOnCanvas, livesSlot } from "@/lib/gameFrame/placement";
import { prefersMoreContrast } from "@/lib/motion";
import type { RoundOutcome } from "@/lib/roundEnd/types";
import { actionCanvas, actionGlow, actionHash, actionImage, clamp01, ramp, type ActionArtName } from "./actionArt";
import {
  FR_FLOOR_Y, FR_FP, FR_H, FR_JUGGLE_OF, FR_KEEP_TICKS, FR_LOAD_TICKS, FR_MOUTH_Y, FR_POP, FR_RACK_X, FR_RACK_Y, FR_RING_Y, FR_SHIELDS, FR_W, FRAGILE_LEVELS, fragileFull, fragileInit, fragileRingX, fragileStep, fragileWon,
  type FragileFlyer, type FragileGlobe, type FragileState,
} from "./fragile";
import type { ArenaSceneView } from "./arenaScene.renderer";
import { deviceLayer } from "./cache.renderer";
import type { ArcadeGame, ArcadeInputEvent, CanvasSize } from "./engine";
import { boltPath, lampRow, lightRing, lightText, lightTrail, lit, neonLine, rgba, softTint, sparkBurst, type Pt } from "./lightKit.renderer";

export const FRAGILE_BG = "#b4d2e4";
/** The four lights a globe can hold, and gold for a full one. */
export const FRAGILE_HUES = ["#0a86d8", "#7436e8", "#dc1f8a", "#0a9a58"] as const;
const GOLD = "#ff9f0a";
const FULL_GLASS = "#a85a00";
const SHIELD = "#c4efff";
const RED = "#f0163c";
/** The deep blue of thick ice: edges, shadows and the cold of a loss. */
const DEEP = "#0a3a62";
const TAU = Math.PI * 2;
/** The hall picture's place in the world. */
const HALL = { x: -55, y: -30, w: 500, h: 900 } as const;

export const FRAGILE_FINISH_MS = { win: 3200, loss: 3000 } as const;

export function fragileOutcome(s: Readonly<FragileState>): RoundOutcome {
  return fragileWon(s) ? { result: "win" } : { result: "loss", cause: s.smashed >= FR_SHIELDS ? "broken" : "clock" };
}

export interface FragileView {
  k: number;
  ox: number;
  oy: number;
  left: number;
  top: number;
  right: number;
  bottom: number;
}
/** The world at its largest even scale in the play area, from its top; spare height goes to the machine under the floor. */
export function fragileFit(w: number, h: number): FragileView {
  const k = Math.min(w / FR_W, h / FR_H) || 1;
  const ox = (w - FR_W * k) / 2;
  const oy = Math.max(0, Math.min(32, (h - FR_H * k) * 0.42));
  return { k, ox, oy, left: -ox / k, top: -oy / k, right: (w - ox) / k, bottom: (h - oy) / k };
}

function picture(ctx: CanvasRenderingContext2D, name: ActionArtName, x: number, y: number, w: number, h: number): boolean {
  const img = actionImage(name);
  if (!img) return false;
  ctx.drawImage(img, x, y, w, h);
  return true;
}

/** The hall's round snowflakes (world px): as big as a globe, so they are the part that has to sit back most. */
const FLAKES = [[110, 194], [281, 56], [281, 337], [110, 477]] as const;
let quiet: { from: HTMLImageElement; at: number; canvas: HTMLCanvasElement } | null = null;
/** The hall as play wants it, painted once: its detail softened into a blurred copy of itself and the middle deeper. */
function quietHall(img: HTMLImageElement): HTMLImageElement | HTMLCanvasElement {
  if (quiet?.from === img && quiet.at === img.width) return quiet.canvas;
  const N = 2;
  const made = actionCanvas(HALL.w * N, HALL.h * N);
  const small = actionCanvas(HALL.w / 14, HALL.h / 14);
  const patch = actionCanvas(HALL.w * N, HALL.h * N);
  if (!made || !small || !patch) return img;
  small.ctx.drawImage(img, 0, 0, small.canvas.width, small.canvas.height);
  const c = made.ctx;
  c.scale(N, N);
  c.imageSmoothingQuality = "high";
  c.drawImage(img, 0, 0, HALL.w, HALL.h);
  // The floor, its spikes and the stand stay as sharp as they were: the wall behind play is softened down to just above them.
  const wall = FR_FLOOR_Y - 14 - HALL.y;
  const m = patch.ctx;
  m.scale(N, N);
  const down = m.createLinearGradient(0, wall - 110, 0, wall);
  down.addColorStop(0, "rgba(0,0,0,0.42)");
  down.addColorStop(1, "rgba(0,0,0,0)");
  m.fillStyle = down;
  m.fillRect(0, 0, HALL.w, wall);
  for (const [x, y] of FLAKES) {
    const g = m.createRadialGradient(x - HALL.x, y - HALL.y, 30, x - HALL.x, y - HALL.y, 52);
    g.addColorStop(0, "rgba(0,0,0,0.86)");
    g.addColorStop(1, "rgba(0,0,0,0)");
    m.fillStyle = g;
    m.fillRect(x - HALL.x - 54, y - HALL.y - 54, 108, 108);
  }
  m.globalCompositeOperation = "source-in";
  m.drawImage(small.canvas, 0, 0, HALL.w, HALL.h);
  c.drawImage(patch.canvas, 0, 0, HALL.w, HALL.h);
  // The deeper middle, gone before the floor; the hall's sides keep their pale frost.
  const shade = actionCanvas(HALL.w, HALL.h);
  if (shade) {
    const d = shade.ctx;
    const across = d.createLinearGradient(0, 0, HALL.w, 0);
    for (const [at, a] of [[0, 0], [0.14, 0.08], [0.32, 0.8], [0.5, 1], [0.68, 0.8], [0.86, 0.08], [1, 0]] as const) across.addColorStop(at, rgba("#8ac6ea", a));
    d.fillStyle = across;
    d.fillRect(0, 0, HALL.w, HALL.h);
    d.globalCompositeOperation = "destination-in";
    const fade = d.createLinearGradient(0, wall - 150, 0, wall);
    fade.addColorStop(0, "rgba(0,0,0,1)");
    fade.addColorStop(1, "rgba(0,0,0,0)");
    d.fillStyle = fade;
    d.fillRect(0, 0, HALL.w, HALL.h);
    c.globalCompositeOperation = "multiply";
    c.drawImage(shade.canvas, 0, 0, HALL.w, HALL.h);
  }
  quiet = { from: img, at: img.width, canvas: made.canvas };
  return made.canvas;
}

/** The hall, tiled mirror-wise where the play area is wider than the picture. */
function drawHall(ctx: CanvasRenderingContext2D, v: FragileView): void {
  ctx.fillStyle = FRAGILE_BG;
  ctx.fillRect(v.left, v.top, v.right - v.left, v.bottom - v.top);
  const baked = actionImage("fragile/hall");
  const img = baked && quietHall(baked);
  if (!img) {
    // Until the picture is in: the floor and its spikes alone, where they collide.
    ctx.fillStyle = "#2f6f9c";
    ctx.fillRect(v.left, FR_FLOOR_Y + 10, v.right - v.left, v.bottom - FR_FLOOR_Y);
    ctx.fillStyle = "#0b4a80";
    for (let x = -57; x < 450; x += 19) {
      if (Math.abs(x - 195) < 46) continue;
      ctx.beginPath();
      ctx.moveTo(x - 4, FR_FLOOR_Y + 11);
      ctx.lineTo(x, FR_FLOOR_Y);
      ctx.lineTo(x + 4, FR_FLOOR_Y + 11);
      ctx.fill();
    }
    return;
  }
  const from = Math.floor((v.left - HALL.x) / HALL.w);
  const to = Math.floor((v.right - HALL.x - 0.01) / HALL.w);
  for (let q = from; q <= to; q++) {
    if (q % 2 === 0) ctx.drawImage(img, HALL.x + q * HALL.w, HALL.y, HALL.w, HALL.h);
    else {
      ctx.save();
      ctx.translate(HALL.x + (q + 1) * HALL.w, HALL.y);
      ctx.scale(-1, 1);
      ctx.drawImage(img, 0, 0, HALL.w, HALL.h);
      ctx.restore();
    }
  }
  // Below the play area the crates stand in the trough's blue shade, deeper towards the bottom: nothing down there competes with
  // the globes, and no slat makes a hard step where the play area's canvas ends (arcade-fill-check).
  if (v.bottom > FR_H) {
    const shade = ctx.createLinearGradient(0, FR_H - 6, 0, FR_H + 134);
    shade.addColorStop(0, "rgba(28,104,154,0)");
    shade.addColorStop(6 / 140, "rgba(28,104,154,0.62)");
    shade.addColorStop(0.3, "rgba(26,98,148,0.54)");
    shade.addColorStop(1, "rgba(18,78,124,0.8)");
    ctx.fillStyle = shade;
    ctx.fillRect(v.left, FR_H - 6, v.right - v.left, v.bottom - FR_H + 6);
  }
}

/** The rail across the hall, open where the ring is. */
function drawRail(ctx: CanvasRenderingContext2D, v: FragileView, rx: number, half: number): void {
  const img = actionImage("fragile/rail");
  const gapL = rx - half - 9;
  const gapR = rx + half + 9;
  if (!img) {
    ctx.fillStyle = "#e8f3fa";
    ctx.fillRect(v.left, FR_RING_Y - 10, gapL - v.left, 20);
    ctx.fillRect(gapR, FR_RING_Y - 10, v.right - gapR, 20);
    return;
  }
  const s = img.width / HALL.w;
  const strip = (a: number, b: number) => {
    const l = Math.max(a, HALL.x);
    const r = Math.min(b, HALL.x + HALL.w);
    if (r > l) ctx.drawImage(img, (l - HALL.x) * s, 0, (r - l) * s, img.height, l, 56, r - l, 44);
  };
  strip(v.left, gapL);
  strip(gapR, v.right);
}

/** The ring's back half (`front` false) or front half: what goes through it passes between the two. */
function drawRing(ctx: CanvasRenderingContext2D, rx: number, half: number, front: boolean): void {
  const img = actionImage(`fragile/ring${half as 64 | 54 | 48 | 44}`);
  const w = 2 * (half + 24);
  if (img) {
    const mid = img.height / 2;
    if (front) ctx.drawImage(img, 0, mid, img.width, mid, rx - w / 2, FR_RING_Y, w, 40);
    else ctx.drawImage(img, 0, 0, img.width, mid, rx - w / 2, FR_RING_Y - 40, w, 40);
    return;
  }
  ctx.beginPath();
  ctx.ellipse(rx, FR_RING_Y, half, half * 0.34, 0, front ? 0 : Math.PI, front ? Math.PI : TAU);
  ctx.strokeStyle = "#d08a18";
  ctx.lineWidth = 5;
  ctx.stroke();
}

/* ---- The globes ---- */

const shells = new Map<string, HTMLCanvasElement | null>();
/** The still part of a globe's glass, kept per colour and size: the dark rim, the window's shine and the edge of light. */
function shell(r: number, colour: string, heavy: boolean): HTMLCanvasElement | null {
  const key = `${r}|${colour}|${heavy ? 1 : 0}`;
  let c = shells.get(key);
  if (c === undefined) {
    const N = 3;
    const S = (r + 4) * 2;
    const made = actionCanvas(S * N, S * N);
    if (made) {
      const x = made.ctx;
      x.scale(N, N);
      x.translate(S / 2, S / 2);
      const rim = x.createRadialGradient(-r * 0.2, -r * 0.3, r * 0.2, 0, 0, r);
      rim.addColorStop(0, "rgba(255,255,255,0.10)");
      rim.addColorStop(0.66, "rgba(10,58,98,0.10)");
      rim.addColorStop(1, colour === FULL_GLASS ? "rgba(140,64,0,0.7)" : "rgba(6,34,66,0.85)");
      x.fillStyle = rim;
      x.beginPath();
      x.arc(0, 0, r, 0, TAU);
      x.fill();
      if (heavy) {
        // A heavy globe wears a riveted steel band.
        x.save();
        x.beginPath();
        x.arc(0, 0, r, 0, TAU);
        x.clip();
        const band = x.createLinearGradient(0, -7, 0, 7);
        band.addColorStop(0, "#eef3ff");
        band.addColorStop(0.3, "#9aa6cc");
        band.addColorStop(0.75, "#4b567e");
        band.addColorStop(1, "#1d2444");
        x.fillStyle = band;
        x.beginPath();
        x.moveTo(-r, -5);
        x.quadraticCurveTo(0, 3, r, -5);
        x.lineTo(r, 5);
        x.quadraticCurveTo(0, 13, -r, 5);
        x.fill();
        x.fillStyle = "#20284a";
        for (const [a, b] of [[-0.72, 1.2], [-0.38, 3.2], [0, 4], [0.38, 3.2], [0.72, 1.2]] as const) {
          x.beginPath();
          x.arc(a * r, b, 1.5, 0, TAU);
          x.fill();
        }
        x.restore();
      }
      // Thick dark glass at the edge, then its own colour, then a thread of light: plain on pale ice at any size.
      for (const [w, at, c] of [[2.6, 1.3, colour === FULL_GLASS ? "#5a2c00" : "#04243f"], [2.6, 3.6, colour === FULL_GLASS ? "#ffc53a" : colour], [0.9, 5.2, "rgba(255,255,255,0.7)"]] as const) {
        x.strokeStyle = c;
        x.lineWidth = w;
        x.beginPath();
        x.arc(0, 0, r - at, 0, TAU);
        x.stroke();
      }
      x.fillStyle = "rgba(255,255,255,0.88)";
      x.beginPath();
      x.ellipse(-r * 0.38, -r * 0.48, r * 0.3, r * 0.14, -0.7, 0, TAU);
      x.fill();
      x.strokeStyle = "rgba(255,255,255,0.7)";
      x.lineWidth = 1.8;
      x.lineCap = "round";
      x.beginPath();
      x.arc(0, 0, r * 0.83, 0.5, 1.25);
      x.stroke();
    }
    c = made?.canvas ?? null;
    shells.set(key, c);
  }
  return c;
}

interface GlobeLook {
  /** 0 empty … 1 full (gold). */
  f: number;
  gold: boolean;
  /** 0 … 1: how near a gold globe is to fading (it flickers). */
  fading: number;
  cracks: number;
  tick: number;
  seed: number;
  /** Its light, 0 … 1 (a finish turns it down). */
  light: number;
  /** 0 … 1: how much of its snowflake it has earned (juggled as one of the group); 1 is the mark. */
  mark?: number;
}

/** The juggle mark: a snowflake in the glass, an arm for every sixth of the second it takes, whole and bright once it is earned. */
function drawMark(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, k: number): void {
  const arms = Math.floor(k * 6 + 1e-6);
  if (!arms) return;
  const whole = k >= 1;
  const z = r * (whole ? 0.6 : 0.48);
  const thin = Math.min(1, r / 18);
  ctx.lineCap = "round";
  for (const [w, c] of [[whole ? 5 : 3.4, rgba("#062a4c", whole ? 0.9 : 0.45)], [whole ? 2.4 : 1.5, rgba("#ffffff", whole ? 1 : 0.75)]] as const) {
    ctx.strokeStyle = c;
    ctx.lineWidth = w * thin;
    ctx.beginPath();
    for (let q = 0; q < arms; q++) {
      const a = (q * Math.PI) / 3 - Math.PI / 2;
      const [ux, uy] = [Math.cos(a), Math.sin(a)];
      ctx.moveTo(x, y);
      ctx.lineTo(x + ux * z, y + uy * z);
      for (const e of [-1, 1]) {
        ctx.moveTo(x + ux * z * 0.56, y + uy * z * 0.56);
        ctx.lineTo(x + ux * z * 0.8 - uy * e * z * 0.26, y + uy * z * 0.8 + ux * e * z * 0.26);
      }
    }
    ctx.stroke();
  }
}

function drawGlobe(ctx: CanvasRenderingContext2D, x: number, y: number, g: FragileGlobe, o: GlobeLook): void {
  const R = g.r;
  const hue = FRAGILE_HUES[g.hue]!;
  const colour = o.gold ? GOLD : hue;
  const flick = o.fading > 0 && (o.tick >> 2) % 2 === 0 ? 1 - 0.65 * o.fading : 1;
  const k = o.light * flick;
  softTint(ctx, x + 5, y + 10, R * 1.75, DEEP, 0.6);
  softTint(ctx, x, y, R * (o.gold ? 3.1 : 1.7 + 1.1 * o.f), colour, (o.gold ? 0.85 : 0.2 + 0.42 * o.f) * k);
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, R, 0, TAU);
  ctx.clip();
  ctx.fillStyle = "rgba(226,243,252,0.72)";
  ctx.fillRect(x - R, y - R, 2 * R, 2 * R);
  if (o.f > 0.02) {
    // The light in the glass, a level surface that tilts and settles.
    const top = y + R - 2 * R * o.f;
    const tilt = o.gold ? 0 : Math.sin(o.tick * 0.16 + o.seed * 2.1) * 2.2;
    const body = ctx.createLinearGradient(0, top - 2, 0, y + R);
    body.addColorStop(0, rgba(o.gold ? "#ffd23c" : colour, (o.gold ? 1 : 0.95) * k));
    body.addColorStop(1, rgba(o.gold ? "#ff9a08" : colour, k));
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.moveTo(x - R, top - tilt);
    ctx.lineTo(x + R, top + tilt);
    ctx.lineTo(x + R, y + R);
    ctx.lineTo(x - R, y + R);
    ctx.fill();
    lit(ctx, () => {
      if (!o.gold) {
        ctx.strokeStyle = rgba("#ffffff", 0.75 * k);
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(x - R, top - tilt);
        ctx.lineTo(x + R, top + tilt);
        ctx.stroke();
      } else softTint(ctx, x, y - R * 0.1, R * 1.05, "#fffbe0", 0.95 * k);
      const bolts = arcadeReducedEffects() ? 1 : o.gold ? 5 : 1 + Math.floor(3 * o.f);
      const beat = o.tick >> 2;
      const sy = o.gold ? y : Math.min(y + R * 0.8, y + R * (1 - o.f));
      for (let q = 0; q < bolts; q++) {
        const a = actionHash(o.seed * 31 + beat, q) * TAU;
        const pts = boltPath(o.seed * 97 + beat * 13 + q, x + (actionHash(beat, q + 9) - 0.5) * 6, sy, x + Math.cos(a) * R, y + Math.sin(a) * R, 0.26, 3);
        neonLine(ctx, pts, o.gold ? 1.1 : 0.8, o.gold ? "#ffe08a" : hue, k * (o.gold ? 0.9 : 0.75));
      }
    });
  }
  ctx.restore();
  const s = shell(R, o.gold ? FULL_GLASS : hue, g.heavy === 1);
  if (s) ctx.drawImage(s, x - R - 4, y - R - 4, (R + 4) * 2, (R + 4) * 2);
  else {
    ctx.strokeStyle = colour;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(x, y, R - 0.8, 0, TAU);
    ctx.stroke();
  }
  if (o.gold && prefersMoreContrast()) {
    ctx.strokeStyle = "#062a4c";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x, y, R - 1.5, 0, TAU);
    ctx.stroke();
  }
  if (o.cracks > 0) {
    // One more knock breaks it, so a first crack is plain against any fill: a black star edged in white from the knock right
    // across the glass, a piece gone from its edge, and a red rim that beats.
    const cx = x + R * 0.34;
    const cy = y - R * 0.3;
    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y, R, 0, TAU);
    ctx.clip();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    for (const [w, c] of [[4.4, "rgba(255,255,255,0.95)"], [1.9, "#1a0410"]] as const) {
      ctx.strokeStyle = c;
      ctx.lineWidth = w;
      for (let q = 0; q < 7; q++) {
        const a = 1 + q * 0.9 + actionHash(o.seed, q) * 0.4;
        ctx.beginPath();
        boltPath(o.seed * 7 + q, cx, cy, x + Math.cos(a) * R, y + Math.sin(a) * R, 0.26, 2).forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
        ctx.stroke();
      }
    }
    ctx.restore();
    const beat = arcadeReducedEffects() || prefersMoreContrast() ? 1 : 0.62 + 0.38 * Math.sin(o.tick * 0.22);
    ctx.strokeStyle = rgba(RED, beat);
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(x, y, R - 1.3, 0, TAU);
    ctx.stroke();
  }
  drawMark(ctx, x, y, R, o.mark ?? 0);
}

/** Pieces of glass thrown up off the spikes and falling back, `age` in ticks. */
function drawShards(ctx: CanvasRenderingContext2D, seed: number, x: number, y: number, colour: string, age: number, rest = false): void {
  const n = arcadeReducedEffects() ? 7 : 16;
  const t = age / 60;
  for (let k = 0; k < n; k++) {
    const h = (q: number) => actionHash(seed * 131 + k, q);
    const vx = (h(0) - 0.5) * 260;
    const vy = -90 - 210 * h(1);
    let px = x + vx * t;
    let py = y + vy * t + 420 * t * t;
    const land = FR_FLOOR_Y + 9 + h(5) * 6;
    let turn = h(2) * TAU + t * (h(3) - 0.5) * 16;
    if (py > land) {
      // It has come to rest: work back to when it landed.
      const b = vy;
      const tl = (-b + Math.sqrt(Math.max(0, b * b + 4 * 420 * (land - y)))) / 840;
      px = x + vx * tl;
      py = land;
      turn = h(2) * TAU + tl * (h(3) - 0.5) * 16;
    }
    const fade = rest ? 1 : 1 - ramp(50, 88, age);
    if (fade <= 0) return;
    const z = 3 + 6 * h(4);
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(turn);
    ctx.globalAlpha *= fade;
    ctx.fillStyle = rgba(colour, 0.78);
    ctx.strokeStyle = "rgba(255,255,255,0.95)";
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(-z * 0.5, z * 0.35);
    ctx.lineTo(z * 0.6, z * 0.1);
    ctx.lineTo(-z * 0.1, -z * 0.55);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
}

/* ---- What just happened ---- */

/** The shield a broken globe cost, rising from where it broke and coming in half. */
function lostShield(ctx: CanvasRenderingContext2D, x: number, y: number, age: number): void {
  const k = 1 - ramp(20, 34, age);
  const split = 5 * ramp(6, 18, age);
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.globalAlpha *= k;
    ctx.beginPath();
    ctx.rect(side < 0 ? x - 40 - split : x + split, y - 24, 40, 48);
    ctx.clip();
    shield(ctx, x + side * split, y, 30, true);
    ctx.restore();
  }
}

function drawPops(ctx: CanvasRenderingContext2D, s: FragileState, under: boolean, still: boolean): void {
  for (const p of s.pops) {
    const age = s.tick - p.t;
    const seed = p.t * 17 + p.k;
    const g = s.rack[p.z] ?? null;
    const hue = g ? FRAGILE_HUES[g.hue]! : "#cfe8ff";
    if (under) {
      if (p.k === FR_POP.smash && age < 90) drawShards(ctx, p.t, p.x, Math.min(p.y, FR_FLOOR_Y), hue, still ? 60 : age);
      continue;
    }
    if (still) continue;
    if (p.k === FR_POP.flick && age < 14) {
      // The knock of the touch: white first, then the globe's own colour going out.
      softTint(ctx, p.x, p.y, (g?.r ?? 24) * 1.9, "#ffffff", 0.9 * (1 - age / 6));
      lightRing(ctx, p.x, p.y, (g?.r ?? 24) + 4 + age * 2.6, 3.2 - age * 0.16, hue, 1 - age / 14);
      sparkBurst(ctx, seed, p.x, p.y + (g?.r ?? 24), 7, 34, "#ffffff", age / 14, 1.6, 0.4, 2.7);
    }
    else if (p.k === FR_POP.launch && age < 20) {
      softTint(ctx, p.x, p.y - 8, 54, hue, 0.6 * (1 - age / 20));
      sparkBurst(ctx, seed, p.x, p.y, 12, 60, hue, age / 20, 1.7, -2.6, -0.5);
    } else if (p.k === FR_POP.full && age < 26) {
      lightRing(ctx, p.x, p.y, 26 + age * 3, 2.2, GOLD, 1 - age / 26);
      sparkBurst(ctx, seed, p.x, p.y, 18, 70, "#f08a00", age / 26, 1.8);
    } else if (p.k === FR_POP.mark && age < 26) {
      lightRing(ctx, p.x, p.y, 20 + age * 2.2, 2, "#0a86d8", 1 - age / 26);
      sparkBurst(ctx, seed, p.x, p.y, 12, 58, "#0a6fb8", age / 26, 1.7);
    } else if (p.k === FR_POP.hop && age < 24) {
      // It came down under the thumb: a puff of snow, and half its light gone.
      lightRing(ctx, p.x, FR_FLOOR_Y, 16 + age * 2.6, 2, "#0a86d8", 0.9 * (1 - age / 24), 0.34);
      for (let q = 0; q < 7; q++) softTint(ctx, p.x + (actionHash(seed, q) - 0.5) * (40 + age * 3), FR_FLOOR_Y - age * 0.9 * actionHash(seed, q + 9), 13, "#ffffff", 0.75 * (1 - age / 24));
    } else if (p.k === FR_POP.rim && age < 12) sparkBurst(ctx, seed, p.x, FR_MOUTH_Y, 8, 34, "#b06a00", age / 12, 1.5, 0.4, 2.7);
    else if (p.k === FR_POP.clink && age < 14) {
      softTint(ctx, p.x, p.y, p.z ? 34 : 18, "#ffffff", 0.9 * (1 - age / 14));
      sparkBurst(ctx, seed, p.x, p.y, p.z ? 14 : 6, p.z ? 56 : 30, DEEP, age / 14, 1.4);
    } else if (p.k === FR_POP.crack && age < 30) {
      softTint(ctx, p.x, p.y, 62, RED, 0.7 * (1 - age / 30));
      lightRing(ctx, p.x, p.y, (g?.r ?? 24) + 3 + age * 1.9, 3.4, RED, 1 - age / 30);
      drawShards(ctx, seed, p.x, p.y, "#ffffff", age * 1.6);
    } else if (p.k === FR_POP.smash && age < 34) {
      softTint(ctx, p.x, p.y - 6, 84, RED, 0.75 * (1 - age / 34));
      softTint(ctx, p.x, p.y - 6, 40, "#ffffff", 0.95 * (1 - age / 14));
      sparkBurst(ctx, seed, p.x, p.y - 4, 22, 92, hue, age / 34, 1.9, -3, -0.14, 40);
      lostShield(ctx, p.x, p.y - 34 - age * 1.1, age);
    } else if (p.k === FR_POP.fade && age < 24) lightRing(ctx, p.x, p.y, Math.max(2, 60 - age * 1.6), 1.6, "#e0561a", 0.9 * (1 - age / 24));
  }
}

/** Light going up through the ring as a globe is banked. */
function beam(ctx: CanvasRenderingContext2D, v: FragileView, rx: number, half: number, k: number): void {
  if (k <= 0.004) return;
  const top = v.top - 4;
  const h = FR_RING_Y - top;
  for (const [m, a, c] of [[1, 0.34, "#ffb83a"], [0.62, 0.42, "#ffcf66"], [0.25, 0.85, "#fff6d8"]] as const) {
    const g = ctx.createLinearGradient(0, FR_RING_Y, 0, top);
    g.addColorStop(0, rgba(c, a * k));
    g.addColorStop(1, rgba(c, a * k * 0.35));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(rx - half * m, FR_RING_Y);
    ctx.lineTo(rx + half * m, FR_RING_Y);
    ctx.lineTo(rx + half * m + h * 0.3, top);
    ctx.lineTo(rx - half * m - h * 0.3, top);
    ctx.fill();
  }
  softTint(ctx, rx, FR_RING_Y, 120, GOLD, 0.7 * k);
  softTint(ctx, rx, FR_RING_Y, 38, "#fffbe8", 0.95 * k);
}

/** A globe is home: the ring rings out, glass and gold fly from its two ends, and the count comes up under it. */
function homecoming(ctx: CanvasRenderingContext2D, s: FragileState, rx: number, half: number): void {
  const p = [...s.pops].reverse().find((q) => q.k === FR_POP.bank);
  const age = p ? s.tick - p.t : 99;
  if (!p || age >= 46) return;
  const t = age / 46;
  if (!arcadeReducedEffects()) {
    for (const [from, w] of [[0, 4.2], [7, 2.4]] as const) {
      const q = clamp01((age - from) / 26);
      if (q > 0 && q < 1) lightRing(ctx, rx, FR_RING_Y, half + 96 * (1 - (1 - q) ** 2), w, q < 0.3 ? "#ffffff" : GOLD, 1 - q, 0.4);
    }
    for (const side of [-1, 1]) sparkBurst(ctx, p.t * 7 + side, rx + side * half, FR_RING_Y, 16, 96, side < 0 ? "#ffd45e" : "#f08a00", t, 2.2, side < 0 ? 2.2 : -0.9, side < 0 ? 4.1 : 0.9, 60);
    sparkBurst(ctx, p.t * 5, rx, FR_RING_Y + 8, 18, 110, "#ffc23a", t, 2, 0.3, 2.84, 50);
  }
  const grow = arcadeReducedEffects() ? 1 : 0.7 + 0.5 * ramp(0, 5, age) - 0.2 * ramp(5, 12, age);
  ctx.save();
  ctx.globalAlpha *= 1 - ramp(32, 46, age);
  lightText(ctx, `${s.banked}`, rx, FR_RING_Y + 50, 30 * grow, "#ffd45e");
  ctx.restore();
}

function shield(ctx: CanvasRenderingContext2D, x: number, y: number, z: number, on: boolean): void {
  const q = z / 16;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(q, q);
  ctx.globalAlpha *= on ? 1 : 0.38;
  ctx.beginPath();
  ctx.moveTo(0, -7.5);
  ctx.quadraticCurveTo(4, -5.5, 6.5, -5.5);
  ctx.quadraticCurveTo(7, 3.5, 0, 8);
  ctx.quadraticCurveTo(-7, 3.5, -6.5, -5.5);
  ctx.quadraticCurveTo(-4, -5.5, 0, -7.5);
  ctx.fillStyle = on ? SHIELD : "#1f4c6e";
  ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.75)";
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.restore();
}

/** Globes the juggle counts now: still filling, and flicked again since the stand. */
const juggling = (s: FragileState): number => s.up.filter((e) => e.saved && e.f < fragileFull(s)).length;

/** The top row, in CSS px: shields left, how many are kept up, the juggled ones banked, and every globe banked at the right. */
function drawHud(ctx: CanvasRenderingContext2D, s: FragileState, size: CanvasSize, left: number, right: number): void {
  const lives = Math.max(0, FR_SHIELDS - s.smashed);
  const onCanvas = livesOnCanvas(lives);
  const need = FRAGILE_LEVELS[s.level].up;
  const up = juggling(s);
  const kept = Math.min(FR_JUGGLE_OF, s.juggled);
  noteHud({ label: "Kept up", value: `${up} of ${need}`, gold: up >= need });
  noteHud({ label: "Juggled", value: `${kept} of ${FR_JUGGLE_OF}`, gold: kept >= FR_JUGGLE_OF });
  noteHud({ label: "Banked", value: `${s.banked} of ${s.rack.length}`, main: true });
  if (!onCanvas || !hudInWorld()) return;
  let edge = left;
  for (let i = 0; i < FR_SHIELDS; i++) {
    const at = livesSlot(i, { size: 16, gap: 4 });
    shield(ctx, left + at.x, at.y, at.size, i < lives);
    edge = left + at.x + at.size / 2;
  }
  const y = livesSlot(0, { size: 16 }).y;
  if (up) lightText(ctx, `${up} up`, edge + 12, y, 16, up >= need ? "#ffd45e" : "#e6f3fb", "left");
  // Five small snowflakes, one for each juggled globe that is home.
  const x0 = edge + 66;
  for (let i = 0; i < FR_JUGGLE_OF; i++) {
    ctx.save();
    ctx.globalAlpha *= i < kept ? 1 : 0.32;
    drawMark(ctx, x0 + i * 13, y, 10, 1);
    ctx.restore();
  }
  const room = Math.min(right, size.width) - 12 - (x0 + FR_JUGGLE_OF * 13 + 2);
  lampRow(ctx, Math.min(right, size.width) - 12, y, s.banked, s.rack.length, "#ffc23a", Math.min((right - left) * 0.48, room));
}

/* ---- The frame ---- */

export interface FragileEnd {
  result: "win" | "loss";
  /** Seconds since the finish began; its last frame holds. */
  t: number;
  still: boolean;
}

/** Where a globe still up when the round is lost has dropped to, or when it broke. */
function dropped(s: FragileState, e: FragileFlyer, t: number): { x: number; y: number; since: number } {
  const g = (FRAGILE_LEVELS[s.level].g / FR_FP) * 3600;
  const r = s.rack[e.id]!.r;
  const vy = (e.vy / FR_FP) * 60;
  const y0 = e.y / FR_FP;
  const land = (-vy + Math.sqrt(vy * vy + 2 * g * Math.max(0, FR_FLOOR_Y - r - y0))) / g;
  const at = Math.min(t, land);
  let x = e.x / FR_FP + (e.vx / FR_FP) * 60 * at;
  const span = FR_W - 2 * r;
  x = Math.abs(((((x - r) % (2 * span)) + 2 * span) % (2 * span)) - span);
  return { x: r + span - x, y: y0 + vy * at + (g * at * at) / 2, since: t - land };
}

/** The hall's own light at a finish, `t` seconds in: the sun comes gold through the glass at a win; at a loss the cold comes in, and the panes crack. */
function finishLight(ctx: CanvasRenderingContext2D, v: FragileView, result: "win" | "loss", t: number): void {
  const w = v.right - v.left;
  if (result === "loss") {
    const dark = ramp(0, 0.8, t);
    ctx.save();
    ctx.globalCompositeOperation = "multiply";
    const g = ctx.createLinearGradient(0, v.top, 0, v.bottom);
    g.addColorStop(0, "#2f7a9c");
    g.addColorStop(0.7, "#5fa3bd");
    g.addColorStop(1, "#8f7f9c");
    ctx.globalAlpha = 0.86 * dark;
    ctx.fillStyle = g;
    ctx.fillRect(v.left, v.top, w, v.bottom - v.top);
    ctx.restore();
    /* The panes crack from three places, a little farther each moment. */
    ctx.lineCap = "round";
    [[70, 180], [318, 300], [150, 470]].forEach(([cx, cy], q) => {
      const k = ramp(0.1 + q * 0.22, 0.75 + q * 0.22, t);
      if (k <= 0) return;
      for (let z = 0; z < 9; z++) {
        const a = z * 0.7 + actionHash(q + 3, z) * 0.5;
        const d = (60 + 95 * actionHash(q + 11, z)) * k;
        const pts = boltPath(q * 41 + z, cx!, cy!, cx! + Math.cos(a) * d, cy! + Math.sin(a) * d, 0.16, 3);
        for (const [lw, c] of [[2.6, rgba("#04203c", 0.5)], [1.1, rgba("#ffffff", 0.85)]] as const) {
          ctx.strokeStyle = c;
          ctx.lineWidth = lw;
          ctx.beginPath();
          pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
          ctx.stroke();
        }
      }
    });
    return;
  }
  /* The sun comes up behind the glass: gold pours in round the ring and the ice below it deepens, every pane and arch still there. */
  const k = ramp(0.1, 0.9, t);
  const h = v.bottom - v.top;
  ctx.save();
  ctx.globalCompositeOperation = "color";
  ctx.globalAlpha = 0.86 * k;
  const hue = ctx.createLinearGradient(0, v.top, 0, v.bottom);
  hue.addColorStop(0, rgba("#ffa62a", 1));
  hue.addColorStop(0.22, rgba("#ffae40", 0.8));
  hue.addColorStop(0.55, rgba("#ffc890", 0.22));
  hue.addColorStop(1, rgba("#ffd8c0", 0));
  ctx.fillStyle = hue;
  ctx.fillRect(v.left, v.top, w, h);
  ctx.globalCompositeOperation = "multiply";
  ctx.globalAlpha = 0.8 * k;
  const deep = ctx.createLinearGradient(0, v.top, 0, v.bottom);
  deep.addColorStop(0, "#ffd890");
  deep.addColorStop(0.4, "#c9d3dc");
  deep.addColorStop(1, "#6fb0d4");
  ctx.fillStyle = deep;
  ctx.fillRect(v.left, v.top, w, h);
  ctx.restore();
  for (const x of [27, 363]) {
    const rise = (FR_FLOOR_Y - v.top) * k;
    ctx.fillStyle = rgba("#fff3c8", 0.3 * k);
    ctx.fillRect(x - 6, FR_FLOOR_Y - rise, 12, rise);
    ctx.fillStyle = rgba("#ffffff", 0.9 * k);
    ctx.fillRect(x - 1.5, FR_FLOOR_Y - rise, 3, rise);
  }
}

/** Ticks until a globe reaches the floor, nobody touching it. */
function fallTicks(s: FragileState, e: FragileFlyer): number {
  const g = s.rack[e.id]!;
  const lv = FRAGILE_LEVELS[s.level];
  const grav = g.heavy ? lv.heavyG : lv.g;
  const drop = Math.max(0, FR_FLOOR_Y * FR_FP - g.r * FR_FP - e.y);
  return (-e.vy + Math.sqrt(e.vy * e.vy + 2 * grav * drop)) / grav;
}
/** A globe this near the floor (ticks) is the one to look at. */
const SOON = 62;

function landing(ctx: CanvasRenderingContext2D, s: FragileState, e: FragileFlyer, left: number, full: number): void {
  if (e.vy <= 0 || left > SOON) return;
  const g = s.rack[e.id]!;
  const k = 1 - clamp01((left - 8) / (SOON - 4));
  // The way across, back off the walls as the sim has it (near enough: a wall takes a fifth of its pace).
  const span = FR_W - 2 * g.r;
  const run = (e.x + e.vx * left) / FR_FP - g.r;
  const x = g.r + (run < 0 ? Math.min(span, -run * 0.8) : run > span ? Math.max(0, span - (run - span) * 0.8) : run);
  const c = e.f >= full ? GOLD : FRAGILE_HUES[g.hue]!;
  const y = FR_FLOOR_Y + 5;
  softTint(ctx, x, y, 24 + 30 * k, DEEP, 0.75 * k);
  softTint(ctx, x, y, 18 + 22 * k, c, 0.9 * k);
  const w = g.r + 30 * (1 - k);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  for (const [lw, col] of [[7, rgba("#04243f", 0.9 * k)], [3.6, rgba(left < SOON * 0.5 ? "#ff3a52" : "#ffffff", k)]] as const) {
    ctx.strokeStyle = col;
    ctx.lineWidth = lw;
    ctx.beginPath();
    // Two brackets that close on the spot.
    for (const d of [-1, 1]) {
      ctx.moveTo(x + d * (w - 7), y - 9);
      ctx.lineTo(x + d * w, y - 9);
      ctx.lineTo(x + d * w, y + 7);
      ctx.lineTo(x + d * (w - 7), y + 7);
    }
    ctx.stroke();
  }
}

/** Round a globe that is about to be lost: a ring that beats faster than the others' light and closes on it. */
function alarm(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, left: number, tick: number): void {
  const k = 1 - clamp01((left - 6) / (SOON * 0.62));
  if (k <= 0) return;
  const beat = arcadeReducedEffects() ? 1 : 0.7 + 0.3 * Math.cos(tick * 0.55);
  softTint(ctx, x, y, r * 2.1, RED, 0.6 * k * beat);
  const at = r + 4 + 15 * (1 - k);
  for (const [w, c] of [[6.4, rgba("#ffffff", 0.95 * k)], [3.4, rgba(RED, k * beat)]] as const) {
    ctx.strokeStyle = c;
    ctx.lineWidth = w;
    ctx.beginPath();
    ctx.arc(x, y, at, 0, TAU);
    ctx.stroke();
  }
}

/** Ticks from a good flick in the middle of the hall to the ring. */
const AHEAD = 40;
/** The ring's next place, as the gold edge it will have there and chevrons along the rail to it. */
function drawAhead(ctx: CanvasRenderingContext2D, s: FragileState, half: number): void {
  const now = fragileRingX(s, s.tick) / FR_FP;
  const then = fragileRingX(s, s.tick + AHEAD) / FR_FP;
  const way = Math.sign(then - now);
  if (Math.abs(then - now) < 18) return;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  // Only the leading edge: the rest would lie across the ring itself.
  const lead = way > 0 ? [-Math.PI / 2, Math.PI / 2] as const : [Math.PI / 2, Math.PI * 1.5] as const;
  for (const [w, c] of [[6, rgba("#04243f", 0.75)], [2.8, "#ffd45e"]] as const) {
    ctx.strokeStyle = c;
    ctx.lineWidth = w;
    ctx.beginPath();
    ctx.ellipse(then, FR_RING_Y, half, half * 0.3, 0, lead[0], lead[1]);
    ctx.stroke();
    ctx.beginPath();
    const from = now + way * (half + 22);
    const n = Math.min(4, Math.floor((Math.abs(then - now) - 22) / 11));
    for (let q = 0; q < n; q++) {
      const x = from + way * q * 11;
      ctx.moveTo(x - way * 4, FR_RING_Y - 5);
      ctx.lineTo(x + way * 1, FR_RING_Y);
      ctx.lineTo(x - way * 4, FR_RING_Y + 5);
    }
    ctx.stroke();
  }
}

/** The finger: a ring where it is pressed, and the way it has just come, so a flick shows what it was. */
function drawFinger(ctx: CanvasRenderingContext2D, s: FragileState): void {
  const p = s.path;
  if (!s.down || p.length < 2) return;
  const [x, y] = [p[0]!, p[1]!];
  if (p.length >= 4) {
    ctx.lineCap = "round";
    for (const [w0, c, a] of [[15, DEEP, 0.32], [9, "#ffffff", 0.85]] as const)
      for (let q = 0; q + 3 < p.length; q += 2) {
        const k = 1 - q / p.length;
        ctx.strokeStyle = rgba(c, a * k);
        ctx.lineWidth = w0 * k;
        ctx.beginPath();
        ctx.moveTo(p[q]!, p[q + 1]!);
        ctx.lineTo(p[q + 2]!, p[q + 3]!);
        ctx.stroke();
      }
  }
  const age = s.tick - s.fromT;
  for (const [w, c] of [[5, rgba(DEEP, 0.45)], [2.4, "rgba(255,255,255,0.95)"]] as const) {
    ctx.strokeStyle = c;
    ctx.lineWidth = w;
    ctx.beginPath();
    ctx.arc(x, y, 22 - 5 * ramp(0, 6, age), 0, TAU);
    ctx.stroke();
  }
}

/** One frame of the game in its own world: the stage's, the reveal's replay and the pictures of the checks. */
export function drawFragileWorld(ctx: CanvasRenderingContext2D, s: FragileState, v: FragileView, end: FragileEnd | null): void {
  const lv = FRAGILE_LEVELS[s.level];
  const full = fragileFull(s);
  const rx = fragileRingX(s, s.tick) / FR_FP;
  const lost = end?.result === "loss";
  const won = end?.result === "win";
  const dark = lost ? ramp(0, 0.7, end.t) : 0;
  // Mirror and scale the still hall once per canvas fit. Never cache the
  // fallback spikes while the real image is in flight. The moving rail,
  // landing cues, light and globes still use this tick's live positions.
  if (actionImage("fragile/hall")) {
    const key = `fragile:hall:${v.left},${v.top},${v.right},${v.bottom}`;
    deviceLayer(ctx, key, (c) => drawHall(c, v));
  } else drawHall(ctx, v);
  if (end) finishLight(ctx, v, end.result, end.t);
  softTint(ctx, rx, FR_RING_Y, 96, "#ffb52a", lost ? 0.2 : 0.5);
  if (dark > 0) softTint(ctx, 195, FR_FLOOR_Y + 10, 230, RED, 0.3 * dark);

  drawRing(ctx, rx, lv.ring, false);
  drawRail(ctx, v, rx, lv.ring);

  /* While a gold globe is up, the rail shows where the ring will be by the time a flick could get there. */
  if (!end && s.up.some((e) => e.f >= full)) drawAhead(ctx, s, lv.ring);

  /* A globe on its way through the ring: between its back and its front, then out of sight above. */
  let flash = 0;
  for (const p of s.pops) {
    if (p.k !== FR_POP.bank) continue;
    const age = s.tick - p.t;
    if (age > 40) continue;
    flash = Math.max(flash, 1 - ramp(6, 40, age));
    const g = s.rack[p.z]!;
    const y = p.y - age * 5.4 - age * age * 0.12;
    if (y < v.top - 40 || end) continue;
    const fit = Math.max(0, lv.ring - g.r - 2);
    const to = Math.max(rx - fit, Math.min(rx + fit, p.x));
    const x = p.x + (to - p.x) * ramp(0, 6, age);
    drawGlobe(ctx, x, y, g, { f: 1, gold: true, fading: 0, cracks: 0, tick: s.tick, seed: p.z, light: 1 });
  }
  if (won) {
    /* The last globe goes up as the hall fills with its light. */
    const t = end.t;
    const y = 132 - 60 * ramp(0, 0.5, t) - 200 * ramp(0.4, 1.1, t);
    if (y > v.top - 40) drawGlobe(ctx, rx, y, { r: 25, hue: 0, heavy: 0, tip: 0 }, { f: 1, gold: true, fading: 0, cracks: 0, tick: s.tick + Math.floor(t * 60), seed: 3, light: 1 });
    flash = Math.max(flash, ramp(0.2, 0.5, t) * (1 - 0.45 * ramp(1.6, 3, t)));
  }
  drawRing(ctx, rx, lv.ring, true);
  beam(ctx, v, rx, lv.ring, flash);
  if (!end) homecoming(ctx, s, rx, lv.ring);

  drawPops(ctx, s, true, Boolean(end));

  /* The globes, gold ones last so they are never hidden. */
  const order = [...s.up].sort((a, b) => Number(a.f >= full) - Number(b.f >= full) || a.id - b.id);
  for (const e of order) {
    const g = s.rack[e.id]!;
    const gold = e.f >= full;
    if (end) {
      const at = dropped(s, e, end.still ? 9 : end.t);
      if (at.since >= 0) {
        drawShards(ctx, e.id * 7 + 5, at.x, FR_FLOOR_Y - 4, FRAGILE_HUES[g.hue]!, Math.min(600, at.since * 60), true);
        if (at.since < 0.5) sparkBurst(ctx, e.id + 77, at.x, FR_FLOOR_Y - 4, 20, 90, FRAGILE_HUES[g.hue]!, at.since * 2, 1.8, -3, -0.14, 40);
        continue;
      }
      drawGlobe(ctx, at.x, at.y, g, { f: e.f / full, gold: false, fading: 0, cracks: e.cracks, tick: s.tick + Math.floor(end.t * 60), seed: e.id + 1, light: 1 - 0.7 * dark });
      continue;
    }
    const x = e.x / FR_FP;
    const y = e.y / FR_FP;
    const vx = e.vx / FR_FP;
    const vy = e.vy / FR_FP;
    if (vx * vx + vy * vy > 6 && !arcadeReducedEffects()) {
      const grav = (g.heavy ? lv.heavyG : lv.g) / FR_FP;
      const pts: Pt[] = [];
      for (let q = 11; q >= 0; q--) pts.push([x - vx * q * 0.9, y - vy * q * 0.9 + grav * 0.4 * q * q]);
      lightTrail(ctx, pts, g.r * 1.5, gold ? GOLD : FRAGILE_HUES[g.hue]!, 0.7 + 0.5 * (e.f / full));
    }
    if (e.vy > 0) alarm(ctx, x, y, g.r, fallTicks(s, e), s.tick);
    const left = lv.gold && gold ? lv.gold - e.gold : 999;
    drawGlobe(ctx, x, y, g, { f: e.f / full, gold, fading: left < 90 ? 1 - left / 120 : 0, cracks: e.cracks, tick: s.tick, seed: e.id + 1, light: 1, mark: e.kept / FR_KEEP_TICKS });
    if (gold && lv.gold) {
      // Hard and Expert: how long it stays gold, a line of light round it that runs out.
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.arc(x, y, g.r + 5, -Math.PI / 2, -Math.PI / 2 + TAU * (left / lv.gold));
      for (const [w, c] of [[4.6, rgba("#ffffff", 0.85)], [2.4, left < 90 ? "#e0321a" : "#a85a00"]] as const) {
        ctx.strokeStyle = c;
        ctx.lineWidth = w;
        ctx.stroke();
      }
    }
  }

  /* The next globe on the rack, rising into place. */
  if (!end && s.next < s.rack.length) {
    const g = s.rack[s.next]!;
    const ready = 1 - s.load / FR_LOAD_TICKS;
    const y = FR_RACK_Y + (1 - ready) * 34;
    ctx.save();
    ctx.beginPath();
    ctx.rect(FR_RACK_X - 44, FR_RACK_Y - 60, 88, 86);
    ctx.clip();
    softTint(ctx, FR_RACK_X, FR_RACK_Y, 46, FRAGILE_HUES[g.hue]!, 0.5 * ready);
    drawGlobe(ctx, FR_RACK_X, y, g, { f: 0, gold: false, fading: 0, cracks: 0, tick: s.tick, seed: 1, light: 1 });
    ctx.restore();
  }

  /* Where each globe will land, walls and all, and how soon: a mark on the floor that closes in as it comes, in front of the stand. */
  if (!end) for (const e of s.up) landing(ctx, s, e, fallTicks(s, e), full);

  drawPops(ctx, s, false, Boolean(end));
  if (!end) drawFinger(ctx, s);

  if (won) {
    const t = end.t;
    const k = ramp(0.35, 0.6, t);
    if (k > 0) {
      const colours = [GOLD, ...FRAGILE_HUES];
      lit(ctx, () => {
        actionGlow(ctx, rx, FR_RING_Y + 10, 400, "#ffb84a", 0.55 * k);
        // Light through every colour of glass: shafts with soft sides, each made of six, one inside another.
        for (let q = 0; q < 9; q++) {
          const mid = 0.3 + (2.54 * (q + 0.5)) / 9 + 0.05 * Math.sin(t * 0.6 + q * 1.9);
          const wide = 0.075 + 0.05 * actionHash(q, 61);
          const len = (560 + 260 * actionHash(q, 63)) * ramp(0.35 + 0.06 * actionHash(q, 62), 1.2, t);
          const c = q % 2 ? "#ffe2b0" : ["#ffc23a", "#ff5ab4", "#8f6cff", "#38d8a0", "#ffc23a"][(q / 2) % 5]!;
          for (let e = 1; e <= 6; e++) {
            const half = (wide * e) / 6;
            const g = ctx.createRadialGradient(rx, FR_RING_Y, 20, rx, FR_RING_Y, Math.max(40, len));
            g.addColorStop(0, rgba(c, 0.11 * k));
            g.addColorStop(0.5, rgba(c, 0.075 * k));
            g.addColorStop(1, rgba(c, 0));
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.moveTo(rx, FR_RING_Y - 14);
            ctx.lineTo(rx + Math.cos(mid - half) * len, FR_RING_Y + Math.sin(mid - half) * len);
            ctx.lineTo(rx + Math.cos(mid + half) * len, FR_RING_Y + Math.sin(mid + half) * len);
            ctx.fill();
          }
        }
        for (const [from, r, w] of [[0.4, 420, 3.2], [0.62, 420, 2.2], [0.9, 420, 1.6]] as const) {
          const q = clamp01((t - from) / 1.6);
          if (q > 0 && q < 1) lightRing(ctx, rx, FR_RING_Y + 20, 20 + r * (1 - (1 - q) ** 2), w, "#fff0c0", 1 - q);
        }
        // The ring itself, blazing.
        const beat = arcadeReducedEffects() ? 1 : 0.92 + 0.08 * Math.sin(t * 5);
        actionGlow(ctx, rx, FR_RING_Y, 190, "#ffd070", 0.95 * k * beat);
        actionGlow(ctx, rx, FR_RING_Y, 86, "#ffffff", 0.95 * k * beat);
      });
      // Ice dust thrown out of the ring, glinting as it goes.
      for (let q = 0; q < 90; q++) {
        const life = clamp01((t - 0.4 - (q % 3) * 0.4) / 2);
        if (life <= 0 || life >= 1) continue;
        const a = 0.12 + 2.9 * actionHash(q, 71);
        const d = (90 + 520 * actionHash(q, 72)) * (1 - (1 - life) ** 2);
        const x = rx + Math.cos(a) * d;
        const y = FR_RING_Y + 14 + Math.sin(a) * d + 60 * life * life;
        const z = 3.4 + 4.6 * actionHash(q, 73);
        softTint(ctx, x, y, z * 2, colours[q % 5]!, 0.6 * (1 - life));
        ctx.fillStyle = rgba("#ffffff", (1 - life) * (0.55 + 0.45 * Math.sin(t * 18 + q * 2.3)));
        ctx.beginPath();
        ctx.moveTo(x, y - z);
        ctx.lineTo(x + z * 0.34, y);
        ctx.lineTo(x, y + z);
        ctx.lineTo(x - z * 0.34, y);
        ctx.fill();
      }
      // Snow let loose from the roof, falling through the light.
      if (!arcadeReducedEffects())
        for (let q = 0; q < 46; q++) {
          const fall = (actionHash(q, 201) * 760 + t * (46 + 60 * actionHash(q, 202))) % 760;
          softTint(ctx, actionHash(q, 203) * FR_W + Math.sin(t * 1.4 + q) * 9, v.top + fall, 2.6 + 3.4 * actionHash(q, 204), "#ffffff", 0.95 * ramp(0.4, 1.1, t));
        }
    }
  }
  if (lost) {
    // The glass that broke, lying on the deck with the last of its light.
    const n = Math.min(4, Math.max(3, s.smashed));
    for (let q = 0; q < n; q++) {
      const x = [96, 292, 150, 246][q]!;
      const k = ramp(0.15 + q * 0.12, 0.5 + q * 0.12, end.t);
      if (k <= 0) continue;
      const hue = FRAGILE_HUES[(q + 1) % 4]!;
      ctx.save();
      ctx.globalAlpha = k;
      drawShards(ctx, 900 + q, x, FR_FLOOR_Y + 2, hue, 600, true);
      ctx.restore();
      if (!end.still) {
        const t = clamp01((end.t - 0.1 - q * 0.22) / 1.5);
        sparkBurst(ctx, 60 + q, x, FR_FLOOR_Y - 2, 70, 260, "#dff4ff", t, 2, -3.05, -0.09, 70);
      }
      const ember = 0.25 + 0.55 * (1 - ramp(1.2, 3, end.t));
      softTint(ctx, x, FR_FLOOR_Y + 6, 62, hue, ember * k);
    }
    ctx.fillStyle = `rgba(4,22,44,${0.2 * dark})`;
    ctx.fillRect(v.left, v.top, v.right - v.left, v.bottom - v.top);
  }
}

// The live canvas keeps its last pixels. Stills, clips and review canvases
// can be cleared or reused by their hosts, so they always draw a full frame.
const waitingRacks = new WeakMap<
  CanvasRenderingContext2D,
  { rack: FragileState["rack"] | null; fit: string }
>();

export function drawFragileLive(
  ctx: CanvasRenderingContext2D,
  s: FragileState,
  size: CanvasSize,
): void {
  const canvas = ctx.canvas;
  if (!canvas?.addEventListener) return drawFragile(ctx, s, size);
  let prior = waitingRacks.get(ctx);
  if (!prior) {
    prior = { rack: null, fit: "" };
    waitingRacks.set(ctx, prior);
    canvas.addEventListener("contextrestored", () => waitingRacks.delete(ctx), { once: true });
  }
  if (s.down || s.load || s.up.length || s.pops.length || s.ended || !actionImage("fragile/hall")) {
    prior.rack = null;
    return drawFragile(ctx, s, size);
  }

  const t = ctx.getTransform();
  // A rounded-up backing store has a partially covered last row or column.
  // Its edge needs the full compositing pass too.
  if (size.width * t.a < canvas.width || size.height * t.d < canvas.height) {
    prior.rack = null;
    return drawFragile(ctx, s, size);
  }
  const fit = `${size.width},${size.height},${t.a},${t.d},${canvas.width},${canvas.height},${s.next}`;
  if (prior.rack !== s.rack || prior.fit !== fit) {
    drawFragile(ctx, s, size);
    prior.rack = s.rack;
    prior.fit = fit;
    return;
  }

  // Only the ring, its light (radius 96), the rail and HUD can move.
  const v = fragileFit(size.width, size.height);
  // Align both edges with backing pixels. A fractional clip changes the
  // antialiasing on the small shields when the canvas runs at 0.75×.
  ctx.save();
  ctx.resetTransform();
  ctx.beginPath();
  ctx.rect(0, 0, canvas.width, Math.ceil(Math.max(64, v.oy + (FR_RING_Y + 100) * v.k) * t.d));
  ctx.clip();
  ctx.setTransform(t);
  drawFragile(ctx, s, size);
  ctx.restore();
}

/** A whole frame at the canvas's own size: the world, its edges darkened, and the top row. */
export function drawFragile(ctx: CanvasRenderingContext2D, s: FragileState, size: CanvasSize, end: FragileEnd | null = null, hud = true): void {
  const v = fragileFit(size.width, size.height);
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, size.width, size.height);
  ctx.clip();
  ctx.translate(v.ox, v.oy);
  ctx.scale(v.k, v.k);
  drawFragileWorld(ctx, s, v, end);
  ctx.restore();
  // Deep ice behind the top row, so what it says is as plain as on a dark hall.
  const g = ctx.createLinearGradient(0, 0, 0, 62);
  g.addColorStop(0, "rgba(7,42,70,0.94)");
  g.addColorStop(0.55, "rgba(7,42,70,0.74)");
  g.addColorStop(1, "rgba(7,42,70,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size.width, 62);
  if (hud) drawHud(ctx, s, size, 0, size.width);
}

/** The hall and the machine running on past the play area to the screen's edges, at the play area's own scale (`area`, CSS px). */
export function fragileScene(ctx: CanvasRenderingContext2D, view: ArenaSceneView, area: { width: number; height: number }, light: { result: "win" | "loss"; t: number } | null = null): void {
  const f = fragileFit(area.width, area.height);
  ctx.save();
  ctx.scale(1 / view.scale, 1 / view.scale);
  ctx.translate(f.ox, f.oy);
  ctx.scale(f.k, f.k);
  const at = (v: number, o: number) => (v * view.scale - o) / f.k;
  const v = { ...f, left: at(view.left, f.ox), right: at(view.right, f.ox), top: at(view.top, f.oy), bottom: at(view.bottom, f.oy) };
  drawHall(ctx, v);
  if (light) {
    finishLight(ctx, v, light.result, light.t);
    if (light.result === "loss") {
      ctx.fillStyle = `rgba(4,22,44,${0.2 * ramp(0, 0.7, light.t)})`;
      ctx.fillRect(v.left, v.top, v.right - v.left, v.bottom - v.top);
    }
  }
  ctx.restore();
}

/** The sim with its picture, for the replays. */
export function fragileArtGame(game: ArcadeGame<FragileState, ArcadeInputEvent | null>): ArcadeGame<FragileState, ArcadeInputEvent | null> {
  return { ...game, draw: (ctx, s, size) => drawFragile(ctx, s, size) };
}

/** A fixed still: a proved run part way through, for the intro card and the pictures. */
export function fragileStill(seed: number, level: FragileState["level"], events: readonly ArcadeInputEvent[], ticks: number): FragileState {
  let s = fragileInit(seed, level);
  let i = 0;
  while (s.tick < ticks && !s.ended) {
    const e = events[i];
    if (e && e.t === s.tick + 1) {
      s = fragileStep(s, e);
      i++;
    } else s = fragileStep(s, null);
  }
  return s;
}
