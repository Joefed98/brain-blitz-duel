/**
 * Grappler's race as it is played (swingRev 24; display only): the signed jungle and the signed Captain (swing21Parts.renderer.ts,
 * captain2d), seen from further out. 820 of the forest's units lie across the screen and everything from the leaves to the river is
 * always on it, so the view never moves up or down: the three heights and the next four or five holds can be read at once, and he
 * still stands 66 px tall on a 390 px phone.
 *
 * It reads the state and writes to nothing. What the thumb will use next is lit pale blue; gold is where the game gives the most:
 * the end of a branch, the face of a trunk, the part of a wheel's circle that throws him on.
 */
import { arcadeReducedEffects } from "@/lib/fx/lowEnd";
import { actionGlow, actionHash, clamp01, mix } from "./actionArt";
import { disc, kept, lin, path, rgba, rr, type Ctx, type Pt } from "./actionFlat.renderer";
import { actionFoot, sceneBottom } from "./actionFoot.renderer";
import { reducedMotion } from "./art.renderer";
import type { CaptainDrawing } from "./captain2d.renderer";
import { climb } from "./captain2d/climb.data";
import { coil } from "./captain2d/coil.data";
import { crouch } from "./captain2d/crouch.data";
import { dangle } from "./captain2d/dangle.data";
import { hang } from "./captain2d/hang.data";
import { ready } from "./captain2d/ready.data";
import { run } from "./captain2d/run.data";
import { soar } from "./captain2d/soar.data";
import { swing } from "./captain2d/swing.data";
import { wall } from "./captain2d/wall.data";
import { courseGhostsNow, drawGhostFigure, nearestCourseGhosts, RIVAL_ALPHA } from "./courseGhosts.renderer";
import type { CanvasSize } from "./engine";
import { GR_FP, GR_LOW, GR_SLIDE, GR_TOP, GR_WATER, GR_WHEEL, grCourse, type GrRing } from "./grapplerCourse";
import { grThumb } from "./grapplerRace.live";
import { GR_AIR, GR_HELD, GR_MOVE, GR_PLANT, GR_RAD, GR_ROPE, GR_RUN, grAlong, grGold, grMeeting, grPumpAt, grRingX, grShare, grSpeed, grTarget, type GrState } from "./grapplerRace";
import { GR_LIT, grArc, grBank, grBehind, grBranch, grGate, grKick, grLog, grRing, grSparks, grStem, grWheel } from "./grapplerRaceParts.renderer";
import { noteHud } from "./hudPlacement";
import { swDraw, swHand, swLean, swLeaves, type SwPose } from "./swing21Look.renderer";
import { SW_RIVER, SW_W, swCanopy, swDeck, swFar, swFlag, swNear, swPtero, swRail, swReeds, swRiver, swSplash, swStrut, swTrail, swTree, swVine, swWay } from "./swing21Parts.renderer";

const FP = GR_FP;
/** Units across the view, and up it from over the leaves to under the river: all of it always shows. */
const ACROSS = GR_MOVE.view / FP, SPAN = 1290, SKY = 60;
/** How tall he stands (units), and the place of the flag's deck past the line. */
export const GR_TALL = 140;
export const GR_DECK = { x0: 26, x1: 214, y: 742 } as const;

/* ---------------------------------------------------------------- the view */

export interface GrFrame {
  /** Design px to a unit. */
  u: number;
  /** The view's left edge (units). */
  cam: number;
  /** Where the forest's own top lies, the river, the canvas's foot and the picture's (design px). */
  oy: number;
  ry: number;
  C: number;
  H: number;
  /** The height the signed jungle is measured in. */
  V: number;
}
export const grX = (f: GrFrame, x: number): number => (x / FP - f.cam) * f.u;
export const grY = (f: GrFrame, y: number): number => f.oy + (y / FP) * f.u;
export function grFrame(c: Ctx, size: CanvasSize, cam: number): GrFrame & { k: number } {
  const k = size.width / SW_W, C = size.height / k;
  const u = Math.min(SW_W / ACROSS, C / SPAN), spare = C - SPAN * u;
  // A wider view (a short screen) gives him a share of it behind, so he keeps his place.
  const wide = SW_W / u - ACROSS, oy = SKY * u + spare * 0.62, ry = oy + GR_WATER * u;
  return { k, u, cam: cam - wide * 0.26, oy, ry, C, H: sceneBottom(c, size.width, size.height) / k, V: ry / SW_RIVER };
}
export function grStage(c: Ctx, size: CanvasSize, cam: number, paint: (g: Ctx, f: GrFrame) => void): void {
  const f = grFrame(c, size, cam);
  const at = (g: Ctx) => {
    g.save();
    g.scale(f.k, f.k);
    g.beginPath();
    g.rect(0, 0, SW_W, f.H);
    g.clip();
    paint(g, f);
    g.restore();
  };
  at(c);
  actionFoot(c, size.width, size.height, at);
}

