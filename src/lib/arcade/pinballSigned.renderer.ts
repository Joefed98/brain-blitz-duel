/**
 * Pinball's signed look (December 2026: docs/design/signed-dec-2026/pinball), pinRev 13's table: a deep purple field
 * under a slow sunburst, smooth neon rails and arch, two glossy tubes, chrome balls with cyan tails, gold flippers; then
 * its finishes (the table lit gold, the ball blown up in the drain, the time band coming down). Older stamps keep the
 * table they were played on (pinball4.renderer.ts). Every solid is drawn on the sim's own shapes; nothing here is read by it.
 */
import { inkMix } from "./pixelStage.renderer";
import { hudInWorld, noteHud } from "./hudPlacement";
import { livesSlot } from "@/lib/gameFrame/placement";
import { arcadeReducedEffects } from "@/lib/fx/lowEnd";
import type { FinishLengths, RoundOutcome } from "@/lib/roundEnd/types";
import { reducedMotion } from "./art.renderer";
import { keepIn } from "./joulzKept.renderer";
import { deviceLayer } from "./cache.renderer";
import type { CanvasSize } from "./engine";
import { light, pool, portrait, unlight } from "./gallery.renderer";
import { capsule, chromePost, dropTarget, sling, starPath, tri } from "./galleryTable.renderer";
import { flipperPath } from "./pinball.renderer";
import { PIN_FLIP_R, PIN_GATE, PIN_PULL_MAX, PIN_WALL_R, pinFlipAngle, type PinSegDef } from "./pinball";
import {
  P4_ARCH,
  P4_LANE_COUNT,
  P4_LANE_INNER,
  P4_LANE_OUTER,
  P4_LANE_POSTS,
  P4_LETTERS,
  P4_LOCK_X,
  P4_POWER_MAX,
  P4_RAMPS,
  P4_TARGET_XS,
  p4IsOver,
  p4JackpotLit,
  p4Multiball,
  p4PlungeLane,
  pinBallsOf,
  pinFlipLenOf,
  type P4Ball,
  type P4Table,
  type Pin4State,
} from "./pinball4";
import { pinCallDone, pinCallLetters, pinCallPoints } from "./pinballCalls";
import { PIN_CALL_MAX } from "./pinballCallTuning";
import { retroClock, retroText, retroTrail } from "./retro.renderer";
import { retroFx } from "./retroFx.renderer";
import { bankedSign, boxDim, signedEnd, type SignedEnd } from "./signedEnd.renderer";
import { ease, fireball, from, neon as glowLine, ring as glowRing, star } from "./signedNeon.renderer";

type Ctx = CanvasRenderingContext2D;
type Pt = readonly [number, number];
const TAU = Math.PI * 2;
const W = 390;
const CYAN = "#36E2F5";
const TEAL = "#3DFFE0";
const PINK = "#FF60E3";
const GOLD = "#FFD84A";
const GREEN = "#4BFF7A";
const VIOLET = "#A77BFF";
/** The table's middle, between the guides. */
const MID = 181;

/** Lines and rings keep their own colour even while the light round them adds up. */
const plain = (c: Ctx, paint: () => void) => {
  const was = c.globalCompositeOperation;
  c.globalCompositeOperation = "source-over";
  paint();
  c.globalCompositeOperation = was;
};
const neon: typeof glowLine = (c, ...rest) => plain(c, () => glowLine(c, ...rest));
const ring: typeof glowRing = (c, ...rest) => plain(c, () => glowRing(c, ...rest));

/** The finishes' lengths, ms. */
export const PINBALL_FINISH_MS: FinishLengths = { win: 3200, loss: { drain: 3200, clock: 3000 } };

/** Won when every goal is lit (the maximum); else lost on the last ball, or on the clock. */
export function pinballOutcome(s: Readonly<Pin4State>): RoundOutcome {
  if (s.call && pinCallDone(s as Pin4State)) return { result: "win" };
  return { result: "loss", cause: s.lost >= pinBallsOf(s as Pin4State) ? "drain" : "clock" };
}

/** What the older cabinet's file hands over: the table's own shapes and the readings both looks share. */
export interface SignedCabinet {
  table: P4Table;
  walls: readonly PinSegDef[];
  slings: readonly (readonly [number, number][])[];
  ramps: readonly (readonly Pt[])[];
  view: { y: (v: number) => number; radius: number; ball: number };
  ballPoint: (b: P4Ball) => { x: number; y: number; raised: boolean };
  /** The ramp a thumb on the plunger names (1 left, 2 right), and how far an idle plunger dips. */
  names: number;
  twitch: number;
  /** The eight goals' readings for a wide layout's column. */
  note: () => void;
}

/** A tube's corners, rounded: a smooth curve through the same points (less any crowded by the one before). */
function smooth(corners: readonly Pt[]): Pt[] {
  const pts: Pt[] = [corners[0]!];
  corners.slice(1, -1).forEach((p) => {
    const q = pts[pts.length - 1]!;
    if (Math.hypot(p[0] - q[0], p[1] - q[1]) > 28) pts.push(p);
  });
  pts.push(corners[corners.length - 1]!);
  const out: Pt[] = [pts[0]!];
  for (let i = 1; i < pts.length; i++) {
    const p0 = pts[Math.max(0, i - 2)]!, p1 = pts[i - 1]!, p2 = pts[i]!, p3 = pts[Math.min(pts.length - 1, i + 1)]!;
    for (let j = 1; j <= 8; j++) {
      const t = j / 8, t2 = t * t, t3 = t2 * t;
      const at = (a: 0 | 1) => 0.5 * (2 * p1[a] + (p2[a] - p0[a]) * t + (2 * p0[a] - 5 * p1[a] + 4 * p2[a] - p3[a]) * t2 + (3 * p1[a] - p0[a] - 3 * p2[a] + p3[a]) * t3);
      out.push([at(0), at(1)]);
    }
  }
  return out;
}
const curves = new WeakMap<object, readonly Pt[][]>();
function curvesOf(cab: SignedCabinet): readonly Pt[][] {
  let got = curves.get(cab.ramps);
  if (!got) curves.set(cab.ramps, (got = cab.ramps.map(smooth)));
  return got;
}
function trace(c: Ctx, pts: readonly Pt[], y: (v: number) => number, shift = 0): void {
  pts.forEach(([x, v], i) => {
    if (!shift) return i ? c.lineTo(x, y(v)) : c.moveTo(x, y(v));
    const a = pts[Math.max(0, i - 1)]!, b = pts[Math.min(pts.length - 1, i + 1)]!;
    const dx = b[0] - a[0], dy = y(b[1]) - y(a[1]), d = Math.hypot(dx, dy) || 1;
    const px = x + (dy / d) * shift, py = y(v) - (dx / d) * shift;
    return i ? c.lineTo(px, py) : c.moveTo(px, py);
  });
}
/** The first part of a path (0 to 1 of its length) and where it ends. */
function part(pts: readonly Pt[], k: number): { pts: Pt[]; at: Pt } {
  let total = 0;
  for (let i = 1; i < pts.length; i++) total += Math.hypot(pts[i]![0] - pts[i - 1]![0], pts[i]![1] - pts[i - 1]![1]);
  let left = Math.max(0, Math.min(1, k)) * total;
  const out: Pt[] = [pts[0]!];
  for (let i = 1; i < pts.length; i++) {
    const [ax, ay] = pts[i - 1]!, [bx, by] = pts[i]!;
    const len = Math.hypot(bx - ax, by - ay);
    if (left <= len) {
      const f = len ? left / len : 1;
      const at: Pt = [ax + (bx - ax) * f, ay + (by - ay) * f];
      return { pts: [...out, at], at };
    }
    left -= len;
    out.push(pts[i]!);
  }
  return { pts: out, at: pts[pts.length - 1]! };
}

