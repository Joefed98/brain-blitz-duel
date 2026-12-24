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
import { roundEndNow } from "@/lib/roundEnd/moment";
import { arcadeReducedEffects } from "@/lib/fx/lowEnd";
import { cameraMatrices, project, unproject, type Vec3 } from "@/lib/three/projection";
import { reducedMotion } from "./art.renderer";
import { AR2_POCKETS, AR_BALLS, AR_BALL_R, AR_BOARD_HALF, AR_FLY, AR_LANE_HALF, AR_RAMP_Y, AR_RELEASE_MAX, AR_ROLL, AR_SHOW, AR_WAIT, type ArBall, type ArState } from "./alleyroll";
import { clamp01, dusk, kitDraw, lightAt, lightRing, mix, ramp, shadeAt, smooth, type KitPiece } from "./lookKit.renderer";
import {
  ALLEYROLL_REV_SUM, AR3_CALLED_POINTS, AR3_CUP_POINTS, AR3_F_BOOST, AR3_F_CALLED, AR3_LANES, AR3_LANE_Y0, AR3_LANE_Y1, AR3_PIN_Y, AR3_RING_CX, AR3_RING_CY,
  AR3_RING_CUPS, AR3_RING_H, ar3CalledCup, ar3Cups, ar3LaneLit, ar3RingDir, ar3RingTurn, ar3Totals, arBoardPoints, type Ar3State,
} from "./ringer3";
import { sportsSprite } from "./sportsSprites";
import type { R3View } from "./ringer3.renderer";
import { RINGER_KIT } from "./ringerLook.data";
import { RINGER_BULBS, RINGER_FACE_PX, RINGER_LAMPS } from "./ringerLookPlan.data";

type Ctx = CanvasRenderingContext2D;
type Pt = { x: number; y: number };
interface Size {
  width: number;
  height: number;
}
const KIT = RINGER_KIT as unknown as Record<string, KitPiece>;

/** public/sports/ringer/: the pictures this look draws. */
export const RINGER_LOOK_ART = ["cabinet", "kit"] as const;
/** Ringer is won at this score (the build's rule for a game with no finish line). */
export const RL_WIN_SCORE = 150;
export const rlWon = (s: Pick<ArState, "balls" | "phase" | "rev">) => ar3Totals(s).rings >= RL_WIN_SCORE;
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
}

/** The whole machine always shows: a shorter screen has the fair's dark at its sides, as signed at 375 x 667. */
export function rlFrame(size: Size): RlFrame {
  const k = Math.min(size.width / W0, size.height / H0);
  return { k, x: (size.width - W0 * k) / 2, y: (size.height - H0 * k) * 0.4 + DROP * k, w: size.width, h: size.height };
}

export function rlAt(f: RlFrame, p: Vec3): Pt {
  const q = project(CAM, p);
  return { x: f.x + q.x * f.k, y: f.y + q.y * f.k };
}

/** Canvas px to `r` units at a point. */
export function rlPx(f: RlFrame, p: Vec3, r: number): number {
  const a = project(CAM, p);
  const b = project(CAM, [p[0] + r, p[1], p[2]]);
  return Math.abs(b.x - a.x) * f.k;
}

