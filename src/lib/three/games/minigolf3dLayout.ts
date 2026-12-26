/**
 * Crazy Golf's 3D layout (the signed redesign, gallery #715 round 3, Dec 2026; golfRev 5; display only, no three.js
 * import, so checks read the same numbers the view draws with).
 *
 * Scene units are metres: a world px is 1.7 cm (so the 5 px ball is the gallery's 8.5 cm ball). The course lies on y = 0:
 * scene x = world x × MG3D_M, scene z = world y × MG3D_M (the 2D view's top is −z). Every colliding piece is drawn on its collision bounds (the bounds rule): the ball at the
 * sim's radius, the fence's inner face on the fairway's edge, walls and buildings on their segments and boxes, towers,
 * boulders and planters at their circles.
 *
 * The cameras are the signed December 2026 look's (docs/design/signed-dec-2026/minigolf), chosen from the sim's state
 * alone (observe only):
 *  - sweep: a hole's opening, a second from above and to one side with the whole hole in the picture, then down behind
 *    the ball by 1.6 s (`mg3dSweepPose`);
 *  - aim: close behind the ball and low (1.6 m back, 0.94 m up), looking along the hole's way on from the ball
 *    (`mg3dViewDir`: towards the opening of the first wall between the ball and the cup, else the cup);
 *  - roll: low behind the ball as it runs, rising over a windmill or a castle that stands between the camera and the ball;
 *  - plan: the whole hole from behind the tee (the map button), its field of view fitted to the box;
 *  - win and loss: the same low camera behind the ball, looking on to the cup. At a loss it draws back only as far as it
 *    must for the ball, the cup, the flag and the bunker by the cup to be in the picture.
 *
 * Joe's review of #764 (the ball is never hidden): with the 2D HUD's tip at the foot, the aim camera is pitched just
 * enough that the ball's foot stands MG5_TIP_GAP clear above it on the canvas it is drawn on (`Mg3dFit`: where the world
 * box sits in the canvas). With the signed corner signs (`signs`) there is no tip, and the ball stands above the signs.
 */
import { MG_AIM, MG_BALL_R, MG_CHIP_PEAK_PX, MG_DONE, MG_PAUSE, MG_ROLL, MG_SWING, MINIGOLF_HOLES, MINIGOLF_REV_CLUB, MINIGOLF_W, type MgHole, type MinigolfState } from "@/lib/arcade/minigolf";
import { MG5_TIP_FOOT, MG5_TIP_GAP, MG5_SIGN_CSS, MG5_VIEW_H } from "@/lib/arcade/minigolfV5.renderer";
import { cameraMatrices, project, type CameraMatrices, type CameraPose, type Vec3 } from "../projection";

/** Scene metres a world px. */
export const MG3D_M = 0.017;
/** The drawn ball's radius (m): the sim's collision radius exactly. */
export const MG3D_BALL_R = MG_BALL_R * MG3D_M;
/** A chip's drawn peak (m) and a spring's hop's (higher: it clears the walls). */
export const MG3D_CHIP_PEAK = MG_CHIP_PEAK_PX * MG3D_M;
export const MG3D_HOP_PEAK = 0.9;

/** A world point (px) in the scene (m), at height h. */
export function mg3dPoint(x: number, y: number, h = 0): Vec3 {
  return [x * MG3D_M, h, y * MG3D_M];
}

/** A sim point (units, 1/256 px) in the scene. */
export function mg3dUnits(x: number, y: number, h = 0): Vec3 {
  return mg3dPoint(x / 256, y / 256, h);
}

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const smooth = (k: number) => {
  const t = clamp01(k);
  return t * t * (3 - 2 * t);
};
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
/** The furthest drawn (m): the sky's dome over the sea. */
const FAR = 900;

/** The hole in play (the last one once the run is over). */
export function mg3dHole(s: Pick<MinigolfState, "course" | "hole">): MgHole {
  return s.course[Math.min(s.hole, MINIGOLF_HOLES - 1)]!;
}

/**
 * The way on from (x, y) (units) on hole h, a unit vector in world px: towards the opening of the nearest wall (a
 * windmill's or castle's) standing between the ball and the cup, else towards the cup; halfway turned to the cup.
 */
export function mg3dViewDir(h: MgHole, x: number, y: number): { x: number; y: number } {
  let tx = h.cup.x;
  let ty = h.cup.y;
  let best = Infinity;
  for (const g of h.gates ?? []) {
    const sb = g.across ? Math.sign(y - g.cy) : Math.sign(x - g.cx);
    const sc = g.across ? Math.sign(h.cup.y - g.cy) : Math.sign(h.cup.x - g.cx);
    if (sb === 0 || sb === sc) continue;
    const d = Math.hypot(g.cx - x, g.cy - y);
    if (d < best) {
      best = d;
      tx = g.cx;
      ty = g.cy;
    }
  }
  const unit = (dx: number, dy: number) => {
    const l = Math.hypot(dx, dy) || 1;
    return { x: dx / l, y: dy / l };
  };
  const a = unit(tx - x, ty - y);
  const c = unit(h.cup.x - x, h.cup.y - y);
  return unit(a.x * 0.75 + c.x * 0.25, a.y * 0.75 + c.y * 0.25);
}

