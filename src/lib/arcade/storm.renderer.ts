/**
 * The Storm's art (stormRev 1; docs/arcade-standard/storm.md). Display only: drawn from the state alone (cosmetic
 * flicker and rain from a hash of the tick, never Math.random), so a still or a replay draws the same frame. Never
 * imported by the sim or the server replay.
 *
 * The bounds rule: every threat is drawn on exactly the shape it collides with (the bolt's strip, the orange spark's
 * circle, the ring's band, the wall's two bars; glows are soft light outside them), the spark is drawn at its collision
 * radius, and a gold cell inside its pickup circle.
 *
 * Joulz's look: a near-black night with a storm sky that warms as the storm rises, gold #F2C75C for the spark, the
 * cells and the warnings, cyan for lightning and close calls, red for the rings, the walls and hits, orange for the
 * sparks. Close calls are the big moment (the prototype's notes): a cyan shock ring round the spark, a cyan edge flash
 * and "CLOSE!" large.
 */
import type { ArcadeGame, ArcadeInputEvent, CanvasSize } from "./engine";
import type { Level } from "@/lib/levels/levels";
import { artHash, reducedMotion } from "./art.renderer";
import { worldContinuedScene } from "./worldContinued.renderer";
import {
  stormGameFor, stormLive, stormPartsSum, stormStage, stormSurvived, stormThreatAt, stormWindowFrom, STORM_BOLT, STORM_CELL_R, STORM_CLOSE_EACH,
  STORM_F_SPENT, STORM_H, STORM_ORB, STORM_ORB_R, STORM_RING, STORM_RING_TH, STORM_RISE_TICKS, STORM_RUN_TICKS, STORM_SPARK_R, STORM_TOP, STORM_W, STORM_WALL_TH,
  STORM_WALL_Y0, STORM_CLOSE, STORM_LANES, STORM_LANE_COUNT, STORM_SWEEP, stormLaneBand, type StormState, type StormThreat,
} from "./storm";

export const STORM_WORLD_W = STORM_W;
export const STORM_WORLD_H = STORM_H;
export const STORM_BG = "#07070A";

const GOLD = "#F2C75C";
const GOLD_PALE = "#FFF3CF";
const CYAN = "#4FE3FF";
const RED = "#FF4D5E";
const ORANGE = "#FF7A3C";
const TEXT = "#F5F5F7";
const DIM = "#9A9AAB";
const FONT = "Archivo, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif";

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);

function text(ctx: CanvasRenderingContext2D, s: string, x: number, y: number, size: number, colour: string, align: CanvasTextAlign = "center", weight = 800): void {
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = "middle";
  ctx.fillStyle = colour;
  ctx.fillText(s, x, y);
}

