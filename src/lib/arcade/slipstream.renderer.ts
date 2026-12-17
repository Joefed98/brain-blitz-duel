/**
 * Slipstream's art (slipstreamRev 1; docs/arcade-standard/slipstream.md). Display only: drawn from the state alone, so
 * a still or a replay draws the same frame. Never imported by the sim or the server replay.
 *
 * The chase camera (Dec 2026, Joe: "behind your bike in the pack"): a true 3D view of an indoor velodrome from just
 * behind and above your bike (slipstreamView.ts: the banked 250 m oval, the camera and what it shows), drawn the way
 * Apex draws its chase view (racing.renderer.ts): the hall and its crowd, the banked boards curving away ahead, the
 * rivals ahead in their lanes, and each rival's slipstream drawn on the boards behind them as a visible draft of
 * streaming air, exactly as long as the sim's reach (the bounds rule: inside the drawn draft, in the rival's lane, is
 * inside their slipstream). The slim HUD strip on top holds the score, your place, the lap, your speed and your
 * energy; the two thumb buttons sit over the boards at the foot.
 *
 * The play screen draws the same view on past the world's edges (slipstreamAmbient, as Apex's racingAmbient), so the
 * velodrome fills the whole screen on every phone with no strip or seam.
 */
import type { ArcadeGame, ArcadeInputEvent, CanvasSize } from "./engine";
import type { Level } from "@/lib/levels/levels";
import type { ArenaAmbient, ArenaSceneView } from "./arenaScene.renderer";
import { reducedMotion } from "./art.renderer";
import { polyPath, project, projectPoly, type ChaseCam, type Projected, type V3 } from "./chaseCam";
import {
  rivalAt, slipstreamGameFor, slipstreamPartsSum, slipstreamPlace, slipstreamSeconds, SS_DIST, SS_E_MAX, SS_LAP_M, SS_LAPS, SS_M, SS_RIVALS, SS_RUN_TICKS,
  type SlipstreamState,
} from "./slipstream";
import { bankAt, lineAt, slipstreamCam, SV_BAND, SV_HUD_H, SV_LAP, SV_TRACK_E, trackE, trackPoint } from "./slipstreamView";

export const SLIPSTREAM_WORLD_W = 390;
export const SLIPSTREAM_WORLD_H = 720;
export const SLIPSTREAM_BG = "#0A0F1C";
/** Where the buttons go (the stage lays them over the boards at the foot). */
export const SLIPSTREAM_BUTTONS_TOP = 632;

const W = SLIPSTREAM_WORLD_W;
const H = SLIPSTREAM_WORLD_H;
const GOLD = "#F2C75C";
const CYAN = "#3FD7F2";
const RED = "#E8374A";
const GREEN = "#4CC24A";
const TEXT = "#F5F5F7";
const DIM = "#9AA6BA";
const FONT = "Archivo, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif";
/** The rivals' jerseys, 1 to 5. */
export const SLIPSTREAM_RIVAL_COLOURS = ["#E8374A", "#2F6BFF", "#4CC24A", "#B06CFF", "#F5F5F7"] as const;

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);

function text(ctx: CanvasRenderingContext2D, s: string, x: number, y: number, size: number, colour: string, align: CanvasTextAlign = "center", weight = 800): void {
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = "middle";
  ctx.fillStyle = colour;
  ctx.fillText(s, x, y);
}

