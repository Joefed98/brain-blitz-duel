/**
 * Flightpath's signed look (the December 2026 looks build; bullRev 11, today's stamp; display only). The daylight archery
 * field of the signed mock-up (branch claude/sports-mockups-a, review-fix/bullseye: near, middle, far), its own scene
 * rendered to pieces by scripts/looks-art/sports-a/: the field, the stand and its straw butt, the wind flags, the walnut
 * bow with its two lit strips (breath above the grip, draw below) and the quiver of arrows still to shoot.
 *
 * Every figure the picture carries is the sim's: the sight and each arrow go through one map (`fpFacePoint`) onto the
 * drawn face, whose radius is the sim's FP_FACE_R; the stand slides and bobs by `fpBossAt`; the strips are the breath and
 * the draw; the flags are the wind and the gusts. The stand is walked further down the field after every arrow (Joe's build
 * note): only the picture's scale, never the sim's range. Older stamps keep flight10.renderer.ts's world.
 */
import { scoreOutcome, WIN_SCORE, type RoundOutcome } from "@/lib/roundEnd/types";
import {
  FP_ARROWS, FP_CH, FP_DRAW, FP_DRAW_MAX, FP_EYE, FP_FACE_R, FP_FLY, FP_PER_END, FP_READY, FP_SHOW,
  BULLSEYE_REV_TRUE, fpBossAt, fpFlightPoint, fpGust12, fpGustAt, fpLevelName, fpReticle, fpScore, fpSettings, fpSight, fpSway, FP_X_R, type FpArrow, type FpState,
} from "./flight10";
import { FLIGHT_KIT } from "./flightLook.data";
import { beam, clamp01, dusk, footed, kitDraw, kitRows, lightAt, lightRing, mix, ramp, smooth, type KitPiece, type LookSize } from "./lookKit.renderer";
import { lookFinishNow, type LookFinish } from "./lookFinish";
import { sportsSprite } from "./sportsSprites";
import { reducedMotion } from "./art.renderer";

type Ctx = CanvasRenderingContext2D;
type Pt = { x: number; y: number };
type Size = LookSize;

const P = 256;
/** public/sports/flightpath/: the pictures this look draws. */
export const FLIGHT_LOOK_ART = ["field", "kit"] as const;

/* ------------------------------------------------------------------ the camera */

/** The signed screen's own px: 390 across; the stand's middle distance (82) at these places on it. */
const LINE_Y = 353;
const FACE_AT_82 = 88.17;
/** The face leans back a little, so it stands this much less tall than wide. */
const FACE_TALL = 0.9925;
/** The signed distances, near to far, seen at 104 and 64 per cent: the first arrow's and the last's. */
export const FP_NEAR = 104;
export const FP_FAR = 64;
const FOCAL = 1256;

export interface FpLookFrame {
  /** Canvas px to a signed px, and where signed (0, 0) lies. */
  s: number;
  ox: number;
  oy: number;
  /** The play area in signed px (the canvas, less what the phone's home bar covers). */
  w: number;
  h: number;
  /** The bow keeps to the right edge and the quiver to the left on a wider canvas. */
  edge: number;
}

/** The signed picture laid on a canvas: 390 across on every phone; a squat canvas (a computer, a card) sees more to the sides. */
export function fpLookFrame(size: Size): FpLookFrame {
  const s = Math.max(size.width / 640, Math.min(size.width / 390, (size.height - (size.foot ?? 0)) / 600));
  const w = size.width / s;
  const h = (size.height - (size.foot ?? 0)) / s;
  const line = LINE_Y + ((h - 792) * 59) / 152;
  return { s, ox: ((w - 390) / 2) * s, oy: (line - LINE_Y) * s, w, h, edge: (w - 390) / 2 };
}

/** How far the stand has been walked for arrow `i` (0 the first): the signed near to far, a step an arrow. */
export function fpStandScale(i: number): number {
  return FP_NEAR - ((FP_NEAR - FP_FAR) * Math.min(FP_ARROWS - 1, Math.max(0, i))) / (FP_ARROWS - 1);
}

/** The face's centre (no slide) and its radius across, in signed px, at a stand scale. */
export function fpFaceAt(pct: number): { x: number; y: number; r: number } {
  return { x: 192.8 - 24.75 * (pct / 82), y: LINE_Y + 0.305 * (pct - 82), r: (FACE_AT_82 * pct) / 82 };
}

/** Where a point of the target's plane (cm across and up from the face's centre at rest) is drawn, signed px. */
export function fpFacePoint(pct: number, x: number, y: number): Pt {
  const f = fpFaceAt(pct);
  return { x: f.x + (x * f.r) / FP_FACE_R, y: f.y - (y * f.r * FACE_TALL) / FP_FACE_R };
}

/* ------------------------------------------------------------------ what the sim says now */

const SETTLE = 20;
/** The stand's scale now: it glides back a step as the next arrow is nocked. */
export function fpStandNow(s: FpState): number {
  const i = Math.min(FP_ARROWS - 1, s.arrowIndex);
  const to = fpStandScale(i);
  if (s.phase !== FP_READY || i === 0) return to;
  return mix(fpStandScale(i - 1), to, smooth((s.tick - s.phaseTick) / SETTLE));
}

/** The stand's slide and bob now (cm). It eases onto a new arrow's slide while no arrow can yet be landing. */
export function fpStandShift(s: FpState): Pt {
  const i = Math.min(FP_ARROWS - 1, s.arrowIndex);
  const b = fpBossAt(s.setup.arrows[i]!, s.tick);
  let { x, y } = b;
  if (s.phase === FP_READY && i > 0) {
    const was = fpBossAt(s.setup.arrows[i - 1]!, s.tick);
    const k = smooth((s.tick - s.phaseTick) / SETTLE);
    x = mix(was.x, b.x, k);
    y = mix(was.y, b.y, k);
  } else if (s.phase === FP_SHOW || s.ended) {
    // The arrow stands where it struck: the butt holds still with it for the moment it is shown.
    const at = fpBossAt(s.setup.arrows[i]!, s.phase === FP_SHOW ? s.phaseTick : s.endedTick);
    x = at.x;
    y = at.y;
  }
  return { x: x / P, y: y / P };
}

/** The wind the flags show: the arrow's step and any gust, signed. */
export function fpWindNow(s: FpState): number {
  const plan = s.setup.arrows[Math.min(FP_ARROWS - 1, s.arrowIndex)]!;
  const i = Math.min(FP_ARROWS - 1, s.arrowIndex);
  if (s.rev >= BULLSEYE_REV_TRUE) return plan.wind * 2 + fpGust12(s.rng, fpLevelName(s), s.tick, i).flag * 2;
  return plan.wind * 2 + fpGustAt(s.rng, fpLevelName(s), s.tick, s.rev, Math.min(FP_ARROWS - 1, s.arrowIndex));
}

/** The arrows standing in the target now: this set's. */
export function fpSetArrows(s: FpState): FpArrow[] {
  const i = Math.min(FP_ARROWS - 1, s.arrowIndex);
  return s.arrows.slice(Math.floor(i / FP_PER_END) * FP_PER_END);
}

/** Whether the run is won as it stands (150 or more: Joe, 24 Dec 2026). */
export const fpWon = (s: FpState) => fpScore(s) >= WIN_SCORE;

/* ------------------------------------------------------------------ the finish's clock */