/** The ball's height above the felt (m): a chip's (or a spring hop's) arc from the sim's flight ticks; 0 on the ground. */
export function mg3dBallLift(s: Pick<MinigolfState, "air" | "airTotal" | "hop">): number {
  if (s.air <= 0) return 0;
  const T = Math.max(1, s.airTotal);
  const u = clamp01((T - s.air) / T);
  return 4 * ((s.hop ?? 0) > 0 ? MG3D_HOP_PEAK : MG3D_CHIP_PEAK) * u * (1 - u);
}

/** Seconds since the shot in play was struck (sim ticks), or −1 while aiming. */
function rollSeconds(s: MinigolfState): number {
  return s.phase === MG_ROLL ? s.rollTicks / 60 : -1;
}

export type Mg3dShot = "aim" | "roll" | "win" | "rest";

/** Which camera a state is seen through. */
export function mg3dShot(s: MinigolfState): Mg3dShot {
  if (s.over && s.holed[MINIGOLF_HOLES - 1] === 1) return "win";
  if (s.over || s.phase === MG_PAUSE || s.phase === MG_DONE) return "rest";
  // golfRev 7: the club comes down in the same low view; the roll starts when it strikes.
  if (s.phase === MG_AIM || s.phase === MG_SWING) return "aim";
  return "roll";
}

/** A tall phone's picture (the mockup's 390 × 844) or a short one's (375 × 667): each has its own signed camera. */
const tallShape = (aspect: number) => aspect < 1 / 1.8;
/** The signed strike camera: how far behind the ball and how high it stands (m), and its field of view. */
const strike = (aspect: number) => (tallShape(aspect) ? { back: 1.62, up: 0.94, dip: 0.3, fov: 58 } : { back: 1.66, up: 0.92, dip: 0.42, fov: 50 });
/** Its pitch (radians down from level): it looks 4.2 m past the ball, a little under the felt. */
const lowPitch = (aspect: number) => {
  const c = strike(aspect);
  return Math.atan2(c.up + c.dip, c.back + 4.2);
};

/** How the low camera stands to a lie: its pitch, and how far (radians) it is raised round the ball from the signed place. */
export interface Mg3dStand {
  pitch: number;
  rise: number;
}
/**
 * The low camera behind a point (world units), looking along `f` (world px direction), pitched `pitch` down. Raised by
 * `rise` it swings up over the ball at the same distance, so the ball keeps its place and its size in the picture.
 */
function lowPose(x: number, y: number, f: { x: number; y: number }, aspect: number, stand: Mg3dStand = { pitch: lowPitch(aspect), rise: 0 }): CameraPose {
  const q = mg3dUnits(x, y);
  const k = strike(aspect);
  const far = Math.hypot(k.back, k.up - MG3D_BALL_R);
  const el = Math.atan2(k.up - MG3D_BALL_R, k.back) + stand.rise;
  const back = stand.rise ? Math.cos(el) * far : k.back;
  const up = stand.rise ? MG3D_BALL_R + Math.sin(el) * far : k.up;
  const pitch = stand.pitch + stand.rise;
  const eye: Vec3 = [q[0] - f.x * back, up, q[2] - f.y * back];
  const c = Math.cos(pitch) * 6;
  return {
    eye,
    target: [eye[0] + f.x * c, eye[1] - Math.sin(pitch) * 6, eye[2] + f.y * c],
    up: [0, 1, 0],
    fovY: k.fov,
    near: 0.05,
    far: FAR,
  };
}

/** Where the world box lies on the canvas the view draws on: its top (px) and its scale (canvas px a world px). */
export interface Mg3dFit {
  oy: number;
  k: number;
  /** The signed corner signs stand at the canvas's foot, no tip over them: the foot (px) the ball must stay above. */
  signs?: number;
}

/** The canvas is the world box itself (the checks' default). */
export function mg3dFitOf(width: number): Mg3dFit {
  return { oy: 0, k: width / MINIGOLF_W };
}

/** The tip's top on the canvas (px), less the gap the ball's foot keeps above it. */
export function mg3dAimLimit(fit: Mg3dFit): number {
  return fit.signs ?? fit.oy + (MG5_VIEW_H - MG5_TIP_FOOT - MG5_TIP_GAP) * fit.k;
}

/** The drawn ball's screen box under the low camera, for a pitch, on a canvas (a ball at the origin aiming up +z). */
function lowBallBox(pitch: number, width: number, height: number): Box {
  const pose = lowPose(0, 0, { x: 0, y: 1 }, width / height, { pitch, rise: 0 });
  return mg3dBox(cameraMatrices(pose, width, height), mg3dSphere([0, MG3D_BALL_R, 0], MG3D_BALL_R, 12));
}

const pitches = new Map<string, number>();
/**
 * The aim camera's pitch on a canvas: the signed one, unless that puts the ball's foot lower than the tip's top less the
 * gap; then pitched down just enough (solved on the drawn sphere's own screen box) that it clears.
 */
