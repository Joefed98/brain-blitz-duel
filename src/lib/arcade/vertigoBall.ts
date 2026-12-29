/**
 * Vertigo's ball (Joe, 23 Dec 2026; display only, on every stamp): where it is drawn, how it has rolled, its lean, its squash
 * and its shadow, read from the sim's state for both the 2D renderer and the 3D view. Nothing here is read by the sim.
 *
 *  - It rolls by the road it covers (its radius the sim's VG_DART_HW), about an axle square to the way it is travelling.
 *  - It leans into bends, squashes as it takes off and as it lands, and its shadow stays on the deck while it is in the air.
 *  - The squash only makes it shorter, so its sides stay on the sim's box.
 *
 * `VgBallMemory` is the drawing's own short memory (the last state drawn): the sideways way of travel and the landing. A
 * picture of one state alone, with none, has the roll, the lean and the take-off.
 */
import {
  VG_AIR,
  VG_DART_HW,
  VG_FALL,
  VG_GAP,
  VG_MOVER,
  VG_MOVER_LEAD,
  VG_MOVER_PW,
  VG_RUN,
  VG_U,
  vgMoverX,
  type VgState,
} from "./vertigo";
import {
  VG_DS,
  VG_HOVER,
  vgDartAt,
  vgHeading,
  vgPt,
  vgStateLayout,
  type VgLayout,
} from "./vertigoView";

type V3 = [number, number, number];

export const VG_BALL = {
  /** The ball's radius (course units): the sim's half width. */
  r: VG_DART_HW / VG_U,
  /** Its panels, light and dark in turn from pole to pole: the pattern repeats every `panels / 2`th of a turn. */
  panels: 6,
  /** Ticks a squash lasts, and how much of the height the take-off's and the landing's take away. */
  squashTicks: 10,
  takeOff: 0.26,
  landing: 0.34,
  /** The lean (radians) for a bend of one radian a unit, for a sideways way of travel, and at most. */
  leanBend: 2,
  leanSide: 0.2,
  leanMax: 0.45,
} as const;

export interface VgBallMemory {
  key: string;
  t: number;
  u: number;
  route: number;
  air: number;
  /** The tick it last landed on (−999: not yet). */
  landed: number;
  /** The way of travel to the right of the road (radians), eased; the extra ground covered by going sideways (course units). */
  yaw: number;
  extra: number;
  road: number;
}

export const vgBallMemory = (): VgBallMemory => ({
  key: "",
  t: -1,
  u: 0,
  route: 0,
  air: 0,
  landed: -999,
  yaw: 0,
  extra: 0,
  road: 0,
});

const roads = new WeakMap<VgLayout, Float64Array>();

/** The road's length from the layout's start to each of its steps (course units). */
function roadOf(L: VgLayout): Float64Array {
  let a = roads.get(L);
  if (!a) {
    a = new Float64Array(L.n);
    for (let i = 1; i < L.n; i++)
      a[i] = a[i - 1]! + Math.hypot(L.X[i]! - L.X[i - 1]!, L.Y[i]! - L.Y[i - 1]!);
    roads.set(L, a);
  }
  return a;
}
function roadTo(L: VgLayout, s: number): number {
  const a = roadOf(L);
  const f = Math.min(Math.max((s - L.s0) / VG_DS, 0), L.n - 1.001);
  const i = Math.floor(f);
  return a[i]! + (a[i + 1]! - a[i]!) * (f - i);
}

/**
 * The road covered to a place (course units). A route's own road is longer than the shared one it rejoins, so its length is
 * nudged (under 2%) to end a whole repeat of the panels on: the ball never jumps at a rejoin.
 */
export function vgRoad(course: VgLayout, st: { route?: number | undefined }, s: number): number {
  const L = vgStateLayout(course, st);
  if (!L.route) return roadTo(course, s);
  const a = L.route.s1 / VG_U;
  const b = L.route.s2 / VG_U;
  const own = roadTo(L, b) - roadTo(L, a);
  const base = roadTo(course, b) - roadTo(course, a);
  const step = (2 * Math.PI * VG_BALL.r) / (VG_BALL.panels / 2);
  const fit = (base + Math.round((own - base) / step) * step) / own;
  return roadTo(course, a) + (roadTo(L, s) - roadTo(L, a)) * fit;
}

