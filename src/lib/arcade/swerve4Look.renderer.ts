/**
 * Swerve's signed look (the December 2026 looks build; display only, the sim is swerve2.ts): swerveRev 4 and later. The gold
 * ship seen from behind in a violet nebula, a ringed planet, asteroids with teal veins that break, iron that does not and
 * orange ones that go off, drawn from rendered sprites (public/action/swerve/). Older stamps keep swerve2.renderer.ts.
 *
 * Every rock is drawn at its sim centre with its sim radius through one camera (`sv4Point`), its outline inside its sim
 * circle and never more than 2 px off it at the size drawn (`SV4_CUTS`), and the ship's wing tips stand on its touch circle:
 * what meets on screen is what the sim says met (CLAUDE.md rule 3).
 *
 * No words are drawn over the field. The shields stand top left, Fire and the Lance (its charge is the ring round it) bottom
 * right; a near miss is the charge that jumps from the rock to the hull. On swerveRev 5 the gun fires by itself, so the Lance
 * has the corner alone, larger, and while it is charged the rocks its beam would cut are lit in its own light, with
 * a thin line out to the last of them.
 */
import type { CanvasSize } from "./engine";
import { actionArtVersion, actionCanvas, actionGlow, actionHash as h01, actionImage, actionSprite, clamp01, mix, ramp, type ActionArtName } from "./actionArt";
import { arcadeReducedEffects } from "@/lib/fx/lowEnd";
import { reducedMotion } from "./art.renderer";
import {
  SV4, SV5, SV_BIG, SV_BLAST, SV_BOX_X, SV_BOX_Y, SV_CHARGE, SV_IRON, SV_LEVELS, SV_LOCK_R, SV_SHIELDS, SV_SHIP_R, SV_SMALL, SV_V,
  svGunReach, svLanceLine, svLevelName, svRockAt, SWERVE_REV_AUTO, svShipZ, svWaveAt, type SvRock, type SvState,
} from "./swerve2";

const P = 256;
const TAU = Math.PI * 2;
/** The signed frame: 390 px across, 792 under the header. A shorter phone sees a shorter part of it. */
export const SV4_W = 390;
export const SV4_H = 792;
/** The camera: the vanishing point, the eye's distance behind the ship (u), its height (u) and the focal length (px). */
export const SV4_VP_Y = 262;
export const SV4_EYE_BACK = 57;
export const SV4_EYE_UP = 35.65;
export const SV4_FOCAL = 550;
/** How much of the ship's move the camera follows; the rest moves the ship on screen. */
export const SV4_FOLLOW = 0.86;
const Z_SCALE = 0.3;
/** How far ahead (u along the track) the field is drawn. */
const SEE = 1440;
/** Screen px a unit is at the ship. */
export const SV4_PX_U = SV4_FOCAL / SV4_EYE_BACK;
/** The ship sprite's width on screen: its wing tips (783 of the picture's 840 px) on the sim's touch circle. */
export const SV4_SHIP_W = 207;
/** The controls (px from the play area's right and bottom edges to each centre, and the discs' diameter); it ends 16 px above the screen's. */
export const SV4_FIRE_AT = { right: 44, bottom: 70 } as const;
export const SV4_LANCE_AT = { right: 102, bottom: 40 } as const;
export const SV4_DISC = 44;
/** swerveRev 5: the Lance alone, where Fire was and larger; its disc ends 24 px above the play area's foot. */
export const SV5_LANCE_AT = { right: 50, bottom: 54 } as const;
export const SV5_DISC = 60;

export interface Sv4Frame {
  /** Screen px for each px of the signed frame. */
  k: number;
  /** The signed frame's y at the top of the play area. */
  top: number;
  W: number;
  H: number;
}

/** The part of the signed frame a play area shows, with the scenery that runs on under the canvas down to `foot`. */
export function sv4Frame(size: CanvasSize, foot = size.height): Sv4Frame {
  const k = size.width / SV4_W;
  const H = foot / k;
  return { k, H, W: SV4_W, top: H < SV4_H ? (SV4_H - H) * 0.605 : (SV4_H - H) * 0.4 };
}

export interface Sv4Eye {
  x: number;
  y: number;
}
export const sv4Eye = (s: Pick<SvState, "x" | "y">): Sv4Eye => ({ x: (s.x / P) * SV4_FOLLOW, y: (s.y / P) * SV4_FOLLOW });

/** A sim point (u across, u up, u ahead of the ship) in the signed frame: its place and the px a unit is there. */
export function sv4Point(eye: Sv4Eye, x: number, y: number, ahead: number): { x: number; y: number; u: number } {
  const u = SV4_FOCAL / Math.max(2, SV4_EYE_BACK + ahead * Z_SCALE);
  return { x: SV4_W / 2 + (x - eye.x) * u, y: SV4_VP_Y - (y - eye.y - SV4_EYE_UP) * u, u };
}

/* ================================ What just broke ================================ */

/** A break the view saw happen (display only): where, how big, what, when. */
interface Broke {
  x: number;
  y: number;
  z: number;
  r: number;
  kind: number;
  tick: number;
  seed: number;
}

/** What the look remembers between frames (display only; the stage keeps one a round). */
export interface Sv4Memory {
  gone: readonly number[] | null;
  extraGone: Map<string, number>;
  broke: Broke[];
  bank: number;
  tick: number;
  shards: number;
  gained: number;
}
export const sv4Memory = (): Sv4Memory => ({ gone: null, extraGone: new Map(), broke: [], bank: 0, tick: -1, shards: 0, gained: -99 });

function watch(m: Sv4Memory, s: SvState): void {
  if (s.tick < m.tick) Object.assign(m, sv4Memory());
  if (s.tick === m.tick) return;
  const z = svShipZ(s.tick);
  const push = (rock: SvRock) => {
    if (rock.z < z - 40) return;
    const at = svRockAt(rock, s.tick);
    m.broke.push({ x: at.x / P, y: at.y / P, z: rock.z, r: rock.r, kind: rock.kind, tick: s.tick, seed: rock.id * 7 + (rock.vx > 0 ? 3 : 1) });
  };
  if (m.gone && m.gone !== s.gone && m.gone.length === s.gone.length) {
    for (let i = s.next > 40 ? s.next - 40 : 0; i < s.gone.length; i++) {
      if (s.gone[i] && !m.gone[i]) push(s.setup.rocks[i]!);
      if (s.setup.rocks[i]!.z > z + 3000) break;
    }
  }
  m.gone = s.gone;
  for (const e of s.extra) {
    const key = `${e.id}:${e.z}:${e.vx}:${e.t0}`;
    if (e.gone && m.extraGone.get(key) === 0) push(e);
    m.extraGone.set(key, e.gone);
  }
  if (m.extraGone.size > 200) m.extraGone.clear();
  if (s.shards > m.shards) m.gained = s.tick;
  m.shards = s.shards;
  m.broke = m.broke.filter((b) => s.tick - b.tick < 70 && b.z > z - 120);
  const lean = clamp((s.tx - s.x / P) / 26, -1, 1);
  const steps = m.tick < 0 ? 1 : Math.min(8, s.tick - m.tick);
  for (let i = 0; i < steps; i++) m.bank += (lean - m.bank) * 0.22;
  m.tick = s.tick;
}

const clamp = (v: number, a: number, b: number): number => Math.max(a, Math.min(b, v));

/* ================================ Rock sprites ================================ */

/**
 * The outline cuts: dents never deeper than 2 px inside the sim's circle at the largest radius a cut is drawn at (`upTo`,
 * screen px), and the corners between them stand up to `SV4_OVER` outside it, so the outline is as ragged as the 2 px rule
 * lets it be: twice what the inside alone would give.
 */
export const SV4_OVER = 1.8;
export const SV4_CUTS: readonly { upTo: number; cut: number }[] = [
  { upTo: 16, cut: 0.11 },
  { upTo: 34, cut: 0.056 },
  { upTo: 76, cut: 0.025 },
  { upTo: 150, cut: 0.0125 },
  { upTo: 400, cut: 0.012 },
];
/** The level's facets: twelve corners at the full radius, each side between them cut in by up to `cut` of it. */
export function sv4Facets(seed: number, cut: number): { a: number; k: number }[] {
  const out: { a: number; k: number }[] = [];
  const n = 48;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU;
    const w = 0.5 + 0.28 * Math.sin(a * 3 + seed * 1.7) + 0.22 * Math.sin(a * 7 + seed * 2.9);
    const j = h01(seed + i, 5) * 0.35;
    out.push({ a, k: 1 - cut * clamp01(w * 0.8 + j) });
  }
  return out;
}

