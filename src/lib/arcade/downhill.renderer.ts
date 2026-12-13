/**
 * Downhill's art (downhillRev 1; docs/arcade-standard/downhill.md). Display only: drawn from the state alone (snow
 * grooming, sparkle and trees from a hash of their place, never Math.random), so a still or a replay draws the same
 * frame. Never imported by the sim or the server replay.
 *
 * The chase camera (Dec 2026, Joe: "the camera just behind and above Captain Joulz skiing down the mountain"): a true
 * 3D view of the night slope from behind and above the skier (downhillView.ts: the course in metres, the camera and
 * what it shows), drawn the way Apex draws its chase view (racing.renderer.ts): the sky and the ridges, the groomed
 * piste falling away ahead between orange fence nets, pines beyond them, the gates and gold flags coming towards you in
 * perspective, snow spray off the skis and speed streaks at the sides. Everything sits where the sim has it: a pole's
 * foot on the pole's place, a flag's foot on the flag's place, the dashed pass line on the line the sim crosses, the
 * fence nets on the fence lines and the skier's feet on the skier's place.
 *
 * Ghosts (later, with live racing): other players' runs will be drawn here as see-through Captain Joulzes, placed from
 * their broadcast positions like Apex's raceGhosts.ts and sorted with the gates and flags in drawView's items (display
 * only: no collisions, no points).
 *
 * The play screen draws the same view on past the world's edges (downhillAmbient, as Apex's racingAmbient and
 * Slipstream's), so the mountain fills the whole screen on every phone with no strip or seam. The HUD is one slim
 * 46 px strip.
 */
import type { ArcadeGame, ArcadeInputEvent, CanvasSize } from "./engine";
import type { Level } from "@/lib/levels/levels";
import type { ArenaAmbient, ArenaSceneView } from "./arenaScene.renderer";
import { artHash, reducedMotion } from "./art.renderer";
import { camSpace, polyPath, project, projectPoly, screenOf, type ChaseCam, type Projected, type V3 } from "./chaseCam";
import {
  downhillGameFor, downhillPartsSum, downhillPoles, downhillSeconds, DH_GATES, DH_GOLD, DH_GOLD_EACH, DH_H, DH_LEAN_MAX, DH_RUN_TICKS, DH_W,
  type DownhillState,
} from "./downhill";
import { downhillCam, dvPoint, dvSnowY, dvX, dvZ, DV_FAR, DV_FENCE_L, DV_FENCE_R, DV_HUD_H, DV_PX_PER_M, DV_SLOPE } from "./downhillView";

export const DOWNHILL_WORLD_W = DH_W;
export const DOWNHILL_WORLD_H = DH_H;
export const DOWNHILL_BG = "#0B1220";

const W = DH_W;
const H = DH_H;
const GOLD = "#F2C75C";
const GOLD_DEEP = "#B8892A";
const RED = "#E8374A";
const BLUE = "#2F6BFF";
const ORANGE = "#FF7A2E";
const INK = "#0B1220";
const TEXT = "#F5F5F7";
const DIM = "#9AA6BA";
const GREEN = "#4CC24A";
const SUIT = "#141A2E";
const SUIT_EDGE = "#06080F";
const FOG = "#1C2A44";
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

/* ================================ Colour and fog ================================ */

const rgbCache = new Map<string, [number, number, number]>();
function rgb(hex: string): [number, number, number] {
  let c = rgbCache.get(hex);
  if (!c) {
    const n = parseInt(hex.slice(1), 16);
    c = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
    rgbCache.set(hex, c);
  }
  return c;
}
function mix(a: string, b: string, t: number): string {
  const p = rgb(a);
  const q = rgb(b);
  const u = clamp01(t);
  return `rgb(${Math.round(p[0] + (q[0] - p[0]) * u)},${Math.round(p[1] + (q[1] - p[1]) * u)},${Math.round(p[2] + (q[2] - p[2]) * u)})`;
}
/** How far into the night a thing `z` metres ahead of the camera is (0 near, 1 at the view's end). */
function fogAt(z: number): number {
  return clamp01((z - 22) / (DV_FAR - 22));
}

/* ================================ The slope ================================ */

const BAND_M = 3;
/** Across the hill (m) the snow is drawn to on each side. */
const SNOW_OUT = 34;
const PISTE_A = "#EAF1FB";
const PISTE_B = "#DCE6F4";
const OFF_A = "#B9C8DE";
const OFF_B = "#B2C2DA";

function fillPoly(ctx: CanvasRenderingContext2D, pts: readonly Projected[], fill: string | CanvasGradient): void {
  ctx.beginPath();
  polyPath(pts, ctx);
  ctx.fillStyle = fill;
  ctx.fill();
}

/** A patch of snow from x0 to x1 (m across) and z0 to z1 (m down the hill), `up` m above it. */
function snowQuad(cam: ChaseCam, x0: number, x1: number, z0: number, z1: number, up = 0): { pts: Projected[]; z: number } | null {
  return projectPoly(cam, [
    { x: x0, y: dvSnowY(z0) + up, z: z0 },
    { x: x1, y: dvSnowY(z0) + up, z: z0 },
    { x: x1, y: dvSnowY(z1) + up, z: z1 },
    { x: x0, y: dvSnowY(z1) + up, z: z1 },
  ]);
}

/** The slope's vanishing line (the far snow meets the night here). */
function horizonY(cam: ChaseCam): number {
  const q = camSpace(cam, { x: cam.pos.x, y: cam.pos.y - DV_SLOPE * 1000, z: cam.pos.z + 1000 });
  return q.z > 0 ? screenOf(cam, q).y : -1e4;
}

