/**
 * How Swerve's race is seen (swerveRev 6 and 7; display only): it reads the sim's states and never writes to one.
 *
 *  - `svrSee` turns the sim's 60 ticks a second into one smooth picture at whatever rate the screen draws: it keeps the last few
 *    states and shows the ship, the course and the camera at an even clock between them, so an uneven frame never shows as a jump.
 *  - The camera's place comes from the sim (the stick is read on it); here it only leans with a roll and pulls back with speed.
 *  - `drawSvrOverlay` is the layer over the world in 3D and in 2D: the way done, the speed, the two thumbs and the boost ring.
 *  - `drawSvrWorld` is the whole world in 2D, for a phone with no 3D, Battery saver or reduced motion. A rock's outline
 *    here is worked out from the very shape the sim hits.
 */
import { drawGhostFigure, liveRivalsNow, rivalGhostNow } from "./courseGhosts.renderer";
import type { CanvasSize } from "./engine";
import { actionImage } from "./actionArt";
import { foldFoot } from "./actionFoot.renderer";
import { hudInWorld, noteHud } from "./hudPlacement";
import {
  cameraMatrices,
  project,
  type CameraMatrices,
  type CameraPose,
  type Vec3,
} from "@/lib/three/projection";
import {
  SVR_RIDGE,
  SVR_SLOT,
  svrCourse,
  svrLevels,
  svrReach,
  SVR_CUTS,
  type SvrCourse,
  type SvrRock,
} from "./swerveRaceCourse";
import { svrFrame, svrNewReading, svrRead, SVR_SIGHT, type SvrReading } from "./swerveRace.sight";
import { svrAhead, svrBody, svrFly, SVR_RUN_TICKS, SVR_STICK, type SvrState } from "./swerveRace";

const M = 65536,
  MSU = 65536 / 60;
export const SVR_FONT = "'Archivo', system-ui, sans-serif";
export const SVR_GOLD = "#FFC83D"; // design-lint-ignore: game art
const TAU = Math.PI * 2;
const clamp = (v: number, a = 0, b = 1): number => Math.max(a, Math.min(b, v));
const mix = (a: number, b: number, t: number): number => a + (b - a) * t;
const smooth = (a: number, b: number, v: number): number => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
type V = [number, number, number];
const lerp = (a: readonly number[], b: readonly number[], t: number): V => [
  mix(a[0]!, b[0]!, t),
  mix(a[1]!, b[1]!, t),
  mix(a[2]!, b[2]!, t),
];
const add = (a: V, b: V, k = 1): V => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const unit = (a: V): V => {
  const l = Math.hypot(a[0], a[1], a[2]) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};
const cross = (a: V, b: V): V => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
/** The course's x runs right as it is flown into z; the scene is right-handed, so x is mirrored on the way in. */
export const svrScene = (p: readonly number[]): V => [-p[0]!, p[1]!, p[2]!];

/** The two thumbs as the stage has them, for the rings (CSS px in the play area). */
export interface SvrThumbs {
  /** The stick: where it was put down, where the thumb is; absent when it is up. */
  stick: { x: number; y: number; tx: number; ty: number } | null;
  /** The engine thumb: where it rests, how far a flick has gone; absent when it is up. */
  engine: { x: number; y: number; dx: number; dy: number } | null;
}
/** What is shown this frame, in metres and unit vectors of the sim's own space. */
export interface SvrShown {
  s: SvrState;
  course: SvrCourse;
  /** The moment shown (ticks, with a fraction). */
  at: number;
  p: V;
  n: V;
  r: V;
  u: V;
  /** Its course and speed (m/s). */
  c: V;
  v: number;
  eye: V;
  look: V;
  up: V;
  right: V;
  ahead: V;
  fov: number;
  /** 0–1: the boost, the engine's flame, a burn, the hold after a hit. */
  boost: number;
  flame: number;
  burn: number;
  down: number;
  /** Seconds since the last hit; 99 when there has been none. */
  hitAge: number;
}
interface Word {
  text: string;
  at: number;
  gold: boolean;
}
/** How long the end plays before the round goes on (ms): the ship away through the ring, or the engine dying with the clock. */
export const SVR_END_MS = { win: 3600, loss: 3400 } as const;
export interface SvrView {
  thumbs: SvrThumbs;
  shown: SvrShown | null;
  /** A picture that stands still (the intro still, a reveal, a check): the state as it is, with no easing. */
  still: boolean;
  /** The first seconds name the two thumbs. */
  named: boolean;
  buf: SvrState[];
  at: number;
  now: number;
  lean: number;
  pull: number;
  flame: number;
  boost: number;
  burn: number;
  shake: number;
  trail: { t: number; l: V; r: V; on: number }[];
  words: Word[];
  cueTick: number;
  hitAt: number;
  /** The last flick the sim took, for keys, demos and replays, which have no thumb on the glass: when, and which way. */
  flicked: { at: number; x: number; y: number };
  size: CanvasSize;
  /** Seconds since the race ended (the sim has stopped; the ship has not). */
  over: number;
  /** swerveRev 7: the lines, the gap and the rocks in the way (swerveRace.sight.ts). */
  read: SvrReading;
}
export const svrNewView = (still = false): SvrView => ({
  thumbs: { stick: null, engine: null },
  shown: null,
  still,
  named: true,
  buf: [],
  at: 0,
  now: 0,
  lean: 0,
  pull: 0,
  flame: 0,
  boost: 0,
  burn: 0,
  shake: 0,
  trail: [],
  words: [],
  cueTick: -1,
  hitAt: -999,
  flicked: { at: -999, x: 0, y: 0 },
  over: 0,
  read: svrNewReading(),
  size: { width: 390, height: 792 },
});

/** What a tick's cue says over the ship. */
function heard(view: SvrView, s: SvrState): void {
  if (s.tick === view.cueTick) return;
  view.cueTick = s.tick;
  const say = (text: string, gold = true): void => {
    view.words.push({ text, at: s.tick, gold });
    if (view.words.length > 3) view.words.shift();
  };
  // (swerveRev 7 leaves out the scraps: a word is for something worth reading.)
  const paid = Math.round(s.pay / MSU),
    pay = s.svr >= 7 && paid < 3 ? 0 : paid;
  if (s.cue === 2 && pay > 0) say(`Roll +${pay}`);
  else if (s.cue === 3 && pay > 0) say(`Flip +${pay}`);
  // A run of short burns says it once; from swerveRev 7 the engine pad says it.
  else if (
    s.svr < 7 &&
    s.cue === 1 &&
    !view.words.some((w) => w.text === "Burn" && s.tick - w.at < 150)
  )
    say("Burn");
  else if (s.svr < 7 && s.cue === 6) say("Boost");
  else if (s.cue === 7) {
    view.hitAt = s.tick;
  }
  if (s.cue === 11) view.flicked = { at: s.tick, x: s.rollDir, y: 0 };
  else if (s.cue === 12) view.flicked = { at: s.tick, x: 0, y: -1 };
  else if (s.cue === 6) view.flicked = { at: s.tick, x: 0, y: 1 };
}