/* ---------------------------------------------------------------- what happened since the last frame */

type Kind = "catch" | "loose" | "pull" | "kick" | "leap" | "over" | "fling" | "fall" | "knock" | "bird" | "land" | "slip";
interface GrEvent {
  kind: Kind;
  t: number;
  x: number;
  y: number;
  /** The ring, or how strong it was. */
  n: number;
}
export interface GrMemory {
  prev: GrState;
  events: GrEvent[];
  path: { x: number; y: number; t: number; v: number }[];
  /** How he is turned, the pose he is in and since when, his stride. */
  turn: number;
  pose: CaptainDrawing;
  stride: number;
  spin: number;
}
const memories = new WeakMap<object, GrMemory>();
const wrap = (a: number): number => a - Math.PI * 2 * Math.round(a / (Math.PI * 2));
export function grMemory(c: object, s: GrState): GrMemory {
  let m = memories.get(c);
  if (!m || m.prev.seed !== s.seed || m.prev.level !== s.level || s.tick < m.prev.tick || s.tick > m.prev.tick + 30) {
    const at = poseOf(s);
    memories.set(c, (m = { prev: s, events: [], path: [], turn: at.turn, pose: at.d, stride: 0, spin: 0 }));
  }
  const p = m.prev;
  if (s.tick !== p.tick) {
    const say = (kind: Kind, n = 0, x = s.x, y = s.y) => m!.events.push({ kind, t: s.tick, x, y, n });
    if (p.mode === GR_ROPE && s.ring !== p.ring) say("loose", p.ring, p.x, p.y);
    if (s.catches > p.catches) say("catch", s.ring, s.ax, s.ay);
    if (s.pulls > p.pulls) say("pull", grPumpAt(s.th) / 320);
    if (s.kicks > p.kicks) say("kick", 1, p.x + GR_MOVE.bark, p.y);
    if (s.leaps > p.leaps) say("leap", 1, p.x, p.y + GR_MOVE.foot);
    if (s.overs > p.overs) say("over", s.turns, s.ax, s.ay);
    if (s.flings > p.flings) say("fling", s.flung);
    if (s.falls > p.falls) {
      // In the water on the near side of the bank he climbs out on, also when he met that bank's face.
      const bank = grCourse(s.seed, s.level).plats[s.on];
      say("fall", 0, bank ? Math.min(p.x + p.vx, bank.x0 - 24 * FP) : p.x + p.vx, GR_WATER * FP);
    }
    if (s.knocks > p.knocks) say("knock");
    if (s.birds > p.birds) say("bird");
    if (s.slips > p.slips) say("slip");
    if (s.lands > p.lands) say("land", s.mode === GR_PLANT ? 1 : 0, s.mode === GR_PLANT ? s.x + GR_MOVE.bark : s.x, s.mode === GR_PLANT ? s.y : s.y + GR_MOVE.foot);
    m.events = m.events.filter((e) => s.tick - e.t < 90).slice(-24);
    const n = Math.min(4, s.tick - p.tick), at = poseOf(s);
    // On the rope he is turned by it; off it he turns into the next pose over a few ticks, never in one.
    m.turn = s.mode === GR_ROPE && p.mode === GR_ROPE && s.ring === p.ring ? m.turn + wrap(at.turn - m.turn) * (1 - 0.35 ** n) : m.turn + wrap(at.turn - m.turn) * (1 - 0.76 ** n);
    m.pose = at.d;
    if (s.mode === GR_RUN) m.stride += (s.vx / FP) * n * 0.0118;
    m.spin += n * (s.mode === GR_ROPE && s.turns ? 0.12 + 0.07 * s.turns : 0.006);
    const last = s.falls > p.falls || s.birds > p.birds;
    m.path = last ? [] : m.path.filter((q) => s.tick - q.t < 30);
    m.prev = s;
  }
  if (m.path[m.path.length - 1]?.t !== s.tick && s.mode !== GR_HELD) m.path.push({ x: s.x, y: s.y, t: s.tick, v: grSpeed(s) / FP });
  return m;
}

/* ---------------------------------------------------------------- the Captain */