export type FpFinish = LookFinish<"clock" | "wide">;
/** The finishes' lengths, ms. The last arrow's flight is the round's own; each finish starts where it struck. */
export const FP_FINISH_MS = { win: 3400, loss: 3200 } as const;

/**
 * The box's result line, from what is stored: twelve arrows all in the inner X, or the rings when time ran out (the arrows
 * shot by then are not stored). Nothing for any other round.
 */
export function fpResultLine(stored: Readonly<Record<string, unknown>>): string | null {
  const { xs, total, finished } = stored;
  if (finished === false && typeof total === "number") return `Time expired after ${total} ring ${total === 1 ? "point" : "points"}`;
  return xs === FP_ARROWS ? "Last arrow hit the inner X" : null;
}

/** The round's outcome as Joe's rule reads it: 150 or more is a win; else the clock, or a twelfth arrow that was not enough. */
export const fpOutcome = (s: FpState): RoundOutcome => scoreOutcome(fpScore(s), s.ended === 2 ? "clock" : "wide");
/** The finish as the shared sequence has it (lookFinish.ts). */
export const fpFinishNow = (s: FpState, view: object): FpFinish | null => lookFinishNow("bullseye", view, !!s.ended, () => fpOutcome(s), FP_FINISH_MS);

/* ------------------------------------------------------------------ the field */

const piece = (name: keyof typeof FLIGHT_KIT): KitPiece => FLIGHT_KIT[name];

function drawField(ctx: Ctx, f: FpLookFrame, size: Size): void {
  const img = sportsSprite("flightpath", "field");
  if (img) {
    // 640 × 1100 signed px, its middle column at 195 and its line 154 below the signed top.
    const top = f.oy - 154 * f.s;
    ctx.drawImage(img, f.ox - 125 * f.s, top, 640 * f.s, 1100 * f.s);
    const foot = top + 1100 * f.s;
    if (foot < size.height) {
      ctx.fillStyle = "#4b7d12";
      ctx.fillRect(0, foot - 1, size.width, size.height - foot + 1);
    }
    if (top > 0) {
      ctx.fillStyle = "#79b4e8";
      ctx.fillRect(0, 0, size.width, top + 1);
    }
    return;
  }
  const hz = f.oy + (LINE_Y + 40) * f.s;
  const sky = ctx.createLinearGradient(0, 0, 0, hz);
  sky.addColorStop(0, "#79b4e8");
  sky.addColorStop(1, "#b9d6ec");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, size.width, hz + 1);
  ctx.fillStyle = "#2f5c17";
  ctx.fillRect(0, hz - 60 * f.s, size.width, 100 * f.s);
  const lawn = ctx.createLinearGradient(0, hz, 0, size.height);
  lawn.addColorStop(0, "#5f9a1e");
  lawn.addColorStop(1, "#4b7d12");
  ctx.fillStyle = lawn;
  ctx.fillRect(0, hz + 34 * f.s, size.width, size.height);
}

const POLES = [67.5, 288];
/** How stiffly a flag flies and how fast it ripples (ticks an eighth of a wave). */
function flagOf(wind: number, turn: number): { kind: "no" | "lo" | "hi"; pace: number } {
  const mag = Math.abs(wind) * turn;
  const kind = mag < 1 ? "no" : mag < 6 ? "lo" : "hi";
  return { kind, pace: kind === "hi" ? (mag > 9 ? 2.2 : 3.2) : kind === "lo" ? 5 : 11 };
}
/** The two flags: which way they fly is the wind's side, how stiffly its strength. */
function drawFlags(ctx: Ctx, f: FpLookFrame, { kind, pace, side }: FpNow["flag"], tick: number): void {
  const kit = sportsSprite("flightpath", "kit");
  if (!kit) {
    ctx.fillStyle = "#ff6416";
    for (const x of POLES) {
      const px = f.ox + x * f.s;
      ctx.beginPath();
      ctx.moveTo(px, f.oy + 166 * f.s);
      ctx.lineTo(px + side * { no: 6, lo: 30, hi: 54 }[kind] * f.s, f.oy + 186 * f.s);
      ctx.lineTo(px, f.oy + 208 * f.s);
      ctx.fill();
    }
    return;
  }
  POLES.forEach((x, i) => {
    const n = Math.floor(tick / pace + i * 3) & 7;
    const p = piece(`flag-${kind}-${n}` as keyof typeof FLIGHT_KIT);
    ctx.save();
    ctx.translate(f.ox + x * f.s, f.oy + 256.1 * f.s);
    if (side > 0) ctx.scale(-1, 1);
    kitDraw(ctx, kit, p, 0, 0, f.s);
    ctx.restore();
  });
}

/* ------------------------------------------------------------------ the stand and what stands in it */

const RINGS = ["#f0e2c2", "#f0e2c2", "#2b241f", "#2b241f", "#2f8cc9", "#2f8cc9", "#ea3a2b", "#ea3a2b", "#f3b633", "#f3b633"];

/** The target face alone (a check, or before the art is in): the ten rings on the sim's radii. */
function paintFace(ctx: Ctx, x: number, y: number, r: number): void {
  ctx.fillStyle = "#d9a24a";
  ctx.beginPath();
  ctx.ellipse(x, y, r * 1.25, r * 1.24, 0, 0, Math.PI * 2);
  ctx.fill();
  RINGS.forEach((c, i) => {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.ellipse(x, y, (r * (10 - i)) / 10, (r * FACE_TALL * (10 - i)) / 10, 0, 0, Math.PI * 2);
    ctx.fill();
  });
}

/** The stand: its shadow and timber where it stands, the straw butt lifted by the bob, knocked back by a hit. */
function drawStand(ctx: Ctx, f: FpLookFrame, pct: number, shift: Pt, jolt: number, bright = 0): void {
  const kit = sportsSprite("flightpath", "kit");
  const face = fpFaceAt(pct);
  const k = (pct / FP_NEAR) * f.s;
  const x = f.ox + (face.x + (shift.x * face.r) / FP_FACE_R) * f.s;
  const y = f.oy + face.y * f.s;
  const by = y - ((shift.y * face.r * FACE_TALL) / FP_FACE_R) * f.s;
  if (!kit) return paintFace(ctx, x, by, face.r * f.s);
  kitDraw(ctx, kit, piece("ground"), x, y, k);
  kitDraw(ctx, kit, piece("frame"), x, y, k);
  const kk = k * (1 - 0.012 * jolt);
  kitDraw(ctx, kit, piece("butt"), x, by - jolt * 1.5 * f.s, kk);
  if (bright > 0) {
    ctx.save();
    ctx.globalAlpha = bright;
    ctx.globalCompositeOperation = "lighter";
    kitDraw(ctx, kit, piece("butt"), x, by, kk);
    ctx.restore();
  }
}

const isStuck = (a: FpArrow) => a.lx * a.lx + a.ly * a.ly <= (73 * P) ** 2;