/** A glossy tube: lit edges, a dark hollow and one bright line along its upper side. */
function tube(c: Ctx, pts: readonly Pt[], y: (v: number) => number, w: number, edge: string, deep: string, core: string, shine: string, side: 1 | -1): void {
  const stroke = (ink: string, width: number, shift = 0) => {
    c.strokeStyle = ink;
    c.lineWidth = width;
    c.beginPath();
    trace(c, pts, y, shift);
    c.stroke();
  };
  c.save();
  c.lineCap = "butt";
  c.lineJoin = "round";
  c.save();
  c.translate(4, 7);
  stroke("rgba(4,0,16,0.42)", w + 3);
  c.restore();
  light(c, edge, 11);
  stroke(edge, w);
  unlight(c);
  stroke(deep, w - 3);
  c.globalAlpha = 0.62;
  stroke(edge, w - 5.4);
  c.globalAlpha = 1;
  stroke(deep, w - 7);
  // Coloured glass at the sides, falling away to the dark hollow.
  for (let i = 0; i <= 7; i++) stroke(inkMix(inkMix(edge, core, 0.52), core, Math.min(1, (i / 7) * 1.1)), (w - 7.4) * (1 - (0.62 * i) / 7));
  c.globalAlpha = 0.24;
  stroke(edge, 6.5, w * 0.2 * side);
  c.globalAlpha = 0.5;
  stroke(edge, 3.6, w * 0.22 * side);
  c.globalAlpha = 0.95;
  stroke(shine, 1.3, w * 0.24 * side);
  c.globalAlpha = 1;
  for (const [end, next] of [[pts[0]!, pts[2]!], [pts[pts.length - 1]!, pts[pts.length - 3]!]] as const) {
    c.save();
    c.translate(end[0], y(end[1]));
    c.rotate(Math.atan2(y(next[1]) - y(end[1]), next[0] - end[0]) - Math.PI / 2);
    c.fillStyle = deep;
    c.globalAlpha = 0.8;
    c.fillRect(-w / 2 - 0.5, 0, w + 1, 11);
    c.globalAlpha = 1;
    light(c, edge, 8);
    c.strokeStyle = edge;
    c.lineWidth = 1.5;
    c.strokeRect(-w / 2 - 0.5, 0, w + 1, 11);
    unlight(c);
    c.restore();
  }
  c.restore();
}

/** One of the arch's own chords: the smooth ellipse is drawn for them. */
function onArch(seg: PinSegDef, cy: number): boolean {
  const on = ([x, v]: Pt) => v <= cy + 1 && Math.abs(((x - P4_ARCH.cx) / P4_ARCH.rx) ** 2 + ((v - cy) / P4_ARCH.ry) ** 2 - 1) < 0.03;
  return seg.kind !== PIN_GATE && seg.a[0] !== seg.b[0] && on(seg.a) && on(seg.b);
}
/** A post standing on its own: a short upright. */
const isPost = (seg: PinSegDef) => seg.a[0] === seg.b[0] && Math.abs(seg.b[1] - seg.a[1]) <= 34;

/** Everything on the table that never changes, painted once a size. */
function paintStill(c: Ctx, cab: SignedCabinet): void {
  const { table, walls, view: { y } } = cab;
  c.lineJoin = "round";
  c.lineCap = "round";
  const rails = walls.filter((w) => !onArch(w, table.archCy) && !isPost(w) && w.kind !== PIN_GATE);
  const run = () => {
    c.beginPath();
    // Within a pixel of the chords the ball meets.
    for (let i = 0; i <= 64; i++) {
      const a = Math.PI - (i * Math.PI) / 64;
      const x = P4_ARCH.cx + P4_ARCH.rx * Math.cos(a), v = table.archCy - P4_ARCH.ry * Math.sin(a);
      if (i) c.lineTo(x, y(v));
      else c.moveTo(x, y(v));
    }
    for (const w of rails) {
      c.moveTo(w.a[0], y(w.a[1]));
      c.lineTo(w.b[0], y(w.b[1]));
    }
    c.stroke();
  };
  c.strokeStyle = CYAN;
  c.lineWidth = PIN_WALL_R * 2;
  light(c, "#1FC4FF", 20);
  run();
  light(c, "#1FC4FF", 9);
  run();
  unlight(c);
  c.strokeStyle = "rgba(200,253,255,0.95)";
  c.lineWidth = 1.7;
  run();
  for (const w of walls.filter((g) => g.kind === PIN_GATE)) {
    light(c, GREEN, 9);
    capsule(c, w.a[0], y(w.a[1]), w.b[0], y(w.b[1]), w.r, "#3BE88A");
    unlight(c);
    capsule(c, w.a[0], y(w.a[1]), w.b[0], y(w.b[1]), 0.9, "#D9FFE8");
  }
  const pillar = (x: number, v0: number, v1: number, ink: string, dark: string, r: number) => {
    capsule(c, x, y(v0), x, y(v1), r, "rgba(4,0,16,0.45)", 2, 3);
    light(c, ink, 9);
    capsule(c, x, y(v0), x, y(v1), r, dark);
    unlight(c);
    capsule(c, x, y(v0), x, y(v1), r * 0.72, ink);
    capsule(c, x, y(v0), x, y(v1), 0.7, "rgba(230,255,255,0.75)", -0.7, 0);
    chromePost(c, x, y(v0), r + 0.6);
  };
  const mouths = new Set(P4_RAMPS.flatMap((r) => [...r.posts]));
  for (const w of walls.filter(isPost)) if (!mouths.has(w.a[0])) pillar(w.a[0], Math.min(w.a[1], w.b[1]), Math.max(w.a[1], w.b[1]), CYAN, "#1C9FC4", w.r);
  const [left, right] = curvesOf(cab);
  tube(c, left!, y, 23, "#2FE9C4", "#0A4A52", "#04161F", "#BFFFF2", 1);
  for (const [i, ramp] of P4_RAMPS.entries()) pool(c, (ramp.x0 + ramp.x1) / 2, y(table.rampY), 34, i ? "rgba(255,70,224,.30)" : "rgba(49,255,246,.30)");
  tube(c, right!, y, 20, "#F54FD6", "#64105F", "#1E0424", "#FFE0FB", -1);
  for (const x of mouths) pillar(x, table.rampPostTop, table.rampPostBottom, TEAL, "#12917F", PIN_WALL_R);
  cab.slings.forEach((t) => sling(c, t.map(([x, v]) => [x, y(v)]), false));
}

function field(c: Ctx, cab: SignedCabinet, h: number, t: number): void {
  const cy = cab.view.y(cab.table.bumpers[2]![1] - 27);
  deviceLayer(c, `pinball-field-${Math.round(h)}`, (g) => {
    const bg = g.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, "#1A0D3E");
    bg.addColorStop(1, "#0E0828");
    g.fillStyle = bg;
    g.fillRect(0, 0, W, h);
    const pf = g.createRadialGradient(MID, cy, 10, MID, cy, Math.min(322, h * 0.425));
    pf.addColorStop(0, "#7E36BC");
    pf.addColorStop(0.42, "#542199");
    pf.addColorStop(0.72, "#331268");
    pf.addColorStop(1, "rgba(26,12,62,0)");
    g.fillStyle = pf;
    g.fillRect(0, 0, W, h);
  });
  for (let i = 0; i < 20; i++) {
    const a = (i * Math.PI) / 10 + t / 9000;
    c.fillStyle = i % 2 ? "rgba(255,255,255,.028)" : "rgba(196,92,250,.09)";
    c.beginPath();
    c.moveTo(MID, cy);
    c.arc(MID, cy, h, a, a + Math.PI / 20);
    c.fill();
  }
}

