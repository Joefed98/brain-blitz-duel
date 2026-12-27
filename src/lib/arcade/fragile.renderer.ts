/**
 * Fragile's picture (fragileRev 1, 27 Dec 2026; display only; the signed new-games stage 2c look): the dark hall, the spiked
 * floor, the gold ring on its rail and the box are baked pictures (public/action/fragile/, models in
 * docs/design/new-games-f-dec27/blender/fragile_art.py); the globes, their light and everything that moves are drawn here from
 * the sim's state, the globes at exactly the size they collide at.
 */
import { noteHud, hudInWorld } from "@/lib/arcade/hudPlacement";
import { arcadeReducedEffects } from "@/lib/fx/lowEnd";
import { livesOnCanvas, livesSlot } from "@/lib/gameFrame/placement";
import { prefersMoreContrast } from "@/lib/motion";
import type { RoundOutcome } from "@/lib/roundEnd/types";
import { actionCanvas, actionGlow, actionHash, actionImage, clamp01, ramp, type ActionArtName } from "./actionArt";
import {
  FR_FLOOR_Y, FR_FP, FR_H, FR_LOAD_TICKS, FR_MOUTH_Y, FR_POP, FR_RACK_X, FR_RACK_Y, FR_RING_Y, FR_SHIELDS, FR_W, FRAGILE_LEVELS, fragileFull, fragileInit, fragileRingX, fragileStep, fragileWon,
  type FragileFlyer, type FragileGlobe, type FragileState,
} from "./fragile";
import type { ArenaSceneView } from "./arenaScene.renderer";
import type { ArcadeGame, ArcadeInputEvent, CanvasSize } from "./engine";
import { boltPath, lampRow, lightRing, lightText, lightTrail, lit, neonLine, rgba, sparkBurst, type Pt } from "./lightKit.renderer";

export const FRAGILE_BG = "#050a1c";
/** The four lights a globe can hold, and gold for a full one. */
export const FRAGILE_HUES = ["#22d6ff", "#9a5cff", "#ff4fc4", "#3dff8f"] as const;
const GOLD = "#ffc02e";
const FULL_GLASS = "#fff0c0";
const SHIELD = "#8fe0ff";
const RED = "#ff3050";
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

