/**
 * Downhill's art (downhillRev 1; docs/arcade-standard/downhill.md). Display only: drawn from the state alone (snow
 * sparkle and trees from a hash of their place, never Math.random), so a still or a replay draws the same frame. Never
 * imported by the sim or the server replay.
 *
 * The bounds rule: the skier is drawn on its collision circle (body and skis inside its radius + 1 px), each pole on
 * its collision circle, a gold flag inside its pickup circle; the gate's dashed line and the fences' netting mark
 * lines the sim uses (the pass line, the fence line).
 *
 * The look: a floodlit night slope. Pale blue-white snow under a dark sky band, dark pines beyond orange fence netting,
 * red and blue gates in turn, gold flags and the skier in Joulz gold, the HUD on the near-black band.
 */
import type { ArcadeGame, ArcadeInputEvent, CanvasSize } from "./engine";
import type { Level } from "@/lib/levels/levels";
import { artHash, reducedMotion } from "./art.renderer";
import { worldContinuedScene } from "./worldContinued.renderer";
import {
  downhillCamY, downhillGameFor, downhillPartsSum, downhillPoles, downhillSeconds, DH_CAM, DH_FENCE_L, DH_FENCE_R, DH_GATES, DH_GOLD, DH_GOLD_EACH, DH_GOLD_R, DH_H,
  DH_LEAN_MAX, DH_POLE_R, DH_RUN_TICKS, DH_SKIER_R, DH_TOP, DH_W, type DownhillState,
} from "./downhill";

export const DOWNHILL_WORLD_W = DH_W;
export const DOWNHILL_WORLD_H = DH_H;
export const DOWNHILL_BG = "#0B1220";

const SNOW = "#DDE7F3";
const SNOW_SHADE = "#C4D3E6";
const GOLD = "#F2C75C";
const GOLD_DEEP = "#B8892A";
const RED = "#E8374A";
const BLUE = "#2F6BFF";
const ORANGE = "#FF7A2E";
const PINE = "#173326";
const INK = "#0B1220";
const TEXT = "#F5F5F7";
const DIM = "#9AA6BA";
const GREEN = "#4CC24A";
const FONT = "Archivo, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif";

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);

function text(ctx: CanvasRenderingContext2D, s: string, x: number, y: number, size: number, colour: string, align: CanvasTextAlign = "center", weight = 800): void {
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = "middle";
  ctx.fillStyle = colour;
  ctx.fillText(s, x, y);
}