/** A star bumper. `hit` is 1 as it is struck, falling to 0. */
const IMPACTS = [["lock", GOLD, 44], ["save", GOLD, 34], ["jack", "#FF9BE8", 70], ["drop", "#FFB36A", 26], ["skill", GOLD, 40]] as const;

function bumper(c: Ctx, x: number, y: number, R: number, hit: number): void {
  const mix = (a: string, b: string) => (hit > 0.15 ? b : a);
  pool(c, x, y, R * 1.95, hit > 0.15 ? `rgba(150,190,255,${(0.35 + 0.4 * hit).toFixed(2)})` : "rgba(255,96,170,.7)");
  c.fillStyle = "rgba(6,0,20,0.5)";
  c.beginPath();
  c.arc(x + 3, y + 5, R, 0, TAU);
  c.fill();
  light(c, mix("#FF4DE8", "#9AD8FF"), 12 + 16 * hit);
  const rim = c.createLinearGradient(x - R, y - R, x + R, y + R);
  rim.addColorStop(0, mix("#FF9BF2", "#E7D6FF"));
  rim.addColorStop(0.18, mix("#FFE5FA", "#F2FBFF"));
  rim.addColorStop(0.44, mix("#FF45DD", "#B79BFF"));
  rim.addColorStop(1, mix("#B31AA4", "#6F8CF0"));
  c.fillStyle = rim;
  c.beginPath();
  c.arc(x, y, R, 0, TAU);
  c.fill();
  unlight(c);
  c.strokeStyle = "rgba(60,0,60,0.55)";
  c.lineWidth = 1;
  c.beginPath();
  c.arc(x, y, R * 0.79, 0, TAU);
  c.stroke();
  const dome = c.createRadialGradient(x - 5, y - 6, 1, x, y, R * 0.74);
  dome.addColorStop(0, mix("#4A2352", "#D9FBFF"));
  dome.addColorStop(0.6, mix("#260A33", "#5FA9C4"));
  dome.addColorStop(1, mix("#12031C", "#244E72"));
  c.fillStyle = dome;
  c.beginPath();
  c.arc(x, y, R * 0.73, 0, TAU);
  c.fill();
  c.strokeStyle = "rgba(255,225,255,0.5)";
  c.lineWidth = 1.4;
  c.beginPath();
  c.arc(x, y, R * 0.62, Math.PI * 1.02, Math.PI * 1.5);
  c.stroke();
  starPath(c, x, y, R * 0.42, R * 0.18);
  c.fillStyle = mix("#FF4DE8", "#FFFFFF");
  c.fill();
  c.fillStyle = "rgba(255,235,255,0.9)";
  c.beginPath();
  c.arc(x - 0.5, y - 0.5, 1.5, 0, TAU);
  c.fill();
}

function flipper(c: Ctx, x: number, y: number, tx: number, ty: number, flash: number, unit: number): void {
  // The bright rim is solid too. Only its glow may extend past the two CSS pixel allowance.
  const radius = (extra: number) => PIN_FLIP_R + Math.min(extra, 2 * unit);
  const body = (r: number) => flipperPath(c, x, y, tx, ty, radius(r + 1.4), radius(r));
  light(c, "#FFC02E", 15 + 12 * flash);
  c.fillStyle = "#FFFBEA";
  body(1.6);
  c.fill();
  unlight(c);
  const g = c.createLinearGradient(0, Math.min(y, ty) - 7, 0, Math.max(y, ty) + 7);
  g.addColorStop(0, "#FFE36A");
  g.addColorStop(0.55, "#F4B021");
  g.addColorStop(1, "#C9750C");
  c.fillStyle = g;
  body(0.2);
  c.fill();
  const dx = tx - x, dy = ty - y;
  const bar = (a: number, b: number, off: number, w: number, ink: string) => capsule(c, x + dx * a, y + dy * a + off, x + dx * b, y + dy * b + off, w, ink);
  bar(0.26, 0.9, 3, 1, "#A85708");
  bar(0.2, 0.94, -2.4, 0.9, "#FFF6C8");
  if (flash > 0) {
    c.globalAlpha = 0.75 * flash;
    c.fillStyle = "#FFFFFF";
    body(0.6);
    c.fill();
    c.globalAlpha = 1;
  }
  c.fillStyle = "#0B1230";
  c.beginPath();
  c.arc(x, y, 5, 0, TAU);
  c.fill();
  c.fillStyle = "#7787C9";
  c.beginPath();
  c.arc(x, y, 2.6, 0, TAU);
  c.fill();
}

/** A chrome ball with a cyan tail behind it; the light in it turns as it rolls. */
const steelByContext = new WeakMap<Ctx, { r: number; halo: CanvasGradient; steel: CanvasGradient }>();
function ballPaint(c: Ctx, r: number) {
  const cached = steelByContext.get(c);
  if (cached?.r === r) return cached;
  const halo = c.createRadialGradient(0, 0, r * 0.6, 0, 0, r + 9);
  halo.addColorStop(0, "rgba(191,233,255,0.76)");
  halo.addColorStop(1, "rgba(191,233,255,0)");
  const steel = c.createRadialGradient(-r * 0.34, -r * 0.4, r * 0.08, -r * 0.1, -r * 0.1, r * 1.06);
  steel.addColorStop(0, "#FFFFFF");
  steel.addColorStop(0.38, "#E8FBFF");
  // The purple deck reflected just below the horizon of the curved steel.
  steel.addColorStop(0.57, "#90B7E9");
  steel.addColorStop(0.65, "#352B60");
  steel.addColorStop(0.88, "#2B3560");
  steel.addColorStop(1, "#90CFFF");
  const paint = { r, halo, steel };
  steelByContext.set(c, paint);
  return paint;
}

function ball(c: Ctx, x: number, y: number, r: number, tail: { x: number; y: number } | null, roll: number): void {
  if (tail) {
    const dx = tail.x - x, dy = tail.y - y, d = Math.hypot(dx, dy);
    if (d > 3) {
      const len = Math.min(44, d * 1.15), ux = dx / d, uy = dy / d;
      const g = c.createLinearGradient(x, y, x + ux * len, y + uy * len);
      g.addColorStop(0, "rgba(74,226,255,0.95)");
      g.addColorStop(0.45, "rgba(60,190,250,0.55)");
      g.addColorStop(1, "rgba(60,170,250,0.05)");
      c.fillStyle = g;
      c.beginPath();
      c.moveTo(x - uy * r * 0.86, y + ux * r * 0.86);
      c.lineTo(x + ux * len, y + uy * len);
      c.lineTo(x + uy * r * 0.86, y - ux * r * 0.86);
      c.closePath();
      c.fill();
    }
  }
  // Keep the highlight fixed relative to the ball while its seam rolls.
  c.save();
  c.translate(x, y);
  x = y = 0;
  const { steel, halo } = ballPaint(c, r);
  c.fillStyle = halo;
  c.fillRect(-r - 9, -r - 9, 2 * r + 18, 2 * r + 18);
  c.fillStyle = steel;
  c.beginPath();
  c.arc(x, y, r, 0, TAU);
  c.fill();
  c.strokeStyle = "#121332";
  c.lineWidth = r * 0.3;
  c.beginPath();
  c.arc(x, y, r * 0.5, roll, roll + 1.5);
  c.stroke();
  c.strokeStyle = "#F4FAFF";
  c.lineWidth = 0.8;
  c.beginPath();
  c.arc(x, y, r - 0.4, 0, TAU);
  c.stroke();
  c.fillStyle = "#FFFFFF";
  c.beginPath();
  c.arc(x - r * 0.32, y - r * 0.36, r * 0.24, 0, TAU);
  c.fill();
  c.restore();
}