interface RockArt {
  body: HTMLCanvasElement;
  /** The same silhouette in the far haze's violet and in the beam's cyan light. */
  haze: HTMLCanvasElement;
}
const rocks = new Map<string, RockArt | null>();
/** How far a facet stands out of the sim's circle (0 to 1 of the 2 px outside it): the corners, not the dents. */
const cornerOf = (k: number, cut: number): number => clamp01(1 - (1 - k) / Math.max(1e-6, cut * 0.55));
const HAZE = "#3b1f74";
const TEAL_ROCKS = ["swerve/teal0", "swerve/teal1", "swerve/teal2"] as const;
const IRON_ROCKS = ["swerve/iron0", "swerve/iron1"] as const;
const rockName = (kind: number, seed: number): ActionArtName =>
  kind === SV_IRON ? IRON_ROCKS[seed % 2]! : kind === SV_BLAST ? "swerve/orange0" : TEAL_ROCKS[seed % 3]!;

/** The room outside the sim's circle at a cut, as a share of the radius: 1.8 px at the largest radius the cut is drawn at. */
const overOf = (L: number): number => SV4_OVER / SV4_CUTS[L]!.upTo;
const levelOf = (screenR: number): number => {
  const level = SV4_CUTS.findIndex((c) => screenR <= c.upTo);
  return level < 0 ? SV4_CUTS.length - 1 : level;
};

/** Teal veins read 2 to 3 px wide however small the rock is drawn: the picture's own veins, thickened in its light. */
function thicken(body: CanvasRenderingContext2D, px: number, by: number): void {
  const veins = actionCanvas(px, px);
  if (!veins) return;
  veins.ctx.drawImage(body.canvas, 0, 0);
  const d = veins.ctx.getImageData(0, 0, px, px);
  for (let i = 0; i < d.data.length; i += 4) {
    const glow = Math.min(d.data[i + 1]!, d.data[i + 2]!) - d.data[i]!;
    d.data[i + 3] = (d.data[i + 3]! * Math.max(0, Math.min(255, (glow - 84) * 6))) / 255;
    d.data[i] = 92;
    d.data[i + 1] = 246;
    d.data[i + 2] = 222;
  }
  veins.ctx.putImageData(d, 0, 0);
  body.save();
  body.globalCompositeOperation = "source-atop";
  for (let i = 0; i < 8; i++) body.drawImage(veins.canvas, Math.cos((i / 8) * TAU) * by, Math.sin((i / 8) * TAU) * by);
  body.restore();
}

/** The rock's picture at a size (screen px radius), cut and hazed once and kept. */
function rockArt(name: ActionArtName, screenR: number, ragged = false): RockArt | null {
  const L = levelOf(screenR);
  const key = `${name}:${ragged ? "r" : L}`;
  const known = rocks.get(key);
  if (known !== undefined) return known;
  const img = actionImage(name);
  if (!img) return null;
  const px = ragged ? 384 : [64, 136, 304, 384, 384][L]!;
  const body = actionCanvas(px, px);
  const haze = actionCanvas(Math.min(px, 136), Math.min(px, 136));
  if (!body || !haze) {
    rocks.set(key, null);
    return null;
  }
  body.ctx.imageSmoothingQuality = "high";
  {
    const seed = name.length * 13 + name.charCodeAt(name.length - 1);
    body.ctx.beginPath();
    const cut = ragged ? 0.17 : SV4_CUTS[L]!.cut;
    const over = ragged ? 0 : overOf(L);
    for (const q of sv4Facets(seed, cut)) {
      const k = (q.k + over * cornerOf(q.k, cut)) / (1 + over);
      body.ctx.lineTo(px / 2 + Math.cos(q.a) * k * (px / 2 - 0.5), px / 2 + Math.sin(q.a) * k * (px / 2 - 0.5));
    }
    body.ctx.closePath();
    body.ctx.clip();
  }
  body.ctx.drawImage(img, 0, 0, px, px);
  if (!ragged && L < 2 && name.startsWith("swerve/teal")) thicken(body.ctx, px, L === 0 ? 0.9 : 1.1);
  if (!ragged) {
    // The signed dents, 12 % deep, as stone in its own shade: the outline keeps to the sim's circle, the light does not.
    body.ctx.save();
    body.ctx.beginPath();
    body.ctx.rect(0, 0, px, px);
    const seed = name.length * 7 + name.charCodeAt(name.length - 1) * 3;
    // Longer planar cuts and a broken mineral rim inside the collision silhouette.
    const facets = sv4Facets(seed, L === 0 ? 0.24 : 0.19);
    facets.forEach((q, i) => {
      if (L >= 2 && i % 3 === 1) return;
      const x = px / 2 + Math.cos(q.a) * q.k * (px / 2);
      const y = px / 2 + Math.sin(q.a) * q.k * (px / 2);
      if (i) body.ctx.lineTo(x, y);
      else body.ctx.moveTo(x, y);
    });
    body.ctx.closePath();
    body.ctx.fillStyle = "rgba(20,12,36,0.76)";
    body.ctx.fill("evenodd");
    if (L >= 2) {
      body.ctx.globalCompositeOperation = "screen";
      body.ctx.strokeStyle = name.startsWith("swerve/teal") ? "rgba(92,246,224,.26)" : "rgba(255,223,182,.23)";
      body.ctx.lineWidth = px * 0.006;
      body.ctx.setLineDash([px * 0.065, px * 0.13, px * 0.025, px * 0.04]);
      body.ctx.stroke();
    }
    body.ctx.restore();
  }
  const h = haze.canvas.width;
  haze.ctx.drawImage(body.canvas, 0, 0, h, h);
  haze.ctx.globalCompositeOperation = "source-in";
  haze.ctx.fillStyle = HAZE;
  haze.ctx.fillRect(0, 0, h, h);
  const art = { body: body.canvas, haze: haze.canvas };
  rocks.set(key, art);
  return art;
}

/** A light on the rock's face from a direction (the beam, a blast, the sun), inside its outline. */
function litFace(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, light: { x: number; y: number; colour: string; a: number }, inner = 0.975): void {
  const dx = light.x - x;
  const dy = light.y - y;
  const l = Math.hypot(dx, dy) || 1;
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, r * inner, 0, TAU);
  ctx.clip();
  actionGlow(ctx, x + (dx / l) * r * 1.05, y + (dy / l) * r * 1.05, r * 1.35, light.colour, light.a, 1.5);
  ctx.restore();
}

interface RockLook {
  kind: number;
  seed: number;
  rot: number;
  fog?: number;
  alpha?: number;
  light?: { x: number; y: number; colour: string; a: number } | null;
  /** The frame's scale: the outline's 2 px is judged on the screen. */
  k: number;
  /** Easy's lock: the veins flare. */
  flare?: number;
  /** In the charged Lance's line (swerveRev 5): lit in the beam's light. */
  aim?: number;
  /** A rock the sim does not hold (a finish's own): cut as ragged as the signed pictures'. */
  ragged?: boolean;
}

export function sv4Rock(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, o: RockLook): void {
  const fog = o.fog ?? 0;
  const alpha = o.alpha ?? 1;
  if (r < 0.4 || alpha <= 0.01) return;
  const art = rockArt(rockName(o.kind, o.seed), r * o.k, o.ragged);
  if (o.kind === SV_BLAST) actionGlow(ctx, x, y, r * 1.9, "#ff5a1e", 0.5 * (1 - fog) * alpha, 2);
  else if (o.kind !== SV_IRON && r > 6) actionGlow(ctx, x, y, r * 1.5, "#18e6c4", (0.16 + (o.flare ?? 0) * 0.5) * (1 - fog) * alpha, 2);
  if (!art) {
    // Until the picture arrives: a plain disc on the sim's radius, in the rock's own colour.
    ctx.globalAlpha = alpha;
    ctx.fillStyle = o.kind === SV_IRON ? "#5d5f6c" : o.kind === SV_BLAST ? "#c2531a" : "#2b4a52";
    ctx.beginPath();
    ctx.arc(x, y, r * 0.99, 0, TAU);
    ctx.fill();
    ctx.globalAlpha = 1;
    return;
  }
  const w = r * 2 * (o.ragged ? 1 : 1 + overOf(levelOf(r * o.k)));
  actionSprite(ctx, art.body, x, y, w, o.rot, alpha);
  if (fog > 0.02) actionSprite(ctx, art.haze, x, y, w, o.rot, alpha * fog);
  if (o.light && r > 5) litFace(ctx, x, y, r, { ...o.light, a: o.light.a * alpha }, o.ragged ? 0.84 : 0.975);
  if (o.flare) actionGlow(ctx, x, y, r * 1.02, "#7dffe6", 0.5 * o.flare * alpha, 1.5);
  if (o.aim) {
    actionGlow(ctx, x, y, r * 2.1, "#35e0ff", 0.75 * o.aim * alpha, 2);
    actionGlow(ctx, x, y, r * 1.05, "#d9fbff", 0.7 * o.aim * alpha, 1.5);
  }
}

/* ================================ The deep field ================================ */

/** Painted layers by size: the desktop layout runs the how-to-play demo beside the game, and each keeps its own. */
const layers = new Map<string, HTMLCanvasElement>();
function keepLayer(key: string, canvas: HTMLCanvasElement): HTMLCanvasElement {
  if (layers.size >= 9) layers.delete(layers.keys().next().value!);
  layers.set(key, canvas);
  return canvas;
}