export function mg3dAimPitch(width: number, height: number, fit: Mg3dFit = mg3dFitOf(width)): number {
  const key = `${width}x${height}:${fit.oy}:${fit.k.toFixed(4)}:${fit.signs ?? 0}`;
  const known = pitches.get(key);
  if (known !== undefined) return known;
  const limit = mg3dAimLimit(fit);
  const base = lowPitch(width / height);
  let pitch = base;
  if (lowBallBox(pitch, width, height).bottom > limit) {
    let lo = base;
    let hi = base + 0.6;
    for (let i = 0; i < 30; i++) {
      const mid = (lo + hi) / 2;
      if (lowBallBox(mid, width, height).bottom > limit) lo = mid;
      else hi = mid;
    }
    pitch = hi;
  }
  pitches.set(key, pitch);
  return pitch;
}

/** The power ring's outer edge round the ball (m): always whole in the picture. */
const RING_OUT = 0.257;
/** A corner sign's shoulder, down from its top (px): only its middle stands higher (minigolfSigns.tsx, PLATE). */
const SIGN_SHOULDER = 14;
/** The kerb's height (m) over the felt, as the view builds it. */
const KERB_TOP = 0.14;

/** The furthest the camera rises over the ball to leave a kerb out (radians, 14°). */
const RISE_MOST = 0.245;
const STEP = 0.002;

const lies = new Map<string, Mg3dStand>();
/**
 * How the aim camera stands to the lie in play (Joe, 24 Dec 2026): where the hole's near edge is close behind the ball its
 * cream kerb would stand across the foot of the picture, so the camera moves just enough to leave it out. It tips up first
 * (no further than the ball's foot at its limit and the power ring whole), then rises over the ball. A kerb no such move
 * clears is left, and the signed camera with it.
 */
export function mg3dStand(s: MinigolfState, width: number, height: number, fit: Mg3dFit = mg3dFitOf(width)): Mg3dStand {
  const base = { pitch: mg3dAimPitch(width, height, fit), rise: 0 };
  const shot = mg3dShot(s);
  if (shot !== "aim" && shot !== "roll") return base;
  const h = mg3dHole(s);
  const [x, y] = shot === "aim" ? [s.x, s.y] : [s.fromX, s.fromY];
  const key = `${h.holeId}:${x}:${y}:${width}x${height}:${fit.oy}:${fit.k.toFixed(4)}:${fit.signs ?? 0}`;
  const known = lies.get(key);
  if (known) return known;
  const f = mg3dViewDir(h, x, y);
  const q = mg3dUnits(x, y);
  // The kerb's inner top edge behind the ball, every centimetre: what of it stands highest in the picture.
  const kerb: Vec3[] = [];
  const n = h.poly.length / 2;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    const a = mg3dUnits(h.poly[i * 2]!, h.poly[i * 2 + 1]!);
    const b = mg3dUnits(h.poly[j * 2]!, h.poly[j * 2 + 1]!);
    const steps = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[2] - a[2]) / 0.01));
    for (let k = 0; k < steps; k++) {
      const p: Vec3 = [lerp(a[0], b[0], k / steps), KERB_TOP, lerp(a[2], b[2], k / steps)];
      const along = (p[0] - q[0]) * f.x + (p[2] - q[2]) * f.y;
      const across = (p[2] - q[2]) * f.x - (p[0] - q[0]) * f.y;
      if (along < 0 && along > -1.2 && Math.abs(across) < 0.8) kerb.push(p);
    }
  }
  const camAt = (at: Mg3dStand) => cameraMatrices(lowPose(x, y, f, width / height, at), width, height);
  const clear = (at: Mg3dStand) => {
    const cam = camAt(at);
    return kerb.every((p) => {
      const o = project(cam, p);
      return o.depth <= -1 || o.depth >= 1 || o.x < 0 || o.x > width || o.y > height + 1;
    });
  };
  // The ball above its limit, and every point of the power ring in the picture and clear of the corner signs.
  const side = fit.signs === undefined ? 0 : MG5_SIGN_CSS.side + MG5_SIGN_CSS.w;
  const whole = (at: Mg3dStand) => {
    if (lowBallBox(at.pitch, width, height).bottom > mg3dAimLimit(fit)) return false;
    const cam = camAt(at);
    for (let a = 0; a < 48; a++) {
      const o = project(cam, [q[0] + Math.cos((a * Math.PI) / 24) * RING_OUT, 0.012, q[2] + Math.sin((a * Math.PI) / 24) * RING_OUT]);
      if (o.y > height - 2 || (fit.signs !== undefined && o.y > fit.signs + 8 + SIGN_SHOULDER && (o.x < side || o.x > width - side))) return false;
    }
    return true;
  };
  const solve = (): Mg3dStand => {
    if (clear(base)) return base;
    const tipped: Mg3dStand[] = [];
    for (let at = { pitch: base.pitch - STEP, rise: 0 }; whole(at); at = { pitch: at.pitch - STEP, rise: 0 }) {
      if (clear(at)) return at;
      tipped.push(at);
    }
    // Tipping alone doesn't clear it: the furthest tip that a rise over the ball then clears.
    for (const { pitch } of [base, ...tipped].reverse())
      for (let at = { pitch, rise: STEP }; at.rise <= RISE_MOST && whole(at); at = { pitch, rise: at.rise + STEP }) if (clear(at)) return at;
    return base;
  };
  const at = solve();
  if (lies.size > 400) lies.clear();
  lies.set(key, at);
  return at;
}

