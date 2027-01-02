/**
 * Where everything in All-Rounder stands in the picture (docs/arcade-standard/allrounder.md "The picture"): one reading of the sim's
 * state, in metres, that the 3D view (../three/games/allrounder3d.ts), its flat stand-in (allrounder.renderer.ts) and the
 * bounds check (scripts/allrounder-3d-check.ts) all draw from. Only reads the sim; no three.js.
 *
 * The ground: x right, y up the home straight, z up; the finish is y 40. The cameras are the signed December drawings' own.
 * The thumb's world (390 x 640) is the foot of a 390-wide screen, so every camera is fitted from the foot up: a taller phone
 * shows more sky, a shorter one less, and nothing the thumb aims at moves.
 */
import { cameraMatrices, project, type CameraMatrices, type CameraPose, type Vec3 } from "@/lib/three/projection";
import type { CaptainPose } from "@/lib/three/captainPose";
import type { CanvasSize } from "./engine";
import {
  AR_DO, AR_EV, AR_H, AR_HAMMER, AR_HAND, AR_HIGH, AR_HJ_FLY, AR_HJ_RUN, AR_HM_FLIGHT, AR_LJ_ZONE, AR_LONG, AR_OPEN, AR_PH, AR_PV_FLIGHT, AR_PV_LOCK, AR_SHOW, AR_SPRINT, AR_TRACK, AR_VAULT, AR_W,
  arEvent, arGoldHalf, arHighPath, arLight, arLongReach, arToLine, type ArState,
} from "./allrounder";
import { AR_POSES, mirrorPose, mixPose, runPose, runWith } from "./allrounder.poses";

export type P3 = readonly [number, number, number];
type V = [number, number, number];
export const clamp = (v: number, a = 0, b = 1): number => Math.max(a, Math.min(b, v));
export const mix = (a: number, b: number, t: number): number => a + (b - a) * t;
export const smooth = (a: number, b: number, v: number): number => {
  const t = clamp((v - a) / (b - a || 1));
  return t * t * (3 - 2 * t);
};
const mix3 = (a: P3, b: P3, t: number): V => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];

/* ------------------------------ Where the events are ------------------------------ */
export const LANE = 1.22;
/** The runner's lane (4), the long jump's runway, the middle of the high jump's bar, the hammer's circle, the vault's runway and mat. */
export const SPRINT_X = 3.5 * LANE;
export const START_Y = -60;
export const LINE_Y = 40;
export const LONG_X = -4.2;
export const HIGH = [-14, 14] as const;
export const RING = [-30, -46] as const;
export const VAULT = [-7, 8] as const;
/** The box his pole goes into, and how far apart each bar's posts are, half. */
export const BOX_Y = VAULT[1] - 0.35;
export const VAULT_BAR_Y = VAULT[1] + 0.45;
export const HIGH_HALF = 2.05;
export const VAULT_HALF = 2.15;
/** The hammer's ball: how far from him, how high, how far its ring leans. */
export const BALL_R = 1.8;
export const BALL_Z = 1.42;
/** He stands this tall for the skeleton's 2. */
export const TALL = 0.95;
/** His toes ahead of the middle of him, running (m). */
const TOE = 0.3;

/* --------------------------------- The camera --------------------------------- */
/** A signed shot: eye, where it looks, and how wide it sees across 390 px, degrees. */
export interface Shot {
  eye: P3;
  look: P3;
  fov: number;
}
const scene = (p: P3): Vec3 => [p[0], p[2], -p[1]];
export const toScene = scene;
/** The drawings' own height, px: their lens's middle is half of it up from the foot. */
const DRAWN_H = 792;

/** How the 390 px wide world sits on a canvas: its scale, and its left and foot. */
export function arFit(size: CanvasSize): { k: number; x: number; y: number } {
  const k = Math.min(size.width / AR_W, size.height / AR_H);
  return { k, x: (size.width - AR_W * k) / 2, y: size.height - AR_H * k };
}
/** A shot's camera on a canvas of this size, in the canvas's own px. */
export function arCamera(shot: Shot, size: CanvasSize): CameraMatrices {
  const { k } = arFit(size);
  const focal = AR_W / 2 / Math.tan((shot.fov * Math.PI) / 360);
  const h = size.height / k;
  const pose: CameraPose = { eye: scene(shot.eye), target: scene(shot.look), up: [0, 1, 0], fovY: (Math.atan(h / 2 / focal) * 360) / Math.PI, near: 0.12, far: 420, centreDown: (h - DRAWN_H / 2) / h };
  return cameraMatrices(pose, size.width, size.height);
}
const WORLD: CanvasSize = { width: AR_W, height: AR_H };
/** A place in the picture, in the thumb's own world px. */
export function arSpot(shot: Shot, p: P3): { x: number; y: number } {
  return project(arCamera(shot, WORLD), scene(p));
}
/** The ground (or the upright plane y = `depth`) under a point of the thumb's world. */
export function arUnder(cam: CameraMatrices, x: number, y: number, depth?: number): V {
  const nx = (x / cam.width) * 2 - 1;
  const ny = 1 - (y / cam.height) * 2;
  const m = cam.invViewProj;
  const at = (z: number): V => {
    const w = m[3]! * nx + m[7]! * ny + m[11]! * z + m[15]!;
    return [(m[0]! * nx + m[4]! * ny + m[8]! * z + m[12]!) / w, -(m[2]! * nx + m[6]! * ny + m[10]! * z + m[14]!) / w, (m[1]! * nx + m[5]! * ny + m[9]! * z + m[13]!) / w];
  };
  const a = at(-1);
  const b = at(0.9);
  const t = depth === undefined ? a[2] / (a[2] - b[2]) : (depth - a[1]) / (b[1] - a[1]);
  return mix3(a, b, t);
}

