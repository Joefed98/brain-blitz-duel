/**
 * Swish's comeback art (binRev 10; display only, the sim is swish10.ts): the signed gallery's boardwalk booth at sunset
 * (docs/mockups/retired-return-dec-2026/bintoss/ on draft PR 754) drawn through the one camera in swishLayout.ts.
 *
 * Two layers, so the 3D view and this 2D fallback draw the same game:
 *  - `drawSwishWorld`: the booth itself (the sunset sky with its cloud banks and gulls, the ferris wheel, the sea and the
 *    pier lights, the rail with its string of bulbs, the deck, the set-up's items, the galvanised bucket, the baseball).
 *    The 2D fallback when the 3D view isn't drawing.
 *  - `drawSwishOverlay`: everything over the world in both modes (the pills, the items' value tags, the called item's
 *    gold reticle and tag, the moving item's arrows, the fan's push, the coach, the drag and the aim guide, the
 *    in-world finishes with the gold win edge or the red loss edge) and the controls bar (the Call switch and a hint).
 *
 * Every item is its own collision shape projected through the camera (each a prism over its footprint and height band;
 * the fan's post a cylinder; the glass shelf's legs its stand posts), the bucket at its rim radius and height, the ball
 * at its radius (CLAUDE.md rule 3).
 */
import { drawSwishLook, swSignedLook } from "./swishLook.renderer";
import type { ArcadeGame, ArcadeInputEvent, CanvasSize } from "./engine";
import type { BinTossState } from "./binToss";
import {
  SW_BALL_R, SW_CALLED_EACH, SW_CRATE, SW_DONE, SW_FAN, SW_FAN_HALF, SW_FAN_LEN, SW_FLY, SW_GLASS, SW_GLASS_MID, SW_GLASS_MIN, SW_GLASS_RISE, SW_GLASS_T, SW_H0, SW_ITEMS,
  SW_LEG_R, SW_LEVELS, SW_LEVEL_NAMES, SW_PAD, SW_RAIL_Z, SW_READY, SW_RIM_H, SW_RIM_R, SW_SHOW, SW_THROWS, SW_BOOKS, swBucketAt,
  BINTOSS_REV_FLICK, BINTOSS_REV_ROUTE, SW11_FULL, SW11_POINTS, sw11Points, sw11ThrowPoints, swGuide, swGuideTicks, swItemAt, swishGame, swTotals, type SwItem, type SwLevel, type SwSetup, type SwState,
} from "./swish10";
import { swCamera, swPx, swScene, swScreen, SW_EYE } from "./swishLayout";
import type { CameraMatrices, Vec3 } from "@/lib/three/projection";

const FONT = "'Archivo', system-ui, sans-serif";
export const SW_GOLD = "#F6C445";
const CYAN = "#3fe8ff";
const LOSS_RED = "#e2364a";
const ORANGE = "#ff8a3d";

/** The controls bar under the world (the gallery's: 112 px on a tall phone, 96 on a short one). */
export function swBarHeight(h: number): number {
  return h >= 700 ? 112 : 96;
}

/** The view state the stage shares with the renderer. */
export interface SwView {
  /** The call picked for the throw in hand (0 none; 1… the set-up's calls) and the throw it was picked for. */
  call: number;
  callFor: number;
  /** The live drag (canvas px): where it started (the ball) and the finger now. */
  drag: { from: { x: number; y: number }; to: { x: number; y: number } } | null;
  /** The drag's throw (sim units), for the aim guide. */
  aim: { vx: number; vz: number } | null;
  size: { width: number; height: number; foot?: number };
  /** How much of the canvas's foot lies under the phone's home bar (px; SceneFoot). */
  foot?: number;
  level: SwLevel;
  /** binRev 12: the objects tapped for the throw in hand, in order; the last one tapped that can't be called; a finger on the ball. */
  pick: number[];
  refused: { item: number; tick: number } | null;
  held: boolean;
  /** The state last drawn (the stage reads the phase and the Call switch's segments from it). */
  last: SwState | null;
}

export function swNewView(level: SwLevel = "normal"): SwView {
  return { call: 0, callFor: -1, drag: null, aim: null, size: { width: 390, height: 792 }, level, pick: [], refused: null, held: false, last: null };
}

/** The world camera for a canvas of `size` (the bar taken off the bottom). */
export function swWorldCamera(size: { width: number; height: number }): CameraMatrices {
  return swCamera(size.width, size.height - swBarHeight(size.height));
}

const pt = (cam: CameraMatrices, p: Vec3) => swScreen(cam, p);
const px = (v: number) => v / 256;

/** binRev 11 (the agreed gameplay): a basket pays for its route, so items carry no value of their own. */
const routes = (s: Pick<SwState, "rev">) => (s.rev ?? 0) >= BINTOSS_REV_ROUTE;

/** binRev 12 (natural controls): the objects are tapped in the world and the ball is flicked, so no Call switch or aim line. */
const flicks = (s: Pick<SwState, "rev">) => (s.rev ?? 0) >= BINTOSS_REV_FLICK;

/** The setup in play (the last one once all ten are thrown). */
export function swSetupNow(s: SwState): SwSetup {
  return s.setups[Math.min(s.throwIndex, SW_THROWS - 1)]!;
}

/** Keeps the view's call on the throw in hand (a new throw starts with no call; Expert with its first). */
export function swSyncCall(s: SwState, view: SwView): void {
  if (view.callFor === s.throwIndex) return;
  view.callFor = s.throwIndex;
  view.pick = [];
  view.refused = null;
  view.call = !routes(s) && SW_LEVELS[view.level].combos ? 1 : 0;
}

/** The call (0 none; 1…) that the objects tapped so far make. */
function pickCall(setup: SwSetup, pick: readonly number[]): number {
  return setup.calls.findIndex((c) => c.length === pick.length && c.every((i, k) => i === pick[k])) + 1;
}

const starts = (setup: SwSetup, pick: readonly number[]) => setup.calls.some((c) => pick.length <= c.length && pick.every((i, k) => i === c[k]));

/** binRev 12: a tap on object `item`: it joins the call where this throw offers that, else starts a new one; a called one is let go. */
export function swTapItem(s: SwState, view: SwView, item: number): void {
  const setup = swSetupNow(s);
  view.refused = null;
  const at = view.pick.indexOf(item);
  if (at >= 0) view.pick = view.pick.slice(0, at);
  else if (starts(setup, [...view.pick, item])) view.pick = [...view.pick, item];
  else if (starts(setup, [item])) view.pick = [item];
  else view.refused = { item, tick: s.tick };
  view.call = pickCall(setup, view.pick);
}

/** The object under a canvas point: the nearest whose drawn middle is within a finger's reach (null: none). */
export function swItemUnder(s: SwState, size: { width: number; height: number }, x: number, y: number): number | null {
  const cam = swWorldCamera(size);
  let best: number | null = null;
  let near = 1;
  swSetupNow(s).items.forEach((it, i) => {
    const k = SW_ITEMS[it.kind]!;
    const p = swItemAt(it, s.tick);
    const foot = pt(cam, swScene(px(p.x), px(p.z), 0));
    const top = pt(cam, swScene(px(p.x), px(p.z), k.h1 + 22));
    const rx = Math.max(26, swPx(cam, swScene(px(p.x), px(p.z), 0), k.hw) + 8);
    const ry = (foot.y - top.y) / 2 + 8;
    const d = Math.hypot((x - foot.x) / rx, (y - (foot.y + top.y) / 2) / ry);
    if (d < near) {
      near = d;
      best = i;
    }
  });
  return best;
}

/** The ball's place in the scene now (null after a basket: it is in the bucket). */
export function swBallPoint(s: SwState): Vec3 | null {
  if (s.phase === SW_READY || !s.ball) return swScene(0, 0, SW_H0);
  if (s.phase === SW_SHOW || s.phase === SW_DONE) {
    const last = s.throws.at(-1);
    if (last?.in) return null;
  }
  return swScene(px(s.ball.x), px(s.ball.z), px(s.ball.h));
}

/* ================================= The world ================================= */

function poly(ctx: CanvasRenderingContext2D, pts: { x: number; y: number }[]): void {
  ctx.beginPath();
  pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
  ctx.closePath();
}

/** The horizon's screen y. */
export function swHorizon(cam: CameraMatrices): number {
  return pt(cam, swScene(0, 60000, SW_EYE[1])).y;
}