/** The hall, tiled mirror-wise where the play area is wider than the picture. */
function drawHall(ctx: CanvasRenderingContext2D, v: FragileView): void {
  ctx.fillStyle = FRAGILE_BG;
  ctx.fillRect(v.left, v.top, v.right - v.left, v.bottom - v.top);
  const img = actionImage("fragile/hall");
  if (!img) {
    // Until the picture is in: the floor and its spikes alone, where they collide.
    ctx.fillStyle = "#141b38";
    ctx.fillRect(v.left, FR_FLOOR_Y + 10, v.right - v.left, v.bottom - FR_FLOOR_Y);
    ctx.fillStyle = "#7e88ab";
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
}

/** The rail across the hall, open where the ring is. */
function drawRail(ctx: CanvasRenderingContext2D, v: FragileView, rx: number, half: number): void {
  const img = actionImage("fragile/rail");
  const gapL = rx - half - 9;
  const gapR = rx + half + 9;
  if (!img) {
    ctx.fillStyle = "#4a5680";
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
  ctx.strokeStyle = "#ffcf5a";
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
      rim.addColorStop(0, "rgba(160,200,255,0.05)");
      rim.addColorStop(0.7, "rgba(20,30,70,0.12)");
      rim.addColorStop(1, colour === FULL_GLASS ? "rgba(120,60,0,0.3)" : "rgba(3,6,26,0.78)");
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
      x.globalCompositeOperation = "lighter";
      x.strokeStyle = rgba(colour, 0.95);
      x.lineWidth = 1.7;
      x.beginPath();
      x.arc(0, 0, r - 0.85, 0, TAU);
      x.stroke();
      x.strokeStyle = "rgba(255,255,255,0.28)";
      x.lineWidth = 0.8;
      x.stroke();
      x.fillStyle = "rgba(255,255,255,0.88)";
      x.beginPath();
      x.ellipse(-r * 0.38, -r * 0.48, r * 0.3, r * 0.14, -0.7, 0, TAU);
      x.fill();
      x.strokeStyle = "rgba(255,255,255,0.5)";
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
}

function drawGlobe(ctx: CanvasRenderingContext2D, x: number, y: number, g: FragileGlobe, o: GlobeLook): void {
  const R = g.r;
  const hue = FRAGILE_HUES[g.hue]!;
  const colour = o.gold ? GOLD : hue;
  const flick = o.fading > 0 && (o.tick >> 2) % 2 === 0 ? 1 - 0.65 * o.fading : 1;
  const k = o.light * flick;
  actionGlow(ctx, x, y, R * (o.gold ? 4.4 : 2 + 1.8 * o.f), colour, (o.gold ? 0.72 : 0.16 + 0.42 * o.f) * k);
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, R, 0, TAU);
  ctx.clip();
  if (o.f > 0.02) {
    // The light in the glass, a level surface that tilts and settles.
    const top = y + R - 2 * R * o.f;
    const tilt = o.gold ? 0 : Math.sin(o.tick * 0.16 + o.seed * 2.1) * 2.2;
    const body = ctx.createLinearGradient(0, top - 2, 0, y + R);
    body.addColorStop(0, rgba(o.gold ? "#ffd84a" : colour, (o.gold ? 1 : 0.7) * k));
    body.addColorStop(1, rgba(o.gold ? "#ffc83c" : colour, (o.gold ? 0.9 : 0.3) * k));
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
      } else actionGlow(ctx, x, y, R * 1.25, "#ffffff", 0.95 * k);
      const bolts = arcadeReducedEffects() ? 1 : o.gold ? 5 : 1 + Math.floor(3 * o.f);
      const beat = o.tick >> 2;
      const sy = o.gold ? y : Math.min(y + R * 0.8, y + R * (1 - o.f));
      for (let q = 0; q < bolts; q++) {
        const a = actionHash(o.seed * 31 + beat, q) * TAU;
        const pts = boltPath(o.seed * 97 + beat * 13 + q, x + (actionHash(beat, q + 9) - 0.5) * 6, sy, x + Math.cos(a) * R, y + Math.sin(a) * R, 0.26, 3);
        neonLine(ctx, pts, o.gold ? 1.1 : 0.7, o.gold ? "#ffe08a" : hue, k * (o.gold ? 0.9 : 0.75));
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
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x, y, R - 1.5, 0, TAU);
    ctx.stroke();
  }
  if (o.cracks > 0) {
    ctx.strokeStyle = "rgba(255,255,255,0.95)";
    ctx.lineWidth = 1.2;
    ctx.lineCap = "round";
    for (let q = 0; q < 6; q++) {
      const a = 1 + q * 1.05 + actionHash(o.seed, q) * 0.4;
      ctx.beginPath();
      boltPath(o.seed * 7 + q, x + R * 0.2, y - R * 0.15, x + Math.cos(a) * R * 0.95, y + Math.sin(a) * R * 0.95, 0.22, 2).forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
      ctx.stroke();
    }
  }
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
    ctx.fillStyle = rgba(colour, 0.5);
    ctx.strokeStyle = "rgba(235,248,255,0.9)";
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
    lit(ctx, () => {
      if (p.k === FR_POP.flick && age < 12) {
        lightRing(ctx, p.x, p.y, (g?.r ?? 24) + 4 + age * 2.4, 1.2, hue, 0.7 * (1 - age / 12));
      } else if (p.k === FR_POP.launch && age < 20) {
        actionGlow(ctx, p.x, p.y - 8, 60, hue, 0.7 * (1 - age / 20));
        sparkBurst(ctx, seed, p.x, p.y, 12, 60, hue, age / 20, 1.4, -2.6, -0.5);
      } else if (p.k === FR_POP.full && age < 26) {
        lightRing(ctx, p.x, p.y, 26 + age * 3, 1.8, "#ffd45e", 1 - age / 26);
        sparkBurst(ctx, seed, p.x, p.y, 18, 70, "#ffe08a", age / 26);
      } else if (p.k === FR_POP.rim && age < 12) {
        sparkBurst(ctx, seed, p.x, FR_MOUTH_Y, 8, 34, "#dbe6ff", age / 12, 1.3, 0.4, 2.7);
      } else if (p.k === FR_POP.clink && age < 14) {
        actionGlow(ctx, p.x, p.y, p.z ? 34 : 18, "#ffffff", 0.7 * (1 - age / 14));
        sparkBurst(ctx, seed, p.x, p.y, p.z ? 14 : 6, p.z ? 56 : 30, "#eaf6ff", age / 14, 1.2);
      } else if (p.k === FR_POP.smash && age < 34) {
        actionGlow(ctx, p.x, p.y - 6, 90, RED, 0.7 * (1 - age / 34));
        actionGlow(ctx, p.x, p.y - 6, 44, "#ffffff", 0.8 * (1 - age / 14));
        sparkBurst(ctx, seed, p.x, p.y - 4, 22, 92, hue, age / 34, 1.6, -3, -0.14, 40);
      } else if (p.k === FR_POP.fade && age < 24) {
        lightRing(ctx, p.x, p.y, Math.max(2, 60 - age * 1.6), 1.2, "#ff9a5a", 0.8 * (1 - age / 24));
      }
    });
  }
}

