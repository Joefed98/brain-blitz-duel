/**
 * Grappler's look (swingRev 21, the December 2026 looks build; display only; docs/design/signed-dec-2026/swing/look): side on
 * through the jungle, the sim's own camera, the layers behind running slower than the course and the reeds in front faster.
 *
 * The picture is 390 design px across the sim's 480. Every ring, rock, trunk, platform and the river stand at the sim's
 * place and size, and the Captain is fitted to the round body the sim moves (his cape alone flies past it), so what is seen
 * is what hits. Nothing is written on the play screen: the race strip in the header carries the course.
 */
import { arcadeReducedEffects } from "@/lib/fx/lowEnd";
import { actionGlow, actionHash, clamp01, mix } from "./actionArt";
import { drawActionCaptain } from "./actionCaptain.renderer";
import { disc, type Ctx, type Pt } from "./actionFlat.renderer";
import { actionFoot, sceneBottom } from "./actionFoot.renderer";
import { reducedMotion } from "./art.renderer";
import type { CaptainDrawing } from "./captain2d.renderer";
import { coil } from "./captain2d/coil.data";
import { dangle } from "./captain2d/dangle.data";
import { ready } from "./captain2d/ready.data";
import { run } from "./captain2d/run.data";
import { soar } from "./captain2d/soar.data";
import { swing } from "./captain2d/swing.data";
import { courseGhostsNow, drawGhostFigure, nearestCourseGhosts } from "./courseGhosts.renderer";
import type { CanvasSize } from "./engine";
import {
  SW_RIVER, SW_W, swCanopy, swDeck, swFar, swFlag, swHung, swLeaf, swLog, swNear, swPtero, swRail, swReeds, swRing, swRiver, swRock, swRoof, swSplash, swStrut, swTrail, swTree, swVine, swWay,
} from "./swing21Parts.renderer";
import { raceRingAt, raceTarget, SR, type SwingRaceState } from "./swingRace";
import { ANG_PER_RAD } from "./trig";

const FP = 256;
/** Design px to one of the sim's, across. */
export const SW_X = SW_W / SR.viewW;

/* ---------------------------------------------------------------- the camera */

export interface SwFrame {
  /** Canvas px to a design px. */
  k: number;
  /** The picture's height in design px with the scenery under the canvas, and the canvas's own. */
  H: number;
  C: number;
  /** The view's left edge (the sim's px). */
  cam: number;
  /** The river, and the height the signed picture is measured in. */
  ry: number;
  V: number;
}
export const swX = (f: SwFrame, x: number): number => (x / FP - f.cam) * SW_X;
export const swY = (f: SwFrame, y: number): number => ((y / FP) * f.C) / SR.worldH;
/** His body's radius on the screen (design px): the sim's circle at the smaller of the two scales, and a px and a half. */
export const swBody = (f: SwFrame): number => ((SR.body / FP) * (SW_X + f.C / SR.worldH)) / 2 + 1.1;

/** Paints on the play canvas and on the scenery under it, from one camera. */
export function swStage(c: Ctx, size: CanvasSize, cam: number, paint: (g: Ctx, f: SwFrame) => void): void {
  const k = size.width / SW_W;
  const C = size.height / k;
  const ry = (SR.river * C) / SR.worldH;
  const f: SwFrame = { k, C, H: sceneBottom(c, size.width, size.height) / k, cam, ry, V: ry / SW_RIVER };
  const at = (g: Ctx) => {
    g.save();
    g.scale(k, k);
    g.beginPath();
    g.rect(0, 0, SW_W, f.H);
    g.clip();
    paint(g, f);
    g.restore();
  };
  at(c);
  actionFoot(c, size.width, size.height, at);
}

/* ---------------------------------------------------------------- the Captain */