function drawSky(ctx: CanvasRenderingContext2D, cam: ChaseCam, b: Bounds): void {
  const hy = horizonY(cam);
  const g = ctx.createLinearGradient(0, Math.min(b.y0, hy - 260), 0, hy + 10);
  g.addColorStop(0, "#03060F");
  g.addColorStop(0.7, "#0D1830");
  g.addColorStop(1, FOG);
  ctx.fillStyle = g;
  ctx.fillRect(b.x0, b.y0, b.x1 - b.x0, b.y1 - b.y0);
  // Stars, fixed to the sky (they turn with the picture's lean only through its x).
  ctx.fillStyle = "rgba(255,255,255,0.7)";
  for (let i = 0; i < 46; i++) {
    const h = artHash(i, 911);
    const x = b.x0 + (h % 1000) / 1000 * (b.x1 - b.x0);
    const y = hy - 30 - ((h >>> 10) % 260);
    if (y < b.y0) continue;
    const s = (h >>> 20) % 3 === 0 ? 1.6 : 1;
    ctx.fillRect(x, y, s, s);
  }
  // Two ridges at the horizon, the far one paler; they slide a little with the camera's place across.
  const drift = -cam.pos.x * 2.2;
  for (const [layer, colour, amp, lift] of [[0, "#172540", 46, 30], [1, "#0F1A2F", 30, 8]] as const) {
    ctx.beginPath();
    ctx.moveTo(b.x0 - 10, hy + 20);
    const step = 24;
    for (let x = b.x0 - 10; x <= b.x1 + step; x += step) {
      const k = Math.floor((x - drift * (layer + 1)) / step);
      const h = artHash(k, 77 + layer);
      const peak = (h % 1000) / 1000;
      ctx.lineTo(x, hy - lift - peak * amp);
    }
    ctx.lineTo(b.x1 + 10, hy + 20);
    ctx.closePath();
    ctx.fillStyle = colour;
    ctx.fill();
  }
  // Snow caps on the far ridge's peaks, faint.
  ctx.fillStyle = "rgba(220,230,244,0.10)";
  ctx.fillRect(b.x0, hy - 34, b.x1 - b.x0, 1);
}

function drawSnow(ctx: CanvasRenderingContext2D, cam: ChaseCam, z0: number, still: boolean): void {
  // The far slope as one fogged sheet, then 3 m groomed bands near to the view's end, drawn far to near.
  const zFar = z0 + DV_FAR + 4;
  const far = snowQuad(cam, -SNOW_OUT * 4, SNOW_OUT * 4, zFar, zFar + 600);
  if (far) fillPoly(ctx, far.pts, FOG);
  const first = Math.floor((z0 - 9) / BAND_M);
  const last = Math.ceil(zFar / BAND_M);
  for (let i = last; i >= first; i--) {
    const za = i * BAND_M;
    const zb = za + BAND_M;
    const even = (i & 1) === 0;
    const mid = projectPoly(cam, [{ x: 0, y: dvSnowY(za), z: za }, { x: 0, y: dvSnowY(za), z: za + 0.01 }, { x: 0.01, y: dvSnowY(za), z: za }]);
    const t = mid ? fogAt(mid.z) : 0;
    const piste = snowQuad(cam, DV_FENCE_L, DV_FENCE_R, za, zb);
    if (piste) fillPoly(ctx, piste.pts, mix(even ? PISTE_A : PISTE_B, FOG, t));
    for (const [xa, xb] of [[-SNOW_OUT, DV_FENCE_L], [DV_FENCE_R, SNOW_OUT]] as const) {
      const off = snowQuad(cam, xa, xb, za, zb);
      if (off) fillPoly(ctx, off.pts, mix(even ? OFF_A : OFF_B, FOG, t * 0.9 + 0.1));
    }
    // Sparkle: a few hashed points in the band, near only.
    if (t < 0.6) {
      for (let k = 0; k < 4; k++) {
        const h = artHash(i, 400 + k);
        const x = DV_FENCE_L + ((h % 1000) / 1000) * (DV_FENCE_R - DV_FENCE_L);
        const z = za + (((h >>> 10) % 1000) / 1000) * BAND_M;
        const p = project(cam, { x, y: dvSnowY(z) + 0.01, z });
        if (!p) continue;
        const on = still || (h + (z0 | 0)) % 4 !== 0;
        if (!on) continue;
        ctx.fillStyle = `rgba(255,255,255,${0.85 * (1 - t)})`;
        const s = Math.max(1, Math.min(2.4, p.k * 0.05));
        ctx.fillRect(p.x, p.y, s, s);
      }
    }
  }
}

/* ================================ Things on the slope ================================ */

