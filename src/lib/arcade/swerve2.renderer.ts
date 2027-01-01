/**
 * Swerve's comeback art (swerveRev 2; display only, the sim is swerve2.ts): the signed gallery's deep-space run through a
 * rock field (docs/mockups/retired-return-dec-2026/swerve/ on draft PR 754, round 2), seen from behind the gold chevron
 * through the one chase camera in swerveLayout.ts.
 *
 * Three layers, so the 3D view and this 2D fallback draw the same game:
 *  - `drawSwerveWorld`: the backdrop (the violet nebula, the stars, the ringed lilac planet, the faint lane grid), the
 *    field's rocks far to near (teal rocks faceted with glowing veins, iron dark and metallic) and the ship.
 *  - `drawSwerveNear`: what flies between them in both modes (the bolts, the shard clouds, the Lance's beam, sparks,
 *    Expert's storm).
 *  - `drawSwerveOverlay`: everything over the world (the pills, the tags and their guides, the coach, the in-world
 *    finishes with the gold win edge or the red loss edge) and the controls bar (drag, the charge meter, Fire / Lance).
 *
 * Every rock is drawn at its sim centre with its sim radius at its place along the track, the shard clouds at theirs and
 * the ship inside its touch circle (CLAUDE.md rule 3): where a rock meets the ship on screen is where the sim says.
 */
import { isSvrState, type SvrState } from "./swerveRace";
import type { ArcadeGame, ArcadeInputEvent, CanvasSize } from "./engine";
import {
  SV4, SV_BIG, SV_BLAST, SV_CHARGE, SV_IRON, SV_LANCE_RANGE, SV_LEVELS, SV_LOCK_R, SV_RANGE, SV_ROLE_CLUSTER, SV_ROLE_DRIFT, SV_ROLE_MOVER, SV_ROLE_WALL, SV_RUN_TICKS,
  SV_BOX_X, SV_BOX_Y, SV_SHIELDS, SV_SHIP_R, SV_SMALL, SV_V, svLevelName, svRockAt, svShipZ, svWaveAt, swerveGame2, svShardsFull, SWERVE_REV_AUTO, SWERVE_REV_COMEBACK, SWERVE_REV_LANCE, type SvLevel, type SvRock, type SvState,
} from "./swerve2";
import { svCamera, svPx, svScene, svScreen, SV_SEE } from "./swerveLayout";
import type { CameraMatrices } from "@/lib/three/projection";
import { arcadeFxNow, type ArcadeFxSpec } from "./arcadeFx.renderer";
import { actionEndNow } from "./actionEnd";
import { actionFoot, sceneBottom } from "./actionFoot.renderer";
import { drawSwerve4Controls, drawSwerve4Reveal, drawSwerve4Shields, drawSwerve4World, sv4Frame, sv4Memory, type Sv4Memory } from "./swerve4Look.renderer";
import { drawSwerveFinish, swerveFinishWorld, swerveOutcome, SWERVE_LOSS_MS, SWERVE_WIN_MS } from "./swerve4End.renderer";

const FONT = "'Archivo', system-ui, sans-serif";
export const SV_GOLD = "#F6C445";
const TEAL = "#38f0d0";
const CYAN = "#3fe8ff";
const LOSS_RED = "#e2364a";
const ORANGE = "#ff8a3d";
const P = 256;
/** A scenery rock's role (display only; never in the sim). */
export const SV_ROLE_SCENERY = -1;

/** The controls bar under the world (the gallery's: 104 px on a tall phone, 92 on a short one). */
export function svBarHeight(h: number): number {
  return h >= 700 ? 104 : 92;
}

/** The Fire button's diameter and its gap from the bar's right edge (the stage lays its touch target on it). */
export const SV_FIRE_D = 60;
export const SV_FIRE_RIGHT = 16;
/** swerveRev 4's Lance button: its centre this far left of Fire's (px). */
export const SV_LANCE_LEFT = 68;

/** The view state the stage shares with the renderer. */
export interface SvView {
  level: SvLevel;
  /** The round's swerveRev (2 or 3): which field the sim deals. */
  rev: number;
  size: { width: number; height: number };
  /** The state last drawn (the stage reads the target from it). */
  last: SvState | null;
  /** The finger while it steers (canvas px). */
  finger: { from: { x: number; y: number }; to: { x: number; y: number } } | null;
  /** Fire held (the button), for the button's pressed look. */
  fireHeld: boolean;
  /** swerveRev 4's look: what it remembers between frames, and whether this is the round being played (its finish plays). */
  look?: Sv4Memory;
  live?: boolean;
}

export function svNewView(level: SvLevel = "normal", rev: number = SWERVE_REV_COMEBACK): SvView {
  return { level, rev, size: { width: 390, height: 792 }, last: null, finger: null, fireHeld: false };
}

/** The world camera for a canvas of `size` (the bar taken off the bottom) following the ship. */
export function svWorldCamera(size: { width: number; height: number }, s: Pick<SvState, "x" | "y">): CameraMatrices {
  return svCamera(size.width, size.height - svBarHeight(size.height), s.x / P, s.y / P);
}

/** A stable 0..1 per (n, k): shapes and stars (display only). */
function h01(n: number, k: number): number {
  let x = (Math.imul(n + 1, 0x9e3779b1) ^ Math.imul(k + 7, 0x85ebca6b)) >>> 0;
  x = Math.imul(x ^ (x >>> 15), 0x2c1b3c6d) >>> 0;
  x = Math.imul(x ^ (x >>> 12), 0x297a2d39) >>> 0;
  return ((x ^ (x >>> 15)) >>> 0) / 4294967296;
}

/** The finish (null while the round runs). */
export function svFinishWords(s: SvState): { big: string; small: string; win: boolean } | null {
  if (!s.ended) return null;
  if (s.ended === 1 && s.hits === 0) return { big: "Clean run!", small: "Through the field without a scratch", win: true };
  if (s.ended === 1) return { big: "Through the field!", small: `${s.shields} shield${s.shields === 1 ? "" : "s"} left`, win: true };
  return { big: "Hull breached", small: `Shields gone at ${Math.max(1, Math.floor(s.endedTick / 60))} s`, win: false };
}

/** Win and loss light: 1 normal, more on a win, less on a loss. */
export function svLightOf(s: SvState): number {
  const fin = svFinishWords(s);
  if (!fin) return 1;
  return fin.win ? 1.3 : 0.6;
}

/* ================================= The backdrop ================================= */

/** The planet's centre and radius (screen px; a little parallax with the ship). */
function planetAt(W: number, wh: number, s: Pick<SvState, "x" | "y"> | null): { x: number; y: number; r: number } {
  const px = s ? (s.x / P) * -0.12 : 0;
  const py = s ? (s.y / P) * 0.08 : 0;
  return { x: W * 0.24 + px, y: wh * 0.2 + py, r: Math.min(W, wh) * 0.17 };
}