/** The circle round each pose in its own px, cape and all: its middle and its reach. */
const ROUND = new Map<CaptainDrawing, readonly [number, number, number]>([
  [swing, [9, -201, 243]],
  [dangle, [15, -226, 240]],
  [soar, [27, -260, 246]],
  [coil, [-15, -172, 209]],
  [ready, [2, -140, 182]],
  [run, [-48, -215, 206]],
]);
export interface SwPose {
  d: CaptainDrawing;
  /** The point of the drawing at (x, y), in its own px. */
  hold: readonly [number, number];
  x: number;
  y: number;
  /** How tall he would stand (design px). */
  tall: number;
  turn: number;
  flip?: boolean;
}
/** About the middle of his body, filling a circle of `r`. */
export function swRound(d: CaptainDrawing, x: number, y: number, r: number, turn: number, flip = false): SwPose {
  const [cx, cy, reach] = ROUND.get(d) ?? [d.at.hip?.[0] ?? 0, -200, 235];
  return { d, hold: [cx, cy], x, y, tall: (400 * r) / reach, turn, flip };
}
/** Where a place on him lies on the screen. */
export function swHand(p: SwPose): Pt {
  const h = p.d.at.handL ?? [0, -400];
  const k = p.tall / 400;
  const x = (h[0]! - p.hold[0]) * k * (p.flip ? -1 : 1);
  const y = (h[1]! - p.hold[1]) * k;
  return [p.x + x * Math.cos(p.turn) - y * Math.sin(p.turn), p.y + x * Math.sin(p.turn) + y * Math.cos(p.turn)];
}
export function swDraw(g: Ctx, p: SwPose, o: { alpha?: number; plain?: boolean } = {}): void {
  drawActionCaptain(g, p.d, p.x, p.y, {
    height: p.tall,
    hold: p.hold,
    flip: p.flip ?? false,
    turn: p.turn,
    alpha: o.alpha,
    light: o.plain ? undefined : { dir: [0.8, -0.7], colour: "#EEFFC4", alpha: 0.95, reach: p.tall > 50 ? 1.5 : 1 },
  });
}
/** A flight's lean: fist first along the way he goes, never upside down. */
export const swLean = (vx: number, vy: number): number => Math.max(-0.35, Math.min(1.35, Math.atan2(vy, Math.max(40, Math.abs(vx))) + 0.82));

/** The ring he holds, now. */
export const swHeld = (f: SwFrame, s: SwingRaceState): Pt | null => {
  if (s.rope < 0) return null;
  const a = raceRingAt(s, s.rope, s.tick);
  return [swX(f, a.x), swY(f, a.y)];
};
/** How much of the vine's lean he takes. */
export const LEAN = 0.55;
/** How he is drawn for a state in play. */
export function swPose(f: SwFrame, s: SwingRaceState): SwPose {
  const still = reducedMotion();
  const x = swX(f, s.x);
  const y = swY(f, s.y);
  const r = swBody(f);
  const ring = swHeld(f, s);
  if (ring) {
    // Half way between the vine's lean and hanging straight, as a weight on a rope does; his legs thrown forward as he swings on, trailing as he swings back.
    const turn = LEAN * Math.atan2(ring[0] - x, y - ring[1]);
    return s.om > 0 ? swRound(swing, x, y, r, turn) : swRound(dangle, x, y, r, turn);
  }
  if ((s.ledgeOn ?? -1) >= 0) {
    const mid = s.ledges![s.ledgeOn!]!.x;
    const feet = y + ((SR.body / FP) * f.C) / SR.worldH;
    if (s.x !== mid && !still) return { d: run, hold: [-48, -8], x, y: feet, tall: (400 * r) / 206, turn: 0, flip: mid < s.x };
    return { d: ready, hold: [2, 4], x, y: feet, tall: (400 * r) / 182, turn: 0 };
  }
  return swRound(soar, x, y, r, swLean(s.vx, s.vy), s.vx < -200);
}
/** His vine: from the ring to his hand, bending behind him as he goes, and its loose end. */
export function swRope(g: Ctx, ring: Pt, hand: Pt, sway: number, tail = 5): void {
  const dx = hand[0] - ring[0];
  const dy = hand[1] - ring[1];
  const d = Math.hypot(dx, dy) || 1;
  const n: Pt = [-dy / d, dx / d];
  const lag = sway * Math.min(9, d * 0.09);
  const mid = (t: number): Pt => [ring[0] + dx * t + n[0] * lag * Math.sin(Math.PI * t ** 0.9), ring[1] + dy * t + n[1] * lag * Math.sin(Math.PI * t ** 0.9)];
  swVine(g, [ring, mid(0.28), mid(0.58), mid(0.84), hand, [hand[0] - 2 - sway * 2, hand[1] + tail]], 5, 2.8, 0.66);
}

/* ---------------------------------------------------------------- the course */

/** How the picture differs from play in a finish. */
export interface SwScene {
  f: SwFrame;
  clock: number;
  /** How far the day has opened as he goes out into it. */
  bright?: number;
  /** The rings that answer him: only while he can still take one. */
  call?: number;
  /** Between the way out and the course. */
  behind?: (g: Ctx) => void;
  /** Behind the leaves of the canopy, in front of the course: him and all he does. */
  him: (g: Ctx) => void;
  over?: (g: Ctx) => void;
}
export const swLast = (s: SwingRaceState) => s.ledges![s.ledges!.length - 1]!;