const mixShot = (a: Shot, b: Shot, t: number): Shot => (t <= 0 ? a : t >= 1 ? b : { eye: mix3(a.eye, b.eye, t), look: mix3(a.look, b.look, t), fov: mix(a.fov, b.fov, t) });
/** A shot swung round `about` by `by` radians, and pulled out or in. */
function swing(s: Shot, about: P3, by: number, far = 1): Shot {
  const c = Math.cos(by);
  const n = Math.sin(by);
  const [dx, dy] = [(s.eye[0] - about[0]) * far, (s.eye[1] - about[1]) * far];
  return { ...s, eye: [about[0] + dx * c - dy * n, about[1] + dx * n + dy * c, s.eye[2]], look: mix3(s.look, [about[0], about[1], about[2] + 1.35], clamp(Math.abs(by) / 1.2)) };
}
const sprintShot = (y: number): Shot => ({ eye: [SPRINT_X + 0.95, y - 4.3, 1.75], look: [SPRINT_X - 0.5, y + 4, 1.46], fov: 38 });
const longRun = (y: number): Shot => ({ eye: [LONG_X + 1.9, y - 4.4, 2.4], look: [LONG_X - 0.32, y + 3.6, 1.4], fov: 40 });
const LONG_OFF: Shot = { eye: [LONG_X + 2.3, -4.9, 2.95], look: [LONG_X - 0.1, 3.6, 1.45], fov: 39 };
/** The take-off's, kept with him until he goes. */
const longOff = (y: number): Shot => {
  const back = Math.min(0, y + 0.3);
  return { ...LONG_OFF, eye: [LONG_OFF.eye[0], LONG_OFF.eye[1] + back, LONG_OFF.eye[2]], look: [LONG_OFF.look[0], LONG_OFF.look[1] + back, LONG_OFF.look[2]] };
};
/** The high jump's, seen from the side he comes from (`side` 1: the right). */
export const highShot = (side: number): Shot => ({ eye: [HIGH[0] + side * 5.3, HIGH[1] - 12.9, 3.7], look: [HIGH[0] + side * 2.3, HIGH[1] - 3, 1.45], fov: 35 });
export const HAMMER_SHOT: Shot = { eye: [RING[0] + 0.3, RING[1] - 5.3, 4.1], look: [RING[0] - 0.02, RING[1] + 3.4, 1.05], fov: 40 };
const vaultRun = (y: number): Shot => ({ eye: [VAULT[0] + 2.1, y - 7.4, 2.3], look: [VAULT[0] - 0.1, y + 3, 2.1], fov: 42 });
/** The plant's: back far enough to hold him and the box. */
const VAULT_NEAR: Shot = { eye: [VAULT[0] + 4.7, VAULT[1] - 9.6, 1.35], look: [VAULT[0] - 0.3, VAULT[1] - 1.9, 2.3], fov: 40 };
const VAULT_SHOT: Shot = { eye: [VAULT[0] + 4.2, VAULT[1] - 7.6, 1.15], look: [VAULT[0] - 0.02, VAULT[1] - 0.75, 3], fov: 34 };
const END_SHOT: Shot = { eye: [VAULT[0] + 0.7, VAULT[1] - 4.2, 1.15], look: [VAULT[0] - 0.02, VAULT[1] + 1, 2.85], fov: 51 };

/* ---------------------------------- The picture ---------------------------------- */
export interface Him {
  at: V;
  /** The way he faces, radians round from +x; then tipped forward and to his right. */
  yaw: number;
  pitch: number;
  roll: number;
  pose: CaptainPose;
  /** How hard the wind of his own running works the cape, 0 to 1. */
  wind: number;
}
export interface Lamp {
  x: number;
  y: number;
  /** 0 the one due, 1 and 2 the next two, 3 the rest; how bright. */
  kind: number;
  k: number;
}
export interface ArPicture {
  ev: number;
  /** How the picture is being used: the event itself, its payoff, the way in to the next, the end. */
  mode: "play" | "payoff" | "lead" | "end";
  shot: Shot;
  him: Him;
  /** Sprint: the lights on the track. */
  lamps: Lamp[];
  /** Long jump: gold on the runway [from, to] in metres, the arc he is holding for, the last and the best mark (m, or null). */
  golds: (readonly [number, number])[];
  arc: { from: number; far: number; rise: number } | null;
  last: number | null;
  best: number | null;
  /** The bar being jumped: metres up, how far it has fallen (0 on its pegs, 1 down). */
  bar: number;
  fallen: number;
  /** High jump: the line the light takes, on the ground, and how far along the light is (0 to 1). */
  path: V[] | null;
  side: number;
  /** Hammer: the ball, how fast (0 to 1), the gold's two ends and the way it goes round; null once it is away. */
  ball: V | null;
  spin: number;
  angle: number;
  gold: readonly [number, number] | null;
  away: V[] | null;
  /** Vault: the pole from the box (or its tip) up. */
  pole: V[] | null;
  /** Sand, chalk or confetti: where, how long ago (ticks). */
  burst: { at: V; t: number; kind: "sand" | "spark" } | null;
  /** The video board's two lines. */
  board: readonly [string, string];
  /** 0 the meeting's own light, 1 the winner's gold, -1 the loser's dark. */
  mood: number;
}