/** Take a drawn state into the memory. Another run, or a jump in time, starts it again. */
export function vgNoteBall(m: VgBallMemory, course: VgLayout, s: VgState): void {
  const key = `${s.seed}:${s.lv}:${s.rev}`;
  const u = s.u / VG_U;
  const route = s.route ?? 0;
  const road = vgRoad(course, s, s.s / VG_U);
  const dt = s.tick - m.t;
  if (m.key === key && dt === 0) return;
  if (m.key !== key || dt < 0 || dt > 30 || s.phase !== VG_RUN)
    Object.assign(m, vgBallMemory(), { key });
  else {
    if (route === m.route) {
      const side = (u - m.u) / dt;
      const on = Math.max(1e-6, (road - m.road) / dt);
      m.yaw += (Math.atan2(side, on) - m.yaw) * (1 - 0.8 ** dt);
      m.extra += (Math.hypot(side, on) - on) * dt;
    }
    if (m.air > 0 && s.air === 0)
      m.landed = Math.max(m.t + 1, Math.min(s.tick, m.t + VG_AIR - m.air));
  }
  Object.assign(m, { t: s.tick, u, route, air: s.air, road });
}

export interface VgBallPose {
  /** Its centre, and its own axes: along the axle, ahead and up as it has rolled (all in vgPt's frame: x right, y ahead, z up). */
  centre: V3;
  axle: V3;
  ahead: V3;
  up: V3;
  /** Its height as a share of its width (1: round), always along the world's up. */
  squash: number;
  /** How far it has rolled (radians), its way of travel and its lean (radians, right positive). */
  roll: number;
  yaw: number;
  lean: number;
  /** Its height above the deck (course units), and the deck under it (none over a gap or past the edge): the shadow's lift. */
  height: number;
  shadow: number | null;
  /** A finish only: how much larger it is drawn than it plays (left out: 1). */
  size?: number;
}

/** The deck under the ball: the lift its shadow lies at, or null with nothing there. */
function deckUnder(course: VgLayout, s: VgState): number | null {
  if (s.phase === VG_FALL || s.ended === 2) return null;
  const p = course.course.pieces[s.pi]!;
  if (p.kind === VG_GAP) return null;
  if (p.kind === VG_MOVER) {
    if (s.s < p.s1 + VG_MOVER_LEAD || s.s >= p.s2 - VG_MOVER_LEAD) return null;
    return Math.abs(s.u - vgMoverX(p, s.tick)) <=
      Math.floor((course.course.rules.hw * VG_MOVER_PW) / 100)
      ? -0.04
      : null;
  }
  return Math.abs(s.u - (p.cx ?? 0)) <= p.hw ? 0 : null;
}

export function vgBallPose(
  course: VgLayout,
  s: VgState,
  m: VgBallMemory | null,
  still = false,
): VgBallPose {
  const L = vgStateLayout(course, s);
  const d = vgDartAt(s);
  const { r, panels, squashTicks, takeOff, landing, leanBend, leanSide, leanMax } = VG_BALL;
  const known = m && m.t === s.tick ? m : null;
  const yaw = known?.yaw ?? 0;
  const roll = ((vgRoad(course, s, d.s) + (known?.extra ?? 0)) / r) % (2 * Math.PI * panels);
  const bend = (vgHeading(L, d.s + 1.5) - vgHeading(L, d.s - 1.5)) / 3;
  const lean = Math.max(-leanMax, Math.min(leanMax, bend * leanBend + yaw * leanSide));
  // The squash: deepest as it leaves the deck (the first tick in the air is s.air 2) or meets it, gone in squashTicks.
  const ease = (k: number) => (k < 0 || k >= squashTicks ? 0 : (1 - k / squashTicks) ** 2);
  const flat =
    still || s.phase !== VG_RUN
      ? 0
      : s.air > 0
        ? takeOff * ease(Math.max(0, s.air - 2))
        : known
          ? landing * ease(s.tick - known.landed)
          : 0;
  const squash = 1 - flat;
  const height = d.lift - VG_HOVER;
  const th = vgHeading(L, d.s) + yaw;
  const way: V3 = [Math.sin(th), Math.cos(th), 0];
  const out: V3 = [Math.cos(th), -Math.sin(th), 0];
  const axle: V3 = [out[0] * Math.cos(lean), out[1] * Math.cos(lean), -Math.sin(lean)];
  const top: V3 = [out[0] * Math.sin(lean), out[1] * Math.sin(lean), Math.cos(lean)];
  const c = Math.cos(roll);
  const n = Math.sin(roll);
  const mix = (a: V3, x: number, b: V3, y: number): V3 => [
    a[0] * x + b[0] * y,
    a[1] * x + b[1] * y,
    a[2] * x + b[2] * y,
  ];
  return {
    centre: vgPt(L, d.s, d.u, height + r * squash),
    axle,
    ahead: mix(way, c, top, -n),
    up: mix(top, c, way, n),
    squash,
    roll,
    yaw,
    lean,
    height,
    shadow: deckUnder(course, s),
  };
}