/** Light going up through the ring as a globe is banked. */
function beam(ctx: CanvasRenderingContext2D, v: FragileView, rx: number, half: number, k: number): void {
  if (k <= 0.004) return;
  const top = v.top - 4;
  const h = FR_RING_Y - top;
  lit(ctx, () => {
    for (const [m, a] of [[1, 0.2], [0.62, 0.3], [0.25, 0.55]] as const) {
      const g = ctx.createLinearGradient(0, FR_RING_Y, 0, top);
      g.addColorStop(0, rgba("#ffcf5a", a * k));
      g.addColorStop(1, rgba("#ffcf5a", a * k * 0.4));
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(rx - half * m, FR_RING_Y);
      ctx.lineTo(rx + half * m, FR_RING_Y);
      ctx.lineTo(rx + half * m + h * 0.3, top);
      ctx.lineTo(rx - half * m - h * 0.3, top);
      ctx.fill();
    }
    actionGlow(ctx, rx, FR_RING_Y, 130, GOLD, 0.8 * k);
    actionGlow(ctx, rx, FR_RING_Y, 40, "#ffffff", 0.8 * k);
  });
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
  ctx.fillStyle = on ? SHIELD : "#33405f";
  ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.75)";
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.restore();
}

/** The top row, in CSS px: shields left, how many are up, globes banked. */
function drawHud(ctx: CanvasRenderingContext2D, s: FragileState, size: CanvasSize, left: number, right: number): void {
  const lives = Math.max(0, FR_SHIELDS - s.smashed);
  const onCanvas = livesOnCanvas(lives);
  const need = FRAGILE_LEVELS[s.level].up;
  const up = s.up.length;
  noteHud({ label: "Up", value: `${up} of ${need}`, gold: up >= need });
  noteHud({ label: "Banked", value: `${s.banked} of ${s.rack.length}`, main: true });
  if (!onCanvas || !hudInWorld()) return;
  let edge = left;
  for (let i = 0; i < FR_SHIELDS; i++) {
    const at = livesSlot(i, { size: 16, gap: 4 });
    shield(ctx, left + at.x, at.y, at.size, i < lives);
    edge = left + at.x + at.size / 2;
  }
  const y = livesSlot(0, { size: 16 }).y;
  if (up) lightText(ctx, `${up} up`, edge + 14, y, 16, up >= need ? "#ffd45e" : "#cfd8f5", "left");
  lampRow(ctx, Math.min(right, size.width) - 12, y, s.banked, s.rack.length, "#ffc23a", (right - left) * 0.48);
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

/** The hall's own light at a finish, `t` seconds in: gold up the pipes at a win, red and low at a loss. */
function finishLight(ctx: CanvasRenderingContext2D, v: FragileView, result: "win" | "loss", t: number): void {
  const lost = result === "loss";
  const dark = lost ? ramp(0, 0.7, t) : 0;
  if (lost) {
    ctx.save();
    ctx.globalCompositeOperation = "multiply";
    ctx.globalAlpha = 0.55 * dark;
    ctx.fillStyle = "#ff7a8c";
    ctx.fillRect(v.left, v.top, v.right - v.left, v.bottom - v.top);
    ctx.restore();
    // The hall's light pipes turn red.
    lit(ctx, () => {
      for (const x of [27, 363]) {
        ctx.fillStyle = rgba(RED, 0.16 * dark);
        ctx.fillRect(x - 5, v.top, 10, FR_FLOOR_Y - v.top);
        ctx.fillStyle = rgba(RED, 0.75 * dark);
        ctx.fillRect(x - 1, v.top, 2, FR_FLOOR_Y - v.top);
      }
    });
  }
  if (!lost) {
    const k = ramp(0.1, 0.9, t);
    lit(ctx, () => {
      ctx.fillStyle = rgba("#ffb52e", 0.1 * k);
      ctx.fillRect(v.left, v.top, v.right - v.left, v.bottom - v.top);
      for (const x of [27, 363]) {
        ctx.fillStyle = rgba(GOLD, 0.2 * k);
        ctx.fillRect(x - 5, FR_FLOOR_Y - (FR_FLOOR_Y - v.top) * k, 10, (FR_FLOOR_Y - v.top) * k);
        ctx.fillStyle = rgba("#ffe08a", 0.9 * k);
        ctx.fillRect(x - 1, FR_FLOOR_Y - (FR_FLOOR_Y - v.top) * k, 2, (FR_FLOOR_Y - v.top) * k);
      }
    });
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
  drawHall(ctx, v);
  if (end) finishLight(ctx, v, end.result, end.t);
  actionGlow(ctx, rx, FR_RING_Y, 105, GOLD, lost ? 0.2 : 0.42);
  actionGlow(ctx, 195, FR_FLOOR_Y + 30, 250, RED, 0.2 + 0.25 * dark);

  /* Where each globe is coming down: its colour on the floor, brighter as it nears (the thumb hides small things). */
  if (!end)
    for (const e of s.up) {
      if (e.vy <= 0) continue;
      const high = FR_FLOOR_Y - e.y / FR_FP;
      const k = 1 - clamp01((high - 30) / 330);
      if (k <= 0) continue;
      const c = e.f >= full ? GOLD : FRAGILE_HUES[s.rack[e.id]!.hue]!;
      const x = e.x / FR_FP;
      actionGlow(ctx, x, FR_FLOOR_Y + 6, 16 + 26 * k, c, 0.85 * k);
      ctx.fillStyle = rgba(c, 0.85 * k);
      const w = s.rack[e.id]!.r * (1.5 - 0.6 * k);
      ctx.fillRect(x - w, FR_FLOOR_Y + 11, 2 * w, 2);
    }

  drawRing(ctx, rx, lv.ring, false);
  drawRail(ctx, v, rx, lv.ring);

  /* A globe on its way through the ring: between its back and its front, then out of sight above. */
  let flash = 0;
  for (const p of s.pops) {
    if (p.k !== FR_POP.bank) continue;
    const age = s.tick - p.t;
    if (age > 40) continue;
    flash = Math.max(flash, 1 - ramp(0, 40, age));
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
    if (y > v.top - 40) drawGlobe(ctx, rx, y, { r: 25, hue: 0, heavy: 0 }, { f: 1, gold: true, fading: 0, cracks: 0, tick: s.tick + Math.floor(t * 60), seed: 3, light: 1 });
    flash = Math.max(flash, ramp(0.2, 0.5, t) * (1 - 0.45 * ramp(1.6, 3, t)));
  }
  drawRing(ctx, rx, lv.ring, true);
  beam(ctx, v, rx, lv.ring, flash);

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
        if (at.since < 0.5) lit(ctx, () => sparkBurst(ctx, e.id + 77, at.x, FR_FLOOR_Y - 4, 20, 90, FRAGILE_HUES[g.hue]!, at.since * 2, 1.6, -3, -0.14, 40));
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
      lit(ctx, () => lightTrail(ctx, pts, g.r * 1.5, gold ? GOLD : FRAGILE_HUES[g.hue]!, 0.5 + 0.5 * (e.f / full)));
    }
    const left = lv.gold && gold ? lv.gold - e.gold : 999;
    drawGlobe(ctx, x, y, g, { f: e.f / full, gold, fading: left < 90 ? 1 - left / 120 : 0, cracks: e.cracks, tick: s.tick, seed: e.id + 1, light: 1 });
    if (gold && lv.gold) {
      // Hard and Expert: how long it stays gold, a line of light round it that runs out.
      ctx.strokeStyle = rgba(left < 90 ? "#ff7a4a" : "#ffe9b0", 0.9);
      ctx.lineWidth = 2;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.arc(x, y, g.r + 5, -Math.PI / 2, -Math.PI / 2 + TAU * (left / lv.gold));
      ctx.stroke();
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
    actionGlow(ctx, FR_RACK_X, FR_RACK_Y, 46, FRAGILE_HUES[g.hue]!, 0.5 * ready);
    drawGlobe(ctx, FR_RACK_X, y, g, { f: 0, gold: false, fading: 0, cracks: 0, tick: s.tick, seed: 1, light: 1 });
    ctx.restore();
  }

  drawPops(ctx, s, false, Boolean(end));

  if (won) {
    const t = end.t;
    lit(ctx, () => {
      const k = ramp(0.35, 0.6, t);
      if (k <= 0) return;
      actionGlow(ctx, rx, FR_RING_Y + 20, 340, GOLD, 0.55 * k);
      for (const [from, r, w] of [[0.4, 420, 2.6], [0.62, 420, 1.6], [0.9, 420, 1.2]] as const) {
        const q = clamp01((t - from) / 1.6);
        if (q > 0 && q < 1) lightRing(ctx, rx, FR_RING_Y + 20, 20 + r * (1 - (1 - q) ** 2), w, "#ffd45e", (1 - q) * 0.95);
      }
      for (let q = 0; q < 3; q++) sparkBurst(ctx, 40 + q, rx, FR_RING_Y + 20, 60, 480, "#ffe6a8", clamp01((t - 0.4 - q * 0.45) / 1.7), 1.8, 0.2, 2.94, 60);
      const beat = Math.floor(t * 12);
      const bolts = end.still || t > 2.4 ? 5 : 11;
      for (let q = 0; q < bolts; q++) {
        const a = 0.25 + (2.64 * (q + 0.5)) / bolts + (actionHash(beat, q) - 0.5) * 0.3;
        const d = 180 + actionHash(beat + 5, q) * 380 * k;
        neonLine(ctx, boltPath(beat * 31 + q, rx, FR_RING_Y + 20, rx + Math.cos(a) * d * 0.7, FR_RING_Y + 20 + Math.sin(a) * d, 0.12, 4), 0.9, [...FRAGILE_HUES, "#ffd45e"][q % 5]!, 0.6 * k);
      }
    });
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
        lit(ctx, () => sparkBurst(ctx, 60 + q, x, FR_FLOOR_Y - 2, 70, 260, "#dff4ff", t, 1.8, -3.05, -0.09, 70));
      }
      const ember = 0.25 + 0.55 * (1 - ramp(1.2, 3, end.t));
      actionGlow(ctx, x, FR_FLOOR_Y + 6, 62, hue, ember * k);
    }
    ctx.fillStyle = `rgba(3,2,10,${0.28 * dark})`;
    ctx.fillRect(v.left, v.top, v.right - v.left, v.bottom - v.top);
  }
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
  const g = ctx.createLinearGradient(0, 0, 0, 56);
  g.addColorStop(0, "rgba(3,6,18,0.62)");
  g.addColorStop(1, "rgba(3,6,18,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size.width, 56);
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
      ctx.fillStyle = `rgba(3,2,10,${0.28 * ramp(0, 0.7, light.t)})`;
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
