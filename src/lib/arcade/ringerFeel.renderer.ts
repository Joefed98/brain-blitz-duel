/**
 * Ringer's camera and the marks that let a throw be judged (alleyRollRev 5, 30 Dec 2026; display only, never read by the sim;
 * docs/arcade-standard/alleyroll.md "alleyRollRev 5").
 *
 * The camera is worked out from the sim's state alone, so the same moment always looks the same. While a ball waits it stands
 * still (a finger's place on the lane never moves under it); as the ball rolls it leans in, and once the ball is off the lip it
 * goes to the place on the board where the ball comes down, holds there through the catch, then comes back before the next ball
 * is live. In 3D it really moves (from `AIM`); the 2D picture, painted from one place, is drawn larger instead. Reduced effects:
 * it stays still.
 *
 * The marks: where the gold cup will be when a ball swiped now gets there (Easy to Hard), the ball's straight line up the lane,
 * how far the swipe under your finger and the last ball went, a closing ring where the ball in the air comes down, and what it
 * paid.
 */
import { arcadeReducedEffects } from "@/lib/fx/lowEnd";
import { cameraMatrices, type Vec3 } from "@/lib/three/projection";
import { ARCADE_FX_DISPLAY_FONT } from "./arcadeFx.renderer";
import { AR2_VMIN, AR_BALLS, AR_BALL_R, AR_BOARD_HALF, AR_FLY, AR_RAMP_Y, AR_ROLL, AR_SHOW, AR_WAIT } from "./alleyroll";
import { clamp01, lightAt, lightRing, mix, ramp, shadeAt, smooth } from "./lookKit.renderer";
import {
  ALLEYROLL_REV_FEEL, AR3_CALLED_POINTS, AR3_F_BANK, AR3_LANES, AR3_RING_CY, AR3_RING_H, AR4_FULL, AR5_BACK_TICKS, AR5_HOLD_TICKS, AR5_VMAX, ar3Cups, ar3LaneLit, ar3Totals,
  arBoardPoints, type Ar3State,
} from "./ringer3";
import { AR5_CUSHION_Y, ar5Landing, ar5Lead, ar5ReachOf } from "./ringerAim";
import { rlAt, rlBall, rlBoard, rlCup, rlFrame, rlLane, rlPx, type RlFacts, type RlFrame } from "./ringerLook.renderer";
import type { R3View } from "./ringer3.renderer";

type Ctx = CanvasRenderingContext2D;
type Size = { width: number; height: number; foot?: number };

/** Whether a round has the moving camera and the marks. */
export const rlFeel = (s: { rev?: number }) => (s.rev ?? 0) >= ALLEYROLL_REV_FEEL;

/* ------------------------------------------------------------------ the camera */

const W0 = 390;
const H0 = 792;
/** The 3D view's place while a ball waits: lower and nearer than the signed one, behind the ball. */
const AIM = { eye: [0, 3.15, 4.72] as Vec3, target: [0, 1.0, -1.42] as Vec3 };
const FOV = 35.6;
/** Up at the board: this way off the place it looks at, and this far. */
const NEAR_DIR: Vec3 = [0, 0.4, 0.917];
const NEAR_FAR = 4.7;
/** It looks this much further down the board (sim px), so the wheel stands above the middle and the sign mostly out of it. */
const LOW = 34;
/** How much larger the 2D picture is drawn there. */
const ZOOM = 1.5;
/** A short screen may lose this much of the 3D sign's air rather than shrink the lane (signed px). */
const SPARE = 56;
/** And the ball keeps this much more of the foot there (signed px). */
const RAISE = 14;

const mixed = (a: Vec3, b: Vec3, k: number): Vec3 => [mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k)];
const camera = (eye: Vec3, target: Vec3) => cameraMatrices({ eye, target, up: [0, 1, 0], fovY: FOV, near: 0.1, far: 60 }, W0, H0);
const AIM_CAM = camera(AIM.eye, AIM.target);