interface Bounds {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

/** A thing drawn in depth order. */
interface Item {
  z: number;
  draw: () => void;
}

const FENCE_STEP = 2;
const NET_UP = 1.1;

function fenceItems(ctx: CanvasRenderingContext2D, cam: ChaseCam, z0: number, items: Item[]): void {
  const first = Math.floor((z0 - 6) / FENCE_STEP);
  const last = Math.ceil((z0 + DV_FAR) / FENCE_STEP);
  for (const x of [DV_FENCE_L, DV_FENCE_R]) {
    for (let i = first; i < last; i++) {
      const za = i * FENCE_STEP;
      const zb = za + FENCE_STEP;
      const q = projectPoly(cam, [
        { x, y: dvSnowY(za), z: za },
        { x, y: dvSnowY(zb), z: zb },
        { x, y: dvSnowY(zb) + NET_UP, z: zb },
        { x, y: dvSnowY(za) + NET_UP, z: za },
      ]);
      if (!q) continue;
      items.push({
        z: q.z,
        draw: () => {
          const t = fogAt(q.z);
          fillPoly(ctx, q.pts, mix("#FF7A2E", FOG, t * 0.85));
          // Mesh: a darker diagonal and the top rope.
          ctx.globalAlpha = 0.35 * (1 - t);
          ctx.strokeStyle = "#7A2A08";
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(q.pts[0]!.x, q.pts[0]!.y);
          ctx.lineTo(q.pts[2]!.x, q.pts[2]!.y);
          ctx.moveTo(q.pts[1]!.x, q.pts[1]!.y);
          ctx.lineTo(q.pts[3]!.x, q.pts[3]!.y);
          ctx.stroke();
          ctx.globalAlpha = 1;
          const post = project(cam, { x, y: dvSnowY(za) + NET_UP + 0.15, z: za });
          const foot = project(cam, { x, y: dvSnowY(za), z: za });
          if (post && foot) {
            ctx.strokeStyle = mix("#2A3244", FOG, t);
            ctx.lineWidth = Math.max(1, foot.k * 0.07);
            ctx.beginPath();
            ctx.moveTo(foot.x, foot.y);
            ctx.lineTo(post.x, post.y);
            ctx.stroke();
          }
        },
      });
    }
  }
}

function treeItems(ctx: CanvasRenderingContext2D, cam: ChaseCam, z0: number, items: Item[]): void {
  const step = 3.5;
  const first = Math.floor((z0 - 6) / step);
  const last = Math.ceil((z0 + DV_FAR) / step);
  for (let i = first; i < last; i++) {
    for (const side of [0, 1]) {
      for (let k = 0; k < 2; k++) {
        const h = artHash(i * 4 + k, 31 + side);
        const out = 1.6 + k * 4.5 + ((h % 1000) / 1000) * 3.5;
        const x = side === 0 ? DV_FENCE_L - out : DV_FENCE_R + out;
        const z = i * step + (((h >>> 10) % 1000) / 1000) * step;
        const tall = 4.2 + ((h >>> 20) % 1000) / 1000 * 3.2;
        const foot = project(cam, { x, y: dvSnowY(z), z });
        if (!foot) continue;
        items.push({ z: foot.z, draw: () => drawPine(ctx, cam, x, z, tall, foot) });
      }
    }
  }
}

function drawPine(ctx: CanvasRenderingContext2D, cam: ChaseCam, x: number, z: number, tall: number, foot: Projected): void {
  const top = project(cam, { x, y: dvSnowY(z) + tall, z });
  if (!top) return;
  const t = fogAt(foot.z);
  const k = foot.k;
  const wide = tall * 0.36 * k;
  const dark = mix("#0E2419", FOG, t * 0.9);
  const snow = mix("#DDE7F3", FOG, t * 0.85);
  const dx = top.x - foot.x;
  const dy = top.y - foot.y;
  // The trunk, then three tiers from the bottom up, each with a snow cap.
  ctx.strokeStyle = mix("#2B1D14", FOG, t);
  ctx.lineWidth = Math.max(1, k * 0.18);
  ctx.beginPath();
  ctx.moveTo(foot.x, foot.y);
  ctx.lineTo(foot.x + dx * 0.2, foot.y + dy * 0.2);
  ctx.stroke();
  for (let tier = 0; tier < 3; tier++) {
    const b = 0.14 + tier * 0.25;
    const a = b + 0.5;
    const w = wide * (1 - tier * 0.27);
    const bx = foot.x + dx * b;
    const by = foot.y + dy * b;
    const ax = foot.x + dx * Math.min(1, a);
    const ay = foot.y + dy * Math.min(1, a);
    ctx.fillStyle = dark;
    ctx.beginPath();
    ctx.moveTo(ax, ay);
    ctx.lineTo(bx - w, by);
    ctx.lineTo(bx + w, by);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = snow;
    ctx.beginPath();
    ctx.moveTo(ax, ay);
    ctx.lineTo(ax + (bx - w - ax) * 0.35, ay + (by - ay) * 0.35);
    ctx.lineTo(ax + (bx + w - ax) * 0.35, ay + (by - ay) * 0.35);
    ctx.closePath();
    ctx.fill();
  }
}

const POLE_UP = 1.8;

function gateItems(ctx: CanvasRenderingContext2D, cam: ChaseCam, s: DownhillState, z0: number, items: Item[]): void {
  for (let i = 0; i < DH_GATES; i++) {
    const g = s.plan.gates[i]!;
    const z = dvZ(g.y);
    if (z < z0 - 8 || z > z0 + DV_FAR) continue;
    const [l, r] = downhillPoles(s.lv, g);
    const xl = dvX(l / 256);
    const xr = dvX(r / 256);
    const colour = i % 2 === 0 ? RED : BLUE;
    const done = i < s.next;
    const passed = (s.gmask & (1 << i)) !== 0;
    const fl = project(cam, { x: xl, y: dvSnowY(z), z });
    const fr = project(cam, { x: xr, y: dvSnowY(z), z });
    if (!fl || !fr) continue;
    // The pass line on the snow: drawn first (it lies under everything at its depth).
    items.push({
      z: Math.max(fl.z, fr.z) + 0.5,
      draw: () => {
        const t = fogAt(fl.z);
        ctx.strokeStyle = done ? (passed ? "rgba(76,194,74,0.8)" : "rgba(232,55,74,0.7)") : `rgba(11,18,32,${0.32 * (1 - t)})`;
        ctx.lineWidth = Math.max(1.2, fl.k * 0.08);
        ctx.setLineDash([Math.max(3, fl.k * 0.3), Math.max(3, fl.k * 0.3)]);
        ctx.beginPath();
        ctx.moveTo(fl.x, fl.y);
        ctx.lineTo(fr.x, fr.y);
        ctx.stroke();
        ctx.setLineDash([]);
        if (!done && t < 0.75) {
          const m = project(cam, { x: (xl + xr) / 2, y: dvSnowY(z + 0.9), z: z + 0.9 });
          if (m) {
            const size = Math.max(9, Math.min(22, m.k * 0.7));
            ctx.globalAlpha = 0.85 * (1 - t);
            text(ctx, String(i + 1), m.x, m.y, size, colour, "center", 900);
            ctx.globalAlpha = 1;
          }
        }
      },
    });
    for (const [x, foot, dir] of [[xl, fl, 1], [xr, fr, -1]] as const) {
      items.push({
        z: foot.z,
        draw: () => {
          const top = project(cam, { x, y: dvSnowY(z) + POLE_UP, z });
          if (!top) return;
          const t = fogAt(foot.z);
          const col = mix(colour, FOG, t * 0.8);
          // Shadow on the snow.
          ctx.fillStyle = `rgba(11,18,32,${0.18 * (1 - t)})`;
          ctx.beginPath();
          ctx.ellipse(foot.x + foot.k * 0.12, foot.y + foot.k * 0.04, foot.k * 0.22, foot.k * 0.08, 0, 0, Math.PI * 2);
          ctx.fill();
          // The panel between the pole and the gate's middle.
          const pa = project(cam, { x, y: dvSnowY(z) + POLE_UP - 0.15, z });
          const pb = project(cam, { x: x + dir * 0.75, y: dvSnowY(z) + POLE_UP - 0.15, z });
          const pc = project(cam, { x: x + dir * 0.75, y: dvSnowY(z) + POLE_UP - 0.75, z });
          const pd = project(cam, { x, y: dvSnowY(z) + POLE_UP - 0.75, z });
          if (pa && pb && pc && pd) {
            fillPoly(ctx, [pa, pb, pc, pd], col);
            ctx.fillStyle = `rgba(255,255,255,${0.22 * (1 - t)})`;
            ctx.beginPath();
            polyPath([pa, pb, { ...pb, y: pb.y + (pc.y - pb.y) * 0.25 }, { ...pa, y: pa.y + (pd.y - pa.y) * 0.25 }], ctx);
            ctx.fill();
          }
          ctx.strokeStyle = col;
          ctx.lineCap = "round";
          ctx.lineWidth = Math.max(1.5, foot.k * 0.07);
          ctx.beginPath();
          ctx.moveTo(foot.x, foot.y);
          ctx.lineTo(top.x, top.y);
          ctx.stroke();
          ctx.lineCap = "butt";
        },
      });
    }
  }
}

function goldItems(ctx: CanvasRenderingContext2D, cam: ChaseCam, s: DownhillState, z0: number, still: boolean, items: Item[]): void {
  for (let i = 0; i < s.plan.gold.length; i++) {
    if (s.got & (1 << i)) continue;
    const f = s.plan.gold[i]!;
    const x = dvX(f.x);
    const z = dvZ(f.y);
    if (z < z0 - 8 || z > z0 + DV_FAR) continue;
    const foot = project(cam, { x, y: dvSnowY(z), z });
    if (!foot) continue;
    items.push({
      z: foot.z,
      draw: () => {
        const top = project(cam, { x, y: dvSnowY(z) + 1.25, z });
        if (!top) return;
        const t = fogAt(foot.z);
        const pulse = still ? 0.5 : 0.5 + 0.5 * Math.sin((s.tick + i * 13) / 9);
        // Glow on the snow round the flag's place (its pickup circle).
        const r = Math.max(3, foot.k * 0.5);
        const glow = ctx.createRadialGradient(foot.x, foot.y, 0, foot.x, foot.y, r * 2.2);
        glow.addColorStop(0, `rgba(242,199,92,${(0.35 + 0.25 * pulse) * (1 - t * 0.7)})`);
        glow.addColorStop(1, "rgba(242,199,92,0)");
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.ellipse(foot.x, foot.y, r * 2.2, r * 0.9, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = mix("#2A2010", FOG, t);
        ctx.lineWidth = Math.max(1, foot.k * 0.05);
        ctx.beginPath();
        ctx.moveTo(foot.x, foot.y);
        ctx.lineTo(top.x, top.y);
        ctx.stroke();
        // The pennant, waving.
        const wave = still ? 0 : Math.sin((s.tick + i * 7) / 6) * 0.12;
        const p1 = project(cam, { x: x + 0.62, y: dvSnowY(z) + 1.05 + wave, z });
        const p2 = project(cam, { x, y: dvSnowY(z) + 0.82, z });
        if (p1 && p2) {
          ctx.fillStyle = mix(GOLD, FOG, t * 0.6);
          ctx.beginPath();
          ctx.moveTo(top.x, top.y);
          ctx.lineTo(p1.x, p1.y);
          ctx.lineTo(p2.x, p2.y);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = mix(GOLD_DEEP, FOG, t * 0.6);
          ctx.lineWidth = 1;
          ctx.stroke();
        }
      },
    });
  }
}

function finishItem(ctx: CanvasRenderingContext2D, cam: ChaseCam, s: DownhillState, z0: number, items: Item[]): void {
  const z = dvZ(s.plan.finish);
  if (z < z0 - 8 || z > z0 + DV_FAR + 10) return;
  const line = snowQuad(cam, DV_FENCE_L, DV_FENCE_R, z - 0.9, z, 0.01);
  if (line) {
    items.push({
      z: line.z + 2,
      draw: () => {
        const cells = 18;
        const w = (DV_FENCE_R - DV_FENCE_L) / cells;
        const t = fogAt(line.z);
        for (let c = 0; c < cells; c++) {
          for (let r = 0; r < 2; r++) {
            const q = snowQuad(cam, DV_FENCE_L + c * w, DV_FENCE_L + (c + 1) * w, z - 0.9 + r * 0.45, z - 0.45 + r * 0.45, 0.01);
            if (q) fillPoly(ctx, q.pts, mix((c + r) % 2 ? INK : "#FFFFFF", FOG, t * 0.7));
          }
        }
      },
    });
  }
  const arch = projectPoly(cam, [
    { x: DV_FENCE_L, y: dvSnowY(z) + 3.2, z },
    { x: DV_FENCE_R, y: dvSnowY(z) + 3.2, z },
    { x: DV_FENCE_R, y: dvSnowY(z) + 4.2, z },
    { x: DV_FENCE_L, y: dvSnowY(z) + 4.2, z },
  ]);
  if (!arch) return;
  items.push({
    z: arch.z,
    draw: () => {
      const t = fogAt(arch.z);
      for (const x of [DV_FENCE_L, DV_FENCE_R]) {
        const a = project(cam, { x, y: dvSnowY(z), z });
        const b = project(cam, { x, y: dvSnowY(z) + 4.2, z });
        if (!a || !b) continue;
        ctx.strokeStyle = mix("#2A3244", FOG, t);
        ctx.lineWidth = Math.max(2, a.k * 0.2);
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }
      fillPoly(ctx, arch.pts, mix(INK, FOG, t * 0.5));
      const c = project(cam, { x: (DV_FENCE_L + DV_FENCE_R) / 2, y: dvSnowY(z) + 3.7, z });
      if (c) {
        ctx.globalAlpha = 1 - t * 0.6;
        text(ctx, "FINISH", c.x, c.y, Math.max(8, Math.min(30, c.k * 0.75)), GOLD, "center", 900);
        ctx.globalAlpha = 1;
      }
    },
  });
}

/* ================================ Captain Joulz ================================ */

function drawSkier(ctx: CanvasRenderingContext2D, cam: ChaseCam, s: DownhillState, still: boolean): void {
  const x = dvX(s.px / 256);
  const z = dvZ(s.py / 256);
  const feet = project(cam, { x, y: dvSnowY(z), z });
  if (!feet) return;
  const k = feet.k;
  // Heading along the snow from the speeds (display only).
  const hx = s.vx / 256;
  const hz = Math.max(0.2, s.vy / 256);
  const hl = Math.hypot(hx, hz);
  const ux = hx / hl;
  const uz = hz / hl;
  // Shadow.
  ctx.fillStyle = "rgba(11,18,32,0.25)";
  ctx.beginPath();
  ctx.ellipse(feet.x + k * 0.1, feet.y + k * 0.05, k * 0.42, k * 0.16, 0, 0, Math.PI * 2);
  ctx.fill();
  // Skis in 3D along the heading.
  for (const side of [-1, 1]) {
    const ox = side * 0.13 * uz;
    const oz = -side * 0.13 * ux;
    const tip = project(cam, { x: x + ox + ux * 0.95, y: dvSnowY(z + oz + uz * 0.95) + 0.06, z: z + oz + uz * 0.95 });
    const tail = project(cam, { x: x + ox - ux * 0.75, y: dvSnowY(z + oz - uz * 0.75) + 0.02, z: z + oz - uz * 0.75 });
    if (!tip || !tail) continue;
    ctx.strokeStyle = SUIT_EDGE;
    ctx.lineCap = "round";
    ctx.lineWidth = Math.max(2, k * 0.1);
    ctx.beginPath();
    ctx.moveTo(tail.x, tail.y);
    ctx.lineTo(tip.x, tip.y);
    ctx.stroke();
    ctx.strokeStyle = GOLD;
    ctx.lineWidth = Math.max(1, k * 0.035);
    ctx.beginPath();
    ctx.moveTo(tail.x, tail.y);
    ctx.lineTo(tip.x, tip.y);
    ctx.stroke();
    ctx.lineCap = "butt";
  }
  // The body, a back view: leaning with the drag, tucking with speed.
  const lean = (s.lean / DH_LEAN_MAX) * 0.38;
  const roll = Math.atan2(cam.rs, cam.rc);
  const tuck = clamp01((s.vy - s.lv.parSpeed * 0.6) / (s.lv.top - s.lv.parSpeed * 0.6));
  const hgt = 1.3 - tuck * 0.28;
  const sway = still ? 0 : Math.sin(s.tick / 5) * 0.02;
  ctx.save();
  ctx.translate(feet.x, feet.y);
  ctx.rotate(roll + lean + sway);
  ctx.scale(k, k);
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  // Legs (bent), dark suit with gold boots.
  const knee = hgt * 0.3;
  const hip = hgt * 0.5;
  ctx.strokeStyle = SUIT;
  ctx.lineWidth = 0.15;
  ctx.beginPath();
  ctx.moveTo(-0.13, -0.08);
  ctx.lineTo(-0.17, -knee);
  ctx.lineTo(-0.1, -hip);
  ctx.moveTo(0.13, -0.08);
  ctx.lineTo(0.17, -knee);
  ctx.lineTo(0.1, -hip);
  ctx.stroke();
  ctx.fillStyle = GOLD;
  ctx.fillRect(-0.21, -0.16, 0.16, 0.16);
  ctx.fillRect(0.05, -0.16, 0.16, 0.16);
  // Torso.
  const shoulder = hgt * 0.86;
  ctx.fillStyle = SUIT;
  ctx.beginPath();
  ctx.moveTo(-0.17, -hip);
  ctx.lineTo(-0.24, -shoulder);
  ctx.lineTo(0.24, -shoulder);
  ctx.lineTo(0.17, -hip);
  ctx.closePath();
  ctx.fill();
  // Arms out a little, gold gloves.
  ctx.strokeStyle = SUIT;
  ctx.lineWidth = 0.11;
  ctx.beginPath();
  ctx.moveTo(-0.22, -shoulder + 0.05);
  ctx.lineTo(-0.42, -hip - 0.02);
  ctx.moveTo(0.22, -shoulder + 0.05);
  ctx.lineTo(0.42, -hip - 0.02);
  ctx.stroke();
  ctx.fillStyle = GOLD;
  ctx.beginPath();
  ctx.arc(-0.43, -hip - 0.02, 0.07, 0, Math.PI * 2);
  ctx.arc(0.43, -hip - 0.02, 0.07, 0, Math.PI * 2);
  ctx.fill();
  // The gold cape over the back, flying out behind with speed.
  const fly = 0.08 + tuck * 0.12 + (still ? 0 : Math.sin(s.tick / 3) * 0.03);
  const capeG = ctx.createLinearGradient(0, -shoulder, 0, -hip + 0.1);
  capeG.addColorStop(0, "#FFD978");
  capeG.addColorStop(1, GOLD_DEEP);
  ctx.fillStyle = capeG;
  ctx.beginPath();
  ctx.moveTo(-0.2, -shoulder);
  ctx.lineTo(0.2, -shoulder);
  ctx.quadraticCurveTo(0.3, -hip, 0.26 + lean * 0.2, -hip + 0.12 + fly);
  ctx.lineTo(0, -hip + 0.05 + fly);
  ctx.lineTo(-0.26 + lean * 0.2, -hip + 0.12 + fly);
  ctx.quadraticCurveTo(-0.3, -hip, -0.2, -shoulder);
  ctx.closePath();
  ctx.fill();
  // The bolt on the cape.
  ctx.fillStyle = INK;
  ctx.beginPath();
  const by = -shoulder + 0.12;
  ctx.moveTo(0.03, by);
  ctx.lineTo(-0.06, by + 0.13);
  ctx.lineTo(0.0, by + 0.13);
  ctx.lineTo(-0.03, by + 0.24);
  ctx.lineTo(0.07, by + 0.09);
  ctx.lineTo(0.01, by + 0.09);
  ctx.closePath();
  ctx.fill();
  // Helmet: dark with a gold stripe, the visor's edge showing cyan at the sides.
  ctx.fillStyle = SUIT_EDGE;
  ctx.beginPath();
  ctx.arc(0, -shoulder - 0.12, 0.14, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#22E4FF";
  ctx.fillRect(-0.15, -shoulder - 0.13, 0.04, 0.05);
  ctx.fillRect(0.11, -shoulder - 0.13, 0.04, 0.05);
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 0.035;
  ctx.beginPath();
  ctx.moveTo(0, -shoulder - 0.26);
  ctx.lineTo(0, -shoulder - 0.01);
  ctx.stroke();
  ctx.restore();
}

function drawSpray(ctx: CanvasRenderingContext2D, cam: ChaseCam, s: DownhillState, still: boolean): void {
  if (still) return;
  const carve = Math.abs(s.vx) / 256;
  const speed = s.vy / 256;
  const x = dvX(s.px / 256);
  const z = dvZ(s.py / 256);
  const side = s.vx > 0 ? -1 : 1;
  const n = Math.min(26, Math.round(4 + carve * 4 + speed * 1.2));
  for (let i = 0; i < n; i++) {
    const h = artHash(s.tick * 31 + i, 5);
    const age = (h % 12) / 12;
    const px = x + side * (0.2 + age * (0.4 + carve * 0.25)) + (((h >>> 8) % 100) / 100 - 0.5) * 0.3;
    const pz = z - 0.6 - age * (0.6 + speed * 0.15);
    const up = age * (1 - age) * (0.6 + carve * 0.3);
    const p = project(cam, { x: px, y: dvSnowY(pz) + up + 0.05, z: pz });
    if (!p) continue;
    ctx.fillStyle = `rgba(255,255,255,${0.9 * (1 - age)})`;
    const r = Math.max(1, p.k * (0.035 + age * 0.05));
    ctx.fillRect(p.x - r / 2, p.y - r / 2, r, r);
  }
}

/** Speed streaks rushing out from the slope's vanishing point at the picture's sides. */
function drawStreaks(ctx: CanvasRenderingContext2D, cam: ChaseCam, s: DownhillState, b: Bounds, still: boolean): void {
  if (still || s.ended) return;
  const f = clamp01((s.vy - s.lv.parSpeed * 0.75) / (s.lv.top - s.lv.parSpeed * 0.75));
  if (f <= 0) return;
  const vx = W / 2;
  const vy = horizonY(cam);
  const reach = Math.hypot(Math.max(vx - b.x0, b.x1 - vx), b.y1 - vy);
  ctx.lineCap = "round";
  for (let i = 0; i < 18; i++) {
    const h = artHash(s.tick + i * 97, 13);
    const right = i & 1;
    const ang = (right ? 0.15 : Math.PI - 0.15) + (right ? 1 : -1) * (((h % 1000) / 1000) * 0.95);
    const r0 = reach * (0.45 + ((h >>> 10) % 1000) / 1000 * 0.45);
    const len = reach * (0.08 + f * 0.12);
    const x0 = vx + Math.cos(ang) * r0;
    const y0 = vy + Math.sin(ang) * r0;
    ctx.strokeStyle = `rgba(235,243,255,${0.25 * f})`;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x0 + Math.cos(ang) * len, y0 + Math.sin(ang) * len);
    ctx.stroke();
  }
  ctx.lineCap = "butt";
}

/* ================================ The view ================================ */

function stateCam(s: DownhillState): ChaseCam {
  return downhillCam(s.px, s.py, s.vx, s.vy, s.lv.lat);
}

/** The view over the bounds (the world, or the screen round it). */
function drawView(ctx: CanvasRenderingContext2D, s: DownhillState, b: Bounds): void {
  const still = reducedMotion();
  const cam = stateCam(s);
  const z0 = dvZ(s.py / 256);
  drawSky(ctx, cam, b);
  drawSnow(ctx, cam, z0, still);
  // The start line, until the skier leaves it behind.
  const start = snowQuad(cam, DV_FENCE_L, DV_FENCE_R, 0.5, 0.75, 0.01);
  if (start) fillPoly(ctx, start.pts, "rgba(11,18,32,0.35)");
  const items: Item[] = [];
  fenceItems(ctx, cam, z0, items);
  treeItems(ctx, cam, z0, items);
  finishItem(ctx, cam, s, z0, items);
  gateItems(ctx, cam, s, z0, items);
  goldItems(ctx, cam, s, z0, still, items);
  const feet = project(cam, dvPoint(s.px / 256, s.py / 256));
  items.push({
    z: feet ? feet.z : 1,
    draw: () => {
      drawSpray(ctx, cam, s, still);
      drawSkier(ctx, cam, s, still);
    },
  });
  items.sort((a, c) => c.z - a.z);
  for (const it of items) it.draw();
  drawStreaks(ctx, cam, s, b, still);
}

function drawPops(ctx: CanvasRenderingContext2D, s: DownhillState, still: boolean): void {
  const cam = stateCam(s);
  for (const p of s.pops) {
    const age = s.tick - p.t;
    if (age < 0 || age > 50) continue;
    const at = project(cam, dvPoint(p.x, p.y, 2.1));
    if (!at) continue;
    const a = clamp01(1 - age / 50);
    const rise = still ? 0 : age * 0.6;
    const py = Math.max(DV_HUD_H + 16, at.y - rise);
    const px = Math.max(40, Math.min(W - 40, at.x));
    ctx.globalAlpha = a;
    if (p.k === 1) popText(ctx, "GATE", px, py, 15, GREEN);
    else if (p.k === 2) popText(ctx, "MISSED", px, py, 17, RED);
    else if (p.k === 3) popText(ctx, "POLE!", px, py, 17, RED);
    else if (p.k === 4) popText(ctx, `+${DH_GOLD_EACH}`, px, py, 19, GOLD);
    else if (p.k === 5) popText(ctx, "FENCE", px, py, 14, ORANGE);
    ctx.globalAlpha = 1;
  }
}

function drawLeanMeter(ctx: CanvasRenderingContext2D, s: DownhillState): void {
  // A small lean gauge at the foot of the view (what the phone is sending).
  const cx = W / 2;
  const y = H - 22;
  const w = 110;
  ctx.fillStyle = "rgba(11,18,32,0.45)";
  ctx.fillRect(cx - w / 2, y - 3, w, 6);
  ctx.fillStyle = "rgba(245,245,247,0.6)";
  ctx.fillRect(cx - 1, y - 6, 2, 12);
  const k = s.lean / DH_LEAN_MAX;
  ctx.fillStyle = GOLD;
  ctx.beginPath();
  ctx.arc(cx + (k * w) / 2, y, 6, 0, Math.PI * 2);
  ctx.fill();
}

/** The slim HUD strip: score, gates, gold, speed on one 46 px row. */
function drawHud(ctx: CanvasRenderingContext2D, s: DownhillState): void {
  ctx.fillStyle = "rgba(11,18,32,0.94)";
  ctx.fillRect(0, 0, W, DV_HUD_H);
  ctx.fillStyle = "rgba(242,199,92,0.5)";
  ctx.fillRect(0, DV_HUD_H - 1, W, 1);
  const cy = DV_HUD_H / 2;
  text(ctx, String(downhillPartsSum(s)), 14, cy - 1, 22, TEXT, "left", 900);
  ctx.font = `900 22px ${FONT}`;
  const sw = ctx.measureText(String(downhillPartsSum(s))).width;
  text(ctx, "PTS", 18 + sw, cy + 2, 11, DIM, "left");
  text(ctx, `${s.passed}/${DH_GATES}`, W / 2 - 46, cy - 6, 17, s.missed ? TEXT : GREEN, "center", 900);
  text(ctx, s.missed ? `${s.missed} MISSED` : "GATES", W / 2 - 46, cy + 11, 11, s.missed ? RED : DIM, "center");
  text(ctx, `${s.gold}/${DH_GOLD}`, W / 2 + 40, cy - 6, 17, GOLD, "center", 900);
  text(ctx, "GOLD", W / 2 + 40, cy + 11, 11, DIM, "center");
  const kmh = Math.round((s.vy * 54) / 1280);
  text(ctx, `${kmh}`, W - 14, cy - 6, 19, TEXT, "right", 900);
  text(ctx, "KM/H", W - 14, cy + 11, 11, DIM, "right");
}

/** The whole frame. */
export function drawDownhill(ctx: CanvasRenderingContext2D, s: DownhillState, size: CanvasSize): void {
  const still = reducedMotion();
  ctx.save();
  ctx.scale(size.width / W, size.height / H);
  ctx.beginPath();
  ctx.rect(0, 0, W, H);
  ctx.clip();
  drawView(ctx, s, { x0: 0, y0: 0, x1: W, y1: H });
  drawPops(ctx, s, still);
  drawLeanMeter(ctx, s);
  if (s.ended === 1) {
    popText(ctx, "FINISHED", W / 2, H * 0.3, 32, GOLD);
    popText(ctx, `${downhillSeconds(s.endTick)} · par ${downhillSeconds(s.plan.par)}`, W / 2, H * 0.3 + 34, 16, TEXT);
  } else if (s.ended === 2) {
    popText(ctx, "TIME", W / 2, H * 0.3, 32, RED);
    popText(ctx, `${DH_RUN_TICKS / 60} s on the clock`, W / 2, H * 0.3 + 32, 15, TEXT);
  } else if (s.tick < 200 && s.acted === 0) {
    ctx.globalAlpha = clamp01(1 - s.tick / 200) + 0.3;
    popText(ctx, "DRAG LEFT OR RIGHT TO LEAN", W / 2, H - 62, 16, GOLD);
    ctx.globalAlpha = 1;
  }
  drawHud(ctx, s);
  ctx.restore();
}

/** The play screen's frame: the world, then the view carried on past its edges (downhillAmbient). */
export function drawDownhillPlay(ctx: CanvasRenderingContext2D, s: DownhillState, size: CanvasSize): void {
  drawDownhill(ctx, s, size);
  repaintBeyond(s);
}

/** The sim game with this art (what the stills, reveals and intro draw). */
export function downhillArtGame(level?: Level | null): ArcadeGame<DownhillState, ArcadeInputEvent | null> {
  return { ...downhillGameFor(level), draw: drawDownhill };
}

/** The play stage's game: the art plus the view beyond the world. */
export function downhillPlayGame(level?: Level | null): ArcadeGame<DownhillState, ArcadeInputEvent | null> {
  return { ...downhillGameFor(level), draw: drawDownhillPlay };
}

/* ================================ Beyond the world ================================ */

/**
 * The static scene: the first paint and the reduced-motion fallback only (night sky over snow); downhillAmbient paints
 * the live view over it.
 */
export function downhillScene(ctx: CanvasRenderingContext2D, view: ArenaSceneView): void {
  const g = ctx.createLinearGradient(0, view.top, 0, view.bottom);
  g.addColorStop(0, "#03060F");
  g.addColorStop(0.3, FOG);
  g.addColorStop(0.45, "#B9C8DE");
  g.addColorStop(1, "#DCE6F4");
  ctx.fillStyle = g;
  ctx.fillRect(view.left, view.top, view.right - view.left, view.bottom - view.top);
}

let beyond: { ctx: CanvasRenderingContext2D; m: DOMMatrix; view: ArenaSceneView; clipTop: number } | null = null;
let beyondState: DownhillState | null = null;
let lastBeyond: DownhillState | null = null;

const SEAM = 4;

function paintBeyond(ctx: CanvasRenderingContext2D, view: ArenaSceneView, s: DownhillState): void {
  ctx.save();
  ctx.beginPath();
  // Only round the world (its own canvas covers the rest), overlapping it by SEAM units: the world's canvas is resampled
  // to the screen, so its edge pixels are part see-through and must have the same view under them, not a stale frame.
  if (view.top < 0) ctx.rect(view.left, view.top, view.right - view.left, SEAM - view.top);
  if (view.left < SEAM) ctx.rect(view.left, view.top, SEAM - view.left, view.bottom - view.top);
  if (view.right > W - SEAM) ctx.rect(W - SEAM, view.top, view.right - W + SEAM, view.bottom - view.top);
  if (view.bottom > H - SEAM) ctx.rect(view.left, H - SEAM, view.right - view.left, view.bottom - H + SEAM);
  ctx.clip();
  drawView(ctx, s, { x0: view.left, y0: view.top, x1: view.right, y1: view.bottom });
  ctx.restore();
}

/**
 * The view on past the world's edges (display only; ArcadeArenaSlot's ambient, under the world's canvas): the slope,
 * the fences and the pines run on to the screen's sides and bottom with no seam. The world's frames repaint it
 * (drawDownhillPlay), so it never lags the world.
 */
export const downhillAmbient: ArenaAmbient = {
  region: "all",
  draw(ctx, view) {
    beyond = { ctx, m: ctx.getTransform(), view, clipTop: Math.max(view.top, view.boxTop ?? 0) };
    lastBeyond = null;
    if (beyondState) paintBeyond(ctx, view, beyondState);
    else downhillScene(ctx, view);
  },
};

function repaintBeyond(s: DownhillState): void {
  beyondState = s;
  const b = beyond;
  if (!b) return;
  const canvas = b.ctx.canvas as HTMLCanvasElement;
  if (!canvas.isConnected) {
    beyond = null;
    beyondState = null;
    return;
  }
  if (s === lastBeyond) return;
  lastBeyond = s;
  const ctx = b.ctx;
  ctx.save();
  ctx.setTransform(b.m);
  ctx.beginPath();
  ctx.rect(b.view.left, b.clipTop, b.view.right - b.view.left, b.view.bottom - b.clipTop);
  ctx.clip();
  paintBeyond(ctx, b.view, s);
  ctx.restore();
}

/** World px per metre (for checks that compare the drawing with the sim's sizes). */
export const DOWNHILL_PX_PER_M = DV_PX_PER_M;