/** Text with a dark outline, for pops over the storm. */
function popText(ctx: CanvasRenderingContext2D, s: string, x: number, y: number, size: number, colour: string): void {
  ctx.font = `900 ${size}px ${FONT}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.lineWidth = 5;
  ctx.strokeStyle = "rgba(7,7,10,0.85)";
  ctx.strokeText(s, x, y);
  ctx.fillStyle = colour;
  ctx.fillText(s, x, y);
}

/** The static night behind the storm (also carried past the world's edges by the scene). */
function paintSky(ctx: CanvasRenderingContext2D, W: number, H: number, warmth: number): void {
  ctx.fillStyle = STORM_BG;
  ctx.fillRect(0, 0, W, H);
  if (typeof ctx.createLinearGradient === "function") {
    const sky = ctx.createLinearGradient(0, 0, 0, H * 0.7);
    sky.addColorStop(0, `rgba(${40 + Math.round(warmth * 50)},${30 + Math.round(warmth * 10)},${70 - Math.round(warmth * 20)},0.55)`);
    sky.addColorStop(1, "rgba(7,7,10,0)");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H * 0.7);
  }
  ctx.strokeStyle = "rgba(242,199,92,0.05)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let y = STORM_TOP + 40; y < H; y += 40) {
    ctx.moveTo(0, y + 0.5);
    ctx.lineTo(W, y + 0.5);
  }
  for (let x = 39; x < W; x += 39) {
    ctx.moveTo(x + 0.5, STORM_TOP);
    ctx.lineTo(x + 0.5, H);
  }
  ctx.stroke();
}

/** The scene round the world (painted per size, never per frame): the night carried on. */
export const stormScene = worldContinuedScene(`storm-night:${STORM_W}x${STORM_H}`, (c) => paintSky(c, STORM_W, STORM_H, 0));

/** A bolt's jagged path, inside its strip (each point at most w/2 − 2 off the centre). */
function zig(ctx: CanvasRenderingContext2D, x: number, y0: number, y1: number, w: number, seed: number): void {
  const n = Math.max(6, Math.floor((y1 - y0) / 28));
  const reach = Math.max(1, w / 2 - 2);
  ctx.beginPath();
  for (let i = 0; i <= n; i++) {
    const h = artHash(seed, i);
    const off = i === 0 || i === n ? 0 : ((h % 1000) / 500 - 1) * reach;
    const y = y0 + ((y1 - y0) * i) / n;
    if (i === 0) ctx.moveTo(x + off, y);
    else ctx.lineTo(x + off, y);
  }
  ctx.stroke();
}

/** A lane's band in world px, cut to the arena. */
function laneRect(rows: boolean, i: number): [number, number] {
  const [a, b] = stormLaneBand(rows, i);
  return [Math.max(a / 256, rows ? STORM_TOP : 0), Math.min(b / 256, rows ? STORM_H : STORM_W)];
}

/** A lane pattern: the lit lanes flicker gold (faster as the strike nears) and the safe lanes are outlined in cyan;
 * then every lit lane strikes at once. Each lit lane is drawn exactly over its collision band. */
function drawLanes(ctx: CanvasRenderingContext2D, th: StormThreat, tick: number, index: number, still: boolean): void {
  const rows = th.x === 1;
  const W = STORM_W;
  const H = STORM_H;
  const rect = (a: number, b: number) => (rows ? ctx.fillRect(0, a, W, b - a) : ctx.fillRect(a, STORM_TOP, b - a, H - STORM_TOP));
  if (tick < th.go) {
    const k = clamp01((tick - th.t0) / Math.max(1, th.go - th.t0));
    const rate = 2 + Math.floor(k * 6);
    const on = still || Math.floor(tick / Math.max(1, 8 - rate)) % 2 === 0;
    for (let i = 0; i < STORM_LANE_COUNT; i++) {
      const [a, b] = laneRect(rows, i);
      if (th.w & (1 << i)) {
        ctx.fillStyle = `rgba(242,199,92,${(0.05 + k * (on ? 0.22 : 0.1)).toFixed(3)})`;
        rect(a, b);
      } else {
        // The safe lane: a cyan outline and chevrons pointing into it.
        ctx.strokeStyle = `rgba(79,227,255,${(0.45 + 0.45 * k).toFixed(3)})`;
        ctx.lineWidth = 2;
        ctx.setLineDash([8, 6]);
        if (rows) ctx.strokeRect(1, a + 1, W - 2, b - a - 2);
        else ctx.strokeRect(a + 1, STORM_TOP + 1, b - a - 2, H - STORM_TOP - 2);
        ctx.setLineDash([]);
        ctx.fillStyle = CYAN;
        const m = (a + b) / 2;
        for (let j = 0; j < 3; j++) {
          const along = rows ? 70 + j * 125 : STORM_TOP + 110 + j * 190;
          ctx.beginPath();
          if (rows) {
            ctx.moveTo(along, m - 10);
            ctx.lineTo(along + 8, m);
            ctx.lineTo(along, m + 10);
          } else {
            ctx.moveTo(m - 10, along);
            ctx.lineTo(m, along + 8);
            ctx.lineTo(m + 10, along);
          }
          ctx.lineWidth = 3;
          ctx.strokeStyle = CYAN;
          ctx.stroke();
        }
      }
    }
    return;
  }
  const al = clamp01(1 - (tick - th.go) / (th.end - th.go + 10));
  ctx.save();
  ctx.globalAlpha = al;
  for (let i = 0; i < STORM_LANE_COUNT; i++) {
    if (!(th.w & (1 << i))) continue;
    const [a, b] = laneRect(rows, i);
    ctx.fillStyle = "rgba(180,230,255,0.30)";
    rect(a, b);
    ctx.save();
    if (rows) {
      // A row's bolt runs across: draw the column bolt turned a quarter.
      ctx.translate(0, (a + b) / 2);
      ctx.rotate(-Math.PI / 2);
      ctx.translate(0, 0);
    }
    ctx.shadowColor = CYAN;
    ctx.shadowBlur = 18;
    ctx.strokeStyle = "#FFFFFF";
    ctx.lineWidth = 3;
    ctx.lineJoin = "round";
    if (rows) zig(ctx, 0, 0, W, b - a, index * 31 + i * 7 + Math.floor(tick / 3));
    else zig(ctx, (a + b) / 2, STORM_TOP, H, b - a, index * 31 + i * 7 + Math.floor(tick / 3));
    ctx.restore();
  }
  ctx.restore();
}

/** A closing ring: its start circle (dashed red, arrows pointing in) and its gold pocket warn; then the band closes in
 * on the pocket and holds there. The band is drawn exactly over its collision band. */
function drawClosing(ctx: CanvasRenderingContext2D, th: StormThreat, tick: number, still: boolean): void {
  const x = th.x / 256;
  const y = th.y / 256;
  const r0 = th.w / 256;
  const pocket = th.vx / 256;
  const k = tick < th.go ? clamp01((tick - th.t0) / Math.max(1, th.go - th.t0)) : 1;
  ctx.fillStyle = `rgba(242,199,92,${(0.08 + 0.1 * k).toFixed(3)})`;
  ctx.beginPath();
  ctx.arc(x, y, Math.max(0, pocket - STORM_RING_TH / 2), 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = `rgba(242,199,92,${(0.45 + 0.4 * k).toFixed(3)})`;
  ctx.lineWidth = 2;
  ctx.setLineDash([5, 5]);
  ctx.beginPath();
  ctx.arc(x, y, Math.max(0, pocket - STORM_RING_TH / 2), 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  if (tick < th.go) {
    // The doomed ground (warning only): a faint red wash between the pocket and the start circle.
    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y, r0, 0, Math.PI * 2);
    ctx.arc(x, y, Math.max(0, pocket), 0, Math.PI * 2, true);
    ctx.fillStyle = `rgba(255,77,94,${(0.04 + 0.1 * k).toFixed(3)})`;
    ctx.fill();
    ctx.restore();
    ctx.font = "800 11px Archivo, system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = GOLD;
    ctx.fillText("SAFE", x, y);
    ctx.setLineDash([6, 8]);
    ctx.strokeStyle = `rgba(255,77,94,${(0.3 + 0.55 * k * (still ? 1 : Math.floor(tick / 5) % 2 ? 1 : 0.7)).toFixed(3)})`;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(x, y, r0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = RED;
    for (let j = 0; j < 12; j++) {
      const ang = (j * Math.PI) / 6;
      const rr = r0 - 6 - k * 14;
      const ax = x + Math.cos(ang) * rr;
      const ay = y + Math.sin(ang) * rr;
      if (ax < 6 || ax > STORM_W - 6 || ay < STORM_TOP + 6 || ay > STORM_H - 6) continue;
      ctx.save();
      ctx.translate(ax, ay);
      ctx.rotate(ang + Math.PI);
      ctx.beginPath();
      ctx.moveTo(8, 0);
      ctx.lineTo(-5, -6);
      ctx.lineTo(-5, 6);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    return;
  }
  const rad = stormThreatAt(th, tick).rad / 256;
  const fade = tick > th.end - 10 ? clamp01((th.end - tick) / 10) : 1;
  ctx.save();
  ctx.globalAlpha = fade;
  ctx.shadowColor = RED;
  ctx.shadowBlur = 16;
  ctx.strokeStyle = "rgba(255,140,150,0.95)";
  ctx.lineWidth = STORM_RING_TH;
  ctx.beginPath();
  ctx.arc(x, y, rad, 0, Math.PI * 2);
  ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = "#FFFFFF";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(x, y, rad, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

/** A sideways sweep: a red edge strip with the gap marked in gold warns on the side it comes from, then a wall with one
 * gap crosses the arena. The bars are drawn exactly over their collision boxes. */
function drawSweep(ctx: CanvasRenderingContext2D, th: StormThreat, tick: number, still: boolean): void {
  const gy = th.y / 256;
  const gw = th.w;
  const fromLeft = th.vx > 0;
  if (tick < th.go) {
    const k = clamp01((tick - th.t0) / Math.max(1, th.go - th.t0));
    const ex = fromLeft ? 1 : STORM_W - 4;
    ctx.fillStyle = `rgba(255,77,94,${(0.25 + 0.5 * k * (still ? 1 : Math.floor(tick / 5) % 2 ? 1 : 0.6)).toFixed(3)})`;
    ctx.fillRect(ex, STORM_TOP, 3, gy - gw / 2 - STORM_TOP);
    ctx.fillRect(ex, gy + gw / 2, 3, STORM_H - (gy + gw / 2));
    ctx.fillStyle = GOLD;
    const len = 12 + k * 8;
    const gx = fromLeft ? 1 : STORM_W - 1 - len;
    ctx.fillRect(gx, gy - gw / 2 - 2, len, 2);
    ctx.fillRect(gx, gy + gw / 2, len, 2);
    // Arrows along the wall's edge, pointing the way it will cross.
    ctx.fillStyle = RED;
    const ax = fromLeft ? 12 + k * 10 : STORM_W - 12 - k * 10;
    for (let ay = STORM_TOP + 40; ay < STORM_H - 20; ay += 80) {
      if (Math.abs(ay - gy) < gw / 2 + 12) continue;
      ctx.beginPath();
      ctx.moveTo(ax + (fromLeft ? 9 : -9), ay);
      ctx.lineTo(ax + (fromLeft ? -5 : 5), ay - 7);
      ctx.lineTo(ax + (fromLeft ? -5 : 5), ay + 7);
      ctx.closePath();
      ctx.fill();
    }
    return;
  }
  const x = stormThreatAt(th, tick).x / 256;
  if (x < -STORM_WALL_TH || x > STORM_W + STORM_WALL_TH) return;
  const half = STORM_WALL_TH / 2;
  ctx.save();
  ctx.shadowColor = RED;
  ctx.shadowBlur = 14;
  ctx.fillStyle = "rgba(255,77,94,0.92)";
  ctx.fillRect(x - half, STORM_TOP, STORM_WALL_TH, gy - gw / 2 - STORM_TOP);
  ctx.fillRect(x - half, gy + gw / 2, STORM_WALL_TH, STORM_H - (gy + gw / 2));
  ctx.restore();
  ctx.fillStyle = "rgba(255,255,255,0.85)";
  for (let y = STORM_TOP + ((tick * 3) % 22); y < STORM_H; y += 22) if (Math.abs(y + 4.5 - gy) > gw / 2 + 5) ctx.fillRect(x - 1, y, 2, 9);
  ctx.fillStyle = GOLD;
  ctx.fillRect(x - half, gy - gw / 2 - 3, STORM_WALL_TH, 3);
  ctx.fillRect(x - half, gy + gw / 2, STORM_WALL_TH, 3);
}

function drawThreat(ctx: CanvasRenderingContext2D, th: StormThreat, tick: number, index: number, still: boolean): void {
  const W = STORM_W;
  const H = STORM_H;
  if (th.k === STORM_BOLT) {
    const x = th.x / 256;
    const w = th.w;
    if (tick < th.go) {
      const k = clamp01((tick - th.t0) / Math.max(1, th.go - th.t0));
      // Flickers faster as the strike nears (a hash of the tick, so stills are stable).
      const rate = 2 + Math.floor(k * 6);
      const on = still || Math.floor(tick / Math.max(1, 8 - rate)) % 2 === 0;
      ctx.fillStyle = `rgba(242,199,92,${(0.05 + k * (on ? 0.2 : 0.1)).toFixed(3)})`;
      ctx.fillRect(x - w / 2, STORM_TOP, w, H - STORM_TOP);
      ctx.setLineDash([6, 8]);
      ctx.strokeStyle = `rgba(242,199,92,${(0.35 + k * 0.5).toFixed(3)})`;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(x - w / 2, STORM_TOP);
      ctx.lineTo(x - w / 2, H);
      ctx.moveTo(x + w / 2, STORM_TOP);
      ctx.lineTo(x + w / 2, H);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = GOLD;
      ctx.beginPath();
      ctx.moveTo(x - 9, STORM_TOP + 2);
      ctx.lineTo(x + 9, STORM_TOP + 2);
      ctx.lineTo(x, STORM_TOP + 14 + k * 6);
      ctx.fill();
      return;
    }
    const a = clamp01(1 - (tick - th.go) / (th.end - th.go + 10));
    ctx.save();
    ctx.globalAlpha = a;
    ctx.fillStyle = "rgba(180,230,255,0.28)";
    ctx.fillRect(x - w / 2, STORM_TOP, w, H - STORM_TOP);
    ctx.shadowColor = CYAN;
    ctx.shadowBlur = 22;
    ctx.strokeStyle = "#FFFFFF";
    ctx.lineWidth = 4;
    ctx.lineJoin = "round";
    zig(ctx, x, STORM_TOP, H, w, index * 31 + Math.floor(tick / 3));
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = CYAN;
    zig(ctx, x, STORM_TOP, H, w, index * 31 + 7 + Math.floor(tick / 3));
    ctx.restore();
    return;
  }
  if (th.k === STORM_ORB) {
    const dir = Math.hypot(th.vx, th.vy) || 1;
    const ux = th.vx / dir;
    const uy = th.vy / dir;
    if (tick < th.go) {
      // The warning: an arrow just inside the arena where it will come in, pointing its way.
      const k = clamp01((tick - th.t0) / Math.max(1, th.go - th.t0));
      const ex = Math.min(W - 16, Math.max(16, th.x / 256 + ux * 26));
      const ey = Math.min(H - 16, Math.max(STORM_TOP + 16, th.y / 256 + uy * 26));
      ctx.save();
      ctx.translate(ex, ey);
      ctx.rotate(Math.atan2(uy, ux));
      ctx.globalAlpha = 0.45 + 0.55 * (still ? 1 : Math.floor(tick / 4) % 2);
      ctx.fillStyle = ORANGE;
      ctx.beginPath();
      ctx.moveTo(10 + k * 4, 0);
      ctx.lineTo(-8, -8);
      ctx.lineTo(-4, 0);
      ctx.lineTo(-8, 8);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      return;
    }
    const at = stormThreatAt(th, tick);
    const x = at.x / 256;
    const y = at.y / 256;
    ctx.strokeStyle = "rgba(255,122,60,0.35)";
    ctx.lineWidth = STORM_ORB_R;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(x - ux * 4, y - uy * 4);
    ctx.lineTo(x - (th.vx / 256) * 7, y - (th.vy / 256) * 7);
    ctx.stroke();
    ctx.lineCap = "butt";
    ctx.save();
    ctx.shadowColor = ORANGE;
    ctx.shadowBlur = 16;
    ctx.fillStyle = ORANGE;
    ctx.beginPath();
    ctx.arc(x, y, STORM_ORB_R, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = "#FFE0C8";
    ctx.beginPath();
    ctx.arc(x, y, STORM_ORB_R * 0.45, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  if (th.k === STORM_RING) {
    const x = th.x / 256;
    const y = th.y / 256;
    if (tick < th.go) {
      const k = clamp01((tick - th.t0) / Math.max(1, th.go - th.t0));
      // The ring's reach, so a player can read where is safe.
      ctx.setLineDash([3, 7]);
      ctx.strokeStyle = `rgba(255,77,94,${(0.18 + 0.3 * k).toFixed(3)})`;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(x, y, th.w / 256 + STORM_RING_TH / 2, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([4, 6]);
      ctx.strokeStyle = `rgba(255,77,94,${(0.3 + 0.6 * k).toFixed(3)})`;
      ctx.lineWidth = 2;
      const pulse = still ? 0.5 : (Math.sin(tick * 0.23) + 1) / 2;
      ctx.beginPath();
      ctx.arc(x, y, 14 + 18 * pulse * pulse, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = RED;
      ctx.beginPath();
      ctx.arc(x, y, 4 + k * 4, 0, Math.PI * 2);
      ctx.fill();
      return;
    }
    const rad = stormThreatAt(th, tick).rad / 256;
    if (rad <= 0) return;
    ctx.save();
    ctx.shadowColor = RED;
    ctx.shadowBlur = 14;
    ctx.strokeStyle = "rgba(255,140,150,0.95)";
    ctx.lineWidth = STORM_RING_TH;
    ctx.beginPath();
    ctx.arc(x, y, rad, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
    ctx.strokeStyle = "#FFFFFF";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, y, rad, 0, Math.PI * 2);
    ctx.stroke();
    return;
  }
  if (th.k === STORM_LANES) {
    drawLanes(ctx, th, tick, index, still);
    return;
  }
  if (th.k === STORM_CLOSE) {
    drawClosing(ctx, th, tick, still);
    return;
  }
  if (th.k === STORM_SWEEP) {
    drawSweep(ctx, th, tick, still);
    return;
  }
  // A wall: the gap marker warns at the top, then the bars sweep down.
  const gx = th.x / 256;
  const gw = th.w;
  if (tick < th.go) {
    const k = clamp01((tick - th.t0) / Math.max(1, th.go - th.t0));
    ctx.fillStyle = `rgba(255,77,94,${(0.25 + 0.5 * k * (still ? 1 : Math.floor(tick / 5) % 2 ? 1 : 0.6)).toFixed(3)})`;
    ctx.fillRect(0, STORM_TOP + 1, gx - gw / 2, 3);
    ctx.fillRect(gx + gw / 2, STORM_TOP + 1, W - (gx + gw / 2), 3);
    ctx.fillStyle = GOLD;
    ctx.fillRect(gx - gw / 2 - 2, STORM_TOP + 1, 2, 12 + k * 8);
    ctx.fillRect(gx + gw / 2, STORM_TOP + 1, 2, 12 + k * 8);
    return;
  }
  const y = stormThreatAt(th, tick).y / 256;
  if (y < STORM_WALL_Y0) return;
  const half = STORM_WALL_TH / 2;
  ctx.save();
  ctx.shadowColor = RED;
  ctx.shadowBlur = 14;
  ctx.fillStyle = "rgba(255,77,94,0.92)";
  ctx.fillRect(0, y - half, gx - gw / 2, STORM_WALL_TH);
  ctx.fillRect(gx + gw / 2, y - half, W - (gx + gw / 2), STORM_WALL_TH);
  ctx.restore();
  ctx.fillStyle = "rgba(255,255,255,0.85)";
  for (let x = (tick * 3) % 22; x < W; x += 22) if (Math.abs(x + 4.5 - gx) > gw / 2 + 5) ctx.fillRect(x, y - 1, 9, 2);
  ctx.fillStyle = GOLD;
  ctx.fillRect(gx - gw / 2 - 3, y - half, 3, STORM_WALL_TH);
  ctx.fillRect(gx + gw / 2, y - half, 3, STORM_WALL_TH);
}

function drawLives(ctx: CanvasRenderingContext2D, x: number, y: number, on: boolean): void {
  ctx.fillStyle = on ? GOLD : "#2A2A33";
  ctx.beginPath();
  ctx.moveTo(x + 2, y - 11);
  ctx.lineTo(x - 6, y + 2);
  ctx.lineTo(x, y + 2);
  ctx.lineTo(x - 3, y + 11);
  ctx.lineTo(x + 7, y - 3);
  ctx.lineTo(x + 1, y - 3);
  ctx.closePath();
  ctx.fill();
}

function drawHud(ctx: CanvasRenderingContext2D, s: StormState): void {
  const W = STORM_W;
  ctx.fillStyle = "rgba(7,7,10,0.92)";
  ctx.fillRect(0, 0, W, STORM_TOP);
  ctx.fillStyle = "rgba(242,199,92,0.35)";
  ctx.fillRect(0, STORM_TOP - 1, W, 1);
  ctx.fillStyle = "#1B1B23";
  ctx.fillRect(0, 0, W, 4);
  ctx.fillStyle = GOLD;
  ctx.fillRect(0, 0, (W * Math.min(STORM_RUN_TICKS, stormSurvived(s))) / STORM_RUN_TICKS, 4);
  const tenths = Math.floor(stormSurvived(s) / 6);
  text(ctx, `${Math.floor(tenths / 10)}.${tenths % 10}`, W / 2, 26, 28, GOLD, "center", 900);
  text(ctx, `SURVIVED · STORM ${stormStage(s.tick)}`, W / 2, 48, 11, DIM);
  text(ctx, String(Math.max(0, Math.min(200, stormPartsSum(s)))), 14, 26, 22, TEXT, "left", 900);
  text(ctx, `SCORE · CLOSE ${s.closes}`, 14, 48, 11, DIM, "left");
  for (let i = 0; i < s.lv.hits; i++) drawLives(ctx, W - 22 - i * 20, 26, i < s.lv.hits - s.hits);
  text(ctx, "HITS LEFT", W - 14, 48, 11, DIM, "right");
}

/** The whole frame. */
export function drawStorm(ctx: CanvasRenderingContext2D, s: StormState, size: CanvasSize): void {
  const W = STORM_W;
  const H = STORM_H;
  const still = reducedMotion();
  const tick = s.tick;
  ctx.save();
  ctx.scale(size.width / W, size.height / H);
  const stage = stormStage(tick);
  paintSky(ctx, W, H, (stage - 1) / 4);

  ctx.save();
  ctx.beginPath();
  ctx.rect(0, STORM_TOP, W, H - STORM_TOP);
  ctx.clip();

  // Rain, heavier as the storm rises (a hash of the drop and the tick).
  if (!still) {
    ctx.strokeStyle = "rgba(150,170,220,0.13)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    const drops = 30 + stage * 10;
    for (let i = 0; i < drops; i++) {
      const h = artHash(i, 77);
      const sp = 5 + (h % 7);
      const y = STORM_TOP + ((((h >>> 8) % 800) + tick * sp) % (H - STORM_TOP + 40)) - 20;
      const x = ((h >>> 3) % W + tick) % W;
      ctx.moveTo(x, y);
      ctx.lineTo(x - 3, y + 8 + (h % 12));
    }
    ctx.stroke();
  }

  // Gold cells.
  for (let c = 0; c < s.plan.cells.length; c++) {
    const cell = s.plan.cells[c]!;
    if (tick < cell.t0 || tick > cell.end || s.got & (1 << c)) continue;
    const left = cell.end - tick;
    const alpha = left < 70 && !still ? (Math.floor(tick / 4) % 2 ? 1 : 0.35) : 1;
    const x = cell.x / 256;
    const y = cell.y / 256;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(x, y);
    ctx.rotate(still ? Math.PI / 4 : (tick - cell.t0) * 0.025);
    ctx.shadowColor = GOLD;
    ctx.shadowBlur = 16;
    ctx.fillStyle = GOLD;
    // A square whose corners sit on the pickup circle's edge.
    const half = STORM_CELL_R * 0.7;
    ctx.fillRect(-half, -half, half * 2, half * 2);
    ctx.shadowBlur = 0;
    ctx.fillStyle = GOLD_PALE;
    ctx.fillRect(-3, -3, 6, 6);
    ctx.restore();
  }

  // The storm: warnings and live threats in the window.
  const plan = s.plan;
  for (let i = stormWindowFrom(plan, tick); i < plan.threats.length; i++) {
    const th = plan.threats[i]!;
    if (th.t0 > tick) break;
    if (tick > th.end) continue;
    if (th.k === STORM_ORB && (s.tf[i] ?? 0) & STORM_F_SPENT && stormLive(th, tick)) continue;
    drawThreat(ctx, th, tick, i, still);
  }

  // The spark.
  const px = s.px / 256;
  const py = s.py / 256;
  if (s.ended !== 2) {
    const dx = s.tx - px;
    const dy = s.ty - py;
    const d = Math.hypot(dx, dy);
    if (d > 1) {
      // A short trail behind the way it is moving.
      const ux = dx / d;
      const uy = dy / d;
      for (let i = 1; i <= 5; i++) {
        ctx.fillStyle = `rgba(242,199,92,${(0.3 - i * 0.05).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(px - ux * i * 6, py - uy * i * 6, STORM_SPARK_R * (1 - i * 0.15), 0, Math.PI * 2);
        ctx.fill();
      }
    }
    const blink = s.cover > 0 && !still && Math.floor(s.cover / 4) % 2 === 0;
    if (!blink) {
      ctx.save();
      ctx.shadowColor = GOLD;
      ctx.shadowBlur = 24;
      ctx.fillStyle = GOLD;
      ctx.beginPath();
      ctx.arc(px, py, STORM_SPARK_R, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      ctx.fillStyle = "#FFFFFF";
      ctx.beginPath();
      ctx.arc(px, py, STORM_SPARK_R * 0.45, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = "rgba(242,199,92,0.25)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(px, py, STORM_SPARK_R + 7 + (still ? 0 : Math.sin(tick * 0.1) * 2), 0, Math.PI * 2);
    ctx.stroke();
  }

  // Moments.
  for (const p of s.pops) {
    const age = tick - p.t;
    if (age < 0 || age > 70) continue;
    const k = age / 70;
    const rise = still ? 0 : age * 0.5;
    if (p.k === 2) {
      // A close call: the big moment.
      if (!still && age < 24) {
        ctx.strokeStyle = `rgba(79,227,255,${(0.9 * (1 - age / 24)).toFixed(3)})`;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(p.x, p.y, STORM_SPARK_R + 6 + age * 3, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.globalAlpha = clamp01((1 - k) * 1.6);
      popText(ctx, "CLOSE!", p.x, Math.max(STORM_TOP + 20, p.y - 34 - rise), age < 6 ? 30 - age : 24, CYAN);
      popText(ctx, `+${STORM_CLOSE_EACH}`, p.x, Math.max(STORM_TOP + 44, p.y - 10 - rise), 14, CYAN);
      ctx.globalAlpha = 1;
    } else if (p.k === 3) {
      ctx.globalAlpha = clamp01((1 - k) * 1.6);
      if (!still && age < 20) {
        ctx.strokeStyle = `rgba(242,199,92,${(1 - age / 20).toFixed(3)})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(p.x, p.y, STORM_CELL_R + age * 2, 0, Math.PI * 2);
        ctx.stroke();
      }
      popText(ctx, "+2 GOLD", p.x, Math.max(STORM_TOP + 20, p.y - 22 - rise), 18, GOLD);
      ctx.globalAlpha = 1;
    } else if (p.k !== 4) {
      // The last hit is told by the end text alone ("STRUCK DOWN at n s").
      ctx.globalAlpha = clamp01((1 - k) * 1.6);
      const left = s.lv.hits - s.hits;
      popText(ctx, `HIT · ${left} LEFT`, Math.min(W - 80, Math.max(80, p.x)), Math.max(STORM_TOP + 22, p.y - 30 - rise), 22, RED);
      ctx.globalAlpha = 1;
    }
  }
  ctx.restore();

  // Edge flashes: red on a hit, cyan on a close call.
  const sinceHit = tick - s.hitTick;
  if (sinceHit >= 0 && sinceHit < 24) {
    ctx.fillStyle = `rgba(255,77,94,${(0.4 * (1 - sinceHit / 24)).toFixed(3)})`;
    ctx.fillRect(0, STORM_TOP, W, H - STORM_TOP);
  }
  const lastClose = [...s.pops].reverse().find((p) => p.k === 2);
  if (lastClose && !still) {
    const age = tick - lastClose.t;
    if (age >= 0 && age < 18) {
      ctx.strokeStyle = `rgba(79,227,255,${(0.7 * (1 - age / 18)).toFixed(3)})`;
      ctx.lineWidth = 8;
      ctx.strokeRect(4, STORM_TOP + 4, W - 8, H - STORM_TOP - 8);
    }
  }

  // The storm rising, and the end.
  const intoStage = tick % STORM_RISE_TICKS;
  if (tick > STORM_RISE_TICKS - 1 && intoStage < 80 && s.ended === 0) {
    ctx.globalAlpha = clamp01((1 - intoStage / 80) * 1.2);
    popText(ctx, `STORM ${stage}`, W / 2, H * 0.36, 34, GOLD);
    popText(ctx, "RISING", W / 2, H * 0.36 + 30, 14, GOLD);
    ctx.globalAlpha = 1;
  }
  if (s.ended === 1) {
    popText(ctx, "YOU OUTLASTED IT", W / 2, H * 0.4, 28, GOLD);
  } else if (s.ended === 2) {
    popText(ctx, "STRUCK DOWN", W / 2, H * 0.4, 30, RED);
    popText(ctx, `at ${Math.floor(s.endTick / 60)} s`, W / 2, H * 0.4 + 30, 16, TEXT);
  } else if (tick < 180 && s.acted === 0) {
    ctx.globalAlpha = clamp01(1 - tick / 180) + 0.3;
    popText(ctx, "DRAG ANYWHERE TO MOVE", W / 2, H - 70, 16, GOLD);
    ctx.globalAlpha = 1;
  }
  drawHud(ctx, s);
  ctx.restore();
}

/** The sim game with this art (what the stage and stills draw). */
export function stormArtGame(level?: Level | null): ArcadeGame<StormState, ArcadeInputEvent | null> {
  return { ...stormGameFor(level), draw: drawStorm };
}

/* ============================ The reveal's run picture ============================ */

/** The run picture's colours (the legend in the reveal reads them from here, so the DOM never names a colour). */
export const STORM_RUN_COLOURS = { path: GOLD, cell: GOLD, missed: "rgba(242,199,92,0.45)", hit: RED, close: CYAN, spark: GOLD } as const;

/** What the run picture needs (src/lib/duel/storm.ts `stormRunSummary` gives it). */
export interface StormRunPictureData {
  path: readonly { x: number; y: number }[];
  hitMarks: readonly { x: number; y: number }[];
  closeMarks: readonly { x: number; y: number }[];
  cellMarks: readonly { x: number; y: number; taken: boolean }[];
  outlasted: boolean;
  stage: number;
}

/** The arena the picture shows (the world below the HUD band), world px. */
export const STORM_ARENA_H = STORM_H - STORM_TOP;

/**
 * The reveal's picture of a run (display only): the arena in the storm's own night (warmed to the stage the run
 * reached), the spark's path faint in gold, every gold cell that appeared (taken bright, missed as a faint outline),
 * each close call a cyan ring, each hit a numbered red burst, and where the run ended (the spark, or the strike that
 * downed it). Drawn into `size` (CSS px) at the arena's own shape, centred.
 */
export function drawStormRunPicture(ctx: CanvasRenderingContext2D, d: StormRunPictureData, size: CanvasSize): void {
  const scale = Math.min(size.width / STORM_W, size.height / STORM_ARENA_H);
  const w = STORM_W * scale;
  const h = STORM_ARENA_H * scale;
  const ox = (size.width - w) / 2;
  const oy = (size.height - h) / 2;
  const X = (x: number) => ox + x * scale;
  const Y = (y: number) => oy + (y - STORM_TOP) * scale;
  ctx.save();
  ctx.clearRect(0, 0, size.width, size.height);
  // The arena: the night at the stage reached, its grid and a gold frame.
  ctx.save();
  ctx.beginPath();
  ctx.rect(ox, oy, w, h);
  ctx.clip();
  ctx.translate(ox, oy - STORM_TOP * scale);
  ctx.scale(scale, scale);
  paintSky(ctx, STORM_W, STORM_H, (Math.max(1, Math.min(5, d.stage)) - 1) / 4);
  ctx.restore();
  ctx.strokeStyle = "rgba(242,199,92,0.35)";
  ctx.lineWidth = 1;
  ctx.strokeRect(ox + 0.5, oy + 0.5, w - 1, h - 1);

  // The path, faint, fading in from the start.
  if (d.path.length > 1) {
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    ctx.lineWidth = 2;
    const n = d.path.length;
    for (let i = 1; i < n; i++) {
      const a = d.path[i - 1]!;
      const b = d.path[i]!;
      ctx.strokeStyle = `rgba(242,199,92,${(0.08 + 0.24 * (i / n)).toFixed(3)})`;
      ctx.beginPath();
      ctx.moveTo(X(a.x), Y(a.y));
      ctx.lineTo(X(b.x), Y(b.y));
      ctx.stroke();
    }
    // The start.
    const s0 = d.path[0]!;
    ctx.strokeStyle = "rgba(245,245,247,0.7)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(X(s0.x), Y(s0.y), 5, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Gold cells: missed ones a faint outline, taken ones bright.
  for (const c of d.cellMarks) {
    ctx.save();
    ctx.translate(X(c.x), Y(c.y));
    ctx.rotate(Math.PI / 4);
    const half = 5.5;
    if (c.taken) {
      ctx.shadowColor = GOLD;
      ctx.shadowBlur = 8;
      ctx.fillStyle = GOLD;
      ctx.fillRect(-half, -half, half * 2, half * 2);
    } else {
      ctx.strokeStyle = STORM_RUN_COLOURS.missed;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(-half, -half, half * 2, half * 2);
    }
    ctx.restore();
  }

  // Close calls: cyan rings.
  for (const c of d.closeMarks) {
    ctx.strokeStyle = CYAN;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(X(c.x), Y(c.y), 7, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Hits: numbered red bursts.
  const placed: [number, number][] = [];
  d.hitMarks.forEach((m, i) => {
    // Held 12 px inside the frame, so a hit at the arena's edge shows its whole burst.
    let x = Math.max(ox + 12, Math.min(ox + w - 12, X(m.x)));
    const y = Math.max(oy + 12, Math.min(oy + h - 12, Y(m.y)));
    // Hits on (nearly) the same spot sit side by side, so every number reads.
    while (placed.some(([px, py]) => Math.abs(px - x) < 20 && Math.abs(py - y) < 20)) x += x > ox + w - 30 ? -22 : 22;
    placed.push([x, y]);
    ctx.save();
    ctx.shadowColor = RED;
    ctx.shadowBlur = 12;
    ctx.fillStyle = RED;
    ctx.beginPath();
    for (let k = 0; k < 16; k++) {
      const r = k % 2 ? 6 : 12;
      const a = (k * Math.PI) / 8;
      if (k === 0) ctx.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
      else ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    text(ctx, String(i + 1), x, y + 0.5, 11, TEXT, "center", 900);
  });

  // Where the run ended: the spark (outlasted, or still going), unless a hit's burst already marks it.
  const end = d.path[d.path.length - 1];
  if (end && (d.outlasted || d.hitMarks.length === 0)) {
    ctx.save();
    ctx.shadowColor = GOLD;
    ctx.shadowBlur = 14;
    ctx.fillStyle = GOLD;
    ctx.beginPath();
    ctx.arc(X(end.x), Y(end.y), 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = "#FFFFFF";
    ctx.beginPath();
    ctx.arc(X(end.x), Y(end.y), 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}