/** The nebula and its stars, the far belt; painted once a size (and once more when a picture arrives). */
function sky(frame: Sv4Frame, ratio: number): HTMLCanvasElement | null {
  const key = `sky:${Math.round(frame.W * frame.k)}x${Math.round(frame.H * frame.k)}:${Math.round(frame.top)}@${ratio}:${actionArtVersion()}`;
  const known = layers.get(key);
  if (known) return known;
  const made = actionCanvas(frame.W * frame.k * ratio, frame.H * frame.k * ratio);
  if (!made) return null;
  const g = made.ctx;
  const q = frame.k * ratio;
  g.setTransform(q, 0, 0, q, 0, -frame.top * q);
  g.fillStyle = "#1a0f45";
  g.fillRect(0, frame.top, frame.W, frame.H);
  const nebula = actionImage("swerve/nebula");
  // The picture is the frame from 60 px above its top to 48 below its foot.
  if (nebula) g.drawImage(nebula, 0, Math.min(-60, frame.top), SV4_W, Math.max(900, frame.top + frame.H + 60));
  g.globalCompositeOperation = "lighter";
  for (let i = 0; i < 420; i++) {
    const x = h01(i, 1) * SV4_W;
    const y = frame.top + h01(i, 2) * frame.H;
    const s = Math.pow(h01(i, 3), 6) * 1.1 + 0.28;
    g.fillStyle = `rgba(${200 + Math.floor(h01(i, 4) * 55)},${190 + Math.floor(h01(i, 5) * 60)},255,${0.25 + h01(i, 6) * 0.65})`;
    g.beginPath();
    g.arc(x, y, s, 0, TAU);
    g.fill();
  }
  for (let i = 0; i < 9; i++) actionGlow(g, h01(i, 11) * SV4_W, frame.top + h01(i, 12) * frame.H * 0.8, 5 + h01(i, 13) * 5, "#cfc0ff", 0.55, 3);
  g.globalCompositeOperation = "source-over";
  return keepLayer(key, made.canvas);
}

/** The far belt: hundreds of small rocks on a tilted band that narrows to the vanishing point, hazed by distance. */
function belt(q: number): HTMLCanvasElement | null {
  const key = `belt:${q.toFixed(3)}:${actionArtVersion()}`;
  const known = layers.get(key);
  if (known) return known;
  const made = actionCanvas(470 * q, 400 * q);
  if (!made) return null;
  const g = made.ctx;
  g.setTransform(q, 0, 0, q, 0, 0);
  const list: { x: number; y: number; z: number; sz: number; n: number }[] = [];
  for (let i = 0; i < 320; i++) {
    const z = Math.pow(h01(i, 21), 0.55);
    const side = h01(i, 22) < 0.5 ? -1 : 1;
    const d = (18 + (1 - z) * 300) * (0.6 + h01(i, 23) * 0.8) + 26 * (1.3 - z);
    list.push({ x: 235 + side * d, y: 200 + (h01(i, 24) - 0.5) * (26 + (1 - z) * 230) - side * d * 0.1, z, sz: mix(24, 2.4, Math.pow(z, 0.6)) * (0.5 + h01(i, 25) * 0.8), n: i });
  }
  list.sort((a, b) => a.sz - b.sz);
  for (const r of list) sv4Rock(g, r.x, r.y, r.sz / 2, { kind: h01(r.n, 26) < 0.4 ? SV_IRON : SV_BIG, seed: r.n, rot: h01(r.n, 27) * TAU, fog: clamp(0.34 + r.z * 0.5, 0, 0.84), k: q });
  return keepLayer(key, made.canvas);
}

/** Dust streaming past: short lines away from the vanishing point, faster toward the edges. */
function streaks(ctx: CanvasRenderingContext2D, n: number, tick: number, speed: number, still: boolean, vp: { x: number; y: number }): void {
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  ctx.lineCap = "round";
  for (let i = 0; i < n; i++) {
    const a = h01(i, 31) * TAU;
    const t = (h01(i, 32) + (still ? 0 : tick * speed * (0.6 + h01(i, 33) * 0.8))) % 1;
    const d = 60 + Math.pow(t, 1.7) * 640;
    const l = d * (0.03 + 0.06 * h01(i, 34)) * 1.8;
    const c = Math.cos(a);
    const s = Math.sin(a);
    const al = (0.05 + 0.3 * h01(i, 35)) * clamp01(d / 420) * clamp01(t * 6);
    if (al < 0.01) continue;
    ctx.strokeStyle = `rgba(208,192,255,${al.toFixed(3)})`;
    ctx.lineWidth = 0.4 + d / 620;
    ctx.beginPath();
    ctx.moveTo(vp.x + c * d, vp.y + s * d);
    ctx.lineTo(vp.x + c * (d + l), vp.y + s * (d + l));
    ctx.stroke();
  }
  ctx.restore();
}

/** The pale sun of open space beyond the storm. */
export function sv4Dawn(ctx: CanvasRenderingContext2D, x: number, y: number, R: number, a: number): void {
  actionGlow(ctx, x, y, R * 5, "#ff9a58", 0.3 * a, 2);
  actionGlow(ctx, x, y, R * 3.7, "#ff62d0", 0.62 * a, 2);
  actionGlow(ctx, x, y, R * 1.9, "#ffbf6a", 0.75 * a, 2);
  if (R < 1.5) return;
  const g = ctx.createRadialGradient(x, y, 0, x, y, R * 0.66);
  g.addColorStop(0, `rgba(255,250,232,${a})`);
  g.addColorStop(0.8, `rgba(255,248,224,${a})`);
  g.addColorStop(0.95, `rgba(255,226,170,${0.85 * a})`);
  g.addColorStop(1, "rgba(255,190,110,0)");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, R * 0.66, 0, TAU);
  ctx.fill();
}

export interface Sv4Sky {
  /** 0 the open field, 1 the final storm: the light goes out of the sky everywhere but ahead. */
  storm: number;
  /** 0 none, 1 the sun full in the gap ahead. */
  dawn: number;
  /** The planet's strength (it falls behind as the storm closes in). */
  planet: number;
  /** Expert's debris storm: grit in the air. */
  grit: number;
  /** A finish's own place for the planet, 0 where play has it to 1. */
  swing?: number;
  /** The light of open space, warm over the whole sky (the win). */
  plum?: number;
}

function drawSky(ctx: CanvasRenderingContext2D, frame: Sv4Frame, ratio: number, eye: Sv4Eye, tick: number, sk: Sv4Sky, still: boolean, planetAt = { x: 268, y: 96, w: 236 }): void {
  const layer = sky(frame, ratio);
  // At its own size, one of its px to one of the canvas's: several times quicker than stretched by a hair.
  const q = frame.k * ratio;
  if (layer) ctx.drawImage(layer, 0, frame.top, layer.width / q, layer.height / q);
  else {
    ctx.fillStyle = "#1a0f45";
    ctx.fillRect(0, frame.top, frame.W, frame.H);
  }
  const px = -eye.x * 0.1;
  const py = eye.y * 0.08;
  if (sk.planet > 0.01) {
    const img = actionImage("swerve/planet");
    const go = sk.swing ?? 0;
    const w = mix(planetAt.w, 300, go);
    const x = mix(planetAt.x, 93, go) + px * (1 - go);
    const y = mix(planetAt.y, 112, go) + py * (1 - go);
    actionGlow(ctx, x, y, w * 0.42, "#8a4dff", 0.3 * sk.planet, 1.5);
    if (img) actionSprite(ctx, img, x, y, w, 0.02, sk.planet);
  }
  if (sk.storm > 0.01) {
    const g = ctx.createRadialGradient(SV4_W / 2, SV4_VP_Y, 40, SV4_W / 2, SV4_VP_Y, 520);
    g.addColorStop(0, "rgba(6,2,26,0)");
    g.addColorStop(0.45, `rgba(6,2,26,${0.42 * sk.storm})`);
    g.addColorStop(1, `rgba(4,1,18,${0.58 * sk.storm})`);
    ctx.fillStyle = g;
    ctx.fillRect(0, frame.top, frame.W, frame.H);
  }
  if (sk.plum) {
    ctx.fillStyle = `rgba(78,28,64,${0.4 * sk.plum})`;
    ctx.fillRect(0, frame.top, frame.W, frame.H);
  }
  if (sk.dawn > 0.005) sv4Dawn(ctx, SV4_W / 2, SV4_VP_Y, 6 + 46 * sk.dawn, Math.min(1, 0.3 + sk.dawn));
  const b = belt(q);
  if (b) {
    // On whole canvas px, at its own size.
    const top = frame.top * q;
    ctx.drawImage(b, Math.round((SV4_W / 2 - 235 + px * 1.6) * q) / q, (Math.round((SV4_VP_Y - 200 + py * 1.6) * q - top) + top) / q, b.width / q, b.height / q);
  }
  streaks(ctx, arcadeReducedEffects() ? 50 : 150, tick, 0.006 + 0.004 * sk.storm, still, { x: SV4_W / 2, y: SV4_VP_Y });
  if (sk.grit > 0.01) {
    // Expert's debris storm: warm dust over the far field and grit streaming out of it.
    actionGlow(ctx, SV4_W / 2, SV4_VP_Y, 330, "#a0562c", 0.4 * sk.grit, 1.5);
    ctx.save();
    ctx.lineCap = "round";
    for (let i = 0; i < 70; i++) {
      const a = h01(i, 41) * TAU;
      const t = (h01(i, 42) + (still ? 0 : tick * (0.012 + h01(i, 43) * 0.012))) % 1;
      const d = 30 + Math.pow(t, 2) * 620;
      ctx.strokeStyle = `rgba(236,190,150,${(0.5 * sk.grit * clamp01(t * 3)).toFixed(3)})`;
      ctx.lineWidth = 0.6 + t * 1.8;
      ctx.beginPath();
      ctx.moveTo(SV4_W / 2 + Math.cos(a) * d, SV4_VP_Y + Math.sin(a) * d);
      ctx.lineTo(SV4_W / 2 + Math.cos(a) * d * 1.07, SV4_VP_Y + Math.sin(a) * d * 1.07);
      ctx.stroke();
    }
    ctx.restore();
  }
}