/** The nebula, the stars, the ringed planet and the faint lane grid (the 3D view's background too). */
export function drawSwerveBackdrop(ctx: CanvasRenderingContext2D, size: CanvasSize, light: number, s: Pick<SvState, "x" | "y"> | null = null): void {
  const W = size.width;
  const wh = size.height - svBarHeight(size.height);
  const sky = ctx.createLinearGradient(0, 0, 0, wh);
  sky.addColorStop(0, "#07061a");
  sky.addColorStop(0.45, "#1d1150");
  sky.addColorStop(0.75, "#3a1a7a");
  sky.addColorStop(1, "#160b3a");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, wh);
  // Nebula clouds: violet and a little magenta, brighter toward the lower middle.
  const clouds: [number, number, number, string][] = [
    [0.7, 0.45, 0.55, "rgba(150,70,220,0.38)"],
    [0.3, 0.62, 0.5, "rgba(110,50,200,0.34)"],
    [0.55, 0.78, 0.6, "rgba(190,90,230,0.28)"],
    [0.85, 0.2, 0.35, "rgba(80,40,170,0.3)"],
  ];
  for (const [cx, cy, r, c] of clouds) {
    const g = ctx.createRadialGradient(cx * W, cy * wh, 2, cx * W, cy * wh, r * Math.max(W, wh));
    g.addColorStop(0, c);
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, wh);
  }
  // Stars.
  for (let i = 0; i < 160; i++) {
    const x = h01(i, 1) * W;
    const y = h01(i, 2) * wh;
    const b = h01(i, 3);
    ctx.fillStyle = `rgba(255,255,255,${(0.25 + b * 0.65) * Math.min(1, light)})`;
    ctx.fillRect(x, y, b > 0.85 ? 1.8 : 1, b > 0.85 ? 1.8 : 1);
  }
  // The ringed lilac planet (the back half of the ring, the planet, the front half).
  const pl = planetAt(W, wh, s);
  const ring = (front: boolean) => {
    ctx.save();
    ctx.translate(pl.x, pl.y);
    ctx.rotate(-0.12);
    ctx.beginPath();
    ctx.ellipse(0, 0, pl.r * 2.05, pl.r * 0.42, 0, front ? 0 : Math.PI, front ? Math.PI : Math.PI * 2);
    ctx.strokeStyle = "rgba(225,205,240,0.55)";
    ctx.lineWidth = pl.r * 0.16;
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(0, 0, pl.r * 1.7, pl.r * 0.34, 0, front ? 0 : Math.PI, front ? Math.PI : Math.PI * 2);
    ctx.strokeStyle = "rgba(200,170,225,0.4)";
    ctx.lineWidth = pl.r * 0.08;
    ctx.stroke();
    ctx.restore();
  };
  ring(false);
  const pg = ctx.createLinearGradient(pl.x - pl.r, pl.y - pl.r, pl.x + pl.r, pl.y + pl.r);
  pg.addColorStop(0, light > 1 ? "#f6d9a0" : "#e6c3ee");
  pg.addColorStop(0.55, light > 1 ? "#d9a76a" : "#b88ad0");
  pg.addColorStop(1, "#5a3a7a");
  ctx.fillStyle = pg;
  ctx.beginPath();
  ctx.arc(pl.x, pl.y, pl.r, 0, Math.PI * 2);
  ctx.fill();
  ctx.save();
  ctx.beginPath();
  ctx.arc(pl.x, pl.y, pl.r, 0, Math.PI * 2);
  ctx.clip();
  for (let k = -4; k <= 4; k++) {
    ctx.fillStyle = k % 2 ? "rgba(120,70,150,0.22)" : "rgba(255,230,255,0.12)";
    ctx.fillRect(pl.x - pl.r, pl.y + (k * pl.r) / 4.5, pl.r * 2, pl.r / 7);
  }
  const shade = ctx.createRadialGradient(pl.x - pl.r * 0.4, pl.y - pl.r * 0.4, pl.r * 0.2, pl.x, pl.y, pl.r * 1.1);
  shade.addColorStop(0, "rgba(0,0,0,0)");
  shade.addColorStop(1, "rgba(20,5,40,0.55)");
  ctx.fillStyle = shade;
  ctx.fillRect(pl.x - pl.r, pl.y - pl.r, pl.r * 2, pl.r * 2);
  ctx.restore();
  ring(true);
  // The faint lane grid under the ship (lines toward the vanishing point).
  ctx.strokeStyle = "rgba(170,150,255,0.14)";
  ctx.lineWidth = 1;
  const vx = W / 2;
  const vy = wh * 0.42;
  for (const f of [-1.2, -0.55, 0.55, 1.2]) {
    ctx.beginPath();
    ctx.moveTo(vx + f * W * 0.06, vy + wh * 0.08);
    ctx.lineTo(vx + f * W * 0.6, wh);
    ctx.stroke();
  }
}

/* ================================= The field ================================= */

/** A rock in view: its sim rock, its centre (u) now, how far ahead of the ship (u), and whether it is a split half. */
export interface SvSeen {
  rock: SvRock;
  x: number;
  y: number;
  ahead: number;
  extra: boolean;
}

/** The rocks in view, far to near: from SV_SEE ahead to `behind` u past the ship (passed rocks fly by the camera). */
export function svSeen(s: SvState, behind = 120): SvSeen[] {
  const z = svShipZ(s.tick);
  const out: SvSeen[] = [];
  const rocks = s.setup.rocks;
  for (let i = 0; i < rocks.length; i++) {
    const r = rocks[i]!;
    if (r.z > z + SV_SEE) break;
    if (r.z < z - behind || s.gone[i]) continue;
    const at = svRockAt(r, s.tick);
    out.push({ rock: r, x: at.x / P, y: at.y / P, ahead: r.z - z, extra: false });
  }
  // Scenery (display only): small rocks outside the flyable box, where the ship can never reach them.
  const step = 48;
  for (let k = Math.ceil((z - behind) / step); k * step <= z + SV_SEE; k++) {
    const r = 6 + Math.floor(h01(k, 201) * 12);
    const side = h01(k, 202) < 0.5 ? -1 : 1;
    const clear = SV_BOX_X + SV_SHIP_R + r + 24;
    const x = side * (clear + h01(k, 203) * 160);
    const y = (h01(k, 204) - 0.45) * (2 * SV_BOX_Y + 160);
    const kind = h01(k, 205) < 0.3 ? SV_IRON : SV_SMALL;
    out.push({ rock: { id: 100000 + k, z: k * step, kind, r, x: x * P, y: y * P, vx: 0, vy: 0, t0: 0, orbit: 0, ph: 0, w: 0, role: SV_ROLE_SCENERY, wave: -1 }, x, y, ahead: k * step - z, extra: false });
  }
  for (const e of s.extra) {
    if (e.gone || e.z < z - behind || e.z > z + SV_SEE) continue;
    const at = svRockAt(e, s.tick);
    out.push({ rock: e, x: at.x / P, y: at.y / P, ahead: e.z - z, extra: true });
  }
  out.sort((a, b) => b.ahead - a.ahead);
  return out;
}

/**
 * A rock's outline: 32 points between 0.995 and 1 of its radius, so its edge sits inside its sim circle and within 1 % of
 * it (a big rock beside the ship on a 390 px phone is about 200 px across: 2 px). The facets inside give it its shape.
 */
export const SV_OUTLINE_N = 32;
export const SV_OUTLINE_MIN = 0.995;
export function svRockOutline(id: number): { a: number; k: number }[] {
  const n = SV_OUTLINE_N;
  return Array.from({ length: n }, (_, i) => ({ a: (i / n) * Math.PI * 2, k: SV_OUTLINE_MIN + h01(id, 60 + i) * (1 - SV_OUTLINE_MIN) }));
}

/** The storm's fade on a rock `ahead` u out (Expert's debris storm hides the far field, never the next 1.5 s). */
function stormFade(s: SvState, ahead: number): number {
  if (!stormNow(s)) return 1;
  const clear = 90 * SV_V;
  return ahead <= clear ? 1 : Math.max(0.12, 1 - (ahead - clear) / 240);
}

export function stormNow(s: SvState): boolean {
  const w = s.setup.waves[svWaveAt(s.setup, s.tick)];
  return Boolean(w?.storm);
}