/** The high camera behind a point, looking along `f`: over a building the low one can't see past. */
function overPose(x: number, y: number, f: { x: number; y: number }, aspect: number): CameraPose {
  const q = mg3dUnits(x, y);
  const hgt = aspect < 0.5 ? 5.9 : 5.4;
  return {
    eye: [q[0] - f.x * 3.0, hgt, q[2] - f.y * 3.0],
    target: [q[0] + f.x * 1.0, 0, q[2] + f.y * 1.0],
    up: [0, 1, 0],
    fovY: 48,
    near: 0.1,
    far: FAR,
  };
}

/** The camera that runs behind a rolling ball (the mockup's): 2.67 m back and 1.5 m up, the ball a little below middle. */
const CHASE_BACK = 2.67;
function chasePose(x: number, y: number, f: { x: number; y: number }, aspect: number): CameraPose {
  const q = mg3dUnits(x, y);
  const tall = tallShape(aspect);
  return {
    eye: [q[0] - f.x * CHASE_BACK, 1.5, q[2] - f.y * CHASE_BACK],
    target: [q[0] + f.x * 1.18, tall ? 0.3 : 0.24, q[2] + f.y * 1.18],
    up: [0, 1, 0],
    fovY: tall ? 60 : 52,
    near: 0.05,
    far: FAR,
  };
}

/**
 * How far (0 to 1) the camera behind a rolling ball must rise: a windmill or a castle it has just run through stands
 * between them, until the camera is through it too.
 */
export function mg3dRise(h: MgHole, x: number, y: number, f: { x: number; y: number }): number {
  let up = 0;
  for (const g of h.gates ?? []) {
    const along = g.across ? f.y : f.x;
    if (Math.abs(along) < 0.2) continue;
    // How far past the wall the ball is, along the camera's line (m), and where that line meets the wall.
    const past = (g.across ? (y - g.cy) / along : (x - g.cx) / along) / 256;
    const m = past * MG3D_M;
    if (m <= 0 || m > CHASE_BACK + 1.4) continue;
    const at = g.across ? x - f.x * past * 256 : y - f.y * past * 256;
    const lo = g.across ? Math.min(g.ax, g.bx) : Math.min(g.ay, g.by);
    const hi = g.across ? Math.max(g.ax, g.bx) : Math.max(g.ay, g.by);
    if (at < lo || at > hi) continue;
    const far = g.kind === "mill" ? CHASE_BACK : 1.4;
    up = Math.max(up, smooth(m / 0.55) * (1 - smooth((m - far) / 1.1)));
  }
  return up;
}

/** Between two cameras (0 to 1). */
export const mg3dMixPose = (a: CameraPose, b: CameraPose, k: number): CameraPose => ({
  eye: [lerp(a.eye[0], b.eye[0], k), lerp(a.eye[1], b.eye[1], k), lerp(a.eye[2], b.eye[2], k)],
  target: [lerp(a.target[0], b.target[0], k), lerp(a.target[1], b.target[1], k), lerp(a.target[2], b.target[2], k)],
  up: [0, 1, 0],
  fovY: lerp(a.fovY, b.fovY, k),
  near: Math.min(a.near ?? 0.05, b.near ?? 0.05),
  far: FAR,
});

/** The win camera's distance from the cup (m) and its height: the strike camera, stood off the cup itself. */
const WIN_D = 3.2;
const WIN_UP = 0.98;
const winStands = new WeakMap<MgHole, { turn: number; d: number }>();
/**
 * Where the win camera stands: its turn from straight behind the ball's approach and its distance from the cup. The least
 * turn whose eye is on the felt and whose whole view of the cup is clear of every wall, tower and planter; it steps in a
 * little before it turns far, and of two such it takes the one with a windmill beyond the cup, as the signed finish has.
 */