export function swScene(g: Ctx, s: SwingRaceState, o: SwScene): void {
  const { f } = o;
  const { V, ry } = f;
  const cam = f.cam * SW_X;
  const low = arcadeReducedEffects();
  const still = reducedMotion();
  const clock = still ? 0 : o.clock;
  const seen = (x0: number, x1: number) => x1 > -4 && x0 < SW_W + 4;
  swFar(g, cam * 0.12, V, ry);
  swNear(g, cam * 0.5, V, ry);
  // The way out stands behind the last platform.
  const last = swLast(s);
  const end = swX(f, last.x - last.half);
  if (seen(end - 130, end + 160)) swWay(g, end + 48, V, ry, o.bright ?? 0);
  o.behind?.(g);
  const ledges = s.ledges ?? [];
  ledges.forEach((l, i) => {
    const a = swX(f, l.x - l.half);
    const b = swX(f, l.x + l.half);
    if (!seen(a - 60, b + 90)) return;
    if (i === ledges.length - 1) {
      swTree(g, b + 21, 58, V, ry);
      swStrut(g, a + 40, b + 2, swY(f, l.top));
    } else if (i === 0) {
      swTree(g, a - 8, 62, V, ry);
      swStrut(g, b - 14, a + 18, swY(f, l.top));
    } else {
      swTree(g, (a + b) / 2, 30, V, ry);
      swStrut(g, a + 7, (a + b) / 2 - 8, swY(f, l.top));
      swStrut(g, b - 7, (a + b) / 2 + 8, swY(f, l.top));
    }
  });
  swRiver(g, cam, ry, f.H);
  if (!low)
    for (let i = 0; i < 14; i++) {
      // Fireflies.
      const x = ((((actionHash(i, 3) * 560 - cam * 0.7 + 9 * Math.sin(clock * 0.7 + i)) % 560) + 560) % 560) - 60;
      const y = V * (0.2 + 0.6 * actionHash(i, 4)) + 6 * Math.sin(clock * 0.9 + i * 2);
      if (x > end - 60) continue;
      const a = 0.75 + 0.25 * Math.sin(clock * 2.2 + i * 1.7);
      actionGlow(g, x, y, 14, "#D8FF7A", 0.7 * a);
      disc(g, x, y, 1.2 + actionHash(i, 5), `rgba(244,255,200,${a})`);
    }
  s.race.blocks.forEach((b, i) => {
    const x0 = swX(f, b.x0);
    const x1 = swX(f, b.x1);
    if (!seen(x0, x1)) return;
    if (b.y0 <= 0) swLog(g, x0, x1, swY(f, b.y1), i);
    else swRock(g, x0, x1, swY(f, b.y0), f.H, i);
  });
  // The rails the sliding rings run on, then every vine and its ring where the sim has it this tick.
  for (const sl of s.sliders ?? []) {
    const n = s.sliders!.indexOf(sl);
    if ((s.slideLock ?? 0) & (1 << n)) continue;
    const x0 = swX(f, sl.x - sl.amp);
    const x1 = swX(f, sl.x + sl.amp);
    if (seen(x0, x1)) swRail(g, x0, x1, swY(f, s.anchors[sl.i]!.y));
  }
  const free = o.call !== 0 && !s.ended && s.rope < 0 && !(s.respawn ?? 0);
  const next = free ? raceTarget(s, s.x, s.y, s.tick) : -1;
  const rings: [Pt, number][] = [];
  s.anchors.forEach((_, i) => {
    const a = raceRingAt(s, i, s.tick);
    const x = swX(f, a.x);
    if (!seen(x - 60, x + 60)) return;
    const y = swY(f, a.y);
    swHung(g, x, swRoof(x + cam) - 14, y - 17, i);
    const caught = i === s.rope ? clamp01(1 - (s.tick - s.grabTick) / 14) : 0;
    rings.push([[x, y], i === next ? 1 : caught]);
  });
  for (const [p, call] of rings) swRing(g, p[0], p[1], call);
  ledges.forEach((l, i) => {
    const a = swX(f, l.x - l.half);
    const b = swX(f, l.x + l.half);
    if (!seen(a - 60, b + 90)) return;
    const y = swY(f, l.top);
    swDeck(g, a, b, y);
    if (i === ledges.length - 1) swFlag(g, a + 30, y, clock, 1);
  });
  o.him(g);
  swCanopy(g, cam);
  o.over?.(g);
  swReeds(g, cam * 1.25, f.H);
}

