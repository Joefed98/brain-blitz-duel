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
import { onlyBelowShows, type ArenaAmbient, type ArenaSceneView } from "./arenaScene.renderer";
import { reducedMotion } from "./art.renderer";
import { polyPath, project, projectPoly, type ChaseCam, type Projected, type V3 } from "./chaseCam";
import { rivalAt, slipstreamGameFor, slipstreamPlace, SLIPSTREAM_REV_2, SS_DIST, SS_EXIT_1, SS_LAP, SS_M, SS_RIVALS, type SlipstreamState } from "./slipstream";
import { drawSlipstreamDay, slipstreamDayScene } from "./slipstream2.renderer";
import { drawSlipstreamHud, slipstreamOpenAttack, SS_HUD_H, SS_HUD_W } from "./slipstreamHud.renderer";
import { holdsWorld, opaque, showWorld } from "./onePicture.renderer";
import { bankAt, lineAt, slipstreamCam, slipstreamRideE, SV_BAND, SV_LAP, SV_TRACK_E, trackE, trackPoint } from "./slipstreamView";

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
const TEXT = "#F5F5F7";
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
  /** Where the sky starts, while only the strip under the world is painted (y0 is the strip's own top then). */
  sky?: number;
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
  const sky = ctx.createLinearGradient(0, b.sky ?? b.y0, 0, cam.cy + 40);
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
  const myE = slipstreamRideE(s.lat, s.height);
  const cam = slipstreamCam(s.pos, s.lat, myE);
  drawHall(ctx, cam, b, tick);
  drawChevrons(ctx, cam, s, still);
  drawCoverRing(ctx, cam, s);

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
  const me = project(cam, trackPoint(s.pos / SS_M, myE));
  if (me) riders.push({ z: me.z, draw: () => drawRider(ctx, cam, s.pos / SS_M, myE, { jersey: GOLD, helmet: "#141A2E", label: "YOU", me: true }, (s.pos / SS_M / 7.4) * Math.PI * 2) });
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

/* ================================ The swoop's chevrons and the cover ring ================================ */

/**
 * The swoop's gold chevrons high on the banking round each bend's exit (e 3.9 … 6.7 m): dim over the sim's good window
 * (lv.swoopGood either side of the exit), bright over its perfect one (lv.swoopPerfect), so a dive from the high line
 * on bright gold is a perfect swoop (the bounds rule: the drawn window is the graded one). Brighter while you ride high.
 */
function drawChevrons(ctx: CanvasRenderingContext2D, cam: ChaseCam, s: SlipstreamState, still: boolean): void {
  const lap = Math.floor(s.pos / SS_LAP);
  const good = s.lv.swoopGood / SS_M;
  const perfect = s.lv.swoopPerfect / SS_M;
  const glow = s.up === 1 ? 1 : 0.55;
  for (const exit of [lap * SS_LAP + SS_EXIT_1, (lap + 1) * SS_LAP, (lap + 1) * SS_LAP + SS_EXIT_1]) {
    const x = exit / SS_M;
    if (x < s.pos / SS_M - good - 2 || x > s.pos / SS_M + 80) continue;
    const zone = strip(cam, x - good, x + good, 3.9, 6.7, 0.01);
    if (zone) {
      ctx.globalAlpha = 0.16 * glow;
      fillPoly(ctx, zone.pts, "#FFD36A");
    }
    // The chevrons: one every metre over the window, bright inside the perfect one.
    for (let m = -good; m <= good - 0.5; m += 1) {
      const inner = Math.abs(m + 0.5) <= perfect;
      const pulse = still ? 1 : 0.75 + 0.25 * Math.sin(s.tick * 0.2 + m);
      ctx.globalAlpha = (inner ? 0.9 * pulse : 0.32) * glow;
      const c = [trackPoint(x + m, 6.5, 0.012), trackPoint(x + m + 0.5, 5.3, 0.012), trackPoint(x + m, 4.1, 0.012), trackPoint(x + m + 0.25, 4.1, 0.012), trackPoint(x + m + 0.75, 5.3, 0.012), trackPoint(x + m + 0.25, 6.5, 0.012)];
      const q = projectPoly(cam, c);
      if (q) fillPoly(ctx, q.pts, inner ? "#FFD36A" : "#E2B85A");
    }
    ctx.globalAlpha = 1;
  }
}