const FACE_UP = Math.PI / 2;
const TURN = (Math.PI * 2) / 65536;
/** The hammer's ring as the eye sees it: the sim's angle goes down the screen, the ground's goes up the field. */
export const ballAt = (th: number, lean = 1): V => {
  const a = -th * TURN;
  return [RING[0] + BALL_R * Math.cos(a), RING[1] + BALL_R * Math.sin(a), BALL_Z - 0.22 * lean * Math.sin(a - 0.6)];
};
const metres = (cm: number): string => `${(cm / 100).toFixed(2)} m`;
const since = (s: ArState, k: number): number => {
  for (let i = s.ev.length - 1; i >= 0; i--) if (s.ev[i]!.k === k) return s.tick - s.ev[i]!.t;
  return 1e6;
};

/** The place and pose of him waiting for an event, `r` ticks before it starts. */
function leadIn(s: ArState, ev: number, r: number, p: ArPicture): void {
  const trot = (left: number) => smooth(0, 1, 1 - left / 34);
  if (ev === AR_SPRINT) {
    p.him = { at: [SPRINT_X, START_Y, 0], yaw: FACE_UP, pitch: 0, roll: 0, pose: mixPose(AR_POSES.ready, AR_POSES.blocks, smooth(40, 8, r)), wind: 0 };
    p.shot = sprintShot(START_Y);
  } else if (ev === AR_LONG || ev === AR_VAULT) {
    const v = ev === AR_LONG;
    const y0 = v ? -((s.deal.runs[0]! + AR_LJ_ZONE) * 0.12) - TOE : BOX_Y - s.deal.vRuns[0]! * 0.12 - 2.6;
    // The last half second he is already moving, and meets the run-up at its own pace.
    const y = y0 - (r < 34 ? (0.12 * r * r) / 68 : 0.12 * 17);
    const run = v ? runPose((y + TOE) / 4.1) : runWith(y / 4.1, AR_POSES.carry);
    p.him = { at: [v ? LONG_X : VAULT[0], y, 0], yaw: FACE_UP, pitch: 0, roll: 0, pose: mixPose(v ? AR_POSES.ready : runWith(0.3, AR_POSES.carry), run, trot(Math.min(34, r))), wind: trot(Math.min(34, r)) };
    p.shot = v ? longRun(y + TOE) : vaultRun(y + 2.6);
    if (!v) p.pole = carried(y);
  } else if (ev === AR_HIGH) {
    standHigh(s, p, 0);
  } else {
    p.him = { at: [RING[0], RING[1], 0.06], yaw: FACE_UP, pitch: 0, roll: 0, pose: AR_POSES.spin, wind: 0 };
    hammerAt(s, 16384, p);
    p.shot = HAMMER_SHOT;
  }
}

/** The pole in his hands on the run, tip ahead and coming down. */
function carried(y: number, down = 0): V[] {
  const x = VAULT[0] + 0.3;
  const a: V = [x, y - 1.1, mix(1.05, 2.1, down)];
  const b: V = [mix(x, VAULT[0], down), y + 2.6, mix(1.75, 0.1, down)];
  return [0, 1, 2, 3, 4, 5, 6].map((i) => mix3(b, a, i / 6));
}