/** Text with a dark outline, for pops over the snow. */
function popText(ctx: CanvasRenderingContext2D, s: string, x: number, y: number, size: number, colour: string): void {
  ctx.font = `900 ${size}px ${FONT}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.lineWidth = 5;
  ctx.strokeStyle = "rgba(11,18,32,0.85)";
  ctx.strokeText(s, x, y);
  ctx.fillStyle = colour;
  ctx.fillText(s, x, y);
}

/** The static slope (also carried past the world's edges by the scene): snow between the fences, pines outside. */
function paintSlope(ctx: CanvasRenderingContext2D, W: number, H: number): void {
  ctx.fillStyle = PINE;
  ctx.fillRect(0, 0, W, H);
  const g = ctx.createLinearGradient(0, 0, W, 0);
  g.addColorStop(0, SNOW_SHADE);
  g.addColorStop(0.5, SNOW);
  g.addColorStop(1, SNOW_SHADE);
  ctx.fillStyle = g;
  ctx.fillRect(DH_FENCE_L - DH_SKIER_R - 6, 0, DH_FENCE_R - DH_FENCE_L + 2 * DH_SKIER_R + 12, H);
}

export const downhillScene = worldContinuedScene(`downhill-slope:${DH_W}x${DH_H}`, (c) => paintSlope(c, DH_W, DH_H));

/** Screen y of a place down the hill. */
function sy(courseY: number, cam: number): number {
  return DH_TOP + courseY - cam;
}

function drawTrees(ctx: CanvasRenderingContext2D, cam: number): void {
  // Pines beside the fences, every 70 px down the hill, placed by a hash of their row.
  const first = Math.floor((cam - 40) / 70);
  const last = Math.floor((cam + DH_H) / 70);
  for (let row = first; row <= last; row++) {
    for (const side of [0, 1]) {
      const h = artHash(row, side + 31);
      const x = side === 0 ? 4 + (h % 14) : DH_W - 4 - (h % 14);
      const y = sy(row * 70 + ((h >>> 8) % 40), cam);
      const s = 10 + ((h >>> 4) % 6);
      ctx.fillStyle = "#0E2419";
      ctx.beginPath();
      ctx.moveTo(x, y - s * 1.6);
      ctx.lineTo(x - s, y + s * 0.6);
      ctx.lineTo(x + s, y + s * 0.6);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "rgba(221,231,243,0.55)";
      ctx.beginPath();
      ctx.moveTo(x, y - s * 1.6);
      ctx.lineTo(x - s * 0.45, y - s * 0.55);
      ctx.lineTo(x + s * 0.45, y - s * 0.55);
      ctx.closePath();
      ctx.fill();
    }
  }
}

function drawFences(ctx: CanvasRenderingContext2D): void {
  // The fence line is where the skier's edge stops: the centre's limit less the skier's radius.
  for (const x of [DH_FENCE_L - DH_SKIER_R, DH_FENCE_R + DH_SKIER_R]) {
    ctx.strokeStyle = ORANGE;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x, DH_TOP);
    ctx.lineTo(x, DH_H);
    ctx.stroke();
    ctx.strokeStyle = "rgba(255,122,46,0.35)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let y = DH_TOP; y < DH_H; y += 12) {
      ctx.moveTo(x - 4, y);
      ctx.lineTo(x + 4, y + 6);
    }
    ctx.stroke();
  }
}

function drawSparkle(ctx: CanvasRenderingContext2D, cam: number, still: boolean): void {
  ctx.fillStyle = "rgba(255,255,255,0.7)";
  const first = Math.floor(cam / 40);
  const last = Math.floor((cam + DH_H) / 40);
  for (let row = first; row <= last; row++) {
    const h = artHash(row, 7);
    for (let k = 0; k < 3; k++) {
      const hk = artHash(h, k);
      const x = DH_FENCE_L + (hk % (DH_FENCE_R - DH_FENCE_L));
      const y = sy(row * 40 + ((hk >>> 9) % 40), cam);
      const on = still || (hk + ((cam / 9) | 0)) % 5 !== 0;
      if (on) ctx.fillRect(x, y, 1.5, 1.5);
    }
  }
}

function drawFinish(ctx: CanvasRenderingContext2D, s: DownhillState, cam: number): void {
  const y = sy(s.plan.finish, cam);
  if (y < DH_TOP - 20 || y > DH_H + 20) return;
  const x0 = DH_FENCE_L - DH_SKIER_R;
  const x1 = DH_FENCE_R + DH_SKIER_R;
  const cell = 10;
  for (let x = x0, i = 0; x < x1; x += cell, i++) {
    for (let r = 0; r < 2; r++) {
      ctx.fillStyle = (i + r) % 2 ? INK : "#FFFFFF";
      ctx.fillRect(x, y - cell + r * cell, Math.min(cell, x1 - x), cell);
    }
  }
  popText(ctx, "FINISH", DH_W / 2, y - 22, 16, GOLD);
}

function drawGate(ctx: CanvasRenderingContext2D, s: DownhillState, i: number, cam: number): void {
  const g = s.plan.gates[i]!;
  const y = sy(g.y, cam);
  if (y < DH_TOP - 30 || y > DH_H + 30) return;
  const [l, r] = downhillPoles(s.lv, g);
  const colour = i % 2 === 0 ? RED : BLUE;
  const done = i < s.next;
  const passed = (s.gmask & (1 << i)) !== 0;
  // The pass line, dashed (display of the line the sim crosses).
  ctx.strokeStyle = done ? (passed ? "rgba(76,194,74,0.7)" : "rgba(232,55,74,0.6)") : "rgba(11,18,32,0.25)";
  ctx.lineWidth = 2;
  ctx.setLineDash([5, 5]);
  ctx.beginPath();
  ctx.moveTo((l >> 8) + DH_POLE_R, y);
  ctx.lineTo((r >> 8) - DH_POLE_R, y);
  ctx.stroke();
  ctx.setLineDash([]);
  for (const p of [l, r]) {
    const x = p >> 8;
    ctx.fillStyle = "rgba(11,18,32,0.18)";
    ctx.beginPath();
    ctx.ellipse(x + 3, y + 3, DH_POLE_R, DH_POLE_R * 0.7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.arc(x, y, DH_POLE_R, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.75)";
    ctx.beginPath();
    ctx.arc(x - 1, y - 1, 1.3, 0, Math.PI * 2);
    ctx.fill();
  }
  // Gate number on the snow, under the line.
  if (!done) text(ctx, String(i + 1), (g.x | 0), y + 14, 11, i % 2 === 0 ? "rgba(232,55,74,0.75)" : "rgba(47,107,255,0.75)", "center", 800);
}

function drawGold(ctx: CanvasRenderingContext2D, s: DownhillState, cam: number, tick: number, still: boolean): void {
  for (let i = 0; i < s.plan.gold.length; i++) {
    if (s.got & (1 << i)) continue;
    const f = s.plan.gold[i]!;
    const y = sy(f.y, cam);
    if (y < DH_TOP - 20 || y > DH_H + 20) continue;
    const pulse = still ? 0.5 : 0.5 + 0.5 * Math.sin((tick + i * 13) / 9);
    ctx.fillStyle = `rgba(242,199,92,${0.18 + 0.2 * pulse})`;
    ctx.beginPath();
    ctx.arc(f.x, y, DH_GOLD_R + 1, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = GOLD;
    ctx.beginPath();
    ctx.arc(f.x, y, DH_GOLD_R - 1, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = GOLD_DEEP;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    // A tiny pennant inside the disc.
    ctx.fillStyle = INK;
    ctx.fillRect(f.x - 2, y - 4, 1.4, 8);
    ctx.beginPath();
    ctx.moveTo(f.x - 0.6, y - 4);
    ctx.lineTo(f.x + 4, y - 2);
    ctx.lineTo(f.x - 0.6, y);
    ctx.closePath();
    ctx.fill();
  }
}

function drawSkier(ctx: CanvasRenderingContext2D, s: DownhillState): void {
  const x = s.px / 256;
  const y = DH_TOP + DH_CAM;
  // Heading from the speeds (display only).
  const ang = Math.atan2(s.vx, s.vy);
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = "rgba(11,18,32,0.22)";
  ctx.beginPath();
  ctx.ellipse(3, 4, DH_SKIER_R, DH_SKIER_R * 0.75, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.rotate(-ang);
  // Skis: two short planks inside the collision circle (+1 px).
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.2;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(-3, -DH_SKIER_R);
  ctx.lineTo(-3, DH_SKIER_R);
  ctx.moveTo(3, -DH_SKIER_R);
  ctx.lineTo(3, DH_SKIER_R);
  ctx.stroke();
  // Body and helmet.
  ctx.fillStyle = GOLD;
  ctx.beginPath();
  ctx.ellipse(0, 0, 5.5, 4.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.arc(0, 2.5, 2.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawSpray(ctx: CanvasRenderingContext2D, s: DownhillState, still: boolean): void {
  if (still) return;
  const carve = Math.abs(s.vx) / 256;
  if (carve < 1.6) return;
  const x = s.px / 256;
  const y = DH_TOP + DH_CAM;
  const side = s.vx > 0 ? -1 : 1;
  ctx.fillStyle = "rgba(255,255,255,0.85)";
  for (let k = 0; k < 6; k++) {
    const h = artHash(s.tick, k);
    const dx = side * (DH_SKIER_R + 2 + (h % 7));
    const dy = -2 - ((h >>> 5) % 9);
    ctx.fillRect(x + dx, y + dy, 2, 2);
  }
}

function drawLeanMeter(ctx: CanvasRenderingContext2D, s: DownhillState): void {
  // A small lean gauge at the foot of the view (what the phone is sending).
  const cx = DH_W / 2;
  const y = DH_H - 18;
  const w = 110;
  ctx.fillStyle = "rgba(11,18,32,0.35)";
  ctx.fillRect(cx - w / 2, y - 3, w, 6);
  ctx.fillStyle = "rgba(11,18,32,0.6)";
  ctx.fillRect(cx - 1, y - 6, 2, 12);
  const k = s.lean / DH_LEAN_MAX;
  ctx.fillStyle = GOLD;
  ctx.beginPath();
  ctx.arc(cx + (k * w) / 2, y, 6, 0, Math.PI * 2);
  ctx.fill();
}

function drawHud(ctx: CanvasRenderingContext2D, s: DownhillState): void {
  const W = DH_W;
  ctx.fillStyle = "rgba(11,18,32,0.96)";
  ctx.fillRect(0, 0, W, DH_TOP);
  ctx.fillStyle = "rgba(242,199,92,0.5)";
  ctx.fillRect(0, DH_TOP - 1, W, 1);
  text(ctx, String(downhillPartsSum(s)), 14, 25, 24, TEXT, "left", 900);
  text(ctx, "SCORE", 14, 48, 11, DIM, "left");
  text(ctx, `${s.passed}/${DH_GATES}`, W / 2 - 50, 25, 18, s.missed ? TEXT : GREEN, "center", 900);
  text(ctx, s.missed ? `GATES · ${s.missed} MISSED` : "GATES", W / 2 - 50, 48, 11, s.missed ? RED : DIM, "center");
  text(ctx, `${s.gold}/${DH_GOLD}`, W / 2 + 40, 25, 18, GOLD, "center", 900);
  text(ctx, "GOLD", W / 2 + 40, 48, 11, DIM, "center");
  const kmh = Math.round((s.vy * 54) / 1280);
  text(ctx, `${kmh}`, W - 14, 25, 22, TEXT, "right", 900);
  text(ctx, "KM/H", W - 14, 48, 11, DIM, "right");
}

/** The whole frame. */
export function drawDownhill(ctx: CanvasRenderingContext2D, s: DownhillState, size: CanvasSize): void {
  const W = DH_W;
  const H = DH_H;
  const still = reducedMotion();
  const tick = s.tick;
  ctx.save();
  ctx.scale(size.width / W, size.height / H);
  paintSlope(ctx, W, H);
  const cam = downhillCamY(s);

  ctx.save();
  ctx.beginPath();
  ctx.rect(0, DH_TOP, W, H - DH_TOP);
  ctx.clip();
  drawTrees(ctx, cam);
  drawSparkle(ctx, cam, still);
  drawFences(ctx);
  // The start line, before the run starts moving away.
  const startY = sy(0, cam);
  if (startY > DH_TOP - 10) {
    ctx.fillStyle = "rgba(11,18,32,0.35)";
    ctx.fillRect(DH_FENCE_L - DH_SKIER_R, startY + DH_SKIER_R + 2, DH_FENCE_R - DH_FENCE_L + 2 * DH_SKIER_R, 3);
  }
  drawFinish(ctx, s, cam);
  for (let i = 0; i < DH_GATES; i++) drawGate(ctx, s, i, cam);
  drawGold(ctx, s, cam, tick, still);
  drawSpray(ctx, s, still);
  drawSkier(ctx, s);

  // Pops: gate, missed, pole, gold, fence, finish.
  for (const p of s.pops) {
    const age = tick - p.t;
    if (age < 0 || age > 50) continue;
    const a = clamp01(1 - age / 50);
    const rise = still ? 0 : age * 0.6;
    const py = sy(p.y, cam) - 18 - rise;
    ctx.globalAlpha = a;
    if (p.k === 1) popText(ctx, "GATE", p.x, py, 14, GREEN);
    else if (p.k === 2) popText(ctx, "MISSED", p.x, py, 16, RED);
    else if (p.k === 3) popText(ctx, "POLE!", p.x, py, 16, RED);
    else if (p.k === 4) popText(ctx, `+${DH_GOLD_EACH}`, p.x, py, 18, GOLD);
    else if (p.k === 5) popText(ctx, "FENCE", p.x, sy(p.y, cam) - 10 - rise, 13, ORANGE);
    ctx.globalAlpha = 1;
  }
  drawLeanMeter(ctx, s);
  ctx.restore();

  if (s.ended === 1) {
    popText(ctx, "FINISHED", W / 2, H * 0.36, 32, GOLD);
    popText(ctx, `${downhillSeconds(s.endTick)} · par ${downhillSeconds(s.plan.par)}`, W / 2, H * 0.36 + 34, 16, TEXT);
  } else if (s.ended === 2) {
    popText(ctx, "TIME", W / 2, H * 0.36, 32, RED);
    popText(ctx, `${DH_RUN_TICKS / 60} s on the clock`, W / 2, H * 0.36 + 32, 15, TEXT);
  } else if (tick < 200 && s.acted === 0) {
    ctx.globalAlpha = clamp01(1 - tick / 200) + 0.3;
    popText(ctx, "DRAG LEFT OR RIGHT TO LEAN", W / 2, H - 70, 16, GOLD);
    ctx.globalAlpha = 1;
  }
  drawHud(ctx, s);
  ctx.restore();
}

/** The sim game with this art (what the stage and stills draw). */
export function downhillArtGame(level?: Level | null): ArcadeGame<DownhillState, ArcadeInputEvent | null> {
  return { ...downhillGameFor(level), draw: drawDownhill };
}