function popText(ctx: CanvasRenderingContext2D, s: string, x: number, y: number, size: number, colour: string): void {
  ctx.font = `900 ${size}px ${FONT}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.lineWidth = 5;
  ctx.lineJoin = "round";
  ctx.strokeStyle = "rgba(10,15,28,0.9)";
  ctx.strokeText(s, x, y);
  ctx.fillStyle = colour;
  ctx.fillText(s, x, y);
}

export function ordinal(n: number): string {
  return n === 1 ? "1st" : n === 2 ? "2nd" : n === 3 ? "3rd" : `${n}th`;
}

/** A rival's number in a colour that reads on their jersey. */
function numberInk(colour: string): string {
  return colour === "#4CC24A" || colour === "#F5F5F7" ? SLIPSTREAM_BG : TEXT;
}

/* ================================ The hall (3D) ================================ */

/** The track's segments: 2 m apart round the lap. */
const SEG = 2;
const NSEG = Math.round(SV_LAP / SEG);
/** The stands: from the fence's top rail out and up to the roof's edge (m out from the fence, m up). */
const STAND_OUT = 16;
const STAND_UP = 9;
const WALL_UP = 17;

/** A point beyond the fence: `out` metres outward from the fence's top, `up` metres above it. */
function hallPoint(s: number, out: number, up: number): V3 {
  const f = trackPoint(s, SV_TRACK_E, 1.1);
  const l = lineAt(s);
  return { x: f.x + Math.sin(l.h) * out, y: f.y + up, z: f.z - Math.cos(l.h) * out };
}

type Item = { z: number; draw: () => void };
interface Bounds {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

/** Whether any of a polygon's points could show inside the bounds (a cheap reject). */
function inBounds(pts: readonly Projected[], b: Bounds): boolean {
  let l = Infinity;
  let r = -Infinity;
  let t = Infinity;
  let d = -Infinity;
  for (const p of pts) {
    if (p.x < l) l = p.x;
    if (p.x > r) r = p.x;
    if (p.y < t) t = p.y;
    if (p.y > d) d = p.y;
  }
  return r >= b.x0 && l <= b.x1 && d >= b.y0 && t <= b.y1;
}

type Surface = HTMLCanvasElement | OffscreenCanvas;
function makeSurface(w: number, h: number): Surface | null {
  if (typeof OffscreenCanvas !== "undefined") return new OffscreenCanvas(w, h);
  if (typeof document !== "undefined") {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    return c;
  }
  return null;
}

/** The crowd: a small tile of heads and shirts, patterned over the stands (cached once). */
let crowdTile: Surface | null | undefined;
function crowdPattern(ctx: CanvasRenderingContext2D): CanvasPattern | string {
  if (crowdTile === undefined) {
    crowdTile = makeSurface(48, 24);
    const g = crowdTile ? (crowdTile.getContext("2d") as unknown as CanvasRenderingContext2D | null) : null;
    if (g) {
      g.fillStyle = "#1A2238";
      g.fillRect(0, 0, 48, 24);
      const shirts = ["#E8374A", "#2F6BFF", "#F2C75C", "#F5F5F7", "#4CC24A", "#B06CFF", "#3FD7F2", "#FF8A5C"];
      let h = 7;
      for (let row = 0; row < 3; row++)
        for (let i = 0; i < 8; i++) {
          h = (h * 1103515245 + 12345) & 0x7fffffff;
          const x = i * 6 + (row % 2) * 3 + 1;
          const y = row * 8 + 2;
          g.globalAlpha = 0.55 + ((h >> 8) % 40) / 100;
          g.fillStyle = shirts[(h >> 4) % shirts.length]!;
          g.fillRect(x, y + 3, 4, 4);
          g.fillStyle = "#E9C4A0";
          g.fillRect(x + 1, y, 2, 3);
        }
      g.globalAlpha = 1;
    } else crowdTile = null;
  }
  return (crowdTile && ctx.createPattern(crowdTile as CanvasImageSource, "repeat")) || "#232C46";
}

const WOOD_A = "#C99258";
const WOOD_B = "#B98149";
const BAND = "#2E7BC4";
const BOARDS = ["#F2C75C", "#3FD7F2", "#F5F5F7", "#E8374A", "#2F6BFF"];

function fillPoly(ctx: CanvasRenderingContext2D, pts: readonly Projected[], fill: string | CanvasPattern | CanvasGradient): void {
  ctx.beginPath();
  polyPath(pts, ctx);
  ctx.fillStyle = fill;
  ctx.fill();
}

/** A strip of the track's surface across [e0, e1] between s0 and s1, projected (null when unseen). */
function strip(cam: ChaseCam, s0: number, s1: number, e0: number, e1: number, up = 0): { pts: Projected[]; z: number } | null {
  return projectPoly(cam, [trackPoint(s0, e0, up), trackPoint(s1, e0, up), trackPoint(s1, e1, up), trackPoint(s0, e1, up)]);
}

/** The hall, the infield and the track, far to near (the riders and drafts go on top). */
function drawHall(ctx: CanvasRenderingContext2D, cam: ChaseCam, b: Bounds, tick: number): void {
  // The roof and the far wall: a dark vault with rows of lamps (flat: it never moves against the stands enough to read).
  const sky = ctx.createLinearGradient(0, b.y0, 0, cam.cy + 40);
  sky.addColorStop(0, "#05070E");
  sky.addColorStop(1, "#141B30");
  ctx.fillStyle = sky;
  ctx.fillRect(b.x0, b.y0, b.x1 - b.x0, b.y1 - b.y0);

  // The infield (flat, at the blue band's level): one polygon round the inner edge.
  const inner: V3[] = [];
  for (let i = NSEG; i > 0; i--) inner.push(trackPoint(i * SEG, -SV_BAND - 0.05));
  const field = projectPoly(cam, inner);
  if (field) fillPoly(ctx, field.pts, "#15203A");

  const items: Item[] = [];
  const crowd = crowdPattern(ctx);
  for (let i = 0; i < NSEG; i++) {
    const s0 = i * SEG;
    const s1 = s0 + SEG;
    // The track: blue band, boards (alternate shades: the speed you see), lines, the fence.
    const surf = strip(cam, s0, s1, -SV_BAND, SV_TRACK_E);
    if (surf && inBounds(surf.pts, b)) {
      items.push({
        z: surf.z,
        draw: () => {
          const band = strip(cam, s0, s1, -SV_BAND, 0);
          if (band) fillPoly(ctx, band.pts, BAND);
          const wood = strip(cam, s0, s1, 0, SV_TRACK_E);
          if (wood) fillPoly(ctx, wood.pts, i % 2 === 0 ? WOOD_A : WOOD_B);
          // The black measuring line, the red sprinters' line, the white dashes between the lanes, the blue stayers' line.
          const lines: [number, number, string, boolean][] = [
            [0.12, 0.2, "#151515", false],
            [0.82, 0.9, RED, false],
            [(trackE(0) + trackE(256)) / 2 - 0.05, (trackE(0) + trackE(256)) / 2 + 0.05, "rgba(245,245,247,0.85)", true],
            [4.6, 4.68, BAND, false],
          ];
          for (const [e0, e1, colour, dash] of lines) {
            if (dash && i % 2 === 1) continue;
            const l = strip(cam, s0, s1, e0, e1, 0.005);
            if (l) fillPoly(ctx, l.pts, colour);
          }
          // The start/finish line across the boards.
          if (i === 0) {
            const fl = strip(cam, 0, 0.35, 0, SV_TRACK_E, 0.006);
            if (fl) fillPoly(ctx, fl.pts, TEXT);
          }
          // Every 50 m a small white mark on the band.
          if (i % 25 === 0) {
            const m = strip(cam, s0, s0 + 0.5, -SV_BAND, -0.1, 0.005);
            if (m) fillPoly(ctx, m.pts, "rgba(245,245,247,0.8)");
          }
        },
      });
    }
    // The fence (advertising boards), the stands and the wall with its lamps.
    const fence = projectPoly(cam, [trackPoint(s0, SV_TRACK_E), trackPoint(s1, SV_TRACK_E), trackPoint(s1, SV_TRACK_E, 1.1), trackPoint(s0, SV_TRACK_E, 1.1)]);
    const stand = projectPoly(cam, [hallPoint(s0, 0, 0), hallPoint(s1, 0, 0), hallPoint(s1, STAND_OUT, STAND_UP), hallPoint(s0, STAND_OUT, STAND_UP)]);
    const wall = projectPoly(cam, [hallPoint(s0, STAND_OUT, STAND_UP), hallPoint(s1, STAND_OUT, STAND_UP), hallPoint(s1, STAND_OUT + 2, WALL_UP), hallPoint(s0, STAND_OUT + 2, WALL_UP)]);
    const zs = [fence, stand, wall].filter((p): p is NonNullable<typeof p> => p !== null);
    if (zs.length && zs.some((p) => inBounds(p.pts, b))) {
      items.push({
        z: Math.max(...zs.map((p) => p.z)),
        draw: () => {
          if (wall) {
            fillPoly(ctx, wall.pts, "#0E1424");
            // A lamp every 8 m along the wall.
            if (i % 4 === 0) {
              const lamp = projectPoly(cam, [hallPoint(s0, STAND_OUT + 1, WALL_UP - 2.6), hallPoint(s0 + 1.6, STAND_OUT + 1, WALL_UP - 2.6), hallPoint(s0 + 1.6, STAND_OUT + 1.2, WALL_UP - 1.8), hallPoint(s0, STAND_OUT + 1.2, WALL_UP - 1.8)]);
              if (lamp) fillPoly(ctx, lamp.pts, "rgba(255,240,200,0.92)");
            }
          }
          if (stand) {
            fillPoly(ctx, stand.pts, crowd);
            ctx.globalAlpha = 0.25;
            fillPoly(ctx, stand.pts, "#0A0F1C");
            ctx.globalAlpha = 1;
          }
          if (fence) fillPoly(ctx, fence.pts, BOARDS[Math.floor(i / 3) % BOARDS.length]!);
        },
      });
    }
  }
  items.sort((a, b2) => b2.z - a.z);
  for (const it of items) it.draw();

  // Floodlight glow over the boards.
  void tick;
}

/* ================================ Riders ================================ */

interface RiderLook {
  jersey: string;
  helmet: string;
  label: string;
  me: boolean;
}

/**
 * A rider on a bike seen from behind, standing on the track at `s` m round, `e` m up the banking: drawn upright to the
 * banked surface (riders lean with the banking), sized by the camera's depth. Legs turn with the distance ridden.
 */
function drawRider(ctx: CanvasRenderingContext2D, cam: ChaseCam, s: number, e: number, look: RiderLook, crank: number): void {
  const foot = project(cam, trackPoint(s, e, 0));
  if (!foot) return;
  // The surface's normal: lean in with the banking.
  const b = e > 0 ? bankAt(s) : 0;
  const l = lineAt(s);
  const base = trackPoint(s, e, 0);
  const head = project(cam, { x: base.x - Math.sin(l.h) * Math.sin(b) * 1.5, y: base.y + Math.cos(b) * 1.5, z: base.z + Math.cos(l.h) * Math.sin(b) * 1.5 });
  if (!head) return;
  const k = foot.k;
  if (k < 1.5) return;
  const ang = Math.atan2(head.x - foot.x, foot.y - head.y);
  // Seen from above the rider is foreshortened: their height on the screen is the projected 1.5 m, not 1.5 m at k.
  const squash = Math.max(0.55, Math.min(1, Math.hypot(head.x - foot.x, head.y - foot.y) / (1.5 * k)));
  ctx.save();
  ctx.translate(foot.x, foot.y);
  ctx.rotate(ang);
  ctx.scale(k, k * squash);
  // Shadow on the boards.
  ctx.fillStyle = "rgba(20,10,4,0.35)";
  ctx.beginPath();
  ctx.ellipse(0, 0, 0.32, 0.07, 0, 0, Math.PI * 2);
  ctx.fill();
  // Rear wheel: a dark tyre, the disc wheel's rim catching the light.
  ctx.fillStyle = "#0B0D14";
  ctx.beginPath();
  ctx.ellipse(0, -0.34, 0.045, 0.34, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = look.me ? GOLD : "#3A4258";
  ctx.fillRect(-0.012, -0.66, 0.024, 0.62);
  // Legs, pedalling: each foot on a crank 0.17 m long round the bottom bracket.
  const bb = -0.3;
  for (const side of [-1, 1]) {
    const a = crank + (side < 0 ? 0 : Math.PI);
    const fy = bb + Math.sin(a) * 0.17;
    const kneeY = -0.62 + Math.sin(a) * 0.12;
    ctx.strokeStyle = "#141A2E";
    ctx.lineCap = "round";
    ctx.lineWidth = 0.11;
    ctx.beginPath();
    ctx.moveTo(side * 0.09, -0.95);
    ctx.lineTo(side * 0.13, kneeY);
    ctx.lineTo(side * 0.1, fy);
    ctx.stroke();
    ctx.fillStyle = "#0B0D14";
    ctx.fillRect(side * 0.1 - 0.05, fy - 0.03, 0.1, 0.06);
  }
  // Shorts and saddle.
  ctx.fillStyle = "#141A2E";
  ctx.beginPath();
  ctx.ellipse(0, -0.98, 0.17, 0.1, 0, 0, Math.PI * 2);
  ctx.fill();
  // The back: a crouched jersey, wider at the shoulders.
  ctx.fillStyle = look.jersey;
  ctx.beginPath();
  ctx.moveTo(-0.15, -0.98);
  ctx.lineTo(0.15, -0.98);
  ctx.lineTo(0.22, -1.3);
  ctx.quadraticCurveTo(0, -1.4, -0.22, -1.3);
  ctx.closePath();
  ctx.fill();
  // Arms reaching forward to the bars (seen from behind: short, at the shoulders).
  ctx.strokeStyle = look.jersey;
  ctx.lineWidth = 0.08;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(side * 0.2, -1.28);
    ctx.lineTo(side * 0.24, -1.12);
    ctx.stroke();
  }
  // Helmet.
  ctx.fillStyle = look.helmet;
  ctx.beginPath();
  ctx.ellipse(0, -1.42, 0.12, 0.1, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // The number on the back, upright on the screen.
  const mid = { x: foot.x + (head.x - foot.x) * 0.76, y: foot.y + (head.y - foot.y) * 0.76 };
  if (look.me) {
    if (k > 20) text(ctx, "YOU", mid.x, mid.y, Math.min(16, k * 0.16), "#1A1206", "center", 900);
  } else if (k > 9) text(ctx, look.label, mid.x, mid.y, Math.max(8, Math.min(22, k * 0.19)), numberInk(look.jersey), "center", 900);
}

/* ================================ The draft ================================ */

/**
 * A rival's slipstream on the boards: from their back wheel to exactly the sim's reach behind, the rival's lane wide,
 * shading off behind, with streaks of air flowing back through it. Brighter while you're in it.
 */
function drawDraft(ctx: CanvasRenderingContext2D, cam: ChaseCam, s: number, e: number, reach: number, on: boolean, tick: number, still: boolean): void {
  const half = 0.5;
  const steps = Math.max(2, Math.ceil(reach / 0.5));
  for (let j = 0; j < steps; j++) {
    const a = s - (reach * j) / steps;
    const c = s - (reach * (j + 1)) / steps;
    const q = strip(cam, c, a, e - half, e + half, 0.01);
    if (!q) continue;
    const fade = 1 - j / steps;
    ctx.globalAlpha = (on ? 0.5 : 0.26) * (0.25 + 0.75 * fade);
    fillPoly(ctx, q.pts, CYAN);
  }
  ctx.globalAlpha = 1;
  // Streaks of air: short lines flowing back from the rider, at three heights and three places across.
  const n = 9;
  ctx.lineCap = "round";
  for (let j = 0; j < n; j++) {
    const phase = still ? (j + 0.5) / n : ((tick * (on ? 0.035 : 0.025) + j * 0.37) % 1 + 1) % 1;
    const back = 0.4 + phase * (reach - 0.4);
    const across = e + ((j % 3) - 1) * 0.28;
    const up = 0.35 + (Math.floor(j / 3) % 3) * 0.38;
    const p0 = project(cam, trackPoint(s - back, across, up));
    const p1 = project(cam, trackPoint(s - back - 0.9, across, up));
    if (!p0 || !p1) continue;
    ctx.strokeStyle = on ? "rgba(160,240,255,0.9)" : "rgba(120,220,245,0.55)";
    ctx.globalAlpha = 1 - phase;
    ctx.lineWidth = Math.max(1, p0.k * 0.035);
    ctx.beginPath();
    ctx.moveTo(p0.x, p0.y);
    ctx.lineTo(p1.x, p1.y);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  ctx.lineCap = "butt";
}

/* ================================ The view ================================ */

/** The race seen from the chase camera, over the bounds (world units): the world's own box, or the screen beyond it. */
function drawView(ctx: CanvasRenderingContext2D, s: SlipstreamState, b: Bounds): void {
  const still = reducedMotion();
  const tick = s.tick;
  const cam = slipstreamCam(s.pos, s.lat);
  drawHall(ctx, cam, b, tick);

  // The drafts behind every rival still racing.
  for (let i = 0; i < SS_RIVALS; i++) {
    const o = rivalAt(s.rivals, i, tick);
    if (o.pos >= SS_DIST) continue;
    const gap = o.pos - s.pos;
    if (gap < -8 * SS_M) continue;
    drawDraft(ctx, cam, o.pos / SS_M, trackE(o.lat), s.lv.draftGap / SS_M, s.draft === i, tick, still);
  }

  // Riders far to near (you among them).
  const riders: { z: number; draw: () => void }[] = [];
  for (let i = 0; i < SS_RIVALS; i++) {
    const o = rivalAt(s.rivals, i, tick);
    if (o.pos >= SS_DIST + 40 * SS_M) continue;
    const p = project(cam, trackPoint(o.pos / SS_M, trackE(o.lat)));
    if (!p) continue;
    const colour = SLIPSTREAM_RIVAL_COLOURS[i]!;
    riders.push({ z: p.z, draw: () => drawRider(ctx, cam, o.pos / SS_M, trackE(o.lat), { jersey: colour, helmet: colour === "#F5F5F7" ? "#C9CED8" : "#141A2E", label: `${i + 1}`, me: false }, (o.pos / SS_M / 7.4) * Math.PI * 2) });
  }
  const me = project(cam, trackPoint(s.pos / SS_M, trackE(s.lat)));
  if (me) riders.push({ z: me.z, draw: () => drawRider(ctx, cam, s.pos / SS_M, trackE(s.lat), { jersey: GOLD, helmet: "#141A2E", label: "YOU", me: true }, (s.pos / SS_M / 7.4) * Math.PI * 2) });
  riders.sort((a, c) => c.z - a.z);
  for (const r of riders) r.draw();

  // Speed: streaks at the screen's sides while you sprint (more the faster you go).
  if (!still && s.sprint && s.energy > 0 && !s.ended) {
    const n = 10;
    ctx.strokeStyle = "rgba(245,245,247,0.22)";
    ctx.lineWidth = 2;
    for (let j = 0; j < n; j++) {
      const ph = ((tick * 0.09 + j * 0.61) % 1 + 1) % 1;
      const side = j % 2 === 0 ? -1 : 1;
      const y = 120 + ((j * 97) % 420);
      const x = W / 2 + side * (150 + ph * 120);
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + side * 40, y + (y - 300) * 0.12);
      ctx.stroke();
    }
  }
}

/* ================================ HUD and moments ================================ */

function drawHud(ctx: CanvasRenderingContext2D, s: SlipstreamState, tick: number, still: boolean): void {
  ctx.fillStyle = "rgba(7,9,16,0.82)";
  ctx.fillRect(0, 0, W, SV_HUD_H);
  const y = 18;
  text(ctx, `${slipstreamPartsSum(s)}`, 12, y, 20, TEXT, "left", 900);
  ctx.font = `900 20px ${FONT}`;
  const sw = ctx.measureText(`${slipstreamPartsSum(s)}`).width;
  text(ctx, "PTS", 16 + sw, y + 2, 10, DIM, "left");
  const place = slipstreamPlace(s);
  text(ctx, ordinal(place), W / 2 - 46, y, 20, place === 1 ? GOLD : TEXT, "center", 900);
  text(ctx, `/${SS_RIVALS + 1}`, W / 2 - 46 + 26, y + 2, 10, DIM, "left");
  const lap = Math.min(SS_LAPS, Math.floor(s.pos / (SS_LAP_M * SS_M)) + 1);
  text(ctx, `LAP ${lap}/${SS_LAPS}`, W / 2 + 46, y, 14, TEXT, "center", 900);
  const kmh = Math.round((s.v * 216) / 256);
  text(ctx, `${kmh}`, W - 40, y, 20, TEXT, "right", 900);
  text(ctx, "KM/H", W - 12, y + 2, 10, DIM, "right");
  // Energy: a slim bar along the strip's foot.
  const share = s.energy / SS_E_MAX;
  const low = share < 0.2;
  const by = 36;
  text(ctx, "ENERGY", 12, by + 2, 8, DIM, "left", 800);
  const x0 = 52;
  const x1 = W - 12;
  ctx.fillStyle = "rgba(255,255,255,0.12)";
  ctx.fillRect(x0, by - 1, x1 - x0, 6);
  const flash = low && !still && Math.floor(tick / 10) % 2 === 0;
  ctx.fillStyle = flash ? RED : low ? "#FF8A5C" : s.sprint && s.energy > 0 ? GOLD : s.draft >= 0 ? CYAN : "#E2BE74";
  ctx.fillRect(x0, by - 1, (x1 - x0) * share, 6);
}

/** The status under the strip: in a slipstream (recovering), sprinting, out of energy. */
function drawStatus(ctx: CanvasRenderingContext2D, s: SlipstreamState): void {
  if (s.ended) return;
  let msg = "";
  let colour = CYAN;
  if (s.draft >= 0) msg = s.sprint && s.energy > 0 ? `IN #${s.draft + 1}'S SLIPSTREAM · SPRINTING` : `IN #${s.draft + 1}'S SLIPSTREAM · RECOVERING`;
  else if (s.sprint && s.energy > 0) {
    msg = "SPRINTING";
    colour = GOLD;
  } else if (s.energy === 0) {
    msg = "NO ENERGY";
    colour = RED;
  }
  if (msg) popText(ctx, msg, W / 2, SV_HUD_H + 16, 12, colour);
}