/** The middle of his body in each pose, in its own px. */
export const GR_MID_OF = new Map<CaptainDrawing, Pt>([
  [swing, [33, -232]], [dangle, [22, -228]], [climb, [14, -224]], [hang, [30, -214]], [soar, [20, -258]], [coil, [17, -159]], [wall, [15, -200]], [run, [0, -200]], [ready, [0, -200]], [crouch, [0, -140]],
]);
/** Solid things he is about to fly between: he tucks up small. */
function tucking(s: GrState): boolean {
  for (const b of grCourse(s.seed, s.level).solids) if (b.kind !== "log" && b.x1 > s.x - 40 * FP && b.x0 < s.x + 150 * FP && s.y > b.y0 - 200 * FP && s.y < b.y1 + 200 * FP) return true;
  return false;
}
/** Which drawing of him, and how he is turned, for a state in play. */
function poseOf(s: GrState): { d: CaptainDrawing; turn: number } {
  if (s.mode === GR_ROPE) {
    const th = s.th / GR_RAD, pulling = s.pull > 1 && s.len > (s.base * (s.ring >= 0 ? 190 : 190)) / 256 && Math.abs(th) < 0.9 && !s.turns;
    return { d: pulling ? climb : s.turns || (s.om > 0 && th > -0.35) ? swing : dangle, turn: -th };
  }
  if (s.mode === GR_RUN) return { d: run, turn: Math.min(0.1, (s.vx / FP) * 0.008) };
  if (s.mode === GR_PLANT) return { d: wall, turn: -0.18 };
  if (s.mode === GR_HELD) return { d: crouch, turn: 0 };
  if (s.bonk > 14) return { d: coil, turn: -0.5 };
  if (s.flung && !s.down) return { d: soar, turn: swLean(s.vx, s.vy) };
  if (!s.down && grMeeting(s, 15)) return { d: wall, turn: -0.22 };
  if (!s.down && tucking(s)) return { d: coil, turn: 0.25 };
  if (s.down || s.vy < 900) return { d: soar, turn: swLean(s.vx, s.vy * 0.8) };
  return { d: coil, turn: 0.12 };
}
const RUN_MID = -228;
/** His run: one drawn stride and one drawn passing step, legs only, drawing in and out between them as he goes. */
function runner(g: Ctx, x: number, feet: number, tall: number, stride: number, turn: number, moving: number): void {
  const k = tall / 400, t = stride - Math.floor(stride), a = Math.abs(Math.cos(t * Math.PI)), open = a > 0.5;
  const bob = (1 - a) * 9 * moving;
  const light = { dir: [0.8, -0.7] as const, colour: "#EEFFC4", alpha: 0.95, reach: 1.5 };
  g.save();
  g.translate(x, feet);
  g.rotate(turn);
  g.scale(k, k);
  const part = (d: CaptainDrawing, hip: Pt, y0: number, y1: number, sx: number, x0 = -420) => {
    g.save();
    g.beginPath();
    g.rect(x0, y0, 420 - x0, y1 - y0);
    g.clip();
    g.translate(0, RUN_MID + 18 - bob);
    g.scale(sx, 1);
    swDraw(g, { d, hold: hip, x: 0, y: 0, tall: 400, turn: 0 }, { light: { ...light, reach: 9 } });
    g.restore();
  };
  const belt = RUN_MID + 24 - bob;
  if (open) part(run, [0, -216], belt - 2, 40, mix(0.72, 1, (a - 0.5) * 2));
  else part(hang, [25, -190], belt - 2, 40, mix(0.8, 1, 1 - a * 2), -46);
  part(run, [0, -216], -520, belt, 1);
  g.restore();
}
export function grPose(f: GrFrame, s: GrState, m: GrMemory): SwPose {
  const d = m.pose, tall = GR_TALL * f.u, feet = s.mode === GR_RUN || s.mode === GR_HELD;
  const mid = GR_MID_OF.get(d) ?? [0, -200];
  if (feet) return { d, hold: [d === crouch ? 0 : mid[0], 4], x: grX(f, s.x), y: grY(f, s.y + GR_MOVE.foot), tall, turn: m.turn };
  return { d, hold: mid, x: grX(f, s.x), y: grY(f, s.y), tall: d === wall ? tall * 0.94 : tall, turn: m.turn };
}
/** Him, whatever he is doing. */
export function grHim(g: Ctx, f: GrFrame, s: GrState, m: GrMemory, pose: SwPose, alpha = 1): void {
  if (s.mode === GR_RUN && pose.d === run) {
    const was = g.globalAlpha;
    g.globalAlpha = was * alpha;
    runner(g, pose.x, pose.y, pose.tall, reducedMotion() ? 0 : m.stride, pose.turn, clamp01(s.vx / 1200));
    g.globalAlpha = was;
  } else swDraw(g, pose, { alpha });
}
/** His rope: from the ring to his hand, bending a little behind him; brighter as a pull bites. */
export function grRope(g: Ctx, ring: Pt, hand: Pt, sway: number, heat: number): void {
  const dx = hand[0] - ring[0], dy = hand[1] - ring[1], d = Math.hypot(dx, dy) || 1, n: Pt = [-dy / d, dx / d], lag = sway * Math.min(6, d * 0.06);
  const mid = (t: number): Pt => [ring[0] + dx * t + n[0] * lag * Math.sin(Math.PI * t ** 0.9), ring[1] + dy * t + n[1] * lag * Math.sin(Math.PI * t ** 0.9)];
  const pts = [ring, mid(0.28), mid(0.58), mid(0.84), hand, [hand[0] - 2 - sway * 2, hand[1] + 5] as Pt];
  if (heat > 0.02) {
    path(g, pts.slice(0, 5), false);
    g.strokeStyle = rgba("#FFD24A", 0.55 * heat);
    g.lineWidth = 9;
    g.lineCap = "round";
    g.stroke();
  }
  swVine(g, pts, 5, 3.2, 0.66);
  if (heat > 0.02) {
    path(g, pts.slice(0, 5), false);
    g.strokeStyle = rgba("#FFF6C8", 0.9 * heat);
    g.lineWidth = 1.8;
    g.stroke();
  }
}