/** The still frame a ball is lined up in: a touch on the lane is read through this one, whatever the camera is doing. */
export function rl5Aim(size: Size, three: boolean): RlFrame {
  if (!three) return rlFrame(size);
  const h = size.height - (size.foot ?? 0);
  const k = Math.min(size.width / W0, h / (H0 - SPARE));
  const spare = h - H0 * k;
  return { k, x: (size.width - W0 * k) / 2, y: spare > 0 ? spare * 0.4 : spare - RAISE * k, w: size.width, h: size.height, cam: AIM_CAM };
}

/** How far in the camera is (0: at the lane, 1: at the board), and the place on the board it goes to (sim px). */
export function rl5Follow(s: Ar3State, now?: RlFacts): { k: number; x: number; y: number } {
  const on = now?.on ?? 0;
  const at = ar5Landing(s) ?? (s.phase === AR_SHOW ? s.balls.at(-1)! : null);
  if (!at || arcadeReducedEffects()) return { k: 0, x: 0, y: AR3_RING_CY };
  const place = { x: at.x * 0.55, y: mix(AR3_RING_CY - 26, at.y, 0.5) };
  const t = s.tick - s.phaseTick;
  if (s.phase === AR_ROLL) return { k: LEAN * smooth((s.y / 256 / AR_RAMP_Y - 0.3) / 0.7), ...place };
  if (s.phase === AR_FLY) {
    const all = Math.max(1, ((at as { tick?: number }).tick ?? s.tick) - s.phaseTick);
    return { k: mix(LEAN, 1, smooth(t / (all * 0.92))), ...place };
  }
  if (s.ended) return { k: 1 - smooth(on / 45), ...place };
  return { k: 1 - smooth((t - AR5_HOLD_TICKS) / (AR5_BACK_TICKS - 3)), ...place };
}
const LEAN = 0.16;

const paid = (s: Ar3State) => (s.phase === AR_SHOW ? (s.balls.at(-1)?.points ?? 0) : 0);
const isBig = (s: Ar3State, points: number) => points >= arBoardPoints(s.rev, 100);

/** The frame this moment is drawn in. */
export function rl5Frame(s: Ar3State, size: Size, three: boolean, now?: RlFacts): RlFrame {
  const f = rl5Aim(size, three);
  const { k, x, y } = rl5Follow(s, now);
  if (k <= 0) return f;
  const to = rlBoard(x, y, AR3_RING_H);
  // The catch: a small press in as the ball drops, and a shake (2 px at most) on a gold cup or a pocket only.
  const t = s.phase === AR_SHOW && !s.ended ? s.tick - s.phaseTick : 99;
  const press = paid(s) > 0 && t < 24 ? (isBig(s, paid(s)) ? 0.045 : 0.022) * Math.sin(Math.PI * Math.min(1, t / 7)) * (t < 7 ? 1 : 0) : 0;
  const shake = isBig(s, paid(s)) && t < 14 ? 2 * (1 - t / 14) ** 2 : 0;
  const [sx, sy] = [shake * Math.sin(t * 2.4), shake * Math.cos(t * 3.1)];
  if (three) {
    const far = NEAR_FAR * (1 - press);
    const look = rlBoard(x, y - LOW, AR3_RING_H);
    const eye: Vec3 = [to[0] + NEAR_DIR[0] * far, to[1] + NEAR_DIR[1] * far, to[2] + NEAR_DIR[2] * far];
    return { ...f, x: f.x + sx, y: f.y + sy, cam: camera(mixed(AIM.eye, eye, k), mixed(AIM.target, look, k)) };
  }
  const z = mix(1, ZOOM * (1 + press), k);
  const p = rlAt(f, to);
  const q = { x: mix(p.x, size.width / 2, k), y: mix(p.y, size.height * 0.42, k) };
  return { ...f, k: f.k * z, x: q.x - (p.x - f.x) * z + sx, y: q.y - (p.y - f.y) * z + sy };
}

/* ------------------------------------------------------------------ the marks */

const GOLD = "255,206,84";
const BLUE = "96,170,255";
const CYAN = "110,240,255";