/* ================================ Light and pieces ================================ */

/** A burst: a hot point and rays, `t` 0 (just now) to 1 (gone). */
export function sv4Burst(ctx: CanvasRenderingContext2D, x: number, y: number, R: number, colour: string, t: number, seed: number, rays = 22): void {
  const a = 1 - t;
  if (a <= 0) return;
  const grow = 0.75 + 0.45 * Math.sqrt(t);
  actionGlow(ctx, x, y, R * 1.9 * grow, "#1d6bff", 0.45 * a, 2);
  actionGlow(ctx, x, y, R * 1.25 * grow, colour, 0.9 * a, 2);
  actionGlow(ctx, x, y, R * 0.6, "#ffffff", a, 1.5);
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  ctx.lineCap = "round";
  for (let i = 0; i < rays; i++) {
    const an = h01(seed + i, 51) * TAU;
    const l0 = R * (0.25 + h01(seed + i, 52) * 0.3 + t * 0.9);
    const l1 = l0 + R * (0.3 + h01(seed + i, 53)) * (1 - t * 0.6);
    ctx.strokeStyle = `rgba(255,255,255,${(0.75 * a * a).toFixed(3)})`;
    ctx.lineWidth = 0.6 + h01(seed + i, 54) * 1.4;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(an) * l0, y + Math.sin(an) * l0);
    ctx.lineTo(x + Math.cos(an) * l1, y + Math.sin(an) * l1);
    ctx.stroke();
  }
  ctx.restore();
}

const GEMS = ["swerve/gem0", "swerve/gem1", "swerve/gem2", "swerve/gem3"] as const;
const FRAGS = ["swerve/frag0", "swerve/frag1", "swerve/frag2", "swerve/frag3"] as const;

/** One crystal, `s` px tall. */
export function sv4Gem(ctx: CanvasRenderingContext2D, n: number, x: number, y: number, s: number, rot: number, alpha = 1): void {
  const img = actionImage(GEMS[Math.abs(n) % 4]!);
  actionGlow(ctx, x, y, s * 1.25, "#1fead6", 0.5 * alpha, 2);
  if (img) actionSprite(ctx, img, x, y, (s * img.width) / img.height, rot, alpha);
  else {
    ctx.globalAlpha = alpha;
    ctx.fillStyle = "#54e8f2";
    ctx.fillRect(x - s * 0.2, y - s * 0.4, s * 0.4, s * 0.8);
    ctx.globalAlpha = 1;
  }
}

/** A piece of the broken asteroid, `s` px across. */
export function sv4Frag(ctx: CanvasRenderingContext2D, n: number, x: number, y: number, s: number, rot: number, alpha = 1): void {
  const img = actionImage(FRAGS[Math.abs(n) % 4]!);
  if (img) actionSprite(ctx, img, x, y, s, rot, alpha);
}

const STONES: readonly (readonly (readonly [number, number])[])[] = [
  [[8, 30], [46, 6], [90, 22], [84, 72], [48, 92], [12, 70]],
  [[14, 14], [82, 8], [92, 58], [60, 90], [10, 78]],
  [[20, 8], [74, 16], [94, 50], [70, 88], [18, 84], [4, 44]],
];
const stones = new Map<number, HTMLCanvasElement | null>();
/** A cube of teal-veined stone (the win's), `s` px across: two lit faces and one in shade. */
export function sv4Stone(ctx: CanvasRenderingContext2D, n: number, x: number, y: number, s: number, rot: number, alpha = 1): void {
  const v = Math.abs(n) % STONES.length;
  if (!stones.has(v)) {
    const img = actionImage(TEAL_ROCKS[v]!);
    if (!img) return;
    const made = actionCanvas(96, 96);
    if (made) {
      const g = made.ctx;
      const pts = STONES[v]!;
      g.beginPath();
      for (const [px, py] of pts) g.lineTo(px, py);
      g.closePath();
      g.save();
      g.clip();
      g.drawImage(img, -36, -30, 176, 176);
      thicken(g, 96, 1);
      const face = (i: number, j: number, fill: string) => {
        g.fillStyle = fill;
        g.beginPath();
        g.moveTo(50, 46);
        for (let k = i; k <= j; k++) g.lineTo(pts[k % pts.length]![0], pts[k % pts.length]![1]);
        g.closePath();
        g.fill();
      };
      face(0, 2, "rgba(176,206,214,0.16)");
      face(2, 3, "rgba(120,160,170,0.05)");
      face(3, pts.length, "rgba(8,10,28,0.3)");
      g.restore();
      g.strokeStyle = "rgba(176,214,218,0.55)";
      g.lineWidth = 2;
      g.stroke();
    }
    stones.set(v, made?.canvas ?? null);
  }
  const art = stones.get(v);
  if (!art) return;
  actionGlow(ctx, x, y, s * 0.9, "#1fead6", 0.22 * alpha, 2);
  actionSprite(ctx, art, x, y, s, rot, alpha);
}

/** Broken rock: its own stone flung out, open faces alight, `t` seconds after the break. `R` is the rock's drawn radius. */
function shatter(ctx: CanvasRenderingContext2D, b: Broke, x: number, y: number, R: number, t: number, alpha: number): void {
  const n = b.kind === SV_BIG ? 6 : 4;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU + h01(b.seed + i, 61) * 0.8;
    const d = R * (0.35 + (1 - Math.exp(-t * 3.2)) * (1.5 + h01(b.seed + i, 62) * 0.9));
    const s = R * (0.62 + h01(b.seed + i, 63) * 0.4);
    sv4Frag(ctx, b.seed + i, x + Math.cos(a) * d, y + Math.sin(a) * d * 0.9, s, h01(b.seed + i, 64) * TAU + t * (1.2 + h01(b.seed + i, 65) * 2) * (i % 2 ? 1 : -1), alpha);
  }
  // The crystal in it flies out quicker, in chips.
  const chips = b.kind === SV_BIG ? 7 : 4;
  for (let i = 0; i < chips; i++) {
    const a = h01(b.seed + i, 66) * TAU;
    const d = R * (0.5 + (1 - Math.exp(-t * 4)) * (1.7 + h01(b.seed + i, 67) * 1.8));
    sv4Gem(ctx, b.seed + i, x + Math.cos(a) * d, y + Math.sin(a) * d, R * (0.22 + h01(b.seed + i, 68) * 0.26), a + t * 4 * (i % 2 ? 1 : -1), alpha * clamp01(1.3 - t * 1.3));
  }
}

/** Lightning between two points: the charge a near miss pulls off the rock. */
function arc(ctx: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number, seed: number, w: number, amp: number, a: number): void {
  const n = 12;
  const nx = -(y1 - y0);
  const ny = x1 - x0;
  const L = Math.hypot(nx, ny) || 1;
  ctx.beginPath();
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const o = i === 0 || i === n ? 0 : (h01(seed + i, 71) - 0.5) * 2 * amp * Math.sin(Math.PI * t);
    ctx.lineTo(mix(x0, x1, t) + (nx / L) * o, mix(y0, y1, t) + (ny / L) * o);
  }
  for (const [k, c] of [[6, `rgba(29,141,255,${0.22 * a})`], [2.6, `rgba(70,228,255,${0.6 * a})`], [1, `rgba(255,255,255,${a})`]] as const) {
    ctx.strokeStyle = c;
    ctx.lineWidth = w * k;
    ctx.stroke();
  }
}