/* ---------------------------------------------------------------- the course */

export interface GrScene {
  f: GrFrame;
  clock: number;
  /** How far the day has opened as he goes out into it. */
  bright?: number;
  /** Is anything lit for his thumb? */
  call?: boolean;
  /** Painted over the leaves. */
  over?: (g: Ctx) => void;
  behind?: (g: Ctx) => void;
  him: (g: Ctx) => void;
}
/** The leaves over everything, low enough to close the top of the picture on a tall screen. */
function roof(g: Ctx, f: GrFrame, cam: number): void {
  const low = f.oy - SKY * f.u, rows = Math.ceil(Math.max(0, low + 20) / 44);
  if (low > 2) {
    g.fillStyle = "#06231A";
    g.fillRect(0, 0, SW_W, low + 8);
  }
  // The lowest first, so each row's leaves hang over the one under it.
  for (let i = 0; i <= rows; i++) {
    g.save();
    g.translate(0, low - 6 - i * 44);
    swCanopy(g, cam + i * 210);
    g.restore();
  }
  if (low > 2) {
    // Deep shade up in the thick of it, so the eye stays on the course.
    g.fillStyle = lin(g, 0, 0, 0, low + 20, [[0, "rgba(3,20,15,0.78)"], [1, "rgba(3,20,15,0)"]]);
    g.fillRect(0, 0, SW_W, low + 20);
  }
}
export function grScene(g: Ctx, s: GrState, m: GrMemory, o: GrScene): void {
  const { f } = o, { V, ry, u } = f, c = grCourse(s.seed, s.level), low = arcadeReducedEffects(), still = reducedMotion(), clock = still ? 0 : o.clock;
  const cam = f.cam * u, beat = still ? 0.5 : 0.5 + 0.5 * Math.sin(clock * 7), call = o.call !== false && !s.done;
  const X = (x: number) => grX(f, x), Y = (y: number) => grY(f, y), seen = (x0: number, x1: number, pad = 30) => x1 > -pad && x0 < SW_W + pad;
  const top = f.oy - SKY * u;
  swFar(g, cam * 0.12, V, ry);
  swNear(g, cam * 0.5, V, ry);
  // The canopy's own daylight, and the shade by the ground: the quick air and the slow.
  g.fillStyle = lin(g, 0, top, 0, Y(480 * FP), [[0, "rgba(255,246,170,0.34)"], [1, "rgba(255,246,170,0)"]]);
  g.fillRect(0, top, SW_W, Y(480 * FP) - top);
  g.fillStyle = lin(g, 0, Y(760 * FP), 0, ry, [[0, "rgba(4,30,30,0)"], [1, "rgba(4,30,30,0.42)"]]);
  g.fillRect(0, Y(760 * FP), SW_W, ry - Y(760 * FP));
  const end = X(c.finish);
  if (seen(end - 130, end + 200)) swWay(g, end + 28, V, ry, o.bright ?? 0);
  o.behind?.(g);
  // What the course is held up by, behind it.
  const foot = ry + 2;
  for (const q of c.trunks) if (seen(X(q.x), X(q.x) + 40)) grBehind(g, X(q.x) + 17, 24, top, foot);
  for (const p of c.plats) if (!p.floor && seen(X(p.x0) - 40, X(p.x0) + 20)) grBehind(g, X(p.x0) + 2, 26, top, foot);
  for (const q of c.rings) if (q.kind === GR_WHEEL && seen(X(q.x), X(q.x), 60)) grBehind(g, X(q.x), 16, top, foot);
  for (const b of c.solids) if (b.kind === "root" && seen(X(b.x0), X(b.x1))) grBehind(g, X((b.x0 + b.x1) / 2), 12, Y(b.y1) - 4, foot);
  swRiver(g, cam, ry, f.H);
  if (!low)
    for (let i = 0; i < 12; i++) {
      // Fireflies.
      const x = ((((actionHash(i, 3) * 560 - cam * 0.7 + 9 * Math.sin(clock * 0.7 + i)) % 560) + 560) % 560) - 60, y = mix(top + 90, ry - 20, actionHash(i, 4)) + 6 * Math.sin(clock * 0.9 + i * 2);
      if (x > end - 60) continue;
      const a = 0.7 + 0.3 * Math.sin(clock * 2.2 + i * 1.7);
      actionGlow(g, x, y, 10, "#D8FF7A", 0.55 * a);
      disc(g, x, y, 0.9 + 0.7 * actionHash(i, 5), `rgba(244,255,200,${a})`);
    }
  for (const p of c.plats) if (p.floor && seen(X(p.x0), X(p.x1))) grBank(g, X(p.x0), X(p.x1), Y(p.y), ry, f.H, p.i * 13 + 5);
  for (const b of c.solids) {
    if (!seen(X(b.x0), X(b.x1))) continue;
    if (b.kind === "log") grLog(g, X(b.x0), X(b.x1), Y(b.y0), Y(b.y1));
    else grGate(g, X(b.x0), X(b.x1), Y(b.y0), Y(b.y1), b.kind === "hang", top + 40, b.i);
  }
  for (const q of c.trunks) {
    if (!seen(X(q.x), X(q.x) + 40)) continue;
    const hot = !call ? 0 : s.mode === GR_PLANT && s.trunk === q.i ? 1 : s.mode === GR_AIR && q.x > s.x && q.x - s.x < 400 * FP && grMeeting(s, 20) ? 0.4 + 0.4 * beat : 0;
    grKick(g, X(q.x), Y(q.y0), Y(q.y1), q.i, hot);
  }
  for (const p of c.plats) {
    if (p.floor || !seen(X(p.x0), X(p.x1))) continue;
    const on = call && s.mode === GR_RUN && s.on === p.i && p.x1 - s.x < s.vx * 8;
    if (!p.i) {
      // Where he sets off from.
      swTree(g, X(p.x0) + 84, 40, V, ry);
      swStrut(g, X(p.x0) + 130, X(p.x0) + 96, Y(p.y));
    }
    grBranch(g, X(p.x0), X(p.x1), Y(p.y), p.i, on);
  }
  // The holds: the one a hold catches now is lit.
  const lit = call && (s.mode === GR_AIR || s.mode === GR_RUN) && s.x < c.finish ? grTarget(s, s.x, s.mode === GR_RUN ? s.y - 60 * FP : s.y) : null;
  const wheels: [GrRing, number][] = [];
  for (const q of c.rings) {
    const held = s.mode === GR_ROPE && s.ring === q.i;
    if (!seen(X(q.x - q.amp), X(q.x + q.amp))) continue;
    const x = X(held ? s.ax : grRingX(s, q)), y = Y(q.y);
    if (q.kind === GR_SLIDE) swRail(g, X(q.x - q.amp) - 7, X(q.x + q.amp) + 7, y - 13);
    else grStem(g, x, y - 10, q.i, q.tier === GR_TOP ? Math.max(30, y - top - 30) : q.tier === GR_LOW ? 84 : 120);
    if (q.kind === GR_WHEEL) wheels.push([q, lit === q ? 1 : 0]);
    else grRing(g, x, y, lit === q ? 1 : 0, beat);
  }
  for (const [q, on] of wheels) {
    const held = s.mode === GR_ROPE && s.ring === q.i, x = X(q.x), y = Y(q.y);
    if (held && call) {
      const n = Math.min(3, Math.max(1, s.turns)), r = (s.len / FP) * u;
      grArc(g, x, y, r, n === 1 ? -Math.PI / 2 - 0.9 : GR_MOVE.arc[n]! / GR_RAD, GR_MOVE.arcEnd / GR_RAD, grGold(s) || s.armed ? 1 : 0, s.turns, beat);
    }
    grWheel(g, x, y, held ? s.turns : 0, held ? m.spin : m.prev.tick * 0.006, on, beat);
  }
  if (seen(end - 20, end + 130)) {
    // The line, at any height: a fall of daylight; then the deck and its flag.
    g.fillStyle = lin(g, end - 7, 0, end + 9, 0, [[0, "rgba(255,246,200,0)"], [0.45, "rgba(255,246,200,0.75)"], [1, "rgba(255,246,200,0)"]]);
    g.fillRect(end - 7, top, 16, ry - top);
    const [a, b, y] = [end + GR_DECK.x0 * u, end + GR_DECK.x1 * u, Y(GR_DECK.y * FP)];
    swTree(g, b + 16, 44, V, ry);
    swStrut(g, a + 26, b + 2, y);
    swDeck(g, a, b, y);
    g.save();
    g.translate(a + 22, y);
    g.scale(0.82, 0.82);
    swFlag(g, 0, 0, clock, 1);
    g.restore();
  }
  o.him(g);
  roof(g, f, cam);
  o.over?.(g);
  g.save();
  g.translate(0, 26);
  swReeds(g, cam * 1.25, f.H);
  g.restore();
}