const MARKS: Record<keyof typeof PIN_CALL_MAX, readonly string[]> = {
  table: ["..X..", ".XXX.", "XXXXX", ".XXX.", ".X.X."],
  drops: [".....", "XX.XX", "XX.XX", ".....", "XXXXX"],
  combinations: ["X...X", "XX.XX", "X.X.X", "X...X", "X...X"],
  letters: ["..XXX", "....X", "....X", "X...X", ".XXX."],
  called: ["..X..", ".XXX.", "X.X.X", "..X..", "..X.."],
  skills: ["X...X", "X...X", ".X.X.", ".X.X.", "..X.."],
  multiball: ["XX.XX", "XX.XX", ".....", ".XX..", ".XX.."],
  jackpots: ["..X..", ".X.X.", "X...X", ".X.X.", "..X.."],
};
const GOALS = Object.keys(MARKS) as (keyof typeof PIN_CALL_MAX)[];

/** The eight goals as small lamps set in the table: a ring fills as its goal does, and a finished one is gold. */
function lamps(c: Ctx, s: Pin4State, y: number, all: boolean): void {
  const p = pinCallPoints(s);
  GOALS.forEach((key, i) => {
    const x = 190 + (i - 3.5) * 25;
    const k = Math.min(1, p[key] / PIN_CALL_MAX[key]);
    const done = all || k >= 1;
    if (done) pool(c, x, y, 17, "rgba(255,196,60,.5)");
    c.fillStyle = done ? "#6B4410" : "rgba(18,6,44,0.72)";
    c.beginPath();
    c.arc(x, y, 9, 0, TAU);
    c.fill();
    c.lineWidth = 1.4;
    c.strokeStyle = "rgba(170,120,235,0.42)";
    c.stroke();
    if (k > 0 || done) {
      c.lineWidth = 2;
      c.strokeStyle = done ? GOLD : GREEN;
      c.beginPath();
      c.arc(x, y, 9, -Math.PI / 2, -Math.PI / 2 + TAU * (done ? 1 : k));
      c.stroke();
    }
    c.fillStyle = done ? "#FFF0B0" : k > 0 ? "#B9FFD0" : "rgba(200,165,245,0.6)";
    MARKS[key].forEach((row, r) => {
      for (let q = 0; q < 5; q++) if (row[q] === "X") c.fillRect(x - 5 + q * 2, y - 5 + r * 2, 2, 2);
    });
  });
}

/** The shooter lane while a ball waits: the lane each pull drops into, by its letter, the flashing one gold, and the pull. */
function pull(c: Ctx, s: Pin4State, top: number, bottom: number, t: number): void {
  const x0 = P4_LANE_INNER + 5, w = P4_LANE_OUTER - P4_LANE_INNER - 10;
  const at = (n: number) => top + (n * (bottom - top)) / PIN_PULL_MAX;
  let start = 0;
  for (let lane = P4_LANE_COUNT - 1; lane >= 0; lane--) {
    let to = start;
    while (to <= P4_POWER_MAX && p4PlungeLane(to) === lane) to += 1;
    const wanted = lane === s.skillLane;
    const on = wanted && (t === 0 || Math.floor(t / 180) % 2 === 0);
    if (wanted) {
      c.fillStyle = on ? "rgba(255,216,74,0.34)" : "rgba(255,216,74,0.16)";
      c.fillRect(x0, at(start) + 1, w, at(to) - at(start) - 2);
    }
    c.fillStyle = "rgba(54,226,245,0.4)";
    if (start) c.fillRect(x0 + 3, at(start) - 0.5, w - 6, 1);
    retroText(c, P4_LETTERS[lane]!, x0 + w / 2, (at(start) + at(to)) / 2 - 5, 9, wanted ? (on ? "#FFF3B0" : GOLD) : "#72EFAB", "center", on ? 8 : 0);
    start = to;
  }
  const n = s.plunge!.pull;
  if (n < 1) return;
  const y = at(n - 0.5);
  if (p4PlungeLane(n - 1) === s.skillLane) pool(c, x0 + w / 2, y, 20, "rgba(255,230,130,0.7)");
  c.fillStyle = "#FFFFFF";
  c.fillRect(x0 - 2, y - 1.5, w + 4, 3);
}

/** Lines that follow the table for the finishes: from the table's foot out to its sides and up to the arch's top. */
function outline(cab: SignedCabinet, h: number, foot: Pt): [Pt[], Pt[]] {
  const { table, view: { y } } = cab;
  const side = (x: number): Pt[] => [foot, [x, y(table.guideTop)], [x, y(table.lockY) + 36], [P4_ARCH.cx - 6, y(table.archCy - P4_ARCH.ry) + 1]];
  void h;
  return [side(13), side(P4_LANE_INNER - 3)];
}
/** Light running round each slingshot. */
function slingLight(c: Ctx, cab: SignedCabinet, k: number, inks: readonly string[], t: number, alpha: number): void {
  const { y } = cab.view;
  cab.slings.forEach((tr, side) => {
    const loop: Pt[] = [...tr, tr[0]!].map(([x, v]) => [x, y(v)] as const);
    const run = part(loop, k);
    neon(c, inks[side % inks.length]!, alpha, 3.4, () => trace(c, run.pts, (v) => v));
    if (k < 1) star(c, run.at[0], run.at[1], 19, inks[side % inks.length]!, alpha);
    else if (t > 0) {
      const at = part(loop, ((t / 900 + side * 0.4) % 1)).at;
      star(c, at[0], at[1], 15, "#FFFFFF", alpha * 0.8);
    }
  });
}
/** Light running up inside the tubes. */
function tubeLight(c: Ctx, cab: SignedCabinet, k: number, inks: readonly [string, string], alpha: number): void {
  const { y } = cab.view;
  curvesOf(cab).forEach((pts, i) => {
    const run = part(pts.map(([x, v]) => [x, y(v)] as const), k * (i ? 1 : 0.62) * 1.02);
    neon(c, inks[i]!, alpha, 3, () => trace(c, run.pts, (v) => v));
    if (k < 0.98) star(c, run.at[0], run.at[1], 20, inks[i]!, alpha);
  });
}