function drawMoments(ctx: CanvasRenderingContext2D, s: SlipstreamState, still: boolean): void {
  const tick = s.tick;
  for (const p of s.pops) {
    const age = tick - p.t;
    if (age < 0 || age > 60) continue;
    ctx.globalAlpha = clamp01(1 - age / 60);
    const rise = still ? 0 : age * 0.4;
    const y = 150 - rise;
    if (p.k === 2) popText(ctx, `SLINGSHOT! PAST #${p.r + 1}`, W / 2, y - 18, 22, GOLD);
    else if (p.k === 1) popText(ctx, `PAST #${p.r + 1}`, W / 2, y, 17, GREEN);
    else if (p.k === 4) popText(ctx, `#${p.r + 1} GOES PAST`, W / 2, y, 15, "#FF8A5C");
    else if (p.k === 6) popText(ctx, "OUT OF ENERGY", W / 2, y, 17, RED);
    ctx.globalAlpha = 1;
  }
  const midY = 230;
  if (s.ended === 1) {
    const place = slipstreamPlace(s);
    ctx.fillStyle = "rgba(7,9,16,0.55)";
    ctx.fillRect(0, midY - 44, W, 84);
    popText(ctx, `FINISHED ${ordinal(place).toUpperCase()}`, W / 2, midY - 12, 30, place === 1 ? GOLD : TEXT);
    popText(ctx, `${slipstreamSeconds(s.endTick)} · fastest rival ${slipstreamSeconds(s.rivals.par)}`, W / 2, midY + 20, 13, TEXT);
  } else if (s.ended === 2) {
    ctx.fillStyle = "rgba(7,9,16,0.55)";
    ctx.fillRect(0, midY - 44, W, 84);
    popText(ctx, "TIME", W / 2, midY - 12, 32, RED);
    popText(ctx, `${SS_RUN_TICKS / 60} s on the clock`, W / 2, midY + 20, 13, TEXT);
  } else {
    // Distance to go, on the last lap; the hint at the start.
    const togo = Math.max(0, Math.ceil((SS_DIST - s.pos) / SS_M));
    if (togo <= SS_LAP_M) popText(ctx, `${togo} m`, W / 2, SV_HUD_H + 40, 20, togo <= 200 ? GOLD : TEXT);
    if (tick < 240 && s.acted === 0) {
      ctx.globalAlpha = clamp01(1 - tick / 240) + 0.3;
      popText(ctx, "HOLD SPRINT · SWING OUT TO PASS", W / 2, 560, 15, GOLD);
      ctx.globalAlpha = 1;
    }
  }
}