/** This frame's picture of the race. `now` in ms. */
export function svrSee(view: SvrView, state: SvrState, now: number): SvrShown {
  const buf = view.buf,
    newest = buf.at(-1);
  if (
    !newest ||
    state.tick < newest.tick ||
    state.seed !== newest.seed ||
    state.tick > newest.tick + 60
  ) {
    buf.length = 0;
    view.trail.length = 0;
    view.words.length = 0;
    view.cueTick = -1;
    view.hitAt = -999;
    view.flicked.at = -999;
    view.over = 0;
    view.read = svrNewReading();
    view.at = state.tick;
    view.now = now;
  }
  if (buf.at(-1) !== state) {
    buf.push(state);
    if (buf.length > 16) buf.shift();
    heard(view, state);
    const b = svrBody(state),
      hop = b.hop / M,
      p: V = [
        state.x / M + (state.hx / M) * hop,
        state.y / M + (state.hy / M) * hop,
        state.z / M + (state.hz / M) * hop,
      ];
    const n = b.n.map((q) => q / M) as V,
      r = b.r.map((q) => q / M) as V,
      tail = add(p, n, -1.25);
    view.trail.push({
      t: state.tick,
      l: add(tail, r, -2.95),
      r: add(tail, r, 2.95),
      on: state.holdT ? 0 : state.engine ? 0.5 : 1,
    });
    if (view.trail.length > 46) view.trail.shift();
  }
  const dt = clamp(now - view.now, 0, 120);
  view.now = now;
  if (view.still) view.at = state.tick;
  else {
    // An even clock a little behind the newest tick; how uneven the frames are never reaches the picture.
    view.at += (dt * 60) / 1000;
    const off = state.tick - 0.8 - view.at;
    view.at = clamp(
      Math.abs(off) > 8 ? state.tick - 0.8 : view.at + off * 0.07,
      state.tick - 4,
      state.tick,
    );
  }
  let i = buf.length - 1;
  while (i > 0 && buf[i]!.tick > view.at) i--;
  const a = buf[i]!,
    b = buf[Math.min(buf.length - 1, i + 1)]!,
    k = b.tick > a.tick ? clamp((view.at - a.tick) / (b.tick - a.tick)) : 0;
  const A = svrBody(a),
    B = svrBody(b),
    of = (s: SvrState, h: number): V => [
      s.x / M + ((s.hx / M) * h) / M,
      s.y / M + ((s.hy / M) * h) / M,
      s.z / M + ((s.hz / M) * h) / M,
    ];
  const p = lerp(of(a, A.hop), of(b, B.hop), k),
    n = unit(lerp(A.n, B.n, k)),
    u = unit(lerp(A.u, B.u, k)),
    r = unit(cross(u, n));
  const ahead = unit(lerp([a.fx, a.fy, a.fz], [b.fx, b.fy, b.fz], k)),
    up0 = unit(lerp([a.ux, a.uy, a.uz], [b.ux, b.uy, b.uz], k)),
    right0 = unit(cross(up0, ahead));
  const anchor = lerp([a.ax / M, a.ay / M, a.az / M], [b.ax / M, b.ay / M, b.az / M], k),
    v = mix(a.speed, b.speed, k) / MSU,
    s = b,
    base = svrLevels(s.svr)[s.level].base;
  const ease = (from: number, to: number, ms: number): number =>
    view.still ? to : from + (to - from) * (1 - Math.exp(-dt / ms));
  // The lean of the picture: a share of the bank, and a little more through a roll. Eased, so a roll cut short by a hit never jerks it.
  const rolling = s.rollT
    ? Math.sin(Math.PI * (1 - s.rollT / svrFly(s.svr).roll)) * 0.2 * s.rollDir
    : 0;
  view.lean = ease(view.lean, (mix(a.bank, b.bank, k) / M) * TAU * 0.2 + rolling, 160);
  view.boost = ease(view.boost, s.boostT ? 1 : 0, s.boostT ? 160 : 380);
  view.pull = ease(view.pull, 3.4 * view.boost + clamp((v - base) / 40, -0.5, 1) * 2.2, 420);
  view.flame = ease(view.flame, s.engine && !s.holdT ? 1 : 0, s.engine ? 70 : 110);
  view.burn = ease(view.burn, s.burn ? 1 : 0, s.burn ? 90 : 260);
  const hitAge = view.hitAt > -900 ? Math.max(0, view.at - view.hitAt) / 60 : 99;
  const jolt = !view.still && hitAge < 0.45 ? Math.sin(hitAge * 62) * (0.45 - hitAge) * 1.1 : 0;
  const cl = Math.cos(view.lean),
    sl = Math.sin(view.lean),
    up = add([up0[0] * cl, up0[1] * cl, up0[2] * cl], right0, sl),
    right = unit(cross(up, ahead));
  // Thrown off a rock, the ship can go faster than the camera: well to a side, the picture goes with it, softly, so it is
  // never further than two thirds of the way to the edge.
  const along = (w: V): number => p.reduce((sum, q, j) => sum + (q - anchor[j]!) * w[j]!, 0),
    near = Math.max(8, 20.5 + view.pull + along(ahead)) / 20.5,
    wide = along(right0),
    past = Math.max(0, Math.abs(wide) - 3 * near),
    mid = add(
      anchor,
      right0,
      Math.sign(wide) * (past - 2 * near * (1 - Math.exp(-past / (2 * near)))),
    );
  const eye = add(add(add(mid, ahead, -(20.5 + view.pull)), up0, 6.1), right0, jolt),
    look = add(add(mid, ahead, 32), up0, 2.4);
  const course = svrCourse(s.seed, s.level, s.svr);
  // The race is over: through the ring it flies on and away while the camera falls back; out of time the engine dies and it coasts.
  if (s.done || s.tick >= SVR_RUN_TICKS) {
    if (!view.still && view.at > state.tick - 1.2) view.over += dt / 1000;
    const t = view.over,
      dir: V = [b.cx / M, b.cy / M, b.cz / M],
      slow = 1 - Math.exp(-t / 0.9),
      go = s.done ? v * t + 32 * t * t : v * 0.9 * slow,
      cam = v * 0.9 * slow;
    const on = (q: V, k2: number): void => {
      q[0] += dir[0] * k2;
      q[1] += dir[1] * k2;
      q[2] += dir[2] * k2;
    };
    on(p, go);
    on(eye, cam);
    on(look, cam);
    if (!s.done) view.flame = ease(view.flame, 0, s.far >= 0.9 * course.len ? 210 : 90);
  }
  view.shown = {
    s,
    course,
    at: view.at,
    p,
    n,
    r,
    u,
    c: unit(lerp([a.cx, a.cy, a.cz], [b.cx, b.cy, b.cz], k)),
    v,
    eye,
    look,
    up,
    right,
    ahead,
    fov: 70 + 9 * view.boost + clamp((v - base) / 40) * 3,
    boost: view.boost,
    flame: view.flame,
    burn: view.burn,
    down: s.holdT && s.holdN ? s.holdT / s.holdN : 0,
    hitAge,
  };
  if (state.svr >= 7) svrRead(view.read, state, eye, p, dt, view.still);
  return view.shown;
}
export function svrPose(q: SvrShown): CameraPose {
  return {
    eye: svrScene(q.eye) as Vec3,
    target: svrScene(q.look) as Vec3,
    up: svrScene(q.up) as Vec3,
    fovY: q.fov,
    near: 0.6,
    far: 4200,
  };
}
export const svrCamera = (q: SvrShown, size: CanvasSize): CameraMatrices =>
  cameraMatrices(svrPose(q), size.width, size.height);