/** The Lance: a tapering beam from (x0, y0) to (x1, y1), `a` its strength. */
export function sv4Lance(ctx: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number, w0: number, w1: number, a: number, wind: number): void {
  const L = Math.hypot(x1 - x0, y1 - y0);
  if (L < 2 || a <= 0) return;
  ctx.save();
  ctx.translate(x0, y0);
  ctx.rotate(Math.atan2(y1 - y0, x1 - x0));
  ctx.globalCompositeOperation = "lighter";
  const head = Math.min(34, L * 0.3);
  for (const [k, c, al] of [[6.6, "29,77,255", 0.1], [4.9, "29,77,255", 0.13], [3.4, "16,140,255", 0.17], [2.4, "16,184,255", 0.28], [1.5, "53,232,255", 0.5], [0.7, "255,255,255", 1]] as const) {
    ctx.fillStyle = `rgba(${c},${al * a})`;
    ctx.beginPath();
    ctx.moveTo(0, -w0 * k * 0.35);
    ctx.quadraticCurveTo(head * 0.4, -w0 * k, head, -w0 * k);
    ctx.lineTo(L, -w1 * k);
    ctx.lineTo(L, w1 * k);
    ctx.lineTo(head, w0 * k);
    ctx.quadraticCurveTo(head * 0.4, w0 * k, 0, w0 * k * 0.35);
    ctx.fill();
  }
  // Energy winding round the core, tightening with distance.
  ctx.strokeStyle = `rgba(150,240,255,${0.55 * a})`;
  ctx.lineWidth = 1.3;
  for (const ph of [0, Math.PI]) {
    ctx.beginPath();
    for (let i = 0; i <= 90; i++) {
      const t = i / 90;
      const X = 20 + (L - 24) * (1 - Math.pow(1 - t, 1.9));
      ctx.lineTo(X, Math.sin(t * 34 + ph + wind) * mix(w0, w1, X / L) * 2.1);
    }
    ctx.stroke();
  }
  ctx.restore();
}

/** An ordinary bolt: short, hot and gold, along its own line. */
function bolt(ctx: CanvasRenderingContext2D, x: number, y: number, tx: number, ty: number, w: number): void {
  const L = Math.max(5, Math.hypot(tx - x, ty - y));
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(Math.atan2(ty - y, tx - x));
  ctx.globalCompositeOperation = "lighter";
  for (const [k, l, c] of [[2.9, 1, "rgba(255,154,46,0.30)"], [1.7, 0.84, "rgba(255,194,77,0.85)"], [0.8, 0.68, "rgba(255,246,210,1)"]] as const) {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.ellipse(L * l * 0.4, 0, L * l * 0.55, w * k * 0.5, 0, 0, TAU);
    ctx.fill();
  }
  ctx.restore();
  actionGlow(ctx, x, y, w * 4.4, "#ffb84a", 0.7, 2);
}

/* ================================ The ship ================================ */

let flameSprite: HTMLCanvasElement | null | undefined;
/** One engine's flame, 40 × 240: blue round cyan round white, drawn stretched to its length. */
function flame(): HTMLCanvasElement | null {
  if (flameSprite !== undefined) return flameSprite;
  const made = actionCanvas(80, 240);
  if (!made) return (flameSprite = null);
  const g = made.ctx;
  g.globalCompositeOperation = "lighter";
  for (const [w, l, c, a] of [[34, 224, "42,107,255", 0.75], [24, 176, "37,212,255", 0.9], [12, 124, "234,253,255", 1]] as const) {
    const gr = g.createLinearGradient(0, 0, 0, l);
    gr.addColorStop(0, `rgba(${c},${a})`);
    gr.addColorStop(0.35, `rgba(${c},${a * 0.5})`);
    gr.addColorStop(1, `rgba(${c},0)`);
    g.fillStyle = gr;
    g.beginPath();
    g.moveTo(40 - w / 2, 0);
    g.bezierCurveTo(40 - w * 0.62, l * 0.35, 40 - w * 0.12, l * 0.8, 40, l);
    g.bezierCurveTo(40 + w * 0.12, l * 0.8, 40 + w * 0.62, l * 0.35, 40 + w / 2, 0);
    g.fill();
  }
  return (flameSprite = made.canvas);
}

const BANKS = ["swerve/ship0", "swerve/ship1", "swerve/ship2", "swerve/ship3"] as const;

export interface ShipLook {
  /** −1 hard left to 1 hard right. */
  bank: number;
  scale?: number;
  /** The flames' length, 1 the cruise. */
  thrust?: number;
  /** Light from ahead (the Lance, the sun) on the nose. */
  lit?: { colour: string; a: number };
  alpha?: number;
}

export function sv4Ship(ctx: CanvasRenderingContext2D, x: number, y: number, o: ShipLook): void {
  const k = o.scale ?? 1;
  const w = SV4_SHIP_W * k;
  const b = clamp(o.bank, -1, 1);
  const step = Math.min(3, Math.round(Math.abs(b) * 3));
  const img = actionImage(BANKS[step]!) ?? actionImage("swerve/ship0");
  ctx.save();
  ctx.globalAlpha *= o.alpha ?? 1;
  ctx.translate(x, y);
  ctx.rotate(b * 0.06);
  ctx.scale(b < 0 ? -1 : 1, 1);
  const f = flame();
  const len = 112 * (o.thrust ?? 1.5) * k;
  // The bank carries the engines with the hull: the low side drops.
  const drop = Math.abs(b) * 9 * k;
  const pinch = 1 - Math.abs(b) * 0.12;
  for (const side of [-1, 1]) {
    const ex = side * 19.4 * k * pinch;
    const ey = 19 * k + side * drop * 0.5;
    if (f) {
      ctx.globalCompositeOperation = "lighter";
      // The outer jet works harder into a turn. Mirroring above handles left banks.
      const drive = side * Math.abs(b);
      ctx.drawImage(f, ex - (20 - 2 * drive) * k, ey, (40 - 4 * drive) * k, len * (1 - 0.22 * drive));
      ctx.globalCompositeOperation = "source-over";
    }
    actionGlow(ctx, ex, ey + k, 24 * k, "#49dcff", 0.75, 2);
  }
  if (img) actionSprite(ctx, img, 0, 0, w);
  else {
    ctx.fillStyle = "#f0a828";
    ctx.beginPath();
    ctx.moveTo(0, -44 * k);
    ctx.lineTo(95 * k, 10 * k);
    ctx.lineTo(20 * k, 22 * k);
    ctx.lineTo(-20 * k, 22 * k);
    ctx.lineTo(-95 * k, 10 * k);
    ctx.closePath();
    ctx.fill();
  }
  if (o.lit) actionGlow(ctx, 0, -34 * k, 46 * k, o.lit.colour, o.lit.a, 2);
  ctx.restore();
}

/* ================================ The field ================================ */

interface Seen {
  rock: SvRock;
  x: number;
  y: number;
  ahead: number;
}

function seenRocks(s: SvState): Seen[] {
  const z = svShipZ(s.tick);
  const out: Seen[] = [];
  const field = s.setup.rocks;
  for (let i = 0; i < field.length; i++) {
    const r = field[i]!;
    if (r.z > z + SEE) break;
    if (r.z < z - 110 || s.gone[i]) continue;
    const at = svRockAt(r, s.tick);
    out.push({ rock: r, x: at.x / P, y: at.y / P, ahead: r.z - z });
  }
  for (const e of s.extra) {
    if (e.gone || e.z < z - 110 || e.z > z + SEE) continue;
    const at = svRockAt(e, s.tick);
    out.push({ rock: e, x: at.x / P, y: at.y / P, ahead: e.z - z });
  }
  // Rocks beyond the box the ship can reach (display only), so the field runs on past the screen's edges.
  const step = 72;
  for (let k = Math.ceil((z - 110) / step); k * step <= z + SEE; k++) {
    const r = 6 + Math.floor(h01(k, 201) * 13);
    const side = h01(k, 202) < 0.5 ? -1 : 1;
    const x = side * (SV_BOX_X + SV_SHIP_R + r + 24 + h01(k, 203) * 170);
    const y = (h01(k, 204) - 0.45) * (2 * SV_BOX_Y + 200);
    out.push({ rock: { id: 100000 + k, z: k * step, kind: h01(k, 205) < 0.35 ? SV_IRON : SV_SMALL, r, x: 0, y: 0, vx: 0, vy: 0, t0: 0, orbit: 0, ph: 0, w: 0, role: -1, wave: -1 }, x, y, ahead: k * step - z });
  }
  out.sort((a, b) => b.ahead - a.ahead);
  return out;
}

/** The rock Easy's lock would take now (as the sim picks it), or null. */
function locked(s: SvState, seen: readonly Seen[]): Seen | null {
  if (!SV_LEVELS[svLevelName(s)].lock) return null;
  let best: Seen | null = null;
  let bestD = Infinity;
  for (const q of seen) {
    if (q.rock.kind === SV_IRON || q.rock.role < 0 || q.ahead <= 0 || q.ahead > svGunReach(s.rev)) continue;
    const d = Math.hypot(q.x - s.x / P, q.y - s.y / P);
    if (d <= SV_LOCK_R && d < bestD) {
      best = q;
      bestD = d;
    }
  }
  return best;
}