function winStand(h: MgHole, c: Vec3, f: { x: number; y: number }): { turn: number; d: number } {
  const known = winStands.get(h);
  if (known) return known;
  const poly: [number, number][] = [];
  for (let i = 0; i < h.poly.length; i += 2) {
    const q = mg3dUnits(h.poly[i]!, h.poly[i + 1]!);
    poly.push([q[0], q[2]]);
  }
  const solids = [
    ...h.segs.map((sg) => ({ a: mg3dUnits(sg.ax, sg.ay), b: mg3dUnits(sg.bx, sg.by), r: (sg.r / 256) * MG3D_M })),
    // A windmill's house and a castle's gate, whose beam crosses over the way through.
    ...(h.gates ?? []).map((g) => ({ a: mg3dUnits(g.ax, g.ay), b: mg3dUnits(g.bx, g.by), r: g.kind === "mill" ? 0.6 : 0.2 })),
    ...(h.planters ?? []).map((t) => ({ a: mg3dUnits(t.x, t.y), b: mg3dUnits(t.x, t.y), r: (t.r / 256) * MG3D_M })),
  ];
  const inside = (x: number, z: number) => {
    let on = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const [xi, zi] = poly[i]!;
      const [xj, zj] = poly[j]!;
      if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) on = !on;
    }
    return on;
  };
  /** The room (m) round a point on the felt, to the nearest solid thing's face. */
  const room = (x: number, z: number) => {
    let least = Infinity;
    for (const w of solids) {
      const dx = w.b[0] - w.a[0];
      const dz = w.b[2] - w.a[2];
      const t = clamp01(((x - w.a[0]) * dx + (z - w.a[2]) * dz) / (dx * dx + dz * dz || 1));
      least = Math.min(least, Math.hypot(x - (w.a[0] + dx * t), z - (w.a[2] + dz * t)) - w.r);
    }
    return least;
  };
  let pick = { turn: 0, d: WIN_D };
  let best = Infinity;
  for (let i = 0; i <= 62; i++) {
    const turn = Math.ceil(i / 2) * 0.1 * (i % 2 ? 1 : -1);
    const bx = -f.x * Math.cos(turn) + f.y * Math.sin(turn);
    const bz = -f.y * Math.cos(turn) - f.x * Math.sin(turn);
    for (const d of [WIN_D, 2.9, 2.6, 2.3]) {
      // How far short of the picture's own half width the view is anywhere from the eye to just short of the cup.
      let short = inside(c[0] + bx * d, c[2] + bz * d) ? 0 : 1;
      for (let k = 0.3; k <= 1.001; k += 0.1) short = Math.max(short, 0.22 + 0.27 * (1 - k) * d - room(c[0] + bx * d * k, c[2] + bz * d * k));
      const mill = (h.windmills ?? []).some((m) => {
        const q = mg3dUnits(m.x, m.y);
        const l = Math.hypot(q[0] - c[0], q[2] - c[2]);
        return l > 1.2 && l < 8 && -((q[0] - c[0]) * bx + (q[2] - c[2]) * bz) / l > 0.96;
      });
      const cost = Math.abs(turn) * 0.5 + (WIN_D - d) * 0.8 + short * 20 - (mill ? 0.4 : 0);
      if (cost < best - 1e-9) {
        best = cost;
        pick = { turn, d };
      }
    }
  }
  winStands.set(h, pick);
  return pick;
}

/** The flag's top (m): the signed look's 1.32 m pin. */
export const MG3D_PIN_H = 1.32;

/**
 * The loss camera at its furthest back: high behind the ball, looking on to the cup at `elev` (about 50°), drawn back (and its aim set between them) until the
 * ball, the cup, the flag's top and the nearest bunker by the cup all stand inside ±0.8 of the frame across and ±0.6 up
 * and down.
 */
function wideLossPose(h: MgHole, s: Pick<MinigolfState, "x" | "y">, aspect: number, elev = 0.9): CameraPose {
  const ball = mg3dUnits(s.x, s.y);
  const cup = mg3dUnits(h.cup.x, h.cup.y);
  let dx = cup[0] - ball[0];
  let dz = cup[2] - ball[2];
  let dl = Math.hypot(dx, dz);
  if (dl < 0.05) {
    const f = mg3dViewDir(h, s.x, s.y);
    dx = f.x;
    dz = f.y;
    dl = 1;
  }
  dx /= dl;
  dz /= dl;
  const pts: Vec3[] = [ball, [ball[0], MG3D_BALL_R * 2, ball[2]], cup, [cup[0], MG3D_PIN_H, cup[2]]];
  // The bunker nearest the cup (within 3 m of it): its middle and its edge either side across the line.
  let best: { c: Vec3; r: number } | null = null;
  let bestD = 3;
  for (const sd of h.sands ?? []) {
    const c = mg3dUnits(sd.x, sd.y);
    const d = Math.hypot(c[0] - cup[0], c[2] - cup[2]);
    if (d < bestD) {
      bestD = d;
      best = { c, r: (sd.r / 256) * MG3D_M };
    }
  }
  if (best) for (const [ox, oz] of [[0, 0], [best.r, 0], [-best.r, 0], [0, best.r], [0, -best.r]] as const) pts.push([best.c[0] + ox, 0, best.c[2] + oz]);
  const cx = pts.reduce((a, p) => a + p[0], 0) / pts.length;
  const cz = pts.reduce((a, p) => a + p[2], 0) / pts.length;
  const fov = 48;
  const pose = (d: number): CameraPose => ({
    eye: [cx - dx * d * Math.cos(elev), d * Math.sin(elev), cz - dz * d * Math.cos(elev)],
    target: [cx, 0, cz],
    up: [0, 1, 0],
    fovY: fov,
    near: 0.1,
    far: FAR,
  });
  const fits = (d: number) => {
    const cam = cameraMatrices(pose(d), 100 * aspect, 100);
    return pts.every((p) => {
      const q = project(cam, p);
      const y = q.y / 50 - 1;
      return q.depth > -1 && q.depth < 1 && Math.abs(q.x / (50 * aspect) - 1) <= 0.8 && y >= -0.6 && y <= 0.6;
    });
  };
  // At least the gallery's height (its loss camera stands 5.9 m up): above the lamps and their strings of bulbs.
  let lo = 4.6 / Math.sin(elev);
  let hi = 40;
  if (fits(lo)) return pose(lo);
  for (let i = 0; i < 24; i++) {
    const mid = (lo + hi) / 2;
    if (fits(mid)) hi = mid;
    else lo = mid;
  }
  return pose(hi);
}