/** The whole frame (the world's box). */
export function drawSlipstream(ctx: CanvasRenderingContext2D, s: SlipstreamState, size: CanvasSize): void {
  const still = reducedMotion();
  ctx.save();
  ctx.scale(size.width / W, size.height / H);
  ctx.beginPath();
  ctx.rect(0, 0, W, H);
  ctx.clip();
  drawView(ctx, s, { x0: 0, y0: 0, x1: W, y1: H });
  drawStatus(ctx, s);
  drawMoments(ctx, s, still);
  drawHud(ctx, s, s.tick, still);
  ctx.restore();
}

/** The play screen's frame: the world, then the view carried on past its edges (slipstreamAmbient). */
export function drawSlipstreamPlay(ctx: CanvasRenderingContext2D, s: SlipstreamState, size: CanvasSize): void {
  drawSlipstream(ctx, s, size);
  repaintBeyond(s);
}

/** The sim game with this art (what the stills, reveals and intro draw). */
export function slipstreamArtGame(level?: Level | null): ArcadeGame<SlipstreamState, ArcadeInputEvent | null> {
  return { ...slipstreamGameFor(level), draw: drawSlipstream };
}

/** The play stage's game: the art plus the view beyond the world. */
export function slipstreamPlayGame(level?: Level | null): ArcadeGame<SlipstreamState, ArcadeInputEvent | null> {
  return { ...slipstreamGameFor(level), draw: drawSlipstreamPlay };
}

