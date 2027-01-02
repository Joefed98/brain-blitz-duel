/**
 * Ringer's signed look (the December 2026 looks build; alleyRollRev 4, today's stamp; display only). The neon funfair cabinet
 * of the signed mock-up (branch claude/sports-mockups-a, review-fix/alleyroll): the lit RINGER sign, nine ball lamps, the
 * turning red wheel of glass cups over the enamel board, cyan speed lanes and the blue ball, its own Blender model re-cut at
 * the sim's sizes and rendered to pieces by scripts/looks-art/sports-a/.
 *
 * Every target is the sim's: the rings at their radii, the pockets at their catch radius plus the ball's, each cup's rim at
 * the level's catch radius plus the ball's, the speed lanes and Expert's pin where they act, the ball at its radius, all
 * through one camera (`rlLane`, `rlBoard`). The wheel's chevrons run the way it turns, amber just before it turns back. There
 * are no words, numbers or aim guide. Older stamps keep ringer3.renderer.ts and alleyroll.renderer.ts.
 */
import { scoreOutcome, WIN_SCORE, type RoundOutcome } from "@/lib/roundEnd/types";
import { arcadeReducedEffects } from "@/lib/fx/lowEnd";
import { cameraMatrices, project, unproject, type CameraMatrices, type Vec3 } from "@/lib/three/projection";
import { AR2_POCKETS, AR_BALLS, AR_BALL_R, AR_BOARD_HALF, AR_FLY, AR_LANE_HALF, AR_RAMP_Y, AR_RELEASE_MAX, AR_ROLL, AR_SHOW, AR_WAIT, type ArBall, type ArState } from "./alleyroll";
import { clamp01, dusk, footed, kitDraw, lightAt, lightRing, mix, ramp, shadeAt, smooth, type KitPiece, type LookSize } from "./lookKit.renderer";
import { lookFinishNow, type LookFinish } from "./lookFinish";
import {
  ALLEYROLL_REV_SUM, AR4_FULL, AR5_BACK_TICKS, AR5_HOLD_TICKS, ar3Totals, AR3_CALLED_POINTS, AR3_CUP_POINTS, AR3_F_BOOST, AR3_F_CALLED, AR3_LANES, AR3_LANE_Y0, AR3_LANE_Y1, AR3_PIN_Y, AR3_RING_CX, AR3_RING_CY,
  AR3_RING_CUPS, AR3_RING_H, ar3CalledCup, ar3Cups, ar3LaneLit, ar3RingDir, ar3RingTurn, ar3Score, arBoardPoints, type Ar3State,
} from "./ringer3";
import { drawRinger5Marks, rl5Frame, rl5Gold, rlFeel } from "./ringerFeel.renderer";
import { sportsSprite } from "./sportsSprites";
import type { R3View } from "./ringer3.renderer";
import { RINGER_KIT } from "./ringerLook.data";
import { RINGER_BULBS, RINGER_FACE_PX, RINGER_LAMPS } from "./ringerLookPlan.data";

type Ctx = CanvasRenderingContext2D;
type Pt = { x: number; y: number };
type Size = LookSize;
const KIT = RINGER_KIT as unknown as Record<string, KitPiece>;

/** public/sports/ringer/: the pictures this look draws. */
export const RINGER_LOOK_ART = ["cabinet", "kit"] as const;
/** Whether the run is won as it stands (150 or more: Joe, 24 Dec 2026). */
export const rlWon = (s: ArState) => ar3Score(s) >= WIN_SCORE;
/** Today's stamp wears the signed look; every older one keeps its own. */
export const rlSignedLook = (s: { rev?: number }) => (s.rev ?? 0) >= ALLEYROLL_REV_SUM;

/* ------------------------------------------------------------------ the cabinet and its camera */

/** Sim px to a unit of the signed model. */
const P = 132;
/** The board leans back 38° from upright, its foot behind the hump (the signed model's). */
const TH = (52 * Math.PI) / 180;
const FOOT = { y: 1.22, z: 0.1 };
/** The release line and the end of the flat, up the model's lane; from there the ball climbs the hump to the board's foot. */
const NEAR = -0.5;
const LIP = 0.93;
const FLAT = AR_RAMP_Y - 50;
const BALL = AR_BALL_R / P;

const scene = (x: number, y: number, z: number): Vec3 => [x, z, -y];

/** A lane point (x across, y up the lane from the release line, sim px), `z` units over the wood. */
export function rlLane(x: number, y: number, z = 0): Vec3 {
  if (y <= FLAT) return scene(x / P, NEAR + (y / FLAT) * (LIP - NEAR), z);
  const v = LIP + ((y - FLAT) / (AR_RAMP_Y - FLAT)) * (FOOT.y - LIP);
  const hump = v >= 1.06 ? 0.1 : Math.max(0, Math.sqrt(Math.max(0, 0.0169 - (1.06 - v) ** 2)) - 0.03);
  return scene(x / P, v, z + hump);
}

/** How far off the board a sim height is drawn (the terraces 3 to 1, the cups' rims at the wheel's height, then 5 to 1). */
const off = (h: number) => (h <= 9 ? (h * 3) / P : h <= AR3_RING_H ? 27 / P + ((h - 9) / (AR3_RING_H - 9)) * (33 / P) : (h * 5) / P);

/** A board point (x across, y up the board, sim px) at sim height `h`, `n` units further off it. */
export function rlBoard(x: number, y: number, h = 0, n = 0): Vec3 {
  const v = y / P;
  const o = off(h) + n;
  return scene(x / P, FOOT.y + v * Math.cos(TH) - o * Math.sin(TH), FOOT.z + v * Math.sin(TH) + o * Math.cos(TH));
}

/** The signed 390 x 792 play area's camera. */
const W0 = 390;
const H0 = 792;
const CAM = cameraMatrices({ eye: [0, 4.6, 5.1], target: [0, 0.94, -1.36], up: [0, 1, 0], fovY: 33.8, near: 0.1, far: 60 }, W0, H0);
/** The cabinet picture's size in signed px, and where the play area's corner lies on it. */
/** The camera the 3D view draws the cabinet with, before `rlFrame` lays it on the canvas. */
export const rlCamera = () => CAM;
const PLATE = { w: 620, h: 900, x: 115, y: 54 };

/** The machine sits this much down the signed screen, so the sign's arch has air over it. */
const DROP = 6;

export interface RlFrame {
  /** Canvas px to a signed px, and where the signed corner falls. */
  k: number;
  x: number;
  y: number;
  w: number;
  h: number;
  /** The camera, where it isn't the signed one (alleyRollRev 5 in 3D, following the ball). */
  cam?: CameraMatrices;
}

