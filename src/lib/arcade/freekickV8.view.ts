/**
 * Top Bins freekickRev 8's camera and drawn-line mapping (display and input mapping only; never read by the sim).
 *
 * The camera (the signed gallery's round 2): low and close behind the strike point, 2.7 m up and 10 m back on the line
 * from the goal (further on the nearest spots, so the goal spans the width), on a long lens fitted to the slot's
 * height, aimed so the goal, keeper and wall fill the top of the world and the ball sits near its bottom. On a short pass it stands behind the runner's meeting spot, so the runner is in the
 * foreground below the wall and never covers it (the design page's build fix; freekick-v8-check measures it).
 *
 * Scene units are metres: x across (+ right), y up, z out from the goal line toward the camera. The world is 390 wide
 * and fk8View.h tall (the slot's height on a phone, 720 nominal).
 */
import { cameraMatrices, project, type CameraMatrices, type Vec3 } from "@/lib/three/projection";
import { FK10_AIM_MAX, FK10_SIGHT } from "./freekickV10";
import { FK8_AIM, FK8_BALL_R, FK8_GOAL_H, FK8_INPUT_SHOT, FREEKICK_REV_10, fk8KickOf, fk8MeetTick, fk8StrikePoint, type Fk8Kick, type Fk8State } from "./freekickV8";

export const FK8_W = 390;
/**
 * The world's height: the stage's world box, 390 × 682, which at 390 × 844 runs full width from the header to the
 * controls with the play screen's 16 px gutter under them (design.md "fills to the controls"); smaller phones show
 * it whole, scaled to their slot, as every arcade world.
 */
export const FK8_H = 682;
/** The camera (the gallery's round 2): 2.7 m up and at least 10 m back on the line from the goal. */
export const FK8_CAM_BACK = 10;
export const FK8_CAM_UP = 2.7;
/** The highest the camera climbs to keep the ball near the bottom on the furthest framings (m). */
export const FK8_CAM_UP_MAX = 5;
/** The camera stands at least this far from the goal line (m), so the goal spans the width on the nearest spots. */
export const FK8_CAM_GOAL = 33;
/** The goal's share of the width, and where the bar and the ball sit (shares of the height). */
const GOAL_SHARE = 0.94;
const BAR_AT = 0.24;
const BALL_AT = 0.86;

/**
 * The drawn world's height (world px; display only): the stage fills its slot (portraitFill), so a phone's world is
 * 390 wide and as tall as its slot allows. The renderer sets it from the canvas before it draws; the stage reads it to
 * map a pointer. The sim never reads it.
 */
export const fk8View = { h: FK8_H };

const cams = new Map<string, CameraMatrices>();

/**
 * The camera behind a strike point (mm), looking at the goal, for a world `h` px tall: the goal spans the width (or as
 * much as fits), the bar near a quarter down, the ball near the bottom (display only).
 */
export function fk8CameraAt(sx: number, sz: number, h = fk8View.h): CameraMatrices {
  const key = `${sx}:${sz}:${Math.round(h)}`;
  const hit = cams.get(key);
  if (hit) return hit;
  const x = sx / 1000;
  const z = sz / 1000;
  const d = Math.hypot(x, z) || 1;
  const ux = x / d;
  const uz = z / d;
  const back = Math.max(FK8_CAM_BACK, FK8_CAM_GOAL - d);
  // The focal length (px): the goal across GOAL_SHARE of the width.
  let f = (GOAL_SHARE * FK8_W * (d + back)) / 7.32;
  // The camera's height: the gallery's 2.7 m, raised (up to 5 m) until the ball lands at BALL_AT with the bar at BAR_AT.
  const want = ((BALL_AT - BAR_AT) * h) / f + 0.11 / back - FK8_GOAL_H / 1000 / (d + back);
  const up = Math.max(FK8_CAM_UP, Math.min(FK8_CAM_UP_MAX, want / (1 / back - 1 / (d + back))));
  const eye: Vec3 = [x + ux * back, up, z + uz * back];
  // Angles below the horizontal: the bar (2.44 m, at the goal) and the ball (0.11 m up, `back` away).
  const bar = Math.atan((up - FK8_GOAL_H / 1000) / (d + back));
  const ball = Math.atan((up - 0.11) / back);
  // Unless bar and ball would not both fit: then a wider lens.
  const span = Math.tan(ball) - Math.tan(bar);
  f = Math.min(f, ((BALL_AT - BAR_AT) * h) / span);
  // Pitch the camera down so the bar lands at BAR_AT.
  const pitch = bar + Math.atan(((0.5 - BAR_AT) * h) / f);
  const fovY = (2 * Math.atan(h / 2 / f) * 180) / Math.PI;
  const target: Vec3 = [eye[0] - ux * 10 * Math.cos(pitch), up - 10 * Math.sin(pitch), eye[2] - uz * 10 * Math.cos(pitch)];
  const cam = cameraMatrices({ eye, target, up: [0, 1, 0], fovY, near: 0.5, far: 400 }, FK8_W, h);
  if (cams.size > 400) cams.clear();
  cams.set(key, cam);
  return cam;
}