/* ---------------------------------------------------------------- what he stirs up */

/** The way he came, on the screen. */
export const grCame = (f: GrFrame, m: GrMemory): Pt[] => m.path.map((q) => [grX(f, q.x), grY(f, q.y)] as Pt);

/** Into the water at x, never over the banks either side of it. */
export function grWet(g: Ctx, f: GrFrame, s: GrState, x: number, paint: () => void): void {
  let a = -60, b = SW_W + 60, top = f.ry;
  for (const p of grCourse(s.seed, s.level).plats) {
    if (!p.floor) continue;
    const [x0, x1] = [grX(f, p.x0), grX(f, p.x1)];
    top = Math.min(top, grY(f, p.y));
    if (x1 < x + 4) a = Math.max(a, x1 - 4);
    else if (x0 > x - 4) b = Math.min(b, x0 + 4);
  }
  g.save();
  g.beginPath();
  g.rect(-60, -60, SW_W + 120, top + 60);
  g.rect(a, top - 1, b - a, f.H);
  g.clip();
  paint();
  g.restore();
}
function stirred(g: Ctx, f: GrFrame, s: GrState, m: GrMemory): void {
  const still = reducedMotion(), low = arcadeReducedEffects(), c = grCourse(s.seed, s.level);
  for (const e of m.events) {
    const age = s.tick - e.t, x = grX(f, e.x), y = grY(f, e.y), q = still ? 0.4 : age / 22;
    if (e.kind === "fall") grWet(g, f, s, x, () => swSplash(g, x, f.ry, still ? 0.25 : age / 60, 30));
    else if (e.kind === "loose" && age < 13 && !still) {
      // The rope he let go of springs back up to its ring.
      const r = c.rings[e.n]!, k = 1 - age / 13, ring: Pt = [grX(f, r.kind === GR_SLIDE ? grRingX(s, r) : r.x), grY(f, r.y)];
      if (Math.abs(ring[0] - x) < 200) swVine(g, [ring, [mix(ring[0], x, k * 0.5) - 6 * (1 - k), mix(ring[1], y, k * 0.5)], [mix(ring[0], x, k), mix(ring[1], y, k) - 8]], 5, 2.6, 0.56);
    } else if (e.kind === "catch" && age < 16 && !still) disc(g, x, y, 12 + age * 1.5, null, rgba("#FFF6C8", 0.9 * (1 - age / 16)), 3 * (1 - age / 16) + 0.5);
    else if (e.kind === "over" && age < 24 && !still) {
      disc(g, x, y, 24 + age * 3.2, null, rgba("#FFD24A", 0.95 * (1 - age / 24)), 5 * (1 - age / 24) + 0.5);
      if (!low) grSparks(g, x, y, age / 24, 10, 74, e.t % 50);
    } else if (e.kind === "fling" && age < 26 && !still) {
      disc(g, x, y, 14 + age * 3.4, null, rgba("#FFF6C8", 0.9 * (1 - age / 26)), 5 * (1 - age / 26) + 0.5);
      if (!low) grSparks(g, x, y, age / 26, 14, 88, e.t % 50);
    } else if ((e.kind === "kick" || e.kind === "leap") && age < 22) {
      for (let i = 0; i < 8; i++) disc(g, x + (e.kind === "kick" ? -4 - 16 * q : (i - 4) * (3 + 5 * q) - 8 * q), y + (e.kind === "kick" ? (i - 4) * (3 + 5 * q) : -2 - 7 * q * actionHash(i, 9)), 2 + 3.4 * q, `rgba(255,226,160,${(0.6 * (1 - q)).toFixed(3)})`);
      if (!low && !still) grSparks(g, x, y, q, 7, 40, e.t % 50);
    } else if ((e.kind === "land" || e.kind === "slip") && age < 20 && !e.n) for (let i = 0; i < 7; i++) disc(g, x + (i - 3) * (3 + 6 * q), y - 2 - 6 * q * actionHash(i, 9), 1.6 + 2.6 * q, `rgba(233,214,170,${Math.max(0, 0.5 * (1 - q)).toFixed(3)})`);
    else if ((e.kind === "knock" || e.kind === "bird") && age < 34) {
      const k = still ? 0.35 : age / 34;
      actionGlow(g, x, y, 34, "#FFE9A8", 0.7 * (1 - k));
      swLeaves(g, x, y, k, e.kind === "bird" ? 12 : 8, 40);
    }
  }
}
/** The pterodactyl: its beak at the edge of the reach that catches him; before it is in the view, its shadow at the left. */
export function grBird(g: Ctx, f: GrFrame, s: GrState, clock: number, away = 0): void {
  if (!s.bird) return;
  const x = grX(f, s.bx + 62 * FP), y = grY(f, s.by), beat = reducedMotion() ? 0 : clock * 1.7;
  const gone = s.rest > 0 ? clamp01((200 - s.rest) / 60) : away;
  if (x > -6) swPtero(g, x - gone * 200, y - gone * 120, 118, beat, gone > 0.05);
  else if (!gone) {
    const near = clamp01(1 + x / 220);
    if (near <= 0) return;
    const r = 46 + 50 * near, shade = g.createRadialGradient(-8, y, 4, -8, y, r);
    shade.addColorStop(0, `rgba(3,19,15,${(0.85 * near).toFixed(3)})`);
    shade.addColorStop(1, "rgba(3,19,15,0)");
    g.fillStyle = shade;
    g.fillRect(0, y - r, r, r * 2);
    disc(g, 4, y, 3 + 4 * near, `rgba(255,224,60,${(0.85 * near).toFixed(3)})`, "#0A2014", 1.4, 0.7);
  }
}