/** The cover window's ring on the boards 1.3 m behind the attacker's wheel (the HUD draws its closing arc over it). */
function drawCoverRing(ctx: CanvasRenderingContext2D, cam: ChaseCam, s: SlipstreamState): void {
  const open = slipstreamOpenAttack(s);
  if (!open) return;
  const o = rivalAt(s.rivals, open.r, s.tick);
  const cs = o.pos / SS_M - 1.3;
  const ce = trackE(o.lat);
  const k = 1 + 0.4 * open.left;
  const ring = (r: number) => {
    const pts: V3[] = [];
    for (let i = 0; i < 32; i++) {
      const a = (i / 32) * Math.PI * 2;
      pts.push(trackPoint(cs + Math.cos(a) * r * k, ce + Math.sin(a) * r * k, 0.02));
    }
    return projectPoly(cam, pts);
  };
  const outer = ring(0.86);
  const inner = ring(0.7);
  if (!outer || !inner) return;
  ctx.beginPath();
  polyPath(outer.pts, ctx);
  polyPath([...inner.pts].reverse(), ctx);
  ctx.fillStyle = "rgba(255,211,106,0.95)";
  ctx.fill("evenodd");
}

/* ================================ The HUD and the finishes ================================ */

/** Display memory: when this frame's race was first seen ended (the finishes' clock; never read by the sim). */
let endSeen: { key: string; ms: number } | null = null;
function finishSeconds(s: SlipstreamState): number {
  if (!s.ended) return 0;
  const key = `${s.seed}:${s.endTick}:${s.pos}`;
  const now = typeof performance !== "undefined" ? performance.now() : 0;
  if (!endSeen || endSeen.key !== key) endSeen = { key, ms: now };
  // A still (reduced motion, the reveal) shows the finish's words settled.
  return reducedMotion() ? 1.6 : (now - endSeen.ms) / 1000;
}

/** The finishes in 2D: gold light and confetti over a win, the hall dimming blue on a loss or at the buzzer. */
function drawFinish(ctx: CanvasRenderingContext2D, s: SlipstreamState, t: number): void {
  if (!s.ended) return;
  const won = s.ended === 1 && slipstreamPlace(s) === 1;
  const k = clamp01((t - (won ? 0.9 : 0.9)) / (won ? 0.7 : 1.5));
  if (won) {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, `rgba(255,200,90,${0.28 * k})`);
    g.addColorStop(0.6, `rgba(255,200,90,${0.08 * k})`);
    g.addColorStop(1, "rgba(255,200,90,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    // Confetti falling from the top (display only: a fixed pattern moved by the finish's clock).
    for (let i = 0; i < 90; i++) {
      const tt = Math.max(0, t - 0.9 - ((i * 0.37) % 1) * 0.6);
      if (t < 0.9) break;
      const x = ((i * 97.13) % 1) * W + Math.sin(tt * 2 + i) * 12;
      const y = -10 + tt * (70 + ((i * 0.61) % 1) * 60);
      if (y > H) continue;
      ctx.fillStyle = i % 3 === 0 ? "#FFFFFF" : i % 3 === 1 ? GOLD : "#FFE08A";
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(tt * 4 + i);
      ctx.fillRect(-3, -1.5, 6, 3);
      ctx.restore();
    }
  } else {
    ctx.fillStyle = `rgba(20,40,110,${0.32 * k})`;
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = `rgba(4,6,12,${0.2 * k})`;
    ctx.fillRect(0, 0, W, H);
  }
}

/** Whether a race has the signed look (slipstreamRev 2, the daylight hall); the first stamp keeps the one it was played in. */
const dayLook = (s: Readonly<SlipstreamState>): boolean => s.rev >= SLIPSTREAM_REV_2;
/** The signed look's whole picture: the play screen when it runs past the box, else the box. */
const dayBounds = (): Bounds => {
  const r = slipstreamBeyondRect();
  return r ? { x0: r.left, y0: r.top, x1: r.right, y1: r.bottom } : { x0: 0, y0: 0, x1: W, y1: H };
};