/**
 * freekickRev 10's camera (the signed mockup, sports round 4): low behind the ball and near enough to it that the ball is
 * the same good size on every kick, big enough to choose where to strike it. The goal still spans the width.
 */
export const FK10_CAM_BACK = 0.4;
/** The camera's height (m): what puts the ball at FK10_BALL_AT with the bar at FK10_BAR_AT for the slot, within these. */
export const FK10_CAM_UP_MIN = 1.9;
export const FK10_CAM_UP_MAX = 3.4;
/** Where the ball and the bar sit (shares of the height), as signed: clear of the two buttons, a little higher on a short screen. */
const FK10_BALL_AT = { tall: 0.82, short: 0.8 } as const;
const FK10_BAR_AT = { tall: 0.255, short: 0.22 } as const;
export function fk10CameraAt(sx: number, sz: number, h = fk8View.h): CameraMatrices {
  const key = `10:${sx}:${sz}:${Math.round(h)}`;
  const hit = cams.get(key);
  if (hit) return hit;
  const x = sx / 1000;
  const z = sz / 1000;
  const d = Math.hypot(x, z) || 1;
  const ux = x / d;
  const uz = z / d;
  const back = d * FK10_CAM_BACK;
  const shape = h < 680 ? "short" : "tall", ballAt = FK10_BALL_AT[shape], barAt = FK10_BAR_AT[shape];
  const f = (GOAL_SHARE * FK8_W * (d + back)) / 7.32;
  const want = ((ballAt - barAt) * h) / f + 0.11 / back - FK8_GOAL_H / 1000 / (d + back);
  const up = Math.max(FK10_CAM_UP_MIN, Math.min(FK10_CAM_UP_MAX, want / (1 / back - 1 / (d + back))));
  const bar = Math.atan((up - FK8_GOAL_H / 1000) / (d + back));
  const pitch = bar + Math.atan(((0.5 - barAt) * h) / f);
  const eye: Vec3 = [x + ux * back, up, z + uz * back];
  const fovY = (2 * Math.atan(h / 2 / f) * 180) / Math.PI;
  const target: Vec3 = [eye[0] - ux * 10 * Math.cos(pitch), up - 10 * Math.sin(pitch), eye[2] - uz * 10 * Math.cos(pitch)];
  const cam = cameraMatrices({ eye, target, up: [0, 1, 0], fovY, near: 0.5, far: 400 }, FK8_W, h);
  if (cams.size > 400) cams.clear();
  cams.set(key, cam);
  return cam;
}

/** The camera for the state's kick and mode (the runner's spot once the pass is chosen). */
export function fk8Camera(s: Fk8State, h = fk8View.h): CameraMatrices {
  const p = fk8StrikePoint(s);
  return s.freekickRev >= FREEKICK_REV_10 ? fk10CameraAt(p.x, p.z, h) : fk8CameraAt(p.x, p.z, h);
}