/* ================================ Beyond the world ================================ */

/**
 * The static scene: the first paint and the reduced-motion fallback only (the hall's dark and the boards' colour
 * below); slipstreamAmbient paints the live view over it.
 */
export function slipstreamScene(ctx: CanvasRenderingContext2D, view: ArenaSceneView): void {
  const g = ctx.createLinearGradient(0, view.top, 0, view.bottom);
  g.addColorStop(0, "#05070E");
  g.addColorStop(0.4, "#141B30");
  g.addColorStop(0.55, WOOD_B);
  g.addColorStop(1, WOOD_A);
  ctx.fillStyle = g;
  ctx.fillRect(view.left, view.top, view.right - view.left, view.bottom - view.top);
}

let beyond: { ctx: CanvasRenderingContext2D; m: DOMMatrix; view: ArenaSceneView; clipTop: number } | null = null;
let beyondState: SlipstreamState | null = null;
let lastBeyond: SlipstreamState | null = null;

const SEAM = 4;

function paintBeyond(ctx: CanvasRenderingContext2D, view: ArenaSceneView, s: SlipstreamState): void {
  ctx.save();
  ctx.beginPath();
  // Only round the world (its own canvas covers the rest), overlapping it by SEAM units: the world's canvas is resampled
  // to the screen, so its edge pixels are part see-through and must have the same view under them, not a stale frame.
  if (view.left < SEAM) ctx.rect(view.left, view.top, SEAM - view.left, view.bottom - view.top);
  if (view.right > W - SEAM) ctx.rect(W - SEAM, view.top, view.right - W + SEAM, view.bottom - view.top);
  if (view.bottom > H - SEAM) ctx.rect(view.left, H - SEAM, view.right - view.left, view.bottom - H + SEAM);
  ctx.clip();
  drawView(ctx, s, { x0: view.left, y0: view.top, x1: view.right, y1: view.bottom });
  ctx.restore();
}

/**
 * The view on past the world's edges (display only; ArcadeArenaSlot's ambient, under the world's canvas): the hall,
 * the boards and the riders run on to the screen's sides and bottom with no seam. The world's frames repaint it
 * (drawSlipstreamPlay), so it never lags the world.
 */
export const slipstreamAmbient: ArenaAmbient = {
  region: "all",
  draw(ctx, view) {
    beyond = { ctx, m: ctx.getTransform(), view, clipTop: Math.max(view.top, view.boxTop ?? 0) };
    lastBeyond = null;
    if (beyondState) paintBeyond(ctx, view, beyondState);
    else slipstreamScene(ctx, view);
  },
};

function repaintBeyond(s: SlipstreamState): void {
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