/* ---------------------------------------------------------------- what he stirs up */

interface SwEvent {
  kind: "splash" | "knock" | "snap" | "land" | "loose";
  t: number;
  x: number;
  y: number;
  /** A ring he let go of: the place his hands left the vine. */
  ring?: number;
}
interface Memory {
  prev: SwingRaceState;
  events: SwEvent[];
  path: { x: number; y: number; t: number }[];
}
const memories = new WeakMap<object, Memory>();
/** What happened since the last frame drawn on this canvas, and the way he came. A canvas drawn once has seen nothing. */
export function swMemory(c: object, s: SwingRaceState): Memory {
  let m = memories.get(c);
  if (!m || m.prev.race.finishX !== s.race.finishX || s.tick < m.prev.tick || s.tick > m.prev.tick + 30) memories.set(c, (m = { prev: s, events: [], path: [] }));
  const p = m.prev;
  if (s.tick !== p.tick) {
    if ((s.restarts ?? 0) > (p.restarts ?? 0)) {
      const why = s.race.why;
      m.events.push({ kind: why === 1 ? "splash" : why === 2 ? "knock" : "snap", t: s.tick, x: p.x + p.vx, y: p.y + p.vy });
      m.path = [];
    } else if ((s.ledgeOn ?? -1) >= 0 && (p.ledgeOn ?? -1) < 0) m.events.push({ kind: "land", t: s.tick, x: s.x, y: s.ledges![s.ledgeOn!]!.top });
    if (p.rope >= 0 && s.rope !== p.rope && !(s.respawn ?? 0)) m.events.push({ kind: "loose", t: s.tick, x: p.x, y: p.y, ring: p.rope });
    m.events = m.events.filter((e) => s.tick - e.t < 90);
    m.path = m.path.filter((q) => s.tick - q.t < 26);
    m.prev = s;
  }
  if (m.path[m.path.length - 1]?.t !== s.tick) m.path.push({ x: s.x, y: s.y, t: s.tick });
  return m;
}
/** The way he came, on the screen: remembered, or on a canvas drawn once worked back along the vine he holds. */
export function swCame(f: SwFrame, s: SwingRaceState, m: Memory): Pt[] {
  if (m.path.length > 5) return m.path.map((q) => [swX(f, q.x), swY(f, q.y)] as Pt);
  if (s.rope < 0 || Math.abs(s.om) < 900) return [];
  const a = raceRingAt(s, s.rope, s.tick);
  const th = s.th / 16 / ANG_PER_RAD;
  const back = Math.sign(s.om) * 1.05;
  return Array.from({ length: 9 }, (_, i) => {
    const q = th - back * (1 - i / 8);
    return [swX(f, a.x + s.len * Math.sin(q)), swY(f, a.y + s.len * Math.cos(q))] as Pt;
  });
}
/** Leaves knocked loose at (x, y). `t` 0 to 1. */
export function swLeaves(g: Ctx, x: number, y: number, t: number, n: number, reach: number): void {
  const was = g.globalAlpha;
  g.globalAlpha = was * (1 - t);
  for (let i = 0; i < n; i++) {
    const a = actionHash(i, 21) * Math.PI * 2;
    const r = reach * (0.3 + 0.7 * actionHash(i, 22)) * Math.sqrt(t);
    swLeaf(g, x + Math.cos(a) * r, y + Math.sin(a) * r * 0.8 + 26 * t * t, a + t * 5, 11, 3.6, i % 2 ? ["#1C6A3A", "#2F9446", "#7CCB56"] : ["#2F8E42", "#5BBB4C", "#C8F57E"]);
  }
  g.globalAlpha = was;
}
function events(g: Ctx, f: SwFrame, s: SwingRaceState, m: Memory): void {
  const still = reducedMotion();
  for (const e of m.events) {
    const age = s.tick - e.t;
    const x = swX(f, e.x);
    const y = swY(f, e.y);
    if (e.kind === "splash") swSplash(g, x, f.ry, still ? 0.25 : age / 60, 26);
    else if (e.kind === "loose" && age < 14 && !still) {
      // The vine he let go of springs back up to its ring.
      const a = raceRingAt(s, e.ring!, s.tick);
      const q = 1 - age / 14;
      const ring: Pt = [swX(f, a.x), swY(f, a.y)];
      if (Math.abs(ring[0] - x) < 200) swVine(g, [ring, [mix(ring[0], x, q * 0.5) - 6 * (1 - q), mix(ring[1], y, q * 0.5)], [mix(ring[0], x, q), mix(ring[1], y, q) - 8]], 5, 3.2, 0.72);
    } else if (e.kind === "land" && age < 24) {
      const q = still ? 0.4 : age / 24;
      for (let i = 0; i < 7; i++) disc(g, x + (i - 3) * (3 + 6 * q), y - 2 - 6 * q * actionHash(i, 9), 2 + 3 * q, `rgba(233,214,170,${(0.5 * (1 - q)).toFixed(3)})`);
    } else if ((e.kind === "knock" || e.kind === "snap") && age < 34) {
      const q = still ? 0.35 : age / 34;
      actionGlow(g, x, y, 34, "#FFE9A8", 0.7 * (1 - q));
      swLeaves(g, x, y, q, e.kind === "snap" ? 12 : 8, 40);
    }
  }
}