/** How deep a scene point (mm) is in front of the camera (m; ≤ 0 behind it). */
export function fk8Depth(cam: CameraMatrices, x: number, y: number, z: number): number {
  const m = cam.viewProj;
  const X = x / 1000;
  const Y = y / 1000;
  const Z = z / 1000;
  return m[3]! * X + m[7]! * Y + m[11]! * Z + m[15]!;
}

/** A scene point in mm → world px. */
export function fk8Px(cam: CameraMatrices, x: number, y: number, z: number): { x: number; y: number; depth: number } {
  return project(cam, [x / 1000, y / 1000, z / 1000]);
}

/** Metres a world px is worth across, at a scene point (mm). */
export function fk8PxPerMetre(cam: CameraMatrices, x: number, y: number, z: number): number {
  const a = fk8Px(cam, x - 500, y, z);
  const b = fk8Px(cam, x + 500, y, z);
  return Math.hypot(b.x - a.x, b.y - a.y);
}

/** The ray through world px (x, y) meets the plane z = zPlane (mm) at (x, y) mm, or null. */
export function fk8OnPlaneZ(cam: CameraMatrices, px: number, py: number, zPlane = 0): { x: number; y: number } | null {
  const nx = (px / cam.width) * 2 - 1;
  const ny = 1 - (py / cam.height) * 2;
  const m = cam.invViewProj;
  const at = (zz: number): [number, number, number] => {
    const X = m[0]! * nx + m[4]! * ny + m[8]! * zz + m[12]!;
    const Y = m[1]! * nx + m[5]! * ny + m[9]! * zz + m[13]!;
    const Z = m[2]! * nx + m[6]! * ny + m[10]! * zz + m[14]!;
    const W = m[3]! * nx + m[7]! * ny + m[11]! * zz + m[15]!;
    return [X / W, Y / W, Z / W];
  };
  const a = at(-1);
  const b = at(1);
  const dz = b[2] - a[2];
  if (Math.abs(dz) < 1e-12) return null;
  const t = (zPlane / 1000 - a[2]) / dz;
  if (t < 0) return null;
  return { x: (a[0] + (b[0] - a[0]) * t) * 1000, y: (a[1] + (b[1] - a[1]) * t) * 1000 };
}

/** The ray through world px meets the ground (y = 0) at (x, z) mm, or null (above the horizon). */
export function fk8OnGround(cam: CameraMatrices, px: number, py: number): { x: number; z: number } | null {
  const nx = (px / cam.width) * 2 - 1;
  const ny = 1 - (py / cam.height) * 2;
  const m = cam.invViewProj;
  const at = (zz: number): [number, number, number] => {
    const X = m[0]! * nx + m[4]! * ny + m[8]! * zz + m[12]!;
    const Y = m[1]! * nx + m[5]! * ny + m[9]! * zz + m[13]!;
    const Z = m[2]! * nx + m[6]! * ny + m[10]! * zz + m[14]!;
    const W = m[3]! * nx + m[7]! * ny + m[11]! * zz + m[15]!;
    return [X / W, Y / W, Z / W];
  };
  const a = at(-1);
  const b = at(1);
  const dy = b[1] - a[1];
  if (Math.abs(dy) < 1e-12) return null;
  const t = (0 - a[1]) / dy;
  if (t < 0) return null;
  return { x: (a[0] + (b[0] - a[0]) * t) * 1000, z: (a[2] + (b[2] - a[2]) * t) * 1000 };
}

/** Where the ball sits on the world (px) before the strike. */
export function fk8BallPx(s: Fk8State): { x: number; y: number; r: number } {
  const cam = fk8Camera(s);
  const p = fk8StrikePoint(s);
  const c = fk8Px(cam, p.x, 110, p.z);
  return { x: c.x, y: c.y, r: Math.max(3, 0.11 * fk8PxPerMetre(cam, p.x, 110, p.z)) };
}