/** The sky over a run: the storm closes in from 45 s and the way out opens ahead of the buzzer. */
export function sv4SkyOf(s: SvState): Sv4Sky {
  const w = s.setup.waves[svWaveAt(s.setup, s.tick)];
  const storm = ramp(SV4.stormFrom - 60, SV4.stormFrom + 240, s.tick);
  return { storm, planet: 1 - ramp(SV4.stormFrom, SV4.stormFrom + 420, s.tick), dawn: 0.62 * ramp(SV4.stormFrom + 120, 3600, s.tick), grit: w?.storm ? 1 : 0 };
}

export interface Sv4Draw {
  /** The screen's pixel ratio (the cached layers are painted at it). */
  ratio: number;
  memory: Sv4Memory;
  /** The picture's foot (px): below the canvas where the scenery runs on under it. */
  foot?: number;
  /** The finish has the ship and the sky (swerve4End.renderer.ts): the field alone is drawn, `fade` of it left. */
  finish?: { fade: number; sky: Sv4Sky; noShip: boolean; t: number; /** How much of the near field is gone (the loss keeps the far one). */ near?: number };
}

export function drawSwerve4World(ctx: CanvasRenderingContext2D, s: SvState, size: CanvasSize, o: Sv4Draw): void {
  const frame = sv4Frame(size, o.foot);
  const eye = sv4Eye(s);
  const still = reducedMotion();
  const m = o.memory;
  watch(m, s);
  const z = svShipZ(s.tick);
  const at = (x: number, y: number, ahead: number) => sv4Point(eye, x, y, ahead);
  ctx.save();
  ctx.scale(frame.k, frame.k);
  ctx.translate(0, -frame.top);
  drawSky(ctx, frame, o.ratio, eye, s.tick, o.finish?.sky ?? sv4SkyOf(s), still);
  const fade = o.finish?.fade ?? 1;
  const ship = at(s.x / P, s.y / P, 0);
  const lance = s.lastLance;
  const beamA = lance && s.tick - lance.tick < 30 ? 1 - Math.pow((s.tick - lance.tick) / 30, 2) : 0;
  const seen = fade > 0.01 ? seenRocks(s) : [];
  // The field drifts on while a finish plays.
  if (o.finish) for (const q of seen) q.ahead -= o.finish.t * 16;
  const lock = o.finish ? null : locked(s, seen);
  // What the charged Lance would cut from here (swerveRev 5): the sim's own line, lit rock by rock.
  const aimed = !o.finish && s.rev >= SWERVE_REV_AUTO && s.charge >= SV_CHARGE ? svLanceLine(s) : [];
  const grit = sv4SkyOf(s).grit;
  // Everything along the track, far to near: rocks, what they broke into, shard clouds, bolts.
  const things: { ahead: number; draw: () => void }[] = [];
  for (const q of seen) {
    things.push({
      ahead: q.ahead,
      draw: () => {
        const p = at(q.x, q.y, q.ahead);
        const r = q.rock.r * p.u;
        if (p.x + r * 2 < 0 || p.x - r * 2 > SV4_W || p.y + r * 2 < frame.top || p.y - r * 2 > frame.top + frame.H) return;
        const far = clamp01((q.ahead - 260) / (SEE - 260));
        // Past the ship a rock streams by the camera and thins out of the way.
        const pass = q.ahead < 0 ? clamp01(1 + q.ahead / 75) : 1;
        const come = clamp01((SEE - q.ahead) / 120);
        const id = q.rock.id * 7 + (q.rock.vx > 0 ? 3 : 0);
        // The storm's grit hides the far field, never the next second and a half.
        const near = o.finish?.near ? 1 - o.finish.near * ramp(860, 640, q.ahead) : 1;
        const dust = grit && q.ahead > 90 * SV_V ? Math.max(0.12, 1 - (q.ahead - 90 * SV_V) / 240) : 1;
        const aim = aimed.includes(q.rock) ? (still ? 0.9 : 0.8 + 0.2 * Math.sin(s.tick * 0.2)) : 0;
        const spin = (h01(id, 81) - 0.5) * 0.03;
        let light: RockLook["light"] = null;
        if (beamA > 0 && lance) {
          const b = at(lance.x / P, lance.y / P, q.ahead);
          if (Math.hypot(b.x - p.x, b.y - p.y) < 150 + r) light = { x: b.x, y: b.y, colour: "#5fe9ff", a: 0.55 * beamA };
        }
        // A rock on the move trails its dust, so where it is heading reads without a mark.
        if ((q.rock.vx || q.rock.vy) && q.ahead > 0 && !still) {
          const v = Math.hypot(q.rock.vx, q.rock.vy);
          ctx.save();
          ctx.globalCompositeOperation = "lighter";
          ctx.lineCap = "round";
          for (let i = 0; i < 5; i++) {
            const o2 = (h01(id + i, 82) - 0.5) * r * 1.3;
            const len = r * (1.5 + h01(id + i, 83) * 1.3);
            const ux = q.rock.vx / v;
            const uy = -q.rock.vy / v;
            const haze = ctx.createLinearGradient(p.x - ux * r * 0.8, p.y - uy * r * 0.8, p.x - ux * len, p.y - uy * len);
            haze.addColorStop(0, `rgba(190,160,255,${0.22 * (1 - far) * pass})`);
            haze.addColorStop(1, "rgba(190,160,255,0)");
            ctx.strokeStyle = haze;
            ctx.lineWidth = Math.max(1, r * 0.2);
            ctx.beginPath();
            ctx.moveTo(p.x - uy * o2 - ux * r * 0.8, p.y + ux * o2 - uy * r * 0.8);
            ctx.lineTo(p.x - uy * o2 - ux * len, p.y + ux * o2 - uy * len);
            ctx.stroke();
          }
          ctx.restore();
        }
        sv4Rock(ctx, p.x, p.y, r, {
          kind: q.rock.kind, seed: id, rot: h01(id, 84) * TAU + (still ? 0 : s.tick * spin), fog: Math.pow(far, 1.2) * (aim ? 0.2 : 0.62), alpha: pass * come * dust * fade * near, light, k: frame.k, aim,
          flare: lock && lock.rock === q.rock ? 0.75 + 0.25 * Math.sin(s.tick * 0.25) : 0,
        });
      },
    });
  }
  for (const b of m.broke) {
    const ahead = b.z - z;
    const t = (s.tick - b.tick) / 60 + (o.finish?.t ?? 0);
    things.push({
      ahead,
      draw: () => {
        const p = at(b.x, b.y, ahead);
        const R = Math.min(80, b.r * p.u);
        const hold = clamp01(1.15 - t) * (ahead < 0 ? clamp01(1 + ahead / 75) : 1);
        if (b.kind === SV_BLAST) {
          const reach = Math.min(230, SV4.blastReach * p.u);
          const g = clamp01(t / 0.5);
          const fire = actionImage("swerve/fire0");
          const smoke = actionImage("swerve/burn0");
          actionGlow(ctx, p.x, p.y, reach * 1.5, "#ff6a22", 0.6 * (1 - g), 2);
          if (smoke) actionSprite(ctx, smoke, p.x, p.y, reach * (1.2 + g * 0.8), b.seed + t, 0.7 * clamp01(1.4 - t * 1.6));
          if (fire) {
            ctx.globalCompositeOperation = "lighter";
            actionSprite(ctx, fire, p.x, p.y, reach * (0.9 + Math.sqrt(g) * 1.1), b.seed, 1 - g);
            ctx.globalCompositeOperation = "source-over";
          }
          sv4Burst(ctx, p.x, p.y, reach * 0.42, "#ffc261", clamp01(t / 0.36), b.seed);
        } else if (b.kind === SV_IRON) {
          sv4Burst(ctx, p.x, p.y, Math.min(60, R), "#cfd8ff", clamp01(t / 0.3), b.seed, 16);
        } else {
          sv4Burst(ctx, p.x, p.y, Math.max(12, R * 1.25), "#38f5df", clamp01(t / 0.34), b.seed);
          shatter(ctx, b, p.x, p.y, Math.max(8, R), t, hold);
        }
      },
    });
  }
  for (const cl of s.clouds) {
    const ahead = cl.z - z;
    if (ahead > SEE || ahead < -40) continue;
    things.push({
      ahead,
      draw: () => {
        const near = Math.hypot(cl.x - s.x, cl.y - s.y) / P < 40;
        // Within reach of the ship the crystals are drawn in to it.
        const pull = near ? ramp(200, 0, ahead) : 0;
        for (let k = 0; k < cl.n * 3; k++) {
          const a = h01(cl.z + k, 7) * TAU + (still ? 0 : s.tick * 0.02 * (k % 2 ? 1 : -1));
          const d = 5 + h01(cl.z + k, 8) * 15;
          const p = at(cl.x / P + Math.cos(a) * d, cl.y / P + Math.sin(a) * d * 0.8, ahead + (h01(cl.z + k, 9) - 0.5) * 50);
          const x = mix(p.x, ship.x, pull * 0.8);
          const y = mix(p.y, ship.y, pull * 0.8);
          const h = Math.min(30, (2.1 + h01(cl.z + k, 10) * 1.7) * p.u) * (1 - pull * 0.35);
          const v = { x: x - SV4_W / 2, y: y - SV4_VP_Y };
          const l = Math.hypot(v.x, v.y) || 1;
          ctx.save();
          ctx.globalCompositeOperation = "lighter";
          ctx.strokeStyle = "rgba(70,245,225,0.32)";
          ctx.lineWidth = h * 0.24;
          ctx.lineCap = "round";
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.lineTo(x - (v.x / l) * h * 1.6, y - (v.y / l) * h * 1.6);
          ctx.stroke();
          ctx.restore();
          sv4Gem(ctx, k + cl.n, x, y, h, h01(cl.z + k, 12) * TAU + (still ? 0 : s.tick * 0.04 * (k % 2 ? 1 : -1)), ahead < 0 ? clamp01(1 + ahead / 40) : 1);
        }
      },
    });
  }
  for (const b of s.bolts) {
    const ahead = b.z - z;
    things.push({
      ahead,
      draw: () => {
        const a = at(b.x / P, b.y / P, ahead);
        const t = at(b.x / P, b.y / P, Math.max(0, ahead - 64));
        bolt(ctx, a.x, a.y, t.x, t.y, clamp(a.u * 1.1, 1.6, 8));
      },
    });
  }
  things.sort((a, b) => b.ahead - a.ahead);
  let i = 0;
  for (; i < things.length && things[i]!.ahead >= 0; i++) things[i]!.draw();
  if (!o.finish?.noShip) {
    const nose = { x: ship.x, y: ship.y - 42 };
    if (beamA > 0 && lance) {
      const end = at(lance.x / P, lance.y / P, Math.max(20, lance.z1 - z));
      sv4Lance(ctx, nose.x, nose.y, end.x, end.y, 6.8, 2, beamA, s.tick * 0.7);
      sv4Burst(ctx, end.x, end.y, 26, "#7df3ff", (s.tick - lance.tick) / 30, lance.tick);
    }
    // A shot leaves the nose with a flash.
    const shot = s.bolts.find((b) => z - b.z0 < 40);
    if (shot) actionGlow(ctx, nose.x, nose.y, 26, "#ffb84a", 0.8, 2);
    sv4Ship(ctx, ship.x, ship.y, { bank: m.bank, thrust: 1.45 + (still ? 0 : 0.12 * Math.sin(s.tick * 0.9)), ...(beamA > 0 ? { lit: { colour: "#5fdcff", a: 0.8 * beamA } } : {}) });
    // The Lance is ready with rocks in line: its light runs out to the last one it would cut, over what flies in between, and
    // brightens with the cut (four or more is a full one).
    if (aimed.length && beamA <= 0) {
      const lit = aimed.map((r) => {
        const q = svRockAt(r, s.tick);
        const p = at(q.x / P, q.y / P, r.z - z);
        return { ...p, r: r.r * p.u };
      });
      const end = lit[lit.length - 1]!;
      const full = Math.min(1, aimed.length / (SV5.cutPays.length - 1));
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      for (const [w0, w1, c] of [[7, 2.4, `rgba(53,224,255,${0.34 * full})`], [1.8, 0.9, `rgba(217,251,255,${0.8 * full})`]] as const) {
        ctx.fillStyle = c;
        ctx.beginPath();
        ctx.moveTo(nose.x - w0 / 2, nose.y);
        ctx.lineTo(end.x - w1 / 2, end.y);
        ctx.lineTo(end.x + w1 / 2, end.y);
        ctx.lineTo(nose.x + w0 / 2, nose.y);
        ctx.fill();
      }
      ctx.restore();
      for (const p of lit) actionGlow(ctx, p.x, p.y, Math.max(9, p.r * 1.2), "#7df3ff", 0.35 + 0.3 * full, 1.5);
    }
    // The Lance is ready: its light gathers at the nose.
    if (s.charge >= SV_CHARGE && beamA <= 0) actionGlow(ctx, nose.x, nose.y, 20 + (still ? 0 : 5 * Math.sin(s.tick * 0.2)), "#7df3ff", 0.95, 2);
    drawContact(ctx, s, ship, at, z);
  }
  for (; i < things.length; i++) things[i]!.draw();
  vignette(ctx, frame, 0.42);
  ctx.restore();
}