function winFinish(c: Ctx, cab: SignedCabinet, h: number, end: SignedEnd): void {
  const { table, view: { y, radius } } = cab;
  const t = end.ms, still = end.still;
  const calm = 1 - from(t, 2650, 3150);
  const low = arcadeReducedEffects();
  c.save();
  c.globalCompositeOperation = "lighter";
  const jy = y(table.jackpot.a[1]);
  // The letters throw their lamps up the table.
  [...P4_LETTERS].forEach((_, i) => {
    const on = from(t, 120 + i * 70, 420 + i * 70);
    if (!on) return;
    const x = P4_LANE_POSTS[i]! + 20, v = y(table.laneSensorY + 46), size = 17 + 6 * Math.sin(Math.PI * on);
    c.globalAlpha = on * (0.84 + 0.1 * calm);
    plain(c, () => {
      c.fillStyle = "#FFEE9C";
      c.fillRect(x - size / 2, v - size / 2, size, size);
    });
    const a = -Math.PI / 2 + Math.sin(t / 420 + i * 1.7) * 0.55;
    const len = 96, top = y(table.laneSensorY + 27);
    const g = c.createLinearGradient(x, top, x + Math.cos(a) * len, top + Math.sin(a) * len);
    g.addColorStop(0, "rgba(255,232,150,1)");
    g.addColorStop(1, "rgba(255,190,90,0)");
    c.globalAlpha = on * (0.6 + 0.4 * calm);
    c.fillStyle = g;
    c.beginPath();
    c.moveTo(x, top);
    c.arc(x, top, len, a - 0.095, a + 0.095);
    c.fill();
  });
  c.globalAlpha = 1;
  tubeLight(c, cab, ease(from(t, 200, 1500)), t > 1900 || still ? ["#FFE25A", "#FFE25A"] : ["#8FE0FF", "#FFD35A"], 0.95);
  // The bumpers and the lock burst, one after another, each with its rings and lamps.
  const spots: [number, number, number, number][] = [
    [table.bumpers[2]![0], y(table.bumpers[2]![1]), 330, 0],
    [table.bumpers[0]![0], y(table.bumpers[0]![1]), 620, 1],
    [table.bumpers[1]![0], y(table.bumpers[1]![1]), 830, 2],
    [P4_LOCK_X, y(table.lockY), 1200, 3],
  ];
  for (const [x, v, at, n] of spots) {
    const on = from(t, at, at + 180);
    if (!on) continue;
    const beat = still ? 0 : ((t - at) % 760) / 760;
    if (calm > 0.02 && !still) {
      // The lowest one's beams go out as the upper two take over.
      const beams = n === 0 ? 1 - from(t, 1000, 1250) : n < 3 ? 1 : 0;
      // Near the end each keeps one, and its outer two go.
      for (let i = 0; i < 3; i++) {
        const part = beams * (i === 1 ? 1 : low ? 0 : 1 - from(t, 2200, 2550));
        if (part <= 0) continue;
        const a = -Math.PI / 2 + (i - 1) * 0.62 + Math.sin(t / 380 + n * 2 + i) * 0.35;
        const len = 210;
        const g = c.createLinearGradient(x, v, x + Math.cos(a) * len, v + Math.sin(a) * len);
        const ink = ["255,226,170", "150,190,255", "255,190,150"][i]!;
        g.addColorStop(0, `rgba(${ink},0.95)`);
        g.addColorStop(1, `rgba(${ink},0)`);
        c.globalAlpha = on * calm * part;
        c.fillStyle = g;
        c.beginPath();
        c.moveTo(x, v);
        c.arc(x, v, len, a - 0.13, a + 0.13);
        c.fill();
        c.globalAlpha = 1;
      }
    }
    pool(c, x, v, radius * (2.9 + 1.3 * calm), `rgba(255,132,170,${((0.5 + 0.06 * calm) * on).toFixed(2)})`);
    pool(c, x, v, radius * (2 + 1.1 * calm), `rgba(255,214,96,${(0.78 * on).toFixed(2)})`);
    if (calm > 0.02 && !still) {
      c.globalCompositeOperation = "source-over";
      for (const [j, ink] of ([GOLD, CYAN, PINK] as const).entries()) {
        // Two strokes a ring, laid over the light so each keeps its colour.
        c.strokeStyle = ink;
        for (const [w, a] of [[8, 0.36], [3, 1]] as const) {
          c.globalAlpha = on * calm * (1 - beat * 0.3) * a;
          c.lineWidth = w;
          c.beginPath();
          c.arc(x, v, radius * (1.15 + beat * 1.6 + j * 0.5), 0, TAU);
          c.stroke();
        }
      }
      c.globalAlpha = 1;
      c.globalCompositeOperation = "lighter";
    }
    plain(c, () => {
      c.globalAlpha = on;
      c.fillStyle = "#FFF6D8";
      c.beginPath();
      c.arc(x, v, radius, 0, TAU);
      c.fill();
      c.fillStyle = "#FFD23A";
      c.beginPath();
      c.arc(x, v, radius * 0.74, 0, TAU);
      c.fill();
      c.fillStyle = "#FFF3A8";
      for (let q = 0; q < 8; q++) {
        const a = (q * TAU) / 8 + (still ? 0 : t / 900);
        c.beginPath();
        c.moveTo(x, v);
        c.arc(x, v, radius * 0.7, a, a + 0.42);
        c.fill();
      }
      c.fillStyle = "#FFFFFF";
      c.beginPath();
      c.arc(x, v, radius * 0.3, 0, TAU);
      c.fill();
      c.globalAlpha = 1;
    });
    const pulse = still ? 0.9 : 0.75 + 0.25 * Math.sin(t / 170 + n * 1.9);
    star(c, x, v, radius * (1.9 + 0.9 * calm) * pulse, "#FFE9A8", on);
    // The lock and the lowest bumper keep a white star and a warm bloom once the rest has settled.
    if ((n === 0 || n === 3) && calm < 0.98) {
      const settle = on * (1 - calm);
      pool(c, x, v, radius * 3.8, `rgba(255,${n ? "190,90" : "190,130"},${(0.45 * settle).toFixed(2)})`);
      star(c, x, v, radius * (n ? 3.6 : 3), "#FFE6A0", settle);
    }
  }
  // The last jackpot: a flash at its target, then a gold line down to the slingshots and round to the arch's top.
  const hit = from(t, 0, 120) * (1 - 0.55 * from(t, 500, 1300) - 0.2 * from(t, 2650, 3150));
  pool(c, 190, jy, 92, `rgba(255,200,235,${(0.95 * hit).toFixed(2)})`);
  star(c, 190, jy, 40 + 8 * calm, "#FFD9F2", hit);
  const sweep = from(t, 520, 1980) ** 0.8;
  const slingTop = (i: 0 | 1): Pt => { const [x, v] = cab.slings[i]?.[0] ?? [i ? 314 : 48, table.guideTop - 100]; return [x, y(v)]; };
  for (const i of [0, 1] as const) {
    const x = i ? P4_LANE_INNER - 3 : 13;
    const line: Pt[] = [[190, jy], slingTop(i), [x, y(table.guideTop)], [x, y(table.archCy)], [P4_ARCH.cx - 6, y(table.archCy - P4_ARCH.ry) + 1]];
    const run = part(line, sweep);
    neon(c, "#FFC75A", 0.95, 2.1, () => trace(c, run.pts, (v) => v));
    if (sweep < 1 && sweep > 0) star(c, run.at[0], run.at[1], 17, GOLD, 1);
  }
  slingLight(c, cab, ease(from(t, 420, 1100)), still || t > 2200 ? [GOLD] : [["#FF6FD8", "#6FE8FF", "#FFE25A"][Math.floor(t / 260) % 3]!, ["#6FE8FF", "#FFE25A", "#FF6FD8"][Math.floor(t / 260) % 3]!], still || t > 2600 ? 0 : t, 0.95);
  // Bars of light sweep the table while it bursts.
  if (!still) for (const i of [0, 1]) {
    const k = ((t + i * 610) % 1220) / 1220;
    const v = h * (0.92 - 0.86 * k), a = calm * from(t, 150, 400) * Math.min(1, 1.9 * Math.sin(Math.PI * k));
    const g = c.createLinearGradient(20, 0, 352, 0);
    g.addColorStop(0, "rgba(255,214,120,0)");
    g.addColorStop(0.5, "rgba(255,226,170,1)");
    g.addColorStop(1, "rgba(255,214,120,0)");
    c.globalAlpha = a;
    c.fillStyle = g;
    c.fillRect(20, v, 332, 3.4);
    c.globalAlpha = a * 0.22;
    c.fillRect(20, v - 9, 332, 21);
    c.globalAlpha = 1;
  }
  c.restore();
}