/** One arrow standing in the butt at its own point, quivering from its strike (`since` ticks ago). */
function drawStuck(ctx: Ctx, f: FpLookFrame, pct: number, shift: Pt, a: FpArrow, i: number, since: number, large = true): void {
  const kit = sportsSprite("flightpath", "kit");
  const q = fpFacePoint(pct, shift.x + a.lx / P, shift.y + a.ly / P);
  const x = f.ox + q.x * f.s;
  const y = f.oy + q.y * f.s;
  const k = (pct / FP_NEAR) * f.s;
  const n = i % 5;
  if (!kit) {
    ctx.strokeStyle = "#17120d";
    ctx.lineWidth = Math.max(2, 2.4 * k);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + [-16, 6, -9, -5, 11][n]! * k, y + [-8, -12, -6, -14, -4][n]! * k);
    ctx.stroke();
    return;
  }
  drawStuckShade(ctx, kit, f, pct, shift, a, i, since);
  const shake = stuckShake(since);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(shake);
  // A little larger than life at the far end, so a landed arrow is never lost on the face.
  kitDraw(ctx, kit, piece(`stuck${n}` as keyof typeof FLIGHT_KIT), 0, 0, large ? k * fpStuckBig(pct) : k);
  ctx.restore();
}
const stuckShake = (since: number) => (since < 40 ? 0.2 * Math.exp(-since / 9) * Math.sin(since * 1.9) : 0);
export const fpStuckBig = (pct: number) => mix(1.2, 1.5, clamp01((FP_NEAR - pct) / (FP_NEAR - FP_FAR)));

/** Its long shadow over the straw, no further than the butt's edge. */
function drawStuckShade(ctx: Ctx, kit: CanvasImageSource, f: FpLookFrame, pct: number, shift: Pt, a: FpArrow, i: number, since: number): void {
  const q = fpFacePoint(pct, shift.x + a.lx / P, shift.y + a.ly / P);
  const k = (pct / FP_NEAR) * f.s;
  const face = fpFaceAt(pct);
  ctx.save();
  ctx.beginPath();
  ctx.arc(f.ox + (face.x + (shift.x * face.r) / FP_FACE_R) * f.s, f.oy + (face.y - (shift.y * face.r) / FP_FACE_R) * f.s, 137 * k, 0, Math.PI * 2);
  ctx.clip();
  ctx.translate(f.ox + q.x * f.s, f.oy + q.y * f.s);
  ctx.rotate(stuckShake(since) * 0.35);
  kitDraw(ctx, kit, piece(`stucksh${i % 5}` as keyof typeof FLIGHT_KIT), 0, 0, k);
  ctx.restore();
}

/** Where a missed arrow comes down: past the butt, on the stand's leg if it met it, else in the grass behind. */
function missedAt(pct: number, shift: Pt, a: FpArrow): { x: number; y: number; leg: boolean } {
  const f = fpFaceAt(pct);
  const k = f.r / FP_FACE_R;
  const x = shift.x + a.lx / P;
  const y = shift.y + a.ly / P;
  // The legs lean out from ±36 cm at the face's top to ±74 at their feet, 112 cm below its centre.
  const down = Math.max(-60, Math.min(108, -y + 6));
  const legX = 46 + (down + 60) * 0.166;
  const rel = x - shift.x;
  if (Math.abs(Math.abs(rel) - legX) < 7 && down > 40) return { x: f.x + (shift.x + Math.sign(rel) * legX) * k, y: f.y + down * k, leg: true };
  const past = 0.86;
  return { x: f.x + x * k * past, y: f.y + 78 * k + 6, leg: false };
}

/** An arrow standing in timber or turf, seen from behind it. */
function drawFallen(ctx: Ctx, f: FpLookFrame, at: Pt & { leg: boolean }, side: number, k: number, since: number): void {
  const shake = since < 40 ? 0.3 * Math.exp(-since / 8) * Math.sin(since * 1.9) : 0;
  const x = f.ox + at.x * f.s;
  const y = f.oy + at.y * f.s;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(shake + (at.leg ? side * 0.95 : side * 0.3));
  arrowBody(ctx, { x: 0, y: 0 }, { x: 0, y: -(at.leg ? 58 : 34) * k }, 3.1 * k, 0);
  ctx.restore();
}

/* ------------------------------------------------------------------ an arrow on its way */

/** An arrow from its point to its nock: carbon shaft, red wrap, striped feathers, amber nock. `flex` bows the shaft. */
function arrowBody(ctx: Ctx, tip: Pt, tail: Pt, w: number, flex: number): void {
  const dx = tail.x - tip.x;
  const dy = tail.y - tip.y;
  const L = Math.hypot(dx, dy) || 1;
  const nx = -dy / L;
  const ny = dx / L;
  const at = (t: number, off = 0): Pt => {
    const b = 4 * flex * t * (1 - t);
    return { x: tip.x + dx * t + nx * (b + off), y: tip.y + dy * t + ny * (b + off) };
  };
  const run = (a: number, b: number, colour: string, width: number) => {
    ctx.strokeStyle = colour;
    ctx.lineWidth = width;
    ctx.beginPath();
    const n = 6;
    for (let i = 0; i <= n; i++) {
      const q = at(a + ((b - a) * i) / n);
      if (i) ctx.lineTo(q.x, q.y);
      else ctx.moveTo(q.x, q.y);
    }
    ctx.stroke();
  };
  ctx.lineCap = "butt";
  run(0, 0.05, "#9fb0b8", w * 0.9);
  run(0.04, 0.96, "#12191d", w);
  run(0.06, 0.7, "rgba(120,150,165,0.55)", w * 0.28);
  run(0.6, 0.68, "#c5202a", w * 1.08);
  run(0.69, 0.71, "#f0b430", w * 1.08);
  for (const [side, colour, bar] of [[1, "#f3e8cf", "#7d6a4c"], [-1, "#d8c9a6", "#5f4e36"]] as const) {
    ctx.fillStyle = colour;
    ctx.beginPath();
    const a = at(0.74);
    const b = at(0.8, side * w * 2.3);
    const c = at(0.92, side * w * 2.5);
    const d = at(0.95);
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.lineTo(c.x, c.y);
    ctx.lineTo(d.x, d.y);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = bar;
    ctx.lineWidth = Math.max(0.5, w * 0.35);
    for (const t of [0.81, 0.86, 0.91]) {
      const q = at(t, side * w * 0.6);
      const r = at(t - 0.02, side * w * 2.2);
      ctx.beginPath();
      ctx.moveTo(q.x, q.y);
      ctx.lineTo(r.x, r.y);
      ctx.stroke();
    }
  }
  run(0.95, 1, "#ff9d1c", w * 1.15);
}

/** The bow stands this far in front of the eye (the scene's metres) and the point rests here. */
const REST = { x: 0.1003, z: 0.0385, d: 0.9 };
const METRE = 0.784 / FP_FACE_R;
/** The scene's range to the stand at a scale. */
const rangeAt = (pct: number) => (11.3 * 82) / pct;

/** Where the arrow is at a share `u` of its flight, signed px and how large a metre is there; `lead` draws a point behind it. */
function flightAt(s: FpState, pct: number, u: number, back: number): { p: Pt; m: number } {
  const fl = s.flight!;
  const full = rangeAt(pct);
  const d = Math.max(0.42, REST.d + (full - REST.d) * u - back);
  const v = Math.max(0, (d - REST.d) / (full - REST.d));
  const t = v * fl.T;
  const q = fpFlightPoint(fl, t, (fl.dx * v * v) / Math.max(0.0001, u * u));
  const x = (q.x / P) * METRE;
  const rise = (q.y / P - (FP_EYE + (FP_CH - FP_EYE) * v)) * METRE;
  const end = fpFacePoint(pct, 0, 0);
  // the stand's centre in metres from the eye's own line, so the flight ends exactly on the drawn face
  const ex = ((end.x - 195) * full) / FOCAL;
  const ey = ((end.y - 326.6) * full) / FOCAL;
  const rest = Math.max(0, (d - 0.42) / (REST.d - 0.42));
  const X = v > 0 ? REST.x * (1 - v) + ex * v + x : REST.x + (1 - Math.min(1, rest)) * 0.05;
  const Y = v > 0 ? REST.z * (1 - v) + ey * v - rise : REST.z + (1 - Math.min(1, rest)) * 0.05;
  return { p: { x: 195 + (X * FOCAL) / d, y: 326.6 + (Y * FOCAL) / d }, m: FOCAL / d };
}