/** The whole machine always shows: a shorter screen has the fair's dark at its sides, as signed at 375 x 667. */
export function rlFrame(size: Size): RlFrame {
  const h = size.height - (size.foot ?? 0);
  const k = Math.min(size.width / W0, h / H0);
  return { k, x: (size.width - W0 * k) / 2, y: (h - H0 * k) * 0.4 + DROP * k, w: size.width, h: size.height };
}

export function rlAt(f: RlFrame, p: Vec3): Pt {
  const q = project(f.cam ?? CAM, p);
  return { x: f.x + q.x * f.k, y: f.y + q.y * f.k };
}

/** Canvas px to `r` units at a point. */
export function rlPx(f: RlFrame, p: Vec3, r: number): number {
  const cam = f.cam ?? CAM;
  const a = project(cam, p);
  const b = project(cam, [p[0] + r, p[1], p[2]]);
  return Math.abs(b.x - a.x) * f.k;
}

/** The release point under a finger (canvas px): straight down onto the wood, held to the lane's visible length. */
export function rlReleaseAt(size: Size, x: number, y: number, f: RlFrame = rlFrame(size)): number | null {
  const cam = f.cam ?? CAM;
  const top = project(cam, rlLane(0, FLAT, BALL)).y;
  const p = unproject(cam, (x - f.x) / f.k, Math.min(H0 - DROP - 8, Math.max(top, (y - f.y) / f.k)), BALL);
  if (!p) return null;
  return Math.max(-AR_RELEASE_MAX, Math.min(AR_RELEASE_MAX, Math.round(p[0] * P)));
}

/* ------------------------------------------------------------------ the sim's shapes, for the picture and the check */

/** A cup's rim: its centre and radius on the canvas (the level's catch radius plus the ball's). */
export function rlCup(f: RlFrame, s: Ar3State, x: number, y: number): Pt & { r: number } {
  const p = rlBoard(x, y, AR3_RING_H);
  return { ...rlAt(f, p), r: rlPx(f, p, (s.r3.catchR + AR_BALL_R) / P) };
}
/** Where a waiting or rolling ball's centre is on the canvas, and its radius. */
export function rlBall(f: RlFrame, x: number, y: number): Pt & { r: number } {
  const p = rlLane(x, y, BALL);
  return { ...rlAt(f, p), r: rlPx(f, p, BALL) };
}

/* ------------------------------------------------------------------ drawing the pieces */

const REF = (p: Vec3) => {
  const f: RlFrame = { k: 1, x: 0, y: 0, w: W0, h: H0 };
  return { at: rlAt(f, p), px: rlPx(f, p, 1) };
};
const WHEEL = REF(rlBoard(AR3_RING_CX, AR3_RING_CY));
const RIM = REF(rlBoard(AR3_RING_CX, AR3_RING_CY, AR3_RING_H));
const BULBS = RINGER_BULBS.map(([x, y, z]) => REF(scene(x, y, z)));
/** The model's scale and lean, and signed px to a unit at the ticket slot, for the 3D view. */
export const RL_MODEL = { P, TH, slotPx: REF(scene(-0.05, 1.3, 0.36)).px } as const;
/** The bulb that was taken for all of them, on the sign's lower edge. */
const BULB = BULBS[9]!.px;
const LAMPS = RINGER_LAMPS.map(([x, y, z]) => REF(scene(x, y, z)).at);
const BALL_REF = 0.172 * REF(scene(0, NEAR + (120 / FLAT) * (LIP - NEAR), 0.172)).px;
/** The wheel's half width as modelled, and as it is with one ring of cups. */
const WIDE = 79;
const ONE = 57;

/** A piece where it was rendered. */
function still(ctx: Ctx, img: CanvasImageSource | null, f: RlFrame, name: string, alpha = 1): void {
  if (!img || alpha <= 0.004) return;
  if (alpha < 1) ctx.globalAlpha = alpha;
  kitDraw(ctx, img, KIT[name]!, f.x, f.y, f.k);
  ctx.globalAlpha = 1;
}

/** A light piece, added, its anchor at (x, y). */
function glow(ctx: Ctx, img: CanvasImageSource | null, name: string, x: number, y: number, k: number, alpha: number): void {
  if (!img || alpha <= 0.01) return;
  ctx.globalCompositeOperation = "lighter";
  ctx.globalAlpha = Math.min(1, alpha);
  kitDraw(ctx, img, KIT[name]!, x, y, k);
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = "source-over";
}

/** A wheel face, turned to `a` (radians, the sim's way) and laid on its plane. */
function face(ctx: Ctx, img: CanvasImageSource, f: RlFrame, name: "atop" | "btop", a: number, big: number, n: number): void {
  const e = 0.5;
  const at = (x: number, y: number) => rlAt(f, rlBoard(AR3_RING_CX + x * e * P * big, AR3_RING_CY + y * e * P * big, 0, n));
  const [l, r, d, u] = [at(-1, 0), at(1, 0), at(0, -1), at(0, 1)];
  const s = 2 * e * RINGER_FACE_PX;
  ctx.save();
  ctx.transform((r.x - l.x) / s, (r.y - l.y) / s, (d.x - u.x) / s, (d.y - u.y) / s, (l.x + r.x + u.x + d.x) / 4, (l.y + r.y + u.y + d.y) / 4);
  ctx.rotate(-a);
  kitDraw(ctx, img, KIT[name]!, 0, 0, 1);
  ctx.restore();
}

/** Whether a wheel's chevron `i` is lit: they run on in the way it turns; about to turn back, they all blink together. */
const chevronOn = (i: number, dir: number, warn: boolean, tick: number) => (warn ? tick % 20 < 11 : (((i * dir - Math.floor(tick / 7)) % 6) + 6) % 6 >= 4);
/** A ring's turn (radians, the sim's way), the way it runs, and its chevrons' colours ("": unlit). */
export function rlChevrons(s: Ar3State, ring: number, tick: number, ended: boolean) {
  const d = ar3RingDir(s.r3, tick);
  const dir = Math.sign(s.r3.rings[ring]!.w) * d.dir;
  const warn = d.warn && !ended;
  return { turn: (ar3RingTurn(s.r3, s.r3.rings[ring]!, tick) / 65536) * Math.PI * 2, dir, warn, colour: (i: number) => (chevronOn(i, dir, warn, tick) ? (warn ? "#ff8a1e" : "#ffe63c") : "") };
}