/** The whole frame (the world's box). */
export function drawSlipstream(ctx: CanvasRenderingContext2D, s: SlipstreamState, size: CanvasSize, whole: Bounds = { x0: 0, y0: 0, x1: W, y1: H }, saved = false): void {
  ctx.save();
  ctx.scale(size.width / W, size.height / H);
  ctx.beginPath();
  ctx.rect(0, 0, W, H);
  ctx.clip();
  if (dayLook(s)) {
    drawSlipstreamDay(ctx, s, whole, { x0: 0, y0: 0, x1: W, y1: H }, saved);
    ctx.restore();
    return;
  }
  drawView(ctx, s, { x0: 0, y0: 0, x1: W, y1: H });
  const t = finishSeconds(s);
  drawFinish(ctx, s, t);
  const cam = slipstreamCam(s.pos, s.lat, slipstreamRideE(s.lat, s.height));
  ctx.scale(W / SS_HUD_W, H / SS_HUD_H);
  drawSlipstreamHud(ctx, s, {
    project: (ps, pe, up) => {
      const p = project(cam, trackPoint(ps, pe, up));
      return p ? { x: (p.x * SS_HUD_W) / W, y: (p.y * SS_HUD_H) / H } : null;
    },
    finishT: t,
  });
  ctx.restore();
}

/** The play screen's frame: the world, then the view carried on past its edges (slipstreamAmbient). */
export function drawSlipstreamPlay(ctx: CanvasRenderingContext2D, s: SlipstreamState, size: CanvasSize): void {
  if (dayLook(s) && holdsWorld(beyond, ctx, W, H, size)) {
    // The signed look is drawn once, behind, and the box shows it.
    onePicture = true;
    repaintBeyond(s);
    onePicture = false;
    showWorld(beyond, ctx, W, H, size);
    return;
  }
  opaque(ctx);
  drawSlipstream(ctx, s, size, dayBounds());
  repaintBeyond(s);
}
let onePicture = false;

/** Keep the day race at the photo finish in the saved backdrop. */
export const slipstreamRevealArt = {
  draw: (ctx: CanvasRenderingContext2D, s: SlipstreamState, size: CanvasSize) => drawSlipstream(ctx, s, size, undefined, true),
};

/** The sim game with this art (what the stills and intro draw). */
export function slipstreamArtGame(level?: Level | null, rev?: number): ArcadeGame<SlipstreamState, ArcadeInputEvent | null> {
  return { ...slipstreamGameFor(level, rev), draw: drawSlipstream };
}