/* ---------------------------------------------------------------- play */

/** Where he would fly if he let go this moment: a short run of dots, enough to read the angle and no more. */
function flight(g: Ctx, f: GrFrame, s: GrState): void {
  const v = grAlong(s) / FP, th = s.th / GR_RAD, vx = v * Math.cos(th);
  if (vx < 2 || s.turns || (Math.abs(th) > 1.6)) return;
  let vy = -v * Math.sin(th), x = s.x / FP, y = s.y / FP;
  for (let i = 1; i <= 30; i++) {
    vy += GR_MOVE.g / FP;
    x += vx;
    y += vy;
    if (i % 4 === 2) disc(g, (x - f.cam) * f.u, f.oy + y * f.u, 2.3 - i * 0.03, `rgba(255,255,255,${(0.95 - i * 0.024).toFixed(3)})`, "rgba(6,35,26,0.5)", 0.8);
  }
}
/** Streaks of wind as he goes past a quick pace. */
function wind(g: Ctx, f: GrFrame, s: GrState, fast: number): void {
  if (fast < 0.35 || reducedMotion() || arcadeReducedEffects()) return;
  g.lineCap = "round";
  for (let i = 0; i < 9; i++) {
    const w = 460, x = ((((actionHash(i, 51) * w - f.cam * f.u * (1.5 + 0.5 * actionHash(i, 52))) % w) + w) % w) - 30, y = grY(f, s.y) + (actionHash(i, 53) - 0.5) * 210, L = 18 + 44 * fast;
    g.strokeStyle = `rgba(236,255,224,${((fast - 0.3) * 0.5 * (0.4 + 0.6 * actionHash(i, 54))).toFixed(3)})`;
    g.lineWidth = 1.3;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x - L, y);
    g.stroke();
  }
}
/** How far the thumb has pulled, beside it: a track with a stop at each end. */
function thumb(g: Ctx, size: CanvasSize, f: GrFrame, s: GrState): void {
  const t = grThumb();
  if (!t) return;
  const k = SW_W / size.width, side = t.x * k > SW_W / 2 ? -1 : 1, x = Math.max(20, Math.min(SW_W - 20, t.x * k + side * 46)), y = Math.max(40, Math.min(f.C - 64, t.y * k - 10));
  kept(g, "gr:thumb", x, y, [-14, -14, 28, 68], (c) => {
    rr(c, -9, -9, 18, 56, 9, "rgba(6,20,20,0.5)", "rgba(216,255,240,0.55)", 1.4);
    path(c, [[-3.4, 36], [0, 40], [3.4, 36]], false);
    c.strokeStyle = "rgba(216,255,240,0.8)";
    c.lineWidth = 1.8;
    c.stroke();
  });
  const full = s.mode === GR_ROPE && t.pull > 0.9;
  disc(g, x, y + 38 * clamp01(t.pull), 6.6, full ? "#FFD24A" : GR_LIT, "#06231A", 1.4);
}

