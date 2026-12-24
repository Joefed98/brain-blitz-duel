/**
 * Puck Rush's drawing (display only; never writes the sim). The signed round-3 look (#752): an arena air-hockey table
 * seen low from behind your end, drawn through the one camera (puckrushView.ts) the 3D view uses, so the 2D renderer
 * (the fallback: reduced motion, Battery saver, no WebGL) and the 3D view show the same table in the same place, and
 * every touch maps back through the same numbers.
 *
 * Two layers: the world (arena, table, keeper, puck, mallet, goal light; drawn here in 2D, or by the 3D view) and the
 * overlay (the keeper's reach ring, the open lip, the aim and the keeper's read, the trail, the touch ring, the pills,
 * the words and the finish), drawn over either.
 */
import type { ArcadeGame, ArcadeInputEvent, CanvasSize } from "./engine";
import { deviceLayer } from "./cache.renderer";
import { arcadeFx, type ArcadeFxSpec } from "./arcadeFx.renderer";
import { drawFinishPlaque, finishPlaqueAge, finishPlaqueLive } from "./finishPlaque.renderer";
import { reducedMotion } from "./art.renderer";
import {
  prMouth, PR_HL, PR_HW, PR_RUN_TICKS, PR_KY, PR_LEVELS, PR_LIVE, PR_OUT_GOAL, PR_OUT_MISS, PR_OUT_SAVE, PR_PILLAR_R, PR_PR, PR_READY, PR_SERVE, PR_U,
  PR_SERVE_TICKS, PUCKRUSH_REV_STICK, prBarX, prCanShoot, prDealOf, prLevelAt, prPath, prStep, prTarget, puckRushGameFor, puckRushScore, type PrShot, type PrState,
} from "./puckrush";
import { prAt, prAtSim, prCamera, prRing, prScaleAt, prTableAt, PR_STICK_AHEAD } from "./puckrushView";
import type { CameraMatrices } from "@/lib/three/projection";
import type { PrSummary } from "./puckrushSummary";

/* ================================ Look ================================ */

export const PR_BG = "#05070D";
export { railColour as prRailColour };
const FONT = "'Archivo', system-ui, sans-serif";
const GOLD = "#FFD98A";
const GOLD_HOT = "#FFE9B8";
const CYAN = "#5EE6FF";
const RED = "#FF5A6E";
const GREEN = "#8BF0A8";
const INK = "#F3F1EC";

/** The table in table units (the mockup's TABLE). */
export const PR_TABLE = { hw: 1, hl: 1.8, rail: 0.12, railH: 0.075, puckH: 0.032, malletR: 0.15, malletH: 0.06, keeperH: 0.075 } as const;
const LEVEL_LABEL = ["Easy", "Normal", "Hard", "Expert"] as const;

/** The stage's live drag (display and touch mapping): set by the stage, read by the overlay. */
export interface PrView {
  /** The canvas size last drawn (CSS px), so the stage maps touches through the same camera. */
  size: CanvasSize;
  /** Where the drag began and where the finger is now (screen px), or null. */
  drag: { x0: number; y0: number; x: number; y: number } | null;
  /** The shot the drag would make now (and its spin from the finger's sideways speed). */
  aim: PrShot | null;
  /** Display memory: the puck's recent places (trail), keyed by tick. */
  trail: { t: number; x: number; y: number }[];
}

export function prNewView(): PrView {
  return { size: { width: 390, height: 730 }, drag: null, aim: null, trail: [] };
}

/** The reveal's camera (higher and further back, the whole table in view; the mockup's reveal shot) while drawing a reveal. */
let revealCam = false;
export function withPrRevealCamera<T>(draw: () => T): T {
  const was = revealCam;
  revealCam = true;
  try {
    return draw();
  } finally {
    revealCam = was;
  }
}
const viewCam = (W: number, H: number, rev: number) => prCamera(W, H, revealCam ? "reveal" : rev >= PUCKRUSH_REV_STICK ? "stick" : "play");
/** The bar's clock as it is drawn: the sim's while a puck is in play; on puckRev 3 it glides on through the show, and into
 *  its start as the next puck comes down. */
export function prBarClock(s: PrState): number {
  if (s.phase === PR_LIVE || s.phase === PR_READY) return s.tick - s.readyTick;
  if (s.rev < PUCKRUSH_REV_STICK) return 0;
  return s.phase === PR_SERVE ? Math.min(0, s.tick - s.phaseTick - PR_SERVE_TICKS) : s.tick - s.readyTick;
}
/** How high the puck is off the table (table units): puckRev 3 drops each serve onto its spot. */
export function prPuckLift(s: PrState): number {
  if (s.rev < PUCKRUSH_REV_STICK || s.phase !== PR_SERVE) return 0;
  const k = Math.min(1, (s.tick - s.phaseTick) / PR_SERVE_TICKS);
  return 0.5 * (1 - k * k);
}

/** The live stage's view (display only), so the 3D view's overlay shows the same drag as the 2D renderer. */
let liveView: PrView | null = null;
export function prSetLiveView(view: PrView | null): void {
  liveView = view;
}
export function prLiveView(): PrView | null {
  return liveView;
}

/** Where the rails, goal and finishes glow: green in play, gold on a goal and the win, red on the loss. */
function railColour(s: PrState): string {
  if (s.ended === 1) return GOLD;
  if (s.ended === 2) return RED;
  if (s.out === PR_OUT_GOAL && s.tick - s.outTick < 50) return GOLD;
  return GREEN;
}

const tu = (v: number) => v / PR_U;

function poly(ctx: CanvasRenderingContext2D, pts: readonly { x: number; y: number }[]): void {
  ctx.beginPath();
  pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
  ctx.closePath();
}

function line(ctx: CanvasRenderingContext2D, pts: readonly { x: number; y: number }[]): void {
  ctx.beginPath();
  pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
}

/** A seeded scatter (display only): the crowd's lights. */
function scatter(n: number, seed: number): { x: number; y: number; c: number }[] {
  let h = seed >>> 0;
  const r = () => {
    h = (Math.imul(h ^ (h >>> 15), 0x2c1b3c6d) + 0x9e3779b9) >>> 0;
    return (h & 0xffff) / 0x10000;
  };
  return Array.from({ length: n }, () => ({ x: r(), y: r(), c: r() }));
}
const CROWD = scatter(140, 0x50524b);