/** The ball standing at a place on the course, `h` over the deck, rolled and leaned as asked: for a finish, which moves it itself. */
export function vgBallAt(L: VgLayout, s: number, u: number, h: number, roll: number, lean = 0, size = 1): VgBallPose {
  const th = vgHeading(L, s);
  const way: V3 = [Math.sin(th), Math.cos(th), 0];
  const out: V3 = [Math.cos(th), -Math.sin(th), 0];
  const cl = Math.cos(lean);
  const sl = Math.sin(lean);
  const top: V3 = [out[0] * sl, out[1] * sl, cl];
  const c = Math.cos(roll);
  const n = Math.sin(roll);
  return {
    centre: vgPt(L, s, u, h + VG_BALL.r * size),
    axle: [out[0] * cl, out[1] * cl, -sl],
    ahead: [way[0] * c - top[0] * n, way[1] * c - top[1] * n, way[2] * c - top[2] * n],
    up: [top[0] * c + way[0] * n, top[1] * c + way[1] * n, top[2] * c + way[2] * n],
    squash: 1, roll, yaw: 0, lean, height: h, shadow: 0, size,
  };
}

/** Which panel a direction from the centre falls in (0 light, 1 dark, 2 the hubs' rings), by its share along the axle and its turn about it. */
export function vgBallPanel(along: number, turn: number): 0 | 1 | 2 {
  const a = Math.abs(along);
  if (a > 0.8 && a < 0.9) return 2;
  const k = Math.floor(((turn / (2 * Math.PI)) * VG_BALL.panels) % VG_BALL.panels);
  return ((k + VG_BALL.panels) % 2) as 0 | 1;
}

/** The ball as the eye sees it: its outline (a circle square to the line of sight), and which of its own points face the eye. */
export interface VgBallFace {
  /** World points round its outline, in vgPt's frame. */
  rim: V3[];
  /** Whether a point of the ball (along the axle, ahead, up; length 1) is on the near side. */
  seen: (x: number, y: number, z: number) => boolean;
  /** That point in the world. */
  at: (x: number, y: number, z: number) => V3;
}

export function vgBallFace(view: ArrayLike<number>, pose: VgBallPose, points = 40): VgBallFace {
  const r = VG_BALL.r * (pose.size ?? 1);
  const { axle: a, ahead: f, up: u, centre: c, squash } = pose;
  const from = [0, 1, 2].map((k) => -(view[4 * k]! * view[12]! + view[4 * k + 1]! * view[13]! + view[4 * k + 2]! * view[14]!));
  const eye = [from[0]! - c[0], -from[2]! - c[1], (from[1]! - c[2]) / squash];
  const far = Math.hypot(eye[0]!, eye[1]!, eye[2]!);
  const e = eye.map((v) => v / far);
  const near = r / far;
  const flat = Math.hypot(e[0]!, e[1]!) || 1;
  const side = [e[1]! / flat, -e[0]! / flat, 0];
  const over = [side[1]! * e[2]!, -side[0]! * e[2]!, side[0]! * e[1]! - side[1]! * e[0]!];
  const wide = Math.sqrt(1 - near * near);
  const rim = Array.from({ length: points }, (_, k): V3 => {
    const t = (k / points) * Math.PI * 2;
    const q = [0, 1, 2].map((i) => e[i]! * near + wide * (side[i]! * Math.cos(t) + over[i]! * Math.sin(t)));
    return [c[0] + r * q[0]!, c[1] + r * q[1]!, c[2] + r * squash * q[2]!];
  });
  const turned = (x: number, y: number, z: number, i: number) => a[i]! * x + f[i]! * y + u[i]! * z;
  return {
    rim,
    seen: (x, y, z) => turned(x, y, z, 0) * e[0]! + turned(x, y, z, 1) * e[1]! + turned(x, y, z, 2) * e[2]! > near,
    at: (x, y, z) => [c[0] + r * turned(x, y, z, 0), c[1] + r * turned(x, y, z, 1), c[2] + r * squash * turned(x, y, z, 2)],
  };
}