/** The hull's own events: the charge a near miss pulls across, a shield breaking. */
function drawContact(ctx: CanvasRenderingContext2D, s: SvState, ship: { x: number; y: number }, at: (x: number, y: number, ahead: number) => { x: number; y: number; u: number }, z: number): void {
  const near = s.lastNear;
  if (near && s.tick - near.tick < 24) {
    const t = (s.tick - near.tick) / 24;
    const p = at(near.x / P, near.y / P, Math.max(-60, near.z - z));
    const dx = ship.x - p.x;
    const dy = ship.y - p.y;
    const l = Math.hypot(dx, dy) || 1;
    const r = Math.min(near.r * p.u, l * 0.75);
    const side = p.x > ship.x ? 1 : -1;
    const from = { x: p.x + (dx / l) * r * 0.96, y: p.y + (dy / l) * r * 0.96 };
    const to = { x: ship.x + side * 90, y: ship.y + 12 };
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.lineJoin = "round";
    const flick = Math.floor(s.tick / 3);
    for (let k = 0; k < 3; k++) arc(ctx, from.x, from.y + (k - 1) * 12, to.x, to.y, near.tick + flick * 13 + k * 31, 1.4 - k * 0.3, 10, 1 - t);
    arc(ctx, to.x, to.y, ship.x + side * 28, ship.y - 8, near.tick + flick * 7, 0.7, 4, 1 - t);
    ctx.restore();
    actionGlow(ctx, to.x, to.y, 26, "#6fe9ff", 0.85 * (1 - t), 2);
    actionGlow(ctx, from.x, from.y, 26, "#6fe9ff", 0.7 * (1 - t), 2);
  }
  const hit = s.lastHit;
  if (hit && s.tick - hit.tick < 40) {
    const t = (s.tick - hit.tick) / 40;
    // The shield takes it: its three arcs of light flare round the hull and break off outward.
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.lineCap = "round";
    // The shield catches the rock on the side it actually struck. A
    // white-hot patch splits and runs round the existing shield arcs.
    const p = at(hit.x / P, hit.y / P, 0);
    if (!arcadeReducedEffects() && t < 0.55) {
      const angle = Math.atan2((p.y - ship.y - 4) / 46, (p.x - ship.x) / 110);
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = `rgba(229,255,255,${1 - t / 0.55})`;
      for (const side of [-1, 1]) {
        const a = angle + side * t * 3;
        ctx.beginPath();
        ctx.ellipse(ship.x, ship.y + 4, 110, 46, 0, a - 0.16, a + 0.16);
        ctx.stroke();
      }
    }
    const grow = 1 + t * 0.35;
    for (let k = 0; k < 3; k++) {
      const a0 = Math.PI * (0.5 + (k - 1) * 0.62) - 0.27 * Math.PI + t * 0.5 * (k - 1);
      for (const [lw, al] of [[7, 0.16], [3, 0.35], [1.1, 1]] as const) {
        ctx.strokeStyle = `rgba(150,244,255,${al * (1 - t)})`;
        ctx.lineWidth = lw;
        ctx.beginPath();
        ctx.ellipse(ship.x, ship.y + 4, 110 * grow, 46 * grow, 0, a0, a0 + 0.54 * Math.PI);
        ctx.stroke();
      }
    }
    ctx.restore();
    const mx = mix(ship.x, p.x, 0.5);
    const my = mix(ship.y, p.y, 0.5);
    sv4Burst(ctx, mx, my, 44, "#ff8a4a", clamp01(t * 1.7), hit.tick, 26);
    for (let k = 0; k < 7; k++) {
      const a = h01(hit.tick + k, 91) * TAU;
      const d = 24 + t * (90 + h01(hit.tick + k, 92) * 90);
      sv4Rock(ctx, mx + Math.cos(a) * d, my + Math.sin(a) * d, 3 + h01(hit.tick + k, 93) * 5, { kind: SV_IRON, seed: k, rot: a + t * 6, alpha: 1 - t, k: 1 });
    }
  }
}