/** An arrow on its way: its point and its nock (signed px, and how large a metre is there), how it bows. */
function flightNow(s: FpState, pct: number): { u: number; since: number; tip: { p: Pt; m: number }; tail: { p: Pt; m: number }; flex: number } {
  const fl = s.flight!;
  const since = s.tick - fl.t0;
  const u = clamp01(since / fl.T);
  const tip = flightAt(s, pct, u, 0);
  const tail = flightAt(s, pct, u, 0.86);
  // seen from the archer's side of the string, so an arrow far down the field still shows its length
  const lean = 24 * smooth(u * 1.6) * mix(0.8, 1, (pct - FP_FAR) / (FP_NEAR - FP_FAR));
  tail.p.x += lean * 0.9;
  tail.p.y += lean * 0.42;
  // the shaft bends and straightens as it goes, most as it leaves the string
  return { u, since, tip, tail, flex: 0.075 * Math.exp(-since / 11) * Math.sin(since * 1.15 + 0.4) };
}

/** The air it leaves: a thin ribbon back along its own path. */
function drawTrail(ctx: Ctx, f: FpLookFrame, s: FpState, pct: number, u: number, since: number, trail: string): void {
  if (since <= 3) return;
  const to = (p: Pt): Pt => ({ x: f.ox + p.x * f.s, y: f.oy + p.y * f.s });
  for (let i = 0; i < 7; i++) {
    const a = to(flightAt(s, pct, u, 0.86 + i * 0.55 * (0.4 + u)).p);
    const b = to(flightAt(s, pct, u, 0.86 + (i + 1) * 0.55 * (0.4 + u)).p);
    ctx.strokeStyle = `rgba(${trail},${0.34 * (1 - i / 7)})`;
    ctx.lineWidth = Math.max(1, 3.4 * (1 - i / 8)) * f.s;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  }
}

function drawFlight(ctx: Ctx, f: FpLookFrame, s: FpState, pct: number, trail: string): void {
  const { u, since, tip, tail, flex } = flightNow(s, pct);
  drawTrail(ctx, f, s, pct, u, since, trail);
  const to = (p: Pt): Pt => ({ x: f.ox + p.x * f.s, y: f.oy + p.y * f.s });
  const L = Math.hypot(tail.p.x - tip.p.x, tail.p.y - tip.p.y);
  arrowBody(ctx, to(tip.p), to(tail.p), Math.max(2.3, 0.0125 * tip.m) * f.s, flex * L * f.s);
}

/* ------------------------------------------------------------------ the archer's end */

/** Four white arcs with a dark edge, open in the middle: where the arrow is pointed. */
function drawSight(ctx: Ctx, f: FpLookFrame, pct: number, s: FpState): void {
  const w = fpSight(s);
  const q = fpFacePoint(pct, w.x / P, w.y / P);
  const r = fpFaceAt(pct).r * 0.325 * f.s;
  sightArcs(ctx, f.ox + q.x * f.s, f.oy + q.y * f.s, r, f.s);
}
function sightArcs(ctx: Ctx, x: number, y: number, r: number, s: number): void {
  for (const [lw, colour, gap] of [[4, "rgba(10,15,28,0.85)", 0.142], [2, "#ffffff", 0.16]] as const) {
    ctx.strokeStyle = colour;
    ctx.lineWidth = lw * Math.max(1, s);
    ctx.lineCap = "butt";
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.arc(x, y, r, (i * Math.PI) / 2 + gap, ((i + 1) * Math.PI) / 2 - gap);
      ctx.stroke();
    }
  }
}

/** bullRev 12's sight: what the colours say. White while the hand settles, green while it is steady, orange once the breath is gone. */
const SIGHT = { open: "#ffffff", steady: "#4dff9a", spent: "#ff8a3c", edge: "rgba(8,12,24,0.88)" } as const;
/**
 * bullRev 12: the dot on the very point the arrow would strike, and round it the ring that holds the hand's whole wobble.
 * The ring closes as the hand steadies; steady, it is green and its light runs round as the breath does. Drawn over both
 * views at the screen's own sharpness.
 */