function flipperLight(c: Ctx, cab: SignedCabinet, s: Pin4State, on: number, inks: readonly string[], t: number): void {
  if (on <= 0) return;
  const { table, view: { y } } = cab;
  c.save();
  c.globalCompositeOperation = "lighter";
  for (const side of [0, 1]) {
    const [x, v] = table.pivots[side]!;
    const a = (pinFlipAngle(side, s.flips[side] ?? 0) * Math.PI) / 32768;
    const len = pinFlipLenOf(s), tx = x + len * Math.cos(a), ty = y(v + len * Math.sin(a));
    neon(c, inks[side % inks.length]!, 0.55 * on, 6, () => {
      c.moveTo(x, y(v));
      c.lineTo(tx, ty);
    });
    if (t > 0) {
      const k = (t / 520 + side * 0.3) % 1;
      star(c, x + (tx - x) * k, y(v) + (ty - y(v)) * k, 20, "#FFFFFF", on * Math.sin(Math.PI * k));
    }
  }
  c.restore();
}

function drainFinish(c: Ctx, cab: SignedCabinet, h: number, end: SignedEnd): void {
  const { table, view: { y } } = cab;
  const t = end.ms, foot = h - 12;
  const boom = from(t, 420, 1000), fade = 1 - from(t, 1350, 1950);
  c.save();
  c.globalCompositeOperation = "lighter";
  if (boom > 0 && fade > 0 && !end.still) {
    const r = 26 + 134 * boom ** 1.2;
    pool(c, MID, foot, r * 1.6, `rgba(60,190,255,${(0.5 * fade).toFixed(2)})`);
    for (let i = 0; i < 22; i++) {
      const roll = (n: number) => Math.abs(Math.sin(i * 12.9898 + n * 78.233) * 43758.5453) % 1;
      const a = Math.PI * (1.03 + 0.94 * ((i + 0.8 * roll(1)) / 22));
      const len = r * (0.75 + 1.15 * roll(2)), half = 0.008 + 0.02 * roll(3);
      const g = c.createLinearGradient(MID, foot, MID + Math.cos(a) * len, foot + Math.sin(a) * len);
      g.addColorStop(0, "rgba(120,235,255,0.75)");
      g.addColorStop(0.55, "rgba(70,190,240,0.4)");
      g.addColorStop(1, "rgba(60,170,235,0.06)");
      c.globalAlpha = fade * (0.45 + 0.5 * roll(4));
      c.fillStyle = g;
      c.beginPath();
      c.moveTo(MID, foot);
      c.lineTo(MID + Math.cos(a - half) * len, foot + Math.sin(a - half) * len);
      c.lineTo(MID + Math.cos(a + half) * len, foot + Math.sin(a + half) * len);
      c.fill();
    }
    c.globalAlpha = 1;
    for (const at of [440, 620, 820]) {
      const k = from(t, at, at + 950);
      if (k > 0 && k < 1) ring(c, CYAN, 1 - k, 2.2, MID, foot, 24 + 190 * k);
    }
  }
  c.restore();
  if (boom > 0 && fade > 0 && !end.still) {
    const r = 46 * ease(boom) * (1 - 0.3 * from(t, 1000, 2100));
    for (const [dx, k, turn] of [[-1, 0.72, 1.3], [1, 0.72, 2.9], [0, 1, 0.4]] as const) fireball(c, MID + dx * 40 * boom, foot + 6, r * k, fade, turn + t / 700);
    c.save();
    c.globalCompositeOperation = "lighter";
    pool(c, MID, foot, 120 * boom, `rgba(150,235,255,${(0.6 * fade).toFixed(2)})`);
    pool(c, MID, foot, 86 * boom, `rgba(255,255,255,${fade.toFixed(2)})`);
    c.restore();
  }
  c.save();
  c.globalCompositeOperation = "lighter";
  // The shock climbs the table in flat rings, closing as it nears the top; 375 ms apart, so no spot lights more than
  // three times a second (the photosensitive limit; Joe, 25 Dec 2026).
  if (!end.still) for (let i = 0; i < 8; i += 3) {
    const k = from(t, 960 + i * 125, 2660 + i * 125);
    if (k <= 0 || k >= 1) continue;
    const up = 1 - (1 - k) ** 1.7;
    const wide = up < 0.35 ? 147 + 97 * up : 20 + 161 * Math.cos(((up - 0.35) / 0.65) * (Math.PI / 2));
    ring(c, "#4BB8FF", Math.min(1, k * 8) * (1 - from(k, 0.88, 1)) * (1 - from(t, 2820, 3180)), 2, MID, foot - 40 - h * 0.68 * up, wide, 27 - 6 * from(up, 0.7, 1));
  }
  tubeLight(c, cab, from(t, 460, 2700), ["#7CF6FF", "#D9A0FF"], 0.85);
  slingLight(c, cab, from(t, 640, 2600), ["#C9F6FF", "#C9F6FF"], 0, 0.8);
  const climb = from(t, 760, 2300) ** 1.25;
  for (const line of outline(cab, h, [MID, foot + 6])) {
    const run = part(line, climb);
    neon(c, "#FF4FA8", 1, 3.2, () => trace(c, run.pts, (v) => v));
    if (climb > 0 && climb < 1) star(c, run.at[0], run.at[1], 18, "#FF9BE0", 1);
  }
  c.restore();
}

function clockFinish(c: Ctx, cab: SignedCabinet, h: number, end: SignedEnd): void {
  const { table, view: { y } } = cab;
  const t = end.ms;
  const top = 14, foot = y(table.guideTop) - 4;
  const q0 = from(t, 200, 2800);
  const k = q0 * q0 * (3 - 2 * q0);
  const v = top + (foot - top) * k;
  c.save();
  c.globalCompositeOperation = "lighter";
  // The last seconds close in on the ball's end of the table.
  if (!end.still) for (let i = 0; i < 4; i++) {
    const q = from(t, 90 + i * 390, 1450 + i * 390);
    if (q <= 0 || q >= 1) continue;
    const r = 1 - q;
    ring(c, i % 2 ? VIOLET : "#FF5CC0", Math.min(1, q * 9), 2.4, MID, h * 0.45, 4 + 150 * r, 8 + h * 0.39 * r);
  }
  for (const x of [14, P4_LANE_INNER - 4]) neon(c, "#FF4FB0", 0.95, 2.4, () => {
    c.moveTo(x, top);
    c.lineTo(x, v);
  });
  const g = c.createLinearGradient(20, 0, 346, 0);
  g.addColorStop(0, "rgba(255,60,190,0.75)");
  g.addColorStop(0.5, "rgba(255,130,220,1)");
  g.addColorStop(1, "rgba(255,60,190,0.75)");
  c.fillStyle = g;
  c.globalAlpha = 0.88;
  c.beginPath();
  c.moveTo(20, v - 7);
  c.quadraticCurveTo(MID, v - 1, 346, v - 7);
  c.lineTo(346, v + 7);
  c.quadraticCurveTo(MID, v + 1, 20, v + 7);
  c.fill();
  c.globalAlpha = 1;
  tubeLight(c, cab, from(t, 460, 2700), ["#7CF6FF", "#D9A0FF"], 0.85);
  slingLight(c, cab, from(t, 640, 2600), ["#C9F6FF", "#C9F6FF"], 0, 0.8);
  c.restore();
}

export function drawSignedPinball(ctx: Ctx, s: Pin4State, size: CanvasSize, cabinet: (h: number) => SignedCabinet, extra: (c: Ctx, h: number) => void): void {
  portrait(ctx, size, W, (h) => paint(ctx, s, h, cabinet(h), extra, W / size.width));
}