/** The chevrons round a wheel's rim: they run the way it turns, and go amber just before it turns back. */
function chevrons(ctx: Ctx, f: RlFrame, r: number, n: number, count: number, dir: number, warn: boolean, tick: number, lit: number, fill = true): void {
  const size = 0.024;
  const at = (x: number, y: number) => rlAt(f, rlBoard(AR3_RING_CX + x * P, AR3_RING_CY + y * P, 0, n));
  ctx.lineJoin = "miter";
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2;
    const on = chevronOn(i, dir, warn, tick);
    if (!fill && !on) continue;
    const [ux, uy] = [Math.cos(a), Math.sin(a)];
    const [tx, ty] = [-uy * dir * size, ux * dir * size];
    const p = (t: number, o: number) => at(ux * (r + o * size) + tx * t, uy * (r + o * size) + ty * t);
    const q = [p(-1, 1), p(0, 1), p(1, 0), p(0, -1), p(-1, -1), p(0, 0)];
    if (fill) {
      ctx.beginPath();
      q.forEach((v, j) => (j ? ctx.lineTo(v.x, v.y) : ctx.moveTo(v.x, v.y)));
      ctx.closePath();
      ctx.fillStyle = on ? (warn ? "#ff8a1e" : "#ffe63c") : "rgba(74,36,10,0.78)";
      ctx.fill();
    }
    if (on && lit > 0) lightAt(ctx, q[5]!.x, q[5]!.y, 11 * f.k, warn ? "255,130,30" : "255,214,90", 0.6 * lit);
  }
}