/** The release point under a finger (canvas px): straight down onto the wood, held to the lane's visible length. */
export function rlReleaseAt(size: Size, x: number, y: number): number | null {
  const f = rlFrame(size);
  const top = project(CAM, rlLane(0, FLAT, BALL)).y;
  const p = unproject(CAM, (x - f.x) / f.k, Math.min(H0 - DROP - 8, Math.max(top, (y - f.y) / f.k)), BALL);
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

/** The chevrons round a wheel's rim: they run the way it turns, and go amber just before it turns back. */
function chevrons(ctx: Ctx, f: RlFrame, r: number, n: number, count: number, dir: number, warn: boolean, tick: number, lit: number): void {
  const size = 0.024;
  const phase = Math.floor(tick / 7);
  const at = (x: number, y: number) => rlAt(f, rlBoard(AR3_RING_CX + x * P, AR3_RING_CY + y * P, 0, n));
  ctx.lineJoin = "miter";
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2;
    // about to turn back: they all blink together
    const on = warn ? tick % 20 < 11 : (((i * dir - phase) % 6) + 6) % 6 >= 4;
    const [ux, uy] = [Math.cos(a), Math.sin(a)];
    const [tx, ty] = [-uy * dir * size, ux * dir * size];
    const p = (t: number, o: number) => at(ux * (r + o * size) + tx * t, uy * (r + o * size) + ty * t);
    const q = [p(-1, 1), p(0, 1), p(1, 0), p(0, -1), p(-1, -1), p(0, 0)];
    ctx.beginPath();
    q.forEach((v, j) => (j ? ctx.lineTo(v.x, v.y) : ctx.moveTo(v.x, v.y)));
    ctx.closePath();
    ctx.fillStyle = on ? (warn ? "#ff8a1e" : "#ffe63c") : "rgba(74,36,10,0.78)";
    ctx.fill();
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
  end: number | null;
  seed: number;
}
const memories = new WeakMap<object, Memory>();

const isCup = (s: Ar3State, b: ArBall) => b.points === arBoardPoints(s.rev, AR3_CUP_POINTS) || b.points === arBoardPoints(s.rev, AR3_CALLED_POINTS);
const isPocket = (s: Ar3State, b: ArBall) => b.points === arBoardPoints(s.rev, 100);

function remember(view: object, s: Ar3State): Memory {
  let m = memories.get(view);
  if (!m || m.seed !== s.r3.seed || m.cup.length > s.balls.length) {
    m = { cup: [], end: null, seed: s.r3.seed };
    memories.set(view, m);
  }
  if (!s.ended) m.end = null;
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

export const RL_FINISH_MS = { win: 3500, loss: 3200 } as const;
export interface RlFinish {
  /** Ms into the finish, held at its end. */
  t: number;
  win: boolean;
  cause: "clock" | "last-ball";
}

export function rlFinishNow(s: Ar3State, view: object): RlFinish | null {
  if (!s.ended) return null;
  const now = typeof performance === "undefined" ? 0 : performance.now();
  const m = roundEndNow("alleyroll");
  const win = m ? m.outcome.result === "win" : rlWon(s);
  const cause = s.ended === 2 ? "clock" : "last-ball";
  const all = win ? RL_FINISH_MS.win : RL_FINISH_MS.loss;
  if (m) return { t: m.still || m.phase !== "finish" ? all : Math.min(all, now - m.startedAt), win, cause };
  const mem = remember(view, s);
  mem.end ??= now;
  return { t: reducedMotion() ? all : Math.min(all, now - mem.end), win, cause };
}

/** The tickets a win throws out of the slot: across and up (signed px at the slot), turns, when. */
const BURST: readonly (readonly [number, number, number, number])[] = [
  [-150, 96, -1.4, 420], [118, 118, 1.1, 460], [-96, 134, 0.9, 540], [168, 84, -1.2, 580], [-34, 150, -0.8, 660], [72, 142, 1.5, 740], [-176, 70, 1.2, 800], [134, 100, -0.9, 900], [-70, 118, -1.5, 980], [22, 128, 1.0, 1060],
];
const TICKET_STAGES = 6;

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
  BURST.forEach(([dx, up, turn, from], i) => {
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
  // it runs up out of the lane, over its stop and back
  const up = k < 1 ? smooth(k) * 1.06 : 1 + 0.06 * Math.exp(-(t - 840) / 90) * Math.cos((t - 840) / 46);
  const foot = rlAt(f, scene(0, 0.8, 0)).y;
  shadeAt(ctx, f.x + 195 * f.k, foot + 5 * f.k, 150 * f.k, 16 * f.k, 0.6 * clamp01(up));
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, f.w, foot + 1.5 * f.k);
  ctx.clip();
  kitDraw(ctx, img, p, f.x, f.y + p[7] * (1 - up) * f.k, f.k);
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
  const win = fin?.win ? ramp(fin.t, 200, 900) : 0;
  const loss = fin && !fin.win ? ramp(fin.t, 150, 900) : 0;
  const phase = Math.floor(tick / (win ? 6 : 16));
  const few = arcadeReducedEffects();
  BULBS.forEach(({ at, px }, i) => {
    const k = px / BULB;
    const ph = (((i - phase) % 3) + 3) % 3;
    let on = ph === 0 ? 1 : ph === 1 ? 0.55 : 0.28;
    on = mix(mix(on, 1, win * 0.8), on * 0.3, loss);
    const [cx, cy] = [f.x + at.x * f.k, f.y + at.y * f.k];
    ctx.globalAlpha = on;
    kitDraw(ctx, img, KIT["bulb"]!, cx, cy, f.k * k);
    ctx.globalAlpha = 1;
    if (!few || ph === 0) glow(ctx, img, "bulbglow", cx, cy, f.k * k * (0.4 + 0.6 * on), 0.15 + 0.8 * on * on);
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
function drawWheel(ctx: Ctx, img: CanvasImageSource | null, f: RlFrame, s: Ar3State, tick: number, mem: Memory, fin: RlFinish | null, inCup: { cup: number; k: number } | null): void {
  const two = s.r3.rings.length > 1;
  const big = two ? 1 : ONE / WIDE;
  const c = { x: f.x + WHEEL.at.x * f.k, y: f.y + WHEEL.at.y * f.k };
  const R = rlPx(f, rlBoard(AR3_RING_CX, AR3_RING_CY), (WIDE * big) / P);
  shadeAt(ctx, c.x, c.y + R * 0.2, R * 1.24, R * 1.16, 0.62, "40,8,10");
  const turn = (i: number) => (ar3RingTurn(s.r3, s.r3.rings[i]!, tick) / 65536) * Math.PI * 2;
  const outer = two ? 1 : 0;
  const d = ar3RingDir(s.r3, tick);
  const warn = d.warn && !s.ended;
  const lit = fin && !fin.win ? 1 - ramp(fin.t, 150, 900) : 1;
  if (img) {
    kitDraw(ctx, img, KIT["arim"]!, c.x, c.y, f.k * big);
    face(ctx, img, f, "atop", turn(outer), big, 0.2725 * big);
  } else {
    ctx.fillStyle = "#a30d2c";
    ctx.beginPath();
    ctx.ellipse(c.x, c.y, R, R * 0.96, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  chevrons(ctx, f, (WIDE / P - 0.03) * big, 0.29 * big, 24, Math.sign(s.r3.rings[outer]!.w) * d.dir, warn, tick, lit);
  const cups = ar3Cups(s.r3, tick).map((q, i) => ({ ...rlCup(f, s, q.x / 256, q.y / 256), y0: q.y, i }));
  const called = s.ended ? -1 : s.called;
  const gold = fin?.win ? mem.cup.at(-1) ?? -1 : called;
  const paint = (set: typeof cups) => {
    for (const q of [...set].sort((a, b) => b.y0 - a.y0)) {
      const isGold = q.i === called || (s.ended !== 0 && q.i === gold) || (s.ended !== 0 && !fin?.win && q.i === s.called);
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
      // a cup that has taken a ball stays lit from inside
      const has = mem.cup.includes(q.i) && inCup?.cup !== q.i ? 1 : inCup?.cup === q.i ? clamp01(inCup.k / 8) : 0;
      glow(ctx, img, isGold ? "litgold" : "litplain", q.x, q.y, k, has * (0.45 + 0.55 * lit));
      // the gold cup breathes a little, so it is found at a glance
      if (isGold && !s.ended) lightAt(ctx, q.x, q.y, q.r * 1.9, "255,190,70", 0.3 + 0.1 * Math.sin(tick / 11));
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
    face(ctx, img, f, "btop", turn(0), 1, 0.3075);
    chevrons(ctx, f, 38 / P - 0.03, 0.325, 12, Math.sign(s.r3.rings[0]!.w) * d.dir, warn, tick, lit * 0.6);
  }
  if (img) kitDraw(ctx, img, KIT["hub"]!, c.x, c.y, f.k * (two ? 1 : 0.92));
  paint(cups.slice(0, AR3_RING_CUPS));
}
/** The cup's rim as modelled, on the signed screen. */
const RIM_R = (17 / P) * RIM.px;

/** Sim ticks a ball that found no cup takes to run back down the board into the gutter behind the hump. */
const RUNBACK = 34;

/** Ringer's whole picture on today's stamp. `reveal`: the run's last picture, settled, in the fair's own light. */
export function drawRingerLook(ctx: Ctx, state: ArState, size: Size, view: R3View, reveal = false): void {
  const s = state as Ar3State;
  view.size = { width: size.width, height: size.height };
  const f = rlFrame(size);
  const img = sportsSprite("ringer", "kit");
  const mem = remember(view, s);
  const fin: RlFinish | null = reveal && s.ended ? { t: 9999, win: rlWon(s), cause: s.ended === 2 ? "clock" : "last-ball" } : rlFinishNow(s, view);
  const lost = fin && !fin.win;
  // after the round the sim's clock stands still: the wheel runs on by itself, and slows to a stop
  const on = fin ? (fin.t * 60) / 1000 : 0;
  const turned = s.tick + (reveal ? 0 : 70 * (1 - (1 - clamp01(on / 140)) ** 2));
  const last = s.balls.at(-1);
  const showing = last !== undefined && (s.phase === AR_SHOW || (s.ended !== 0 && s.phase === AR_WAIT && s.phaseTick > 0));
  const after = s.phase === AR_SHOW ? s.tick - s.phaseTick + on : s.ended ? 40 + on : 0;

  drawCabinet(ctx, f);

  // the speed lanes, lit as the sim has them (a loss puts them out)
  AR3_LANES.forEach((_, i) => {
    const a = ar3LaneLit(s.r3, i, s.tick) ? 1 - (lost ? ramp(fin.t, 150, 500) : 0) : 0;
    still(ctx, img, f, i ? "stripr" : "stripl", a);
  });
  // a pocket that has taken a ball stays lit
  for (const side of [-1, 1]) {
    const inside = s.balls.filter((b) => isPocket(s, b) && Math.sign(b.x) === side);
    if (inside.length) still2(ctx, img, f, side > 0 ? "pockr" : "pockl", inside.length === 1 && inside[0] === last && s.phase === AR_SHOW ? clamp01(after / 10) : 1);
  }

  const cup = showing && isCup(s, last!) ? (mem.cup[s.balls.length - 1] ?? -1) : -1;
  drawWheel(ctx, img, f, s, turned, mem, fin, cup >= 0 && (s.phase === AR_SHOW || fin?.win) ? { cup, k: after } : null);
  drawLights(ctx, img, f, s, s.tick + on, fin);

  // the ninth ball stays where it came down until the round is over, and runs back in the finish
  const ninth = s.balls.length === AR_BALLS && !isPocket(s, last!);
  if (showing && cup < 0 && !reveal && !(ninth && lost)) drawSpent(ctx, img, f, s, last!, ninth ? (s.ended ? 5 + on : Math.min(5, after)) : after);
  if (s.phase === AR_FLY && !s.ended) {
    const [x, y, h] = [s.x / 256, s.y / 256, s.z / 256];
    const g = rlAt(f, rlBoard(x, y));
    const p = rlBoard(x, y, h, BALL);
    const c = rlAt(f, p);
    const r = rlPx(f, p, BALL);
    shadeAt(ctx, g.x, g.y + r * 0.3, r * 1.4, r * 1.1, 0.5 * (1 - clamp01(h / 40)));
    const back = [1, 2, 3, 4].map((k) => rlAt(f, y - (s.vy / 256) * k * 1.6 < 0 ? rlLane(x - (s.vx / 256) * k * 1.6, AR_RAMP_Y, BALL) : rlBoard(x - (s.vx / 256) * k * 1.6, y - (s.vy / 256) * k * 1.6, Math.max(0, h - (s.vz / 256) * k * 1.6), BALL)));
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
    const came = s.balls.length ? ramp(s.tick - s.phaseTick, 0, 12) : 1;
    drawOnWood(ctx, img, f, view.release, mix(-70, 0, came));
  }

  if (fin?.win) {
    drawWinLight(ctx, f, fin, mem, s, turned);
    drawTickets(ctx, img, f, fin.t);
  } else if (lost) {
    // time ran out: the ball that was never rolled runs back off the lane
    if (fin.cause === "clock" && s.balls.length < AR_BALLS && !reveal) drawOnWood(ctx, img, f, view.release, -260 * smooth((fin.t - 60) / 900) ** 1.4);
    if (!reveal) {
      dusk(ctx, f.w, f.h, ramp(fin.t, 150, 1300), undefined, "8,8,30", 0.52, 0.3);
      if (showing && ninth && cup < 0) drawBack(ctx, img, f, last!, fin.t);
      drawGate(ctx, img, f, fin.t);
      const g = rlAt(f, scene(0, 0.8, 0.3));
      lightAt(ctx, g.x, g.y, 150 * f.k, "255,140,110", 0.34 * ramp(fin.t, 420, 800) * (1 - 0.65 * ramp(fin.t, 900, 2100)), 74 * f.k);
      ctx.fillStyle = `rgba(8,8,30,${0.14 * ramp(fin.t, 700, 1500)})`;
      ctx.fillRect(0, 0, f.w, f.h);
    } else drawGate(ctx, img, f, 9999);
  }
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
    const pts = [1, 2, 3, 4, 5].map((k) => rlAt(f, rlLane(x - (s.vx / 256) * k * 2.2, Math.max(0, y - (s.vy / 256) * k * 2.2), BALL * 0.4)));
    lightAt(ctx, b.x, b.y + b.r * 0.6, b.r * 4.2, "120,240,255", 0.62);
    wake(ctx, pts, b.r * 1.35, "130,240,255", 0.6);
  }
  drawOnWood(ctx, img, f, x, y);
}

/** A ball that found a pocket drops into it; any other settles, runs back down the board and is gone into the gutter. */
function drawSpent(ctx: Ctx, img: CanvasImageSource | null, f: RlFrame, s: Ar3State, b: ArBall, k: number): void {
  if (isPocket(s, b)) {
    const pk = AR2_POCKETS.find((q) => Math.sign(q.x) === Math.sign(b.x)) ?? AR2_POCKETS[0]!;
    const e = clamp01(k / 9);
    const p = rlBoard(mix(b.x, pk.x, e), mix(b.y, pk.y, e), 0, BALL * (1 - e));
    const c = rlAt(f, p);
    if (e < 1) drawBall(ctx, img, c.x, c.y, rlPx(f, p, BALL) * mix(1, 0.72, e), 1 - ramp(k, 5, 9));
    return;
  }
  const t = Math.max(0, k - 5);
  if (t > RUNBACK) return;
  const y = b.y - (b.y + 26) * (t / RUNBACK) ** 2;
  const h = s.balls.length && b.points >= arBoardPoints(s.rev, 20) ? 4 * (1 - clamp01(t / 14)) : 0;
  const hop = k < 5 ? Math.sin((k / 5) * Math.PI) * 0.03 : 0;
  const p = rlBoard(b.x, Math.max(-20, y), h, BALL + hop);
  const c = rlAt(f, p);
  const r = rlPx(f, p, BALL);
  const crest = rlAt(f, scene(0, 1.1, 0.1)).y;
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, f.w, crest);
  ctx.clip();
  shadeAt(ctx, c.x + r * 0.1, c.y + r * 0.5, r * 1.4, r * 1.1, 0.5);
  drawBall(ctx, img, c.x, c.y, r);
  ctx.restore();
}

/** A loss on the ninth ball: it runs back down the board, strikes the gate coming up, hops and drops behind it. */
function drawBack(ctx: Ctx, img: CanvasImageSource | null, f: RlFrame, b: ArBall, t: number): void {
  const foot = 18;
  if (t < 760) {
    const y = mix(b.y, foot, (t / 760) ** 2);
    const h = 6 * (1 - clamp01(t / 260));
    const p = rlBoard(b.x, y, h, BALL);
    const c = rlAt(f, p);
    const r = rlPx(f, p, BALL);
    shadeAt(ctx, c.x + r * 0.1, c.y + r * 0.5, r * 1.4, r * 1.1, 0.5);
    return drawBall(ctx, img, c.x, c.y, r);
  }
  const k = (t - 760) / 1000;
  if (k > 0.72) return;
  const up = 1.15 * k - 2.6 * k * k;
  const p = rlBoard(b.x * (1 - 0.4 * k), foot + 26 * k, 0, BALL + Math.max(-0.4, up));
  const c = rlAt(f, p);
  drawBall(ctx, img, c.x, c.y, rlPx(f, p, BALL));
}

/** A win's light: a gold ring opens from the last cup, the wheel throws its light up the sign, the cabinet warms. */
function drawWinLight(ctx: Ctx, f: RlFrame, fin: RlFinish, mem: Memory, s: Ar3State, tick: number): void {
  const i = mem.cup.at(-1) ?? -1;
  const q = i >= 0 ? ar3Cups(s.r3, tick)[i]! : null;
  const c = q ? rlCup(f, s, q.x / 256, q.y / 256) : { ...rlAt(f, rlBoard(AR3_RING_CX, AR3_RING_CY, AR3_RING_H)), r: 24 * f.k };
  const w = { x: f.x + WHEEL.at.x * f.k, y: f.y + WHEEL.at.y * f.k };
  const t = fin.t;
  for (const [from, ms, big] of [[120, 900, 300], [360, 1100, 380]] as const) {
    const k = clamp01((t - from) / ms);
    if (k > 0 && k < 1) lightRing(ctx, c.x, c.y, big * f.k * (1 - (1 - k) ** 2), "255,214,120", 0.8 * (1 - k) ** 1.3, 1.6 * f.k);
  }
  const warm = ramp(t, 200, 800);
  lightAt(ctx, w.x, w.y, 330 * f.k, "255,178,70", (0.34 - 0.24 * ramp(t, 1200, 2600)) * warm);
  lightAt(ctx, c.x, c.y, 90 * f.k, "255,210,120", (0.6 - 0.45 * ramp(t, 900, 2000)) * ramp(t, 60, 260));
  const g = rlAt(f, rlLane(0, 260));
  lightAt(ctx, g.x, g.y, 230 * f.k, "255,190,90", (0.2 - 0.1 * ramp(t, 1200, 2600)) * warm, 120 * f.k);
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