/** Whether a building on the hole stands between an eye and a point (m). */
function hidden(h: MgHole, eye: Vec3, p: Vec3): boolean {
  for (const g of h.gates ?? []) {
    const i = g.across ? 2 : 0;
    const j = g.across ? 0 : 2;
    const at = ((g.across ? g.cy : g.cx) / 256) * MG3D_M;
    const d = p[i]! - eye[i]!;
    if (Math.abs(d) < 1e-6) continue;
    const t = (at - eye[i]!) / d;
    if (t <= 0.02 || t >= 0.98) continue;
    const lo = ((g.across ? Math.min(g.ax, g.bx) : Math.min(g.ay, g.by)) / 256) * MG3D_M;
    const hi = ((g.across ? Math.max(g.ax, g.bx) : Math.max(g.ay, g.by)) / 256) * MG3D_M;
    const side = eye[j]! + (p[j]! - eye[j]!) * t;
    if (side < lo || side > hi) continue;
    if (lerp(eye[1], p[1], t) < (g.kind === "mill" ? 2 : 0.8)) return true;
  }
  return false;
}

const lossKeys = new Map<string, CameraPose>();
/**
 * The loss: the strike camera behind the ball where it stopped, turned to the cup. It draws back towards the wide view
 * only until the ball, the cup, the flag's top and the bunker by the cup are all in the picture and no building hides
 * the cup.
 */
function lossPose(h: MgHole, s: Pick<MinigolfState, "x" | "y">, aspect: number): CameraPose {
  const key = `${h.holeId ?? 0}:${h.index}:${s.x}:${s.y}:${aspect.toFixed(4)}`;
  const known = lossKeys.get(key);
  if (known) return known;
  const dx = h.cup.x - s.x;
  const dy = h.cup.y - s.y;
  const l = Math.hypot(dx, dy);
  const low = lowPose(s.x, s.y, l < 800 ? mg3dViewDir(h, s.x, s.y) : { x: dx / l, y: dy / l }, aspect);
  const cup = mg3dUnits(h.cup.x, h.cup.y, 0.2);
  // From 50° up, and steeper only when a building would still stand before the ball or the cup.
  const ball = mg3dUnits(s.x, s.y, MG3D_BALL_R);
  const ups = [0.9, 1.08, 1.26, 1.42].map((e) => wideLossPose(h, s, aspect, e));
  const wide = ups.find((p) => !hidden(h, p.eye, ball) && !hidden(h, p.eye, cup)) ?? ups[0]!;
  const pts: Vec3[] = [mg3dUnits(s.x, s.y), mg3dUnits(s.x, s.y, MG3D_BALL_R * 2), cup, [cup[0], MG3D_PIN_H, cup[2]]];
  const sands = (h.sands ?? []).map((sd) => mg3dUnits(sd.x, sd.y)).filter((c) => Math.hypot(c[0] - cup[0], c[2] - cup[2]) < 3);
  sands.sort((a, b) => Math.hypot(a[0] - cup[0], a[2] - cup[2]) - Math.hypot(b[0] - cup[0], b[2] - cup[2]));
  if (sands[0]) pts.push(sands[0]);
  let pose = wide;
  for (let i = 0; i < 20; i++) {
    const p = mg3dMixPose(low, wide, i / 20);
    const cam = cameraMatrices(p, 100 * aspect, 100);
    const inside = pts.every((q) => {
      const o = project(cam, q);
      const y = o.y / 50 - 1;
      return o.depth > -1 && o.depth < 1 && Math.abs(o.x / (50 * aspect) - 1) <= 0.9 && y >= -0.92 && y <= 0.62;
    });
    if (inside && !hidden(h, p.eye, cup) && !hidden(h, p.eye, pts[0]!)) {
      pose = p;
      break;
    }
  }
  if (lossKeys.size > 24) lossKeys.clear();
  lossKeys.set(key, pose);
  return pose;
}

/** The hole's own frame: its middle, its way (up or down the world) and its size against the mockup's 10.4 × 5.2 m. */
function holeFrame(h: MgHole): { c: Vec3; f: number; k: number } {
  const c = mg3dPoint(h.box.x + h.box.w / 2, h.box.y + h.box.h / 2);
  return { c, f: h.cup.y > h.tee.y ? 1 : -1, k: Math.max((h.box.h * MG3D_M) / 10.4, (h.box.w * MG3D_M) / 5.2) };
}

/** The opening sweep's length (s): a second above the hole, 0.6 s down behind the ball. */
export const MG3D_SWEEP_DROP = 1;
/**
 * The sweep over a hole, `t` seconds in (0 to MG5_SWEEP_S): a slow drift from high on the player's right round towards
 * the tee, then down to the strike camera (`low`), where it is settled and the hole is ready to play.
 */