/** The light's line on the ground, and him on it, `k` ticks into the jump. */
function highGround(s: ArState): { cam: CameraMatrices; path: readonly number[]; reach: readonly number[] } {
  const cam = arCamera(highShot(s.deal.side), WORLD);
  if (s.path.length) return { cam, path: s.path, reach: s.reach };
  const q = arHighPath(s.deal, s.deal.bar0);
  return { cam, path: q.pts, reach: q.len };
}
function standHigh(s: ArState, p: ArPicture, k: number): void {
  const { cam, path, reach } = highGround(s);
  const on = (t: number): V => {
    const l = arLight({ path, reach }, Math.min(AR_HJ_RUN, t));
    return arUnder(cam, l.x / 16, l.y / 16);
  };
  const side = s.deal.side;
  p.path = [];
  for (let t = 0; t <= AR_HJ_RUN; t += 6) p.path.push(on(t));
  // He runs a stride ahead of the light, so the thumb never covers him.
  const lead = 9;
  const at = on(k + lead);
  const was = on(k + lead - 6);
  const now = on(Math.min(AR_HJ_RUN, k + lead + 1));
  const d = [now[0] - was[0], now[1] - was[1]];
  const yaw = Math.hypot(d[0]!, d[1]!) < 0.01 ? Math.PI - Math.acos(side * 0.5) : Math.atan2(d[1]!, d[0]!);
  const gone = reach.length ? arGone(s, k + lead) : 0;
  const run = mixPose(AR_POSES.ready, runPose(gone / 3.9), smooth(0, 16, k));
  p.him = { at: [at[0], at[1], 0.02], yaw, pitch: 0, roll: -side * 9 * smooth(30, 100, k), pose: run, wind: smooth(0, 60, k) };
  p.shot = highShot(side);
}
/** Metres he has run down the light's line by tick `k`, measured on the ground. */
const goneKept = new WeakMap<readonly number[], number[]>();
function arGone(s: ArState, k: number): number {
  const { cam, path, reach } = highGround(s);
  let list = goneKept.get(path);
  if (!list) {
    list = [0];
    let was: V | null = null;
    for (let t = 0; t <= AR_HJ_RUN; t++) {
      const l = arLight({ path, reach }, t);
      const g = arUnder(cam, l.x / 16, l.y / 16);
      if (was) list.push(list[t - 1]! + Math.hypot(g[0] - was[0], g[1] - was[1]));
      was = g;
    }
    goneKept.set(path, list);
  }
  return list[clamp(Math.round(k), 0, AR_HJ_RUN)]!;
}

function hammerAt(s: ArState, th: number, p: ArPicture): void {
  const a = -th * TURN;
  p.angle = a;
  p.ball = ballAt(th);
  p.him.yaw = a;
  const half = arGoldHalf({ w: s.w || 452 * 256, lv: s.lv });
  p.gold = [s.deal.gold - half, s.deal.gold + half];
}

/** The pole from the box to his hands and past them, bent `b` (metres out of straight, back down the runway). */
function planted(hands: V, b: number): V[] {
  const foot: V = [VAULT[0], BOX_Y + 0.03, 0.1];
  const d: V = [hands[0] - foot[0], hands[1] - foot[1], hands[2] - foot[2]];
  const l = Math.hypot(...d) || 1;
  const out: V[] = [];
  for (let i = 0; i <= 12; i++) {
    const t = (i / 12) * 1.13;
    const q = Math.sin(Math.min(1, t) * Math.PI);
    // Out toward the mat in its lower half, as a real pole goes.
    out.push([foot[0] + d[0] * t, foot[1] + d[1] * t + (b * q * d[2]) / l, foot[2] + d[2] * t - (b * q * d[1]) / l]);
  }
  return out;
}

/** What the picture shows for a state. `end`: seconds since the meeting ended (0 while it runs); `won`: how. */
export function arPicture(s: ArState, end = 0, won = true): ArPicture {
  const ev = arEvent(s);
  const p: ArPicture = {
    ev, mode: "play", shot: sprintShot(START_Y), him: { at: [0, 0, 0], yaw: FACE_UP, pitch: 0, roll: 0, pose: AR_POSES.ready, wind: 0 }, lamps: [], golds: [], arc: null, last: null, best: null, bar: 0, fallen: 0, path: null, side: s.deal.side,
    ball: null, spin: 0, angle: 0, gold: null, away: null, pole: null, burst: null, board: ["", ""], mood: 0,
  };
  const lead = s.ph === AR_PH.open ? 1 - s.k / AR_OPEN : s.ph === AR_PH.hand && s.k >= AR_HAND - 66 ? (AR_HAND - s.k) / 66 : 0;
  const r = s.ph === AR_PH.open ? AR_OPEN - s.k : AR_HAND - s.k;
  const show = s.ph === AR_PH.show ? s.k : s.ph === AR_PH.hand && !lead ? s.k + 8 : s.ph === AR_PH.over ? 80 + end * 60 : 0;
  const name = ["100 METRES", "LONG JUMP", "HIGH JUMP", "HAMMER", "POLE VAULT"][ev]!;
  const got = s.best[ev]!;
  p.board = [name, got >= 0 && ev !== AR_SPRINT ? metres(got) : ["ON YOUR MARKS", "2 jumps", "3 jumps", "2 throws", "3 vaults"][ev]!];
  const barNow = ev === AR_HIGH ? s.bar || s.deal.bar0 : ev === AR_VAULT ? s.bar || s.deal.vBar0 : 0;
  p.bar = (ev === AR_HIGH && (lead || s.bar > 300) ? s.deal.bar0 : ev === AR_VAULT && lead ? s.deal.vBar0 : barNow) / 100;
  if (ev === AR_LONG) {
    p.golds = s.deal.golds[Math.min(s.no, 1)]!.map(([a, b]) => [-arToLine({ deal: s.deal, no: Math.min(s.no, 1) }, a) / 100, -arToLine({ deal: s.deal, no: Math.min(s.no, 1) }, b) / 100] as const);
    p.best = got >= 0 ? got / 100 : null;
  }

  if (lead > 0) {
    p.mode = "lead";
    leadIn(s, ev, r, p);
    // The camera swings in round him as he comes to the next start.
    const e = lead * lead * (3 - 2 * lead);
    p.shot = swing(p.shot, p.him.at, (ev % 2 ? -1 : 1) * 1.35 * e, 1 + 0.25 * e);
    return p;
  }
  if (s.ph === AR_PH.over) return endPicture(p, end, won, s.best[AR_VAULT]! >= 0);
  if (show) {
    p.mode = "payoff";
    payoff(s, ev, show, p);
    return p;
  }
  if (ev === AR_SPRINT) sprintNow(s, p);
  else if (ev === AR_LONG) longNow(s, p);
  else if (ev === AR_HIGH) highNow(s, p);
  else if (ev === AR_HAMMER) hammerNow(s, p);
  else vaultNow(s, p);
  return p;
}