/** The rope a ranked race's ghost swings on, in its colour: to the ring it holds, while that is near enough to be held. */
function rivalRope(g: Ctx, f: GrFrame, s: GrState, ring: number, x: number, y: number, colour: string): void {
  const q = grCourse(s.seed, s.level).rings[ring];
  if (!q) return;
  const rx = grX(f, grRingX(s, q)), ry = grY(f, q.y);
  if (Math.hypot(rx - x, ry - y) > 260) return;
  g.save();
  g.globalAlpha = RIVAL_ALPHA;
  g.strokeStyle = colour;
  g.lineWidth = 3;
  g.setLineDash([7, 5]);
  g.beginPath();
  g.moveTo(rx, ry);
  g.lineTo(x, y);
  g.stroke();
  g.restore();
}

export function drawGrPlay(c: Ctx, s: GrState, size: CanvasSize): void {
  const m = grMemory(c, s), clock = s.tick / 60, still = reducedMotion();
  // For the framed desktop screen's side board.
  noteHud({ label: "Course", value: `${grShare(s)}%`, desk: true });
  noteHud({ label: "Falls", value: String(s.falls), desk: true });
  let frame: GrFrame | null = null;
  grStage(c, size, s.camX / FP, (g, f) => {
    frame ??= f;
    const pose = grPose(f, s, m), fast = clamp01((grSpeed(s) / FP - 7) / 15);
    grScene(g, s, m, {
      f,
      clock,
      him: (q) => {
        wind(q, f, s, fast);
        stirred(q, f, s, m);
        grBird(q, f, s, clock);
        for (const e of nearestCourseGhosts(courseGhostsNow(), s.x, s.y)) {
          const [x, y] = [grX(f, e.gx), grY(f, e.gy)];
          if (e.rival && e.held) rivalRope(q, f, s, e.held - 1, x, y, e.colour);
          drawGhostFigure(q, e, { x: x - 34, y: y - 36, w: 68, h: 72 }, (g2) => swDraw(g2 as Ctx, { d: soar, hold: GR_MID_OF.get(soar)!, x, y, tall: GR_TALL * f.u, turn: 0.2 }, { plain: true }), SW_W);
        }
        if (!still) swTrail(q, grCame(f, m), s.flung ? 9 : 6, s.flung ? 1 : fast * 0.95);
        if (s.mode === GR_ROPE) {
          flight(q, f, s);
          const bite = m.events.reduce((a, e) => (e.kind === "pull" && s.tick - e.t < 16 ? Math.max(a, e.n * (1 - (s.tick - e.t) / 16)) : a), 0);
          grRope(q, [grX(f, s.ax), grY(f, s.ay)], swHand(pose), Math.max(-1, Math.min(1, s.om / 160000)), bite);
        } else if (s.mode === GR_AIR && s.reach) {
          // His hand is out: a loop of rope turning, ready for the next ring.
          const [hx, hy] = swHand(pose), a = still ? 0 : clock * 16;
          g.save();
          q.strokeStyle = "#C6F57C";
          q.lineWidth = 1.8;
          q.beginPath();
          q.ellipse(hx + 5, hy - 5, 7, 3.6 + 1.6 * Math.sin(a), a * 0.2, 0, Math.PI * 2);
          q.stroke();
          g.restore();
        }
        actionGlow(q, pose.x, s.mode === GR_RUN || s.mode === GR_HELD ? pose.y - 30 : pose.y, 36, "#FFE7A0", 0.4);
        const wet = s.mode === GR_HELD && !still;
        grHim(q, f, s, m, pose, wet && Math.floor(s.tick / 5) % 2 === 1 ? 0.45 : 1);
        if (wet && !arcadeReducedEffects()) for (let i = 0; i < 5; i++) {
          const t = ((s.tick * 0.05 + actionHash(i, 71)) % 1 + 1) % 1;
          disc(q, pose.x + (actionHash(i, 72) - 0.5) * 34, pose.y - 36 + 34 * t * t, 1.5, `rgba(214,255,246,${(0.9 * (1 - t)).toFixed(3)})`);
        }
      },
    });
  });
  if (frame) {
    c.save();
    c.scale(size.width / SW_W, size.width / SW_W);
    thumb(c, size, frame, s);
    c.restore();
  }
}