export function drawTrueSight(ctx: Ctx, now: FpNow): void {
  const { s, f, pct } = now;
  if (!now.sight || s.rev < BULLSEYE_REV_TRUE) return;
  const w = fpReticle(s);
  const at = (x: number, y: number) => {
    const q = fpFacePoint(pct, x / P, y / P);
    return { x: f.ox + q.x * f.s, y: f.oy + q.y * f.s };
  };
  const dot = at(w.x, w.y);
  const mid = at(w.cx, w.cy);
  const cm = (fpFaceAt(pct).r / FP_FACE_R) * f.s;
  const u = Math.max(1, f.s);
  const r = Math.max(FP_X_R * cm + 4 * u, (w.r / P) * cm + 5 * u);
  const drawn = s.phase === FP_DRAW;
  const colour = w.steady ? SIGHT.steady : w.spent ? SIGHT.spent : SIGHT.open;
  const gap = w.steady ? 0 : 0.2;
  const left = w.steady ? 1 - s.breathUsed / fpSettings(s).breath : 1;
  ctx.save();
  ctx.lineCap = "butt";
  ctx.globalAlpha = drawn ? 1 : 0.75;
  for (const [lw, c, share] of [[6.4, SIGHT.edge, 1], [w.steady ? 3.8 : 2.8, colour, left]] as const) {
    ctx.strokeStyle = c;
    ctx.lineWidth = lw * u;
    for (let i = 0; i < 4; i++) {
      const from = -Math.PI / 2 + (i * Math.PI) / 2 + gap;
      const to = Math.min(-Math.PI / 2 + share * Math.PI * 2, from - gap + Math.PI / 2 - gap);
      if (to <= from) break;
      ctx.beginPath();
      ctx.arc(mid.x, mid.y, r, from, to);
      ctx.stroke();
    }
  }
  // Keep the four guides on the hand centre while the arrow point breathes.
  if (drawn) {
    ctx.beginPath();
    for (let i = 0; i < 4; i++) {
      const dx = Math.cos(i * Math.PI / 2);
      const dy = Math.sin(i * Math.PI / 2);
      ctx.moveTo(mid.x + dx * (r + 3 * u), mid.y + dy * (r + 3 * u));
      ctx.lineTo(mid.x + dx * (r + 11 * u), mid.y + dy * (r + 11 * u));
    }
    ctx.lineCap = "round";
    ctx.strokeStyle = SIGHT.edge;
    ctx.lineWidth = 5 * u;
    ctx.stroke();
    ctx.strokeStyle = colour;
    ctx.lineWidth = 2.5 * u;
    ctx.stroke();
  }
  ctx.fillStyle = SIGHT.edge;
  ctx.beginPath();
  ctx.arc(dot.x, dot.y, 5.2 * u, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.arc(dot.x, dot.y, 3.4 * u, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** bullRev 12's strike: a ring thrown out from the point and what it scored, over the target for the moment the arrow is shown. */
export function drawStrikeCall(ctx: Ctx, now: FpNow): void {
  const { s, f, pct, shift } = now;
  if (s.rev < BULLSEYE_REV_TRUE || s.phase !== FP_SHOW || now.fin) return;
  const a = s.arrows.at(-1);
  if (!a) return;
  const t = s.tick - s.phaseTick;
  const stuck = isStuck(a);
  const q = stuck ? fpFacePoint(pct, shift.x + a.lx / P, shift.y + a.ly / P) : missedAt(pct, shift, a);
  const x = f.ox + q.x * f.s;
  const y = f.oy + q.y * f.s;
  const u = Math.max(1, f.s);
  const gold = a.ring === 10;
  const out = clamp01(t / 16);
  ctx.save();
  if (stuck && out < 1) {
    ctx.globalAlpha = (1 - out) * 0.95;
    ctx.strokeStyle = gold ? "#ffe07a" : "#ffffff";
    ctx.lineWidth = mix(7, 1.5, out) * u;
    ctx.beginPath();
    ctx.arc(x, y, mix(6, gold ? 74 : 46, 1 - (1 - out) ** 2.4) * u, 0, Math.PI * 2);
    ctx.stroke();
  }
  const pop = t < 7 ? mix(0.5, 1.18, smooth(t / 7)) : mix(1.18, 1, smooth((t - 7) / 6));
  ctx.globalAlpha = clamp01(t / 3) * (1 - ramp(t, 28, 36));
  ctx.translate(x, Math.max(f.oy + 210 * f.s, y - 52 * u) - 8 * smooth(t / 24) * u);
  ctx.scale(pop, pop);
  ctx.font = `800 ${Math.round((gold ? 46 : 38) * u)}px 'Archivo', system-ui, sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.lineJoin = "round";
  ctx.lineWidth = 8 * u;
  ctx.strokeStyle = SIGHT.edge;
  const word = a.x10 ? "X" : a.ring ? String(a.ring) : "Miss";
  ctx.strokeText(word, 0, 0);
  ctx.fillStyle = gold ? "#ffd24a" : "#ffffff";
  ctx.fillText(word, 0, 0);
  ctx.restore();
}

/** Where the quiver's foot stands on the canvas and how large it is: it keeps to the bottom left corner. */
function quiverAt(f: FpLookFrame, fin: FpFinish | null = null): { x: number; y: number; k: number } {
  const t = clamp01((f.h - 640) / 152);
  // the picture's foot, not the stand's line
  const foot = f.h > 792 ? 895 + (f.h - 792) : f.h < 640 ? 757 + (f.h - 640) : mix(757, 895, t);
  return { x: f.ox + (mix(61, 65, t) - f.edge) * f.s, y: (foot + (fin ? 340 * smooth(fin.t / 420) : 0)) * f.s, k: mix(0.712, 1, t) * f.s };
}

/** Show the front row only. As an arrow lifts, the next reserve fills its seat. */
function drawQuiver(ctx: Ctx, { own: f, left, lift, fin }: FpNow): void {
  if (fin && fin.t >= 420) return;
  const kit = sportsSprite("flightpath", "kit");
  if (!kit) return;
  const { x, y, k } = quiverAt(f, fin);
  const arrow = piece("qarrow");
  const seat = (i: number) => ({ x: x + ((i - 1) * 24 - 3.7) * k, y: y - 47 * k, k });
  kitDraw(ctx, kit, piece("quiversh"), x, y, k);
  const DISC = -196;
  const rows = Array.from({ length: Math.min(left, FP_PER_END) }, (_, i) => i);
  for (const i of rows) {
    const q = seat(i);
    kitRows(ctx, kit, arrow, q.x, q.y, q.k, (DISC * k + y - q.y) / q.k, 999);
  }
  kitDraw(ctx, kit, piece("quiver"), x, y, k);
  for (const i of rows) {
    const q = seat(i);
    kitRows(ctx, kit, arrow, q.x, q.y, q.k, -999, ((DISC - 0.5) * k + y - q.y) / q.k);
  }
  if (lift > 0 && lift < 1) {
    const q = seat(left % FP_PER_END);
    ctx.save();
    ctx.globalAlpha = 1 - lift;
    kitRows(ctx, kit, arrow, q.x + 30 * lift * k, q.y - 90 * lift * lift * k, q.k, -999, -120);
    ctx.restore();
  }
}

/** The lit strips' ends on the signed screen: the breath's above the grip, the draw's below it. */
const BREATH_STRIP = [181, 335] as const;
const DRAW_STRIP = [488, 641] as const;

interface BowNow {
  /** 0 at rest to 1 drawn; past 0 the other way as the string comes home. */
  draw: number;
  /** The strips, 0 to 1. */
  breath: number;
  pull: number;
  /** The hand's shake, signed px. */
  dx: number;
  dy: number;
  arrow: number;
}

/** The strips as they are lit: from and to (signed px down the bow) and how brightly. A spent breath flickers low before it goes. */
function litStrips(b: BowNow, tick: number): [number, number, number][] {
  const top = mix(BREATH_STRIP[1], BREATH_STRIP[0], clamp01(b.breath));
  const foot = mix(DRAW_STRIP[0], DRAW_STRIP[1], clamp01(b.pull));
  const out: [number, number, number][] = [];
  if (b.breath > 0.01) out.push([top, BREATH_STRIP[1], b.breath < 0.3 ? 0.6 + 0.4 * Math.sin(tick * 0.5) : 1]);
  if (b.pull > 0.01) out.push([DRAW_STRIP[0], foot, 0.75 + 0.25 * b.pull]);
  return out.filter(([from, to]) => to - from >= 1);
}
function drawHalo(ctx: Ctx, kit: CanvasImageSource, x: number, y: number, s: number, from: number, to: number, a: number): void {
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  ctx.globalAlpha = a;
  kitRows(ctx, kit, piece("halos"), x, y, s, from - 9, to + 9);
  ctx.restore();
}

function drawBow(ctx: Ctx, f: FpLookFrame, b: BowNow, tick: number): void {
  const kit = sportsSprite("flightpath", "kit");
  const x = f.ox + (f.edge + b.dx) * f.s;
  const y = f.oy + b.dy * f.s;
  if (!kit) {
    ctx.strokeStyle = "#7a3d18";
    ctx.lineWidth = 22 * f.s;
    ctx.beginPath();
    ctx.moveTo(x + 362 * f.s, y + 160 * f.s);
    ctx.quadraticCurveTo(x + 330 * f.s, y + 400 * f.s, x + 372 * f.s, y + 660 * f.s);
    ctx.stroke();
    return;
  }
  const bow = piece("bow");
  const rest = 1 - b.draw;
  // the limbs: at rest they stand straighter; drawn, their tips come back to the archer
  const TOP = 166;
  const FOOT = 652;
  const STEP = 26;
  for (let e = TOP; e > -100; e -= STEP) kitRows(ctx, kit, bow, x, y, f.s, e - STEP, e + 0.6, -rest * 13 * ((TOP - e + STEP / 2) / 190) ** 1.7);
  for (let e = FOOT; e < 895; e += STEP) kitRows(ctx, kit, bow, x, y, f.s, e - 0.6, e + STEP, -rest * 13 * ((e - FOOT + STEP / 2) / 190) ** 1.7);
  kitRows(ctx, kit, bow, x, y, f.s, TOP, FOOT);
  for (const [from, to, a] of litStrips(b, tick)) {
    kitRows(ctx, kit, piece("strips"), x, y, f.s, from, to);
    drawHalo(ctx, kit, x, y, f.s, from, to, a);
  }
  if (b.arrow > 0) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, b.arrow * 1.6);
    const slide = (1 - smooth(b.arrow)) * 34 - rest * 5;
    kitDraw(ctx, kit, piece("nocked"), x + slide * f.s, y + slide * 1.25 * f.s, f.s);
    ctx.restore();
  }
}

/* ------------------------------------------------------------------ the whole picture */

/** Straw and splinters thrown from a strike `since` ticks ago. */
function drawChips(ctx: Ctx, x: number, y: number, k: number, since: number, n: number, colours: readonly string[]): void {
  if (since > 46) return;
  const travel = since * (1.18 - 0.012 * since);
  const fall = 0.05 * k * since * since;
  ctx.globalAlpha = clamp01(1.5 - since / 30);
  for (let i = 0; i < n; i++) {
    const a = -Math.PI / 2 + ((i * 2.399) % 2.6) - 1.3;
    const v = (0.7 + ((i * 7) % 10) / 9) * k;
    const px = x + Math.cos(a) * v * travel;
    const py = y + Math.sin(a) * v * travel + fall;
    ctx.fillStyle = colours[i % colours.length]!;
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(i + travel * (i % 2 ? 0.25 : -0.17));
    ctx.fillRect(-1.6 * k, -0.7 * k, 3.2 * k, 1.4 * k);
    ctx.restore();
  }
  ctx.globalAlpha = 1;
}

/** What this moment of the round is, for either view. */
export interface FpNow {
  s: FpState;
  f: FpLookFrame;
  /** The archer's own things (the bow and the quiver) keep to this frame: bullRev 12 looks closer at the target, not at them. */
  own: FpLookFrame;
  pct: number;
  shift: Pt;
  fin: FpFinish | null;
  /** The butt knocked back by a hit (1 at the strike). */
  jolt: number;
  flag: { kind: "no" | "lo" | "hi"; pace: number; side: number };
  /** The arrows that have landed and still stand: where, which of the round's, ticks since it struck, how solid it is. */
  landed: { a: FpArrow; i: number; since: number; alpha: number; stuck: boolean; newest: boolean }[];
  flying: ReturnType<typeof flightNow> | null;
  trail: string;
  sight: boolean;
  /** The quiver: how many stand in it, and the next one lifting out. */
  left: number;
  lift: number;
  bow: BowNow;
}
/** bullRev 12: with the bow drawn the eye goes to the target. It is seen as large as a stand at FOCUS per cent, however far it has been walked, and no closer than FOCUS_MOST. */
const FOCUS = 124;
const FOCUS_MOST = 1.6;
const focus = new WeakMap<object, { tick: number; k: number }>();
function focusFrame(s: FpState, f: FpLookFrame, pct: number, view: object, fin: FpFinish | null): FpLookFrame {
  if (s.rev < BULLSEYE_REV_TRUE) return f;
  const want = s.phase === FP_READY ? 0 : 1;
  const was = focus.get(view);
  const gone = was ? s.tick - was.tick : -1;
  // Once play is over the zoom stays where the last frame of play had it, so the target keeps its size through the finish.
  const over = s.ended || !!fin;
  const k = !was || gone < 0 || gone > 60 ? want : over ? was.k : was.k + (want - was.k) * (1 - 0.87 ** gone);
  if (!was || gone !== 0) focus.set(view, { tick: s.tick, k });
  const z = 1 + (Math.max(1, Math.min(FOCUS_MOST, FOCUS / pct)) - 1) * k;
  const at = fpFaceAt(pct);
  return { ...f, s: f.s * z, ox: f.ox + at.x * f.s * (1 - z), oy: f.oy + at.y * f.s * (1 - z) };
}

/** bullRev 12: the whole picture takes the strike, a small knock that dies in a sixth of a second. */
function struckFrame(s: FpState, f: FpLookFrame): FpLookFrame {
  const t = s.tick - s.phaseTick;
  if (s.rev < BULLSEYE_REV_TRUE || s.phase !== FP_SHOW || t >= 14 || reducedMotion()) return f;
  const by = (s.arrows.at(-1)?.ring === 10 ? 5 : 3) * Math.exp(-t / 3.5) * f.s;
  return { ...f, ox: f.ox + by * 0.5 * Math.sin(t * 2.1), oy: f.oy - by * Math.cos(t * 1.7) };
}
export function fpLookNow(s: FpState, size: Size, view: { foot?: number }, frame = fpLookFrame(footed(size, view))): FpNow {
  const fin = fpFinishNow(s, view);
  // The finish plays where the last arrow landed, at the size it was played at (Joe, 30 Dec 2026: the same camera; it came forward to 228 px before).
  const pct = fpStandNow(s);
  const own = struckFrame(s, frame);
  const f = focusFrame(s, own, pct, view, fin);
  const index = Math.min(FP_ARROWS - 1, s.arrowIndex);
  const from = Math.floor(index / FP_PER_END) * FP_PER_END;
  const shown = s.phase === FP_SHOW ? s.tick - s.phaseTick : 99;
  const last = s.arrows.at(-1);
  const since = s.phase === FP_SHOW ? shown : fin ? 40 + fin.t * 0.06 : 99;
  const wind = fpWindNow(s);
  const turning = s.phase === FP_READY && s.arrowIndex > 0 ? smooth((s.tick - s.phaseTick) / 16) : 1;
  // the set just finished is drawn out of the straw as the next begins
  const fresh = s.phase === FP_READY && index > 0 && index % FP_PER_END === 0 ? 1 - ramp(s.tick - s.phaseTick, 2, 14) : 0;
  const landed: FpNow["landed"] = [];
  const stand = (arrows: FpArrow[], at: number, alpha: number) =>
    arrows.forEach((a, j) => {
      const newest = at + j === s.arrows.length - 1;
      landed.push({ a, i: at + j, since: newest ? since : 99, alpha, stuck: isStuck(a), newest });
    });
  if (fresh > 0) stand(s.arrows.slice(index - FP_PER_END, index), index - FP_PER_END, fresh);
  stand(fpSetArrows(s), from, 1);
  const ready = s.phase === FP_READY || s.phase === FP_DRAW;
  const nock = s.phase === FP_READY && s.arrowIndex > 0 ? clamp01((s.tick - s.phaseTick) / 16) : ready ? 1 : 0;
  const gone = s.flight && (s.phase === FP_FLY || s.phase === FP_SHOW) ? s.tick - s.flight.t0 : 99;
  const pull = s.phase === FP_DRAW ? clamp01(s.drawV / FP_DRAW_MAX) : 0;
  const L = fpSettings(s);
  const sway = s.phase === FP_DRAW && !s.ended ? fpSway(s) : { x: 0, y: 0 };
  // the hand: it follows the sway, and trembles the longer it holds past its breath
  const tired = s.phase === FP_DRAW && !s.ended ? clamp01((s.over ?? 0) / 90) : 0;
  const kick = gone < 20 ? Math.exp(-gone / 5) : 0;
  return {
    s, f, own, pct, shift: fpStandShift(s), fin, landed,
    jolt: shown < 24 && last && isStuck(last) ? (s.rev >= BULLSEYE_REV_TRUE ? 2.4 : 1) * Math.exp(-shown / 5) * Math.cos(shown * 0.9) : 0,
    flag: { ...flagOf(wind, turning), side: wind > 0 ? 1 : -1 },
    flying: s.phase === FP_FLY && s.flight ? flightNow(s, pct) : null,
    trail: index === FP_ARROWS - 1 && fpWon(s) ? "255,214,120" : "255,255,255",
    sight: !s.ended && ready,
    left: Math.max(0, FP_ARROWS - 1 - index),
    lift: s.phase === FP_READY && s.arrowIndex > 0 ? nock : 0,
    bow: {
      draw: gone < 40 ? -0.42 * Math.exp(-gone / 6) * Math.sin(gone * 1.4 + 1.2) : pull,
      breath: fin ? ramp(fin.t, 0, 260) : s.phase === FP_READY ? nock : s.phase === FP_DRAW ? 1 - s.breathUsed / L.breath : 0,
      pull,
      dx: ((sway.x / P) * 0.5 + tired * 1.6 * Math.sin(s.tick * 1.9)) + kick * 5,
      dy: ((-sway.y / P) * 0.5 + tired * 1.4 * Math.cos(s.tick * 2.3)) - kick * 6,
      // a win on the clock keeps the arrow it never needed on the string; a loss drops it
      arrow: s.ended ? (fin?.win && s.arrows.length < FP_ARROWS ? 1 : 0) : nock,
    },
  };
}

/** Straw or turf thrown up where the newest arrow has just come down. */
function drawStrike(ctx: Ctx, { f, pct, shift }: FpNow, { a, since, stuck, newest }: FpNow["landed"][number]): void {
  if (!newest || since >= 46) return;
  const q = stuck ? fpFacePoint(pct, shift.x + a.lx / P, shift.y + a.ly / P) : missedAt(pct, shift, a);
  drawChips(ctx, f.ox + q.x * f.s, f.oy + q.y * f.s, (pct / FP_NEAR) * f.s, since, stuck ? 6 : 10, stuck ? ["#e9c069", "#d7a13f", "#f4dc9a"] : ["#c98a4a", "#e0a868", "#8f5a2a"]);
}

/** The field, the flags and the stand, with nothing in it. */
export function drawFlightLookWorld(ctx: Ctx, s: FpState, size: Size, now = fpLookNow(s, size, {})): void {
  drawField(ctx, now.f, size);
  drawFlags(ctx, now.f, now.flag, s.tick);
  drawStand(ctx, now.f, now.pct, now.shift, now.jolt);
}

/** Flightpath's whole picture on today's stamp. */
export function drawFlightLook(ctx: Ctx, s: FpState, size: Size, view: { foot?: number }): void {
  const now = fpLookNow(s, size, view);
  const { f, pct, shift, fin } = now;
  drawFlightLookWorld(ctx, s, size, now);
  for (const l of now.landed) {
    ctx.save();
    ctx.globalAlpha = l.alpha;
    if (l.stuck && fin?.win) {
      // Keep the point fixed at the actual strike as the coloured flights fan out.
      const at = fpFacePoint(pct, shift.x + l.a.lx / P, shift.y + l.a.ly / P);
      const tip = { x: f.ox + at.x * f.s, y: f.oy + at.y * f.s };
      const side = l.i % FP_PER_END - 1;
      const length = mix(15, 53, ramp(fin.t, 0, 420)) * f.s;
      arrowBody(ctx, tip, { x: tip.x + length * (side || 0.7), y: tip.y + length * (side ? -0.65 : 0.85) }, 2.2 * f.s, 0);
    } else if (l.stuck) drawStuck(ctx, f, pct, shift, l.a, l.i, l.since);
    else drawFallen(ctx, f, missedAt(pct, shift, l.a), Math.sign(l.a.lx) || 1, (pct / FP_NEAR) * f.s, l.since);
    drawStrike(ctx, now, l);
    ctx.restore();
  }
  if (now.flying) drawFlight(ctx, f, s, pct, now.trail);
  if (now.sight && s.rev < BULLSEYE_REV_TRUE) drawSight(ctx, f, pct, s);
  drawQuiver(ctx, now);
  drawBow(ctx, now.own, now.bow, s.tick);
  drawTrueSight(ctx, now);
  drawStrikeCall(ctx, now);
  if (fin) {
    drawFinishOver(ctx, now, size);
    drawFinishLight(ctx, now);
    drawFinishRings(ctx, now);
    drawFinishLast(ctx, now, size);
  }
}

/** Where the face's centre is on the canvas now. */
function faceNow({ f, pct, shift }: FpNow): { x: number; y: number; r: number } {
  const face = fpFaceAt(pct);
  return { x: f.ox + (face.x + (shift.x * face.r) / FP_FACE_R) * f.s, y: f.oy + (face.y - (shift.y * face.r) / FP_FACE_R) * f.s, r: face.r * f.s };
}
/** Where the last arrow came down, on the canvas. */
function lastNow({ s, f, pct, shift }: FpNow): Pt | null {
  const a = s.arrows.at(-1);
  if (!a) return null;
  const at = isStuck(a) ? fpFacePoint(pct, shift.x + a.lx / P, shift.y + a.ly / P) : missedAt(pct, shift, a);
  return { x: f.ox + at.x * f.s, y: f.oy + at.y * f.s };
}

/** The finishes, on the same picture: the whole field comes up warmer on a win; a loss's light goes, all but the target's. */
function drawFinishOver(ctx: Ctx, now: FpNow, size: Size): void {
  const { fin } = now;
  if (!fin) return;
  if (fin.win) {
    const up = ramp(fin.t, 0, 420);
    ctx.fillStyle = `rgba(255,236,190,${0.04 * up + 0.07 * up * (1 - ramp(fin.t, 1500, 2900))})`;
    ctx.fillRect(0, 0, size.width, size.height);
    return;
  }
  // the target keeps the last of the light (the straw's edge is 1.245 of the face)
  const c = faceNow(now);
  dusk(ctx, size.width, size.height, ramp(fin.t, 120, 1250), { x: c.x, y: c.y, r: c.r * 1.245, ry: c.r * 1.235 });
}

/** The light a finish adds: gold on the target, the flags and the bow; a miss's last flash. */
function drawFinishLight(ctx: Ctx, now: FpNow): void {
  const { fin, f } = now;
  if (!fin) return;
  const u = f.s;
  const t = fin.t;
  if (!fin.win) {
    const at = fin.cause === "clock" ? null : lastNow(now);
    if (at) lightAt(ctx, at.x, at.y, ((now.s.arrows.at(-1)?.ring ?? 0) >= 9 ? 68 : 40) * u, "255,214,160", 0.8 * ramp(t, 0, 60) * (1 - ramp(t, 150, 700)));
    return;
  }
  const { x: cx, y: cy, r } = faceNow(now);
  const last = now.s.arrows.at(-1);
  const hit = last && isStuck(last) ? lastNow(now)! : { x: f.ox + fpFaceAt(now.pct).x * u, y: f.oy + fpFaceAt(now.pct).y * u };
  const up = ramp(t, 0, 420);
  const fade = 1 - ramp(t, 1500, 2900);
  lightAt(ctx, hit.x, hit.y, 62 * u, "255,226,151", 0.72 * ramp(t, 0, 90) * (1 - ramp(t, 260, 1100)) + 0.1);
  lightAt(ctx, cx, cy, r * 1.9, "255,205,110", 0.3 * up * (0.35 + 0.65 * fade));
  for (const x of POLES) {
    const px = f.ox + x * u;
    const py = f.oy + 166 * u;
    lightAt(ctx, px, py, 62 * u, "255,212,120", 0.6 * ramp(t, 250, 800) * (0.18 + 0.82 * fade));
    beam(ctx, px, f.oy - 40 * u, px + (x < 180 ? 34 : -34) * u, f.oy + 300 * u, 10 * u, 78 * u, "255,232,176", 0.13 * ramp(t, 200, 900) * (0.1 + 0.9 * fade));
  }
  lightAt(ctx, f.ox + (f.edge + 356) * u, f.oy + 400 * u, 120 * u, "120,220,255", 0.3 * ramp(t, 300, 900) * (0.2 + 0.8 * fade), 230 * u);
  lightAt(ctx, cx, f.oy + 520 * u, 150 * u, "255,235,150", 0.2 * ramp(t, 300, 900) * fade, 60 * u);
}

/** The signed single gold wave settles into a faint rim behind the score. */
function drawFinishRings(ctx: Ctx, now: FpNow): void {
  const { fin, f } = now;
  if (!fin?.win) return;
  const { x, y, r } = faceNow(now);
  const k = clamp01((fin.t - 520) / 1490);
  const radius = mix(r * 0.7, 158 * f.s, 1 - (1 - k) ** 2.2);
  const alpha = ramp(fin.t, 520, 700) * mix(0.84, 0.18, ramp(k, 0.3, 1));
  lightRing(ctx, x, y, radius, "255,208,116", alpha, 8 * f.s);
}

/** Over a loss's dusk: the arrow never shot slips from the string and drops to the turf, or a miss's splinters fly. */
function drawFinishLast(ctx: Ctx, now: FpNow, size: Size): void {
  const { fin, f } = now;
  if (!fin || fin.win) return;
  const u = f.s;
  if (fin.cause !== "clock") {
    const at = lastNow(now);
    if (at) drawChips(ctx, at.x, at.y, (now.pct / FP_NEAR) * u * 1.7, fin.t * 0.045, 18, ["#d9a86a", "#f0d09a", "#b98646"]);
    return;
  }
  const v = clamp01((fin.t - 160) / 1500);
  const x = f.ox + (f.edge + mix(318, 262, v)) * u;
  const y = f.oy + mix(405, (size.height - f.oy) / u + 130, v * v) * u;
  if (y >= size.height + 90 * u) return;
  const a = mix(-0.09, -0.42, v);
  const len = 98 * u;
  arrowBody(ctx, { x: x + Math.sin(a) * len * 0.5, y: y - Math.cos(a) * len * 0.5 }, { x: x - Math.sin(a) * len * 0.5, y: y + Math.cos(a) * len * 0.5 }, 3 * u, 0);
}

/* ------------------------------------------------------------------ for the 3D field (three/games/field3d.ts) */

export { flightAt as fpFlightAt, missedAt as fpMissedAt, quiverAt as fpQuiverAt, sightArcs as fpSightArcs, stuckShake as fpStuckShake };

/** The picture of the field itself, where it lies on the canvas (css px). */
export const fpFieldAt = (f: FpLookFrame) => ({ x: f.ox - 125 * f.s, y: f.oy - 154 * f.s, w: 640 * f.s, h: 1100 * f.s });

/** What lies on the grass under everything: the stand's shade and the quiver's. */
export function drawFlightLookUnder(ctx: Ctx, now: FpNow): void {
  const kit = sportsSprite("flightpath", "kit");
  if (!kit) return;
  const { f, pct, shift } = now;
  const face = fpFaceAt(pct);
  kitDraw(ctx, kit, piece("ground"), f.ox + (face.x + (shift.x * face.r) / FP_FACE_R) * f.s, f.oy + face.y * f.s, (pct / FP_NEAR) * f.s);
  const q = quiverAt(now.own, now.fin);
  kitDraw(ctx, kit, piece("quiversh"), q.x, q.y, q.k);
}
/** What lies on the butt under the arrows: their long shadows. False when none stand in it. */
export function drawFlightLookShades(ctx: Ctx, now: FpNow): boolean {
  const kit = sportsSprite("flightpath", "kit");
  if (!kit || !now.landed.some((l) => l.stuck)) return false;
  for (const l of now.landed) {
    ctx.globalAlpha = l.alpha;
    if (l.stuck) drawStuckShade(ctx, kit, now.f, now.pct, now.shift, l.a, l.i, l.since);
  }
  ctx.globalAlpha = 1;
  return true;
}
/** Behind the arrow in flight and the archer's own things: a strike's chips and the air an arrow leaves. False when there is none. */
export function drawFlightLookAir(ctx: Ctx, now: FpNow): boolean {
  const struck = now.landed.filter((l) => l.newest && l.since < 46);
  if (!now.flying && !struck.length) return false;
  for (const l of struck) drawStrike(ctx, now, l);
  if (now.flying) drawTrail(ctx, now.f, now.s, now.pct, now.flying.u, now.flying.since, now.trail);
  return true;
}
/** The light the look adds over everything: the strips' glow and a finish's. */
export function drawFlightLookGlow(ctx: Ctx, now: FpNow): void {
  const kit = sportsSprite("flightpath", "kit");
  const { own: f, bow } = now;
  if (kit) for (const [from, to, a] of litStrips(bow, now.s.tick)) drawHalo(ctx, kit, f.ox + (f.edge + bow.dx) * f.s, f.oy + bow.dy * f.s, f.s, from, to, a);
  drawFinishLight(ctx, now);
}
/** Over the 3D field: a finish's warmth or dusk, and what falls last. */
export function drawFlightLookOver(ctx: Ctx, now: FpNow, size: Size): void {
  drawTrueSight(ctx, now);
  drawStrikeCall(ctx, now);
  drawFinishOver(ctx, now, size);
  drawFinishRings(ctx, now);
  drawFinishLast(ctx, now, size);
}

/** The reveal's picture of the run: the same field and target close up, every arrow where it struck the face. */
export function drawFlightLookReveal(ctx: Ctx, s: FpState, size: Size): void {
  const W = size.width;
  const H = size.height;
  // the target as large as the picture takes, a little above its middle
  const pct = FP_NEAR;
  const face = fpFaceAt(pct);
  const u = Math.min(W / 300, H / 420);
  const f: FpLookFrame = { s: u, ox: W / 2 - face.x * u, oy: H * 0.46 - face.y * u, w: W / u, h: H / u, edge: 0 };
  drawField(ctx, f, size);
  drawFlags(ctx, f, { ...flagOf(2, 1), side: 1 }, 12);
  drawStand(ctx, f, pct, { x: 0, y: 0 }, 0);
  s.arrows.forEach((a, i) => {
    if (isStuck(a)) drawStuck(ctx, f, pct, { x: 0, y: 0 }, a, i, 99, false);
  });
}