/* ------------------------------------ Sprint ------------------------------------ */
/** How far through the beats he is: whole numbers are boots landing (0 is the first). */
export function arBeat(s: ArState): number {
  const t = s.beatT - s.k;
  const gap = t > 0 ? (s.beat ? s.deal.gaps[s.beat - 1]! : 26) : s.deal.gaps[s.beat]!;
  return s.beat - t / gap;
}
function sprintNow(s: ArState, p: ArPicture): void {
  const { deal } = s;
  const going = s.act === AR_DO.run;
  const y = START_Y + s.dist / 100_000;
  const b = going ? arBeat(s) : -1;
  // Where a perfect runner is at this point of the beat: the lights are laid out from there, so the one due is under his boot as it lands.
  const i = Math.floor(b);
  const f = b - i;
  const at = (n: number): number => (n < 0 ? 0 : (deal.nomAt[Math.min(deal.nomAt.length - 1, n + 1)] ?? 0) / 100_000);
  const nom = b < 0 ? at(0) * (going ? (b + 1) * (b + 1) : 0) : mix(at(i), at(i + 1), f);
  const first = Math.max(0, Math.ceil(b - 0.35));
  for (let n = 0; n < 13; n++) {
    const j = first + n;
    const ly = y + at(j) - nom;
    if (ly > LINE_Y - 1.2 || at(j) * 100_000 > 9_500_000) break;
    p.lamps.push({ x: SPRINT_X + (j % 2 ? -1 : 1) * 0.17, y: ly + 0.42, kind: Math.min(3, n), k: 1 });
  }
  const speed = s.v / 19_580;
  const trip = going ? clamp(1 - since(s, AR_EV.trip) / 22) : 0;
  const run = runPose(b / 2);
  let pose = going ? mixPose(AR_POSES.blocks, run, smooth(0, 1.6, b + 1)) : AR_POSES.blocks;
  if (s.lean >= 0 || s.dist > AR_TRACK - 120_000) pose = mixPose(pose, AR_POSES.dip, s.lean >= 0 ? smooth(0, 1, (s.dist - s.lean) / 120_000) : 0);
  p.him = { at: [SPRINT_X, y, 0], yaw: FACE_UP + trip * 0.16 * Math.sin(s.k * 0.7), pitch: trip * 15, roll: trip * 9 * Math.sin(s.k * 0.55), pose, wind: speed };
  p.shot = sprintShot(y);
  p.shot.fov = 38 + 2.5 * speed;
}

/* ----------------------------------- Long jump ----------------------------------- */
function longNow(s: ArState, p: ArPicture): void {
  const last = [...s.marks].reverse().find((m) => m >= 0);
  p.last = last === undefined ? null : last / 100;
  if (s.act === AR_DO.run) {
    const y = -arToLine(s, s.k) / 100;
    p.him = { at: [LONG_X, y - TOE, 0], yaw: FACE_UP, pitch: 0, roll: 0, pose: runPose(y / 4.1), wind: 0.4 + 0.6 * (s.v / 1000) };
    p.shot = mixShot(longRun(y), longOff(y), smooth(-9, -0.6, y));
    if (s.k > s.deal.runs[s.no]! && s.d && s.ang) {
      const far = arLongReach(s.drive, s.ang, s.deal.best) / 100;
      p.arc = { from: Math.max(0, y), far, rise: (far * Math.tan((s.ang / 100 / 180) * Math.PI)) / 4 };
      p.him.pose = mixPose(p.him.pose, AR_POSES.takeoff, smooth(-0.8, 0, y) * 0.5);
    }
    return;
  }
  longFlight(s, s.ak / s.flight, p);
  const q = smooth(0, 1, s.ak / s.flight);
  p.shot = mixShot(longOff(-s.gap / 100), { eye: [LONG_X + 2.3, -2.4, 2.75], look: [LONG_X - 0.1, 6, 1.3], fov: 39 }, q);
}
function longFlight(s: ArState, t: number, p: ArPicture): void {
  const from = -s.gap / 100;
  const to = s.mark / 100;
  const rise = ((to - from) * Math.tan((s.ang / 100 / 180) * Math.PI)) / 4 + 0.12;
  const toe = mix(from, to, t);
  const off = mix(TOE, 0.74, smooth(0.55, 1, t));
  p.him = {
    at: [LONG_X, toe - off, 4 * rise * t * (1 - t) - 0.22 * smooth(0.75, 1, t)], yaw: FACE_UP, pitch: 0, roll: 0,
    pose: t < 0.5 ? mixPose(AR_POSES.takeoff, AR_POSES.hang, smooth(0.12, 0.45, t)) : mixPose(AR_POSES.hang, AR_POSES.land, smooth(0.5, 0.9, t)), wind: 0.8,
  };
}