export function mg3dSweepPose(h: MgHole, aspect: number, t: number, low: CameraPose): CameraPose {
  const { c, f, k } = holeFrame(h);
  const tall = tallShape(aspect);
  const u = clamp01(t / MG3D_SWEEP_DROP);
  // In the mockup's frame the hole's middle is 3.9 m down it; x runs to the player's right.
  const at = (x: number, y: number, z: number): Vec3 => [c[0] - f * x * k, y * k, c[2] - f * (z + 3.9) * k];
  const high: CameraPose = {
    eye: tall ? at(lerp(1.7, 0.95, u), lerp(7.6, 6.7, u), lerp(5.3, 5.6, u)) : at(lerp(1.8, 1.0, u), lerp(7.2, 6.4, u), lerp(5.2, 5.5, u)),
    target: at(lerp(-0.22, -0.12, u), 0, tall ? -3.6 : -3.55),
    up: [0, 1, 0],
    fovY: tall ? 60 : 50.5,
    near: 0.05,
    far: FAR,
  };
  return mg3dMixPose(high, low, smooth((t - MG3D_SWEEP_DROP) / 0.6));
}

/**
 * The camera's pose for a state on a box of aspect `aspect`; `endS` the seconds since the run ended (finishes); `stand`
 * the aim camera's stand (mg3dStand, for the lie and the canvas it is drawn on).
 */
export function mg3dPose(s: MinigolfState, aspect: number, endS = 0, stand: Mg3dStand = { pitch: lowPitch(aspect), rise: 0 }): CameraPose {
  const h = mg3dHole(s);
  const shot = mg3dShot(s);
  if (shot === "aim") return lowPose(s.x, s.y, mg3dViewDir(h, s.x, s.y), aspect, stand);
  if (shot === "win") {
    const c = mg3dUnits(h.cup.x, h.cup.y);
    const f = mg3dViewDir(h, s.fromX, s.fromY);
    // Low behind the cup on the side the ball came from, turned only as far as it must for a clear view. It doesn't move:
    // the finish plays in it.
    const { turn: a, d } = winStand(h, c, f);
    const bx = -f.x * Math.cos(a) + f.y * Math.sin(a);
    const bz = -f.y * Math.cos(a) - f.x * Math.sin(a);
    // Where a wall forces the camera forwards, widen the lens by the same ratio.
    // Keep the cup and pin at their signed scale without moving either on the green.
    const half = strike(aspect).fov * Math.PI / 360;
    const fovY = s.rev >= MINIGOLF_REV_CLUB && d < WIN_D ? Math.atan(Math.tan(half) * WIN_D / d) * 360 / Math.PI : strike(aspect).fov;
    return { eye: [c[0] + bx * d, WIN_UP, c[2] + bz * d], target: [c[0] - bx * 2.8, -0.03, c[2] - bz * 2.8], up: [0, 1, 0], fovY, near: 0.05, far: FAR };
  }
  if (s.over) return lossPose(h, s, aspect);
  const f = mg3dViewDir(h, s.fromX, s.fromY);
  const run = mg3dMixPose(chasePose(s.x, s.y, f, aspect), overPose(s.x, s.y, f, aspect), mg3dRise(h, s.x, s.y, f));
  if (shot === "rest") return run;
  return mg3dMixPose(lowPose(s.fromX, s.fromY, f, aspect, stand), run, smooth(rollSeconds(s) / 0.9));
}

/**
 * The camera's matrices for a state on a canvas of `width` × `height` px; `fit` where the world box lies on it (the
 * aim camera keeps the ball clear above the tip there).
 */
export function mg3dCamera(s: MinigolfState, width: number, height: number, endS = 0, fit: Mg3dFit = mg3dFitOf(width)): CameraMatrices {
  return cameraMatrices(mg3dPose(s, width / height, endS, mg3dStand(s, width, height, fit)), width, height);
}

/**
 * The plan camera (the map button): the whole hole from behind and above the tee, its field of view the smallest that
 * fits all of it (its outline at the felt and 0.6 m up: the walls, the towers' feet) inside ±0.95 of the box.
 */
export function mg3dPlanCamera(h: MgHole, width: number, height: number): CameraMatrices {
  return cameraMatrices(mg3dPlanPose(h, width, height), width, height);
}
export function mg3dPlanPose(h: MgHole, width: number, height: number): CameraPose {
  const pts: Vec3[] = [];
  for (let i = 0; i < h.poly.length; i += 2) for (const y of [0, 0.6]) pts.push(mg3dUnits(h.poly[i]!, h.poly[i + 1]!, y));
  const { c, f, k } = holeFrame(h);
  const pose = (fov: number): CameraPose => ({
    eye: [c[0], 5.25 * k, c[2] - f * 9.25 * k],
    target: [c[0], 0, c[2] + f * 0.25 * k],
    up: [0, 1, 0],
    fovY: fov,
    near: 0.2,
    far: FAR,
  });
  let lo = 8;
  let hi = 100;
  for (let i = 0; i < 18; i++) {
    const fov = (lo + hi) / 2;
    const cam = cameraMatrices(pose(fov), width, height);
    const fits = pts.every((p) => {
      const q = project(cam, p);
      return Math.abs((q.x / width) * 2 - 1) <= 0.95 && Math.abs((q.y / height) * 2 - 1) <= 0.95;
    });
    if (fits) hi = fov;
    else lo = fov;
  }
  return pose(hi);
}

