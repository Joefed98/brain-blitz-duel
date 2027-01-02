/**
 * Top Bins freekickRev 11's hand and eye (sports feel, 30 Dec 2026; display and input mapping only, never read by the sim):
 * what a finger's line means, the shot it would make as the sim itself flies it, and the camera's push toward the goal
 * while the ball is in the air. The stage writes `fk11Aim`; both views draw it (freekickV11.renderer.ts).
 */
import { invert, mul, type CameraMatrices } from "@/lib/three/projection";
import { FK8_AIM, FK8_FLIGHT, FK8_GOAL_H, FK8_OUT_GOAL, FK8_OUT_MISTIMED, FK8_OUT_SAVED, FK8_OUT_WALL, FK8_SETTLE, FK8_SETTLE_TICKS, fk10Pitch, fk8Hoop, fk8KickOf, fk8Settings, fk8StrikePoint, type Fk8State } from "./freekickV8";
import { FK11_BOW_MAX, FK11_LOW, FK11_PACE_FLOOR, FK11_PACE_HI, FK11_X_MAX, FK11_Y_MAX, fk11Magnet, fk11Path, fk11Shot, type Fk11Line } from "./freekickV11";
import { FK8_W, fk8BallPx, fk8Camera, fk8OnGround, fk8OnPlaneZ, fk8Px, fk8PxPerMetre, fk8View } from "./freekickV8.view";

/** The sight sits this far over the fingertip (world px), growing to it as the finger leaves the ball, so the finger never hides it. */
export const FK11_LIFT = 54;
/** How near the ball (world px) a finger may land to start a line, and how far it must come from it to make one. */
export const FK11_GRAB = 96;
export const FK11_ARM = 46;
/** A line drawn at this many play widths a second or slower is the softest shot; at this many, the hardest. */
export const FK11_SLOW = 0.7;
export const FK11_FAST = 3.4;
/** A finger's bow reads a little larger than it is drawn: hands draw flatter curves than they mean to. */
const BOW_GAIN = 1.25;

export interface Fk11Point {
  x: number;
  y: number;
  /** Milliseconds. */
  at: number;
}

const clamp = (v: number, a: number, b: number): number => Math.max(a, Math.min(b, v));

/** Where the sight stands for a fingertip (world px). */
export function fk11Sight(ball: { x: number; y: number }, tip: { x: number; y: number }): { x: number; y: number } {
  return { x: tip.x, y: tip.y - FK11_LIFT * clamp(Math.hypot(tip.x - ball.x, tip.y - ball.y) / 130, 0, 1) };
}
/** The fingertip for a sight (the inverse, for the review players). */
export function fk11Tip(ball: { x: number; y: number }, sight: { x: number; y: number }): { x: number; y: number } {
  let y = sight.y;
  for (let i = 0; i < 30; i++) y = sight.y + FK11_LIFT * clamp(Math.hypot(sight.x - ball.x, y - ball.y) / 130, 0, 1);
  return { x: sight.x, y };
}

/** The line a finger's path means so far, or null while it is still at the ball (lifting there calls the shot off). */
export function fk11Read(s: Fk8State, pts: readonly Fk11Point[]): Fk11Line | null {
  const tip = pts[pts.length - 1];
  if (!tip || pts.length < 2) return null;
  const ball = fk8BallPx(s);
  const chord = Math.hypot(tip.x - ball.x, tip.y - ball.y);
  if (chord < FK11_ARM || tip.y > ball.y - FK11_ARM * 0.6) return null;
  const cam = fk8Camera(s);
  const at = fk11Sight(ball, tip);
  const sp = fk8StrikePoint(s);
  const k = fk8KickOf(s);
  const ground = fk8OnGround(cam, at.x, at.y);
  let x: number;
  let y: number;
  if (ground && ground.z > 0) {
    // On the grass: a low drive that way.
    const run = sp.z - ground.z;
    if (run < sp.z * 0.12) return null;
    x = sp.x + ((ground.x - sp.x) * sp.z) / run;
    y = 0;
  } else {
    const on = fk8OnPlaneZ(cam, at.x, at.y, 0);
    if (!on) return null;
    ({ x, y } = on);
  }
  if (y > FK11_LOW * 10) ({ x, y } = fk11Magnet([fk8Hoop(k, -1), fk8Hoop(k, 1)], x, y));
  else x = fk11Magnet([], x, y).x;
  // The bow: the widest the finger's own path strays off the straight from the ball, + right.
  let bow = 0;
  let long = 0;
  let last = pts[0]!;
  let from = last.at;
  let to = last.at;
  for (const p of pts) {
    const off = ((p.x - ball.x) * -(tip.y - ball.y) + (p.y - ball.y) * (tip.x - ball.x)) / chord;
    const out = Math.hypot(p.x - ball.x, p.y - ball.y);
    if (out > 24 && Math.abs(off) > Math.abs(bow)) bow = off;
    const step = Math.hypot(p.x - last.x, p.y - last.y);
    // Timed from the ball to the last real move, so a still finger at the end costs nothing.
    if (out < 24) {
      from = p.at;
      long = 0;
    } else if (step >= 1.5) {
      long += step;
      to = p.at;
    }
    last = p;
  }
  const ppm = fk8PxPerMetre(cam, sp.x / 2, 900, sp.z / 2);
  const speed = long / FK8_W / (Math.max(30, to - from) / 1000);
  return {
    a: clamp(Math.round(x / 10), -FK11_X_MAX, FK11_X_MAX),
    b: clamp(Math.round(y / 10), 0, FK11_Y_MAX),
    c: clamp(Math.round((bow / ppm) * 100 * BOW_GAIN), -FK11_BOW_MAX, FK11_BOW_MAX),
    d: clamp(Math.round(((speed - FK11_SLOW) * 1000) / (FK11_FAST - FK11_SLOW)), 0, 1000),
  };
}