/* ----------------------------------- High jump ----------------------------------- */
function highNow(s: ArState, p: ArPicture): void {
  const k = s.act === AR_DO.set ? 0 : s.ak;
  standHigh(s, p, k);
  if (k <= AR_HJ_RUN) return;
  highFlight(s, (k - AR_HJ_RUN) / AR_HJ_FLY, p);
}
/** Him going over, `t` from the plant (0) to the mat (1). */
function highFlight(s: ArState, t: number, p: ArPicture): void {
  const { cam, path, reach } = highGround(s);
  // He goes ahead of the light, as on the run, so the thumb never covers him.
  const l = arLight({ path, reach }, AR_HJ_RUN + Math.min(1, t + 0.13) * AR_HJ_FLY);
  const depth = t < 0.5 ? mix(HIGH[1] - 1.16, HIGH[1], t * 2) : mix(HIGH[1], HIGH[1] + 1.7, t * 2 - 1);
  const g = arUnder(cam, l.x / 16, l.y / 16, depth);
  const side = s.deal.side;
  const over = smooth(0.1, 0.5, t);
  // The light is at his boot as he plants and at his hips over the bar.
  const pose = t < 0.3 ? mixPose(AR_POSES.takeoff, AR_POSES.arch, smooth(0.08, 0.3, t)) : AR_POSES.arch;
  p.him = { at: [g[0], depth, Math.max(0.02, g[2] - 0.98 * TALL * smooth(0, 0.4, t))], yaw: mix(Math.atan2(1, -side), -FACE_UP, over * 0.96), pitch: -18 * smooth(0.55, 1, t), roll: 0, pose: side > 0 ? pose : mirrorPose(pose), wind: 0.3 };
}

/* ------------------------------------- Hammer ------------------------------------- */
function hammerNow(s: ArState, p: ArPicture): void {
  p.him = { at: [RING[0], RING[1], 0.06], yaw: 0, pitch: 0, roll: 0, pose: AR_POSES.spin, wind: 0.7 };
  p.shot = HAMMER_SHOT;
  p.spin = clamp((s.w / 256 - 452) / 1428);
  if (s.act === AR_DO.spin) {
    hammerAt(s, s.th, p);
    return;
  }
  away(s, s.ak, p);
}
/** The ball on its way, `k` ticks after he let go; the camera goes with it. */
function away(s: ArState, k: number, p: ArPicture): void {
  const t = clamp(k / AR_HM_FLIGHT);
  const far = s.mark / 100;
  const way = (s.off / 65536) * Math.PI * 1.2 * -s.deal.dir;
  const at = (q: number): V => [RING[0] + Math.sin(way) * far * q, RING[1] + Math.cos(way) * far * q, 1.6 + 4 * (4 + far * 0.13) * q * (1 - q) - 1.5 * q];
  const turn = smooth(0, 10, k);
  p.him = { at: [RING[0], RING[1], 0.06], yaw: FACE_UP - 0.15 + (1 - turn) * 0.9 * s.deal.dir, pitch: 0, roll: 0, pose: mixPose(AR_POSES.spin, AR_POSES.release, turn), wind: 0.25 };
  p.ball = at(t);
  p.away = [];
  for (let i = 0; i <= 18; i++) p.away.push(at(Math.max(0, t - (18 - i) * 0.014)));
  const low: Shot = { eye: [RING[0] - 1.5, RING[1] - 3.05, 0.8], look: [RING[0] + 0.5, RING[1] + 2, 2.5], fov: 50 };
  const b = p.ball;
  const chase: Shot = { eye: [b[0] + 1.6, b[1] - 9, Math.max(2.4, b[2] + 1.4)], look: [b[0], b[1] + 6, Math.max(0.6, b[2] - 1.6)], fov: 44 };
  p.shot = mixShot(mixShot(HAMMER_SHOT, low, smooth(0, 9, k)), chase, smooth(20, 46, k));
  if (t >= 1) p.burst = { at: [b[0], b[1], 0.1], t: k - AR_HM_FLIGHT, kind: "sand" };
}