/** Seconds since the hole in play started (its first aim), from the sim's ticks (display only). */
export function mg3dHoleSeconds(s: Pick<MinigolfState, "tick" | "hole" | "pauseUntil">): number {
  return (s.tick - (s.hole === 0 ? 0 : s.pauseUntil)) / 60;
}

/** The hole start's plan: shown alone for 2 s, then it shrinks into the map button over 0.7 s (0 → 1; 1 is done). */
export function mg3dStartShrink(s: MinigolfState): number {
  // Only before the hole's first stroke.
  if (s.over || s.phase !== MG_AIM || s.strokes > 0) return 1;
  return smooth((mg3dHoleSeconds(s) - 2.0) / 0.7);
}

export interface Box {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

/** The screen box (px) of points through a camera. */
export function mg3dBox(cam: CameraMatrices, pts: readonly Vec3[]): Box {
  const b = { left: Infinity, top: Infinity, right: -Infinity, bottom: -Infinity };
  for (const p of pts) {
    const q = project(cam, p);
    b.left = Math.min(b.left, q.x);
    b.right = Math.max(b.right, q.x);
    b.top = Math.min(b.top, q.y);
    b.bottom = Math.max(b.bottom, q.y);
  }
  return b;
}

/** A circle's ring of points (scene) at centre c (world units), radius r (m), height h. */
export function mg3dRing(cx: number, cy: number, r: number, h: number, n = 32): Vec3[] {
  const c = mg3dUnits(cx, cy, h);
  const out: Vec3[] = [];
  for (let k = 0; k < n; k++) {
    const a = (k / n) * Math.PI * 2;
    out.push([c[0] + Math.cos(a) * r, h, c[2] + Math.sin(a) * r]);
  }
  return out;
}

/** The sphere's silhouette points (scene) for a ball of radius r centred at c (m): the bounds check's drawn ball. */
export function mg3dSphere(c: Vec3, r: number, n = 12): Vec3[] {
  const out: Vec3[] = [];
  for (let i = 0; i <= n; i++) {
    const th = (i / n) * Math.PI;
    for (let k = 0; k < 2 * n; k++) {
      const ph = (k / (2 * n)) * Math.PI * 2;
      out.push([c[0] + r * Math.sin(th) * Math.cos(ph), c[1] + r * Math.cos(th), c[2] + r * Math.sin(th) * Math.sin(ph)]);
    }
  }
  return out;
}

/** A wall as the view draws it (world px; `h` metres): a box along a centre line, `half` px either side of it. */
export interface Mg3dWall {
  ax: number;
  ay: number;
  bx: number;
  by: number;
  half: number;
  /** Its length runs on past each end by this much (px), closing the corners as the capsule's round ends do. */
  ext: number;
  h: number;
  kind: "fence" | "log" | "tall" | "castle" | "mill";
}

/** The fence's thickness (px), laid outside the fairway's edge, and the walls' heights (m). */
export const MG3D_FENCE_T = 5;
const WALL_H: Record<Mg3dWall["kind"], number> = { fence: 0.14, log: 0.12, tall: 0.26, castle: 0.55, mill: 0.3 };

function inPoly(poly: readonly number[], x: number, y: number): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 2; i < poly.length; j = i, i += 2) {
    const xi = poly[i]!;
    const yi = poly[i + 1]!;
    const xj = poly[j]!;
    const yj = poly[j + 1]!;
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

/**
 * Every solid edge of hole h as the view draws it (the bounds rule): the fence's inner face on the fairway's edge (its
 * thickness laid outside), every other wall centred on its segment with its collision radius either side, a gate's two
 * wall pieces as castle or windmill wall. The outlines of the buildings on a gate are drawn by the buildings themselves.
 */
export function mg3dWalls(h: MgHole): Mg3dWall[] {
  const skip = new Set<object>();
  const gateKind = new Map<object, "castle" | "mill">();
  for (const g of h.gates ?? []) g.segs.forEach((sg, i) => (i < 2 ? gateKind.set(sg, g.kind) : skip.add(sg)));
  const tall = new Set<object>(h.tall ?? []);
  const poly = h.poly.map((v) => v / 256);
  const out: Mg3dWall[] = [];
  for (const sg of h.segs) {
    if (skip.has(sg)) continue;
    const ax = sg.ax / 256;
    const ay = sg.ay / 256;
    const bx = sg.bx / 256;
    const by = sg.by / 256;
    const l = Math.hypot(bx - ax, by - ay);
    if (l < 0.5) continue;
    if (sg.r === 0) {
      let nx = -(by - ay) / l;
      let ny = (bx - ax) / l;
      if (inPoly(poly, (ax + bx) / 2 + nx * 3, (ay + by) / 2 + ny * 3)) {
        nx = -nx;
        ny = -ny;
      }
      const o = MG3D_FENCE_T;
      out.push({ ax: ax + nx * o, ay: ay + ny * o, bx: bx + nx * o, by: by + ny * o, half: o, ext: o, h: WALL_H.fence, kind: "fence" });
      continue;
    }
    const r = sg.r / 256;
    const kind = gateKind.get(sg) ?? (tall.has(sg) ? "tall" : "log");
    out.push({ ax, ay, bx, by, half: r, ext: r * 0.7, h: WALL_H[kind], kind });
  }
  return out;
}