function paint(c: Ctx, s: Pin4State, h: number, cab: SignedCabinet, extra: (c: Ctx, h: number) => void, unit: number): void {
  const { table, view: { y, radius, ball: ballR } } = cab;
  const quiet = reducedMotion();
  const t = quiet ? 0 : retroClock();
  const over = p4IsOver(s);
  const end = signedEnd(c, "pinball", over, s.tick, () => pinballOutcome(s), PINBALL_FINISH_MS);
  const won = Boolean(end?.won);
  const fx = retroFx(c, "pinball-signed", s.tick);
  cab.note();
  field(c, cab, h, t);
  // The half a thumb on the plunger landed on.
  if (cab.names) {
    const [edge, middle] = cab.names === 1 ? [0, W / 2] : [W, W / 2];
    const g = c.createLinearGradient(edge, 0, middle, 0);
    g.addColorStop(0, "rgba(75,255,122,0.2)");
    g.addColorStop(1, "rgba(75,255,122,0)");
    c.fillStyle = g;
    c.fillRect(Math.min(edge, middle), 0, W / 2, h);
  }
  // The bumpers at rest are part of the still table; one is drawn afresh only while it is lit.
  deviceLayer(c, `pinball-table-${Math.round(h)}-${radius}-${table.bumpers.join()}`, (g) => {
    paintStill(g, cab);
    g.save();
    g.lineJoin = g.lineCap = "round";
    for (const [x, v] of table.bumpers) bumper(g, x, y(v), radius, 0);
    g.restore();
  });
  c.save();
  c.lineJoin = "round";
  c.lineCap = "round";
  // J-O-U-L-Z.
  const letters = table.laneSensorY;
  for (let i = 0; i < 5; i++) {
    const x = P4_LANE_POSTS[i]! + 20;
    const made = won || Boolean(s.laneSets) || Boolean(s.joulz & (1 << i));
    if (made) pool(c, x, y(letters + 42), 21, "rgba(255,196,60,.32)");
    tri(c, x, y(letters + 27), 6, GREEN, made);
    if (i === s.skillLane && !s.live && !over && (quiet || Math.floor(t / 180) % 2 === 0)) tri(c, x, y(letters + 27), 6, GOLD, true);
    retroText(c, P4_LETTERS[i]!, x, y(letters + 46) - 6, 13, made ? GOLD : "#72EFAB", "center", made ? 9 : 3);
  }
  // The lock.
  const lit = Boolean(s.lockLit) && !over;
  const lockY = y(table.lockY);
  if (lit) pool(c, P4_LOCK_X, lockY, 34, `rgba(255,206,70,${quiet || Math.floor(t / 300) % 2 === 0 ? 0.6 : 0.25})`);
  light(c, GOLD, lit ? 16 : 7);
  c.strokeStyle = GOLD;
  c.lineWidth = 3;
  c.fillStyle = lit ? "#8A6A1C" : "#4A3A1C";
  c.beginPath();
  c.arc(P4_LOCK_X, lockY, 11, 0, TAU);
  c.fill();
  c.stroke();
  unlight(c);
  retroText(c, "LOCK", P4_LOCK_X, y(table.lockY - 42), 11, lit ? "#FFF0A8" : "#E5BB45", "center", lit ? 10 : 4);
  // The lamps by the ramp mouths: green while that ramp is called, with a combination's time under it.
  const call = s.call!;
  const choosing = !s.live && s.charge >= 0 && !call.lit && !call.last && !s.plunge?.sides && !over;
  const rest = p4Multiball(s);
  for (const [i, x] of [106, 286].entries()) {
    const v = y(table.rampY + 42);
    const on = !rest && !over && (choosing ? quiet || Math.floor(t / 260) % 2 === 0 : (cab.names || call.lit) === i + 1);
    pool(c, x, v, on ? 24 : 14, on ? "rgba(75,255,122,.6)" : "rgba(255,206,70,.22)");
    tri(c, x, v, on ? 7.5 : 6, on ? GREEN : GOLD, true);
    if (!rest && !over && call.lit === i + 1 && call.clock > 0) {
      c.fillStyle = "rgba(10,40,24,0.8)";
      c.fillRect(x - 20, v + 11, 40, 4);
      c.fillStyle = GREEN;
      c.fillRect(x - 20, v + 11, 40 * Math.min(1, call.clock / Math.max(1, s.comboTicks ?? 1)), 4);
    }
  }
  // The spinner, turning after a ball goes through.
  const turning = s.tick < s.spinLit && !over;
  const flip = turning && !quiet ? Math.abs(Math.cos(t / 28)) : 1;
  const sy = y(table.spinnerY), sh = 2 + 9 * flip;
  c.fillStyle = "rgba(6,0,20,0.45)";
  c.fillRect(16, sy - sh / 2 + 4, 28, sh);
  if (turning) light(c, GOLD, 12);
  const bar = c.createLinearGradient(0, sy - sh / 2, 0, sy + sh / 2);
  bar.addColorStop(0, "#FFE68A");
  bar.addColorStop(0.45, "#CF9A1C");
  bar.addColorStop(1, "#7A5608");
  c.fillStyle = bar;
  c.fillRect(14, sy - sh / 2, 30, sh);
  unlight(c);
  chromePost(c, 14, sy, 3.2);
  chromePost(c, 44, sy, 3.2);
  pool(c, 29, y(table.spinnerY + 38), 15, turning ? "rgba(255,206,70,.55)" : "rgba(255,206,70,.18)");
  tri(c, 29, y(table.spinnerY + 38), 6, GOLD, true);
  // Bumpers, the general goal's ring round the lowest.
  table.bumpers.forEach(([x, v], i) => {
    const hit = over ? 0 : Math.max(0, 1 - (s.tick - (s.bumperAt[i] ?? -999)) / 16);
    if (hit > 0) bumper(c, x, y(v), radius, hit);
  });
  const general = pinCallPoints(s).table / PIN_CALL_MAX.table;
  if (general > 0 && !over) {
    const [x, v] = table.bumpers[2]!;
    light(c, GOLD, 7);
    c.strokeStyle = GOLD;
    c.lineWidth = 2.2;
    c.beginPath();
    c.arc(x, y(v), radius + 4.6, -Math.PI / 2, -Math.PI / 2 + TAU * Math.min(1, general));
    c.stroke();
    unlight(c);
  }
  // The jackpot and the drops.
  const jackpot = p4JackpotLit(s) && !over;
  const jy = y(table.jackpot.a[1]);
  if (jackpot) pool(c, 190, jy, 46, `rgba(255,110,224,${quiet || Math.floor(t / 200) % 2 === 0 ? 0.7 : 0.35})`);
  retroText(c, "JACKPOT", 190, (y(table.bumpers[2]![1]) + radius + jy - 3) / 2 - 4, 12, jackpot || over ? "#FFFFFF" : "#FFC4F0", "center", jackpot ? 12 : 5);
  capsule(c, 166, jy, 214, y(table.jackpot.b[1]), PIN_WALL_R, jackpot ? "#FFC2F2" : "#FF72DF");
  const targets = table.targetY;
  P4_TARGET_XS.forEach((x, i) => {
    const up = !(s.targets & (1 << i));
    dropTarget(c, x, y(targets), up, false);
    if (!up) pool(c, x, y(targets + 15), 12, "rgba(255,148,50,.5)");
    c.fillStyle = up ? "#371D23" : "#FFB77A";
    c.beginPath();
    c.arc(x, y(targets + 15), 3, 0, TAU);
    c.fill();
  });
  const slingTop = y(table.sling[0]![1]);
  for (let j = 0; j < 3; j++) {
    const v = y(targets + 15) + 30 + j * 8;
    c.strokeStyle = (Math.floor(t / 200) + 2 - j) % 3 === 0 ? "#FFA154" : "#9A5C58";
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(180, v);
    c.lineTo(190, v - 5);
    c.lineTo(200, v);
    c.stroke();
  }
  if (!end?.box) {
    const row = Math.max(slingTop - 12, y(targets + 15) + 62);
    // The cabinet's eight progress lamps stay fixed during the finish.
    // Keep their small strip, leaving the moving ball and flippers live.
    if (end && typeof c.getTransform === "function") {
      const points = pinCallPoints(s);
      const key = `${row}:${won}:${GOALS.map((k) => points[k]).join()}`;
      const { a, b } = c.getTransform();
      const scale = Math.hypot(a, b);
      if (scale > 0) {
        keepIn(c, { x: 80, y: row - 20, w: 220, h: 40 }, "pinball-end-lamps", key, 1, scale, (g) => {
          g.lineCap = "round";
          lamps(g, s, row, won);
        });
      } else lamps(c, s, row, won);
    } else lamps(c, s, row, won);
  }
  // Slingshots flash where the ball met them.
  cab.slings.forEach((tr, i) => {
    const hit = over ? 0 : Math.max(0, 1 - (s.tick - (s.slingAt[i] ?? -999)) / 14);
    if (hit <= 0) return;
    const a = tr[0]!, b = tr[2]!;
    capsule(c, a[0], y(a[1]), b[0], y(b[1]), 3.4, `rgba(255,255,255,${(0.8 * hit).toFixed(2)})`);
    star(c, (a[0] + b[0]) / 2, (y(a[1]) + y(b[1])) / 2, 30 * hit + 6, "#FFD84A", hit);
  });
  // The flippers snap: white for a moment as each is raised.
  for (const side of [0, 1]) {
    const down = (s.held >> side) & 1;
    if (down && !fx.get(`was${side}`, 0) && !over) fx.log(`flip${side}`, { x: 0, y: 0, n: side });
    fx.set(`was${side}`, down);
    const [x, v] = table.pivots[side]!;
    const a = (pinFlipAngle(side, s.flips[side] ?? 0) * Math.PI) / 32768;
    const len = pinFlipLenOf(s);
    const flash = fx.latest(`flip${side}`, 5);
    flipper(c, x, y(v), x + len * Math.cos(a), y(v + len * Math.sin(a)), flash ? (1 - flash.age) ** 2 : 0, unit);
  }
  // The plunger.
  const dip = quiet ? 0 : cab.twitch;
  const waiting = !s.live && s.lost < pinBallsOf(s) && !over;
  const restY = waiting ? y(s.y / 256 + dip) : y(table.laneY);
  const spring = Math.max(10, h - restY - ballR - 2);
  c.fillStyle = cab.twitch && quiet ? GOLD : "#6E77A8";
  c.fillRect(360, h - spring, 14, spring - 3);
  c.fillStyle = "#E4E7FF";
  for (let j = 0; j * 4 + 2 < spring - 5; j++) c.fillRect(360, h - spring + 1 + j * 4, 14, 2.4);
  if (s.plunge && waiting && s.charge >= 0) pull(c, s, restY - 190, restY - 26, t);
  c.restore();

  // The balls still to play, top left.
  const left = over ? 0 : pinBallsOf(s) - s.lost - (s.live ? 1 : 0);
  noteHud({ label: "Balls left", value: String(left) });
  for (let i = 0; hudInWorld() && i < left; i++) {
    const at = livesSlot(i, { unit, size: 9 / unit, gap: 4 / unit });
    chromePost(c, at.x, at.y, 4.6);
    c.strokeStyle = "#F4FAFF";
    c.lineWidth = 0.9;
    c.beginPath();
    c.arc(at.x, at.y, 4.4, 0, TAU);
    c.stroke();
  }
  if (!over) extra(c, h);

  for (let i = 0; i < s.locked; i++) ball(c, P4_LOCK_X + 23, y(table.lockY) + 9 - (i % 2) * 17, ballR, null, 0.4);
  // What the ball strikes: light at the place, no words.
  fx.rise("lock", s.locksMade ?? 0, () => ({ x: P4_LOCK_X, y: table.lockY, n: 0 }));
  fx.rise("save", s.outSaves ?? 0, () => ({ x: s.x / 256, y: s.y / 256, n: 0 }));
  fx.rise("jack", s.jackpots ?? 0, () => ({ x: 190, y: table.jackpot.a[1], n: 0 }));
  fx.rise("drop", s.drops ?? 0, () => ({ x: s.x / 256, y: targets, n: 0 }));
  fx.rise("skill", s.skills ?? 0, () => ({ x: P4_LANE_POSTS[Math.max(0, s.skillLane)]! + 20, y: letters + 20, n: 0 }));
  if (!over) {
    table.bumpers.forEach(([x, v], i) => {
      const hit = 1 - (s.tick - (s.bumperAt[i] ?? -999)) / 14;
      if (hit > 0) star(c, x, y(v), quiet ? 16 : 16 + 20 * hit * hit, "#CFE8FF", hit);
    });
    for (const [name, ink, size] of IMPACTS)
      fx.each(name, 28, (e, age) => {
        if (!quiet) ring(c, ink, 1 - age, 2, e.x, y(e.y), 8 + size * ease(age));
        star(c, e.x, y(e.y), size * (quiet ? 0.35 : 0.7 * (1 - age) ** 2), ink, 1 - age);
      });
  }
  if (over && end) {
    const shine = end.still ? 0 : end.ms;
    const lamp = !won && pinCallLetters(s) === 4 ? 1 : 0.8;
    if (won) {
      winFinish(c, cab, h, end);
      flipperLight(c, cab, s, ease(from(end.ms, 560, 900)), end.ms > 2300 ? [GOLD] : ["#FFE25A", "#FF8FC8"], end.ms > 2600 ? 0 : shine);
    } else if (end.cause === "drain") {
      drainFinish(c, cab, h, end);
      flipperLight(c, cab, s, lamp * ease(from(end.ms, 620, 1000)), ["#FFE9C8"], end.ms > 2400 ? 0 : shine);
    } else {
      clockFinish(c, cab, h, end);
      flipperLight(c, cab, s, lamp * ease(from(end.ms, 520, 900)), ["#FFE9C8"], end.ms > 2300 ? 0 : shine);
    }
  }
  if (over && end?.cause === "drain") {
    const k = from(end.ms, 0, 430);
    if (!end.still && k < 1) ball(c, MID, y(table.pivots[0]![1]) + (h + 4 - y(table.pivots[0]![1])) * (0.25 + 0.75 * k * k), ballR, { x: MID, y: y(table.pivots[0]![1]) - 30 }, k * 6);
  } else if (!won) {
    const liveCount = s.live ? 1 : 0;
    for (let i = 0; i < liveCount + s.extras.length; i++) {
      const b = i < liveCount ? (s as unknown as P4Ball) : s.extras[i - liveCount]!;
      const p = cab.ballPoint(b);
      const trail = retroTrail(c, s.tick, `signed${i}`, p.x, p.y, 6);
      const tail = trail[0]!;
      ball(c, p.x, y(p.y), ballR, { x: tail.x, y: y(tail.y) }, (p.x + p.y) / 9);
    }
    if (waiting) ball(c, s.x / 256, y(s.y / 256 + dip), ballR, null, 0.4);
  }
  if (end) {
    boxDim(c, end, W, h);
    bankedSign(c, end, W, h, 0.75);
  }
}