/** Points on each chipped shape's skin for a rock of radius 1 (and one more for each coarser look), to find its outline from. */
const SKINS = new Map<string, Float64Array>();
function skinPoints(cut: number, turn: number, n: number): Float64Array {
  const key = `${cut}:${turn}:${n}`,
    had = SKINS.get(key);
  if (had) return had;
  const out = Array.from({ length: n }, (_, i): V => {
    const a = i * 2.39996323,
      y = 1 - (2 * (i + 0.5)) / n,
      q = Math.sqrt(1 - y * y),
      d: V = [Math.cos(a) * q, y, Math.sin(a) * q],
      far =
        svrReach(
          { r: M, cut, turn },
          Math.round(d[0] * M),
          Math.round(d[1] * M),
          Math.round(d[2] * M),
        ) / M;
    return [d[0] * far, d[1] * far, d[2] * far];
  });
  // The chipped faces' own edges and corners, where the outline is sharpest: along the line where two faces meet, from one
  // end to the other, and round each face's rim.
  const faces = SVR_CUTS[cut]!.map(([x, y, z, d]) => {
      const X = x / M,
        Z = z / M;
      return {
        n: (turn === 0
          ? [X, y / M, Z]
          : turn === 1
            ? [-Z, y / M, X]
            : turn === 2
              ? [-X, y / M, -Z]
              : [Z, y / M, -X]) as V,
        d: d / M,
      };
    }),
    dot3 = (a: V, b: V): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
    keep = (p: V): void => {
      if (Math.hypot(...p) <= 1.0005 && faces.every((f) => dot3(p, f.n) <= f.d + 0.0005))
        out.push(p);
    };
  const round = n < 100 ? 6 : 16;
  for (const [i, a] of faces.entries()) {
    const side = unit(cross(a.n, Math.abs(a.n[1]) > 0.8 ? [1, 0, 0] : [0, 1, 0])),
      other = cross(a.n, side),
      rim = Math.sqrt(Math.max(0, 1 - a.d * a.d));
    for (let k = 0; k < round; k++) {
      const t = (k * TAU) / round;
      keep(
        add(
          add([a.n[0] * a.d, a.n[1] * a.d, a.n[2] * a.d], side, rim * Math.cos(t)),
          other,
          rim * Math.sin(t),
        ),
      );
    }
    for (const b of faces.slice(i + 1)) {
      const c = dot3(a.n, b.n),
        w = 1 - c * c;
      if (w < 1e-6) continue;
      const p = (a.d - b.d * c) / w,
        q = (b.d - a.d * c) / w,
        at: V = [a.n[0] * p + b.n[0] * q, a.n[1] * p + b.n[1] * q, a.n[2] * p + b.n[2] * q],
        half = 1 - dot3(at, at);
      if (half <= 0) continue;
      const way = unit(cross(a.n, b.n)),
        most = Math.sqrt(half),
        ends = [-most, most];
      for (const f of faces) {
        if (f === a || f === b) continue;
        const s = dot3(f.n, way);
        if (Math.abs(s) > 1e-6) ends.push((f.d - dot3(f.n, at)) / s);
      }
      for (const t of ends) if (Math.abs(t) <= most + 1e-9) keep(add(at, way, t));
    }
  }
  const flat = new Float64Array(out.flat());
  SKINS.set(key, flat);
  return flat;
}
/** A rock's outline on the screen (CSS px, a convex shape), or null when it is behind the camera or off the picture. */
export function svrOutline(
  q: SvrShown,
  size: CanvasSize,
  k: Pick<SvrRock, "x" | "y" | "z" | "r" | "cut" | "turn">,
  points?: number,
): { x: number; y: number }[] | null {
  const f = unit(add(q.look, q.eye, -1)),
    right = unit(cross(q.up, f)),
    up = cross(f, right),
    foc = size.height / 2 / Math.tan((q.fov * Math.PI) / 360),
    r = k.r / 256;
  const e: V = [k.x / 256 - q.eye[0], k.y / 256 - q.eye[1], k.z / 256 - q.eye[2]],
    on = (v: V, w: V): number => v[0] * w[0] + v[1] * w[1] + v[2] * w[2],
    X = on(e, right),
    Y = on(e, up),
    Z = on(e, f);
  if (Z < r + 0.3) return null;
  const g = foc / Z,
    big = r * g * 1.25;
  if (Math.abs(X * g) - big > size.width / 2 || Math.abs(Y * g) - big > size.height / 2)
    return null;
  const px = r * g,
    skin = skinPoints(
      k.cut,
      k.turn,
      points ?? (px > 900 ? 3000 : px > 260 ? 1200 : px > 70 ? 420 : px > 18 ? 160 : 60),
    ),
    bins = px > 260 ? 180 : px > 70 ? 120 : px > 18 ? 72 : 40,
    cx = X * g,
    cy = Y * g;
  // The furthest point out at each angle round the middle, and then only the corners that stick out: the outline, in order.
  FAR.fill(-1, 0, bins);
  for (let i = 0; i < skin.length; i += 3) {
    const a = skin[i]! * r,
      b = skin[i + 1]! * r,
      c = skin[i + 2]! * r,
      z = foc / (Z + a * f[0] + b * f[1] + c * f[2]),
      x = (X + a * right[0] + b * right[1] + c * right[2]) * z - cx,
      y = (Y + a * up[0] + b * up[1] + c * up[2]) * z - cy,
      l = x * x + y * y,
      // An angle from 0 to 4 without a square root or a tangent.
      t = y / (Math.abs(x) + Math.abs(y) || 1),
      at = Math.min(bins - 1, (((x < 0 ? 2 - t : y < 0 ? 4 + t : t) * bins) / 4) | 0);
    if (l > FAR[at]!) {
      FAR[at] = l;
      OUT_X[at] = x;
      OUT_Y[at] = y;
    }
  }
  const out: { x: number; y: number }[] = [];
  let start = 0;
  for (let i = 1; i < bins; i++) if (FAR[i]! > FAR[start]!) start = i;
  // From the furthest point of all, which is a corner for certain, once round and back to it.
  for (let i = 0; i <= bins; i++) {
    const at = (start + i) % bins;
    if (FAR[at]! < 0) continue;
    const x = OUT_X[at]!,
      y = OUT_Y[at]!;
    while (out.length > 1) {
      const p = out[out.length - 1]!,
        q = out[out.length - 2]!;
      if ((p.x - q.x) * (y - q.y) - (p.y - q.y) * (x - q.x) > 0) break;
      out.pop();
    }
    out.push({ x, y });
  }
  out.pop();
  for (const q of out) {
    q.x += size.width / 2 + cx;
    q.y = size.height / 2 - (q.y + cy);
  }
  return out;
}
/** The outline's working room: the furthest point at each angle, and how far (squared). */
const FAR = new Float64Array(180),
  OUT_X = new Float64Array(180),
  OUT_Y = new Float64Array(180);

/* ----------------------------------- the layer over the world ------------------------------------ */