/** A closed path round a circle lying on the board's face (sim px, at a sim height). */
function loop(ctx: Ctx, f: RlFrame, x: number, y: number, h: number, r: number): void {
  ctx.beginPath();
  for (let i = 0; i <= 36; i++) {
    const a = (i / 36) * Math.PI * 2;
    const p = rlAt(f, rlBoard(x + r * Math.cos(a), y + r * Math.sin(a), h));
    if (i) ctx.lineTo(p.x, p.y);
    else ctx.moveTo(p.x, p.y);
  }
  ctx.closePath();
}
/** A line in a light colour over a dark one, so it reads on the cream board and the red wheel alike. */
function stroke(ctx: Ctx, rgb: string, alpha: number, w: number): void {
  ctx.strokeStyle = `rgba(40,4,14,${0.75 * alpha})`;
  ctx.lineWidth = w + 2.4;
  ctx.stroke();
  ctx.strokeStyle = `rgba(${rgb},${alpha})`;
  ctx.lineWidth = w;
  ctx.stroke();
}

/** How far a power goes: a line across the board with an arrowhead at each side rail. */
function reachLine(ctx: Ctx, f: RlFrame, y: number, rgb: string, alpha: number): void {
  if (alpha <= 0.01) return;
  const [l, r] = [rlAt(f, rlBoard(-AR_BOARD_HALF, y, 0, 0.02)), rlAt(f, rlBoard(AR_BOARD_HALF, y, 0, 0.02))];
  const s = 9 * f.k;
  ctx.beginPath();
  ctx.moveTo(l.x, l.y);
  ctx.lineTo(r.x, r.y);
  ctx.setLineDash([3 * f.k, 6 * f.k]);
  stroke(ctx, rgb, alpha * 0.55, 1.6 * f.k);
  ctx.setLineDash([]);
  ctx.lineJoin = "round";
  for (const [p, d] of [[l, 1], [r, -1]] as const) {
    ctx.beginPath();
    ctx.moveTo(p.x - d * s * 0.2, p.y - s * 0.75);
    ctx.lineTo(p.x + d * s * 1.15, p.y);
    ctx.lineTo(p.x - d * s * 0.2, p.y + s * 0.75);
    ctx.closePath();
    ctx.fillStyle = `rgba(${rgb},${alpha})`;
    stroke(ctx, "40,4,14", alpha, 1);
    ctx.fill();
  }
}

/** Where a ball sits up the board for its line: a bank goes to the cushion first. */
const lineOf = (b: { y: number; f?: number }) => ((b.f ?? 0) & AR3_F_BANK ? AR5_CUSHION_Y : b.y);