export interface Fk11Preview {
  line: Fk11Line;
  /** The ball's way, a point a tick (mm). */
  pts: { x: number; y: number; z: number }[];
  /** 1 a goal if nobody stops it, 2 into a top corner, 0 wide or over, −1 into the wall. */
  end: number;
  cx: number;
  cy: number;
  /** Its pace, 0 (as slow as the wall can make it) … 1. */
  pace: number;
}

let memo: { key: string; at: Fk11Preview } | null = null;
/** The shot a line would make now, flown by the sim. */
export function fk11Preview(s: Fk8State, line: Fk11Line): Fk11Preview {
  const p = fk8StrikePoint(s);
  const key = `${s.seed}:${s.level}:${s.k}:${s.mode}:${line.a}:${line.b}:${line.c}:${line.d}`;
  if (memo?.key === key) return memo.at;
  const k = fk8KickOf(s);
  const L = fk8Settings(s.level, s.freekickRev);
  const pitch = fk10Pitch(k);
  const shot = fk11Shot(k, L, pitch, p.x, p.z, line).strike;
  const way = fk11Path(k, L, pitch, p.x, p.z, shot);
  const h = fk8Hoop(k, way.cx >= 0 ? 1 : -1);
  const end = way.out === FK8_OUT_WALL ? -1 : way.out !== FK8_OUT_GOAL ? 0 : Math.hypot(way.cx - h.x, way.cy - h.y) <= h.r - 110 ? 2 : 1;
  memo = { key, at: { line, pts: way.pts, end, cx: way.cx, cy: way.cy, pace: clamp((shot.pace - FK11_PACE_FLOOR) / (FK11_PACE_HI - FK11_PACE_FLOOR), 0, 1) } };
  return memo.at;
}

/** What the stage shows of the hand: the line now, whether a finger is down, and whether the player has drawn yet. */
export const fk11Aim: { line: Fk11Line | null; down: boolean; drawn: boolean } = { line: null, down: false, drawn: false };

/* ------------------------------------------------------------------ the camera's push */

export interface Fk11Zoom {
  k: number;
  /** The point it holds still, and the knock of an impact (world px). */
  x: number;
  y: number;
  dx: number;
  dy: number;
}
const ease = (t: number): number => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));

/** The push toward the end the ball is going to, let go again before the next kick; a knock as it hits something. Null: none. */
export function fk11Zoom(s: Readonly<Fk8State>): Fk11Zoom | null {
  const f = s.fly;
  if (!f || (s.phase !== FK8_FLIGHT && s.phase !== FK8_SETTLE)) return null;
  const settle = s.phase === FK8_SETTLE ? s.tick - s.phaseTick : 0;
  const near = f.out === FK8_OUT_MISTIMED || f.out === FK8_OUT_WALL ? 0.45 : 1;
  const e = ease((s.tick - s.kickTick - 5) / 34) * (1 - ease((settle - (FK8_SETTLE_TICKS - 26)) / 24)) * near;
  const hit = f.outT ? f.t - f.outT : -1;
  const size = f.frame ? 7 : f.out === FK8_OUT_WALL ? 5 : f.out === FK8_OUT_SAVED ? 5 : f.out === FK8_OUT_GOAL ? 4 : 0;
  const knock = hit >= 0 && hit < 16 ? size * (1 - hit / 16) ** 2 : 0;
  if (e <= 0 && knock <= 0) return null;
  const c = fk8Px(fk8Camera(s as Fk8State), clamp(f.tx, -3300, 3300) * 0.75, FK8_GOAL_H / 2, 0);
  const way = f.tx >= f.k0 ? 1 : -1;
  return { k: 1 + 0.26 * e + 0.006 * knock, x: c.x, y: c.y, dx: way * knock * Math.cos(hit * 1.5), dy: -knock * 0.7 * Math.cos(hit * 1.9) };
}

/** Where a world px ends up under a push, and the px that ends up at one. */
export const fk11Unzoom = (z: Fk11Zoom, x: number, y: number): { x: number; y: number } => ({ x: (x - z.dx - z.x) / z.k + z.x, y: (y - z.dy - z.y) / z.k + z.y });

/** The camera under a push (the 3D view's; the flat view scales its canvas by the same numbers). */
export function fk11Pushed(cam: CameraMatrices, z: Fk11Zoom): CameraMatrices {
  const S = new Float64Array(16);
  const nx = (z.x / cam.width) * 2 - 1;
  const ny = 1 - (z.y / cam.height) * 2;
  S[0] = S[5] = z.k;
  S[10] = S[15] = 1;
  S[12] = nx * (1 - z.k) + (z.dx * 2) / cam.width;
  S[13] = ny * (1 - z.k) - (z.dy * 2) / cam.height;
  const proj = mul(S, cam.proj);
  const viewProj = mul(proj, cam.view);
  return { ...cam, proj, viewProj, invViewProj: invert(viewProj) };
}

/** Whether a line can be drawn now. */
export const fk11Open = (s: Readonly<Fk8State>): boolean => s.phase === FK8_AIM && !s.cue;
export const fk11WorldY = (worldY: number, nominal: number): number => (worldY * fk8View.h) / nominal;