export interface Fk8Draft {
  k: number;
  a: number;
  b: number;
  c: number;
  d: number;
  /** Display: the bend tag's place and the power share (0…100). */
  bendAt: { x: number; y: number } | null;
  powerPct: number;
}

/**
 * A drawn line (world px, from the ball) → the shot it makes: where its end meets the goal plane (cm across and up),
 * its bend (the largest sideways bulge off the straight from the ball to its end, in metres at the middle of the run),
 * and its length (a line that ends on the grass short of the goal dies short: the share of the way it reached).
 */
export function fk8StrokeShot(s: Fk8State, pts: readonly { x: number; y: number }[]): Fk8Draft | null {
  if (pts.length < 2 || s.phase !== FK8_AIM) return null;
  const cam = fk8Camera(s);
  const ball = fk8BallPx(s);
  const first = pts[0]!;
  if (Math.hypot(first.x - ball.x, first.y - ball.y) > Math.max(40, ball.r * 4)) return null;
  const end = pts[pts.length - 1]!;
  const chord = Math.hypot(end.x - ball.x, end.y - ball.y);
  if (chord < 30) return null;
  const sp = fk8StrikePoint(s);
  // Where the line ends: on the goal plane above the grass; on the grass short of it.
  let a = 0;
  let b = 0;
  let d = 1000;
  const onGoal = fk8OnPlaneZ(cam, end.x, end.y, 0);
  const ground = fk8OnGround(cam, end.x, end.y);
  if (ground && ground.z > 0) {
    // Short of the goal line: aim along the grass point, length the share of the way.
    const total = Math.hypot(sp.x, sp.z) || 1;
    const run = Math.hypot(ground.x - sp.x, ground.z - sp.z);
    d = Math.max(0, Math.min(1000, Math.round((1000 * run) / total)));
    const k = total / Math.max(1, run);
    a = Math.round((sp.x + (ground.x - sp.x) * k) / 10);
    b = 15;
  } else if (onGoal) {
    a = Math.round(onGoal.x / 10);
    b = Math.round(onGoal.y / 10);
  } else return null;
  a = Math.max(-450, Math.min(450, a));
  b = Math.max(0, Math.min(350, b));
  // The bend: the largest signed bulge off the chord (px), in metres at the middle of the run.
  const ux = (end.x - ball.x) / chord;
  const uy = (end.y - ball.y) / chord;
  let bulge = 0;
  let at: { x: number; y: number } | null = null;
  for (const p of pts) {
    const off = (p.x - ball.x) * -uy + (p.y - ball.y) * ux;
    if (Math.abs(off) > Math.abs(bulge)) {
      bulge = off;
      at = p;
    }
  }
  const mid = { x: sp.x / 2, z: sp.z / 2 };
  const ppm = fk8PxPerMetre(cam, mid.x, 1000, mid.z);
  // A bulge to the screen's right (the line going up the screen) is a positive bend (to the right).
  const c = Math.max(-300, Math.min(300, Math.round(((bulge / ppm) * 100) / 1)));
  const bar = fk8Px(cam, 0, FK8_GOAL_H, 0);
  const full = Math.hypot(bar.x - ball.x, bar.y - ball.y) || 1;
  const powerPct = Math.max(0, Math.min(100, Math.round((100 * chord) / full)));
  return { k: FK8_INPUT_SHOT, a, b, c, d, bendAt: Math.abs(c) >= 40 ? at : null, powerPct };
}

/** The kick being shown (the last one once the run is over). */
export function fk8ShownKick(s: Fk8State): Fk8Kick {
  return fk8KickOf(s);
}

/** The pass ring's closing share (1 open … 0 met), or null with no pass running. */
export function fk8RingShare(s: Fk8State): number | null {
  const meet = fk8MeetTick(s);
  if (meet < 0 || s.phase !== FK8_AIM) return null;
  const from = s.passAt + 30;
  if (s.tick < from) return 1;
  return Math.max(0, Math.min(1, (meet - s.tick) / Math.max(1, meet - from)));
}

/* ------------------------------------------------------------------ freekickRev 10: the flick */