function drawRock(ctx: CanvasRenderingContext2D, cam: CameraMatrices, seen: SvSeen, light: number, fade: number): void {
  const p = svScene(seen.x, seen.y, seen.ahead);
  const c = svScreen(cam, p);
  if (c.depth <= 0) return;
  const r = svPx(cam, p, seen.rock.r);
  if (r < 0.6 || r > 2000) return;
  const id = seen.rock.id * 7 + (seen.extra ? (seen.rock.vx > 0 ? 3 : 5) : 0);
  const pts = svRockOutline(id).map((q) => ({ x: c.x + Math.cos(q.a) * r * q.k, y: c.y + Math.sin(q.a) * r * q.k }));
  const iron = seen.rock.kind === SV_IRON;
  if (seen.rock.kind === SV_BLAST) {
    // swerveRev 4's orange rock, drawn plainly: an orange disc on its sim outline (its mark is drawSwerveNear's, both modes).
    ctx.save();
    ctx.globalAlpha = fade;
    ctx.fillStyle = "#c2531a";
    ctx.beginPath();
    pts.forEach((q, i) => (i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y)));
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    return;
  }
  ctx.save();
  ctx.globalAlpha = fade;
  // Low-poly facets: an inner ring (offset toward the light) joined to the outline, each face lit by its facing.
  const inner = [0, 1, 2, 3, 4, 5, 6].map((i) => {
    const a = (i / 7) * Math.PI * 2 + h01(id, 30 + i) * 0.5;
    return { x: c.x - r * 0.12 + Math.cos(a) * r * (0.5 + h01(id, 37 + i) * 0.22), y: c.y - r * 0.14 + Math.sin(a) * r * (0.46 + h01(id, 47 + i) * 0.22) };
  });
  const shade = (nx: number, ny: number, lift: number) => {
    const lit = Math.max(0, Math.min(1, 0.5 + 0.5 * (-0.62 * nx - 0.78 * ny) + lift));
    // Iron: dark metal with a few bright facets toward the light (the gallery's), teal rock near black under its veins.
    const v = iron ? Math.round(22 + lit * lit * lit * lit * 80 * Math.min(1, light)) : Math.round(16 + lit * 40 * light);
    return iron ? `rgb(${v},${v + 4},${v + 14})` : `rgb(${v + 6},${v + 2},${v + 12})`;
  };
  const edge = iron ? "rgba(200,210,235,0.07)" : "rgba(0,0,0,0.4)";
  const face = (pts3: { x: number; y: number }[], fill: string) => {
    ctx.fillStyle = fill;
    ctx.beginPath();
    pts3.forEach((q, i) => (i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y)));
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = edge;
    ctx.lineWidth = Math.max(0.5, r * 0.02);
    ctx.stroke();
  };
  // The rock's mid tone under the faces (no gap shows the sky through).
  face(pts, shade(0, 0, -0.1));
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i]!;
    const b = pts[(i + 1) % pts.length]!;
    const mx = (a.x + b.x) / 2 - c.x;
    const my = (a.y + b.y) / 2 - c.y;
    const m = Math.hypot(mx, my) || 1;
    // The nearest inner point closes the face.
    let best = inner[0]!;
    let bd = Infinity;
    for (const q of inner) {
      const d = Math.hypot(q.x - (a.x + b.x) / 2, q.y - (a.y + b.y) / 2);
      if (d < bd) {
        bd = d;
        best = q;
      }
    }
    face([a, b, best], shade(mx / m, my / m, -0.15 + (h01(id, 140 + i) - 0.5) * 0.2));
  }
  for (let i = 0; i < inner.length; i++) {
    const a = inner[i]!;
    const b = inner[(i + 1) % inner.length]!;
    const mx = (a.x + b.x) / 2 - c.x;
    const my = (a.y + b.y) / 2 - c.y;
    const m = Math.hypot(mx, my) || 1;
    face([{ x: c.x - r * 0.12, y: c.y - r * 0.14 }, a, b], shade((mx / m) * 0.5, (my / m) * 0.5, 0.1 + (h01(id, 150 + i) - 0.5) * 0.2));
  }
  if (iron) {
    // Dark metal: one small bright glint toward the light.
    const g = ctx.createRadialGradient(c.x - r * 0.35, c.y - r * 0.4, 0, c.x - r * 0.35, c.y - r * 0.4, r * 0.45);
    g.addColorStop(0, "rgba(235,242,255,0.35)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    pts.forEach((q, i) => (i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y)));
    ctx.closePath();
    ctx.fill();
  } else {
    // Teal veins: glowing cracks across the face.
    ctx.strokeStyle = TEAL;
    ctx.shadowColor = TEAL;
    ctx.shadowBlur = Math.min(10, r * 0.25);
    ctx.lineWidth = Math.max(0.8, r * 0.05);
    ctx.lineCap = "round";
    const veins = seen.rock.kind === SV_BIG ? 4 : 3;
    for (let v = 0; v < veins; v++) {
      let x = c.x + (h01(id, 80 + v) - 0.5) * r * 0.9;
      let y = c.y + (h01(id, 90 + v) - 0.5) * r * 0.9;
      ctx.beginPath();
      ctx.moveTo(x, y);
      for (let k = 0; k < 3; k++) {
        x += (h01(id, 100 + v * 5 + k) - 0.5) * r * 0.55;
        y += (h01(id, 120 + v * 5 + k) - 0.5) * r * 0.55;
        const dx = x - c.x;
        const dy = y - c.y;
        const d = Math.hypot(dx, dy);
        if (d > r * 0.85) {
          x = c.x + (dx * r * 0.85) / d;
          y = c.y + (dy * r * 0.85) / d;
        }
        ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    ctx.shadowBlur = 0;
  }
  ctx.restore();
}

/** The loss's display clock: one run's breach, and when it was first drawn. */
let lossClock: { key: string; start: number } | null = null;

/**
 * Ticks since the shields went (display only): the sim's own ticks past the breach, then the stage's end hold on the
 * effects clock (the sim stops stepping once the run is over, so the break-up still plays out). 0 while flying.
 */
export function svLossTicks(s: SvState): number {
  if (s.ended !== 2) return 0;
  const key = `${s.endedTick}:${s.x}:${s.y}`;
  const now = arcadeFxNow();
  if (lossClock?.key !== key) lossClock = { key, start: now };
  return Math.max(0, s.tick - s.endedTick) + ((now - lossClock.start) * 60) / 1000;
}

/** The gold chevron (inside its touch circle of SV_SHIP_R): wings, the raised spine, the canopy, engine glow. */
/** The wing tip (u from the ship's centre): the farthest point of the chevron, 9.88 u out. */
export const SV_SHIP_TIP_X = 9.75;
export const SV_SHIP_TIP_Y = 1.6;

export function drawSwerveShip(ctx: CanvasRenderingContext2D, cam: CameraMatrices, s: SvState, light: number): void {
  const sx = s.x / P;
  const sy = s.y / P;
  const p = svScene(sx, sy, 0);
  const c = svScreen(cam, p);
  const u = svPx(cam, p, 1);
  const lost = s.ended === 2 ? Math.min(1, (svLossTicks(s) + 30) / 60) : 0;
  ctx.save();
  ctx.translate(c.x, c.y);
  // Banking with the steer (display only), tumbling once the shields are gone.
  const bank = Math.max(-0.35, Math.min(0.35, ((s.tx - sx) / 40) * 0.35));
  ctx.rotate(bank + lost * 1.6);
  // Engine glow under the wings.
  if (!lost) {
    for (const ex of [-4.5, 4.5]) {
      const g = ctx.createRadialGradient(ex * u, 2.4 * u, 0, ex * u, 2.4 * u, 4 * u);
      g.addColorStop(0, "rgba(220,240,255,0.95)");
      g.addColorStop(0.4, "rgba(120,200,255,0.5)");
      g.addColorStop(1, "rgba(120,200,255,0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(ex * u, 2.4 * u, 4 * u, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const L = Math.min(1.2, light);
  const gold = (a: number) => `rgb(${Math.round(246 * a)},${Math.round(196 * a)},${Math.round(69 * a)})`;
  // The wings: the tips 9.88 u from the centre (SV_SHIP_TIP), within 1 px of the sim's SV_SHIP_R at the ship.
  const wing = (side: number) => {
    // Breaking up on a loss: each wing tears away from the spine (display only).
    ctx.save();
    if (lost) {
      ctx.translate(side * lost * 4 * u, lost * 1.5 * u);
      ctx.rotate(side * lost * 0.55);
    }
    ctx.fillStyle = gold(side < 0 ? 0.95 * L : 0.78 * L);
    ctx.beginPath();
    ctx.moveTo(0, -3.2 * u);
    ctx.lineTo(side * SV_SHIP_TIP_X * u, SV_SHIP_TIP_Y * u);
    ctx.lineTo(side * 8.2 * u, 3.4 * u);
    ctx.lineTo(side * 2.2 * u, 2.2 * u);
    ctx.lineTo(0, 3.6 * u);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = gold(side < 0 ? 1.05 * L : 0.9 * L);
    ctx.beginPath();
    ctx.moveTo(0, -3.2 * u);
    ctx.lineTo(side * SV_SHIP_TIP_X * u, SV_SHIP_TIP_Y * u);
    ctx.lineTo(side * 4 * u, 0.2 * u);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  };
  wing(-1);
  wing(1);
  // The spine and the canopy.
  ctx.fillStyle = gold(1.12 * L);
  ctx.beginPath();
  ctx.moveTo(0, -5 * u);
  ctx.lineTo(1.4 * u, 2.6 * u);
  ctx.lineTo(-1.4 * u, 2.6 * u);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#1d2440";
  ctx.beginPath();
  ctx.ellipse(0, -1.6 * u, 0.9 * u, 1.5 * u, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** The world: the backdrop, the rocks far to near, the ship among them. */
export function drawSwerveWorld(ctx: CanvasRenderingContext2D, state: SvState, size: CanvasSize, _view: SvView): void {
  const s = state;
  const W = size.width;
  const wh = size.height - svBarHeight(size.height);
  const cam = svWorldCamera(size, s);
  const light = svLightOf(s);
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, W, wh);
  ctx.clip();
  drawSwerveBackdrop(ctx, size, light, s);
  let shipDrawn = false;
  for (const seen of svSeen(s)) {
    if (!shipDrawn && seen.ahead < 0) {
      drawSwerveShip(ctx, cam, s, light);
      shipDrawn = true;
    }
    drawRock(ctx, cam, seen, light, stormFade(s, seen.ahead));
  }
  if (!shipDrawn) drawSwerveShip(ctx, cam, s, light);
  ctx.restore();
}

/* ================================ Between them ================================ */

/** Bolts, the shard clouds, the Lance's beam, hit sparks and Expert's storm (both modes). */
export function drawSwerveNear(ctx: CanvasRenderingContext2D, state: SvState, size: CanvasSize, _view: SvView): void {
  const s = state;
  const W = size.width;
  const wh = size.height - svBarHeight(size.height);
  const cam = svWorldCamera(size, s);
  const z = svShipZ(s.tick);
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, W, wh);
  ctx.clip();
  // Shard clouds: cyan crystals round the cloud's point (collected within SV_CLOUD_R of it).
  for (const cl of s.clouds) {
    const ahead = cl.z - z;
    if (ahead > SV_SEE) continue;
    const p = svScene(cl.x / P, cl.y / P, ahead);
    const c = svScreen(cam, p);
    if (c.depth <= 0) continue;
    const u = svPx(cam, p, 1);
    for (let k = 0; k < cl.n * 3; k++) {
      const a = h01(cl.z + k, 7) * Math.PI * 2 + s.tick * 0.03;
      const d = (6 + h01(cl.z + k, 8) * 16) * u;
      const x = c.x + Math.cos(a) * d;
      const y = c.y + Math.sin(a) * d * 0.8;
      const q = Math.max(1.4, 1.8 * u);
      ctx.fillStyle = k % 3 ? "rgba(140,240,255,0.95)" : "#ffffff";
      ctx.shadowColor = CYAN;
      ctx.shadowBlur = 6;
      ctx.beginPath();
      ctx.moveTo(x, y - q);
      ctx.lineTo(x + q * 0.7, y);
      ctx.lineTo(x, y + q);
      ctx.lineTo(x - q * 0.7, y);
      ctx.closePath();
      ctx.fill();
    }
    ctx.shadowBlur = 0;
  }
  if (s.rev >= SWERVE_REV_LANCE) {
    // Orange rocks (both modes): a pale rim on the sim's radius and a bright eight-point star, so the shape reads as well
    // as the colour.
    for (const seen of svSeen(s, 0)) {
      if (seen.rock.kind !== SV_BLAST) continue;
      const p = svScene(seen.x, seen.y, seen.ahead);
      const c = svScreen(cam, p);
      const r = svPx(cam, p, seen.rock.r);
      if (c.depth <= 0 || r < 1.5) continue;
      ctx.strokeStyle = "#ffd9b0";
      ctx.lineWidth = Math.max(1, r * 0.08);
      ctx.beginPath();
      ctx.arc(c.x, c.y, Math.max(0.5, r - ctx.lineWidth / 2), 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = "#ffe08a";
      ctx.beginPath();
      for (let k = 0; k < 16; k++) {
        const a = (k * Math.PI) / 8;
        const d = r * (k % 2 ? 0.26 : 0.72);
        ctx.lineTo(c.x + Math.cos(a) * d, c.y + Math.sin(a) * d);
      }
      ctx.closePath();
      ctx.fill();
    }
    // A blast: its reach, for a third of a second.
    const blast = s.lastBlast;
    if (blast && s.tick - blast.tick < 20) {
      const p = svScene(blast.x / P, blast.y / P, Math.max(0, blast.z - z));
      const c = svScreen(cam, p);
      if (c.depth > 0) {
        const r = svPx(cam, p, SV4.blastReach);
        const k = 1 - (s.tick - blast.tick) / 20;
        ctx.fillStyle = `rgba(255,138,61,${0.35 * k})`;
        ctx.strokeStyle = `rgba(255,217,176,${0.9 * k})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(c.x, c.y, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    }
  }
  // Bolts: bright streaks along the track.
  for (const b of s.bolts) {
    const a = svScreen(cam, svScene(b.x / P, b.y / P, b.z - z));
    const t = svScreen(cam, svScene(b.x / P, b.y / P, Math.max(0, b.z - z - 50)));
    if (a.depth <= 0 || t.depth <= 0) continue;
    ctx.strokeStyle = "rgba(255,236,170,0.95)";
    ctx.shadowColor = SV_GOLD;
    ctx.shadowBlur = 8;
    ctx.lineWidth = 3;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(t.x, t.y);
    ctx.lineTo(a.x, a.y);
    ctx.stroke();
    ctx.shadowBlur = 0;
  }
  // The Lance's beam (half a second).
  const lance = s.lastLance;
  if (lance && s.tick - lance.tick < 30) {
    const fadeL = 1 - (s.tick - lance.tick) / 30;
    const a = svScreen(cam, svScene(lance.x / P, lance.y / P, lance.z0 - z));
    const b = svScreen(cam, svScene(lance.x / P, lance.y / P, lance.z1 - z));
    if (a.depth > 0 && b.depth > 0) {
      ctx.strokeStyle = `rgba(255,220,120,${0.9 * fadeL})`;
      ctx.shadowColor = SV_GOLD;
      ctx.shadowBlur = 18;
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
      ctx.strokeStyle = `rgba(255,255,255,${fadeL})`;
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.shadowBlur = 0;
    }
  }
  // Hit sparks (and the shield's hexes) for a third of a second.
  const hit = s.lastHit;
  if (hit && s.tick - hit.tick < 24) {
    const k = (s.tick - hit.tick) / 24;
    const c = svScreen(cam, svScene(s.x / P, s.y / P, 0));
    const u = svPx(cam, svScene(s.x / P, s.y / P, 0), 1);
    for (let i = 0; i < 14; i++) {
      const a = h01(hit.tick + i, 3) * Math.PI * 2;
      const d = (6 + 26 * k) * u * (0.5 + h01(hit.tick + i, 4));
      ctx.fillStyle = i % 2 ? `rgba(255,90,100,${1 - k})` : `rgba(90,230,255,${1 - k})`;
      const q = 2.2 * u * (1 - k * 0.5);
      const x = c.x + Math.cos(a) * d;
      const y = c.y + Math.sin(a) * d;
      ctx.beginPath();
      for (let j = 0; j < 6; j++) ctx.lineTo(x + Math.cos((j * Math.PI) / 3) * q, y + Math.sin((j * Math.PI) / 3) * q);
      ctx.closePath();
      ctx.fill();
    }
  }
  if (s.ended === 2) drawBreakUp(ctx, cam, s);
  // Expert's debris storm: warm dust over the far field and grit blowing across.
  if (stormNow(s)) {
    const dust = ctx.createLinearGradient(0, 0, 0, wh);
    dust.addColorStop(0, "rgba(120,70,40,0.55)");
    dust.addColorStop(0.55, "rgba(110,60,40,0.35)");
    dust.addColorStop(1, "rgba(90,50,40,0.12)");
    ctx.fillStyle = dust;
    ctx.fillRect(0, 0, W, wh);
    ctx.strokeStyle = "rgba(230,190,150,0.35)";
    ctx.lineWidth = 1;
    for (let i = 0; i < 46; i++) {
      const x = (h01(i, 11) * W * 1.4 + s.tick * (5 + h01(i, 12) * 4)) % (W * 1.4) - W * 0.2;
      const y = h01(i, 13) * wh;
      const len = 18 + h01(i, 14) * 40;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - len, y + len * 0.35);
      ctx.stroke();
    }
  }
  ctx.restore();
}

/**
 * The loss (both modes; display only): where the last shield broke, a white-hot burst with a pink halo and the hull
 * breaking up, gold plates and teal crystal bits flying out from the ship and tumbling away (the gallery's loss).
 */
function drawBreakUp(ctx: CanvasRenderingContext2D, cam: CameraMatrices, s: SvState): void {
  const k = svLossTicks(s);
  const p = svScene(s.x / P, s.y / P, 0);
  const c = svScreen(cam, p);
  if (c.depth <= 0) return;
  const u = svPx(cam, p, 1);
  ctx.save();
  // The burst: brightest at the break, a slow glow after.
  const a = Math.max(0.28, 1 - k / 40);
  const R = (12 + Math.min(k, 30) * 0.45) * u;
  const g = ctx.createRadialGradient(c.x, c.y, 0, c.x, c.y, R);
  g.addColorStop(0, `rgba(255,255,255,${a})`);
  g.addColorStop(0.25, `rgba(255,214,236,${a * 0.85})`);
  g.addColorStop(0.6, `rgba(255,96,150,${a * 0.45})`);
  g.addColorStop(1, "rgba(255,96,150,0)");
  ctx.globalCompositeOperation = "lighter";
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(c.x, c.y, R, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalCompositeOperation = "source-over";
  // The debris: plates and bits flying out, slowing, spinning.
  const t = Math.min(k, 120);
  const out = 1 - Math.pow(1 - t / 120, 2);
  for (let i = 0; i < 22; i++) {
    const ang = h01(i, 61) * Math.PI * 2;
    const d = (8 + h01(i, 62) * 26) * out * u;
    const x = c.x + Math.cos(ang) * d;
    const y = c.y + Math.sin(ang) * d * 0.85 + out * out * 6 * u;
    const q = (0.9 + h01(i, 63) * 1.4) * u;
    const spin = h01(i, 64) * 6 + k * (0.05 + h01(i, 65) * 0.12);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(spin);
    if (i % 3 === 2) {
      // A teal crystal bit (a little hexagon).
      ctx.fillStyle = "rgba(90,220,255,0.95)";
      ctx.shadowColor = CYAN;
      ctx.shadowBlur = 6;
      ctx.beginPath();
      for (let v = 0; v < 6; v++) ctx.lineTo(Math.cos((v / 6) * Math.PI * 2) * q, Math.sin((v / 6) * Math.PI * 2) * q);
      ctx.closePath();
      ctx.fill();
    } else {
      // A gold hull plate (a torn triangle), lit on one side.
      ctx.fillStyle = i % 2 ? SV_GOLD : "#a8782a";
      ctx.beginPath();
      ctx.moveTo(-q * 1.2, -q * 0.6);
      ctx.lineTo(q * 1.3, -q * 0.2);
      ctx.lineTo(-q * 0.2, q * 0.9);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }
  // Sparks streaking out in the first moments.
  if (k < 36) {
    ctx.strokeStyle = `rgba(255,220,170,${1 - k / 36})`;
    ctx.lineWidth = 1.4;
    ctx.lineCap = "round";
    for (let i = 0; i < 14; i++) {
      const ang = h01(i, 71) * Math.PI * 2;
      const d0 = (4 + k * 0.9) * u;
      const d1 = d0 + (3 + h01(i, 72) * 5) * u;
      ctx.beginPath();
      ctx.moveTo(c.x + Math.cos(ang) * d0, c.y + Math.sin(ang) * d0);
      ctx.lineTo(c.x + Math.cos(ang) * d1, c.y + Math.sin(ang) * d1);
      ctx.stroke();
    }
  }
  ctx.restore();
}

/* ================================= The overlay ================================= */

function pill(ctx: CanvasRenderingContext2D, x: number, y: number, draw: (x: number) => number, w: number, align: "left" | "right"): void {
  const left = align === "left" ? x : x - w;
  ctx.fillStyle = "rgba(14,12,30,0.82)";
  ctx.beginPath();
  ctx.roundRect(left, y, w, 26, 13);
  ctx.fill();
  draw(left + 11);
}

function tag(ctx: CanvasRenderingContext2D, x: number, y: number, parts: { t: string; c?: string }[], kind: "dark" | "gold" | "cyan" | "orange"): void {
  ctx.font = `800 12px ${FONT}`;
  const widths = parts.map((p) => ctx.measureText(p.t).width);
  const w = widths.reduce((a, b) => a + b, 0) + 5 * (parts.length - 1) + 18;
  const W = ctx.canvas.width / (ctx.getTransform().a || 1);
  const left = Math.max(4, Math.min(W - w - 4, x - w / 2));
  y = Math.max(50, y);
  ctx.fillStyle = kind === "gold" ? "rgba(240,206,128,0.95)" : kind === "cyan" ? "rgba(10,22,34,0.9)" : kind === "orange" ? "rgba(40,18,10,0.88)" : "rgba(14,12,30,0.88)";
  ctx.beginPath();
  ctx.roundRect(left, y - 11, w, 22, 11);
  ctx.fill();
  let cx = left + 9;
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  parts.forEach((p, i) => {
    ctx.fillStyle = p.c ?? (kind === "gold" ? "#3a2405" : kind === "cyan" ? CYAN : kind === "orange" ? ORANGE : "#ffffff");
    ctx.fillText(p.t, cx, y + 0.5);
    cx += widths[i]! + 5;
  });
}

function bigWords(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, maxW: number, win: boolean): number {
  let size = 44;
  ctx.font = `italic 900 ${size}px ${FONT}`;
  while (ctx.measureText(text).width > maxW && size > 18) {
    size -= 2;
    ctx.font = `italic 900 ${size}px ${FONT}`;
  }
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.lineWidth = 5;
  ctx.strokeStyle = win ? "rgba(110,60,0,0.8)" : "rgba(110,0,20,0.8)";
  ctx.strokeText(text, x, y);
  const g = ctx.createLinearGradient(0, y - size / 2, 0, y + size / 2);
  g.addColorStop(0, win ? "#fff1b8" : "#ffd6dc");
  g.addColorStop(1, win ? SV_GOLD : "#ff5a6e");
  ctx.fillStyle = g;
  ctx.fillText(text, x, y);
  return size;
}

function dotted(ctx: CanvasRenderingContext2D, pts: { x: number; y: number }[], colour: string): void {
  ctx.save();
  ctx.strokeStyle = colour;
  ctx.lineWidth = 2.2;
  ctx.setLineDash([3, 6]);
  ctx.lineCap = "round";
  ctx.beginPath();
  pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
  ctx.stroke();
  ctx.restore();
}

function arrowHead(ctx: CanvasRenderingContext2D, from: { x: number; y: number }, to: { x: number; y: number }, colour: string): void {
  const ang = Math.atan2(to.y - from.y, to.x - from.x);
  ctx.strokeStyle = colour;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(to.x - Math.cos(ang - 0.6) * 9, to.y - Math.sin(ang - 0.6) * 9);
  ctx.lineTo(to.x, to.y);
  ctx.lineTo(to.x - Math.cos(ang + 0.6) * 9, to.y - Math.sin(ang + 0.6) * 9);
  ctx.stroke();
}

/** Easy's lock-on: the teal rock a bolt fired now would lock onto (as the sim picks it), or null. */
export function svLockPreview(s: SvState): { seen: SvSeen } | null {
  if (!SV_LEVELS[svLevelName(s)].lock) return null;
  let best: SvSeen | null = null;
  let bestD = Infinity;
  for (const seen of svSeen(s, 0)) {
    if (seen.rock.kind === SV_IRON || seen.rock.role === SV_ROLE_SCENERY || seen.ahead <= 0 || seen.ahead > SV_RANGE) continue;
    const d = Math.hypot(seen.x - s.x / P, seen.y - s.y / P);
    if (d <= SV_LOCK_R && d < bestD) {
      best = seen;
      bestD = d;
    }
  }
  return best ? { seen: best } : null;
}

/** The controls bar's meter words. */
export function svMeterWords(s: Pick<SvState, "charge">): string {
  return s.charge >= SV_CHARGE ? "Lance ready" : `Near misses ${s.charge} of ${SV_CHARGE}`;
}

/** Everything over the world (both modes) and the controls bar under it. */
export function drawSwerveOverlay(ctx: CanvasRenderingContext2D, state: SvState, size: CanvasSize, view: SvView): void {
  const s = state;
  view.size = { width: size.width, height: size.height };
  view.last = s;
  const bar = svBarHeight(size.height);
  const wh = size.height - bar;
  const W = size.width;
  const cam = svWorldCamera(size, s);
  const z = svShipZ(s.tick);
  const live = s.ended === 0;
  const fin = svFinishWords(s);
  const L = SV_LEVELS[svLevelName(s)];
  const shipC = svScreen(cam, svScene(s.x / P, s.y / P, 0));
  const at = (x: number, y: number, ahead: number) => svScreen(cam, svScene(x, y, ahead));
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, W, wh);
  ctx.clip();

  if (live) {
    const seen = svSeen(s);
    // Near miss: the gold band round the rock just passed, "+1 charge".
    const near = s.lastNear;
    if (near && s.tick - near.tick < 45) {
      const ahead = near.z - z;
      const p = svScene(near.x / P, near.y / P, ahead);
      const c = svScreen(cam, p);
      const rr = svPx(cam, p, near.r + SV_SHIP_R + L.band / 2);
      if (c.depth > 0 && ahead > -60 && rr < 170) {
        ctx.strokeStyle = "rgba(246,196,69,0.9)";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(c.x, c.y, Math.min(rr, 400), 0, Math.PI * 2);
        ctx.stroke();
        tag(ctx, c.x, Math.max(14, c.y - Math.min(rr, 300) * 0.3 - 4), [{ t: "Near miss", c: "#ffffff" }, { t: "+1 charge", c: SV_GOLD }], "dark");
      }
    }
    // Split: where a big rock broke in two.
    const split = s.lastSplit;
    if (split && s.tick - split.tick < 40) {
      const c = at(split.x / P, split.y / P, split.z - z);
      if (c.depth > 0) tag(ctx, c.x, c.y - 18, [{ t: "Split" }], "cyan");
    }
    // Hit: what the shield met.
    const hit = s.lastHit;
    if (hit && s.tick - hit.tick < 40) tag(ctx, shipC.x + 60, shipC.y - 70, [{ t: s.shields === 1 ? "Last shield" : `Shield lost, ${s.shields} left`, c: "#ffb3bb" }], "dark");
    // Easy's lock-on: the sight ring on the rock a bolt would take.
    const lock = svLockPreview(s);
    if (lock) {
      const p = svScene(lock.seen.x, lock.seen.y, lock.seen.ahead);
      const c = svScreen(cam, p);
      const rr = svPx(cam, p, lock.seen.rock.r) + 6;
      ctx.save();
      ctx.strokeStyle = SV_GOLD;
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.arc(c.x, c.y, rr, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      for (let k = 0; k < 4; k++) {
        const a = (k * Math.PI) / 2;
        ctx.beginPath();
        ctx.moveTo(c.x + Math.cos(a) * (rr - 4), c.y + Math.sin(a) * (rr - 4));
        ctx.lineTo(c.x + Math.cos(a) * (rr + 6), c.y + Math.sin(a) * (rr + 6));
        ctx.stroke();
      }
      ctx.restore();
      tag(ctx, c.x, c.y - rr - 10, [{ t: "Locked", c: SV_GOLD }], "dark");
    }
    // The Lance ready: its line dotted ahead through the rocks it will clear.
    if (s.charge >= SV_CHARGE) {
      const far = at(s.x / P, s.y / P, SV_LANCE_RANGE);
      dotted(ctx, [shipC, far], SV_GOLD);
      tag(ctx, far.x, far.y - 14, [{ t: "Lance ready", c: SV_GOLD }, { t: "clears this line", c: "#ffffff" }], "dark");
    }
    // Hard's spinning cluster: its ring dotted round the line, and its tag.
    const cluster = seen.find((q) => q.rock.role === SV_ROLE_CLUSTER && q.ahead > 60);
    if (cluster) {
      const w = s.setup.waves[cluster.rock.wave]!;
      const pts = Array.from({ length: 25 }, (_, i) => at(w.x / P + Math.cos((i / 24) * Math.PI * 2) * cluster.rock.orbit, w.y / P + Math.sin((i / 24) * Math.PI * 2) * cluster.rock.orbit, cluster.ahead));
      dotted(ctx, pts, "rgba(255,138,61,0.85)");
      const top = at(w.x / P, w.y / P + cluster.rock.orbit, cluster.ahead);
      tag(ctx, top.x, top.y - 14, [{ t: "Spinning cluster" }], "orange");
    }
    // Hard's iron canyon.
    const wall = seen.find((q) => q.rock.role === SV_ROLE_WALL && q.ahead > 0 && q.x < s.x / P);
    if (wall) {
      const c = at(wall.x, wall.y, wall.ahead);
      tag(ctx, Math.max(56, c.x), c.y - 20, [{ t: "Iron canyon" }], "orange");
    }
    // Expert's drifters: where each is heading, and a tag on the nearest.
    let tagged = false;
    for (const q of seen) {
      if (q.rock.role !== SV_ROLE_DRIFT || q.ahead <= 0) continue;
      const ticks = Math.ceil(q.ahead / SV_V);
      const to = at(q.x + (q.rock.vx * ticks) / P, q.y + (q.rock.vy * ticks) / P, 0);
      const from = at(q.x, q.y, q.ahead);
      ctx.save();
      ctx.strokeStyle = "rgba(255,138,61,0.9)";
      ctx.lineWidth = 2.2;
      ctx.setLineDash([7, 5]);
      ctx.beginPath();
      ctx.moveTo(from.x, from.y);
      ctx.lineTo(to.x, to.y);
      ctx.stroke();
      ctx.restore();
      arrowHead(ctx, from, to, "rgba(255,138,61,0.95)");
      if (!tagged) tag(ctx, from.x, from.y - 22, [{ t: "Drifting" }], "orange");
      tagged = true;
    }
    if (s.rev >= SWERVE_REV_LANCE) {
      // The final storm: its warning, and where the rocks drifting near the ship's line are heading (the nearest three).
      if (s.tick >= SV4.stormFrom - 60 && s.tick < SV4.stormFrom + 120) tag(ctx, W / 2, wh * 0.16, [{ t: "Final storm" }], "orange");
      let shown = 0;
      for (const q of [...seen].reverse()) {
        if (q.rock.role !== SV_ROLE_MOVER || q.ahead <= 0 || q.ahead > 700 || shown >= 3) continue;
        const ticks = Math.ceil(q.ahead / SV_V);
        const tx = q.x + (q.rock.vx * ticks) / P;
        const ty = q.y + (q.rock.vy * ticks) / P;
        if (Math.hypot(tx - s.x / P, ty - s.y / P) > 60) continue;
        const from = at(q.x, q.y, q.ahead);
        const to = at(tx, ty, 0);
        dotted(ctx, [from, to], "rgba(255,138,61,0.8)");
        arrowHead(ctx, from, to, "rgba(255,138,61,0.95)");
        shown++;
      }
    }
    if (stormNow(s)) tag(ctx, W * 0.42, wh * 0.4, [{ t: "Debris storm" }], "orange");
    // The coach (until the first steer, the first four seconds).
    if (!s.acted && s.tick < 240) {
      const bw = Math.min(W - 48, 300);
      const by = wh * 0.38;
      ctx.fillStyle = "rgba(14,12,30,0.86)";
      ctx.beginPath();
      ctx.roundRect(W / 2 - bw / 2, by, bw, 76, 12);
      ctx.fill();
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = "#ffffff";
      ctx.font = `800 14px ${FONT}`;
      ctx.fillText("Drag anywhere to steer", W / 2, by + 20);
      let fs = 12;
      const lines =
        s.rev >= SWERVE_REV_LANCE
          ? ["Hold Fire to break teal rocks, go round iron.", "Near misses charge the Lance: tap it to fire."]
          : ["Tap Fire to break teal rocks. Iron won't break:", "go round it. Near misses charge the Lance."];
      ctx.font = `600 ${fs}px ${FONT}`;
      while (Math.max(...lines.map((l) => ctx.measureText(l).width)) > bw - 16 && fs > 10) {
        fs -= 1;
        ctx.font = `600 ${fs}px ${FONT}`;
      }
      ctx.fillStyle = "#d8d2ea";
      lines.forEach((l, i) => ctx.fillText(l, W / 2, by + 42 + i * 16));
      // The drag guide over the ship.
      const gy = shipC.y - 70;
      ctx.save();
      ctx.strokeStyle = "rgba(255,255,255,0.9)";
      ctx.lineWidth = 2;
      ctx.setLineDash([3, 5]);
      ctx.beginPath();
      ctx.moveTo(W / 2 - 100, gy);
      ctx.lineTo(W / 2 + 100, gy);
      ctx.stroke();
      ctx.restore();
      arrowHead(ctx, { x: W / 2 - 90, y: gy }, { x: W / 2 - 104, y: gy }, "#ffffff");
      arrowHead(ctx, { x: W / 2 + 90, y: gy }, { x: W / 2 + 104, y: gy }, "#ffffff");
      ctx.fillStyle = "rgba(255,255,255,0.25)";
      ctx.beginPath();
      ctx.arc(W / 2, gy, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(W / 2, gy, 6, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // The finishes: the win streams shards into the ship under the gold edge; the loss under the red edge.
  if (fin) {
    if (fin.win) {
      for (let i = 0; i < 46; i++) {
        const k = ((s.tick - s.endedTick) * 0.012 + h01(i, 21)) % 1;
        const sx0 = W * (0.15 + h01(i, 22) * 0.7);
        const sy0 = wh * (0.25 + h01(i, 23) * 0.25);
        const x = sx0 + (shipC.x - sx0) * k;
        const y = sy0 + (shipC.y - sy0) * k;
        const q = 3 + h01(i, 24) * 3;
        ctx.fillStyle = i % 3 ? "rgba(140,240,255,0.95)" : "#ffffff";
        ctx.shadowColor = CYAN;
        ctx.shadowBlur = 8;
        ctx.fillRect(x - q / 2, y - q / 2, q, q);
      }
      ctx.shadowBlur = 0;
    }
    const y = wh * 0.3;
    const size2 = bigWords(ctx, fin.big, W / 2, y, W - 24, fin.win);
    let fs = 14;
    ctx.font = `700 ${fs}px ${FONT}`;
    while (ctx.measureText(fin.small).width > W - 32 && fs > 10) {
      fs -= 1;
      ctx.font = `700 ${fs}px ${FONT}`;
    }
    ctx.fillStyle = "#ffffff";
    ctx.textAlign = "center";
    ctx.fillText(fin.small, W / 2, y + size2 * 0.62 + 6);
    ctx.strokeStyle = fin.win ? SV_GOLD : LOSS_RED;
    ctx.lineWidth = 4;
    ctx.strokeRect(2, 2, W - 4, wh - 4);
  }

  // The pills: shields left (cyan dots), shards collected.
  ctx.font = `700 12px ${FONT}`;
  const shW = ctx.measureText("Shields").width + 22 + SV_SHIELDS * 13;
  pill(ctx, 10, 10, (x) => {
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#ffffff";
    ctx.font = `700 12px ${FONT}`;
    ctx.fillText("Shields", x, 23.5);
    const dx = x + ctx.measureText("Shields").width + 9;
    for (let i = 0; i < SV_SHIELDS; i++) {
      ctx.fillStyle = i < s.shields ? CYAN : "rgba(255,255,255,0.18)";
      ctx.beginPath();
      ctx.arc(dx + i * 13 + 4, 23, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
    return 0;
  }, shW, "left");
  ctx.font = `800 13px ${FONT}`;
  const shardText = `Shards ${s.shards}`;
  const sdW = ctx.measureText(shardText).width + 22 + 14;
  pill(ctx, W - 10, 10, (x) => {
    ctx.fillStyle = CYAN;
    ctx.beginPath();
    ctx.moveTo(x + 4, 17);
    ctx.lineTo(x + 8.5, 23);
    ctx.lineTo(x + 4, 29);
    ctx.lineTo(x - 0.5, 23);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.font = `800 13px ${FONT}`;
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText(shardText, x + 14, 23.5);
    return 0;
  }, sdW, "right");
  ctx.restore();

  // The controls bar: drag, the charge meter, Fire (Lance when charged; Round over at the end).
  ctx.fillStyle = "#0b0a14";
  ctx.fillRect(0, wh, W, bar);
  ctx.fillStyle = "rgba(255,255,255,0.08)";
  ctx.fillRect(0, wh, W, 1);
  const cy = wh + bar / 2;
  // Drag: a crosshair in a ring.
  const dxc = 30;
  ctx.strokeStyle = "#e9e6f2";
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(dxc, cy, 13, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(dxc, cy, 4, 0, Math.PI * 2);
  ctx.fillStyle = "#e9e6f2";
  ctx.fill();
  for (let k = 0; k < 4; k++) {
    const a = (k * Math.PI) / 2;
    ctx.beginPath();
    ctx.moveTo(dxc + Math.cos(a) * 8, cy + Math.sin(a) * 8);
    ctx.lineTo(dxc + Math.cos(a) * 17, cy + Math.sin(a) * 17);
    ctx.stroke();
  }
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#ffffff";
  ctx.font = `800 12px ${FONT}`;
  ctx.fillText("Drag", dxc + 22, cy - 7);
  ctx.fillStyle = "#cfc6d6";
  ctx.font = `600 12px ${FONT}`;
  ctx.fillText("to steer", dxc + 22, cy + 8);
  // The meter: five segments, teal while charging, all gold once the Lance is ready.
  const full = s.charge >= SV_CHARGE;
  const segW = 13;
  const gap = 4;
  const mw = SV_CHARGE * segW + (SV_CHARGE - 1) * gap;
  // swerveRev 4 has two buttons on the right, so its meter sits between the drag words and the Lance button.
  const two = s.rev >= SWERVE_REV_LANCE;
  const fireX = W - SV_FIRE_RIGHT - SV_FIRE_D / 2;
  const mx = two ? (104 + (fireX - SV_LANCE_LEFT - SV_FIRE_D / 2)) / 2 - mw / 2 : W / 2 - mw / 2 + 4;
  for (let i = 0; i < SV_CHARGE; i++) {
    ctx.fillStyle = i < s.charge ? (full ? SV_GOLD : TEAL) : "#262840";
    ctx.beginPath();
    ctx.roundRect(mx + i * (segW + gap), cy - 13, segW, 8, 2);
    ctx.fill();
  }
  ctx.textAlign = "center";
  ctx.fillStyle = full ? SV_GOLD : "#e6e1ea";
  ctx.font = `${full ? 800 : 600} 12px ${FONT}`;
  if (two && !full) {
    // Two short lines: the space is narrower beside two buttons.
    ctx.fillText("Near misses", mx + mw / 2, cy + 7);
    ctx.fillText(`${s.charge} of ${SV_CHARGE}`, mx + mw / 2, cy + 21);
  } else ctx.fillText(svMeterWords(s), mx + mw / 2, cy + 9);
  // Fire, Lance or Round over.
  const fx = fireX;
  if (!live) {
    ctx.fillStyle = "#232638";
    ctx.beginPath();
    ctx.roundRect(fx - 44, cy - 22, 88, 44, 10);
    ctx.fill();
    ctx.fillStyle = "#aab0c8";
    ctx.font = `700 12px ${FONT}`;
    ctx.fillText("Round over", fx, cy + 0.5);
  } else if (full && !two) {
    const g = ctx.createLinearGradient(0, cy - 24, 0, cy + 24);
    g.addColorStop(0, "#ffe7a3");
    g.addColorStop(1, "#e8b84a");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.roundRect(fx - 32, cy - 24, 64, 48, 8);
    ctx.fill();
    ctx.fillStyle = "#3a2405";
    ctx.font = `800 14px ${FONT}`;
    ctx.fillText("Lance", fx, cy + 0.5);
  } else {
    ctx.fillStyle = view.fireHeld ? "#3a1420" : "#1a1424";
    ctx.beginPath();
    ctx.arc(fx, cy, SV_FIRE_D / 2 - 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#e2364a";
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.fillStyle = "#ffffff";
    ctx.font = `800 14px ${FONT}`;
    ctx.fillText("Fire", fx, cy + 0.5);
  }
  if (live && two) {
    // The Lance's own button: dim until the charge is full, gold when it will fire.
    const lx = fireX - SV_LANCE_LEFT;
    ctx.fillStyle = full ? "#e8b84a" : "#1a1424";
    ctx.beginPath();
    ctx.arc(lx, cy, SV_FIRE_D / 2 - 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = full ? "#ffe7a3" : "#4a4560";
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.fillStyle = full ? "#3a2405" : "#aab0c8";
    ctx.font = `800 14px ${FONT}`;
    ctx.fillText("Lance", lx, cy + 0.5);
  }
}

/** swerveRev 4 and later: the signed look (swerve4Look.renderer.ts), and the finish once the run has ended. */
export function drawSwerve4(ctx: CanvasRenderingContext2D, state: SvState, size: CanvasSize, view: SvView): void {
  view.size = { width: size.width, height: size.height };
  view.last = state;
  const memory = (view.look ??= sv4Memory());
  const ratio = Math.max(0.5, Math.min(3, ctx.getTransform().a || 1));
  const outcome = state.ended ? swerveOutcome(state) : null;
  const win = outcome?.result === "win";
  const end = view.live ? actionEndNow("swerve", `${state.rng}:${state.endedTick}`, outcome, win ? SWERVE_WIN_MS : SWERVE_LOSS_MS) : null;
  const foot = sceneBottom(ctx, size.width, size.height);
  const paint = (c: CanvasRenderingContext2D) => {
    drawSwerve4World(c, state, size, { ratio, memory, foot, ...(end ? { finish: swerveFinishWorld(state, win, end.p, end.t) } : {}) });
    if (end) drawSwerveFinish(c, state, sv4Frame(size, foot), win, end.t);
  };
  paint(ctx);
  // The field runs on under the play area to the screen's edge, where a phone keeps its home bar.
  actionFoot(ctx, size.width, size.height, paint);
  if (!state.ended) drawSwerve4Controls(ctx, size, state.charge, view.fireHeld, state.tick, state.rev >= SWERVE_REV_AUTO);
  const hit = state.lastHit;
  drawSwerve4Shields(ctx, state.shields, hit ? Math.min(1, (state.tick - hit.tick) / 40 + (end ? end.t : 0)) : 1);
}

/** The whole picture in 2D: the world, what flies between, the overlay (swerveRev 2 and 3); swerveRev 4 has its own look. */
export function drawSwerve2(ctx: CanvasRenderingContext2D, state: SvState, size: CanvasSize, view: SvView): void {
  if (state.rev >= SWERVE_REV_LANCE) {
    drawSwerve4(ctx, state, size, view);
    return;
  }
  drawSwerveWorld(ctx, state, size, view);
  drawSwerveNear(ctx, state, size, view);
  drawSwerveOverlay(ctx, state, size, view);
}

/** The stage's live view (display only): the 3D view reads the level from it. */
export const svLive: { view: SvView | null } = { view: null };

export function swerveArtGame(view: SvView): ArcadeGame<SvState, ArcadeInputEvent | null> {
  svLive.view = view;
  return { ...swerveGame2(view.level, view.rev), draw: (ctx, state, size) => drawSwerve2(ctx, state, size, view) };
}

/** swerveRev 2 and 3's reveal picture under its pills. */
function drawRevealScene(ctx: CanvasRenderingContext2D, state: SvState, W: number, H: number): void {
  drawSwerveBackdrop(ctx, { width: W, height: H + svBarHeight(H) }, 1, null);
  const cam = svCamera(W, H, 0, 0);
  // The field's last rocks, far off up the right (seeded by the state's seed, the same picture on every replay).
  const seed = (state.setup.rocks.length * 131 + (state.setup.rocks[0]?.x ?? 0)) >>> 0;
  for (let i = 0; i < 9; i++) {
    const rock = { ...REVEAL_ROCK, id: 9000 + i, kind: i % 3 === 0 ? SV_SMALL : SV_IRON, r: 14 + Math.round(h01(seed + i, 3) * 16) };
    drawRock(ctx, cam, { rock, x: -40 + h01(seed + i, 5) * 260, y: -10 + h01(seed + i, 7) * 90, ahead: 1500 + h01(seed + i, 9) * 1400, extra: false }, 1, 1);
  }
  // The ship close up, low on the left, banking out of the field.
  const p = svScreen(cam, svScene(0, 0, 0));
  const tx = W * 0.38;
  const ty = H * 0.66;
  ctx.save();
  ctx.translate(tx, ty);
  ctx.rotate(-0.12);
  ctx.scale(1.7, 1.7);
  ctx.translate(-p.x, -p.y);
  drawSwerveShip(ctx, cam, { ...state, x: 0, y: 0, tx: 0, ended: 0 }, 1);
  ctx.restore();
}

/**
 * The reveal's stage (reveal B, frame 06): the last open space after the field, the planet, a few rocks left behind far
 * off, the ship close up gliding out, and the run's three pills along the bottom (shards, near misses, Lance breaks).
 * Display only: it reads the replayed final state.
 */
export function drawSwerveReveal(ctx: CanvasRenderingContext2D, state: SvState, size: CanvasSize): void {
  const W = size.width;
  const H = size.height;
  if (state.rev >= SWERVE_REV_LANCE) drawSwerve4Reveal(ctx, state, size, Math.max(0.5, Math.min(3, ctx.getTransform().a || 1)));
  else drawRevealScene(ctx, state, W, H);
  // The pills.
  const words = [
    [String(state.shards), state.shards === 1 ? "shard" : "shards"],
    [String(state.near), state.near === 1 ? "near miss" : "near misses"],
    [String(state.lanceBreaks), state.lanceBreaks === 1 ? "Lance break" : "Lance breaks"],
  ];
  ctx.font = `800 13px ${FONT}`;
  const gap = 6;
  const widths = words.map(([n, w]) => {
    ctx.font = `800 13px ${FONT}`;
    const a = ctx.measureText(n!).width;
    ctx.font = `700 13px ${FONT}`;
    return a + 5 + ctx.measureText(w!).width + 22;
  });
  const total = widths.reduce((a, b) => a + b, 0) + gap * (words.length - 1);
  const k = Math.min(1, (W - 20) / total);
  let x = (W - total * k) / 2;
  const y = H - 16 - 13;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(k, k);
  x = 0;
  ctx.textBaseline = "middle";
  words.forEach(([n, w], i) => {
    ctx.fillStyle = "rgba(10,8,22,0.82)";
    ctx.strokeStyle = "rgba(255,255,255,0.18)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(x, 0, widths[i]!, 26, 13);
    ctx.fill();
    ctx.stroke();
    ctx.textAlign = "left";
    ctx.fillStyle = "#ffffff";
    ctx.font = `800 13px ${FONT}`;
    ctx.fillText(n!, x + 11, 13.5);
    const nw = ctx.measureText(n!).width;
    ctx.font = `700 13px ${FONT}`;
    ctx.fillText(w!, x + 11 + nw + 5, 13.5);
    x += widths[i]! + gap;
  });
  ctx.restore();
}

/** A placeholder rock for the reveal's far field (display only). */
const REVEAL_ROCK: SvRock = { id: 0, z: 0, kind: 0, r: 20, x: 0, y: 0, vx: 0, vy: 0, t0: 0, orbit: 0, ph: 0, w: 0, role: SV_ROLE_SCENERY } as SvRock;

/** Where the run stands in seconds (the reveal and the summaries). */
export const svSeconds = (s: SvState): number => Math.floor((s.ended ? s.endedTick : Math.min(s.tick, SV_RUN_TICKS)) / 60);

/**
 * The shared success layer's events for the comeback (the replay's moments read them): a near miss, a Lance fired with
 * its breaks, the shards' core filled, a clean run; a shield lost is the miss. The art draws its own tags and finishes,
 * so the stage does not wrap this spec round the draw.
 */
const race = (s: unknown): SvrState | null => (isSvrState(s) ? s : null);
export const SWERVE_FX: ArcadeFxSpec<SvState> = {
  game: "swerve",
  world: "space",
  width: 390,
  height: 792,
  fit: "world",
  shake: false,
  events: [
    { kind: "pop", count: (s) => s.near ?? 0, label: () => "NEAR MISS!" },
    { kind: "streak", count: (s) => s.lances ?? 0, label: (s) => `LANCE! ${s.lastLance?.breaks ?? 0} BROKEN`, neon: true },
    { kind: "final", count: (s) => ((s.shards ?? 0) >= svShardsFull(s.rev) ? 1 : 0), label: () => "FULL SHARDS!" },
    { kind: "perfect", count: (s) => (s.ended === 1 && s.hits === 0 ? 1 : 0), label: () => "CLEAN RUN!" },
    // swerveRev 6 (31 Dec 2026, the space race): its own states only; its renderer says its own words.
    { kind: "streak", count: (s) => race(s)?.burns ?? 0, label: () => null },
    { kind: "pop", count: (s) => race(s)?.rolls ?? 0, label: () => null },
    { kind: "pop", count: (s) => race(s)?.flips ?? 0, label: () => null },
    { kind: "streak", count: (s) => race(s)?.boosts ?? 0, label: () => null },
    { kind: "final", count: (s) => (race(s)?.done ? 1 : 0), label: () => null },
  ],
  misses: [{ count: (s) => race(s)?.crashes ?? s.hits ?? 0, at: () => null }],
};