/* ----------------------------------- Pole vault ----------------------------------- */
function vaultNow(s: ArState, p: ArPicture): void {
  if (s.act === AR_DO.run) {
    const tip = BOX_Y - (s.box - s.k) * 0.12;
    const y = Math.min(tip, BOX_Y + 0.4) - 2.6;
    const down = smooth(AR_PV_LOCK, 4, s.box - s.k);
    p.him = { at: [VAULT[0], y, 0], yaw: FACE_UP, pitch: 0, roll: 0, pose: runWith(y / 4.1, AR_POSES.carry), wind: 1 };
    p.pole = carried(y, down);
    p.shot = mixShot(vaultRun(tip), VAULT_NEAR, smooth(-7, -1, tip - BOX_Y));
    return;
  }
  if (s.act === AR_DO.bend) {
    const t = clamp(s.ak / (s.deal.stiff + 3));
    bent(s, t, p);
    p.shot = mixShot(VAULT_NEAR, VAULT_SHOT, smooth(0.05, 0.7, t));
    return;
  }
  vaultFlight(s, s.ak / AR_PV_FLIGHT, p);
  // Up with him, so a low screen holds the bar as well as a tall one.
  const up = Math.max(0, p.him.at[2] + 0.5 - 2.6);
  p.shot = { ...VAULT_SHOT, eye: [VAULT_SHOT.eye[0], VAULT_SHOT.eye[1], VAULT_SHOT.eye[2] + up * 0.55], look: [VAULT_SHOT.look[0], VAULT_SHOT.look[1], 3 + up * 0.95] };
}
/** Hung from the bending pole, `t` from the plant (0) to the moment it is straight again (1). */
function bent(s: ArState, t: number, p: ArPicture): void {
  const up = smooth(0.15, 1, t);
  const y = mix(BOX_Y - 2.55, VAULT[1] - 1.35, smooth(0, 0.95, t));
  const z = mix(0.02, 1.95, up * up);
  const pose = t < 0.5 ? mixPose(AR_POSES.takeoff, AR_POSES.swing, smooth(0, 0.35, t)) : mixPose(AR_POSES.swing, AR_POSES.rock, smooth(0.45, 0.8, t));
  p.him = { at: [VAULT[0], y, z], yaw: FACE_UP, pitch: 0, roll: 0, pose, wind: 0.5 };
  const hands: V = [VAULT[0], y + mix(0.25, 0.42, up), z + mix(2, 1.72, up) * TALL];
  p.pole = planted(hands, 1.05 * (0.25 + 0.75 * (s.depth / 1000)) * Math.sin(Math.PI * clamp(t) ** 0.85));
}
/** Off the top of the pole, over (or into) the bar and down. */
function vaultFlight(s: ArState, t: number, p: ArPicture): void {
  const from: V = [VAULT[0], VAULT[1] - 1.35, 1.95];
  const top = s.energy / 100 - 0.72;
  const q = t / 0.5;
  const rise = Math.sin((Math.min(1, q) * Math.PI) / 2);
  const over: V = [VAULT[0], mix(from[1], VAULT_BAR_Y - 0.15, Math.min(1, q)), mix(from[2], top, rise)];
  const d = Math.max(0, t - 0.5) / 0.5;
  const at: V = t < 0.5 ? over : [VAULT[0], VAULT_BAR_Y - 0.15 + 2 * d, mix(top, 0.9, d * d)];
  p.him = { at, yaw: FACE_UP, pitch: 40 * d, roll: 0, pose: t < 0.5 ? mixPose(AR_POSES.rock, AR_POSES.fling, smooth(0.1, 0.42, t)) : mixPose(AR_POSES.fling, AR_POSES.land, smooth(0.6, 0.95, t)), wind: 0.4 };
  const lean = mix(0.35, -2.2, t);
  p.pole = planted([VAULT[0] + 0.25 * t, BOX_Y + lean - 0.5, 4.2 - 1.2 * t * t], 0);
}