/** Where the thumbs rest, from the foot and the sides of the play area. */
export const SVR_THUMB = { side: 84, foot: 84, r: 40 } as const;
const text = (
  ctx: CanvasRenderingContext2D,
  t: string,
  x: number,
  y: number,
  px: number,
  colour: string,
  align: CanvasTextAlign = "center",
  weight = 800,
): void => {
  ctx.font = `${weight} ${px}px ${SVR_FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = "middle";
  ctx.lineJoin = "round";
  ctx.lineWidth = Math.max(3, px * 0.2);
  ctx.strokeStyle = "rgba(16,6,40,0.72)";
  ctx.strokeText(t, x, y);
  ctx.fillStyle = colour;
  ctx.fillText(t, x, y);
};

/** The way done, the speed, the words, the way back, the thumbs. */
export function drawSvrOverlay(
  ctx: CanvasRenderingContext2D,
  view: SvrView,
  size: CanvasSize,
  /** The 3D picture under this layer, when there is one. */
  scene?: HTMLCanvasElement,
): void {
  const q = view.shown;
  if (!q) return;
  const { s } = q,
    W = size.width,
    H = size.height,
    done = s.done ? 1 : s.far / q.course.len;
  ctx.save();
  // A hit: the light of it, gone in a tenth of a second or two.
  if (s.svr >= 7) drawHit(ctx, q, W, H);
  else if (q.hitAge < 0.28) {
    ctx.fillStyle = `rgba(255,236,214,${(0.5 * (1 - q.hitAge / 0.28)).toFixed(3)})`;
    ctx.fillRect(0, 0, W, H);
  }
  // The strip under the stage: the world alone, before the thumbs' marks and words are laid on it.
  foldFoot(ctx, size, scene ? [scene, ctx.canvas] : undefined);
  noteHud({ label: "Way flown", value: `${Math.floor(done * 100)}%`, main: true, bar: done });
  noteHud({ label: "Speed", value: `${Math.round(q.v)} m/s` });
  noteHud({ label: "Hits", value: String(s.crashes) });
  if (hudInWorld()) {
    const x = 20,
      w = W - 40,
      y = 18;
    ctx.lineCap = "round";
    ctx.lineWidth = 7;
    ctx.strokeStyle = "rgba(16,6,40,0.66)";
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + w, y);
    ctx.stroke();
    ctx.lineWidth = 3;
    ctx.strokeStyle = "rgba(214,204,255,0.42)";
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + w, y);
    ctx.stroke();
    ctx.lineWidth = 4;
    ctx.strokeStyle = SVR_GOLD;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.max(1, w * done), y);
    ctx.stroke();
    for (const p of q.course.parts)
      if (p.from) {
        const u = x + (w * p.from) / q.course.len;
        ctx.fillStyle = "rgba(16,6,40,0.9)";
        ctx.fillRect(u - 1, y - 3.5, 2, 7);
      }
    ctx.fillStyle = "#FFFFFF";
    ctx.beginPath();
    ctx.arc(x + w * done, y, 4.5, 0, TAU);
    ctx.fill();
    text(ctx, `${Math.round(q.v)}`, W / 2, H - 74, 30, s.boostT ? SVR_GOLD : "#FFFFFF");
    text(ctx, "m/s", W / 2, H - 50, 12, "#D6CCFF", "center", 700);
  }
  const cam = svrCamera(q, size);
  if (s.svr >= 7 && view.over <= 0) drawReading(ctx, view.read, q, cam, size);
  // What the last move did, rising off the ship: only the newest, so no two ever lie on each other.
  const at = project(cam, svrScene(q.p));
  for (const w of view.over > 0 || (s.svr >= 7 && s.holdT) ? [] : view.words.slice(-1)) {
    const age = (q.at - w.at) / 60;
    if (age < 0 || age > 0.95) continue;
    ctx.globalAlpha = clamp(age / 0.08) * clamp((0.95 - age) / 0.35);
    // swerveRev 7: over the speed it has just gone into, clear of the lines ahead of the ship.
    const low = s.svr >= 7;
    text(
      ctx,
      w.text,
      low ? W / 2 : clamp(at.x, 70, W - 70),
      low ? H - 112 - age * 8 : clamp(at.y - 62 - age * 26, 60, H - 150),
      21,
      w.gold ? SVR_GOLD : "#FFFFFF",
    );
  }
  ctx.globalAlpha = 1;
  // Off the way, in the dust: an arrow back.
  const wide = svrLevels(s.svr)[s.level].wide;
  if (!s.done && !s.holdT && view.over <= 0 && s.off / 256 > wide * 0.85) {
    const t = svrAhead(q.course, s, 40).map((n) => n / 256) as V,
      d = unit(add(t, q.p, -1)),
      f = q.ahead,
      dx = d[0] * q.right[0] + d[1] * q.right[1] + d[2] * q.right[2],
      dy = d[0] * q.up[0] + d[1] * q.up[1] + d[2] * q.up[2],
      z = d[0] * f[0] + d[1] * f[1] + d[2] * f[2];
    const g = Math.atan2(-dy, dx),
      k = clamp((s.off / 256 - wide * 0.85) / 8);
    if (z < 0.94) {
      ctx.save();
      ctx.globalAlpha = k;
      ctx.translate(
        W / 2 + Math.cos(g) * (W / 2 - 52),
        H * 0.36 + Math.sin(g) * Math.min(170, H * 0.17),
      );
      ctx.rotate(g);
      ctx.fillStyle = SVR_GOLD;
      ctx.strokeStyle = "rgba(16,6,40,0.8)";
      ctx.lineWidth = 4;
      ctx.lineJoin = "round";
      ctx.beginPath();
      ctx.moveTo(22, 0);
      ctx.lineTo(-8, -17);
      ctx.lineTo(-1, 0);
      ctx.lineTo(-8, 17);
      ctx.closePath();
      ctx.stroke();
      ctx.fill();
      ctx.restore();
    }
    ctx.globalAlpha = k;
    text(ctx, s.off / 256 > wide ? "In the dust" : "Come back", W / 2, 60, 16, "#FFFFFF");
    ctx.globalAlpha = 1;
  }
  if (s.holdT && s.svr >= 7) {
    // The hold, round the ship itself: the ring runs out and the ship is off.
    const k = clamp(s.holdT / Math.max(1, s.holdN)),
      x = clamp(at.x, 60, W - 60),
      hy = clamp(at.y, 110, H - 190);
    ctx.lineCap = "round";
    ctx.lineWidth = 11;
    ctx.strokeStyle = "rgba(16,6,40,0.66)";
    ctx.beginPath();
    ctx.arc(x, hy, 54, 0, TAU);
    ctx.stroke();
    ctx.lineWidth = 6;
    ctx.strokeStyle = "#FF6B5E"; // design-lint-ignore: game art
    ctx.beginPath();
    ctx.arc(x, hy, 54, -Math.PI / 2, -Math.PI / 2 + TAU * k);
    ctx.stroke();
    text(ctx, `Hit ${(s.holdT / 60).toFixed(1)} s`, x, hy - 76, 24, "#FFFFFF");
  } else if (s.holdT) text(ctx, `${(s.holdT / 60).toFixed(1)} s`, W / 2, H * 0.4, 26, "#FFFFFF");
  if (view.over > 0) {
    // The end, in the world: how it finished, over the picture.
    const k = smooth(0.05, 0.4, view.over),
      w = svrWords(s);
    ctx.globalAlpha = k;
    text(
      ctx,
      s.done ? "Finish" : "Out of time",
      W / 2,
      H * 0.125 - (1 - k) * 12,
      s.done ? 46 : 38,
      s.done ? SVR_GOLD : "#FFFFFF",
    );
    text(ctx, s.done ? w.big : `${w.big} ${w.small}`, W / 2, H * 0.125 + 44, 22, "#FFFFFF");
    if (s.done) text(ctx, w.small, W / 2, H * 0.125 + 72, 15, "#D6CCFF", "center", 700);
    ctx.globalAlpha = 1 - k;
  }
  if (view.over < 0.45) (s.svr >= 7 ? drawControls : drawThumbs)(ctx, view, q, size);
  ctx.restore();
}

/* ------------------------------ swerveRev 7: what can be read ------------------------------------- */

const PATH = [85, 225, 255] as const,
  BURN = [255, 200, 61] as const,
  RED = [255, 92, 78] as const; // design-lint-ignore: game art
/** From one colour to another by way of white, so that it never passes through grey. */
const hue = (a: readonly number[], b: readonly number[], t: number, alpha: number): string =>
  `rgba(${a
    .map((n, i) => Math.round(t < 0.5 ? mix(n, 255, t * 2) : mix(255, b[i]!, t * 2 - 1)))
    .join(",")},${alpha.toFixed(3)})`;

/** The red at the edges for as long as a hit holds the ship, and the light of the moment itself. */
function drawHit(ctx: CanvasRenderingContext2D, q: SvrShown, W: number, H: number): void {
  if (q.hitAge < 0.14) {
    ctx.fillStyle = `rgba(255,236,214,${(0.5 * (1 - q.hitAge / 0.14)).toFixed(3)})`;
    ctx.fillRect(0, 0, W, H);
  }
  const k = Math.max(q.s.holdT ? 1 : 0, clamp(1 - (q.hitAge - 0.3) / 0.4)) * clamp(q.hitAge / 0.05);
  if (k < 0.01 || q.hitAge > 9) return;
  const g = ctx.createRadialGradient(
    W / 2,
    H / 2,
    Math.min(W, H) * 0.42,
    W / 2,
    H / 2,
    Math.hypot(W, H) * 0.56,
  );
  g.addColorStop(0, "rgba(255,60,48,0)");
  g.addColorStop(1, `rgba(255,60,48,${(0.62 * k).toFixed(3)})`); // design-lint-ignore: game art
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
}
type Dot = { x: number; y: number; z: number };
/** A line in the world that narrows as it goes, in one piece: a dark casing, then its colour. */
function ribbon(
  ctx: CanvasRenderingContext2D,
  pts: readonly Dot[],
  wide: number,
  colour: string,
  k: number,
): void {
  const p = pts.filter(
    (q, i) => q.z > 1.5 && (!i || Math.hypot(q.x - pts[i - 1]!.x, q.y - pts[i - 1]!.y) > 0.6),
  );
  if (p.length < 2) return;
  const side = p.map((q, i) => {
    const a = p[Math.max(0, i - 1)]!,
      b = p[Math.min(p.length - 1, i + 1)]!,
      l = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    return {
      x: -(b.y - a.y) / l,
      y: (b.x - a.x) / l,
      w: mix(wide, wide * 0.55, i / (p.length - 1)) / 2,
    };
  });
  for (const [more, c] of [
    [2, `rgba(16,6,40,${(0.6 * k).toFixed(3)})`],
    [0, colour],
  ] as const) {
    ctx.fillStyle = c;
    ctx.beginPath();
    p.forEach((q, i) => {
      const e = side[i]!,
        x = q.x + e.x * (e.w + more),
        y = q.y + e.y * (e.w + more);
      if (i) ctx.lineTo(x, y);
      else ctx.moveTo(x, y);
    });
    for (let i = p.length - 1; i >= 0; i--)
      ctx.lineTo(
        p[i]!.x - side[i]!.x * (side[i]!.w + more),
        p[i]!.y - side[i]!.y * (side[i]!.w + more),
      );
    ctx.closePath();
    ctx.fill();
  }
}
/** The flight path, the nose, the turn a burn would buy, and the gap ahead. */
function drawReading(
  ctx: CanvasRenderingContext2D,
  R: SvrReading,
  q: SvrShown,
  cam: CameraMatrices,
  size: CanvasSize,
): void {
  const f = unit(add(q.look, q.eye, -1)),
    px = (p: V): Dot => {
      const o = project(cam, svrScene(p));
      return {
        x: o.x,
        y: o.y,
        z: (p[0] - q.eye[0]) * f[0] + (p[1] - q.eye[1]) * f[1] + (p[2] - q.eye[2]) * f[2],
      };
    };
  const line = (w: readonly V[]): Dot[] => {
    // From the ship's own nose, so a line never lies across the ship.
    const all: V[] = [[0, 0, 0], ...w],
      out: Dot[] = [];
    for (const p of all) if (Math.hypot(...p) > 4.2) out.push(px(add(q.p, p)));
    return out;
  };
  const path = line(R.path),
    burn = line(R.burn);
  ctx.save();
  if (R.gate && R.gateK > 0.02) drawGate(ctx, R, px, q);
  if (R.pathK > 0.02 && path.length > 1) {
    const k = R.pathK;
    // The turn being bought: everything between where it is going and where it would go.
    if (R.burnK > 0.02 && burn.length > 1 && [...path, ...burn].every((p) => p.z > 1.5)) {
      ctx.fillStyle = hue(BURN, RED, R.burnRed, 0.16 * R.burnK);
      ctx.beginPath();
      path.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
      for (const p of [...burn].reverse()) ctx.lineTo(p.x, p.y);
      ctx.closePath();
      ctx.fill();
    }
    // The path steps back a little while a burn is on offer: one line to look at.
    const a = k * (1 - 0.35 * R.burnK);
    ribbon(ctx, path, 6, hue(PATH, RED, R.red, a), a);
    mark(ctx, path.at(-1)!, hue(PATH, RED, R.red, a), R.red, a);
    if (R.burnK > 0.02 && burn.length > 1) {
      ribbon(ctx, burn, 7, hue(BURN, RED, R.burnRed, R.burnK), R.burnK);
      mark(ctx, burn.at(-1)!, hue(BURN, RED, R.burnRed, R.burnK), R.burnRed, R.burnK);
    }
  }
  // The nose: a short white needle with a head. It says where the ship points, and nothing about where it goes.
  if (!q.s.holdT && !q.s.flipT) {
    const a = px(add(q.p, q.n, 3.6)),
      b = px(add(q.p, q.n, 9.4));
    if (a.z > 1.5 && b.z > 1.5) {
      const l = Math.hypot(b.x - a.x, b.y - a.y),
        dx = l > 2 ? (b.x - a.x) / l : 0,
        dy = l > 2 ? (b.y - a.y) / l : -1,
        h = 7;
      for (const [w, c] of [
        [6, "rgba(16,6,40,0.6)"],
        [2.5, "#FFFFFF"],
      ] as const) {
        ctx.strokeStyle = c;
        ctx.lineWidth = w;
        ctx.lineJoin = "round";
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.moveTo(b.x - dx * h - dy * h * 0.75, b.y - dy * h + dx * h * 0.75);
        ctx.lineTo(b.x, b.y);
        ctx.lineTo(b.x - dx * h + dy * h * 0.75, b.y - dy * h - dx * h * 0.75);
        ctx.stroke();
      }
    }
  }
  ctx.restore();
  void size;
}
/** A line's end: a ring where the ship will be, or a cross where it will hit. */
function mark(ctx: CanvasRenderingContext2D, p: Dot, colour: string, red: number, k: number): void {
  if (p.z < 1.5) return;
  const r = clamp(420 / p.z, 6, 13);
  for (const [w, c] of [
    [6.5, `rgba(16,6,40,${(0.55 * k).toFixed(3)})`],
    [3, colour],
  ] as const) {
    ctx.lineWidth = w;
    ctx.strokeStyle = c;
    ctx.beginPath();
    if (red < 0.5) ctx.arc(p.x, p.y, r * (1 - red * 0.4), 0, TAU);
    else {
      const e = r * (0.6 + 0.6 * red);
      ctx.moveTo(p.x - e, p.y - e);
      ctx.lineTo(p.x + e, p.y + e);
      ctx.moveTo(p.x + e, p.y - e);
      ctx.lineTo(p.x - e, p.y + e);
    }
    ctx.stroke();
  }
}
/** The gap ahead: its frame and the move it asks for. Lit right through when the path goes through it, brightest when a flick now takes it. */
function drawGate(
  ctx: CanvasRenderingContext2D,
  R: SvrReading,
  px: (p: V) => Dot,
  q: SvrShown,
): void {
  const g = R.gate!,
    slot = g.kind === SVR_SLOT,
    F = svrFrame(g.kind, svrLevels(q.s.svr)[q.s.level].slot),
    at = (a: number, b: number): Dot => px(add(add(g.at, g.r, a), g.u, F.up + b)),
    box = [at(-F.w, -F.h), at(F.w, -F.h), at(F.w, F.h), at(-F.w, F.h)],
    k = R.gateK;
  if (box.some((p) => p.z < 2)) return;
  const trace = (): void => {
    ctx.beginPath();
    box.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
    ctx.closePath();
  };
  ctx.lineJoin = "round";
  if (R.lined > 0.02) {
    trace();
    ctx.fillStyle = `rgba(255,200,61,${(k * (0.16 * R.lined + 0.14 * R.now)).toFixed(3)})`;
    ctx.fill();
  }
  for (const [w, c] of [
    [8 + 2 * R.now, `rgba(16,6,40,${(0.6 * k).toFixed(3)})`],
    [
      4 + 2 * R.now,
      `rgba(255,${Math.round(200 + 40 * R.now)},${Math.round(61 + 120 * R.now)},${(k * (0.85 + 0.15 * R.lined)).toFixed(3)})`,
    ],
  ] as const) {
    trace();
    ctx.lineWidth = w;
    ctx.strokeStyle = c;
    ctx.stroke();
  }
  // Its move, over the frame, at a size that is read from the first.
  const top = { x: (box[2]!.x + box[3]!.x) / 2, y: Math.min(box[2]!.y, box[3]!.y) };
  ctx.globalAlpha = k;
  move(ctx, slot ? "roll" : "flip", top.x, top.y - 17, 11, "#FFFFFF");
  ctx.globalAlpha = 1;
}
/** The sign for a move: a roll goes round, a flip goes up and over, a boost goes down. */
function move(
  ctx: CanvasRenderingContext2D,
  kind: "roll" | "flip" | "boost",
  x: number,
  y: number,
  r: number,
  colour: string,
): void {
  for (const [w, c] of [
    [6, "rgba(16,6,40,0.72)"],
    [2.6, colour],
  ] as const) {
    ctx.strokeStyle = c;
    ctx.lineWidth = w;
    ctx.lineCap = ctx.lineJoin = "round";
    ctx.beginPath();
    if (kind === "roll") {
      // Both ways: a slot takes either.
      ctx.moveTo(x - r, y);
      ctx.lineTo(x + r, y);
      ctx.moveTo(x - r + 5, y - 5);
      ctx.lineTo(x - r, y);
      ctx.lineTo(x - r + 5, y + 5);
      ctx.moveTo(x + r - 5, y - 5);
      ctx.lineTo(x + r, y);
      ctx.lineTo(x + r - 5, y + 5);
    } else {
      const e = kind === "flip" ? 1 : -1;
      ctx.moveTo(x, y + e * r * 0.8);
      ctx.lineTo(x, y - e * r * 0.8);
      ctx.moveTo(x - 6, y - e * (r * 0.8 - 6));
      ctx.lineTo(x, y - e * r * 0.8);
      ctx.lineTo(x + 6, y - e * (r * 0.8 - 6));
    }
    ctx.stroke();
  }
}
/** The engine's own shape: a tall pad, not a second stick. Half its width and height. */
export const SVR_PAD = { w: 37, h: 46, r: 18 } as const;
const pad = (ctx: CanvasRenderingContext2D, x: number, y: number, grow = 0): void => {
  const w = SVR_PAD.w + grow,
    h = SVR_PAD.h + grow,
    r = SVR_PAD.r + grow;
  // From the top middle and round, so the boost fills it like a clock.
  ctx.beginPath();
  ctx.moveTo(x, y - h);
  ctx.arcTo(x + w, y - h, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x - w, y + h, r);
  ctx.arcTo(x - w, y + h, x - w, y - h, r);
  ctx.arcTo(x - w, y - h, x, y - h, r);
  ctx.closePath();
};
const around = (grow: number): number =>
  4 * (SVR_PAD.w + SVR_PAD.h + 2 * grow) - (8 - TAU) * (SVR_PAD.r + grow);

/** swerveRev 7: a stick with the ship on it, and an engine pad that says what it is doing and the one flick worth making. */
function drawControls(
  ctx: CanvasRenderingContext2D,
  view: SvrView,
  q: SvrShown,
  size: CanvasSize,
): void {
  const { s } = q,
    R = SVR_THUMB.r,
    y = size.height - SVR_THUMB.foot,
    st = view.thumbs.stick,
    en = view.thumbs.engine,
    F = svrFly(s.svr),
    read = view.read;
  /* Left: the nose. A ring to push out to, and the ship itself on the knob, turned the way it is pushed. */
  const lx = st ? st.x : SVR_THUMB.side,
    ly = st ? st.y : y,
    near = R * 0.72,
    kx = st ? st.tx : lx + (s.ea * near) / (256 * SVR_STICK),
    ky = st ? st.ty : ly - (s.eb * near) / (256 * SVR_STICK),
    push = Math.hypot(kx - lx, ky - ly);
  ctx.lineWidth = 2;
  ctx.strokeStyle = st ? "rgba(224,216,255,0.7)" : "rgba(224,216,255,0.45)";
  ctx.beginPath();
  ctx.arc(lx, ly, R + 8, 0, TAU);
  ctx.stroke();
  ctx.fillStyle = "rgba(224,216,255,0.6)";
  for (let i = 0; i < 4; i++) {
    const a = (i * TAU) / 4,
      c = Math.cos(a),
      n = Math.sin(a),
      o = R + 1;
    ctx.beginPath();
    ctx.moveTo(lx + c * (o + 3), ly + n * (o + 3));
    ctx.lineTo(lx + c * (o - 3) - n * 5, ly + n * (o - 3) + c * 5);
    ctx.lineTo(lx + c * (o - 3) + n * 5, ly + n * (o - 3) - c * 5);
    ctx.closePath();
    ctx.fill();
  }
  ctx.save();
  ctx.translate(kx, ky);
  // Turned the way the thumb pushes; straight up when it rests.
  ctx.rotate(push > 3 ? (Math.atan2(ky - ly, kx - lx) + Math.PI / 2) * clamp((push - 3) / 8) : 0);
  ctx.beginPath();
  ctx.moveTo(0, -18);
  ctx.lineTo(17, 11);
  ctx.lineTo(6, 8);
  ctx.lineTo(0, 13);
  ctx.lineTo(-6, 8);
  ctx.lineTo(-17, 11);
  ctx.closePath();
  ctx.lineJoin = "round";
  ctx.lineWidth = 5;
  ctx.strokeStyle = "rgba(16,6,40,0.66)";
  ctx.stroke();
  ctx.fillStyle = "#FFFFFF";
  ctx.fill();
  ctx.restore();
  text(ctx, "Nose", lx, ly + R + 24, 13, "#FFFFFF");

  /* Right: the engine. A pad with its flame, alight or out. Its rim fills with the boost. */
  const f = clamp(1 - (q.at - view.flicked.at) / 18),
    by = q.at < view.flicked.at ? 0 : Math.sin(Math.PI * f) * 22,
    rx = (en ? en.x : size.width - SVR_THUMB.side) + (en ? en.dx * 0.6 : view.flicked.x * by),
    ry = (en ? en.y : y) + (en ? en.dy * 0.6 : view.flicked.y * by),
    on = !!s.engine && !s.holdT,
    ready = s.charge >= F.boostFrom,
    // Gold only for a burn that ends in clear space.
    armed = read.burnK * (1 - read.burnRed);
  pad(ctx, rx, ry);
  ctx.fillStyle = on ? "rgba(40,120,210,0.72)" : "rgba(24,12,58,0.62)"; // design-lint-ignore: game art
  ctx.fill();
  if (armed > 0.02) {
    ctx.fillStyle = `rgba(255,200,61,${(0.5 * armed).toFixed(3)})`;
    ctx.fill();
  }
  ctx.lineWidth = 8;
  ctx.strokeStyle = "rgba(16,6,40,0.66)";
  pad(ctx, rx, ry, 3);
  ctx.stroke();
  ctx.lineWidth = 2;
  ctx.strokeStyle = on ? "rgba(255,255,255,0.9)" : "rgba(224,216,255,0.5)";
  pad(ctx, rx, ry);
  ctx.stroke();
  const rim = (share: number, colour: string, w: number): void => {
    const l = around(5);
    ctx.save();
    ctx.setLineDash([l * clamp(share), l * 2]);
    ctx.lineCap = "butt";
    ctx.lineWidth = w;
    ctx.strokeStyle = colour;
    pad(ctx, rx, ry, 5);
    ctx.stroke();
    ctx.restore();
  };
  if (s.boostT) rim(s.boostT / F.boostFor, "#FFFFFF", 5);
  else if (s.charge > 10) rim(s.charge / 1000, ready ? SVR_GOLD : "#55D6FF", 5); // design-lint-ignore: game art
  flame(ctx, rx, ry + 2, on, armed);
  text(ctx, "Engine", rx, Math.min(ry + SVR_PAD.h + 18, size.height - 9), 13, "#FFFFFF");

  /* Over the pad, one thing at a time: what it is doing, or the one flick worth making now. */
  const say: [string, string, "roll" | "flip" | "boost" | null] | null = s.holdT
    ? null
    : read.now > 0.5 && read.gate
      ? read.gate.kind === SVR_SLOT
        ? ["Roll", "#FFFFFF", "roll"]
        : ["Flip", "#FFFFFF", "flip"]
      : armed > 0.5
        ? ["Burn", SVR_GOLD, null]
        : s.boostT
          ? ["Boost", "#FFFFFF", null]
          : ready && s.engine && read.red < 0.3
            ? ["Boost", SVR_GOLD, "boost"]
            : !s.engine
              ? ["Drift", "#D6CCFF", null]
              : null;
  if (say) {
    const ty = ry - SVR_PAD.h - 24;
    text(ctx, say[0], rx + (say[2] ? 13 : 0), ty, 17, say[1]);
    if (say[2]) move(ctx, say[2], rx - 24, ty, 9, say[1]);
  }
}
/** The flame on the pad: alight, or its outline alone. */
function flame(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  on: boolean,
  armed: number,
): void {
  const shape = (k: number, dy = 0): void => {
    const at = (a: number, b: number): [number, number] => [x + a * k, y + dy + b * k];
    ctx.beginPath();
    ctx.moveTo(...at(3, -25));
    // Down the right, round the foot, up to the small tongue on the left and back into the tall one.
    ctx.bezierCurveTo(...at(4, -14), ...at(17, -8), ...at(16, 7));
    ctx.bezierCurveTo(...at(15, 17), ...at(8, 22), ...at(0, 22));
    ctx.bezierCurveTo(...at(-10, 22), ...at(-16, 15), ...at(-16, 5));
    ctx.bezierCurveTo(...at(-16, -2), ...at(-13, -7), ...at(-11, -11));
    ctx.bezierCurveTo(...at(-9, -7), ...at(-8, -4), ...at(-5, -3));
    ctx.bezierCurveTo(...at(-6, -12), ...at(-2, -19), ...at(3, -25));
    ctx.closePath();
  };
  shape(1);
  ctx.lineJoin = "round";
  ctx.lineWidth = 2.5;
  if (on) {
    ctx.fillStyle = "#FF8A1F"; // design-lint-ignore: game art
    ctx.fill();
    shape(0.55, 8);
    ctx.fillStyle = "#FFF3B8"; // design-lint-ignore: game art
    ctx.fill();
  } else {
    ctx.strokeStyle = armed > 0.5 ? "#FFFFFF" : "rgba(224,216,255,0.75)";
    ctx.stroke();
  }
}

function drawThumbs(
  ctx: CanvasRenderingContext2D,
  view: SvrView,
  q: SvrShown,
  size: CanvasSize,
): void {
  const { s } = q,
    W = size.width,
    H = size.height,
    R = SVR_THUMB.r,
    y = H - SVR_THUMB.foot,
    st = view.thumbs.stick,
    en = view.thumbs.engine;
  const knob = (x: number, ky: number, on: boolean): void => {
    const g = ctx.createRadialGradient(x - 5, ky - 7, 2, x, ky, 19);
    g.addColorStop(0, on ? "rgba(255,255,255,0.98)" : "rgba(255,255,255,0.5)");
    g.addColorStop(1, on ? "rgba(178,166,222,0.92)" : "rgba(178,166,222,0.34)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, ky, 17, 0, TAU);
    ctx.fill();
  };
  // Left: where the nose points.
  const lx = st ? st.x : SVR_THUMB.side,
    ly = st ? st.y : y;
  ctx.lineWidth = 2;
  ctx.strokeStyle = st ? "rgba(224,216,255,0.6)" : "rgba(224,216,255,0.36)";
  ctx.beginPath();
  ctx.arc(lx, ly, R + 8, 0, TAU);
  ctx.stroke();
  // With no thumb on the glass (keys, a demo, a replay) the knobs show what the sim holds.
  const near = R * 0.72,
    held = !st && (s.sa !== 0 || s.sb !== 0);
  knob(
    st ? st.tx : lx + (s.ea * near) / (256 * SVR_STICK),
    st ? st.ty : ly - (s.eb * near) / (256 * SVR_STICK),
    !!st || held,
  );
  // Right: the engine, with the boost ring round it. Gold once there is enough to spend.
  const rx = en ? en.x : W - SVR_THUMB.side,
    ry = en ? en.y : y,
    full = s.charge / 1000,
    ready = s.charge >= svrFly(s.svr).boostFrom;
  ctx.lineCap = "round";
  ctx.lineWidth = 9;
  ctx.strokeStyle = "rgba(16,6,40,0.62)";
  ctx.beginPath();
  ctx.arc(rx, ry, R + 8, 0, TAU);
  ctx.stroke();
  if (s.boostT) {
    const k = clamp(s.boostT / svrFly(s.svr).boostFor);
    ctx.lineWidth = 6;
    ctx.strokeStyle = "#FFFFFF";
    ctx.beginPath();
    ctx.arc(rx, ry, R + 8, -Math.PI / 2, -Math.PI / 2 + TAU * k);
    ctx.stroke();
  }
  if (full > 0.01) {
    ctx.lineWidth = 6;
    ctx.strokeStyle = ready ? SVR_GOLD : "#55D6FF";
    ctx.beginPath();
    ctx.arc(rx, ry, R + 8, -Math.PI / 2, -Math.PI / 2 + TAU * full);
    ctx.stroke();
  }
  // The mark the ring has to pass before it can be spent.
  const g = -Math.PI / 2 + (TAU * svrFly(s.svr).boostFrom) / 1000;
  ctx.lineWidth = 2;
  ctx.strokeStyle = "rgba(255,255,255,0.7)";
  ctx.beginPath();
  ctx.moveTo(rx + Math.cos(g) * (R + 3), ry + Math.sin(g) * (R + 3));
  ctx.lineTo(rx + Math.cos(g) * (R + 13), ry + Math.sin(g) * (R + 13));
  ctx.stroke();
  const f = clamp(1 - (q.at - view.flicked.at) / 18),
    throwBy = q.at < view.flicked.at ? 0 : Math.sin(Math.PI * f) * 30;
  knob(
    rx + (en ? en.dx : view.flicked.x * throwBy),
    ry + (en ? en.dy : view.flicked.y * throwBy),
    !!s.engine && !s.holdT,
  );
  if (view.named) {
    const a = view.still ? 1 : 1 - smooth(6, 7.5, q.at / 60);
    if (a > 0.01) {
      ctx.globalAlpha = a;
      text(ctx, "Nose", lx, ly + R + 24, 13, "#FFFFFF");
      text(ctx, "Engine", rx, ry + R + 24, 13, "#FFFFFF");
      ctx.globalAlpha = 1;
    }
  }
}

/* --------------------------------------- the world in 2D ----------------------------------------- */

/** The drawn ship's length and half span (m), on the hull the sim tests (SVR_HULL): nose, tail, wing tip. The 3D ship is built on them too. */
export const SVR_SHIP = { nose: 2.98, tail: -2.68, half: 3.12 } as const;
/** Three of the ship's faces a side: corners in metres [across, up, ahead], and its colour. */
const HULL: readonly { p: readonly V[]; c: string }[] = [-1, 1].flatMap((e) => [
  {
    p: [
      [0, 0.34, SVR_SHIP.nose],
      [e * 1.6, 0.3, 0.7],
      [e * 1.5, 0.35, -1.9],
      [0, 0.55, -1.7],
    ] as V[],
    c: "#FFB02E",
  },
  {
    p: [
      [e * 1.6, 0.3, 0.7],
      [e * SVR_SHIP.half, -0.1, -0.75],
      [e * 3.05, -0.1, -1.7],
      [e * 1.5, 0.35, -1.9],
    ] as V[],
    c: "#F39A1C",
  },
  {
    p: [
      [0, -0.2, SVR_SHIP.nose],
      [e * SVR_SHIP.half, -0.16, -0.75],
      [e * 3.05, -0.16, -1.7],
      [0, -0.35, -1.7],
    ] as V[],
    c: "#A85410",
  },
  {
    p: [
      [e * 0.4, 0.55, -0.9],
      [e * 1.05, 0.5, -0.9],
      [e * 1.05, 0.2, SVR_SHIP.tail],
      [e * 0.4, 0.2, SVR_SHIP.tail],
    ] as V[],
    c: "#22335C",
  },
]); // design-lint-ignore: game art
export const SVR_SHIP_POINTS: readonly V[] = HULL.flatMap((h) => h.p);
const ROCKS = [
  "swerve/iron0",
  "swerve/iron1",
  "swerve/teal0",
  "swerve/teal1",
  "swerve/teal2",
] as const;
const VOID = "#1C0D45"; // design-lint-ignore: game art

/** The race in 2D: the same camera, the same rocks to the pixel, plainer light. */
export function drawSvrWorld(ctx: CanvasRenderingContext2D, view: SvrView, size: CanvasSize): void {
  const q = view.shown;
  if (!q) return;
  const { s, course: C } = q,
    W = size.width,
    H = size.height,
    cam = svrCamera(q, size);
  const f = unit(add(q.look, q.eye, -1)),
    px = (p: V): { x: number; y: number; z: number } => {
      const o = project(cam, svrScene(p));
      return {
        x: o.x,
        y: o.y,
        z: (p[0] - q.eye[0]) * f[0] + (p[1] - q.eye[1]) * f[1] + (p[2] - q.eye[2]) * f[2],
      };
    };
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, "#160A38");
  g.addColorStop(0.5, "#35187A");
  g.addColorStop(1, "#1A0C42"); // design-lint-ignore: game art
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  // Stars by direction, so the sky turns with the camera.
  ctx.fillStyle = "#FFFFFF";
  for (let i = 0; i < 260; i++) {
    const a = i * 2.39996,
      y = 1 - (2 * (i + 0.5)) / 260,
      r = Math.sqrt(1 - y * y),
      p = px([
        q.eye[0] + Math.cos(a) * r * 900,
        q.eye[1] + y * 900,
        q.eye[2] + Math.sin(a) * r * 900,
      ]);
    if (p.z > 1 && p.x > 0 && p.x < W && p.y > 0 && p.y < H) {
      ctx.globalAlpha = 0.3 + ((i * 0.618) % 1) * 0.6;
      ctx.fillRect(p.x, p.y, 1.6, 1.6);
    }
  }
  ctx.globalAlpha = 1;
  // The ways' lights, the marks at the slots and ridges, the finish.
  const lights = (): void => {
    for (let i = Math.max(0, s.part - 1); i < Math.min(C.parts.length, s.part + 3); i++)
      C.parts[i]!.ways.forEach((w, wi) =>
        w.len.forEach((len, j) => {
          const o = w.posts[j]!,
            n = Math.max(1, Math.round(len / 256 / 13));
          ctx.fillStyle = wi === 0 ? "#7DEBFF" : wi === 1 ? "#FFD666" : "#FF8CD8"; // design-lint-ignore: game art
          for (let k = 0; k < n; k++) {
            const t = (len * k) / n,
              p = px([
                (o.x + (w.dx[j]! * t) / M) / 256,
                (o.y + (w.dy[j]! * t) / M) / 256 - 2.4,
                (o.z + (w.dz[j]! * t) / M) / 256,
              ]);
            if (p.z < 3 || p.z > 260 || p.x < 0 || p.x > W || p.y < 0 || p.y > H) continue;
            const r = clamp(70 / p.z, 1.2, 4);
            ctx.globalAlpha = 0.85 * (1 - p.z / 280);
            ctx.beginPath();
            ctx.arc(p.x, p.y, r, 0, TAU);
            ctx.fill();
          }
        }),
      );
    ctx.globalAlpha = 1;
  };
  lights();
  const seen: { i: number; d: number }[] = [];
  C.rocks.forEach((k, i) => {
    const d =
      (k.x / 256 - q.eye[0]) * f[0] + (k.y / 256 - q.eye[1]) * f[1] + (k.z / 256 - q.eye[2]) * f[2];
    if (d > 1 && d < 560) seen.push({ i, d });
  });
  seen.sort((a, b) => b.d - a.d);
  const shipZ = px(q.p).z,
    foc = H / 2 / Math.tan((q.fov * Math.PI) / 360);
  let drawn = false;
  const ship = (): void => {
    drawn = true;
    if (!(s.holdT && q.hitAge < 0.05)) drawShip2d(ctx, q, px);
  };
  // The opponent in a ranked race: a ship of its own at its depth, under yours, washed in their colour.
  const g2 = s.done || s.tick >= SVR_RUN_TICKS ? null : rivalGhostNow(),
    gAt: V | null = g2 ? [g2.gx / 256, g2.gy / 256, (g2.gz ?? 0) / 256] : null,
    gz = gAt ? px(gAt).z : -1;
  let other = gz < 3;
  const ghost = (): void => {
    other = true;
    if (!g2 || !gAt) return;
    const v = (g2.vel ?? [0, 0, 0]) as V,
      n = Math.hypot(...v) > 256 ? unit(v) : q.n,
      r = unit(cross(q.u, n)),
      o = px(gAt),
      w = ((4.4 * H) / 2 / Math.tan((q.fov * Math.PI) / 360)) / o.z,
      clear = (Math.hypot(gAt[0] - q.p[0], gAt[1] - q.p[1], gAt[2] - q.p[2]) - 2) / 6;
    drawGhostFigure(ctx, { ...g2, clear }, { x: o.x - w, y: o.y - w, w: 2 * w, h: 2 * w }, (c) =>
      drawShip2d(c, { ...q, p: gAt, n, r, u: cross(n, r), flame: 0 }, px),
    );
  };
  for (const { i, d } of seen) {
    if (!other && d < gz) ghost();
    if (!drawn && d < shipZ) ship();
    const k = C.rocks[i]!,
      r = k.r / 256,
      how = s.svr >= 7 ? view.read.rocks.get(k.group) : undefined,
      near = smooth(4, 13, d - r + 2) * (how?.show ?? 1);
    if (near < 0.03 || (r * foc) / d < 1) continue;
    const line = svrOutline(q, size, k);
    if (!line) continue;
    const mid = px([k.x / 256, k.y / 256, k.z / 256]),
      big = (r * foc) / d,
      haze = smooth(120, 540, d),
      img = big > 5 ? actionImage(k.iron ? ROCKS[k.group % 2]! : ROCKS[2 + (k.group % 3)]!) : null;
    ctx.save();
    ctx.globalAlpha = near;
    ctx.beginPath();
    line.forEach((p, n) => (n ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
    ctx.closePath();
    ctx.fillStyle = k.iron ? "#5C4337" : "#332A48";
    ctx.fill(); // design-lint-ignore: game art
    if (img) {
      ctx.clip();
      ctx.translate(mid.x, mid.y);
      ctx.rotate(k.group * 1.7 + k.turn);
      const w = big * 1.2;
      ctx.drawImage(img, -w, -w, w * 2, w * 2);
      ctx.rotate(-k.group * 1.7 - k.turn);
      ctx.translate(-mid.x, -mid.y);
    }
    if (haze > 0.02) {
      ctx.globalAlpha = near * haze;
      ctx.fillStyle = VOID;
      ctx.beginPath();
      line.forEach((p, n) => (n ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
      ctx.fill();
    }
    if (how) {
      // In the way: its rim stays. Going to be hit, or just hit: red.
      ctx.beginPath();
      line.forEach((p, n) => (n ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
      ctx.closePath();
      if (how.red > 0.02) {
        ctx.globalAlpha = 0.3 * how.red;
        ctx.fillStyle = "#FF3C30"; // design-lint-ignore: game art
        ctx.fill();
      }
      ctx.globalAlpha = smooth(4, 13, d - r + 2) * Math.max(0.6 * (1 - how.show), how.red);
      ctx.strokeStyle = how.red > 0.3 ? "#FF5C4E" : "#8F7BE0"; // design-lint-ignore: game art
      ctx.lineWidth = how.red > 0.3 ? 2.5 : 1.5;
      ctx.stroke();
    }
    ctx.restore();
  }
  if (!other) ghost();
  if (!drawn) ship();
  for (const g of liveRivalsNow<SvrState>()) {
    const b = svrBody(g.run),
      vec = (v: readonly number[]): V => [v[0]! / M, v[1]! / M, v[2]! / M],
      n = vec(b.n),
      at = add(vec([g.run.x, g.run.y, g.run.z]), vec([g.run.hx, g.run.hy, g.run.hz]), b.hop / M),
      p = px(at);
    if (p.z < 8 || p.z > 1200) continue;
    // Their own ship, never smaller than can be seen.
    const size = Math.max(1, (p.z * 5) / (3 * foc)),
      half = (3.6 * size * foc) / p.z,
      flame = g.run.engine && !g.run.holdT && !g.run.done ? 1 : 0,
      theirs = { ...q, p: at, n: n.map((e) => e * size) as V, r: vec(b.r).map((e) => e * size) as V, u: vec(b.u).map((e) => e * size) as V, flame, boost: 0, burn: 0 };
    drawGhostFigure(ctx, g, { x: p.x - half, y: p.y - half, w: half * 2, h: half * 2 }, (c) => drawShip2d(c, theirs, px));
  }
  for (let i = Math.max(0, s.part - 1); i < Math.min(C.parts.length, s.part + 2); i++)
    for (const w of C.parts[i]!.ways)
      w.posts.forEach((o, j) => {
        // swerveRev 7 draws the next one's whole frame over the world instead (drawGate).
        if (s.svr >= 7 || !j || (o.kind !== SVR_SLOT && o.kind !== SVR_RIDGE)) return;
        ctx.strokeStyle = SVR_GOLD;
        ctx.lineWidth = 2;
        for (const c of svrMark(w.dx[j - 1]!, w.dy[j - 1]!, w.dz[j - 1]!, o)) {
          const p = c.map(px);
          if (p.some((e) => e.z < 4 || e.z > 200)) continue;
          ctx.globalAlpha = 1 - p[0]!.z / 220;
          ctx.beginPath();
          p.forEach((e, n) => (n ? ctx.lineTo(e.x, e.y) : ctx.moveTo(e.x, e.y)));
          ctx.stroke();
        }
      });
  ctx.globalAlpha = 1;
  const end = C.parts.at(-1)!.ways[0]!,
    o = end.posts.at(-1)!,
    at = end.nx.length - 1,
    m = unit([end.nx[at]!, end.ny[at]!, end.nz[at]!]),
    flat = Math.hypot(m[0], m[2]) || 1;
  ctx.strokeStyle = SVR_GOLD;
  ctx.lineWidth = 4;
  ctx.beginPath();
  let pen = false;
  for (let k = 0; k <= 40; k++) {
    const a = (k / 40) * TAU,
      // Square across the way in, as the 3D ring is.
      e = Math.cos(a) * 16,
      f = Math.sin(a) * 16,
      p = px([
        o.x / 256 + (e * m[2]) / flat - (f * m[0] * m[1]) / flat,
        o.y / 256 + f * flat,
        o.z / 256 - (e * m[0]) / flat - (f * m[2] * m[1]) / flat,
      ]);
    if (p.z < 2 || p.z > 700) {
      pen = false;
      continue;
    }
    if (pen) ctx.lineTo(p.x, p.y);
    else ctx.moveTo(p.x, p.y);
    pen = true;
  }
  ctx.stroke();
}

function drawShip2d(
  ctx: CanvasRenderingContext2D,
  q: SvrShown,
  px: (p: V) => { x: number; y: number; z: number },
): void {
  const at = (p: V): V => add(add(add(q.p, q.r, p[0]), q.u, p[1]), q.n, p[2]);
  // The trail, the flames, then the hull's faces from the back.
  if (q.flame > 0.05)
    for (const e of [-0.72, 0.72]) {
      const a = px(at([e, 0.16, SVR_SHIP.tail + 0.1])),
        b = px(at([e, 0.16, SVR_SHIP.tail + 0.1 - (2.4 + 3.6 * q.boost + 1.6 * q.burn) * q.flame])),
        w = clamp(150 / a.z, 3, 13);
      const g = ctx.createLinearGradient(a.x, a.y, b.x, b.y + 0.01);
      g.addColorStop(0, "rgba(240,252,255,0.95)");
      g.addColorStop(0.4, "rgba(90,170,255,0.75)");
      g.addColorStop(1, "rgba(50,110,255,0)");
      ctx.strokeStyle = g;
      ctx.lineCap = "round";
      ctx.lineWidth = w;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }
  const faces = HULL.map((h) => {
    const p = h.p.map((c) => px(at(c)));
    return { p, c: h.c, z: p.reduce((n, e) => n + e.z, 0) / p.length };
  }).sort((a, b) => b.z - a.z);
  for (const h of faces) {
    ctx.beginPath();
    h.p.forEach((e, i) => (i ? ctx.lineTo(e.x, e.y) : ctx.moveTo(e.x, e.y)));
    ctx.closePath();
    ctx.fillStyle = h.c;
    ctx.fill();
    ctx.strokeStyle = "rgba(38,20,10,0.55)";
    ctx.lineWidth = 1;
    ctx.stroke();
  }
}

/** The gold mark at a slot (tall and thin: roll) or a ridge (low and wide, with an arrow up: flip): its strokes, in metres. */
export function svrMark(
  dx: number,
  dy: number,
  dz: number,
  o: { x: number; y: number; z: number; kind: number },
): V[][] {
  const d = unit([dx, dy, dz]),
    r = unit(cross([0, 1, 0], d)),
    u = cross(d, r),
    slot = o.kind === SVR_SLOT,
    w = slot ? 2.6 : 12,
    h = slot ? 7.5 : 4.2,
    up = slot ? 0 : 10;
  const at = (a: number, b: number): V =>
      add(add([o.x / 256, o.y / 256, o.z / 256], r, a), u, b + up),
    arm = slot ? 1.1 : 2.2,
    out: V[][] = [];
  for (const a of [-1, 1])
    for (const b of [-1, 1])
      out.push([at(a * (w - arm), b * h), at(a * w, b * h), at(a * w, b * (h - arm * 1.5))]);
  if (!slot) for (const k of [0, 2.2]) out.push([at(-2.6, k - 2), at(0, k), at(2.6, k - 2)]);
  return out;
}

/* ---------------------------------- the stage's game and the stills ------------------------------- */

/** The whole picture in 2D at a moment (the fallback, stills, reveals and the checks' renders). */
export function drawSvr(
  ctx: CanvasRenderingContext2D,
  state: SvrState,
  size: CanvasSize,
  view: SvrView,
  now = performance.now(),
): void {
  view.size = size;
  svrSee(view, state, now);
  drawSvrWorld(ctx, view, size);
  drawSvrOverlay(ctx, view, size);
}
/** How the run stands, in words, for a reveal. */
export function svrWords(s: SvrState): { big: string; small: string } {
  return s.done
    ? {
        big: `${(s.done / 60).toFixed(1)} s`,
        small: `${((SVR_RUN_TICKS - s.done) / 60).toFixed(1)} s to spare`,
      }
    : {
        big: `${Math.floor((100 * s.far) / svrCourse(s.seed, s.level, s.svr).len)}%`,
        small: "of the way",
      };
}
/** The reveal: the ship where its race ended, and how it ended in the race's own words. */
export function drawSvrReveal(
  ctx: CanvasRenderingContext2D,
  state: SvrState,
  size: CanvasSize,
): void {
  const view = svrNewView(true),
    W = size.width,
    H = size.height,
    w = svrWords(state);
  view.size = size;
  svrSee(view, state, 0);
  drawSvrWorld(ctx, view, size);
  const g = ctx.createLinearGradient(0, H * 0.62, 0, H);
  g.addColorStop(0, "rgba(16,6,40,0)");
  g.addColorStop(1, "rgba(16,6,40,0.86)");
  ctx.fillStyle = g;
  ctx.fillRect(0, H * 0.62, W, H * 0.38);
  text(ctx, w.big, W / 2, H - 76, 44, state.done ? SVR_GOLD : "#FFFFFF");
  text(ctx, w.small, W / 2, H - 40, 17, "#FFFFFF", "center", 700);
}