/* ================================ The world (2D) ================================ */

/** The arena behind the table (stands, crowd lights, floodlights, light shafts): the 2D world's and the 3D view's backdrop. */
export function drawArena(ctx: CanvasRenderingContext2D, cam: CameraMatrices, s: PrState, W: number, H: number): void {
  const far = prAt(cam, 0, PR_TABLE.hl + PR_TABLE.rail, 0);
  const horizon = Math.max(H * 0.12, far.y - H * 0.06);
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, "#04060C");
  bg.addColorStop(0.45, "#0A0F1E");
  bg.addColorStop(1, "#05070D");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);
  // Stands: three dark tiers with crowd lights, a row of floodlights along the top.
  const dim = s.ended === 2 ? 0.5 : 1;
  for (let tier = 0; tier < 3; tier++) {
    const y0 = (horizon * tier) / 3;
    ctx.fillStyle = tier % 2 ? "#0C1222" : "#090D19";
    ctx.fillRect(0, y0, W, horizon / 3);
  }
  for (const p of CROWD) {
    const y = p.y * horizon * 0.95 + 4;
    const a = (0.35 + 0.5 * p.c) * dim;
    ctx.fillStyle = p.c > 0.8 ? `rgba(255,214,160,${a})` : p.c > 0.5 ? `rgba(200,220,255,${a})` : `rgba(240,240,255,${a * 0.7})`;
    ctx.beginPath();
    ctx.arc(p.x * W, y, 1.2 + p.c * 1.1, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = `rgba(255,248,230,${0.85 * dim})`;
  for (let i = 0; i < 9; i++) ctx.fillRect(W * (0.06 + i * 0.11), 6, 14, 3);
  // Two light shafts falling onto the far end (gold on a win).
  const shaft = s.ended === 1 ? "255,217,138" : "210,225,255";
  for (const side of [-1, 1]) {
    const top = W / 2 + side * W * 0.42;
    const foot = prAt(cam, side * 0.55, PR_TABLE.hl - 0.4, 0);
    const g = ctx.createLinearGradient(0, 0, 0, foot.y);
    g.addColorStop(0, `rgba(${shaft},${s.ended === 1 ? 0.28 : 0.12 * dim})`);
    g.addColorStop(1, `rgba(${shaft},0)`);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(top - W * 0.08, 0);
    ctx.lineTo(top + W * 0.08, 0);
    ctx.lineTo(foot.x + W * 0.16, foot.y);
    ctx.lineTo(foot.x - W * 0.16, foot.y);
    ctx.closePath();
    ctx.fill();
  }
}

function drawTable(ctx: CanvasRenderingContext2D, cam: CameraMatrices, s: PrState, W: number, H: number): void {
  const { hw, hl, rail, railH } = PR_TABLE;
  const level = prDealOf(s).rules;
  const glow = railColour(s);
  // The body under the rails and its apron glow on the floor.
  const body = [prAt(cam, -hw - rail, -hl - rail, railH), prAt(cam, hw + rail, -hl - rail, railH), prAt(cam, hw + rail, hl + rail, railH), prAt(cam, -hw - rail, hl + rail, railH)];
  ctx.save();
  ctx.shadowColor = glow;
  ctx.shadowBlur = 26;
  ctx.fillStyle = "#0B0F1A";
  poly(ctx, body);
  ctx.fill();
  ctx.restore();
  // The surface: deep blue clear coat, lighter under the lamps.
  const surf = [prAt(cam, -hw, -hl), prAt(cam, hw, -hl), prAt(cam, hw, hl), prAt(cam, -hw, hl)];
  const top = surf[2]!.y;
  const g = ctx.createLinearGradient(0, top, 0, H);
  g.addColorStop(0, s.ended === 2 ? "#123A6E" : "#1E62AC");
  g.addColorStop(0.55, s.ended === 2 ? "#0F3263" : "#1A57A0");
  g.addColorStop(1, s.ended === 2 ? "#0B2A55" : "#144A8C");
  ctx.fillStyle = g;
  poly(ctx, surf);
  ctx.fill();
  ctx.save();
  poly(ctx, surf);
  ctx.clip();
  // Air holes: a grid of small dark dots.
  ctx.fillStyle = "rgba(4,14,34,0.55)";
  for (let ty = -hl + 0.08; ty < hl; ty += 0.12) {
    const sc = prScaleAt(cam, 0, ty);
    const r = Math.max(0.6, Math.min(2.2, sc * 0.008));
    for (let tx = -hw + 0.06; tx < hw; tx += 0.12) {
      const p = prAt(cam, tx, ty);
      ctx.fillRect(p.x - r, p.y - r, r * 2, r * 2);
    }
  }
  // The two strip lights' reflections: long soft streaks down the table.
  for (const x of [-0.42, 0.42]) {
    const a = prAt(cam, x - 0.05, -hl);
    const b = prAt(cam, x + 0.05, -hl);
    const c = prAt(cam, x + 0.03, -0.3);
    const d = prAt(cam, x - 0.03, -0.3);
    const rg = ctx.createLinearGradient(0, H, 0, c.y);
    rg.addColorStop(0, "rgba(255,255,255,0.55)");
    rg.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = rg;
    poly(ctx, [a, b, c, d]);
    ctx.fill();
  }
  // Markings: the centre line, the centre circle and your end's arc (pale), the keeper's track.
  ctx.strokeStyle = "rgba(205,220,240,0.55)";
  ctx.lineWidth = 2;
  line(ctx, prRing(cam, 0, 0, 0.42, 0, 48));
  ctx.stroke();
  line(ctx, Array.from({ length: 25 }, (_, i) => prAt(cam, 0.55 * Math.cos(Math.PI * (i / 24)), -hl + 0.55 * Math.sin(Math.PI * (i / 24)))));
  ctx.stroke();
  ctx.strokeStyle = s.ended === 1 ? "rgba(255,217,138,0.8)" : "rgba(139,240,168,0.7)";
  line(ctx, [prAt(cam, -hw, 0), prAt(cam, hw, 0)]);
  ctx.stroke();
  ctx.strokeStyle = "rgba(205,220,240,0.35)";
  ctx.lineWidth = 1;
  line(ctx, [prAt(cam, -tu(level.reach) - 0.3, tu(PR_KY)), prAt(cam, tu(level.reach) + 0.3, tu(PR_KY))]);
  ctx.stroke();
  ctx.restore();
  // The goal: a dark mouth in the back rail (its gap the sim's scoring line, prMouth), the net behind and the beacon.
  const gh = tu(prMouth(level));
  const lamp = s.ended === 1 || (s.out === PR_OUT_GOAL && s.tick - s.outTick < 50) ? GOLD : s.ended === 2 ? RED : "#3A4560";
  const m0 = prAt(cam, -gh, hl);
  const m1 = prAt(cam, gh, hl);
  const n0 = prAt(cam, -gh, hl + 0.16, 0.1);
  const n1 = prAt(cam, gh, hl + 0.16, 0.1);
  ctx.fillStyle = lamp === GOLD ? "rgba(255,217,138,0.35)" : "#070A12";
  poly(ctx, [m0, m1, n1, n0]);
  ctx.fill();
  ctx.strokeStyle = "rgba(220,230,245,0.35)";
  ctx.lineWidth = 1;
  for (let i = 0; i <= 8; i++) {
    const tx = -gh + (2 * gh * i) / 8;
    line(ctx, [prAt(cam, tx, hl), prAt(cam, tx, hl + 0.16, 0.1)]);
    ctx.stroke();
  }
  const beacon = prAt(cam, 0, hl + 0.3, 0.32);
  const br = Math.max(5, prScaleAt(cam, 0, hl + 0.3) * 0.07);
  ctx.save();
  ctx.shadowColor = lamp;
  ctx.shadowBlur = lamp === "#3A4560" ? 0 : 30;
  ctx.fillStyle = lamp === "#3A4560" ? "#C9D2E3" : lamp;
  ctx.beginPath();
  ctx.ellipse(beacon.x, beacon.y, br, br * 0.85, 0, Math.PI, 0);
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = "#1A2030";
  ctx.fillRect(beacon.x - br * 0.35, beacon.y, br * 0.7, prAt(cam, 0, hl + 0.3, 0).y - beacon.y);
  // Rails: dark metal with the neon strip on the inner edge.
  const railPts = (inset: number, h: number) => [prAt(cam, -hw - inset, -hl - inset, h), prAt(cam, -hw - inset, hl + inset, h), prAt(cam, hw + inset, hl + inset, h), prAt(cam, hw + inset, -hl - inset, h)];
  ctx.strokeStyle = "#1B2233";
  ctx.lineWidth = Math.max(3, prScaleAt(cam, 0, 0) * rail * 0.5);
  line(ctx, railPts(rail / 2, railH));
  ctx.stroke();
  ctx.save();
  ctx.shadowColor = glow;
  ctx.shadowBlur = 12;
  ctx.strokeStyle = glow;
  ctx.lineWidth = 2.5;
  // The back rail's neon breaks at the goal mouth.
  const inner = (h: number) => [prAt(cam, -gh, hl, h), prAt(cam, -hw, hl, h), prAt(cam, -hw, -hl, h), prAt(cam, hw, -hl, h), prAt(cam, hw, hl, h), prAt(cam, gh, hl, h)];
  line(ctx, inner(railH * 0.6));
  ctx.stroke();
  ctx.restore();
}

function cylinder(ctx: CanvasRenderingContext2D, cam: CameraMatrices, tx: number, ty: number, r: number, h: number, side: string, top: string, rim?: string, lift = 0): void {
  const bottom = prRing(cam, tx, ty, r, lift, 32);
  const lid = prRing(cam, tx, ty, r, h + lift, 32);
  // The side: the band between the two ellipses' outermost points (an upright cylinder seen from above and behind).
  ctx.fillStyle = side;
  poly(ctx, bottom);
  ctx.fill();
  const lb = bottom.reduce((a, b) => (b.x < a.x ? b : a));
  const rb = bottom.reduce((a, b) => (b.x > a.x ? b : a));
  const lt = lid.reduce((a, b) => (b.x < a.x ? b : a));
  const rt = lid.reduce((a, b) => (b.x > a.x ? b : a));
  ctx.beginPath();
  ctx.moveTo(lb.x, lb.y);
  ctx.lineTo(lt.x, lt.y);
  ctx.lineTo(rt.x, rt.y);
  ctx.lineTo(rb.x, rb.y);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = top;
  poly(ctx, lid);
  ctx.fill();
  if (rim) {
    ctx.strokeStyle = rim;
    ctx.lineWidth = 1.5;
    poly(ctx, lid);
    ctx.stroke();
  }
}

function shadow(ctx: CanvasRenderingContext2D, cam: CameraMatrices, tx: number, ty: number, r: number): void {
  ctx.fillStyle = "rgba(0,8,24,0.45)";
  poly(ctx, prRing(cam, tx + 0.02, ty - 0.02, r * 1.12, 0, 24));
  ctx.fill();
}

/** The mallet's place (display only): resting near you, drawn back behind the puck while aiming, following through. */
export function prMalletAt(s: PrState, view: PrView | null): { tx: number; ty: number } {
  // puckRev 3: the stick is the sim's own.
  if (s.rev >= PUCKRUSH_REV_STICK) return { tx: tu(s.mx ?? 0), ty: tu(s.my ?? 0) };
  // At rest: straight below the puck (the mockup's start), on your end's arc.
  // (kept within ±0.2 of the centre line: the near end is so close to the camera that wider sits off a 375 px screen)
  const rest = { tx: Math.max(-0.2, Math.min(0.2, tu(s.x))), ty: Math.min(-1.28, tu(s.y) - 0.42) };
  if (view?.drag && view.aim && (s.phase === PR_READY || s.phase === PR_LIVE)) {
    const a = Math.hypot(view.aim.a, view.aim.b) || 1;
    const pull = PR_TABLE.malletR + tu(PR_PR) + 0.05;
    return { tx: tu(s.x) - (view.aim.a / a) * pull, ty: tu(s.y) - (view.aim.b / a) * pull };
  }
  const last = s.log[s.log.length - 1];
  const since = s.tick - (s.log.length ? s.phaseTick : 0);
  if (last && s.phase !== PR_SERVE && since < 24) {
    const k = since / 24;
    const fx = tu(last.x) - 0.05;
    const fy = tu(last.y) - 0.26;
    return { tx: fx + (rest.tx - fx) * k, ty: fy + (rest.ty - fy) * k };
  }
  return rest;
}

function drawPieces(ctx: CanvasRenderingContext2D, cam: CameraMatrices, s: PrState, view: PrView | null): void {
  const deal = prDealOf(s);
  const level = deal.rules;
  // Pillars and the sliding bar.
  for (const [px, py] of level.pillars) {
    shadow(ctx, cam, tu(px), tu(py), tu(PR_PILLAR_R));
    cylinder(ctx, cam, tu(px), tu(py), tu(PR_PILLAR_R), 0.14, "#2A3550", "#5D6B8C", CYAN);
  }
  if (level.bar) {
    const t = prBarClock(s);
    const bx = tu(prBarX(deal, t));
    const by = tu(level.bar.y);
    const hw = tu(level.bar.half);
    const ht = 0.03;
    const box = [prAt(cam, bx - hw, by - ht, 0.06), prAt(cam, bx + hw, by - ht, 0.06), prAt(cam, bx + hw, by + ht, 0.06), prAt(cam, bx - hw, by + ht, 0.06)];
    const foot = [prAt(cam, bx - hw, by - ht), prAt(cam, bx + hw, by - ht), box[1]!, box[0]!];
    ctx.fillStyle = "#1E2840";
    poly(ctx, foot);
    ctx.fill();
    ctx.fillStyle = "#4A5A80";
    poly(ctx, box);
    ctx.fill();
    ctx.strokeStyle = CYAN;
    ctx.lineWidth = 1.5;
    line(ctx, [box[0]!, box[1]!]);
    ctx.stroke();
  }
  // The keeper: gunmetal with a cyan rim light and a lit eye (red once beaten on the loss… gold confetti on the win).
  const kx = tu(s.kx);
  const ky = tu(PR_KY);
  const kr = tu(level.keeperR);
  shadow(ctx, cam, kx, ky, kr);
  cylinder(ctx, cam, kx, ky, kr, PR_TABLE.keeperH * 0.45, "#3A4256", "#4C566E", CYAN);
  cylinder(ctx, cam, kx, ky, kr * 0.55, PR_TABLE.keeperH, "#262C3A", "#8A96B0");
  const eye = prAt(cam, kx, ky - kr * 0.3, PR_TABLE.keeperH * 1.3);
  const beaten = s.ended === 1 || (s.out === PR_OUT_GOAL && s.tick - s.outTick < 50);
  ctx.save();
  ctx.fillStyle = beaten ? RED : CYAN;
  ctx.shadowColor = ctx.fillStyle;
  ctx.shadowBlur = 10;
  ctx.beginPath();
  ctx.arc(eye.x, eye.y, Math.max(2, prScaleAt(cam, kx, ky) * 0.025), 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // puckRev 3: whichever of the stick and the puck is further up the table is drawn first.
  if (s.rev >= PUCKRUSH_REV_STICK && s.my! > s.y) {
    drawMallet(ctx, cam, s, view);
    drawPuck(ctx, cam, s);
  } else {
    drawPuck(ctx, cam, s);
    drawMallet(ctx, cam, s, view);
  }
}

function drawPuck(ctx: CanvasRenderingContext2D, cam: CameraMatrices, s: PrState): void {
  // The puck: red rubber with a chrome rim and a white ring.
  const lift = prPuckLift(s);
  if (!(s.phase === PR_SERVE && s.tick - s.phaseTick < 2)) {
    const px = tu(s.x);
    const py = tu(s.y);
    const pr = tu(PR_PR);
    shadow(ctx, cam, px, py, pr);
    cylinder(ctx, cam, px, py, pr, PR_TABLE.puckH, "#B8BEC8", "#E2475A", "#F1F3F7", lift);
    ctx.strokeStyle = "rgba(255,255,255,0.85)";
    ctx.lineWidth = 1.5;
    poly(ctx, prRing(cam, px, py, pr * 0.55, PR_TABLE.puckH + lift, 24));
    ctx.stroke();
  }
}

/** Your gold mallet (display only and never colliding before puckRev 3; there it is the sim's solid stick, drawn at its radius). */
function drawMallet(ctx: CanvasRenderingContext2D, cam: CameraMatrices, s: PrState, view: PrView | null): void {
  const m = prMalletAt(s, view);
  const mr = PR_TABLE.malletR;
  shadow(ctx, cam, m.tx, m.ty, mr);
  cylinder(ctx, cam, m.tx, m.ty, mr, PR_TABLE.malletH, "#9C7A32", "#D9B45E", "#FFE9B8");
  cylinder(ctx, cam, m.tx, m.ty, mr * 0.78, PR_TABLE.malletH + 0.005, "#B08A3C", "#C9A24E");
  cylinder(ctx, cam, m.tx, m.ty, mr * 0.28, PR_TABLE.malletH + 0.13, "#B88A30", "#E9C878");
  const knob = prAt(cam, m.tx, m.ty, PR_TABLE.malletH + 0.17);
  const kr2 = prScaleAt(cam, m.tx, m.ty) * mr * 0.42;
  const kg = ctx.createRadialGradient(knob.x - kr2 * 0.3, knob.y - kr2 * 0.4, kr2 * 0.1, knob.x, knob.y, kr2);
  kg.addColorStop(0, "#FFF1C8");
  kg.addColorStop(0.5, "#C9A24E");
  kg.addColorStop(1, "#6E5420");
  ctx.fillStyle = kg;
  ctx.beginPath();
  ctx.arc(knob.x, knob.y, kr2, 0, Math.PI * 2);
  ctx.fill();
}

/** The world in 2D: the fallback renderer's whole picture under the overlay. */
export function drawPuckRushWorld(ctx: CanvasRenderingContext2D, s: PrState, size: CanvasSize, view: PrView | null): void {
  const cam = viewCam(size.width, size.height, s.rev);
  // The hall and the table only change with a goal, the finish or a level's own marks: one kept picture until then (the
  // frame rate pass, 24 Dec 2026: 524 air holes and two blurred glows a frame).
  const level = prDealOf(s).rules;
  const shown = revealCam ? "reveal" : s.rev >= PUCKRUSH_REV_STICK ? "stick" : "play";
  deviceLayer(ctx, `puckrush:${shown}:${size.width}x${size.height}:${s.ended}:${railColour(s)}:${level.reach}:${prMouth(level)}`, (c) => {
    drawArena(c, cam, s, size.width, size.height);
    drawTable(c, cam, s, size.width, size.height);
  });
  drawPieces(ctx, cam, s, view);
  if (s.ended === 2) {
    ctx.fillStyle = "rgba(6,4,12,0.25)";
    ctx.fillRect(0, 0, size.width, size.height);
  }
}

/* ================================ The overlay ================================ */

function pill(ctx: CanvasRenderingContext2D, x: number, y: number, label: string, value: string, colour: string, alignRight = false): void {
  ctx.font = `600 13px ${FONT}`;
  const lw = label ? ctx.measureText(label).width + 6 : 0;
  ctx.font = `800 17px ${FONT}`;
  const vw = ctx.measureText(value).width;
  const w = 20 + lw + vw;
  const h = 30;
  const x0 = alignRight ? x - w : x;
  ctx.fillStyle = "rgba(6,9,18,0.78)";
  ctx.strokeStyle = "rgba(255,255,255,0.14)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(x0, y, w, h, h / 2);
  ctx.fill();
  ctx.stroke();
  ctx.textBaseline = "middle";
  ctx.textAlign = "left";
  if (label) {
    ctx.font = `600 13px ${FONT}`;
    ctx.fillStyle = "rgba(243,241,236,0.78)";
    ctx.fillText(label, x0 + 10, y + h / 2 + 1);
  }
  ctx.font = `800 17px ${FONT}`;
  ctx.fillStyle = colour;
  ctx.fillText(value, x0 + 10 + lw, y + h / 2 + 1);
}

function juice(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, colour: string, size = 20): void {
  ctx.save();
  ctx.font = `800 ${size}px ${FONT}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.lineWidth = 4;
  ctx.strokeStyle = "rgba(0,0,0,0.75)";
  ctx.strokeText(text, x, y);
  ctx.fillStyle = colour;
  ctx.fillText(text, x, y);
  ctx.restore();
}

/** The aim (white, curling with the spin) and the keeper's read (cyan, the straight line) while dragging. */
function drawAim(ctx: CanvasRenderingContext2D, cam: CameraMatrices, s: PrState, view: PrView): void {
  if (!view.aim || !view.drag) return;
  const deal = prDealOf(s);
  const path = prPath(deal, s.x, s.y, s.tick - s.readyTick, view.aim, 90);
  const pts = path.map((p) => prAtSim(cam, p.x, p.y, 0.01));
  ctx.save();
  ctx.setLineDash([3, 6]);
  ctx.lineCap = "round";
  ctx.lineWidth = 3;
  ctx.strokeStyle = "rgba(255,255,255,0.95)";
  line(ctx, pts);
  ctx.stroke();
  // The keeper's read: the straight line the puck leaves on, to the keeper's track.
  if (view.aim.c !== 0) {
    const a = view.aim;
    const k = (PR_KY - s.y) / Math.max(1, a.b);
    const end = prAtSim(cam, Math.max(-PR_HW, Math.min(PR_HW, s.x + a.a * k)), PR_KY, 0.01);
    ctx.strokeStyle = CYAN;
    ctx.setLineDash([2, 6]);
    line(ctx, [pts[0]!, end]);
    ctx.stroke();
    ctx.setLineDash([]);
    const mid = prAtSim(cam, s.x + (a.a * k) / 2, s.y + (PR_KY - s.y) / 2, 0);
    juice(ctx, "Keeper reads straight", mid.x, mid.y - 18, CYAN, 15);
    const tip = pts[Math.min(pts.length - 1, Math.floor(pts.length * 0.6))]!;
    juice(ctx, "Spin", tip.x + (a.c > 0 ? -34 : 34), tip.y, INK, 15);
  }
  ctx.restore();
  // The touch ring where the drag began, and the pull to the finger.
  ctx.save();
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 2.5;
  ctx.shadowColor = "rgba(255,217,138,0.5)";
  ctx.shadowBlur = 10;
  ctx.beginPath();
  ctx.arc(view.drag.x, view.drag.y, 28, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([3, 5]);
  ctx.globalAlpha = 0.7;
  line(ctx, [{ x: view.drag.x0, y: view.drag.y0 }, { x: view.drag.x, y: view.drag.y }]);
  ctx.stroke();
  ctx.restore();
}

/** The keeper's reach (cyan ring along its track) and the open lip of the goal (gold) the keeper can't cover now. */
function drawReach(ctx: CanvasRenderingContext2D, cam: CameraMatrices, s: PrState): void {
  const level = prDealOf(s).rules;
  const reach = tu(level.reach);
  const kr = tu(level.keeperR) + tu(PR_PR);
  const ky = tu(PR_KY);
  ctx.save();
  ctx.setLineDash([4, 5]);
  ctx.strokeStyle = "rgba(94,230,255,0.75)";
  ctx.lineWidth = 1.5;
  // A stadium round the keeper's whole track: how far it can reach.
  const pts: { x: number; y: number }[] = [];
  for (let i = 0; i <= 16; i++) {
    const a = -Math.PI / 2 + (Math.PI * i) / 16;
    pts.push(prAt(cam, reach + kr * Math.cos(a), ky + kr * Math.sin(a), 0.005));
  }
  for (let i = 0; i <= 16; i++) {
    const a = Math.PI / 2 + (Math.PI * i) / 16;
    pts.push(prAt(cam, -reach + kr * Math.cos(a), ky + kr * Math.sin(a), 0.005));
  }
  poly(ctx, pts);
  ctx.stroke();
  ctx.restore();
  // The open lip: the parts of the goal mouth outside the keeper's cover right now.
  const gh = tu(prMouth(level));
  const kx = tu(s.kx);
  const lo = kx - kr;
  const hi = kx + kr;
  ctx.save();
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 4;
  ctx.lineCap = "round";
  ctx.shadowColor = GOLD;
  ctx.shadowBlur = 8;
  const hl = PR_TABLE.hl;
  if (lo > -gh) {
    line(ctx, [prAt(cam, -gh, hl, 0.01), prAt(cam, Math.min(lo, gh), hl, 0.01)]);
    ctx.stroke();
  }
  if (hi < gh) {
    line(ctx, [prAt(cam, Math.max(hi, -gh), hl, 0.01), prAt(cam, gh, hl, 0.01)]);
    ctx.stroke();
  }
  ctx.restore();
}

/** puckRev 2: a rebound has just become playable: a ring on the puck (its own radius) and the word, plainly. */
function drawPlayable(ctx: CanvasRenderingContext2D, cam: CameraMatrices, s: PrState): void {
  if ((s.openTick ?? -1) < 0 || !s.shots || !prCanShoot(s)) return;
  // A fresh serve is not a rebound: only a puck still coming back, or one that has stopped in your half.
  if (s.phase !== PR_LIVE && s.phaseTick === s.readyTick) return;
  if (s.rev >= PUCKRUSH_REV_STICK && s.openTick === s.readyTick) return;
  const age = s.tick - s.openTick!;
  const pts = prRing(cam, tu(s.x), tu(s.y), tu(PR_PR), PR_TABLE.puckH, 32);
  ctx.save();
  ctx.strokeStyle = age < 8 ? "#FFFFFF" : GREEN;
  ctx.lineWidth = 3;
  poly(ctx, pts);
  ctx.stroke();
  ctx.restore();
  if (age < 45) {
    const p = prAtSim(cam, s.x, s.y, PR_TABLE.puckH);
    juice(ctx, "Shoot", p.x, p.y - 30, GREEN, 18);
  }
}

function drawTrail(ctx: CanvasRenderingContext2D, cam: CameraMatrices, s: PrState, view: PrView): void {
  const trail = view.trail;
  if (s.phase === PR_LIVE && (!trail.length || trail[trail.length - 1]!.t !== s.tick)) trail.push({ t: s.tick, x: s.x, y: s.y });
  while (trail.length && (trail[0]!.t < s.tick - 14 || trail[0]!.t > s.tick)) trail.shift();
  if (s.phase !== PR_LIVE || trail.length < 2) return;
  ctx.save();
  ctx.lineCap = "round";
  for (let i = 1; i < trail.length; i++) {
    const a = prAtSim(cam, trail[i - 1]!.x, trail[i - 1]!.y, 0.016);
    const b = prAtSim(cam, trail[i]!.x, trail[i]!.y, 0.016);
    ctx.strokeStyle = `rgba(255,120,140,${(i / trail.length) * 0.55})`;
    ctx.lineWidth = 2 + (6 * i) / trail.length;
    line(ctx, [a, b]);
    ctx.stroke();
  }
  ctx.restore();
}

function drawWords(ctx: CanvasRenderingContext2D, cam: CameraMatrices, s: PrState, W: number): void {
  if (s.ended) return;
  const age = s.tick - s.outTick;
  if (!s.out || age > 50) return;
  const last = s.log[s.log.length - 1];
  const at = prAt(cam, 0, 0.75);
  const rise = Math.min(1, age / 50) * 14;
  if (s.out === PR_OUT_GOAL) {
    const text = last?.beat ? (last.c !== 0 ? "Curled past +5" : "Banked past +5") : `Goal ${s.goals}`;
    juice(ctx, text, W / 2, at.y - rise, GOLD_HOT, 24);
  } else if (s.out === PR_OUT_SAVE) {
    const k = prAtSim(cam, s.kx, PR_KY, 0.1);
    juice(ctx, "Saved", k.x, k.y - 22 - rise, CYAN, 18);
  } else if (s.out === PR_OUT_MISS && last?.out === PR_OUT_MISS) {
    juice(ctx, "Wide", W / 2, at.y - rise, "rgba(243,241,236,0.85)", 18);
  }
}

/** Gold confetti over the table on a goal and the win (display only, on the sim's ticks). */
function drawConfetti(ctx: CanvasRenderingContext2D, s: PrState, W: number, H: number): void {
  const since = s.ended === 1 ? s.tick - s.endTick + 30 : s.out === PR_OUT_GOAL ? s.tick - s.outTick : 999;
  if (since > 60 && s.ended !== 1) return;
  const bits = scatter(36, 0x6f6f6c + s.goals);
  const t = Math.min(since, 90);
  for (const b of bits) {
    const x = b.x * W + Math.sin(t * 0.1 + b.c * 6) * 8;
    const y = -10 + ((b.y * 0.5 + t * 0.012) % 1.1) * H * 0.55;
    ctx.fillStyle = b.c > 0.66 ? GOLD : b.c > 0.33 ? "#FFFFFF" : GREEN;
    ctx.globalAlpha = s.ended === 1 ? 0.9 : Math.max(0, 1 - since / 60);
    ctx.fillRect(x, y, 4, 6);
  }
  ctx.globalAlpha = 1;
}

/** The overlay (2D on top of either world): rings, aim, trail, pills, words, finish. */
/** The arena floor below the world on the play screen (prArenaScene) and the colour the world's foot fades to. */
export const PR_FLOOR = "#060A18";
/** CSS px of the world's foot that fades into the floor. */
const PR_FOOT_FADE = 26;

export function drawPuckRushOverlay(ctx: CanvasRenderingContext2D, s: PrState, size: CanvasSize, view: PrView | null): void {
  const W = size.width;
  const H = size.height;
  const cam = viewCam(W, H, s.rev);
  // The play screen only (a live view): the world's foot fades into the arena floor the scene paints below it
  // (prArenaScene), so the world meets the hint row and the home bar with no seam. Display only.
  if (view) {
    const foot = ctx.createLinearGradient(0, H - PR_FOOT_FADE, 0, H);
    foot.addColorStop(0, "rgba(6,10,24,0)");
    foot.addColorStop(1, PR_FLOOR);
    ctx.fillStyle = foot;
    ctx.fillRect(0, H - PR_FOOT_FADE, W, PR_FOOT_FADE);
  }
  drawReach(ctx, cam, s);
  if (view) {
    drawTrail(ctx, cam, s, view);
    if (s.phase === PR_READY || s.phase === PR_LIVE) drawAim(ctx, cam, s, view);
  }
  drawPlayable(ctx, cam, s);
  // puckRev 3's start, until the first strike: where the thumb goes, plainly.
  if (view && s.rev >= PUCKRUSH_REV_STICK && !s.hits && !s.ended) {
    const m = prAtSim(cam, s.mx ?? 0, s.my ?? 0);
    ctx.save();
    ctx.strokeStyle = GOLD;
    ctx.lineWidth = 2.5;
    ctx.setLineDash([5, 6]);
    ctx.beginPath();
    ctx.arc(m.x, prAt(cam, 0, tu(s.my ?? 0) - PR_STICK_AHEAD).y, 26, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
    const level = PR_LEVELS[prLevelAt(s)];
    const below = prAt(cam, 0, tu(PR_KY) - tu(level.keeperR) - tu(PR_PR) - 0.06);
    juice(ctx, "Keeper reach", below.x, below.y, CYAN, 13);
  }
  // The start: a ghost thumb and the touch ring in the lit zone below the puck, before the first shot.
  if (s.rev < PUCKRUSH_REV_STICK && !s.shots && s.phase === PR_READY && !view?.drag) {
    const p = prAtSim(cam, s.x, s.y);
    // The touch ring beside the mallet resting under the puck, on the side with more room, clear of it.
    const m = prMalletAt(s, null);
    const mc = prAt(cam, m.tx, m.ty, PR_TABLE.malletH);
    const reach = prScaleAt(cam, m.tx, m.ty) * PR_TABLE.malletR + 28 + 10;
    const zx = mc.x > W / 2 ? Math.max(40, mc.x - reach) : Math.min(W - 40, mc.x + reach);
    const zy = Math.min(H - 64, mc.y + 18);
    ctx.save();
    ctx.setLineDash([5, 6]);
    ctx.strokeStyle = "rgba(255,217,138,0.55)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(14, p.y + 34, W - 28, H - p.y - 48, 16);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.strokeStyle = GOLD;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(zx, zy, 28, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = "rgba(255,240,215,0.35)";
    ctx.beginPath();
    ctx.ellipse(zx + 6, zy + 10, 16, 22, -0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    // The mockup's start labels: the drag zone, the keeper's reach and the open lip.
    ctx.save();
    ctx.font = `800 14px ${FONT}`;
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.lineWidth = 4;
    ctx.strokeStyle = "rgba(0,0,0,0.7)";
    ctx.strokeText("Drag anywhere here", 30, p.y + 52);
    ctx.fillStyle = GOLD;
    ctx.fillText("Drag anywhere here", 30, p.y + 52);
    ctx.restore();
    const level = PR_LEVELS[prLevelAt(s)];
    const ky = tu(PR_KY);
    const below = prAt(cam, 0, ky - tu(level.keeperR) - tu(PR_PR) - 0.06);
    juice(ctx, "Keeper reach", below.x, below.y, CYAN, 13);
    const lip = prAt(cam, tu(prMouth(level)) * 0.6 + 0.12, PR_TABLE.hl + 0.02, 0.1);
    juice(ctx, "Open", lip.x + 12, lip.y - 10, GOLD, 13);
  }
  drawWords(ctx, cam, s, W);
  drawConfetti(ctx, s, W, H);
  // The pills at the top of the field: goals and the level.
  const target = prTarget(s);
  const goalsColour = s.ended === 1 ? "#5BE37D" : s.ended === 2 ? RED : INK;
  pill(ctx, 12, 12, "Goals", `${s.goals}/${target}`, goalsColour);
  pill(ctx, W - 12, 12, "", LEVEL_LABEL[s.lv] ?? "Normal", INK, true);
  // The finish: the plaque (gold win, red loss) once the run is over.
  if (s.ended && finishPlaqueLive()) {
    const ms = finishPlaqueAge(ctx, s.endTick, "puckrush");
    const won = s.ended === 1;
    drawFinishPlaque(
      ctx,
      W,
      H,
      ms,
      won
        ? { headline: s.rev >= 2 ? `${s.goals} goals from ${s.shots} shots` : `${s.goals} goals, ${s.beats} beat the keeper`, line: `Target reached with ${Math.max(0, Math.floor((PR_RUN_TICKS - s.endTick) / 60))} s to spare`, accent: GOLD }
        : { headline: `Time up: ${s.goals} of ${target}`, line: `The keeper saved ${s.saves} of ${s.shots} shots`, accent: RED },
      { still: reducedMotion(), cy: H * 0.6, dim: 0 },
    );
  }
}

export const PUCKRUSH_FX: ArcadeFxSpec<PrState> = {
  game: "puckrush",
  world: "realworld",
  width: 390,
  height: 730,
  fit: "stretch",
  shake: false,
  events: [
    { kind: "pop", count: (s) => s.goals, label: (s) => `Goal ${s.goals}` },
    { kind: "streak", count: (s) => s.beats, label: () => "BEAT THE READ!", neon: true },
    { kind: "final", count: (s) => (s.ended === 1 ? 1 : 0), label: () => "TARGET!" },
  ],
  // A save is the miss: the shared miss puff where the keeper stopped the puck (the spec's 390 × 730 camera).
  misses: [{ count: (s) => s.saves, at: (s) => prAtSim(prCamera(390, 730, s.rev >= PUCKRUSH_REV_STICK ? "stick" : "play"), s.x, s.y, PR_TABLE.puckH) }],
};

/** The whole picture in 2D (the fallback), with the success layer. */
export function drawPuckRush(ctx: CanvasRenderingContext2D, s: PrState, size: CanvasSize, view: PrView | null): void {
  if (view) view.size = { width: size.width, height: size.height };
  arcadeFx(ctx, PUCKRUSH_FX, s, () => {
    drawPuckRushWorld(ctx, s, size, view);
    drawPuckRushOverlay(ctx, s, size, view);
  }, size);
}

/** The reveal's and replays' art game: the reveal camera over the whole table (display only). */
export const puckRushRevealArt = { draw: (ctx: CanvasRenderingContext2D, s: PrState, size: CanvasSize) => withPrRevealCamera(() => drawPuckRush(ctx, s, size, null)) };

/** The stage's game: the sim at the level with this renderer (canvas-size drawing). */
export function puckRushArtGame(view: PrView | null, level?: unknown, rev?: number | null): ArcadeGame<PrState, ArcadeInputEvent | null> {
  const base = puckRushGameFor(level, rev);
  return { ...base, draw: (ctx, s, size) => drawPuckRush(ctx, s, size, view) };
}

/** A still of a deal after `ticks` (intro, shots): the sim stepped with no input. */
export function prStill(seed: number, level: unknown, ticks: number, rev?: number | null): PrState {
  const g = puckRushGameFor(level, rev);
  let s = g.init(seed);
  for (let i = 0; i < ticks && !g.isOver(s); i++) s = prStep(s, null);
  return s;
}

/* ================================ Touch ================================ */

/** The pull's length (table units) for the least and most power, and the spin flick's thresholds (px a ms). */
export const PR_PULL_MIN = 0.06;
export const PR_PULL_MAX = 0.42;
export const PR_FLICK_STEPS: readonly number[] = [0.45, 0.9, 1.5];

/**
 * The shot a drag makes: the pull from where the finger went down to where it is, both mapped onto the table through
 * the camera; the shot goes the opposite way, its power from the pull's length. `flick`: the finger's sideways speed
 * over its last moments (px a ms, right positive), giving the spin step.
 */
export function prShotFromDrag(size: CanvasSize, x0: number, y0: number, x: number, y: number, flick: number): PrShot | null {
  const cam = prCamera(size.width, size.height);
  const a = prTableAt(cam, x0, y0);
  const b = prTableAt(cam, x, y);
  if (!a || !b) return null;
  const dx = a.tx - b.tx;
  const dy = a.ty - b.ty;
  const len = Math.hypot(dx, dy);
  if (len < PR_PULL_MIN * 0.5 || dy <= 0.01) return null;
  const k = Math.min(1, Math.max(0, (len - PR_PULL_MIN) / (PR_PULL_MAX - PR_PULL_MIN)));
  const speed = 0.03 + k * (0.13 - 0.03);
  const vx = Math.round((dx / len) * speed * PR_U);
  const vy = Math.round((dy / len) * speed * PR_U);
  const mag = Math.abs(flick);
  const step = mag >= PR_FLICK_STEPS[2]! ? 3 : mag >= PR_FLICK_STEPS[1]! ? 2 : mag >= PR_FLICK_STEPS[0]! ? 1 : 0;
  return { a: vx, b: vy, c: flick >= 0 ? step : -step };
}

/** Whether a touch at (x, y) starts a drag: below the puck (never on it), inside the field. */
export function prTouchStarts(size: CanvasSize, s: PrState, x: number, y: number): boolean {
  const cam = prCamera(size.width, size.height);
  const p = prAtSim(cam, s.x, s.y);
  const r = prScaleAt(cam, tu(s.x), tu(s.y)) * tu(PR_PR);
  return y > p.y + r + 6;
}

export { puckRushScore, PR_HL, PR_U };

/* ================================ The reveal's run summary ================================ */

/** The summary picture's height for a width (the reveal camera's whole table, the mockup's reveal shot). */
export function prSummaryHeight(width: number): number {
  return Math.round(width * 1.32);
}

/**
 * The run summary on the reveal (display only): the table through the reveal camera as the run left it, every shot's
 * path on it (goals gold, saves cyan, misses faint), the best read-beating goal drawn thicker and tagged, and the goals
 * and saves as pills in the corner.
 */
export function drawPuckRushSummary(ctx: CanvasRenderingContext2D, width: number, height: number, sum: PrSummary): void {
  const size = { width, height };
  const final: PrState = { ...sum.state, out: 0, outTick: -999 };
  withPrRevealCamera(() => drawPuckRushWorld(ctx, final, size, null));
  const cam = prCamera(width, height, true);
  const pts = (p: { x: number; y: number }[]) => p.map((q) => prAtSim(cam, q.x, q.y, 0.01));
  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  // Saves and misses first (under), then the goals, then the best on top.
  const order = sum.shots.map((sh, i) => i).sort((a, b) => rank(sum, a) - rank(sum, b));
  for (const i of order) {
    const sh = sum.shots[i]!;
    if (sh.path.length < 2) continue;
    const best = i === sum.best;
    if (sh.out === PR_OUT_GOAL) {
      ctx.setLineDash([]);
      ctx.strokeStyle = best ? GOLD_HOT : "rgba(255,217,138,0.85)";
      ctx.lineWidth = best ? 3.2 : 1.8;
      ctx.shadowColor = GOLD;
      ctx.shadowBlur = best ? 10 : 4;
    } else if (sh.out === PR_OUT_SAVE) {
      ctx.setLineDash([3, 4]);
      ctx.strokeStyle = "rgba(94,230,255,0.85)";
      ctx.lineWidth = 1.6;
      ctx.shadowBlur = 0;
    } else {
      ctx.setLineDash([2, 5]);
      ctx.strokeStyle = "rgba(243,241,236,0.4)";
      ctx.lineWidth = 1.2;
      ctx.shadowBlur = 0;
    }
    line(ctx, pts(sh.path));
    ctx.stroke();
    // Where it was shot from: a small dot in the shot's colour.
    const p0 = prAtSim(cam, sh.path[0]!.x, sh.path[0]!.y, 0.01);
    ctx.setLineDash([]);
    ctx.shadowBlur = 0;
    ctx.fillStyle = sh.out === PR_OUT_GOAL ? GOLD : sh.out === PR_OUT_SAVE ? CYAN : "rgba(243,241,236,0.5)";
    ctx.beginPath();
    ctx.arc(p0.x, p0.y, 2.6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  // The best shot's tag, beside the widest point of its bend.
  const b = sum.shots[sum.best];
  if (b) {
    const far = b.path.reduce((m, q) => (Math.abs(q.x) > Math.abs(m.x) ? q : m), b.path[0]!);
    const at = prAtSim(cam, far.x, far.y, 0.01);
    const label = b.banked ? "Best bank" : "Best curl";
    ctx.save();
    ctx.font = `800 12px ${FONT}`;
    const w = ctx.measureText(label).width + 16;
    const x = Math.max(6, Math.min(width - w - 6, at.x + (far.x >= 0 ? 8 : -w - 8)));
    const y = at.y - 11;
    ctx.fillStyle = "rgba(6,9,18,0.86)";
    ctx.strokeStyle = GOLD;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(x, y, w, 22, 11);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = GOLD;
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText(label, x + 8, y + 12);
    ctx.restore();
  }
  // The pills: goals and saves.
  pill(ctx, 10, 10, "", `${sum.goals} ${sum.goals === 1 ? "goal" : "goals"}`, INK);
  ctx.font = `800 17px ${FONT}`;
  const gw = 20 + ctx.measureText(`${sum.goals} ${sum.goals === 1 ? "goal" : "goals"}`).width;
  pill(ctx, 10 + gw + 8, 10, "", `${sum.saves} saved`, CYAN);
}

function rank(sum: PrSummary, i: number): number {
  const sh = sum.shots[i]!;
  if (i === sum.best) return 3;
  return sh.out === PR_OUT_GOAL ? 2 : sh.out === PR_OUT_SAVE ? 1 : 0;
}