/* ------------------------------------ The payoffs ------------------------------------ */
function payoff(s: ArState, ev: number, k: number, p: ArPicture): void {
  const slow = k / AR_SHOW;
  const good = s.ok === 1;
  if (ev === AR_SPRINT) {
    const y = LINE_Y + 0.6 + 2.4 * (1 - Math.exp(-k / 26));
    p.him = { at: [SPRINT_X, y, 0], yaw: FACE_UP, pitch: 0, roll: 0, pose: mixPose(mixPose(AR_POSES.dip, runPose(y / 4.1), smooth(6, 26, k)), AR_POSES.cheer, smooth(34, 52, k)), wind: 0.8 };
    p.shot = { eye: [SPRINT_X - 1.5, y + 4.7, 1], look: [SPRINT_X - 0.05, y, 1.45], fov: 33 };
    p.burst = { at: [SPRINT_X, LINE_Y + 0.4, 1.3], t: k, kind: "spark" };
  } else if (ev === AR_LONG) {
    if (good) {
      longFlight(s, Math.min(1, 0.9 + slow * 0.1), p);
      const y = s.mark / 100;
      p.last = y;
      p.burst = { at: [LONG_X, y + 0.1, 0.1], t: k * 0.6, kind: "sand" };
      p.shot = { eye: [LONG_X + 2 - slow * 0.3, y + 3.9, 1], look: [LONG_X - 0.15, y - 0.55, 1.35], fov: 38 };
    } else {
      const y = -s.gap / 100 + 2.2 * (1 - Math.exp(-k / 20));
      p.him = { at: [LONG_X, y, 0], yaw: FACE_UP, pitch: 0, roll: 0, pose: mixPose(runPose(y / 4.1), AR_POSES.ready, smooth(10, 34, k)), wind: 0.4 };
      p.shot = LONG_OFF;
    }
  } else if (ev === AR_HIGH) {
    const [x, y] = HIGH;
    const d = s.deal.side;
    const z = p.bar;
    p.shot = { eye: [x + d * 2.7, y - 3.7, 1.15], look: [x - d * 0.05, y, 2.15], fov: 37 };
    if (good) p.him = { at: [x - d * 0.15, y + 0.1 + slow * 0.22, z - 0.7 * TALL + 0.06 - slow * slow * 0.05], yaw: -FACE_UP, pitch: -6 - slow * 9, roll: 0, pose: d > 0 ? AR_POSES.arch : mirrorPose(AR_POSES.arch), wind: 0.3 };
    else {
      p.fallen = clamp(k / 26);
      p.him = { at: [x - d * 0.3, y + 2, 0.66], yaw: -FACE_UP - d * 0.3, pitch: 0, roll: 0, pose: AR_POSES.sat, wind: 0 };
    }
  } else if (ev === AR_HAMMER) {
    if (good) away(s, AR_HM_FLIGHT + k, p);
    else {
      p.him = { at: [RING[0], RING[1], 0.06], yaw: p.angle + FACE_UP + 2.4 * (1 - Math.exp(-k / 14)), pitch: 8, roll: 10 * Math.sin(k * 0.25), pose: AR_POSES.release, wind: 0.3 };
      p.shot = HAMMER_SHOT;
      const a = -s.ballTh * TURN;
      const out = Math.min(3.5, BALL_R + k * 0.25);
      p.ball = [RING[0] + out * Math.cos(a), RING[1] + out * Math.sin(a), Math.max(0.2, BALL_Z + k * 0.03 - k * k * 0.004)];
      p.burst = { at: [RING[0] + 3.5 * Math.cos(a), RING[1] + 3.5 * Math.sin(a), 1.5], t: k, kind: "spark" };
    }
  } else {
    const [x, y] = VAULT;
    const z = p.bar;
    if (good) {
      p.shot = { eye: [x + 2.8, y - 5.3, z - 3.1], look: [x, y + 0.1, z - 0.8], fov: 31 };
      p.him = { at: [x - 0.1, y + 0.25 + slow * 0.25, z - 0.55 - slow * slow * 0.05], yaw: FACE_UP + 0.1, pitch: slow * 10, roll: 0, pose: AR_POSES.fling, wind: 0.3 };
      p.pole = planted([x + 0.25, y - 2.1 - slow * 0.6, 4.8 - slow * 0.3], 0);
    } else {
      const cleared = s.energy > 0;
      p.shot = mixShot(VAULT_SHOT, END_SHOT, smooth(0, 40, k));
      p.fallen = cleared ? clamp(k / 30) : 0;
      p.him = { at: [x - 0.1, cleared ? y + 1.5 : BOX_Y - 1.6, cleared ? 0.9 : 0.02], yaw: cleared ? -FACE_UP + 0.3 : FACE_UP, pitch: 0, roll: 0, pose: cleared ? AR_POSES.sat : AR_POSES.ready, wind: 0 };
    }
  }
}

function endPicture(p: ArPicture, end: number, won: boolean, cleared: boolean): ArPicture {
  const [x, y] = VAULT;
  p.mode = "end";
  p.mood = won ? 1 : -1;
  p.fallen = won ? 0 : 1;
  p.bar = won ? p.bar : 0;
  const breath = Math.sin(end * 2.4) * 0.03;
  // Spring from the vault mat and take the weight back on landing. A saved
  // last vault buys a moment looking up at the bar before sitting back.
  const jump = clamp(end / 0.7);
  const impact = smooth(0.64, 0.74, end) - smooth(0.74, 0.98, end);
  const glance = cleared && !won ? smooth(0, 0.35, end) - smooth(0.8, 1.5, end) : 0;
  p.him = won
    ? { at: [x, y + 1.5, 0.92 + 1.3 * jump * (1 - jump) - 0.07 * impact], yaw: -FACE_UP + 0.12, pitch: 0, roll: 0, pose: AR_POSES.cheer, wind: 0.2 }
    : { at: [x - 0.1, y + 1.5, 0.9], yaw: -FACE_UP + 0.3, pitch: breath * 30 - 8 * glance, roll: 0, pose: AR_POSES.sat, wind: 0 };
  const e = smooth(0, 1.4, end);
  p.shot = mixShot({ ...END_SHOT, eye: [x + 2.4, y - 4.6, 2.2], fov: 46 }, END_SHOT, e);
  if (won) p.burst = { at: [x, y + 0.5, 4.2], t: end * 60, kind: "spark" };
  return p;
}