/** How far from the ball's middle a finger still strikes it (world px): the ball is about 21 px, a fingertip more. */
export const FK10_TOUCH = 34;
/** A flick shorter than this (world px) strikes nothing. */
export const FK10_FLICK_MIN = 24;

/**
 * Where a finger's path met the ball and how it curved, for the log (world px in; freekickV10.ts says what they mean).
 * The strike point is where the path first came within FK10_TOUCH of the ball's middle; the curve is the path's widest
 * bow off the straight from there to where it lifted. Null: it never met the ball, or barely moved.
 */
export function fk10Read(ball: { x: number; y: number }, pts: readonly { x: number; y: number }[]): { low: number; side: number; curve: number; dx: number; dy: number } | null {
  let from = -1;
  let hit = { x: 0, y: 0 };
  for (let i = 0; i < pts.length && from < 0; i++) {
    const p = pts[i]!;
    const q = pts[Math.max(0, i - 1)]!;
    // Along the way from the last sample, so a fast flick is not missed between two.
    for (let f = i === 0 ? 1 : 0.1; f <= 1.0001; f += 0.1) {
      const at = { x: q.x + (p.x - q.x) * f, y: q.y + (p.y - q.y) * f };
      if (Math.hypot(at.x - ball.x, at.y - ball.y) <= FK10_TOUCH) {
        from = i;
        hit = at;
        break;
      }
    }
  }
  if (from < 0) return null;
  const end = pts[pts.length - 1]!;
  const dx = end.x - hit.x;
  const dy = end.y - hit.y;
  const len = Math.hypot(dx, dy);
  if (len < FK10_FLICK_MIN) return null;
  // To the right of the flick is (−dy, dx) on a screen whose y runs down.
  const right = (x: number, y: number) => (x * -dy + y * dx) / len;
  let bow = 0;
  for (let i = from; i < pts.length; i++) {
    const b = right(pts[i]!.x - hit.x, pts[i]!.y - hit.y);
    if (Math.abs(b) > Math.abs(bow)) bow = b;
  }
  const clamp = (v: number, m: number) => Math.max(-m, Math.min(m, Math.round(v)));
  return {
    low: clamp(((hit.y - ball.y) * 100) / FK10_TOUCH, 100),
    side: clamp((right(hit.x - ball.x, hit.y - ball.y) * 100) / FK10_TOUCH, 100),
    curve: clamp((bow * 1000) / len, 1000),
    dx,
    dy,
  };
}

/**
 * The direction the log keeps for a flick along (dx, dy) on this screen: the one that sends the ball to the spot in the goal
 * the flick points at, whatever the screen's shape (the sim's own scale is FK10_SIGHT). 65536ths of a turn, + right.
 */
export function fk10Direction(s: Fk8State, dx: number, dy: number, h = fk8View.h): number {
  const cam = fk8Camera(s, h);
  const p = fk8StrikePoint(s);
  const ball = fk8Px(cam, p.x, FK8_BALL_R, p.z);
  // Along the goal line at chest height, the spot on the flick's own line from the ball.
  const off = (x: number) => {
    const q = fk8Px(cam, x, 1400, 0);
    return (q.x - ball.x) * -dy - (ball.y - q.y) * dx;
  };
  let lo = -FK10_AIM_MAX * 3;
  let hi = FK10_AIM_MAX * 3;
  for (let i = 0; i < 40; i++) {
    const m = (lo + hi) / 2;
    if (off(m) < 0) lo = m;
    else hi = m;
  }
  const x = (lo + hi) / 2;
  // As the sim aims it: so far across from the goal's middle, square to the ball's way there (freekickV10.ts, fk10Strike).
  const d = Math.hypot(p.x, p.z);
  const ux = -p.x / d;
  const uz = -p.z / d;
  const ahead = (x - p.x) * ux - p.z * uz;
  const right = (x - p.x) * -uz - p.z * ux;
  return Math.round((Math.atan2((right / ahead) * d, FK10_SIGHT) * 65536) / (2 * Math.PI));
}