/** The play stage's game: the art plus the view beyond the world. */
export function slipstreamPlayGame(level?: Level | null, rev?: number): ArcadeGame<SlipstreamState, ArcadeInputEvent | null> {
  return { ...slipstreamGameFor(level, rev), draw: drawSlipstreamPlay };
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
/**
 * What the last 3D frame showed past the world (half size), the world rect it covers and the layer it was made for: laid
 * again when the layer is cleared (a new size), as the 3D canvas can only be read in the task that drew it.
 */
let beyondCopy: { canvas: HTMLCanvasElement; on: unknown; x: number; y: number; w: number; h: number } | null = null;

const SEAM = 4;

function paintBeyond(ctx: CanvasRenderingContext2D, view: ArenaSceneView, s: SlipstreamState): void {
  if (dayLook(s)) {
    // The signed look draws each margin by itself, skipping what lies outside it.
    const whole = dayBounds();
    if (onePicture) {
      drawSlipstreamDay(ctx, s, whole);
      return;
    }
    for (const m of [{ x0: view.left, y0: view.top, x1: SEAM, y1: view.bottom }, { x0: W - SEAM, y0: view.top, x1: view.right, y1: view.bottom }, { x0: view.left, y0: H - SEAM, x1: view.right, y1: view.bottom }]) {
      if ((m.x1 === SEAM && view.left >= SEAM) || m.x1 <= m.x0 || m.y1 <= m.y0) continue;
      if (m.x1 - m.x0 <= SEAM || m.y1 - m.y0 <= SEAM) continue;
      ctx.save();
      ctx.beginPath();
      ctx.rect(m.x0, m.y0, m.x1 - m.x0, m.y1 - m.y0);
      ctx.clip();
      drawSlipstreamDay(ctx, s, whole, m);
      ctx.restore();
    }
    return;
  }
  ctx.save();
  ctx.beginPath();
  // Only round the world (its own canvas covers the rest), overlapping it by SEAM units: the world's canvas is resampled
  // to the screen, so its edge pixels are part see-through and must have the same view under them, not a stale frame.
  const below = onlyBelowShows(view, W);
  if (!below && view.left < SEAM) ctx.rect(view.left, view.top, SEAM - view.left, view.bottom - view.top);
  if (!below && view.right > W - SEAM) ctx.rect(W - SEAM, view.top, view.right - W + SEAM, view.bottom - view.top);
  if (view.bottom > H - SEAM) ctx.rect(view.left, H - SEAM, view.right - view.left, view.bottom - H + SEAM);
  ctx.clip();
  // The strip's own bounds: drawHall leaves out every stretch of the hall that never reaches it.
  drawView(ctx, s, { x0: view.left, y0: below ? H - SEAM : view.top, x1: view.right, y1: view.bottom, sky: view.top });
  ctx.restore();
}

/** The signed look's first paint and its reduced-motion ground (slipstreamScene is the first stamp's). */
export function slipstreamDayGround(ctx: CanvasRenderingContext2D, view: ArenaSceneView): void {
  slipstreamDayScene(ctx, { x0: view.left, y0: view.top, x1: view.right, y1: view.bottom });
}

/**
 * The view on past the world's edges (display only; ArcadeArenaSlot's ambient, under the world's canvas): the hall,
 * the boards and the riders run on to the screen's sides and bottom with no seam. The world's frames repaint it
 * (drawSlipstreamPlay), so it never lags the world.
 */
export const slipstreamAmbient: ArenaAmbient = {
  region: "all",
  kept: () => (beyondState ? beyondState.ended === 0 : beyondCopy !== null),
  draw(ctx, view) {
    beyond = { ctx, m: ctx.getTransform(), view, clipTop: Math.max(view.top, view.boxTop ?? 0) };
    lastBeyond = null;
    if (beyondState) {
      // The slot has just wiped its canvas: the whole picture again, in one pass.
      onePicture = dayLook(beyondState);
      paintBeyond(ctx, view, beyondState);
      onePicture = false;
      return;
    }
    if (beyondCopy && beyondCopy.on !== ctx.canvas) beyondCopy = null;
    slipstreamScene(ctx, view);
    if (beyondCopy) ctx.drawImage(beyondCopy.canvas, beyondCopy.x, beyondCopy.y, beyondCopy.w, beyondCopy.h);
  },
};

function repaintBeyond(s: SlipstreamState): void {
  beyondState = s;
  beyondCopy = null;
  const b = beyond;
  if (!b) return;
  const canvas = b.ctx.canvas as HTMLCanvasElement;
  if (!canvas.isConnected) {
    beyond = null;
    beyondState = null;
    return;
  }
  if (s === lastBeyond && !(s.ended && dayLook(s))) return;
  lastBeyond = s;
  const ctx = b.ctx;
  ctx.save();
  ctx.setTransform(b.m);
  ctx.beginPath();
  if (dayLook(s)) {
    // On whole pixels: a clip a hair off them makes every shape in the picture dearer to draw.
    const x = Math.round(b.view.left * b.m.a + b.m.e), y = Math.round(b.clipTop * b.m.d + b.m.f);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    // Wiped first, so the browser need not carry the last frame over before it is painted out.
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.rect(x, y, Math.round(b.view.right * b.m.a + b.m.e) - x, Math.round(b.view.bottom * b.m.d + b.m.f) - y);
    ctx.clip();
    ctx.setTransform(b.m);
  } else {
    ctx.rect(b.view.left, b.clipTop, b.view.right - b.view.left, b.view.bottom - b.clipTop);
    ctx.clip();
  }
  paintBeyond(ctx, b.view, s);
  ctx.restore();
}

/* ================================ The reveal's picture (flat) ================================ */

/** The race's line for the reveal: where you rode (m raced, m up the banking) and what you were doing, and each pass. */
export interface SlipstreamRaceLine {
  /** The signed look's daylight colours (slipstreamRev 2). */
  day?: boolean;
  line: readonly { s: number; e: number; kind: 0 | 1 | 2 }[];
  passes: readonly { s: number; e: number }[];
}

/**
 * The reveal's picture without WebGL (the gallery's reveal, drawn flat): the oval from straight above, the track's
 * boards and blue band, your line over it, cyan where you drafted and gold where you swooped or sprinted, a white dot
 * at each pass, and the finish line. The 3D view paints the same from above (slipstream3d.ts paintSlipstreamReveal).
 */
export function paintSlipstreamRevealFlat(ctx: CanvasRenderingContext2D, race: SlipstreamRaceLine, w: number, h: number): void {
  const day = race.day === true;
  ctx.fillStyle = day ? "#33426e" : "#07070A"; // design-lint-ignore: game art (the stands)
  ctx.fillRect(0, 0, w, h);
  // The oval stands upright (its straights run up the picture), fitted with a margin.
  const spanX = 2 * (24 + SV_TRACK_E + 4);
  const spanZ = 2 * (24 + SV_TRACK_E + 4) + (SV_LAP - 2 * Math.PI * 24) / 2;
  const k = Math.min(w / spanX, h / spanZ);
  const at = (p: V3) => ({ x: w / 2 + p.x * k, y: h / 2 - p.z * k });
  const band = (e0: number, e1: number, fill: string) => {
    ctx.beginPath();
    for (let i = 0; i <= 250; i++) {
      const q = at(trackPoint(i, e0));
      if (i === 0) ctx.moveTo(q.x, q.y);
      else ctx.lineTo(q.x, q.y);
    }
    for (let i = 250; i >= 0; i--) {
      const q = at(trackPoint(i, e1));
      ctx.lineTo(q.x, q.y);
    }
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill("evenodd");
  };
  if (day) {
    // The crowd round it, the navy boards, the grey infield.
    for (let r = 0; r < 5; r++) for (let i = 0; i < 170; i++) {
      const l = lineAt((i + (r % 2) / 2) * (SV_LAP / 170));
      const q = at({ x: l.x + Math.sin(l.h) * (8.6 + r * 1.5), y: 0, z: l.z - Math.cos(l.h) * (8.6 + r * 1.5) });
      ctx.fillStyle = ["#1b3f9c", "#eef1f7", "#c23342", "#e0a93a", "#27a0b6", "#7fb2ea"][(i * 7 + r * 11 + ((i * i) % 5)) % 6]!; // design-lint-ignore: game art (the crowd)
      ctx.beginPath();
      ctx.arc(q.x, q.y, k * 0.62, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // The infield, the blue band, the boards, the fence.
  ctx.beginPath();
  for (let i = 0; i <= 250; i++) {
    const q = at(trackPoint(i, -SV_BAND));
    if (i === 0) ctx.moveTo(q.x, q.y);
    else ctx.lineTo(q.x, q.y);
  }
  ctx.closePath();
  ctx.fillStyle = day ? "#94a2b8" : "#26304A"; // design-lint-ignore: game art (the infield)
  ctx.fill();
  band(-SV_BAND, 0, day ? "#2a72d2" : BAND); // design-lint-ignore: game art (the band)
  band(0, SV_TRACK_E, day ? "#e1ad74" : WOOD_A); // design-lint-ignore: game art (pine)
  band(0.82, 0.9, RED);
  if (day) band(2.36, 2.44, "#1f5fd6"); // design-lint-ignore: game art (the stayers' line)
  band(SV_TRACK_E, SV_TRACK_E + (day ? 0.9 : 0.4), day ? "#14265e" : GOLD); // design-lint-ignore: game art (the boards)
  // The finish line.
  const f0 = at(trackPoint(0, 0));
  const f1 = at(trackPoint(0, SV_TRACK_E));
  ctx.strokeStyle = TEXT;
  ctx.lineWidth = Math.max(2, k * 0.6);
  ctx.beginPath();
  ctx.moveTo(f0.x, f0.y);
  ctx.lineTo(f1.x, f1.y);
  ctx.stroke();
  // Your line, by what you were doing.
  const colours = [day ? "#FFFFFF" : "rgba(245,245,247,0.75)", CYAN, GOLD]; // design-lint-ignore: game art (your line)
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  if (day) {
    // An edge under it, so white and gold read on the pine.
    ctx.strokeStyle = "rgba(16,22,48,.8)"; // design-lint-ignore: game art (your line's edge)
    ctx.lineWidth = Math.max(2.5, k * 1.1) + 2.5;
    ctx.beginPath();
    race.line.forEach((q, i) => {
      const p = at(trackPoint(q.s, q.e));
      if (i) ctx.lineTo(p.x, p.y);
      else ctx.moveTo(p.x, p.y);
    });
    ctx.stroke();
  }
  ctx.lineWidth = Math.max(2.5, k * 1.1);
  for (let i = 1; i < race.line.length; i++) {
    const a = race.line[i - 1]!;
    const b = race.line[i]!;
    const p = at(trackPoint(a.s, a.e));
    const q = at(trackPoint(b.s, b.e));
    ctx.strokeStyle = colours[b.kind]!;
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.lineTo(q.x, q.y);
    ctx.stroke();
  }
  for (const p of race.passes) {
    const q = at(trackPoint(p.s, p.e));
    ctx.fillStyle = TEXT;
    ctx.strokeStyle = "#07070A";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(q.x, q.y, Math.max(4, k * 1.3), 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
}

/** The view's rect past the world (world units; the box is 0 … W × 0 … H), or null with no ambient layer up. */
export function slipstreamBeyondRect(): { left: number; top: number; right: number; bottom: number } | null {
  const b = beyond;
  if (!b || !(b.ctx.canvas as HTMLCanvasElement).isConnected) return null;
  return { left: Math.min(0, b.view.left), top: Math.min(0, b.clipTop), right: Math.max(W, b.view.right), bottom: Math.max(H, b.view.bottom) };
}

/**
 * The view past the world's edges while the 3D engine draws the world (display only). `src` is the 3D canvas, read in
 * the same task as its frame was drawn; it covers `drawn` (world units): the 3D view renders on past the box to the
 * screen's edges (slipstream3d), so the boards, the stands and the roof run on with no seam and no mirror. Where the
 * view reaches past `drawn` (a resize mid-frame), the edge bands are mirrored out as Downhill's.
 */
export function repaintBeyondFrom(src: HTMLCanvasElement, drawn: { left: number; top: number; right: number; bottom: number } = { left: 0, top: 0, right: W, bottom: H }): void {
  beyondState = null;
  const b = beyond;
  if (!b) return;
  const canvas = b.ctx.canvas as HTMLCanvasElement;
  if (!canvas.isConnected) {
    beyond = null;
    beyondCopy = null;
    return;
  }
  lastBeyond = null;
  const ctx = b.ctx;
  const v = b.view;
  ctx.save();
  ctx.setTransform(b.m);
  ctx.beginPath();
  ctx.rect(v.left, b.clipTop, v.right - v.left, v.bottom - b.clipTop);
  ctx.clip();
  const kx = src.width / (drawn.right - drawn.left);
  const ky = src.height / (drawn.bottom - drawn.top);
  // (sx, sy) in world units, mapped into the canvas that covers `drawn`.
  const band = (sx: number, sy: number, sw: number, sh: number, dx: number, dy: number, dw: number, dh: number) => {
    if (sw > 0 && sh > 0 && dw > 0 && dh > 0) ctx.drawImage(src, (sx - drawn.left) * kx, (sy - drawn.top) * ky, sw * kx, sh * ky, dx, dy, dw, dh);
  };
  const whole = drawn.left <= v.left + 0.5 && drawn.right >= v.right - 0.5 && drawn.top <= b.clipTop + 0.5 && drawn.bottom >= v.bottom - 0.5;
  if (whole) {
    ctx.drawImage(src, drawn.left, drawn.top, drawn.right - drawn.left, drawn.bottom - drawn.top);
    ctx.restore();
    // On a phone held upright only the strip under the world is kept: the world covers the rest.
    const y = onlyBelowShows(v, W) ? H - SEAM : drawn.top;
    const h = drawn.bottom - y;
    const cw = Math.max(1, Math.round(src.width / 2));
    const ch = Math.max(1, Math.round((h * ky) / 2));
    const kept = beyondCopy?.canvas ?? document.createElement("canvas");
    if (kept.width !== cw || kept.height !== ch) {
      kept.width = cw;
      kept.height = ch;
    }
    kept.getContext("2d")?.drawImage(src, 0, (y - drawn.top) * ky, src.width, h * ky, 0, 0, cw, ch);
    beyondCopy = { canvas: kept, on: canvas, x: drawn.left, y, w: drawn.right - drawn.left, h };
    return;
  }
  slipstreamScene(ctx, v);
  const down = Math.min(H, v.bottom - H);
  if (down > 0) band(0, H - 2, W, 2, 0, H, W, down);
  const up = Math.min(H, -v.top);
  if (up > 0) {
    ctx.save();
    ctx.scale(1, -1);
    band(0, 0, W, up, 0, 0, W, up);
    ctx.restore();
  }
  const left = Math.min(W, -v.left);
  if (left > 0) {
    ctx.save();
    ctx.scale(-1, 1);
    band(0, 0, left, H, 0, 0, left, H);
    if (down > 0) band(0, H - 2, left, 2, 0, H, left, down);
    ctx.restore();
  }
  const right = Math.min(W, v.right - W);
  if (right > 0) {
    ctx.save();
    ctx.translate(2 * W, 0);
    ctx.scale(-1, 1);
    band(W - right, 0, right, H, W - right, 0, right, H);
    if (down > 0) band(W - right, H - 2, right, 2, W - right, H, right, down);
    ctx.restore();
  }
  if (down > 0) band(0, H - SEAM, W, SEAM, 0, H - SEAM, W, SEAM);
  ctx.restore();
}