function drawSky(ctx: CanvasRenderingContext2D, W: number, hz: number, tick: number): void {
  const g = ctx.createLinearGradient(0, 0, 0, hz);
  g.addColorStop(0, "#b24a63");
  g.addColorStop(0.35, "#d9695f");
  g.addColorStop(0.7, "#f09a68");
  g.addColorStop(1, "#ffd892");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, hz + 1);
  // The sun, low over the sea.
  const sx = W * 0.4;
  const sun = ctx.createRadialGradient(sx, hz - 6, 4, sx, hz - 6, W * 0.42);
  sun.addColorStop(0, "rgba(255,250,220,1)");
  sun.addColorStop(0.12, "rgba(255,236,170,0.95)");
  sun.addColorStop(0.4, "rgba(255,190,120,0.35)");
  sun.addColorStop(1, "rgba(255,170,110,0)");
  ctx.fillStyle = sun;
  ctx.fillRect(0, 0, W, hz + 1);
  // Long cloud banks with lit undersides (round 2).
  const banks = [
    { y: 0.18, x: 0.62, w: 0.7, h: 16 },
    { y: 0.3, x: 0.15, w: 0.55, h: 12 },
    { y: 0.42, x: 0.78, w: 0.5, h: 10 },
    { y: 0.55, x: 0.3, w: 0.8, h: 8 },
  ];
  for (const b of banks) {
    const cx = W * b.x;
    const cy = hz * b.y;
    ctx.fillStyle = "rgba(120,52,78,0.42)";
    ctx.beginPath();
    ctx.ellipse(cx, cy, (W * b.w) / 2, b.h, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(255,190,140,0.5)";
    ctx.beginPath();
    ctx.ellipse(cx, cy + b.h * 0.55, (W * b.w) / 2.2, b.h * 0.35, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // A few gulls, drifting.
  ctx.strokeStyle = "rgba(60,30,44,0.7)";
  ctx.lineWidth = 1.4;
  ctx.lineCap = "round";
  for (const [k, gx, gy] of [[0, 0.7, 0.16], [1, 0.78, 0.2], [2, 0.22, 0.12]] as const) {
    const x = (W * gx + ((tick * 0.15 + k * 40) % 60)) % W;
    const y = hz * gy;
    const s = 5 - k;
    ctx.beginPath();
    ctx.moveTo(x - s, y - 2);
    ctx.quadraticCurveTo(x - s / 2, y - 4, x, y);
    ctx.quadraticCurveTo(x + s / 2, y - 4, x + s, y - 2);
    ctx.stroke();
  }
}

function drawWheel(ctx: CanvasRenderingContext2D, W: number, hz: number, tick: number, lit: number): void {
  const cx = W * 0.02;
  const cy = hz - W * 0.23;
  const r = W * 0.27;
  ctx.save();
  ctx.strokeStyle = "rgba(40,18,40,0.85)";
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.lineWidth = 1;
  const turn = tick * 0.002;
  for (let i = 0; i < 16; i++) {
    const a = turn + (i / 16) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + r * Math.cos(a), cy + r * Math.sin(a));
    ctx.stroke();
  }
  // The legs to the pier.
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx + r * 0.45, hz + 4);
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx - r * 0.45, hz + 4);
  ctx.stroke();
  for (let i = 0; i < 16; i++) {
    const a = turn + (i / 16) * Math.PI * 2;
    ctx.fillStyle = `rgba(255,${220 + 30 * lit},${180 + 60 * lit},${0.7 + 0.3 * lit})`;
    ctx.beginPath();
    ctx.arc(cx + r * Math.cos(a), cy + r * Math.sin(a), 2.4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawSea(ctx: CanvasRenderingContext2D, W: number, hz: number, foot: number, lit: number): void {
  const g = ctx.createLinearGradient(0, hz, 0, foot);
  g.addColorStop(0, "#2a2850");
  g.addColorStop(1, "#151634");
  ctx.fillStyle = g;
  ctx.fillRect(0, hz, W, foot - hz + 1);
  // The sun's path on the water.
  const sx = W * 0.4;
  ctx.fillStyle = "rgba(255,210,150,0.35)";
  for (let i = 0; i < 6; i++) {
    const y = hz + 3 + i * 4;
    ctx.fillRect(sx - 40 + i * 3, y, 80 - i * 6, 1.4);
  }
  // The pier and its lights along the far side.
  ctx.fillStyle = "rgba(10,8,22,0.9)";
  ctx.fillRect(0, hz + 14, W, 6);
  for (let i = 0; i < 12; i++) {
    const x = (i + 0.5) * (W / 12);
    const glow = ctx.createRadialGradient(x, hz + 12, 0, x, hz + 12, 7);
    glow.addColorStop(0, `rgba(255,236,190,${0.6 + 0.4 * lit})`);
    glow.addColorStop(1, "rgba(255,220,160,0)");
    ctx.fillStyle = glow;
    ctx.fillRect(x - 7, hz + 5, 14, 14);
  }
}

/** The rail at the deck's far edge and its string of warm bulbs (they blaze on a win and go out on a loss). */
function drawRail(ctx: CanvasRenderingContext2D, cam: CameraMatrices, W: number, bulbs: number): void {
  const z = SW_RAIL_Z;
  const at = (x: number, h: number) => pt(cam, swScene(x, z, h));
  const L = -420;
  const R = 420;
  // Rails.
  for (const [h, t] of [[78, 5], [50, 4]] as const) {
    const a = at(L, h);
    const b = at(R, h);
    const a2 = at(L, h - t);
    const b2 = at(R, h - t);
    ctx.fillStyle = "#f1ece4";
    poly(ctx, [a, b, b2, a2]);
    ctx.fill();
    ctx.fillStyle = "rgba(120,100,110,0.35)";
    poly(ctx, [a2, b2, { x: b2.x, y: b2.y + 1.5 }, { x: a2.x, y: a2.y + 1.5 }]);
    ctx.fill();
  }
  // Posts.
  for (let x = -400; x <= 400; x += 64) {
    const top = at(x, 80);
    const foot = at(x, 0);
    const w = swPx(cam, swScene(x, z, 40), 4);
    ctx.fillStyle = "#f4f0ea";
    ctx.fillRect(top.x - w / 2, top.y, w, foot.y - top.y);
    ctx.fillStyle = "rgba(110,90,100,0.35)";
    ctx.fillRect(top.x + w / 4, top.y, w / 4, foot.y - top.y);
  }
  // The bulbs along the top rail (round 2).
  for (let x = -400; x <= 400; x += 34) {
    const p = at(x, 86);
    const r = 2.2;
    if (bulbs > 0) {
      const glow = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, 9 * bulbs);
      glow.addColorStop(0, `rgba(255,230,170,${0.55 * bulbs})`);
      glow.addColorStop(1, "rgba(255,210,140,0)");
      ctx.fillStyle = glow;
      ctx.fillRect(p.x - 10, p.y - 10, 20, 20);
    }
    ctx.fillStyle = bulbs > 0 ? "#fff4d6" : "#6b6058";
    ctx.beginPath();
    ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  void W;
}

function drawDeck(ctx: CanvasRenderingContext2D, cam: CameraMatrices, W: number, foot: number, wh: number): void {
  const g = ctx.createLinearGradient(0, foot, 0, wh);
  g.addColorStop(0, "#b58a62");
  g.addColorStop(0.5, "#a0704a");
  g.addColorStop(1, "#7c5234");
  ctx.fillStyle = g;
  ctx.fillRect(0, foot, W, wh - foot);
  // Planks running up the deck to the rail.
  ctx.strokeStyle = "rgba(70,40,22,0.45)";
  ctx.lineWidth = 1;
  for (let x = -600; x <= 600; x += 15) {
    const a = pt(cam, swScene(x, SW_RAIL_Z, 0));
    const b = pt(cam, swScene(x, -140, 0));
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  }
  // Seams and nails, placed by a fixed pattern.
  ctx.strokeStyle = "rgba(60,34,18,0.5)";
  for (let i = 0; i < 70; i++) {
    const x = -600 + ((i * 97) % 80) * 15;
    const z = -120 + ((i * 53) % 52) * 10;
    const a = pt(cam, swScene(x, z, 0));
    const b = pt(cam, swScene(x + 15, z, 0));
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  }
  // Weathering: lighter streaks.
  ctx.fillStyle = "rgba(255,230,200,0.06)";
  for (let i = 0; i < 30; i++) {
    const x = -500 + ((i * 131) % 66) * 15;
    const z = -100 + ((i * 71) % 48) * 10;
    const a = pt(cam, swScene(x + 3, z, 0));
    const b = pt(cam, swScene(x + 3, z + 60, 0));
    ctx.fillRect(Math.min(a.x, b.x), b.y, 2, Math.max(1, a.y - b.y));
  }
  // The near edge darkens.
  const v = ctx.createLinearGradient(0, wh - 120, 0, wh);
  v.addColorStop(0, "rgba(30,14,6,0)");
  v.addColorStop(1, "rgba(30,14,6,0.35)");
  ctx.fillStyle = v;
  ctx.fillRect(0, wh - 120, W, 120);
}

/** A prism over a footprint (four deck corners) between heights h0 and h1: the faces the camera sees, then the top. */
function prism(ctx: CanvasRenderingContext2D, cam: CameraMatrices, corners: [number, number][], h0: number, h1: number, top: string, side: string, side2: string): void {
  const eye = SW_EYE;
  const faces: { pts: { x: number; y: number }[]; c: string; d: number }[] = [];
  for (let i = 0; i < 4; i++) {
    const a = corners[i]!;
    const b = corners[(i + 1) % 4]!;
    // Outward normal (the corners run round the footprint either way: test against the centre).
    const mx = (a[0] + b[0]) / 2;
    const mz = (a[1] + b[1]) / 2;
    const cx = (corners[0]![0] + corners[2]![0]) / 2;
    const cz = (corners[0]![1] + corners[2]![1]) / 2;
    const nx = mx - cx;
    const nz = mz - cz;
    // Scene: deck z is −scene z; the eye's deck z is −eye[2].
    const ex = eye[0] - mx;
    const ez = -eye[2] - mz;
    if (nx * ex + nz * ez <= 0) continue;
    faces.push({
      pts: [pt(cam, swScene(a[0], a[1], h0)), pt(cam, swScene(b[0], b[1], h0)), pt(cam, swScene(b[0], b[1], h1)), pt(cam, swScene(a[0], a[1], h1))],
      c: Math.abs(nx) > Math.abs(nz) ? side2 : side,
      d: nx * nx + nz * nz,
    });
  }
  for (const f of faces) {
    ctx.fillStyle = f.c;
    poly(ctx, f.pts);
    ctx.fill();
  }
  ctx.fillStyle = top;
  poly(ctx, corners.map((c) => pt(cam, swScene(c[0], c[1], h1))));
  ctx.fill();
}

/** The books' barrel stool height and the four books on it (colour, thickness px), up to the books' own top (88). */
export const SW_STOOL_H = 48;
export const SW_BOOK_STACK: readonly [string, number][] = [["#2d4a8a", 10], ["#a8343a", 9], ["#d9a24a", 11], ["#2a6a4a", 10]];
/** The desk fan: its wooden stand's height, its head's centre height and radius (the head stays inside its round post: the
 * cage's radius plus its 2 px ahead along the stream is within the post's radius plus the bounds rule's 2 px). */
export const SW_FAN_STAND_H = 26;
export const SW_FAN_HEAD_Y = 51;
export const SW_FAN_HEAD_R = 9.2;

/** An item's footprint corners (deck px) at its pose now. */
export function swItemCorners(it: SwItem, tick: number, grow = 0): [number, number][] {
  const p = swItemAt(it, tick);
  const k = SW_ITEMS[it.kind]!;
  const a = (p.ang / 65536) * Math.PI * 2;
  const c = Math.cos(a);
  const s = Math.sin(a);
  const hw = k.hw + grow;
  const hd = k.hd + grow;
  const cx = px(p.x);
  const cz = px(p.z);
  return [
    [cx + c * -hw - -s * -hd, cz + s * -hw + c * -hd],
    [cx + c * hw - -s * -hd, cz + s * hw + c * -hd],
    [cx + c * hw - -s * hd, cz + s * hw + c * hd],
    [cx + c * -hw - -s * hd, cz + s * -hw + c * hd],
  ].map(([x, z]) => [x!, z!] as [number, number]);
}

function drawItem(ctx: CanvasRenderingContext2D, cam: CameraMatrices, it: SwItem, tick: number, cracked: boolean): void {
  const k = SW_ITEMS[it.kind]!;
  const corners = swItemCorners(it, tick);
  if (it.kind === SW_PAD) {
    prism(ctx, cam, corners, 0, k.h1, "#f05a5e", "#d8343a", "#b82a30");
    // The pad's rubber dots on its faces.
    ctx.fillStyle = "rgba(120,10,20,0.45)";
    const p = swItemAt(it, tick);
    const a = (p.ang / 65536) * Math.PI * 2;
    for (let u = -k.hw + 4; u <= k.hw - 4; u += 6) {
      for (let h = 6; h < k.h1 - 2; h += 7) {
        for (const side of [-1, 1]) {
          const x = px(p.x) + Math.cos(a) * u - Math.sin(a) * side * (k.hd + 0.2);
          const z = px(p.z) + Math.sin(a) * u + Math.cos(a) * side * (k.hd + 0.2);
          const q = pt(cam, swScene(x, z, h));
          ctx.fillRect(q.x - 0.7, q.y - 0.7, 1.4, 1.4);
        }
      }
    }
  } else if (it.kind === SW_BOOKS) {
    // The gallery's stack: a barrel stool (staves and two dark hoops, inside the item's footprint) and four thick books
    // in navy, red, gold and green, their cream page edges showing.
    prism(ctx, cam, corners, 0, SW_STOOL_H, "#c58b52", "#a86a37", "#8e5a2e");
    for (const h of [SW_STOOL_H * 0.22, SW_STOOL_H * 0.78]) {
      ctx.strokeStyle = "rgba(58,34,18,0.8)";
      ctx.lineWidth = 1.6;
      poly(ctx, corners.map((cc) => pt(cam, swScene(cc[0], cc[1], h))));
      ctx.stroke();
    }
    let h0 = SW_STOOL_H;
    for (const [c, h] of SW_BOOK_STACK) {
      // Cream pages between the two covers, the top cover in the book's colour.
      prism(ctx, cam, corners, h0, h0 + h * 0.2, c, c, c);
      prism(ctx, cam, corners, h0 + h * 0.2, h0 + h * 0.8, "#f6ecd6", "#efe2c6", "#e2d2b0");
      prism(ctx, cam, corners, h0 + h * 0.8, h0 + h, c, c, c);
      h0 += h;
    }
  } else if (it.kind === SW_CRATE) {
    prism(ctx, cam, corners, 0, k.h1 / 2, "#d9ab6c", "#c08a4c", "#a8743c");
    prism(ctx, cam, corners, k.h1 / 2, k.h1, "#e0b679", "#c99654", "#b07d42");
  } else if (it.kind === SW_GLASS) {
    // The glass shelf, as the gallery's: a cream post under its middle, then the tilted slab (the sim's own: its centre
    // line rises SW_GLASS_RISE over each half-length, SW_GLASS_T either side of it), clear glass with a bright cyan edge.
    const p = swItemAt(it, tick);
    const cx = px(p.x);
    const cz = px(p.z);
    const top = pt(cam, swScene(cx, cz, SW_GLASS_MID - SW_GLASS_T));
    const foot = pt(cam, swScene(cx, cz, 0));
    ctx.strokeStyle = "#e7dcc6";
    ctx.lineWidth = Math.max(1.2, swPx(cam, swScene(cx, cz, 30), SW_LEG_R * 2));
    ctx.beginPath();
    ctx.moveTo(top.x, top.y);
    ctx.lineTo(foot.x, foot.y);
    ctx.stroke();
    // The slab's corners (swItemCorners' order: −u−w, +u−w, +u+w, −u+w), each at the slab's height there.
    const us = [-1, 1, 1, -1];
    const lo = corners.map((c, i) => pt(cam, swScene(c[0], c[1], SW_GLASS_MID + us[i]! * SW_GLASS_RISE - SW_GLASS_T)));
    const hi = corners.map((c, i) => pt(cam, swScene(c[0], c[1], SW_GLASS_MID + us[i]! * SW_GLASS_RISE + SW_GLASS_T)));
    ctx.fillStyle = "rgba(120,200,235,0.28)";
    poly(ctx, lo);
    ctx.fill();
    // The four sides, the far ones first.
    const sides = [0, 1, 2, 3]
      .map((i) => ({ i, j: (i + 1) % 4, d: corners[i]![1] + corners[(i + 1) % 4]![1] }))
      .sort((m, n) => n.d - m.d);
    for (const f of sides) {
      ctx.fillStyle = f.i % 2 === 0 ? "rgba(175,232,252,0.5)" : "rgba(150,222,248,0.42)";
      poly(ctx, [lo[f.i]!, lo[f.j]!, hi[f.j]!, hi[f.i]!]);
      ctx.fill();
    }
    ctx.fillStyle = "rgba(205,244,255,0.55)";
    poly(ctx, hi);
    ctx.fill();
    // The bright cyan edges along its two long top edges, and a sheen across the top.
    ctx.strokeStyle = "rgba(159,240,255,0.98)";
    ctx.lineWidth = 2;
    for (const [i, j] of [[0, 1], [3, 2]] as const) {
      ctx.beginPath();
      ctx.moveTo(hi[i]!.x, hi[i]!.y);
      ctx.lineTo(hi[j]!.x, hi[j]!.y);
      ctx.stroke();
    }
    ctx.strokeStyle = "rgba(255,255,255,0.6)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(hi[3]!.x + (hi[2]!.x - hi[3]!.x) * 0.15, hi[3]!.y + (hi[2]!.y - hi[3]!.y) * 0.15);
    ctx.lineTo(hi[0]!.x + (hi[1]!.x - hi[0]!.x) * 0.4, hi[0]!.y + (hi[1]!.y - hi[0]!.y) * 0.4);
    ctx.stroke();
    if (cracked) {
      // A star of cracks across the slab's top from its middle.
      const c = pt(cam, swScene(cx, cz, SW_GLASS_MID + SW_GLASS_T));
      ctx.strokeStyle = "rgba(255,255,255,0.95)";
      ctx.lineWidth = 1;
      for (let i = 0; i < 7; i++) {
        const ang = (i / 7) * Math.PI * 2 + 0.3;
        ctx.beginPath();
        ctx.moveTo(c.x, c.y);
        ctx.lineTo(c.x + Math.cos(ang) * 12, c.y + Math.sin(ang) * 4);
        ctx.lineTo(c.x + Math.cos(ang + 0.2) * 20, c.y + Math.sin(ang + 0.2) * 6);
        ctx.stroke();
      }
    }
  } else if (it.kind === SW_FAN) {
    // The gallery's desk fan, as large as its round post allows (CLAUDE.md rule 3): a wooden stand, a teal base and stem,
    // and its head facing along the stream: a teal motor behind, a chrome cage (rings and spokes) and three pale blades.
    const p = swItemAt(it, tick);
    const x = px(p.x);
    const z = px(p.z);
    const a = (p.ang / 65536) * Math.PI * 2;
    const fx = Math.cos(a);
    const fz = Math.sin(a);
    const stand: [number, number][] = [[x - 5.6, z - 5.6], [x + 5.6, z - 5.6], [x + 5.6, z + 5.6], [x - 5.6, z + 5.6]];
    prism(ctx, cam, stand, 0, SW_FAN_STAND_H, "#d2a266", "#b8864e", "#9e7040");
    const base: [number, number][] = [];
    for (let i = 0; i < 16; i++) base.push([x + Math.cos((i / 16) * Math.PI * 2) * 6.5, z + Math.sin((i / 16) * Math.PI * 2) * 6.5]);
    prism(ctx, cam, base, SW_FAN_STAND_H, SW_FAN_STAND_H + 3, "#3cc0b4", "#2fa6a0", "#268a84");
    const hy = SW_FAN_HEAD_Y;
    const neck0 = pt(cam, swScene(x, z, SW_FAN_STAND_H + 3));
    const neck1 = pt(cam, swScene(x, z, hy));
    ctx.strokeStyle = "#2fa6a0";
    ctx.lineWidth = Math.max(2, swPx(cam, swScene(x, z, hy), 3));
    ctx.beginPath();
    ctx.moveTo(neck0.x, neck0.y);
    ctx.lineTo(neck1.x, neck1.y);
    ctx.stroke();
    // The motor, behind the cage.
    const mo = pt(cam, swScene(x - fx * 3, z - fz * 3, hy));
    ctx.fillStyle = "#2fa6a0";
    ctx.beginPath();
    ctx.arc(mo.x, mo.y, Math.max(2, swPx(cam, swScene(x, z, hy), 4.5)), 0, Math.PI * 2);
    ctx.fill();
    // A ring of radius r across the stream, at `ahead` along it.
    const ring = (r: number, ahead: number) => {
      const out: { x: number; y: number }[] = [];
      for (let i = 0; i < 28; i++) {
        const t = (i / 28) * Math.PI * 2;
        const u = Math.cos(t) * r;
        out.push(pt(cam, swScene(x + fx * ahead - fz * u, z + fz * ahead + fx * u, hy + Math.sin(t) * r)));
      }
      return out;
    };
    const R = SW_FAN_HEAD_R;
    const hc = pt(cam, swScene(x + fx * 1.5, z + fz * 1.5, hy));
    // The blades: three pale fans turning (display only: their turn follows the round's tick).
    const rim = ring(R * 0.86, 1.5);
    ctx.fillStyle = "rgba(238,246,246,0.82)";
    for (let b = 0; b < 3; b++) {
      const k0 = (b * 9 + Math.floor(tick / 2)) % 28;
      ctx.beginPath();
      ctx.moveTo(hc.x, hc.y);
      for (let j = 0; j <= 6; j++) {
        const q = rim[(k0 + j) % 28]!;
        ctx.lineTo(q.x, q.y);
      }
      ctx.closePath();
      ctx.fill();
    }
    // The cage: rings and spokes in chrome.
    ctx.strokeStyle = "rgba(216,221,226,0.95)";
    ctx.lineWidth = 1;
    for (const f of [0.35, 0.65, 1]) {
      poly(ctx, ring(R * f, 2));
      ctx.stroke();
    }
    const outer = ring(R, 2);
    for (let i = 0; i < 28; i += 4) {
      ctx.beginPath();
      ctx.moveTo(hc.x, hc.y);
      ctx.lineTo(outer[i]!.x, outer[i]!.y);
      ctx.stroke();
    }
    ctx.fillStyle = "#2fa6a0";
    ctx.beginPath();
    ctx.arc(hc.x, hc.y, 2, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** The fans' streams for the 3D view's overlay (the 2D world draws each in its place among the things on the deck). */
export function drawSwishStreams(ctx: CanvasRenderingContext2D, state: Readonly<BinTossState>, size: CanvasSize): void {
  const s = state as SwState;
  if (!s.setups) return;
  const cam = swWorldCamera(size);
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, size.width, size.height - swBarHeight(size.height));
  ctx.clip();
  for (const it of swSetupNow(s).items) if (it.kind === SW_FAN) drawStream(ctx, cam, it, s.tick);
  ctx.restore();
}

/** The fan's stream: white wind lines along it (moving), at the ball's flying heights. */
function drawStream(ctx: CanvasRenderingContext2D, cam: CameraMatrices, it: SwItem, tick: number): void {
  const p = swItemAt(it, tick);
  const a = (p.ang / 65536) * Math.PI * 2;
  const c = Math.cos(a);
  const s = Math.sin(a);
  ctx.strokeStyle = "rgba(255,255,255,0.55)";
  ctx.lineWidth = 1.3;
  ctx.lineCap = "round";
  for (let i = 0; i < 7; i++) {
    const w = -SW_FAN_HALF + (i * SW_FAN_HALF * 2) / 6;
    const h = 64 + ((i * 17) % 40);
    const off = ((tick * 2 + i * 23) % (SW_FAN_LEN - 30)) + 10;
    const x0 = px(p.x) + c * off - s * w;
    const z0 = px(p.z) + s * off + c * w;
    const x1 = x0 + c * 22;
    const z1 = z0 + s * 22;
    const A = pt(cam, swScene(x0, z0, h));
    const B = pt(cam, swScene(x1, z1, h));
    ctx.beginPath();
    ctx.moveTo(A.x, A.y);
    ctx.lineTo(B.x, B.y);
    ctx.stroke();
  }
}

function drawCart(ctx: CanvasRenderingContext2D, cam: CameraMatrices, bx: number, bz: number): void {
  const r = SW_RIM_R + 4;
  prism(ctx, cam, [[bx - r, bz - r], [bx + r, bz - r], [bx + r, bz + r], [bx - r, bz + r]], 0, 4, "#9a6a3c", "#7c512b", "#6b4524");
  ctx.fillStyle = "#2a2220";
  for (const [dx, dz] of [[-r, -r], [r, -r]] as const) {
    const w = pt(cam, swScene(bx + dx, bz + dz, 2));
    const wr = swPx(cam, swScene(bx + dx, bz + dz, 2), 4);
    ctx.beginPath();
    ctx.arc(w.x, w.y, wr, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** The galvanised bucket: its body to the rim (collision: a round wall of the rim's radius), ribs, the rim and inside. */
function drawBucket(ctx: CanvasRenderingContext2D, cam: CameraMatrices, bx: number, bz: number, glow: number): void {
  const ring = (r: number, h: number) => {
    const out: { x: number; y: number }[] = [];
    for (let i = 0; i < 40; i++) {
      const a = (i / 40) * Math.PI * 2;
      out.push(pt(cam, swScene(bx + r * Math.cos(a), bz + r * Math.sin(a), h)));
    }
    return out;
  };
  const rim = ring(SW_RIM_R, SW_RIM_H);
  const foot = ring(SW_RIM_R - 2, 0);
  const xs = (pts: { x: number }[]): [number, number] => [Math.min(...pts.map((p) => p.x)), Math.max(...pts.map((p) => p.x))];
  const [rl, rr] = xs(rim);
  const [fl, fr] = xs(foot);
  const rimC = pt(cam, swScene(bx, bz, SW_RIM_H));
  const footC = pt(cam, swScene(bx, bz, 0));
  const ry = Math.max(...rim.map((p) => p.y)) - rimC.y;
  const fy = Math.max(...foot.map((p) => p.y)) - footC.y;
  // Shadow.
  ctx.fillStyle = "rgba(40,20,10,0.35)";
  ctx.beginPath();
  ctx.ellipse(footC.x + 6, footC.y + 2, (fr - fl) / 2 + 8, fy + 4, 0, 0, Math.PI * 2);
  ctx.fill();
  const g = ctx.createLinearGradient(rl, 0, rr, 0);
  g.addColorStop(0, "#6f7882");
  g.addColorStop(0.3, "#d9dee4");
  g.addColorStop(0.5, "#aab2bb");
  g.addColorStop(0.75, "#e4e8ec");
  g.addColorStop(1, "#7b848e");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(rl, rimC.y);
  ctx.lineTo(fl, footC.y);
  ctx.ellipse(footC.x, footC.y, (fr - fl) / 2, fy, 0, Math.PI, 0, true);
  ctx.lineTo(rr, rimC.y);
  ctx.closePath();
  ctx.fill();
  // Ribs.
  ctx.strokeStyle = "rgba(80,88,98,0.7)";
  ctx.lineWidth = 1.6;
  for (const h of [12, 28]) {
    const c = pt(cam, swScene(bx, bz, h));
    const k = h / SW_RIM_H;
    const w = ((fr - fl) / 2) * (1 - k) + ((rr - rl) / 2) * k;
    const e = fy * (1 - k) + ry * k;
    ctx.beginPath();
    ctx.ellipse(c.x, c.y, w, e, 0, 0, Math.PI);
    ctx.stroke();
  }
  // The inside and the rim.
  ctx.fillStyle = "#3b4048";
  ctx.beginPath();
  ctx.ellipse(rimC.x, rimC.y, (rr - rl) / 2, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = glow > 0 ? `rgba(255,214,90,${0.6 + 0.4 * glow})` : "#eef1f4";
  ctx.lineWidth = glow > 0 ? 3.2 : 2.4;
  ctx.stroke();
}

function drawBall(ctx: CanvasRenderingContext2D, cam: CameraMatrices, p: Vec3): void {
  // Shadow on the deck.
  const sh = pt(cam, [p[0], 0, p[2]]);
  const sr = swPx(cam, [p[0], 0, p[2]], SW_BALL_R);
  ctx.fillStyle = "rgba(30,16,8,0.3)";
  ctx.beginPath();
  ctx.ellipse(sh.x, sh.y, sr, sr * 0.35, 0, 0, Math.PI * 2);
  ctx.fill();
  const c = pt(cam, p);
  const r = swPx(cam, p, SW_BALL_R);
  const g = ctx.createRadialGradient(c.x - r * 0.35, c.y - r * 0.35, r * 0.1, c.x, c.y, r);
  g.addColorStop(0, "#ffffff");
  g.addColorStop(0.7, "#efece6");
  g.addColorStop(1, "#bdb7ad");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(c.x, c.y, r, 0, Math.PI * 2);
  ctx.fill();
  // Red stitches.
  ctx.strokeStyle = "#d33b3b";
  ctx.lineWidth = Math.max(0.8, r * 0.08);
  ctx.beginPath();
  ctx.arc(c.x - r * 0.95, c.y, r * 0.75, -0.9, 0.9);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(c.x + r * 0.95, c.y, r * 0.75, Math.PI - 0.9, Math.PI + 0.9);
  ctx.stroke();
}

/** Win and loss light: 1 normal, more on a win, 0 on a loss. */
function lightOf(s: SwState): number {
  const fin = finishWords(s);
  if (!fin) return 1;
  return fin.win ? 1.6 : 0;
}

/** The sky, the wheel and the sea above the rail's foot (the 3D view paints its backdrop with this). */
export function drawSwishBackdrop(ctx: CanvasRenderingContext2D, size: CanvasSize, tick: number, light: number): void {
  const bar = swBarHeight(size.height);
  const cam = swWorldCamera(size);
  const hz = swHorizon(cam);
  const foot = pt(cam, swScene(0, SW_RAIL_Z, 0)).y;
  drawSky(ctx, size.width, hz, tick);
  drawWheel(ctx, size.width, hz, tick, Math.min(1, light));
  drawSea(ctx, size.width, hz, foot, Math.min(1, light));
  ctx.fillStyle = "#7c5234";
  ctx.fillRect(0, foot, size.width, size.height - bar - foot);
  ctx.fillStyle = "#0b0a10";
  ctx.fillRect(0, size.height - bar, size.width, bar);
}

export function drawSwishWorld(ctx: CanvasRenderingContext2D, state: BinTossState, size: CanvasSize, view: SwView): void {
  const s = state as SwState;
  const bar = swBarHeight(size.height);
  const W = size.width;
  const wh = size.height - bar;
  const cam = swWorldCamera(size);
  const hz = swHorizon(cam);
  const foot = pt(cam, swScene(0, SW_RAIL_Z, 0)).y;
  const light = lightOf(s);
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, W, wh);
  ctx.clip();
  drawSky(ctx, W, hz, s.tick);
  drawWheel(ctx, W, hz, s.tick, Math.min(1, light));
  drawSea(ctx, W, hz, foot, Math.min(1, light));
  drawDeck(ctx, cam, W, foot, wh);
  drawRail(ctx, cam, W, light);
  const setup = swSetupNow(s);
  const tick = s.tick;
  // Things on the deck, far to near.
  const bk = swBucketAt(setup, tick);
  const cracked = (s.ball?.glass ?? 0) >= 1 && (s.phase === SW_FLY || s.phase === SW_SHOW || s.phase === SW_DONE);
  const last = s.throws.at(-1);
  const glowing = (s.phase === SW_SHOW || s.phase === SW_DONE) && last?.in ? 1 : 0;
  const things: { z: number; draw: () => void }[] = [];
  for (const it of setup.items) {
    const p = swItemAt(it, tick);
    if (it.kind === SW_FAN) things.push({ z: px(p.z) - SW_FAN_LEN, draw: () => drawStream(ctx, cam, it, tick) });
    things.push({ z: px(p.z), draw: () => drawItem(ctx, cam, it, tick, it.kind === SW_GLASS && cracked) });
  }
  things.push({
    z: px(bk.z),
    draw: () => {
      if (setup.per) drawCart(ctx, cam, px(bk.x), px(bk.z));
      drawBucket(ctx, cam, px(bk.x), px(bk.z), glowing);
    },
  });
  const ball = swBallPoint(s);
  if (ball) things.push({ z: -ball[2] - 0.01, draw: () => drawBall(ctx, cam, ball) });
  things.sort((a, b) => b.z - a.z);
  for (const t of things) t.draw();
  // A loss dims the boardwalk.
  if (light === 0) {
    ctx.fillStyle = "rgba(14,6,12,0.42)";
    ctx.fillRect(0, 0, W, wh);
  }
  ctx.restore();
  void view;
}

/* ================================= The overlay ================================= */

function pill(ctx: CanvasRenderingContext2D, x: number, y: number, parts: { t: string; c: string; w: number }[], align: "left" | "right"): void {
  const widths = parts.map((p) => {
    ctx.font = `${p.w} ${p.w >= 800 ? 13 : 12}px ${FONT}`;
    return ctx.measureText(p.t).width;
  });
  const w = widths.reduce((a, b) => a + b, 0) + 5 * (parts.length - 1) + 22;
  const left = align === "left" ? x : x - w;
  ctx.fillStyle = "rgba(20,16,22,0.82)";
  ctx.beginPath();
  ctx.roundRect(left, y, w, 26, 13);
  ctx.fill();
  let cx = left + 11;
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  parts.forEach((p, i) => {
    ctx.font = `${p.w} ${p.w >= 800 ? 13 : 12}px ${FONT}`;
    ctx.fillStyle = p.c;
    ctx.fillText(p.t, cx, y + 13.5);
    cx += widths[i]! + 5;
  });
}

/** A value tag: dark with white words, or gold for a called item (its parts: the word, the value, the name). */
/** Tags placed this frame (a new one that would overlap moves up clear of them). */
let placed: { l: number; r: number; t: number; b: number }[] = [];

function tag(ctx: CanvasRenderingContext2D, x: number, y: number, parts: { t: string; c?: string }[], kind: "dark" | "gold" | "cyan" | "orange"): void {
  ctx.font = `800 12px ${FONT}`;
  const widths = parts.map((p) => ctx.measureText(p.t).width);
  const w = widths.reduce((a, b) => a + b, 0) + 4 * (parts.length - 1) + 18;
  const left = Math.max(4, Math.min(ctx.canvas.width / (ctx.getTransform().a || 1) - w - 4, x - w / 2));
  for (let k = 0; k < 6 && placed.some((p) => left < p.r + 3 && left + w > p.l - 3 && y - 11 < p.b + 2 && y + 11 > p.t - 2); k++) y -= 25;
  placed.push({ l: left, r: left + w, t: y - 11, b: y + 11 });
  ctx.fillStyle = kind === "gold" ? "rgba(240,206,128,0.95)" : kind === "cyan" ? "rgba(20,30,40,0.88)" : kind === "orange" ? "rgba(40,18,10,0.88)" : "rgba(20,16,22,0.86)";
  ctx.beginPath();
  ctx.roundRect(left, y - 11, w, 22, 11);
  ctx.fill();
  let cx = left + 9;
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  parts.forEach((p, i) => {
    ctx.fillStyle = p.c ?? (kind === "gold" ? "#3a2405" : kind === "cyan" ? CYAN : kind === "orange" ? ORANGE : "#ffffff");
    ctx.fillText(p.t, cx, y + 0.5);
    cx += widths[i]! + 4;
  });
}

/** An item's value as its tag shows it ("+10", "×2"). */
export function swValueText(kind: number): string {
  return kind === SW_GLASS ? "×2" : `+${SW_ITEMS[kind]!.value}`;
}

/** An item's short name for the Call switch ("Pad", "Glass", …). */
export function swItemLabel(kind: number): string {
  const n = SW_ITEMS[kind]!.name;
  return n[0]!.toUpperCase() + n.slice(1);
}

/** The Call switch's labels for a set-up: "No call" (not on binRev 10's Expert), then each call ("Fan + pad" for a combo). */
export function swCallLabels(setup: SwSetup, level: SwLevel, route = false): { call: number; label: string }[] {
  const out: { call: number; label: string }[] = [];
  if (route || !SW_LEVELS[level].combos) out.push({ call: 0, label: "No call" });
  setup.calls.forEach((c, i) => {
    const names = c.map((k) => SW_ITEMS[setup.items[k]!.kind]!.name);
    const label = names.length > 1 ? `${swItemLabel(setup.items[c[0]!]!.kind)} + ${names.slice(1).join(" + ")}` : swItemLabel(setup.items[c[0]!]!.kind);
    out.push({ call: i + 1, label });
  });
  return out;
}

/** The Call switch's segments (canvas px), for drawing and for the stage's taps. */
export function swCallChips(size: { width: number; height: number }, s: SwState, level: SwLevel): { x: number; y: number; w: number; h: number; call: number; label: string }[] {
  const bar = swBarHeight(size.height);
  const wh = size.height - bar;
  const labels = swCallLabels(swSetupNow(s), level, routes(s));
  const ctxW = (t: string) => t.length * 7.4 + 26;
  const labelW = 44;
  const natural = labels.map((l) => Math.max(56, ctxW(l.label)));
  // binRev 11 can offer five (No call, three items, a two-item call): drawn in the width there is, the words shrinking to fit.
  const room = size.width - 16 - 8 - labelW;
  const wide = natural.reduce((a, b) => a + b, 0);
  const widths = routes(s) && wide > room ? natural.map((w) => (w * room) / wide) : natural;
  const total = widths.reduce((a, b) => a + b, 0) + 8 + labelW;
  let x = Math.max(8, (size.width - total) / 2) + labelW;
  const y = wh + (bar >= 112 ? 18 : 12);
  return labels.map((l, i) => {
    const r = { x: x + 4, y: y + 4, w: widths[i]!, h: 36, call: l.call, label: l.label };
    x += widths[i]!;
    return r;
  });
}

function currentStreak(s: SwState): number {
  let n = 0;
  for (let i = s.throws.length - 1; i >= 0 && s.throws[i]!.in; i--) n++;
  return n;
}

function finishWords(s: SwState): { big: string; small: string; win: boolean } | null {
  if (!s.ended) return null;
  const t = swTotals(s);
  const last = s.throws.at(-1);
  const calledWord = `${t.called} called ${routes(s) ? "shot" : "bank"}${t.called === 1 ? "" : "s"}`;
  if (routes(s) && sw11Points(s) >= SW11_FULL) return { big: "Full marks!", small: `${t.baskets} of ${t.throws} in, ${calledWord}`, win: true };
  const tenWord = t.baskets === SW_THROWS ? "Ten from ten" : `${t.baskets} from ten`;
  if (s.ended === 1 && last?.in) {
    return { big: last.called ? "Called it!" : t.baskets === SW_THROWS ? "Ten from ten!" : "Sunk it!", small: `${tenWord}, ${calledWord}`, win: true };
  }
  if (s.ended === 1 && last) {
    if (last.crack) return { big: last.rim ? "Rimmed out" : "Cracked", small: routes(s) ? "The glass broke on its second bank" : "The glass cracked on its second bank", win: false };
    if (last.rim) return { big: "Rimmed out", small: `${tenWord}, ${calledWord}`, win: false };
    return { big: "Missed", small: `${tenWord}, ${calledWord}`, win: false };
  }
  return { big: "All thrown", small: `${t.throws} of ${SW_THROWS} thrown, ${t.baskets} in`, win: false };
}

function bigWords(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, maxW: number, win: boolean): void {
  let size = 46;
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
  g.addColorStop(1, win ? SW_GOLD : "#ff5a6e");
  ctx.fillStyle = g;
  ctx.fillText(text, x, y);
}

/** The bank spot on an item (the middle of the face toward the bucket, at the band's middle): the called reticle. */
function bankSpot(it: SwItem, tick: number, bucket: { x: number; z: number }): Vec3 {
  const p = swItemAt(it, tick);
  const k = SW_ITEMS[it.kind]!;
  const x = px(p.x);
  const z = px(p.z);
  if (it.kind === SW_FAN) return swScene(x, z, k.h1 - k.hw);
  const a = (p.ang / 65536) * Math.PI * 2;
  const nx = -Math.sin(a);
  const nz = Math.cos(a);
  const side = (px(bucket.x) - x) * nx + (px(bucket.z) - z) * nz >= 0 ? 1 : -1;
  const h = it.kind === SW_GLASS ? (k.h0 + k.h1) / 2 : Math.min(k.h1 - 14, 60);
  return swScene(x + nx * side * (k.hd + 0.5), z + nz * side * (k.hd + 0.5), h);
}

function reticle(ctx: CanvasRenderingContext2D, c: { x: number; y: number }, r: number): void {
  ctx.save();
  ctx.strokeStyle = SW_GOLD;
  ctx.shadowColor = "rgba(255,210,90,0.9)";
  ctx.shadowBlur = 6;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(c.x, c.y, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(c.x - r - 5, c.y);
  ctx.lineTo(c.x - r * 0.4, c.y);
  ctx.moveTo(c.x + r * 0.4, c.y);
  ctx.lineTo(c.x + r + 5, c.y);
  ctx.moveTo(c.x, c.y - r - 5);
  ctx.lineTo(c.x, c.y - r * 0.4);
  ctx.moveTo(c.x, c.y + r * 0.4);
  ctx.lineTo(c.x, c.y + r + 5);
  ctx.stroke();
  ctx.fillStyle = SW_GOLD;
  ctx.beginPath();
  ctx.arc(c.x, c.y, 2.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function arrow2(ctx: CanvasRenderingContext2D, a: { x: number; y: number }, b: { x: number; y: number }, colour: string): void {
  ctx.strokeStyle = colour;
  ctx.fillStyle = colour;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(a.x, a.y);
  ctx.lineTo(b.x, b.y);
  ctx.stroke();
  for (const [p, q] of [[a, b], [b, a]] as const) {
    const ang = Math.atan2(p.y - q.y, p.x - q.x);
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.lineTo(p.x - Math.cos(ang - 0.5) * 8, p.y - Math.sin(ang - 0.5) * 8);
    ctx.lineTo(p.x - Math.cos(ang + 0.5) * 8, p.y - Math.sin(ang + 0.5) * 8);
    ctx.closePath();
    ctx.fill();
  }
}

/** binRev 12's line in the bar: what the throw in hand is worth and what to do next. */
function flickHint(s: SwState, view: SwView): string {
  const setup = swSetupNow(s);
  const name = (i: number) => SW_ITEMS[setup.items[i]!.kind]!.name;
  if (s.phase !== SW_READY) return s.call ? `Called: ${setup.calls[s.call - 1]!.map(name).join(", then ")}` : "No call";
  const next = setup.calls.find((c) => c.length > view.pick.length && view.pick.length > 0 && view.pick.every((i, k) => i === c[k]));
  if (view.call && next) return `Flick for ${SW11_POINTS.single}, or tap the ${name(next[view.pick.length]!)} too for ${SW11_POINTS.double}`;
  if (view.call) return `Flick it off the ${view.pick.map(name).join(", then the ")}, for ${view.pick.length > 1 ? SW11_POINTS.double : SW11_POINTS.single}`;
  if (next) return `Now tap the ${name(next[view.pick.length]!)}: the two together pay ${SW11_POINTS.double}`;
  return "Tap an object to call it, then flick the ball";
}

/** The controls bar's one line. */
export function swHint(s: SwState, view: SwView): string {
  if (s.ended) return "Round over";
  const setup = swSetupNow(s);
  if (flicks(s)) return flickHint(s, view);
  const L = SW_LEVELS[view.level];
  const call = setup.calls[view.call - 1];
  if (call && call.length > 1) {
    const names = call.map((k) => SW_ITEMS[setup.items[k]!.kind]!.name);
    if (routes(s)) return `Called: ${names.join(", then ")}, then in for ${SW11_POINTS.double}`;
    return `Combo called: ${names.join(" then ")}${setup.per ? ", then the cart" : ""}`;
  }
  if (call) {
    const it = setup.items[call[0]!]!;
    if (routes(s) && it.kind === SW_GLASS) return `Called: the glass. ${SW11_POINTS.single} if you sink it; it breaks on a second bank`;
    if (it.kind === SW_GLASS) return "Called: the glass shelf. It cracks after one bank";
    if (it.kind === SW_FAN) return `The fan pushes ${swItemAt(it, s.tick).ang > 16384 && swItemAt(it, s.tick).ang < 49152 ? "left: aim right" : "right: aim left"} of the bucket`;
    if (routes(s)) return `Called: the ${SW_ITEMS[it.kind]!.name}. Bank off it and sink it for ${SW11_POINTS.single}`;
    return `Called: the ${SW_ITEMS[it.kind]!.name}. Bank off it and sink it for +${SW_CALLED_EACH}`;
  }
  if (routes(s)) return `No call: ${SW11_POINTS.direct} straight in, ${SW11_POINTS.uncalled} off an item. Tap Call for ${SW11_POINTS.single} or more`;
  if (view.level === "easy") return "Long aim guide on: the dots show your throw";
  if (view.level === "hard") {
    const mv = setup.items.find((it) => it.mv);
    return mv ? `Short guide: read the ${mv.kind === SW_GLASS ? "shelf's slide" : mv.kind === SW_FAN ? "fan's swing" : `${SW_ITEMS[mv.kind]!.name}'s slide`} yourself` : "Short guide: read the set-up yourself";
  }
  if (L.combos) return "Bank points count only on a called shot";
  return "Tap Call first to call your bank for more";
}

/** binRev 12: the ring round a held ball and, on the first throw, what to do. */
function drawFlickCoach(ctx: CanvasRenderingContext2D, cam: CameraMatrices, s: SwState, view: SwView, ball: { x: number; y: number }, W: number, wh: number): void {
  const r = swPx(cam, swScene(0, 0, SW_H0), SW_BALL_R);
  if (view.held) {
    ctx.strokeStyle = SW_GOLD;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(ball.x, ball.y, r + 6, 0, Math.PI * 2);
    ctx.stroke();
    return;
  }
  if (s.throwIndex !== 0) return;
  const y = wh * 0.165;
  ctx.fillStyle = "rgba(28,22,30,0.84)";
  ctx.beginPath();
  ctx.roundRect(W * 0.08, y - 4, W * 0.84, 78, 14);
  ctx.fill();
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#ffffff";
  ctx.font = `800 15px ${FONT}`;
  ctx.fillText(view.pick.length ? "Now flick the ball at it" : "Tap an object to call it", W / 2, y + 16);
  ctx.fillStyle = "#e3dbe6";
  ctx.font = `600 12px ${FONT}`;
  ctx.fillText(view.pick.length ? "The ball goes the way you flick." : "Then flick the ball at it, to bounce in.", W / 2, y + 37);
  ctx.fillText("A faster flick goes further.", W / 2, y + 54);
  if (!view.pick.length) return;
  // The flick shown: a short stroke up from the ball that runs again every second.
  const run = ((s.tick % 60) / 60) * 1.4;
  const len = Math.min(1, run) * 80;
  ctx.strokeStyle = `rgba(255,255,255,${run > 1 ? Math.max(0, 1 - (run - 1) * 2.5) : 0.95})`;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(ball.x, ball.y - r - 4);
  ctx.lineTo(ball.x, ball.y - r - 4 - len);
  ctx.moveTo(ball.x - 8, ball.y - r + 6 - len);
  ctx.lineTo(ball.x, ball.y - r - 4 - len);
  ctx.lineTo(ball.x + 8, ball.y - r + 6 - len);
  ctx.stroke();
}

/** binRev 12: the bar's top line: the objects called, in order, and what sinking the ball that way pays. */
function drawCallPath(ctx: CanvasRenderingContext2D, s: SwState, called: readonly number[], W: number, wh: number, bar: number): void {
  const setup = swSetupNow(s);
  const names = called.map((i, k) => `${k + 1} ${swItemLabel(setup.items[i]!.kind)}`);
  const text = names.length ? `${names.join("  ›  ")}  ›  bucket` : "No call yet";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = names.length ? SW_GOLD : "#ffffff";
  let fs = 18;
  ctx.font = `800 ${fs}px ${FONT}`;
  while (ctx.measureText(text).width > W - 24 && fs > 11) ctx.font = `800 ${--fs}px ${FONT}`;
  ctx.fillText(text, W / 2, wh + bar * 0.36);
}

/** Everything over the world (both modes) and the controls bar under it. */
export function drawSwishOverlay(ctx: CanvasRenderingContext2D, state: BinTossState, size: CanvasSize, view: SwView): void {
  const s = state as SwState;
  view.size = { width: size.width, height: size.height };
  view.last = s;
  placed = [];
  swSyncCall(s, view);
  const bar = swBarHeight(size.height);
  const wh = size.height - bar;
  const cam = swWorldCamera(size);
  const W = size.width;
  const setup = swSetupNow(s);
  const guide = swGuideTicks(s.rev, view.level);
  const live = s.ended === 0;
  const tick = s.tick;
  const bk = swBucketAt(setup, tick);
  // The call shown: the one picked while the ball is in hand, the one thrown after.
  const call = s.phase === SW_READY ? view.call : s.call;
  const called = flicks(s) && s.phase === SW_READY ? view.pick : (setup.calls[call - 1] ?? []);
  const hand = flicks(s);

  // The pills.
  const throwNo = Math.min(SW_THROWS, s.throwIndex + 1);
  pill(ctx, 10, 10, [{ t: "Throw", c: "#ffffff", w: 700 }, { t: String(throwNo), c: "#ffffff", w: 800 }, { t: `of ${SW_THROWS}`, c: "#ffffff", w: 700 }], "left");
  const streak = currentStreak(s);
  const mover = setup.items.find((it) => it.mv);
  if (routes(s) && called.length) pill(ctx, W - 10, 10, [{ t: "Called", c: "#ffffff", w: 700 }, { t: called.map((i) => SW_ITEMS[setup.items[i]!.kind]!.name).join(", "), c: SW_GOLD, w: 800 }], "right");
  else if (routes(s) && (setup.per || mover)) pill(ctx, W - 10, 10, [{ t: "Moving", c: "#ff5a6e", w: 800 }, { t: setup.per ? "bucket" : mover!.kind === SW_GLASS ? "shelf" : SW_ITEMS[mover!.kind]!.name, c: "#ffffff", w: 800 }], "right");
  else if (routes(s)) pill(ctx, W - 10, 10, [{ t: "No call", c: "#ffffff", w: 800 }], "right");
  else if (view.level === "expert") pill(ctx, W - 10, 10, [{ t: "Calls only", c: "#ffffff", w: 800 }], "right");
  else if (view.level === "hard" && mover) pill(ctx, W - 10, 10, [{ t: "Moving", c: "#ff5a6e", w: 800 }, { t: mover.kind === SW_GLASS ? "shelf" : SW_ITEMS[mover.kind]!.name, c: "#ffffff", w: 800 }], "right");
  else if (streak >= 3) pill(ctx, W - 10, 10, [{ t: "Streak", c: "#ffffff", w: 700 }, { t: String(streak), c: CYAN, w: 800 }], "right");
  else if (called.length) pill(ctx, W - 10, 10, [{ t: "Called", c: "#ffffff", w: 700 }, { t: SW_ITEMS[setup.items[called[0]!]!.kind]!.name, c: SW_GOLD, w: 800 }], "right");
  else if (view.level === "easy") pill(ctx, W - 10, 10, [{ t: "One item", c: "#ffffff", w: 800 }], "right");
  else pill(ctx, W - 10, 10, [{ t: "Set-up", c: "#ffffff", w: 700 }, { t: "bank", c: "#ffffff", w: 800 }], "right");

  if (live) {
    const plain = routes(s);
    const crowded = SW_LEVELS[view.level].items >= 3;
    // Value tags over each item; the called one gold with its reticle on the bank spot.
    setup.items.forEach((it, i) => {
      const k = SW_ITEMS[it.kind]!;
      const p = swItemAt(it, tick);
      const at = pt(cam, swScene(px(p.x), px(p.z), k.h1 + 16));
      const pos = called.indexOf(i);
      const value = swValueText(it.kind);
      if (pos >= 0) {
        const word = called.length > 1 && pos > 0 ? "Then" : "Called";
        tag(ctx, at.x, at.y, hand ? [{ t: String(pos + 1) }, { t: k.name }] : plain ? [{ t: word }, { t: k.name }] : [{ t: word }, { t: value }, ...(crowded ? [] : [{ t: k.name }])], "gold");
        const spot = pt(cam, bankSpot(it, tick, bk));
        reticle(ctx, spot, Math.max(7, swPx(cam, bankSpot(it, tick, bk), 7)));
      } else if (hand && view.refused?.item === i && s.phase === SW_READY && tick - view.refused.tick < 70) tag(ctx, at.x, at.y, [{ t: "No call here" }], "orange");
      else if (plain) tag(ctx, at.x, at.y, [{ t: k.name }], "dark");
      else tag(ctx, at.x, at.y, crowded ? [{ t: value }] : [{ t: value, c: it.kind === SW_GLASS ? CYAN : "#ffffff" }, { t: k.name }], "dark");
      // Moving items: the slide's arrows, the fan's swing.
      if (it.mv === 1) {
        const a = (it.ang / 65536) * Math.PI * 2;
        const x = px(it.x);
        const z = px(it.z);
        const A = pt(cam, swScene(x - Math.cos(a) * (k.hw + 22), z - Math.sin(a) * (k.hw + 22), k.h1 + 2));
        const B = pt(cam, swScene(x + Math.cos(a) * (k.hw + 22), z + Math.sin(a) * (k.hw + 22), k.h1 + 2));
        arrow2(ctx, A, B, ORANGE);
      } else if (it.mv === 2) {
        const c = pt(cam, swScene(px(it.x), px(it.z), k.h1 + 2));
        ctx.setLineDash([4, 4]);
        ctx.strokeStyle = ORANGE;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(c.x, c.y + 10, 24, Math.PI * 1.15, Math.PI * 1.85);
        ctx.stroke();
        ctx.setLineDash([]);
      }
    });
    // The bucket's tag (Normal, after the first throw) and the cart's.
    if (setup.per) {
      const c = pt(cam, swScene(px(bk.x), px(bk.z) - SW_RIM_R - 10, 0));
      const A = pt(cam, swScene(px(setup.bx) - 26, px(bk.z) - SW_RIM_R - 10, 0));
      const B = pt(cam, swScene(px(setup.bx) + 26, px(bk.z) - SW_RIM_R - 10, 0));
      arrow2(ctx, { x: A.x - 20, y: A.y }, { x: B.x + 20, y: B.y }, ORANGE);
      tag(ctx, c.x, c.y + 16, [{ t: "Rolling cart" }], "orange");
    } else if (!plain && view.level === "normal" && s.throwIndex > 0 && setup.items.length < 3) {
      const c = pt(cam, swScene(px(bk.x), px(bk.z), SW_RIM_H + 30));
      tag(ctx, c.x, c.y, [{ t: "Bucket" }, { t: "10" }], "dark");
    }
    // The fan's push while the ball is in its stream.
    if (s.phase === SW_FLY && s.ball) {
      const fan = setup.items.findIndex((it) => it.kind === SW_FAN);
      if (fan >= 0 && s.ball.order.includes(fan) && s.ball.h < 200 * 256) {
        const b = pt(cam, swScene(px(s.ball.x), px(s.ball.z), px(s.ball.h)));
        tag(ctx, b.x - 30, b.y + 4, [{ t: "Push" }], "cyan");
      }
    }
    // A basket's points as it drops in.
    const last = s.throws.at(-1);
    if (s.phase === SW_SHOW && last?.in) {
      const c = pt(cam, swScene(px(bk.x), px(bk.z), SW_RIM_H + 34 + (tick - s.phaseTick) * 0.6));
      tag(ctx, c.x, c.y, [{ t: plain ? `+${sw11ThrowPoints(s, s.throws.length - 1)}` : `+${10 + last.bank + (last.called ? SW_CALLED_EACH : 0)}` }], "gold");
    }
    // binRev 12: how a missed flick missed, where it came down (there is no aim line to learn from).
    if (hand && s.phase === SW_SHOW && last && !last.in && s.ball && !last.crack) {
      const off = px(s.ball.z) - px(bk.z);
      const c = pt(cam, swScene(px(s.ball.x), px(s.ball.z), Math.max(0, px(s.ball.h)) + 26));
      tag(ctx, Math.max(40, Math.min(W - 40, c.x)), Math.max(60, c.y), [{ t: last.rim ? "Off the rim" : off < -SW_RIM_R ? "Short" : off > SW_RIM_R ? "Long" : "Wide" }], "dark");
    }
    // The cracked glass.
    if (s.phase !== SW_READY && (s.ball?.glass ?? 0) >= 2) {
      const g = setup.items.find((it) => it.kind === SW_GLASS);
      if (g) {
        const c = pt(cam, swScene(px(swItemAt(g, tick).x), px(swItemAt(g, tick).z), SW_ITEMS[SW_GLASS]!.h1 + 40));
        tag(ctx, c.x, c.y, [{ t: "Cracked", c: "#ff5a6e" }], "dark");
      }
    }
    const ball = pt(cam, swScene(0, 0, SW_H0));
    if (s.phase === SW_READY) {
      // The drag: dotted from the finger to the ball and a ring at the finger; the aim guide's dots (the sim's own flight
      // for the level's guide length, display only).
      if (hand) drawFlickCoach(ctx, cam, s, view, ball, W, wh);
      else if (view.drag) {
        const { from, to } = view.drag;
        ctx.fillStyle = "rgba(255,255,255,0.9)";
        const n = Math.max(2, Math.round(Math.hypot(to.x - from.x, to.y - from.y) / 9));
        for (let i = 1; i < n; i++) {
          ctx.beginPath();
          ctx.arc(from.x + ((to.x - from.x) * i) / n, from.y + ((to.y - from.y) * i) / n, 2.4, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.strokeStyle = "rgba(255,255,255,0.95)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(to.x, to.y, 12, 0, Math.PI * 2);
        ctx.stroke();
        if (view.aim && guide > 0) {
          const path = swGuide(s, view.aim.vx, view.aim.vz, guide);
          path.forEach((q, i) => {
            if (i % 3) return;
            const p = pt(cam, swScene(px(q.x), px(q.z), px(q.h)));
            ctx.fillStyle = `rgba(255,255,255,${0.95 - (i / Math.max(1, path.length)) * 0.5})`;
            ctx.beginPath();
            ctx.arc(p.x, p.y, 2.6, 0, Math.PI * 2);
            ctx.fill();
          });
        }
      } else if (s.throwIndex === 0) {
        // The coach on the first throw (frame 01): the card, the arrow to the item and the drag's dotted line.
        const y = wh * 0.165;
        ctx.fillStyle = "rgba(28,22,30,0.84)";
        ctx.beginPath();
        ctx.roundRect(W * 0.1, y - 4, W * 0.8, 78, 14);
        ctx.fill();
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillStyle = "#ffffff";
        ctx.font = `800 15px ${FONT}`;
        ctx.fillText("Drag back from the ball, let go", W / 2, y + 16);
        ctx.fillStyle = "#e3dbe6";
        ctx.font = `600 12px ${FONT}`;
        ctx.fillText("Bank off an item to reach the bucket. Tap Call", W / 2, y + 37);
        ctx.fillText("first to call your bank for more.", W / 2, y + 54);
        const it = setup.items[0];
        if (it) {
          const k = SW_ITEMS[it.kind]!;
          const p = swItemAt(it, tick);
          const t = pt(cam, swScene(px(p.x), px(p.z), Math.min(k.h1, 70)));
          const ang = Math.atan2(t.y - ball.y, t.x - ball.x);
          const len = Math.min(110, Math.hypot(t.x - ball.x, t.y - ball.y) * 0.6);
          const e = { x: ball.x + Math.cos(ang) * len, y: ball.y + Math.sin(ang) * len };
          ctx.strokeStyle = "#ffffff";
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(ball.x, ball.y);
          ctx.lineTo(e.x, e.y);
          ctx.stroke();
          ctx.fillStyle = "#ffffff";
          ctx.beginPath();
          ctx.moveTo(e.x + Math.cos(ang) * 9, e.y + Math.sin(ang) * 9);
          ctx.lineTo(e.x + Math.cos(ang + 2.5) * 9, e.y + Math.sin(ang + 2.5) * 9);
          ctx.lineTo(e.x + Math.cos(ang - 2.5) * 9, e.y + Math.sin(ang - 2.5) * 9);
          ctx.closePath();
          ctx.fill();
        }
        ctx.fillStyle = "rgba(255,255,255,0.92)";
        const r = swPx(cam, swScene(0, 0, SW_H0), SW_BALL_R);
        for (let i = 1; i <= 7; i++) {
          ctx.beginPath();
          ctx.arc(ball.x + i * 1.2, ball.y + r + i * 11, 2.4, 0, Math.PI * 2);
          ctx.fill();
        }
        const ring = { x: ball.x + 10, y: ball.y + r + 92 };
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(ring.x, ring.y, 13, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(ring.x, ring.y, 5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // The finish in the world: big words and the edge (gold for a win, red for a loss).
  const fin = finishWords(s);
  if (fin) {
    bigWords(ctx, fin.big, W / 2, wh * 0.6, W - 40, fin.win);
    ctx.font = `700 13px ${FONT}`;
    ctx.fillStyle = fin.win ? "#fff3cf" : "#ffe1e5";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(fin.small, W / 2, wh * 0.6 + 32);
    if (fin.win) {
      // Gold sparks rising from the bucket.
      const c = pt(cam, swScene(px(bk.x), px(bk.z), SW_RIM_H));
      for (let i = 0; i < 26; i++) {
        const k = (i * 37) % 26;
        const up = ((tick * 1.5 + i * 13) % 120) + 10;
        ctx.fillStyle = `rgba(255,${200 + (k % 4) * 12},90,${1 - up / 140})`;
        ctx.beginPath();
        ctx.arc(c.x + Math.sin(i * 2.1) * (10 + up * 0.35), c.y - up, 1.6 + (k % 3), 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      const g = setup.items.find((it) => it.kind === SW_GLASS);
      if (g && s.throws.at(-1)?.crack) {
        const c = pt(cam, swScene(px(swItemAt(g, tick).x), px(swItemAt(g, tick).z), SW_ITEMS[SW_GLASS]!.h1 + 34));
        tag(ctx, c.x, c.y, [{ t: "Cracked" }], "dark");
      }
    }
    ctx.strokeStyle = fin.win ? SW_GOLD : LOSS_RED;
    ctx.lineWidth = 4;
    ctx.strokeRect(2, 2, W - 4, wh - 4);
  }

  // The controls bar: the Call switch and a hint.
  ctx.fillStyle = "#0b0a10";
  ctx.fillRect(0, wh, W, bar);
  ctx.fillStyle = "rgba(255,255,255,0.08)";
  ctx.fillRect(0, wh, W, 1);
  const chips = flicks(s) ? [] : swCallChips(size, s, view.level);
  if (flicks(s)) drawCallPath(ctx, s, called, W, wh, bar);
  if (chips.length) {
    const first = chips[0]!;
    const lastChip = chips[chips.length - 1]!;
    ctx.fillStyle = "#ffffff";
    ctx.font = `800 13px ${FONT}`;
    ctx.textAlign = "right";
    ctx.textBaseline = "middle";
    ctx.fillText("Call", first.x - 12, first.y + first.h / 2);
    ctx.fillStyle = "#17151d";
    ctx.beginPath();
    ctx.roundRect(first.x - 4, first.y - 4, lastChip.x + lastChip.w - first.x + 8, first.h + 8, 12);
    ctx.fill();
    const shown = s.phase === SW_READY ? view.call : s.call;
    for (const c of chips) {
      const on = c.call === shown;
      if (on) {
        ctx.fillStyle = "#f4f2f7";
        ctx.beginPath();
        ctx.roundRect(c.x, c.y, c.w, c.h, 9);
        ctx.fill();
      }
      ctx.fillStyle = on ? "#141218" : "#9a93a6";
      let fs = 14;
      ctx.font = `800 ${fs}px ${FONT}`;
      while (ctx.measureText(c.label).width > c.w - 10 && fs > 10) {
        fs -= 1;
        ctx.font = `800 ${fs}px ${FONT}`;
      }
      ctx.textAlign = "center";
      ctx.fillText(c.label, c.x + c.w / 2, c.y + c.h / 2 + 0.5);
    }
  }
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  let hs = 12;
  const hint = swHint(s, view);
  ctx.font = `600 ${hs}px ${FONT}`;
  while (ctx.measureText(hint).width > W - 24 && hs > 10) {
    hs -= 1;
    ctx.font = `600 ${hs}px ${FONT}`;
  }
  ctx.fillStyle = "#cfc6d6";
  ctx.fillText(hint, W / 2, wh + bar * (bar >= 112 ? 0.74 : 0.78));
}

/** The whole picture in 2D (the fallback): the world and the overlay. */
export function drawSwish(ctx: CanvasRenderingContext2D, state: BinTossState, size: CanvasSize, view: SwView): void {
  // Today's stamp wears the signed look (December 2026); every older one keeps this boardwalk.
  if (swSignedLook(state as SwState)) return drawSwishLook(ctx, state as SwState, size, view);
  drawSwishWorld(ctx, state, size, view);
  drawSwishOverlay(ctx, state, size, view);
}

/** The stage's live view (display only): the 3D view reads the call and the level from it. */
export const swLive: { view: SwView | null } = { view: null };

export function swishArtGame(view: SwView, rev?: number, calls?: readonly number[]): ArcadeGame<BinTossState, ArcadeInputEvent | null> {
  swLive.view = view;
  return { ...swishGame(view.level, rev, calls), draw: (ctx, state, size) => drawSwish(ctx, state, size, view) };
}

export { SW_LEVEL_NAMES, SW_GLASS_MIN, SW_SHOW };