function drawBall(ctx: Ctx, img: CanvasImageSource | null, x: number, y: number, r: number, alpha = 1): void {
  if (alpha <= 0) return;
  ctx.globalAlpha = alpha;
  if (img) kitDraw(ctx, img, KIT["ball"]!, x, y, r / BALL_REF);
  else {
    ctx.fillStyle = "#1548e8";
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

/** The pale blue wake behind a ball: where it has been. */
function wake(ctx: Ctx, pts: Pt[], r: number, rgb: string, alpha: number): void {
  pts.forEach((p, i) => lightAt(ctx, p.x, p.y, r * (1.5 - i * 0.16), rgb, alpha * (1 - i / pts.length)));
}

/* ------------------------------------------------------------------ what the picture remembers */

interface Memory {
  /** The cup each ball so far dropped into (−1: none), by ball. */
  cup: number[];
  seed: number;
}
const memories = new WeakMap<object, Memory>();

const isCup = (s: Ar3State, b: ArBall) => b.points === arBoardPoints(s.rev, AR3_CUP_POINTS) || b.points === arBoardPoints(s.rev, AR3_CALLED_POINTS);
const isPocket = (s: Ar3State, b: ArBall) => b.points === arBoardPoints(s.rev, 100);

function remember(view: object, s: Ar3State): Memory {
  let m = memories.get(view);
  if (!m || m.seed !== s.r3.seed || m.cup.length > s.balls.length) {
    m = { cup: [], seed: s.r3.seed };
    memories.set(view, m);
  }
  const landed = s.phase === AR_ROLL || s.phase === AR_FLY ? s.balls.length - 1 : s.balls.length;
  for (let i = m.cup.length; i < landed; i++) {
    const b = s.balls[i]!;
    let c = -1;
    if (isCup(s, b)) {
      if ((b.f ?? 0) & AR3_F_CALLED) c = ar3CalledCup(s.r3, i);
      else if (s.phase === AR_SHOW && i === landed - 1) {
        // the cup under it as it came down
        let best = Infinity;
        ar3Cups(s.r3, s.phaseTick).forEach((q, j) => {
          const d = Math.hypot(q.x / 256 - b.x, q.y / 256 - b.y);
          if (d < best) [best, c] = [d, j];
        });
      }
    }
    m.cup.push(c);
  }
  return m;
}

/* ------------------------------------------------------------------ the finish */

/** The box's result line, from what is stored: how many balls had been rolled when time ran out. Nothing for a full round. */
export function rlResultLine(stored: Readonly<Record<string, unknown>>): string | null {
  const { balls, finished } = stored;
  return finished === false && typeof balls === "number" ? `Time ran out after ${balls} ${balls === 1 ? "ball" : "balls"}` : null;
}

export const RL_FINISH_MS = { win: 3500, loss: 3200 } as const;
export type RlFinish = LookFinish<"clock" | "last-ball">;

/** The round's outcome as Joe's rule reads it: 150 or more is a win; else the clock, or a last ball that was not enough. */
export const rlOutcome = (s: Ar3State): RoundOutcome => scoreOutcome(ar3Score(s), s.ended === 2 ? "clock" : "last-ball");
export const rlFinishNow = (s: Ar3State, view: object): RlFinish | null => lookFinishNow("alleyroll", view, !!s.ended, () => rlOutcome(s), RL_FINISH_MS);

/** What this moment of the round is, for either view. */
export interface RlFacts {
  mem: Memory;
  fin: RlFinish | null;
  /** Ticks since the round ended, and the tick the wheel has turned to (it runs on by itself, and slows to a stop). */
  on: number;
  turned: number;
  last: ArBall | undefined;
  /** The last ball is still where it came down, `after` ticks since. */
  showing: boolean;
  after: number;
  /** The cup it is in (−1: none), and that cup while its ball is seen to drop in. */
  cup: number;
  inCup: { cup: number; k: number } | null;
  /** The ninth ball, in no pocket: it stays until the round is over, and runs back in the finish. */
  ninth: boolean;
}
export function rlFacts(s: Ar3State, view: R3View, reveal: boolean): RlFacts {
  const mem = remember(view, s);
  const fin: RlFinish | null = reveal && s.ended ? { t: 9999, win: rlWon(s), cause: s.ended === 2 ? "clock" : "last-ball" } : rlFinishNow(s, view);
  const on = fin ? (fin.t * 60) / 1000 : 0;
  const turned = s.tick + (reveal ? 0 : 70 * (1 - (1 - clamp01(on / 140)) ** 2));
  const last = s.balls.at(-1);
  const showing = last !== undefined && (s.phase === AR_SHOW || (s.ended !== 0 && s.phase === AR_WAIT && s.phaseTick > 0));
  const after = s.phase === AR_SHOW ? s.tick - s.phaseTick + on : s.ended ? 40 + on : 0;
  const cup = showing && isCup(s, last!) ? (mem.cup[s.balls.length - 1] ?? -1) : -1;
  return { mem, fin, on, turned, last, showing, after, cup, inCup: cup >= 0 && (s.phase === AR_SHOW || fin?.win) ? { cup, k: after } : null, ninth: s.balls.length === AR_BALLS && !isPocket(s, last!) };
}

/** Every cup: where the sim has it on the board (sim px), whether it is the gold one, and how lit from inside it is. */
export function rlCupsNow(s: Ar3State, f?: RlFacts): { x: number; y: number; gold: boolean; lit: number }[] {
  const lit = f?.fin && !f.fin.win ? 1 - ramp(f.fin.t, 150, 900) : 1;
  const called = s.ended ? -1 : s.called;
  const won = f?.fin?.win ? (f.mem.cup.at(-1) ?? -1) : called;
  return ar3Cups(s.r3, f?.turned ?? s.tick).map((q, i) => {
    // a cup that has taken a ball stays lit from inside
    const has = !f ? 0 : f.inCup?.cup === i ? clamp01(f.inCup.k / 8) : f.mem.cup.includes(i) ? 1 : 0;
    const gold = i === called || (s.ended !== 0 && (i === won || (!f?.fin?.win && i === s.called)));
    return { x: q.x / 256, y: q.y / 256, gold, lit: has * (0.45 + 0.55 * lit) };
  });
}
/** How lit the pocket on this side is: it stays lit once it has taken a ball. */
export function rlPocketLit(s: Ar3State, side: number, f: RlFacts): number {
  const inside = s.balls.filter((b) => isPocket(s, b) && Math.sign(b.x) === side);
  if (!inside.length) return 0;
  return inside.length === 1 && inside[0] === f.last && s.phase === AR_SHOW ? clamp01(f.after / 10) : 1;
}
/** How bright bulb `i` of the chase is (0 to 1). */
export function rlBulb(i: number, tick: number, fin: RlFinish | null): number {
  const win = fin?.win ? ramp(fin.t, 200, 900) : 0;
  const ph = (((i - Math.floor(tick / (win ? 6 : 16))) % 3) + 3) % 3;
  const on = ph === 0 ? 1 : ph === 1 ? 0.55 : 0.28;
  return mix(mix(on, 1, win * 0.8), on * 0.3, fin && !fin.win ? ramp(fin.t, 150, 900) : 0);
}
/** How far up a loss's gate is: out of the lane, over its stop and back. */
export function rlGateUp(t: number): number {
  const k = clamp01((t - 420) / 420);
  return k < 1 ? smooth(k) * 1.06 : 1 + 0.06 * Math.exp(-(t - 840) / 90) * Math.cos((t - 840) / 46);
}

/** A ball that found a pocket drops into it; any other settles, then runs back down the board into the gutter. */
function spentAt(s: Ar3State, b: ArBall, k: number): { p: Vec3; k: number; alpha: number; y: number } | null {
  if (isPocket(s, b)) {
    const pk = AR2_POCKETS.find((q) => Math.sign(q.x) === Math.sign(b.x)) ?? AR2_POCKETS[0]!;
    const e = clamp01(k / 9);
    return e < 1 ? { p: rlBoard(mix(b.x, pk.x, e), mix(b.y, pk.y, e), 0, BALL * (1 - e)), k: mix(1, 0.72, e), alpha: 1 - ramp(k, 5, 9), y: b.y } : null;
  }
  const t = Math.max(0, k - 5);
  if (t > RUNBACK) return null;
  const y = b.y - (b.y + 26) * (t / RUNBACK) ** 2;
  const h = s.balls.length && b.points >= arBoardPoints(s.rev, 20) ? 4 * (1 - clamp01(t / 14)) : 0;
  const hop = k < 5 ? Math.sin((k / 5) * Math.PI) * 0.03 : 0;
  return { p: rlBoard(b.x, Math.max(-20, y), h, BALL + hop), k: 1, alpha: 1, y };
}
/** A loss on the ninth ball: it runs back down the board, strikes the gate coming up, hops and drops behind it. */
function backAt(b: ArBall, t: number): { p: Vec3; shade: boolean } | null {
  const foot = 18;
  if (t < 760) return { p: rlBoard(b.x, mix(b.y, foot, (t / 760) ** 2), 6 * (1 - clamp01(t / 260)), BALL), shade: true };
  const k = (t - 760) / 1000;
  return k > 0.72 ? null : { p: rlBoard(b.x * (1 - 0.4 * k), foot + 26 * k, 0, BALL + Math.max(-0.4, 1.15 * k - 2.6 * k * k)), shade: false };
}

export interface RlBallNow {
  p: Vec3;
  k: number;
  alpha: number;
  /** In the air or in a cup: nothing of the wheel hides it. */
  over?: boolean;
  /** Its soft shade (radius in units), on the leaning board or the level wood. */
  shade?: { p: Vec3; r: number; a: number; board: boolean };
  glows?: { p: Vec3; r: number; colour: string; a: number }[];
}
/** Every ball that shows, in the scene (the 3D view's; the 2D picture draws the same points in its own order). */
export function rlBallsNow(s: Ar3State, view: R3View, f: RlFacts): RlBallNow[] {
  const out: RlBallNow[] = [];
  const { fin } = f;
  const lost = fin && !fin.win;
  const onWood = (x: number, y: number, glows?: RlBallNow["glows"]) => {
    const g = rlLane(x, y);
    out.push({ p: rlLane(x, y, BALL), k: 1, alpha: 1, shade: { p: [g[0] + BALL * 0.16, g[1] + 0.008, g[2]], r: BALL * 1.55, a: 0.72, board: false }, ...(glows ? { glows } : {}) });
  };
  const wakeOf = (pts: Vec3[], r: number, colour: string, a: number) => pts.map((p, i) => ({ p, r: r * (1.5 - i * 0.16), colour, a: a * (1 - i / pts.length) }));
  if (f.inCup) {
    const q = rlCupsNow(s, f)[f.inCup.cup]!;
    const e = clamp01(f.inCup.k / 7);
    out.push({ p: rlBoard(q.x, q.y, AR3_RING_H, BALL * (0.5 * Math.abs(Math.sin(f.inCup.k * 0.5)) * Math.exp(-f.inCup.k / 5) - 0.3 * e)), k: mix(1, 0.93, e), alpha: 1, over: true });
  }
  if (f.showing && f.cup < 0 && !(f.ninth && lost)) {
    const q = spentAt(s, f.last!, f.ninth ? (s.ended ? 5 + f.on : Math.min(5, f.after)) : f.after);
    if (q) out.push({ p: q.p, k: q.k, alpha: q.alpha, ...(q.k === 1 ? { shade: { p: rlBoard(f.last!.x, q.y - 4, 0, 0.02), r: BALL * 1.4, a: 0.5 * clamp01((q.y + 10) / 20), board: true } } : {}) });
  }
  if (s.phase === AR_FLY && !s.ended) {
    const [x, y, h] = [s.x / 256, s.y / 256, s.z / 256];
    const back = [1, 2, 3, 4].map((k) => flownBy(s, k));
    out.push({ p: rlBoard(x, y, h, BALL), k: 1, alpha: 1, over: true, shade: { p: rlBoard(x, y - 3, 0, 0.02), r: BALL * 1.4, a: 0.5 * (1 - clamp01(h / 40)), board: true }, glows: wakeOf(back, BALL, "#5a9bff", 0.34) });
  }
  if (s.phase === AR_ROLL && !s.ended) {
    const [x, y] = [s.x / 256, s.y / 256];
    const c = rlLane(x, y, BALL * 0.4);
    onWood(x, y, (s.bf & AR3_F_BOOST) !== 0 ? [{ p: c, r: BALL * 4.2, colour: "#78f0ff", a: 0.62 }, ...wakeOf(rolledBy(s), BALL * 1.35, "#82f0ff", 0.6)] : undefined);
  }
  if (!s.ended && s.phase === AR_WAIT && s.balls.length < AR_BALLS) onWood(view.release, cameBy(s));
  const coming = rlFeel(s) ? nextUp(s) : null;
  if (coming !== null) onWood(view.release, coming);
  if (lost && fin.cause === "clock" && s.balls.length < AR_BALLS) onWood(view.release, -260 * smooth((fin.t - 60) / 900) ** 1.4);
  if (lost && f.showing && f.ninth && f.cup < 0) {
    const q = backAt(f.last!, fin.t);
    if (q) out.push({ p: q.p, k: 1, alpha: 1, ...(q.shade ? { shade: { p: rlBoard(f.last!.x, mix(f.last!.y, 18, (fin.t / 760) ** 2) - 4, 0, 0.02), r: BALL * 1.4, a: 0.5, board: true } } : {}) });
  }
  return out;
}
/** The next ball rolls up to its place at the front of the lane (on alleyRollRev 5 it is there before it is live). */
const cameBy = (s: Ar3State) => (rlFeel(s) ? 0 : mix(-70, 0, s.balls.length ? ramp(s.tick - s.phaseTick, 0, 12) : 1));
/** alleyRollRev 5: the next ball rolls up while the camera comes back to the lane (null: not yet, or none left). */
function nextUp(s: Ar3State): number | null {
  const t = s.tick - s.phaseTick - AR5_HOLD_TICKS;
  if (s.ended || s.phase !== AR_SHOW || t < 4 || s.balls.length >= AR_BALLS || ar3Totals(s).rings >= AR4_FULL) return null;
  return mix(-110, 0, ramp(t, 4, AR5_BACK_TICKS - 4));
}
/** Where a ball in the air, or one off a lit lane, was `k` steps ago: its wake. */
function flownBy(s: Ar3State, k: number): Vec3 {
  const [x, y, h] = [s.x / 256, s.y / 256, s.z / 256];
  const y0 = y - (s.vy / 256) * k * 1.6;
  return y0 < 0 ? rlLane(x - (s.vx / 256) * k * 1.6, AR_RAMP_Y, BALL) : rlBoard(x - (s.vx / 256) * k * 1.6, y0, Math.max(0, h - (s.vz / 256) * k * 1.6), BALL);
}
const rolledBy = (s: Ar3State) => [1, 2, 3, 4, 5].map((k) => rlLane(s.x / 256 - (s.vx / 256) * k * 2.2, Math.max(0, s.y / 256 - (s.vy / 256) * k * 2.2), BALL * 0.4));

/** The tickets a win throws out of the slot: across and up (signed px at the slot), turns, when. */
export const RL_BURST: readonly (readonly [number, number, number, number])[] = [
  [-150, 96, -1.4, 420], [118, 118, 1.1, 460], [-96, 134, 0.9, 540], [168, 84, -1.2, 580], [-34, 150, -0.8, 660], [72, 142, 1.5, 740], [-176, 70, 1.2, 800], [134, 100, -0.9, 900], [-70, 118, -1.5, 980], [22, 128, 1.0, 1060],
];
// The fifth painted pose is the pile. The sixth has a loose tail over the cabinet edge.
const TICKET_STAGES = 5;
export const RL_GATE_SCALE = 325 / 280;

function drawTickets(ctx: Ctx, img: CanvasImageSource | null, f: RlFrame, t: number): void {
  if (!img) return;
  // the ribbon feeds out of the slot and folds down the lane
  const run = clamp01((t - 420) / 1500);
  if (run > 0) {
    const at = run * TICKET_STAGES;
    const i = Math.min(TICKET_STAGES - 1, Math.floor(at));
    still(ctx, img, f, `tickets${i}`);
    if (i + 1 < TICKET_STAGES) still(ctx, img, f, `tickets${i + 1}`, smooth(at - i));
  }
  const open = ramp(t, 120, 380);
  if (open > 0) {
    const p = KIT["slot"]!;
    ctx.save();
    ctx.beginPath();
    ctx.rect(f.x + (p[4] + (p[6] * (1 - open)) / 2) * f.k, f.y + p[5] * f.k, p[6] * open * f.k, p[7] * f.k);
    ctx.clip();
    still(ctx, img, f, "slot");
    ctx.restore();
  }
  const slot = rlAt(f, scene(-0.05, 1.3, 0.36));
  RL_BURST.forEach(([dx, up, turn, from], i) => {
    const k = (t - from) / 1000;
    if (k <= 0) return;
    // up and out of the slot, turning over, and down past the front of the machine
    const y = slot.y - (up * 4.6 * k - up * 7.4 * k * k) * f.k;
    if (y > f.h + 40 * f.k) return;
    ctx.save();
    ctx.translate(slot.x + dx * k * 1.5 * f.k, y);
    ctx.rotate(turn * k * 2.4);
    ctx.scale(1, Math.max(0.24, Math.abs(Math.cos(k * 8 + i))));
    kitDraw(ctx, img, KIT["ticket"]!, 0, 0, f.k * 0.82);
    ctx.restore();
  });
}

function drawGate(ctx: Ctx, img: CanvasImageSource | null, f: RlFrame, t: number): void {
  const p = KIT["gate"];
  const k = clamp01((t - 420) / 420);
  if (!img || !p || k <= 0) return;
  const up = rlGateUp(t);
  const foot = rlAt(f, scene(0, 0.8, 0)).y;
  shadeAt(ctx, f.x + 195 * f.k, foot + 5 * f.k, 150 * f.k, 16 * f.k, 0.6 * clamp01(up));
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, f.w, foot + 1.5 * f.k);
  ctx.clip();
  const centre = f.x + 195 * f.k;
  ctx.translate(centre, 0);
  ctx.scale(RL_GATE_SCALE, 1);
  kitDraw(ctx, img, p, f.x - centre, f.y + p[7] * (1 - up) * f.k, f.k);
  ctx.restore();
}

/* ------------------------------------------------------------------ the picture */

function drawCabinet(ctx: Ctx, f: RlFrame): void {
  ctx.fillStyle = "#05030a";
  ctx.fillRect(0, 0, f.w, f.h);
  const img = sportsSprite("ringer", "cabinet");
  if (img) return void ctx.drawImage(img, f.x - PLATE.x * f.k, f.y - PLATE.y * f.k, PLATE.w * f.k, PLATE.h * f.k);
  // before the picture is here: the lane, the board and its rings in their own colours
  const quad = (c: string, ...q: Vec3[]) => {
    ctx.fillStyle = c;
    ctx.beginPath();
    q.map((p) => rlAt(f, p)).forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
    ctx.fill();
  };
  quad("#8c0f28", rlBoard(-156, -8), rlBoard(-156, 400), rlBoard(156, 400), rlBoard(156, -8));
  quad("#f6dfb4", rlBoard(-AR_BOARD_HALF, 0), rlBoard(-AR_BOARD_HALF, 300), rlBoard(AR_BOARD_HALF, 300), rlBoard(AR_BOARD_HALF, 0));
  quad("#e3bd84", rlLane(-AR_LANE_HALF, -120), rlLane(-AR_LANE_HALF, FLAT), rlLane(AR_LANE_HALF, FLAT), rlLane(AR_LANE_HALF, -120));
  for (const l of AR3_LANES) quad("#062430", rlLane(l.x0, AR3_LANE_Y0), rlLane(l.x0, AR3_LANE_Y1), rlLane(l.x1, AR3_LANE_Y1), rlLane(l.x1, AR3_LANE_Y0));
}

/** The bulbs' chase, and the nine lamps: a blue one for each ball still to roll. */
function drawLights(ctx: Ctx, img: CanvasImageSource | null, f: RlFrame, s: Ar3State, tick: number, fin: RlFinish | null): void {
  if (!img) return;
  const loss = fin && !fin.win ? ramp(fin.t, 150, 900) : 0;
  const few = arcadeReducedEffects();
  BULBS.forEach(({ at, px }, i) => {
    const k = px / BULB;
    const on = rlBulb(i, tick, fin);
    const [cx, cy] = [f.x + at.x * f.k, f.y + at.y * f.k];
    ctx.globalAlpha = on;
    kitDraw(ctx, img, KIT["bulb"]!, cx, cy, f.k * k);
    ctx.globalAlpha = 1;
    if (!few || on > 0.9) glow(ctx, img, "bulbglow", cx, cy, f.k * k * (0.4 + 0.6 * on), 0.15 + 0.8 * on * on);
  });
  const left = AR_BALLS - s.balls.length;
  for (let i = 0; i < AR_BALLS; i++) {
    const at = { x: f.x + LAMPS[i]!.x * f.k, y: f.y + LAMPS[i]!.y * f.k };
    if (i >= left) continue;
    kitDraw(ctx, img, KIT["lamp1"]!, at.x, at.y, f.k);
    glow(ctx, img, "lamp1glow", at.x, at.y, f.k, 1 - 0.6 * loss);
  }
}

/** The wheel: its face turned to the sim's angle, its rim and hub, then every cup with its rim where the ball meets it. */
function drawWheel(ctx: Ctx, img: CanvasImageSource | null, f: RlFrame, s: Ar3State, now: RlFacts): void {
  const { turned: tick, fin, inCup } = now;
  const two = s.r3.rings.length > 1;
  const big = two ? 1 : ONE / WIDE;
  const c = { x: f.x + WHEEL.at.x * f.k, y: f.y + WHEEL.at.y * f.k };
  const R = rlPx(f, rlBoard(AR3_RING_CX, AR3_RING_CY), (WIDE * big) / P);
  shadeAt(ctx, c.x, c.y + R * 0.2, R * 1.24, R * 1.16, 0.62, "40,8,10");
  const rings = s.r3.rings.map((_, i) => rlChevrons(s, i, tick, !!s.ended));
  const outer = rings[two ? 1 : 0]!;
  const lit = fin && !fin.win ? 1 - ramp(fin.t, 150, 900) : 1;
  if (img) {
    kitDraw(ctx, img, KIT["arim"]!, c.x, c.y, f.k * big);
    face(ctx, img, f, "atop", outer.turn, big, 0.2725 * big);
  } else {
    ctx.fillStyle = "#a30d2c";
    ctx.beginPath();
    ctx.ellipse(c.x, c.y, R, R * 0.96, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  chevrons(ctx, f, (WIDE / P - 0.03) * big, 0.29 * big, 24, outer.dir, outer.warn, tick, lit);
  const cups = rlCupsNow(s, now).map((q, i) => ({ ...rlCup(f, s, q.x, q.y), y0: q.y, i, isGold: q.gold, lit: q.lit }));
  const paint = (set: typeof cups) => {
    for (const q of [...set].sort((a, b) => b.y0 - a.y0)) {
      const { isGold } = q;
      const k = q.r / RIM_R;
      shadeAt(ctx, q.x + q.r * 0.16, q.y + q.r * 0.34, q.r * 1.3, q.r * 1.2, 0.5, "30,2,8");
      if (!img) {
        ctx.fillStyle = isGold ? "#ffb52e" : "#efe4d2";
        ctx.beginPath();
        ctx.arc(q.x, q.y, q.r, 0, Math.PI * 2);
        ctx.fill();
        continue;
      }
      kitDraw(ctx, img, KIT[isGold ? "goldcup" : "plaincup"]!, q.x, q.y, k);
      glow(ctx, img, isGold ? "litgold" : "litplain", q.x, q.y, k, q.lit);
      // the gold cup breathes a little, so it is found at a glance
      if (isGold && !s.ended) (rlFeel(s) ? rl5Gold : breathe)(ctx, q, tick);
      if (inCup?.cup === q.i) {
        const e = clamp01(inCup.k / 7);
        const r = rlPx(f, rlBoard(0, AR3_RING_CY, AR3_RING_H), BALL) * mix(1, 0.93, e);
        drawBall(ctx, img, q.x, q.y + q.r * 0.16 * e - Math.abs(Math.sin(inCup.k * 0.5)) * 5 * f.k * Math.exp(-inCup.k / 5), r);
      }
    }
  };
  if (two) paint(cups.slice(AR3_RING_CUPS));
  if (img && two) {
    kitDraw(ctx, img, KIT["brim"]!, c.x, c.y, f.k);
    face(ctx, img, f, "btop", rings[0]!.turn, 1, 0.3075);
    chevrons(ctx, f, 38 / P - 0.03, 0.325, 12, rings[0]!.dir, rings[0]!.warn, tick, lit * 0.6);
  }
  if (img) kitDraw(ctx, img, KIT["hub"]!, c.x, c.y, f.k * (two ? 1 : 0.92));
  paint(cups.slice(0, AR3_RING_CUPS));
}
const breathe = (ctx: Ctx, q: Pt & { r: number }, tick: number) => lightAt(ctx, q.x, q.y, q.r * 1.9, "255,190,70", 0.3 + 0.1 * Math.sin(tick / 11));
/** The cup's rim as modelled, on the signed screen. */
const RIM_R = (17 / P) * RIM.px;

/** Sim ticks a ball that found no cup takes to run back down the board into the gutter behind the hump. */
const RUNBACK = 34;

/** Ringer's whole picture on today's stamp. `reveal`: the run's last picture, settled, in the fair's own light. */
export function drawRingerLook(ctx: Ctx, state: ArState, size: Size, view: R3View, reveal = false): void {
  const s = state as Ar3State;
  view.size = footed(size, view);
  const img = sportsSprite("ringer", "kit");
  const now = rlFacts(s, view, reveal);
  const feel = rlFeel(s) && !reveal;
  if (feel) view.three = false;
  const f = feel ? rl5Frame(s, view.size, false, now) : rlFrame(view.size);
  const { mem, fin, on, turned, last, showing, after, cup, ninth } = now;
  const lost = fin && !fin.win;

  drawCabinet(ctx, f);

  // the speed lanes, lit as the sim has them (a loss puts them out)
  AR3_LANES.forEach((_, i) => {
    const a = ar3LaneLit(s.r3, i, s.tick) ? 1 - (lost ? ramp(fin.t, 150, 500) : 0) : 0;
    still(ctx, img, f, i ? "stripr" : "stripl", a);
    if (a > 0) {
      const lane = AR3_LANES[i]!;
      const mid = rlAt(f, rlLane((lane.x0 + lane.x1) / 2, (AR3_LANE_Y0 + AR3_LANE_Y1) / 2));
      lightAt(ctx, mid.x, mid.y, 48 * f.k, "50,220,255", 0.24 * a, 68 * f.k);
    }
  });
  // a pocket that has taken a ball stays lit
  for (const side of [-1, 1]) still2(ctx, img, f, side > 0 ? "pockr" : "pockl", rlPocketLit(s, side, now));

  drawWheel(ctx, img, f, s, now);
  drawLights(ctx, img, f, s, s.tick + on, fin);

  if (showing && cup < 0 && !reveal && !(ninth && lost)) drawSpent(ctx, img, f, s, last!, ninth ? (s.ended ? 5 + on : Math.min(5, after)) : after);
  if (s.phase === AR_FLY && !s.ended) {
    const [x, y, h] = [s.x / 256, s.y / 256, s.z / 256];
    const g = rlAt(f, rlBoard(x, y));
    const p = rlBoard(x, y, h, BALL);
    const c = rlAt(f, p);
    const r = rlPx(f, p, BALL);
    shadeAt(ctx, g.x, g.y + r * 0.3, r * 1.4, r * 1.1, 0.5 * (1 - clamp01(h / 40)));
    const back = [1, 2, 3, 4].map((k) => rlAt(f, flownBy(s, k)));
    wake(ctx, back, r, "90,155,255", 0.34);
    drawBall(ctx, img, c.x, c.y, r);
  }
  // the ball on the wood: rolling, or waiting under your finger
  if (s.phase === AR_ROLL && !s.ended) drawRolling(ctx, img, f, s);
  if (s.r3.pinX !== null && img) {
    const p = rlAt(f, rlLane(s.r3.pinX, AR3_PIN_Y));
    shadeAt(ctx, p.x + 4 * f.k, p.y + 1 * f.k, 13 * f.k, 5 * f.k, 0.5);
    kitDraw(ctx, img, KIT["pin"]!, p.x, p.y, f.k);
    if (s.phase === AR_ROLL && s.y / 256 < AR3_PIN_Y && !s.ended) drawRolling(ctx, img, f, s);
  }
  if (!s.ended && s.phase === AR_WAIT && s.balls.length < AR_BALLS) {
    drawOnWood(ctx, img, f, view.release, cameBy(s));
  }
  const coming = feel ? nextUp(s) : null;
  if (coming !== null) drawOnWood(ctx, img, f, view.release, coming);
  if (feel) drawRinger5Marks(ctx, s, f, view, now);

  if (fin?.win) {
    drawRingerLookGlow(ctx, s, now, f);
    drawTickets(ctx, img, f, fin.t);
  } else if (lost) {
    // time ran out: the ball that was never rolled runs back off the lane
    if (fin.cause === "clock" && s.balls.length < AR_BALLS && !reveal) drawOnWood(ctx, img, f, view.release, -260 * smooth((fin.t - 60) / 900) ** 1.4);
    if (!reveal) {
      if (showing && ninth && cup < 0) drawBack(ctx, img, f, last!, fin.t);
      drawGate(ctx, img, f, fin.t);
      dusk(ctx, f.w, f.h, ramp(fin.t, 150, 1300), undefined, "8,8,30", 0.52, 0.3);
      drawRingerLookGlow(ctx, s, now, f);
      lastDusk(ctx, f, fin);
    } else drawGate(ctx, img, f, 9999);
  }
}

/** The last of a loss's dusk, over the gate too. */
function lastDusk(ctx: Ctx, f: RlFrame, fin: RlFinish): void {
  ctx.fillStyle = `rgba(8,8,30,${0.14 * ramp(fin.t, 700, 1500)})`;
  ctx.fillRect(0, 0, f.w, f.h);
}

/** Over the 3D cabinet (ringhall3d.ts): only light, the breathing gold cup, the chevrons' shine and each finish's. */
export function drawRingerLookOver(ctx: Ctx, state: ArState, size: Size, view: R3View): void {
  const s = state as Ar3State;
  view.size = footed(size, view);
  const now = rlFacts(s, view, false);
  const feel = rlFeel(s);
  if (feel) view.three = true;
  const f = feel ? rl5Frame(s, view.size, true, now) : rlFrame(view.size);
  const { fin, turned } = now;
  const lit = fin && !fin.win ? 1 - ramp(fin.t, 150, 900) : 1;
  const two = s.r3.rings.length > 1;
  const big = two ? 1 : ONE / WIDE;
  const outer = rlChevrons(s, two ? 1 : 0, turned, !!s.ended);
  chevrons(ctx, f, (WIDE / P - 0.03) * big, 0.29 * big, 24, outer.dir, outer.warn, turned, lit, false);
  if (two) {
    const inner = rlChevrons(s, 0, turned, !!s.ended);
    chevrons(ctx, f, 38 / P - 0.03, 0.325, 12, inner.dir, inner.warn, turned, lit * 0.6, false);
  }
  if (!s.ended) for (const q of rlCupsNow(s, now)) if (q.gold) (feel ? rl5Gold : breathe)(ctx, rlCup(f, s, q.x, q.y), turned);
  if (feel) drawRinger5Marks(ctx, s, f, view, now);
  if (!fin || fin.win) return;
  dusk(ctx, f.w, f.h, ramp(fin.t, 150, 1300), undefined, "8,8,30", 0.52, 0.3);
  lastDusk(ctx, f, fin);
}

/** A light piece where it was rendered. */
function still2(ctx: Ctx, img: CanvasImageSource | null, f: RlFrame, name: string, alpha: number): void {
  glow(ctx, img, name, f.x, f.y, f.k, alpha);
}

function drawOnWood(ctx: Ctx, img: CanvasImageSource | null, f: RlFrame, x: number, y: number): void {
  const b = rlBall(f, x, y);
  const g = rlAt(f, rlLane(x, y));
  shadeAt(ctx, g.x + b.r * 0.16, g.y + b.r * 0.12, b.r * 1.55, b.r * 0.86, 0.72);
  drawBall(ctx, img, b.x, b.y, b.r);
}

function drawRolling(ctx: Ctx, img: CanvasImageSource | null, f: RlFrame, s: Ar3State): void {
  const [x, y] = [s.x / 256, s.y / 256];
  const b = rlBall(f, x, y);
  const boosted = (s.bf & AR3_F_BOOST) !== 0;
  if (boosted) {
    // off a lit lane it goes with a streak of its light
    const pts = rolledBy(s).map((p) => rlAt(f, p));
    lightAt(ctx, b.x, b.y + b.r * 0.6, b.r * 4.2, "120,240,255", 0.62);
    wake(ctx, pts, b.r * 1.35, "130,240,255", 0.6);
  }
  drawOnWood(ctx, img, f, x, y);
}

function drawSpent(ctx: Ctx, img: CanvasImageSource | null, f: RlFrame, s: Ar3State, b: ArBall, k: number): void {
  const q = spentAt(s, b, k);
  if (!q) return;
  const c = rlAt(f, q.p);
  const r = rlPx(f, q.p, BALL);
  if (q.k !== 1 || isPocket(s, b)) return drawBall(ctx, img, c.x, c.y, r * q.k, q.alpha);
  const crest = rlAt(f, scene(0, 1.1, 0.1)).y;
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, f.w, crest);
  ctx.clip();
  shadeAt(ctx, c.x + r * 0.1, c.y + r * 0.5, r * 1.4, r * 1.1, 0.5);
  drawBall(ctx, img, c.x, c.y, r);
  ctx.restore();
}

function drawBack(ctx: Ctx, img: CanvasImageSource | null, f: RlFrame, b: ArBall, t: number): void {
  const q = backAt(b, t);
  if (!q) return;
  const c = rlAt(f, q.p);
  const r = rlPx(f, q.p, BALL);
  if (q.shade) shadeAt(ctx, c.x + r * 0.1, c.y + r * 0.5, r * 1.4, r * 1.1, 0.5);
  drawBall(ctx, img, c.x, c.y, r);
}

/** Where a win's light opens: the last cup, else the wheel. */
function winFrom(f: RlFrame, mem: Memory, s: Ar3State, tick: number): { x: number; y: number } {
  const i = mem.cup.at(-1) ?? -1;
  const q = i >= 0 ? ar3Cups(s.r3, tick)[i]! : null;
  return q ? rlCup(f, s, q.x / 256, q.y / 256) : rlAt(f, rlBoard(AR3_RING_CX, AR3_RING_CY, AR3_RING_H));
}

/** The finish's light, added: a win's throws up the wheel, the sign and the lane, a loss's falls on the gate. (In 3D too.) */
export function drawRingerLookGlow(ctx: Ctx, s: Ar3State, now: RlFacts, f: RlFrame): void {
  const { fin } = now;
  if (!fin) return;
  const t = fin.t;
  if (!fin.win) {
    const g = rlAt(f, scene(0, 0.8, 0.3));
    return lightAt(ctx, g.x, g.y, 150 * f.k, "255,140,110", 0.34 * ramp(t, 420, 800) * (1 - 0.65 * ramp(t, 900, 2100)), 74 * f.k);
  }
  drawWinRings(ctx, f, fin, now.mem, s, now.turned);
  const c = winFrom(f, now.mem, s, now.turned);
  const g = rlAt(f, rlLane(0, 260));
  const warm = ramp(t, 200, 800);
  lightAt(ctx, f.x + WHEEL.at.x * f.k, f.y + WHEEL.at.y * f.k, 330 * f.k, "255,178,70", (0.34 - 0.24 * ramp(t, 1200, 2600)) * warm);
  lightAt(ctx, c.x, c.y, 90 * f.k, "255,210,120", (0.6 - 0.45 * ramp(t, 900, 2000)) * ramp(t, 60, 260));
  lightAt(ctx, g.x, g.y, 230 * f.k, "255,190,90", (0.2 - 0.1 * ramp(t, 1200, 2600)) * warm, 120 * f.k);
}

/** A win's gold rings, opening from the last cup. */
function drawWinRings(ctx: Ctx, f: RlFrame, fin: RlFinish, mem: Memory, s: Ar3State, tick: number): void {
  const c = winFrom(f, mem, s, tick);
  for (const [from, ms, big] of [[120, 900, 300], [360, 1100, 380]] as const) {
    const k = clamp01((fin.t - from) / ms);
    if (k > 0 && k < 1) lightRing(ctx, c.x, c.y, big * f.k * (1 - (1 - k) ** 2), "255,214,120", 0.8 * (1 - k) ** 1.3, 1.6 * f.k);
  }
}

/* ------------------------------------------------------------------ for the check */

/** One cup, the waiting ball, Expert's pin or a lit lane alone (scripts/sports-looks-check.ts measures it against the sim). */
export function rlLookAlone(ctx: Ctx, s: Ar3State, size: Size, what: "ball" | "pin" | "lane0" | "lane1" | number): void {
  const f = rlFrame(size);
  const img = sportsSprite("ringer", "kit");
  if (!img) return;
  if (typeof what === "number") {
    const c = ar3Cups(s.r3, s.tick)[what]!;
    const q = rlCup(f, s, c.x / 256, c.y / 256);
    return kitDraw(ctx, img, KIT[what === s.called ? "goldcup" : "plaincup"]!, q.x, q.y, q.r / RIM_R);
  }
  if (what === "ball") {
    const b = rlBall(f, 0, 0);
    return drawBall(ctx, img, b.x, b.y, b.r);
  }
  if (what === "pin") {
    const p = rlAt(f, rlLane(s.r3.pinX ?? 0, AR3_PIN_Y));
    return kitDraw(ctx, img, KIT["pin"]!, p.x, p.y, f.k);
  }
  still(ctx, img, f, what === "lane0" ? "stripl" : "stripr");
}