/** The pterodactyl after him: its beak on the line that catches him; before it is in the view, its shadow on the leaves behind. */
export function swChase(g: Ctx, f: SwFrame, s: SwingRaceState, clock: number, away = 0): void {
  if (!(s.chaseX ?? 0)) return;
  const x = swX(f, s.chaseX! + SR.chaseReach);
  const y = swY(f, s.chaseY ?? s.y);
  const beat = reducedMotion() ? 0 : clock * 1.7;
  if (x > -6) swPtero(g, x - away * 260, y - away * 190 + (away ? 0 : 1.5 * Math.sin(beat * 6.3)), 168, beat, away > 0.05);
  else if (!away) {
    const near = clamp01(1 + x / 230);
    if (near <= 0) return;
    const r = 60 + 60 * near;
    const shade = g.createRadialGradient(-10, y, 4, -10, y, r);
    shade.addColorStop(0, `rgba(3,19,15,${(0.85 * near).toFixed(3)})`);
    shade.addColorStop(1, "rgba(3,19,15,0)");
    g.fillStyle = shade;
    g.fillRect(0, y - r, r, r * 2);
    disc(g, 4, y, 3 + 5 * near, `rgba(255,224,60,${(0.85 * near).toFixed(3)})`, "#0A2014", 1.4, 0.7);
  }
}

/* ---------------------------------------------------------------- play */

export function swPlay(c: Ctx, s: SwingRaceState, size: CanvasSize): void {
  const m = swMemory(c, s);
  const clock = s.tick / 60;
  swStage(c, size, s.camX / FP, (g, f) => {
    const pose = swPose(f, s);
    swScene(g, s, {
      f,
      clock,
      him: (q) => {
        events(q, f, s, m);
        swChase(q, f, s, clock);
        for (const e of nearestCourseGhosts(courseGhostsNow(), s.x, s.y)) {
          const [x, y] = [swX(f, e.gx), swY(f, e.gy)];
          const r = swBody(f);
          drawGhostFigure(q, e, { x: x - 24, y: y - 24, w: 48, h: 48 }, (g2) => swDraw(g2 as Ctx, swRound(soar, x, y, r, 0.2), { plain: true }), SW_W);
        }
        const fast = clamp01((Math.hypot(...speedOf(f, s)) - 1.4) / 2.6);
        if (!reducedMotion()) swTrail(q, swCame(f, s, m), 5, fast);
        const ring = swHeld(f, s);
        if (ring) swRope(q, ring, swHand(pose), Math.max(-1, Math.min(1, s.om / 7000)));
        // Set down again after a fall: he flickers for a moment.
        actionGlow(q, pose.x, pose.y - ((s.ledgeOn ?? -1) >= 0 ? swBody(f) : 0), 30, "#FFE7A0", 0.42);
        const blink = (s.respawn ?? 0) > 0 && !reducedMotion() && Math.floor(s.tick / 4) % 2 === 1;
        swDraw(q, pose, { alpha: blink ? 0.35 : 1 });
      },
    });
  });
}
/** His speed on the screen, design px a tick. */
export function speedOf(f: SwFrame, s: SwingRaceState): [number, number] {
  if ((s.ledgeOn ?? -1) >= 0) return [0, 0];
  let [vx, vy] = [s.vx, s.vy];
  if (s.rope >= 0) {
    const turn = s.om / (16 * ANG_PER_RAD);
    const a = raceRingAt(s, s.rope, s.tick);
    vx = (s.y - a.y) * turn;
    vy = -(s.x - a.x) * turn;
  }
  return [(vx / FP) * SW_X, ((vy / FP) * f.C) / SR.worldH];
}