/** Before a throw: the gold cup now, where it will be, the ball's line and how far the last one went. */
function lining(ctx: Ctx, f: RlFrame, s: Ar3State, view: R3View, alpha: number): void {
  const last = s.balls.at(-1);
  // The ball's straight line: dots up the lane from it, lit where they cross a lit speed lane.
  const x = view.release;
  const from = 70;
  for (let i = 0; i < 9; i++) {
    const y = from + i * 58;
    const p = rlLane(x, y, 0.012);
    const c = rlAt(f, p);
    const r = Math.max(1.4 * f.k, rlPx(f, p, 0.02));
    const lit = AR3_LANES.some((l, n) => x >= l.x0 && x <= l.x1 && y >= 190 && y <= 480 && ar3LaneLit(s.r3, n, s.tick));
    ctx.fillStyle = `rgba(${lit ? "255,255,255" : "20,60,190"},${alpha * (0.75 - i * 0.045)})`;
    ctx.beginPath();
    ctx.ellipse(c.x, c.y, r * 1.25, r * 0.8, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  if (last && !view.power) {
    reachLine(ctx, f, lineOf(last), BLUE, 0.85 * alpha);
    loop(ctx, f, last.x, last.y, 9, AR_BALL_R);
    stroke(ctx, BLUE, 0.75 * alpha, 1.6 * f.k);
  }
  if (s.r3.level >= 3) return;
  // The gold cup's way round, and the ring where a ball swiped now would meet it.
  const lead = ar5Lead(s);
  const beyond = lead.y > AR5_CUSHION_Y + 6;
  const a = alpha * (beyond ? 0.4 : 1);
  for (let i = 1; i < 7; i++) {
    const q = ar3Cups(s.r3, Math.round(s.tick + (lead.ticks * i) / 7))[s.called]!;
    const c = rlAt(f, rlBoard(q.x / 256, q.y / 256, AR3_RING_H, 0.02));
    ctx.fillStyle = `rgba(40,4,14,${0.6 * a})`;
    ctx.beginPath();
    ctx.arc(c.x, c.y, 3 * f.k, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = `rgba(${GOLD},${a})`;
    ctx.beginPath();
    ctx.arc(c.x, c.y, 2 * f.k, 0, Math.PI * 2);
    ctx.fill();
  }
  const r = s.r3.catchR + AR_BALL_R;
  loop(ctx, f, lead.x, lead.y, AR3_RING_H, r);
  ctx.fillStyle = `rgba(${GOLD},${0.34 * a})`;
  ctx.fill();
  ctx.setLineDash([7 * f.k, 4 * f.k]);
  ctx.lineDashOffset = -s.tick * 0.25;
  stroke(ctx, "255,226,60", a, 3.4 * f.k);
  ctx.setLineDash([]);
  const c = rlAt(f, rlBoard(lead.x, lead.y, AR3_RING_H, 0.02));
  const arm = 6 * f.k;
  ctx.beginPath();
  ctx.moveTo(c.x - arm, c.y);
  ctx.lineTo(c.x + arm, c.y);
  ctx.moveTo(c.x, c.y - arm);
  ctx.lineTo(c.x, c.y + arm);
  stroke(ctx, "255,226,60", a, 2.6 * f.k);
}

/** The gold cup, ringed so it is found at once. */
export function rl5Gold(ctx: Ctx, q: { x: number; y: number; r: number }, tick: number): void {
  const beat = 0.5 + 0.5 * Math.sin(tick / 8);
  lightAt(ctx, q.x, q.y, q.r * 2.1, "255,190,70", 0.36 + 0.16 * beat);
  ctx.beginPath();
  ctx.arc(q.x, q.y, q.r * 1.06, 0, Math.PI * 2);
  stroke(ctx, "255,244,190", 0.95, Math.max(1.6, q.r * 0.13));
}

/** The up speed a held Space has charged to (ms held: 1.2 s is the hardest). */
export const rl5Charge = (ms: number) => Math.round(mix(AR2_VMIN, AR5_VMAX, clamp01(ms / 1200)));

/** The marks over the machine for this moment (both views draw them on the same canvas). */
export function drawRinger5Marks(ctx: Ctx, s: Ar3State, f: RlFrame, view: R3View, now: RlFacts): void {
  if (s.ended) return;
  const more = s.balls.length < AR_BALLS && ar3Totals(s).rings < AR4_FULL;
  const t = s.tick - s.phaseTick;
  ctx.save();
  if (s.phase === AR_WAIT && more) lining(ctx, f, s, view, s.balls.length ? ramp(t, 0, 10) : 1);
  // The swipe under the finger (or the charge), then the ball's own power until it lands.
  if (s.phase === AR_FLY) view.power = null;
  const charge = view.charge == null ? null : rl5Charge(performance.now() - view.charge);
  const live = s.phase === AR_WAIT || s.phase === AR_ROLL ? (charge ?? view.power) : null;
  if (live) reachLine(ctx, f, ar5ReachOf(live).y, CYAN, 1);
  const landing = ar5Landing(s);
  if (landing && s.phase === AR_FLY) {
    // Where it comes down: a ring closing on the place as the ball gets there.
    const u = clamp01(t / Math.max(1, landing.tick - s.phaseTick));
    const h = landing.points > 0 ? AR3_RING_H : 0;
    const g = rlAt(f, rlBoard(landing.x, landing.y, h));
    const r = rlPx(f, rlBoard(landing.x, landing.y, h), 0.07);
    shadeAt(ctx, g.x, g.y, r * mix(0.8, 1.7, u), r * mix(0.6, 1.4, u), 0.55 * u, "10,4,20");
    loop(ctx, f, landing.x, landing.y, h, AR_BALL_R * mix(3.4, 1.15, smooth(u)));
    stroke(ctx, landing.gold ? "255,236,150" : "235,245,255", mix(0.25, 1, u), 2.2 * f.k);
  }
  if (s.phase === AR_SHOW) caught(ctx, s, f, now, t);
  ctx.restore();
}

/** The catch: light and rings out of the cup it dropped in, and what it paid going up off it. */
function caught(ctx: Ctx, s: Ar3State, f: RlFrame, now: RlFacts, t: number): void {
  const b = s.balls.at(-1)!;
  const big = isBig(s, b.points);
  const gold = b.points === arBoardPoints(s.rev, AR3_CALLED_POINTS);
  const q = now.cup >= 0 ? ar3Cups(s.r3, s.tick)[now.cup]! : null;
  const p = q ? rlCup(f, s, q.x / 256, q.y / 256) : { ...rlAt(f, rlBoard(b.x, b.y, 6)), r: rlPx(f, rlBoard(b.x, b.y, 6), 0.13) };
  const few = arcadeReducedEffects();
  if (b.points > 0 && t < 26) {
    const rgb = gold ? "255,214,110" : big ? "120,255,205" : "255,255,255";
    if (!few) lightAt(ctx, p.x, p.y, p.r * (big ? 4.6 : 3), rgb, (big ? 0.85 : 0.55) * (1 - t / 26) ** 2);
    for (const wait of big ? [0, 5, 10] : [0]) {
      const k = clamp01((t - wait) / 16);
      if (k > 0 && k < 1) lightRing(ctx, p.x, p.y, p.r * (1 + (big ? 2.6 : 1.3) * (1 - (1 - k) ** 2)), rgb, 0.95 * (1 - k), 1.8 * f.k);
    }
    // sparks out of a gold cup or a pocket, down under their own weight
    if (big && !few) {
      ctx.fillStyle = `rgba(${rgb},${1 - t / 26})`;
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * Math.PI * 2 + (i % 3) * 0.2;
        const go = p.r * (1 + (0.16 + (i % 4) * 0.045) * t);
        ctx.beginPath();
        ctx.arc(p.x + Math.cos(a) * go, p.y + Math.sin(a) * go + 0.03 * t * t * f.k, 2.4 * f.k * (1 - t / 30), 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  // what it paid
  const k = clamp01(t / 8);
  const out = 1 - ramp(t, AR5_HOLD_TICKS - 2, AR5_HOLD_TICKS + 12);
  if (out <= 0) return;
  const px = (big ? 40 : 28) * Math.min(1.25, f.k) * (k < 1 ? mix(0.4, 1.18, k) : mix(1.18, 1, clamp01((t - 8) / 6)));
  const y = Math.max(px, p.y - p.r - px * 0.35 - 10 * smooth(t / 30));
  ctx.globalAlpha = out * clamp01(t / 3);
  ctx.font = `900 ${px.toFixed(1)}px ${ARCADE_FX_DISPLAY_FONT}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.lineJoin = "round";
  ctx.lineWidth = px * 0.24;
  ctx.strokeStyle = "#2a0512";
  const label = b.points > 0 ? `+${b.points}` : "0";
  const x = Math.max(px, Math.min(f.w - px, p.x));
  ctx.strokeText(label, x, y);
  ctx.fillStyle = gold ? "#ffd34d" : big ? "#7dffd0" : "#ffffff";
  ctx.fillText(label, x, y);
  ctx.globalAlpha = 1;
}

/** A touch near the ball's place: whether the lane takes it (anywhere from the ball's foot up to the lip). */
export function rl5Takes(size: Size, three: boolean, y: number): boolean {
  const f = rl5Aim(size, three);
  return y > rlAt(f, rlLane(0, AR_RAMP_Y)).y - 30 && y <= size.height;
}
/** The ball's place under the still camera, for the check and the clips. */
export const rl5Ball = (size: Size, three: boolean, x: number, y = 0) => rlBall(rl5Aim(size, three), x, y);