/** The dark round the edges, kept at the canvas's own size: laid over everything, one px to one is several times quicker. */
export function vignette(ctx: CanvasRenderingContext2D, frame: Sv4Frame, a: number): void {
  const q = Math.min(3, Math.max(0.1, ctx.getTransform().a || 1));
  const key = `edges:${Math.round(frame.H * q)}:${Math.round(frame.top)}@${q.toFixed(3)}`;
  let canvas = layers.get(key);
  if (!canvas) {
    const made = actionCanvas(SV4_W * q, frame.H * q);
    if (!made) return;
    const g = made.ctx;
    g.setTransform(q, 0, 0, q, 0, -frame.top * q);
    const gr = g.createRadialGradient(SV4_W / 2, SV4_H * 0.45, 230, SV4_W / 2, SV4_H * 0.45, 560);
    gr.addColorStop(0, "rgba(4,0,20,0)");
    gr.addColorStop(1, "rgba(4,0,20,1)");
    g.fillStyle = gr;
    g.fillRect(0, frame.top, SV4_W, frame.H + 1);
    canvas = keepLayer(key, made.canvas);
  }
  ctx.globalAlpha = a;
  ctx.drawImage(canvas, 0, frame.top, canvas.width / q, canvas.height / q);
  ctx.globalAlpha = 1;
}

/* ================================ The shields and the controls ================================ */

/** Three small shields under the header, top left: lit for each one left, a dark shell for one lost. */
export function drawSwerve4Shields(ctx: CanvasRenderingContext2D, left: number, lostAt: number): void {
  for (let i = 0; i < SV_SHIELDS; i++) {
    const on = i < left;
    ctx.save();
    ctx.translate(12 + i * 22, 11);
    if (on || (i === left && lostAt < 1)) actionGlow(ctx, 8.5, 10, 17, on ? "#3cdcff" : "#ff5a6e", on ? 0.4 : 0.8 * (1 - lostAt), 2);
    ctx.beginPath();
    ctx.moveTo(8.5, 1.2);
    ctx.lineTo(15.3, 3.6);
    ctx.lineTo(15.3, 9.2);
    ctx.bezierCurveTo(15.3, 13.6, 12.5, 16.8, 8.5, 18.6);
    ctx.bezierCurveTo(4.5, 16.8, 1.7, 13.6, 1.7, 9.2);
    ctx.lineTo(1.7, 3.6);
    ctx.closePath();
    if (on) {
      const g = ctx.createLinearGradient(0, 0, 17, 20);
      g.addColorStop(0, "#e6fdff");
      g.addColorStop(0.45, "#5be4ff");
      g.addColorStop(1, "#1789d8");
      ctx.fillStyle = g;
    } else ctx.fillStyle = "rgba(10,8,40,0.55)";
    ctx.fill();
    ctx.strokeStyle = on ? "#d9fbff" : "rgba(150,190,255,0.45)";
    ctx.lineWidth = 1.1;
    ctx.stroke();
    if (on) {
      ctx.fillStyle = "rgba(255,255,255,0.28)";
      ctx.beginPath();
      ctx.moveTo(8.5, 3.4);
      ctx.lineTo(8.5, 16.3);
      ctx.bezierCurveTo(5.6, 14.7, 3.7, 12.3, 3.7, 9.1);
      ctx.lineTo(3.7, 5.1);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }
}

/** Fire and the Lance: glass discs with their own pictures; the Lance's ring is its charge, one part a near miss. swerveRev 5 has the Lance alone. */
export function drawSwerve4Controls(ctx: CanvasRenderingContext2D, size: CanvasSize, charge: number, fireHeld: boolean, tick: number, alone = false): void {
  const full = charge >= SV_CHARGE;
  const disc = (at: { right: number; bottom: number }, lance: boolean, pressed: boolean, scale = 1) => {
    const x = size.width - at.right;
    const y = size.height - at.bottom;
    ctx.save();
    ctx.translate(x, y);
    if (scale !== 1) ctx.scale(scale, scale);
    if (pressed) ctx.scale(0.94, 0.94);
    const colour = lance ? "#35e0ff" : "#ff5a6e";
    actionGlow(ctx, 0, 0, 34, colour, lance ? (full ? 0.75 : 0.2) : pressed ? 0.7 : 0.35, 2);
    const g = ctx.createRadialGradient(-7, -11, 0, -7, -11, 38);
    g.addColorStop(0, "rgba(255,255,255,0.36)");
    g.addColorStop(0.42, "rgba(96,80,150,0.42)");
    g.addColorStop(1, "rgba(14,8,44,0.62)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, 22, 0, TAU);
    ctx.fill();
    ctx.lineCap = "round";
    if (lance) {
      for (let i = 0; i < SV_CHARGE; i++) {
        const a0 = -Math.PI / 2 + (i * TAU) / SV_CHARGE + 0.16;
        ctx.strokeStyle = i < charge ? "#4df0ff" : "rgba(160,190,255,0.28)";
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.arc(0, 0, 20.5, a0, a0 + TAU / SV_CHARGE - 0.34);
        ctx.stroke();
      }
      ctx.globalAlpha = full ? 1 : 0.78;
      ctx.fillStyle = full && Math.sin(tick * 0.2) > 0 && !reducedMotion() ? "#ffffff" : "#e8fdff";
      ctx.beginPath();
      ctx.moveTo(0, -15.5);
      ctx.lineTo(3.1, 2);
      ctx.lineTo(0, 15.5);
      ctx.lineTo(-3.1, 2);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = colour;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(-7.6, -5.5);
      ctx.lineTo(-7.6, 5.5);
      ctx.moveTo(7.6, -5.5);
      ctx.lineTo(7.6, 5.5);
      ctx.stroke();
    } else {
      ctx.strokeStyle = colour;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 20.7, 0, TAU);
      ctx.stroke();
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.moveTo(0, -13);
      ctx.bezierCurveTo(3.2, -10, 4.4, -6.6, 4.4, -2.6);
      ctx.lineTo(4.4, 2);
      ctx.lineTo(-4.4, 2);
      ctx.lineTo(-4.4, -2.6);
      ctx.bezierCurveTo(-4.4, -6.6, -3.2, -10, 0, -13);
      ctx.fill();
      ctx.fillStyle = "#ffd0d6";
      ctx.fillRect(-4.4, 4.4, 8.8, 2.4);
      ctx.strokeStyle = colour;
      ctx.beginPath();
      ctx.moveTo(-3, 9);
      ctx.lineTo(-3, 13);
      ctx.moveTo(0, 9);
      ctx.lineTo(0, 14.6);
      ctx.moveTo(3, 9);
      ctx.lineTo(3, 13);
      ctx.stroke();
    }
    ctx.restore();
  };
  if (alone) {
    disc(SV5_LANCE_AT, true, false, SV5_DISC / SV4_DISC);
    return;
  }
  disc(SV4_FIRE_AT, false, fireHeld);
  disc(SV4_LANCE_AT, true, false);
}

/**
 * The run's picture on the answer reveal: open space after the field. Out with a shield left, the pale sun is ahead of her;
 * with the shields gone, the pieces drift under the planet. The run's own figures are drawn over it by the caller.
 */
export function drawSwerve4Reveal(ctx: CanvasRenderingContext2D, s: SvState, size: CanvasSize, ratio: number): void {
  const frame: Sv4Frame = { k: size.width / SV4_W, W: SV4_W, H: (size.height * SV4_W) / size.width, top: 60 };
  const win = s.ended === 1;
  ctx.save();
  ctx.scale(frame.k, frame.k);
  ctx.translate(0, -frame.top);
  drawSky(ctx, frame, ratio, { x: 0, y: 0 }, s.tick, { storm: win ? 0.25 : 0.4, dawn: win ? 0.9 : 0, planet: win ? 0 : 1, grit: 0 }, true, { x: 250, y: 190, w: 300 });
  const seed = (s.setup.rocks.length * 131 + (s.setup.rocks[0]?.x ?? 0)) >>> 0;
  for (let i = 0; i < 7; i++) {
    const far = h01(seed + i, 3);
    const a = (i / 7) * TAU + h01(seed + i, 5);
    sv4Rock(ctx, SV4_W / 2 + Math.cos(a) * (110 + far * 110), 330 + Math.sin(a) * (70 + far * 60) - 40, 9 + (1 - far) * 20, { kind: i % 3 === 0 ? SV_IRON : i % 5 === 1 ? SV_BLAST : SV_BIG, seed: i, rot: a * 3, fog: far * 0.45, k: frame.k });
  }
  if (win) sv4Ship(ctx, SV4_W / 2, 480, { bank: 0, thrust: 2, scale: 1.15, lit: { colour: "#ffe0a0", a: 0.5 } });
  else {
    const piece = (name: ActionArtName, x: number, y: number, w: number, rot: number) => {
      const img = actionImage(name);
      if (img) actionSprite(ctx, img, x, y, w, rot);
    };
    piece("swerve/wing-l", 78, 520, 124, -1.4);
    piece("swerve/wing-r", 318, 536, 120, 0.5);
    piece("swerve/core", 200, 476, 124, 0.9);
    actionGlow(ctx, 170, 440, 60, "#ff8a35", 0.5, 2);
  }
  vignette(ctx, frame, 0.42);
  ctx.restore();
}
