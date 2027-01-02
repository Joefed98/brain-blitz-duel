import { drawGhostTag, liveRivalsNow, RACE_GHOST_ALPHA } from "./courseGhosts.renderer";
import { diveRails } from "./slipstreamDive.renderer";
/**
 * Slipstream's signed look in the flat view (slipstreamRev 2; looks build, December 2026; display only): the daylight
 * velodrome, the numbered riders, the slipstream and the finishes of the 3D view (lib/three/games/slipstreamDayView.ts),
 * drawn on a 2D canvas from the state alone through the same signed camera. Players without the 3D engine, or with reduced
 * motion, see this one. The first stamp keeps the night hall (slipstream.renderer.ts).
 */
import { arcadeReducedEffects } from "@/lib/fx/lowEnd";
import { cameraMatrices, type CameraMatrices, type Vec3 } from "@/lib/three/projection";
import { ss3dChevronBands, ss3dCrank, ss3dDraftBound, ss3dFrame, ss3dRing, SS3D, SS3D_EXITS } from "@/lib/three/games/slipstream3dLayout";
import { DAY_BELL, DAY_FINISH, DAY_HALL, DAY_JUDGE, DAY_LINES, DAY_W, dayArch, dayFlat, dayOn, dayPose, daySeat, type P3 } from "@/lib/three/games/slipstreamDayLayout";
import { artHash, reducedMotion } from "./art.renderer";
import { characterNow } from "./cast/cast";
import { dressCut } from "./cast/castSuit.renderer";
import { drawGhostFigure, rivalGhostNow } from "./courseGhosts.renderer";
import { rivalAt, SS_DIST, SS_E_MAX, SS_LAP, SS_LAPS, SS_M, SS_RIVALS, SS_RUN_TICKS, slipstreamSprintNeed, type SlipstreamState } from "./slipstream";
import { slipstreamEnd, slipstreamEndRun, slipstreamEnergyBar, slipstreamOutcome, slipstreamShade, SLIPSTREAM2_FINISH_MS, type SlipstreamLossCause } from "./slipstream2End";
import { drawCut, flatSheet, type FlatCut } from "./flatSheet";
import { SS_CRANKS, SS_RIVAL_CRANKS, SS_SEEN } from "./slipstreamCuts";
import { SLIPSTREAM_CUT_LEAN, SLIPSTREAM_FLAT, SLIPSTREAM_FLAT_URL } from "./slipstreamFlat.data";
import { slipstreamBellTick, slipstreamOpenAttack } from "./slipstreamHud.renderer";
import { slipstreamRideE, SV_LAP, trackE } from "./slipstreamView";

type Ctx = CanvasRenderingContext2D;
export interface DayBounds { x0: number; y0: number; x1: number; y1: number }
interface Dot { x: number; y: number; /** Depth (m), and px a metre there. */ w: number; k: number }

const NAVY = "#14265e", GOLD = "#e2b04a", WHITE = "#f4f7fb", RED = "#d8203a", INK = "#14161f", STEEL = "#e4ebf2", RIB = "#b39a7e"; // design-lint-ignore: game art (the hall's paint)
const SUITS = [["#d8203a", "#ffffff"], ["#1f56d8", "#ffffff"], ["#13924a", "#ffffff"], ["#6a2bc4", "#ffffff"], ["#f1f4f9", "#10131c"]] as const; // design-lint-ignore: game art (the skinsuits)
const TONES = ["#8a5a3c", "#f0c7a4", "#f0c7a4", "#7c4e34", "#f0c7a4"] as const; // design-lint-ignore: game art (skin)
const SHIRTS = ["#1b3f9c", "#eef1f7", "#c23342", "#e0a93a", "#27a0b6", "#39415a", "#7fb2ea"] as const; // design-lint-ignore: game art (the crowd)
const FACES = ["#f0c7a4", "#8a5a3c", "#d9a07a"] as const; // design-lint-ignore: game art (skin)

const PINE = ["#e3b077", "#dfab71", "#e6b57c", "#dda76c", "#e1ad74"] as const; // design-lint-ignore: game art (pine)

const smooth = (a: number, b: number, v: number): number => {
  const t = Math.max(0, Math.min(1, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const f01 = (i: number, k: number): number => (artHash(i, k) % 1000) / 1000;

let ended: { tick: number; seed: number; at: number } | null = null;
/** Where the finish is: seconds into it, on the shared sequence's clock when it has one, else since the last tick. */
function finishOf(s: Readonly<SlipstreamState>, now: number): { t: number; win: boolean; cause: SlipstreamLossCause } | null {
  if (!s.ended) {
    ended = null;
    return null;
  }
  const end = slipstreamEnd(now), o = slipstreamOutcome(s), win = end ? end.win : o?.result === "win", cause = end?.cause ?? (o?.result === "loss" ? (o.cause as SlipstreamLossCause) : "clock");
  const ms = win ? SLIPSTREAM2_FINISH_MS.win : SLIPSTREAM2_FINISH_MS[cause];
  if (!ended || ended.tick !== s.tick || ended.seed !== s.seed) ended = { tick: s.tick, seed: s.seed, at: now };
  return { t: (end ? end.p * ms : reducedMotion() ? ms : Math.min(ms, now - ended.at)) / 1000, win, cause };
}

/** A shape's points on the canvas while it is traced. */
const PATH: number[] = [];
/** The lens: scene points on the canvas, and shapes clipped where they pass behind it. */
class Lens {
  private readonly m: Float32Array | readonly number[] | Float64Array;
  private readonly focal: number;
  constructor(cam: CameraMatrices, private readonly b: DayBounds, readonly ctx: Ctx, private readonly see: DayBounds) {
    this.m = cam.viewProj as unknown as readonly number[];
    this.focal = (b.y1 - b.y0) / 2 / Math.tan((cam.pose.fovY * Math.PI) / 360);
  }
  /** A scene point on the canvas; null when it is at the lens or behind it. */
  at(p: P3): Dot | null {
    const m = this.m, w = m[3]! * p[0] + m[7]! * p[1] + m[11]! * p[2] + m[15]!;
    if (w < 0.25) return null;
    const b = this.b, x = m[0]! * p[0] + m[4]! * p[1] + m[8]! * p[2] + m[12]!, y = m[1]! * p[0] + m[5]! * p[1] + m[9]! * p[2] + m[13]!;
    return { x: b.x0 + ((x / w + 1) / 2) * (b.x1 - b.x0), y: b.y0 + ((1 - y / w) / 2) * (b.y1 - b.y0), w, k: this.focal / w };
  }
  /** Fills a scene polygon; nothing when it is behind the camera or off the picture. */
  fill(pts: readonly P3[], ink: string | CanvasGradient): boolean {
    this.ctx.beginPath();
    if (!this.trace(pts)) return false;
    this.ctx.fillStyle = ink;
    this.ctx.fill();
    return true;
  }
  /** Several shapes of one ink that never lie over each other, in one fill. */
  fillAll(shapes: readonly (readonly P3[])[], ink: string): void {
    this.ctx.beginPath();
    let some = false;
    for (const q of shapes) some = this.trace(q) || some;
    if (!some) return;
    this.ctx.fillStyle = ink;
    this.ctx.fill();
  }
  /** Adds a scene polygon to the path, cut where it passes behind the lens; false when none of it is in the picture. */
  private trace(pts: readonly P3[]): boolean {
    const m = this.m, see = this.see, B = this.b, wide = B.x1 - B.x0, high = B.y1 - B.y0, N = 0.25, len = pts.length;
    let n = 0, left = true, right = true, over = true, under = true;
    const dot = (cx: number, cy: number, w: number): void => {
      const x = B.x0 + ((cx / w + 1) / 2) * wide, y = B.y0 + ((1 - cy / w) / 2) * high;
      if (x >= see.x0) left = false;
      if (x <= see.x1) right = false;
      if (y >= see.y0) over = false;
      if (y <= see.y1) under = false;
      PATH[n++] = x;
      PATH[n++] = y;
    };
    const last = pts[0]!;
    let ax = m[0]! * last[0] + m[4]! * last[1] + m[8]! * last[2] + m[12]!, ay = m[1]! * last[0] + m[5]! * last[1] + m[9]! * last[2] + m[13]!, aw = m[3]! * last[0] + m[7]! * last[1] + m[11]! * last[2] + m[15]!;
    for (let i = 0; i < len; i++) {
      const p = pts[i + 1 === len ? 0 : i + 1]!, cx = m[0]! * p[0] + m[4]! * p[1] + m[8]! * p[2] + m[12]!, cy = m[1]! * p[0] + m[5]! * p[1] + m[9]! * p[2] + m[13]!, cw = m[3]! * p[0] + m[7]! * p[1] + m[11]! * p[2] + m[15]!;
      if (aw >= N) dot(ax, ay, aw);
      if (aw >= N !== cw >= N) {
        const t = (N - aw) / (cw - aw);
        dot(ax + (cx - ax) * t, ay + (cy - ay) * t, N);
      }
      ax = cx;
      ay = cy;
      aw = cw;
    }
    if (n < 6 || left || right || over || under) return false;
    const g = this.ctx;
    g.moveTo(PATH[0]!, PATH[1]!);
    for (let i = 2; i < n; i += 2) g.lineTo(PATH[i]!, PATH[i + 1]!);
    g.closePath();
    return true;
  }
  /** A thread through scene points, `r` metres thick and tapering as it goes: one shape, so see-through ink never doubles. */
  thread(pts: readonly P3[], r: number, ink: string, least = 0.6): void {
    const d = pts.map((p) => this.at(p)), b = this.see, g = this.ctx;
    if (d.length < 2 || d.some((q) => q === null)) return this.line(pts, r, ink, least);
    const q = d as Dot[];
    if (q.every((p) => p.x < b.x0) || q.every((p) => p.x > b.x1) || q.every((p) => p.y < b.y0) || q.every((p) => p.y > b.y1)) return;
    const edge = q.map((p, i) => {
      const a = q[Math.max(0, i - 1)]!, c = q[Math.min(q.length - 1, i + 1)]!, dx = c.x - a.x, dy = c.y - a.y, h = Math.max(least, p.k * r) / 2 / Math.max(1e-6, Math.hypot(dx, dy));
      return [p.x - dy * h, p.y + dx * h, p.x + dy * h, p.y - dx * h] as const;
    });
    g.fillStyle = ink;
    g.beginPath();
    edge.forEach((e, i) => (i ? g.lineTo(e[0], e[1]) : g.moveTo(e[0], e[1])));
    for (let i = edge.length - 1; i >= 0; i--) g.lineTo(edge[i]![2], edge[i]![3]);
    g.fill();
  }
  /** A line through scene points, `r` metres thick (never under `least` px): stroked in runs of about one width. */
  line(pts: readonly P3[], r: number, ink: string, least = 0.6): void {
    const g = this.ctx;
    g.strokeStyle = ink;
    let from: Dot | null = null, wide = 0, open = false;
    const lay = (): void => {
      if (!open) return;
      g.lineWidth = wide;
      g.stroke();
      open = false;
    };
    for (const p of pts) {
      const d = this.at(p), b = this.see, o = d && from ? Math.max(d.k, from.k) * r : 0;
      if (d && from && Math.max(d.x, from.x) + o > b.x0 && Math.min(d.x, from.x) - o < b.x1 && Math.max(d.y, from.y) + o > b.y0 && Math.min(d.y, from.y) - o < b.y1) {
        const w = Math.max(least, ((d.k + from.k) / 2) * r);
        if (open && Math.abs(w - wide) > Math.max(0.25, wide * 0.08)) lay();
        if (!open) {
          g.beginPath();
          g.moveTo(from.x, from.y);
          wide = w;
          open = true;
        }
        g.lineTo(d.x, d.y);
      } else lay();
      from = d;
    }
    lay();
  }
}

function bolt(g: Ctx, x: number, y: number, h: number, ink: string): void {
  g.fillStyle = ink;
  g.beginPath();
  for (const [i, [px, py]] of [[0.12, -0.5], [-0.26, 0.08], [-0.02, 0.08], [-0.12, 0.5], [0.26, -0.1], [0.03, -0.1]].entries()) {
    if (i) g.lineTo(x + px! * h, y + py! * h);
    else g.moveTo(x + px! * h, y + py! * h);
  }
  g.fill();
}

/** The supporters, drawn once: each shirt and face, sitting quiet or with an arm up. */
let crowdSheet: HTMLCanvasElement | null | undefined;
const FAN = 24;
function fans(): HTMLCanvasElement | null {
  if (crowdSheet !== undefined) return crowdSheet;
  if (typeof document === "undefined") return (crowdSheet = null);
  const c = document.createElement("canvas");
  c.width = FAN * SHIRTS.length * 3;
  c.height = FAN * 4;
  const g = c.getContext("2d");
  if (!g) return (crowdSheet = null);
  g.lineCap = "round";
  for (let i = 0; i < SHIRTS.length * 3; i++) for (let up = 0; up < 2; up++) {
    const x = i * FAN + 12, y = up * FAN * 2, face = FACES[i % 3]!, shirt = SHIRTS[(i / 3) | 0]!;
    g.fillStyle = "#1c2440"; // design-lint-ignore: game art (the crowd)
    g.fillRect(x - 5, y + 36, 10, 12);
    g.strokeStyle = shirt;
    g.lineWidth = 4;
    for (const e of [-1, 1]) {
      g.beginPath();
      g.moveTo(x + e * 5, y + 25);
      g.lineTo(x + e * 8.5, y + (up ? 12 : 33));
      g.stroke();
      g.fillStyle = face;
      g.fillRect(x + e * 8.5 - 1.6, y + (up ? 7 : 33), 3.4, 3.4);
    }
    g.fillStyle = shirt;
    g.beginPath();
    g.roundRect(x - 6, y + 21, 12, 17, 3);
    g.fill();
    g.fillStyle = face;
    g.beginPath();
    g.arc(x, y + 15.5, 4.6, 0, 7);
    g.fill();
    g.fillStyle = i % 2 ? "#2a1c14" : "#5a3a22"; // design-lint-ignore: game art (hair)
    g.beginPath();
    g.arc(x, y + 14.4, 4.7, Math.PI, 0);
    g.fill();
  }
  return (crowdSheet = c);
}

/** The hall round the lap, once: what stands where never changes. */
const STEP = 2.5, NSEG = Math.round(SV_LAP / STEP);
let hall: { s: number; floor: P3; top: P3; seat: { d: number; y: number }; mid: P3 }[] | null = null;
const segments = () => (hall ??= Array.from({ length: NSEG + 1 }, (_, i) => {
  const s = i * STEP;
  return { s, floor: dayFlat(s, -2.6), top: dayOn(s, DAY_W), seat: daySeat(s), mid: dayOn(s, 3.5) };
}));
/** The supporters' cuts: seven people, four poses each. */
const FANS: readonly FlatCut[] = Array.from({ length: 28 }, (_, n) => SLIPSTREAM_FLAT[`f${n >> 2}${n & 3}` as "f00"]);
/** What never moves is worked out once: each piece's stand, and where its supporters are. */
const seated: P3[][] = [], supporters: Supporter[][] = [];
/** Where a supporter is, when they cheer, how they bob, and which figure they are. */
interface Supporter { at: P3; id: number; keen: number; pace: number; look: number }
interface Boards { band: P3[]; pine: P3[]; planks: P3[][][]; joints: P3[][]; edge: P3[]; lines: P3[][] }
/** How finely a piece of the track is cut: [cuts along it, planks across it, how far it reaches under the next (m)]. */
const FINE = [[4, 14, 0.02], [1, 14, 0.02], [1, 14, 0.08], [1, 5, 0.08]] as const;
const boards: Boards[] = [];
/** A piece of the track: the blue band, the pine and its planks by colour, their joints close by, its white edge and lines. */
function boardsOf(i: number, fine: 0 | 1 | 2 | 3): Boards {
  const had = boards[i * 4 + fine];
  if (had) return had;
  const [cuts, n, past] = FINE[fine], from = i * STEP;
  const way = Array.from({ length: cuts + 1 }, (_, c) => from + (c * STEP) / cuts + (c === cuts ? past : 0)), back = way.slice().reverse();
  const strip = (at: (q: number, u: number) => P3, u0: number, u1: number): P3[] => [...way.map((q) => at(q, u0)), ...back.map((q) => at(q, u1))];
  const range = (k: number) => Array.from({ length: k }, (_, j) => j);
  return (boards[i * 4 + fine] = {
    band: strip(dayFlat, 0, -2.6),
    pine: strip(dayOn, 0.01, DAY_W),
    planks: range(5).map((c) => range(n).filter((j) => (j * 7 + 3) % 5 === c).map((j) => strip(dayOn, Math.max(0.01, (j * DAY_W) / n), ((j + 1) * DAY_W) / n))),
    joints: way.slice(0, cuts).flatMap((a, c) => range(14).filter((j) => f01(i * 4 + c, j) < 0.3).map((j): P3[] => [dayOn(a, j / 2), dayOn(a, j / 2 + 0.5), dayOn(a + 0.02, j / 2 + 0.5), dayOn(a + 0.02, j / 2)])),
    edge: strip(dayFlat, -2.74, -2.6),
    lines: DAY_LINES.map((u) => strip(dayOn, u - 0.03, u + 0.03)),
  });
}
/** The hall's ribs and hoops, the infield rail and its posts. */
let steel: { ribs: P3[][]; hoops: [number, P3[]][]; rails: P3[][]; posts: P3[][] } | null = null;
const steelwork = () => (steel ??= {
  ribs: Array.from({ length: Math.ceil(NSEG / 5) }, (_, k) => [dayFlat(k * 5 * STEP, DAY_HALL.out, 4), ...[0, 0.2, 0.4, 0.6, 0.8, 1].map((t) => dayArch(k * 5 * STEP, t))]),
  hoops: [0, 0.17, 0.34, 0.52, 0.7, 0.86].map((t) => [t, Array.from({ length: 51 }, (_, i) => dayArch(i * 5, t))]),
  rails: [0.55, 1].map((y) => segments().map((q) => dayFlat(q.s, -5.56, y))),
  posts: segments().map((q) => [dayFlat(q.s, -5.56), dayFlat(q.s, -5.56, 1)]),
});
const lift = (p: P3, y: number): P3 => [p[0], p[1] + y, p[2]];

/** Asked for as the stage opens, so the riders' pictures are there by the first frame. */
export const loadSlipstreamFlat = (): void => void flatSheet(SLIPSTREAM_FLAT_URL);

/** Which of a turn's `n` pictures the crank is nearest. */
const turnOf = (crank: number, n: number): number => ((Math.round((crank / (Math.PI * 2)) * n) % n) + n) % n;
const MY_CUTS = Object.entries(SLIPSTREAM_FLAT).flatMap(([name, cut]) => (name.startsWith("me") ? [cut as FlatCut] : []));
/**
 * A rider's picture (the final Captain, or rival `no`), cut from the 3D view by scripts/shots/flat-cuts.ts and stood where
 * the sim has him, tipped to the banking he is on. False until the pictures have arrived, and for a rival seen from the
 * side or the front, far round the track, who is drawn from code.
 */
function photo(L: Lens, s: number, e: number, eye: Vec3, no: number, crank: number, up: number, sit: number): boolean {
  const img = flatSheet(SLIPSTREAM_FLAT_URL);
  if (!img) return false;
  const f = ss3dFrame(s, e), o = dayOn(s, e, 0), to = (v: Vec3, k: number): P3 => [o[0] + v[0] * k, o[1] + v[1] * k, o[2] + v[2] * k];
  const at = L.at(o), top = L.at(to(f.normal, 0.5));
  if (!at || !top || at.k < 2) return true;
  let name = `me${up > 0.5 ? 1 : 0}${turnOf(crank, SS_CRANKS)}`;
  if (no >= 0) {
    const v = [o[0] - eye[0], o[2] - eye[2]] as const, turn = Math.atan2(v[1] * f.fwd[0] - v[0] * f.fwd[2], v[0] * f.fwd[0] + v[1] * f.fwd[2]);
    if (Math.abs(turn) > 0.95) return false;
    name = `r${no}${Math.hypot(...v) < 11 ? 0 : turn > SS_SEEN[2].yaw / 2 ? 2 : 1}${turnOf(crank, SS_RIVAL_CRANKS)}`;
  }
  const cut = SLIPSTREAM_FLAT[name as "me00"] as FlatCut, rock = Math.sin(crank) * 0.05 * up * (1 - sit);
  const who = no < 0 ? characterNow() : null;
  drawCut(L.ctx, who ? dressCut(img, MY_CUTS, cut, who) : img, cut, at.x, at.y, at.k, Math.atan2(top.x - at.x, at.y - top.y) - SLIPSTREAM_CUT_LEAN[name as "me00"][0] + rock);
  return true;
}

/** The bell on its stand and its judge, from the same pictures: `laps` lamps lit, the bell swung, his arm up as it rings. */
function bellPhoto(L: Lens, img: HTMLCanvasElement, laps: number, swing: number, hail: number, clock: number, waves: (x: number, y: number) => void): void {
  const o = dayFlat(DAY_BELL.s, DAY_BELL.d), face = dayFlat(-16, 1.4), far = Math.hypot(face[0] - o[0], face[2] - o[2]), f = [(face[0] - o[0]) / far, (face[2] - o[2]) / far] as const;
  const on = (x: number, y: number, z: number): P3 => [o[0] + f[1] * x + f[0] * z, y, o[2] - f[0] * x + f[1] * z], put = (cut: FlatCut, foot: P3, turn = 0): void => {
    const at = L.at(foot), up = L.at(lift(foot, 1));
    if (at && up) drawCut(L.ctx, img, cut, at.x, at.y, at.k, Math.atan2(up.x - at.x, at.y - up.y) + turn);
  };
  put(SLIPSTREAM_FLAT.stand, o);
  put(SLIPSTREAM_FLAT.bell, on(0, 2.28, 0), swing);
  for (let i = 0; i < laps; i++) {
    const x = (i - 1) * 0.4, q = L.at(on(x, 0.2, Math.sqrt(0.97 ** 2 - x * x) + 0.1));
    if (!q) continue;
    for (const [r, ink] of [[0.24, "rgba(255,178,58,.35)"], [0.1, "#ffd05a"]] as const) { // design-lint-ignore: game art (the lap lamps)
      L.ctx.fillStyle = ink;
      L.ctx.beginPath();
      L.ctx.arc(q.x, q.y, q.k * r, 0, 7);
      L.ctx.fill();
    }
  }
  put(SLIPSTREAM_FLAT[hail ? (Math.sin(clock * 5) > 0 ? "judge2" : "judge1") : "judge0"], dayFlat(DAY_JUDGE.s, DAY_JUDGE.d));
  const c = L.at(on(0, 1.75, 0.35));
  if (c) waves(c.x, c.y);
}

interface Look { suit: string; ink: string; skin: string; no: string; me: boolean }
/** A rider from his joints, through the lens: `up` 0…1 out of the saddle, `sit` 0…1 easing up after the line. */
function rider(L: Lens, s: number, e: number, look: Look, crank: number, up: number, sit: number, t: number): void {
  const f = ss3dFrame(s, e), o = dayOn(s, e, 0), rock = Math.sin(crank) * 0.08 * up;
  // Metres ahead of the bottom bracket, off the boards, to his own right.
  const at = (x: number, h: number, r: number): P3 => {
    const q = r + rock * h;
    return [0, 1, 2].map((i) => o[i]! + f.fwd[i]! * x + f.normal[i]! * h + f.across[i]! * q) as P3;
  };
  const g = L.ctx, here = L.at(at(0, 0.8, 0));
  if (!here || here.k < 2) return;
  g.lineCap = g.lineJoin = "round";
  // The shadow he throws on the boards.
  const shade = L.at(at(-0.1, 0.01, -0.35));
  if (shade) {
    g.fillStyle = "rgba(74,40,14,.24)"; // design-lint-ignore: game art (shadow)
    g.beginPath();
    g.ellipse(shade.x, shade.y, shade.k * 0.42, shade.k * 0.2, -0.5, 0, 7);
    g.fill();
  }
  const wheel = (x: number, disc: boolean) => {
    const pts = Array.from({ length: 17 }, (_, i) => at(x + Math.cos((i / 8) * Math.PI) * 0.335, 0.335 + Math.sin((i / 8) * Math.PI) * 0.335, 0));
    if (disc) L.fill(pts, "#1b1e2a"); // design-lint-ignore: game art (the bike)
    L.line(pts, 0.03, "#0b0d14"); // design-lint-ignore: game art (the bike)
  };
  const bike = look.me ? "#1c2c74" : "#1b1e2a"; // design-lint-ignore: game art (the bike)
  wheel(0.58, false);
  L.line([at(0.58, 0.335, 0), at(0.48, 0.86, 0)], 0.05, bike);
  L.line([at(0.48, 0.8, 0), at(0, 0.28, 0), at(-0.12, 0.86, 0), at(0.48, 0.8, 0)], 0.05, bike);
  L.line([at(0, 0.28, 0), at(-0.41, 0.335, 0), at(-0.12, 0.8, 0)], 0.03, bike);
  L.line([at(0.55, 0.88, -0.2), at(0.52, 0.9, 0), at(0.55, 0.88, 0.2)], 0.03, "#0b0d14"); // design-lint-ignore: game art (the bike)
  const hip = 0.98 + 0.1 * up + 0.04 * sit, hx = -0.16 + 0.12 * up, sh = 1.24 + 0.05 * up + 0.24 * sit, sx = 0.34 - 0.2 * sit;
  const suit = look.me ? "#171a26" : look.suit, dark = "#10131c"; // design-lint-ignore: game art (kit)
  const leg = (r: number, a: number) => {
    const fx = Math.cos(a) * 0.165, fy = 0.28 + Math.sin(a) * 0.165 + 0.05, kx = (hx + fx) / 2 + 0.24, ky = (hip + fy) / 2 + 0.05;
    L.line([at(hx, hip, r * 0.09), at(kx, ky, r * 0.12)], 0.15, dark);
    L.line([at(kx, ky, r * 0.12), at(fx - 0.05, fy + 0.1, r * 0.11)], 0.095, look.me ? dark : look.skin);
    if (!look.me) L.line([at((kx + fx * 3) / 4 - 0.03, (ky + fy * 3) / 4 + 0.1, r * 0.11), at(fx - 0.05, fy + 0.07, r * 0.11)], 0.09, RED);
    L.line([at(fx - 0.08, fy, r * 0.11), at(fx + 0.12, fy - 0.03, r * 0.11)], 0.08, look.me ? GOLD : INK);
  };
  leg(1, crank);
  wheel(-0.41, true);
  leg(-1, crank + Math.PI);
  const hand = (r: number): P3 => at(0.56, 0.9, r * 0.2), hold = 1 - 0.9 * sit;
  for (const r of [-1, 1]) {
    L.line([at(sx, sh, r * 0.17), at(lerp(sx, 0.56, 0.5), lerp(sh, 0.9, 0.55), r * 0.29)], 0.1, suit);
    L.line([at(lerp(sx, 0.56, 0.5), lerp(sh, 0.9, 0.55), r * 0.29), hand(r)], 0.075, look.me ? suit : look.skin);
    if (hold > 0) L.line([hand(r), at(0.58, 0.9, r * 0.2)], 0.09, INK);
  }
  // The head beyond his back.
  const head = L.at(at(sx + 0.24, sh + 0.14, 0));
  const helmet = () => {
    if (!head) return;
    const R = head.k * 0.135;
    g.fillStyle = look.me ? "#171a26" : NAVY; // design-lint-ignore: game art (kit)
    g.beginPath();
    g.ellipse(head.x, head.y, R * 0.86, R * 1.1, 0, 0, 7);
    g.fill();
    g.fillStyle = "rgba(255,255,255,.22)"; // design-lint-ignore: game art (shine)
    g.beginPath();
    g.ellipse(head.x - R * 0.3, head.y - R * 0.45, R * 0.3, R * 0.42, 0, 0, 7);
    g.fill();
    if (look.me) {
      g.strokeStyle = GOLD;
      g.lineWidth = Math.max(1, R * 0.16);
      g.beginPath();
      g.moveTo(head.x, head.y - R * 1.05);
      g.lineTo(head.x, head.y + R * 0.9);
      g.stroke();
    }
  };
  helmet();
  L.fill([at(hx - 0.16, hip + 0.02, -0.12), at(hx - 0.05, hip + 0.1, -0.15), at(hx - 0.05, hip + 0.1, 0.15), at(hx - 0.16, hip + 0.02, 0.12), at(hx - 0.1, hip - 0.12, 0.13), at(hx - 0.1, hip - 0.12, -0.13)], dark);
  L.fill([at(hx - 0.1, hip + 0.06, -0.14), at((hx + sx) / 2, (hip + sh) / 2 + 0.09, -0.17), at(sx, sh + 0.05, -0.2), at(sx + 0.07, sh + 0.07, 0), at(sx, sh + 0.05, 0.2), at((hx + sx) / 2, (hip + sh) / 2 + 0.09, 0.17), at(hx - 0.1, hip + 0.06, 0.14)], suit);
  const back = L.at(at((hx + sx) / 2 + 0.02, (hip + sh) / 2 + 0.12, 0));
  if (look.me) {
    // The gold cape, its hem lifting on the wind.
    const wave = (i: number) => 0.05 * Math.sin(t * 7 + i * 1.7), hem = [-1, -0.5, 0, 0.5, 1].map((r, i) => at(hx - 0.42 - 0.03 * (i % 2), hip + 0.06 + wave(i) + 0.08 * (1 - sit), r * 0.27));
    L.fill([at(sx + 0.02, sh + 0.09, -0.19), at(sx + 0.07, sh + 0.12, 0), at(sx + 0.02, sh + 0.09, 0.19), at((hx + sx) / 2 - 0.05, (hip + sh) / 2 + 0.15, 0.24), ...hem.slice().reverse(), at((hx + sx) / 2 - 0.05, (hip + sh) / 2 + 0.15, -0.24)], "#f2b71f"); // design-lint-ignore: game art (the cape)
    for (const [i, r] of [-0.5, 0.05, 0.6].entries()) L.line([at(sx, sh + 0.1, r * 0.17), hem[i + 1]!], 0.022, "rgba(150,92,0,.45)"); // design-lint-ignore: game art (the cape's folds)
    const mid = L.at(at((hx + sx) / 2 - 0.04, (hip + sh) / 2 + 0.16, 0));
    if (mid) bolt(g, mid.x, mid.y, mid.k * 0.3, "#171a26"); // design-lint-ignore: game art (his mark)
    helmet();
  } else if (back && back.k > 9) {
    g.fillStyle = look.ink;
    g.font = `800 ${Math.max(7, back.k * 0.19).toFixed(1)}px Archivo, system-ui, sans-serif`;
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(look.no, back.x, back.y);
  }
}
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;

/** The whole picture over the bounds; `see` is the part of it that shows, and what lies outside it is skipped. */
export function drawSlipstreamDay(ctx: Ctx, state: SlipstreamState, b: DayBounds, see: DayBounds = b): void {
  // The far seats are drawn thinner with each supporter a touch bigger. A slow phone's picture (coarse) has fewer threads of air.
  const coarse = arcadeReducedEffects(), still = reducedMotion(), now = still ? 0 : typeof performance === "undefined" ? 0 : performance.now(), fin = finishOf(state, now), over = fin !== null;
  const run = fin ? slipstreamEndRun(fin.win, fin.cause, fin.t) : { on: 0, ticks: 0 };
  const s = state.pos / SS_M + run.on, e = slipstreamRideE(state.lat, state.height), clock = still ? 0 : state.tick / 60 + (fin?.t ?? 0);
  const w = b.x1 - b.x0, h = b.y1 - b.y0, sprint = !over && state.sprint === 1 && state.energy > 0 ? 1 : 0;
  const cam = cameraMatrices(dayPose(s, e, w / h, { sprint: 0, swoop: 0, tow: 0, end: fin ? smooth(0, 1.1, fin.t) : 0 }), w, h), L = new Lens(cam, b, ctx, see), lap = Math.floor(s / SV_LAP) * SV_LAP, eye = cam.pose.eye;
  ctx.save();
  ctx.lineCap = "butt";

  /* ---- the sky through the glass, the ground outside, the ribs */
  const sky = ctx.createLinearGradient(0, b.y0, 0, b.y0 + h * 0.34);
  sky.addColorStop(0, "#6fb0ea"); // design-lint-ignore: game art (sky)
  sky.addColorStop(1, "#dcebf5"); // design-lint-ignore: game art (sky)
  ctx.fillStyle = sky;
  ctx.fillRect(b.x0, b.y0, w, h * 0.34);
  ctx.fillStyle = "#dcebf5"; // design-lint-ignore: game art (sky)
  ctx.fillRect(b.x0, b.y0 + h * 0.34, w, h * 0.66);
  // The stands' top edge across the picture: all that lies under it is painted over, so it is never drawn.
  const P = segments(), standOf = (i: number): P3[] => {
    const A = P[i]!, B = P[i + 1]!, d = A.seat, rows = DAY_HALL.rows;
    return (seated[i] ??= [dayFlat(A.s, d.d, d.y - 0.4), dayFlat(B.s, B.seat.d, B.seat.y - 0.4), dayFlat(B.s, B.seat.d + rows * 0.92, B.seat.y + rows * 0.56 + 0.4), dayFlat(A.s, d.d + rows * 0.92, d.y + rows * 0.56 + 0.4)]);
  };
  const COLS = 80, edge = new Float64Array(COLS + 1).fill(Infinity), colOf = (x: number) => ((x - b.x0) / w) * COLS;
  for (let i = 0; i < NSEG; i++) {
    const q = standOf(i), l = L.at(q[3]!), r = L.at(q[2]!);
    if (!l || !r || l.x === r.x) continue;
    const from = colOf(l.x), to = colOf(r.x);
    for (let k = Math.max(0, Math.ceil(Math.min(from, to))); k <= Math.min(COLS, Math.floor(Math.max(from, to))); k++) edge[k] = Math.min(edge[k]!, l.y + ((r.y - l.y) * (k - from)) / (to - from));
  }
  const behind = (x0: number, x1: number, y: number): boolean => {
    for (let k = Math.max(0, Math.floor(colOf(x0))); k <= Math.min(COLS, Math.ceil(colOf(x1))); k++) if (edge[k]! > y - 4) return false;
    return true;
  };
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2, c = L.at([Math.cos(a) * 260, 60 + 50 * f01(i, 3), Math.sin(a) * 260]);
    if (!c || c.x < b.x0 - 200 || c.x > b.x1 + 200 || behind(c.x - 108, c.x + 108, c.y - 34)) continue;
    ctx.fillStyle = "rgba(255,255,255,.55)"; // design-lint-ignore: game art (cloud)
    for (let j = 0; j < 5; j++) {
      ctx.beginPath();
      ctx.ellipse(c.x + (j - 2) * 34, c.y + 10 * Math.sin(j * 2 + i), 40, 14 + 10 * f01(i * 5 + j, 4), 0, 0, 7);
      ctx.fill();
    }
  }
  const near = (q: P3) => Math.hypot(q[0] - eye[0], q[2] - eye[2]);
  const { ribs, hoops, rails, posts } = steelwork();
  for (const q of ribs) L.line(q, 0.26, RIB, 1);
  for (const [t, q] of hoops) L.line(q, t ? 0.13 : 0.4, t ? RIB : STEEL, 0.7);
  for (let q = 3.1, i = 0; q < SV_LAP; q += 12.5, i++) {
    const p = dayArch(q, 0.2), f = ss3dFrame(q, 0).fwd, ink = ["#c23342", NAVY, "#f3f6fb", "#1f8fa8"][i % 4]!, mark = [WHITE, GOLD, NAVY, WHITE][i % 4]!; // design-lint-ignore: game art (banners)
    const X = (x: number, y: number): P3 => [p[0] + f[0] * x, p[1] + y, p[2] + f[2] * x], c = L.at(X(0, -3.6)), hung = [X(-0.95, -0.3), X(0.95, -0.3)].map((v) => L.at(v)), foot = [X(-0.95, -5.9), X(0.95, -5.9)].map((v) => L.at(v)), all = [...hung, ...foot];
    if (all.every((v) => v !== null) && behind(Math.min(...all.map((v) => v!.x)), Math.max(...all.map((v) => v!.x)), Math.min(...all.map((v) => v!.y)))) continue;
    if (L.fill([X(-0.95, -0.3), X(0.95, -0.3), X(0.95, -5.9), X(-0.95, -5.9)], ink) && c) bolt(ctx, c.x, c.y, c.k * 2, mark);
  }

  /* ---- the infield */
  const floor = ctx.createLinearGradient(0, b.y0 + h * 0.2, 0, b.y1);
  floor.addColorStop(0, "#a5b1c4"); // design-lint-ignore: game art (the infield)
  floor.addColorStop(1, "#8593aa"); // design-lint-ignore: game art (the infield)
  L.fill(P.filter((_, i) => i % 2 === 0).map((q) => q.floor), floor);

  /* ---- far to near: seats, boards, track */
  const order = P.slice(0, NSEG).map((q, i) => ({ i, z: near(q.mid) })).sort((a, c) => c.z - a.z), sheet = fans(), cast = flatSheet(SLIPSTREAM_FLAT_URL), cheer = over ? (fin.win ? 1 : 0.1) : 0.35 + 0.5 * smooth(2.3, 3, state.pos / SS_LAP);
  for (const { i, z } of order) {
    const A = P[i]!, B = P[i + 1]!, d = A.seat, top = A.top, end = B.top;
    const rows = DAY_HALL.rows, seats = standOf(i);
    if (L.fill(seats, z > 60 ? "#5a6a94" : "#33426e") && sheet) { // design-lint-ignore: game art (the stands)
      const skip = z > 18 ? 2 : 1, thin = z > 42 ? 2 : 1, big = thin > 1 ? 1.35 : skip > 1 ? 1.15 : 1, people = (supporters[i] ??= Array.from({ length: rows * 4 }, (_, n) => {
        const r = n >> 2, j = n & 3, id = i * 53 + r * 7 + j;
        return { at: dayFlat(A.s + ((j + f01(id, 1) * 0.5) * STEP) / 4, d.d + r * 0.92 + 0.45, d.y + r * 0.56), id, keen: f01(id, 2), pace: 5 + 3 * f01(id, 3), look: artHash(id, 4) };
      }));
      for (let r = rows - 1; r >= 0; r -= thin) for (let j = (r >> 1) & (skip - 1); j < 4; j += skip) {
        const { at, id, keen, pace, look } = people[r * 4 + j]!, c = L.at(at);
        if (!c || c.x < see.x0 - c.k || c.x > see.x1 + c.k || c.y < see.y0 - 5 || c.y - c.k * 2.4 > see.y1) continue;
        const arms = keen < cheer ? 1 : 0, bob = arms && !still ? Math.abs(Math.sin(clock * pace + id)) * 0.12 : 0, H = c.k * 1.75 * big, k = look % (SHIRTS.length * 3);
        if (cast) {
          // Arms up or one up as he cheers; clapping, or on a loss his hands on his head.
          const pose = arms ? (id % 5 < 3 ? 0 : 2) : over && !fin.win && id % 5 < 2 ? 3 : 1;
          drawCut(ctx, cast, FANS[(look % 7) * 4 + pose]!, c.x, c.y - bob * c.k, c.k * big);
        } else ctx.drawImage(sheet, k * FAN, arms * FAN * 2, FAN, FAN * 2, c.x - H / 4, c.y - H - bob * c.k, H / 2, H);
      }
    }
    // The track: the blue band, the pine laid along it in planks, its lines. Close by it is cut finer, so its curves stay curves.
    const laid = boardsOf(i, z < 16 ? 0 : z < 30 ? 1 : z < 34 ? 2 : 3), inner = L.fill(laid.band, "#2a72d2"), pine = L.fill(laid.pine, PINE[1]!); // design-lint-ignore: game art (the band)
    if (inner || pine) {
      // Its planks, a colour at a time (the second is down already).
      for (const c of [0, 2, 3, 4]) L.fillAll(laid.planks[c]!, PINE[c]!);
      if (z < 12) L.fillAll(laid.joints, "rgba(120,72,34,.4)"); // design-lint-ignore: game art (pine's joints)
      L.fill(laid.edge, WHITE);
      laid.lines.forEach((q, j) => L.fill(q, [INK, RED, "#1f5fd6"][j]!)); // design-lint-ignore: game art (the stayers' line)
    }
    // The ribs' shadows.
    if (i % 5 === 0) L.fill([dayFlat(A.s, -2.6), dayOn(A.s + 1.2, 0.02), dayOn(A.s + 3, DAY_W), dayOn(A.s + 3.6, DAY_W), dayOn(A.s + 1.8, 0.02), dayFlat(A.s + 0.6, -2.6)], "rgba(88,52,24,.17)"); // design-lint-ignore: game art (shadow)
    // The boards round the top, bolts along them.
    if (L.fill([top, end, lift(end, 1.05), lift(top, 1.05)], NAVY)) {
      L.fill([top, end, lift(end, 0.09), lift(top, 0.09)], "#27b7d6"); // design-lint-ignore: game art (the boards)
      L.line([lift(top, 1.1), lift(end, 1.1)], 0.13, WHITE);
      const c = L.at(lift(dayOn(A.s + STEP / 2, DAY_W), 0.56));
      if (c) bolt(ctx, c.x, c.y, c.k * 0.62, i % 2 ? WHITE : GOLD);
    }
  }
  // The narrow boards the pine is laid in, close by: seams of three strengths, a stroke for each.
  for (const [from, to, a] of [[-3, 9, 0.2], [9, 22, 0.1]] as const) for (let bold = 0; bold < 3; bold++) {
    ctx.strokeStyle = `rgba(112,66,30,${(a * (0.67 + bold / 3)).toFixed(3)})`; // design-lint-ignore: game art (pine's seams)
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    for (let j = 1; j * 0.25 < DAY_W; j++) if (Math.floor(f01(j, 9) * 3) === bold) for (let i = 0, on = false; i <= 12; i++) {
      const d = L.at(dayOn(s + from + ((to - from) * i) / 12, j * 0.25));
      if (d && on) ctx.lineTo(d.x, d.y);
      else if (d) ctx.moveTo(d.x, d.y);
      on = d !== null;
    }
    ctx.stroke();
  }
  // The finish line across them.
  for (const [a, c, ink] of DAY_FINISH) L.fill([dayOn(a, 0.02), dayOn(a, 3.5), dayOn(a, DAY_W), dayOn(c, DAY_W), dayOn(c, 3.5), dayOn(c, 0.02)], ["#f8f8f4", INK, RED][ink]!); // design-lint-ignore: game art (the line)
  // The infield's rail.
  for (const q of rails) L.line(q, 0.06, "#f3f6fa", 0.7); // design-lint-ignore: game art (rails)
  for (const q of posts) L.line(q, 0.05, "#f3f6fa", 0.6); // design-lint-ignore: game art (rails)

  /* ---- the bell, its lamps and its judge */
  const bt = slipstreamBellTick(state), rung = bt >= 0 && (!over || fin.win), since = rung ? (state.tick - bt) / 60 + (fin?.t ?? 0) : 0, swing = rung && !still ? 0.5 * Math.sin(clock * 9) * Math.max(over ? 0.5 : 0.25, 1 - since / 4) : 0;
  const BX = (x: number, y: number): P3 => [dayFlat(DAY_BELL.s, DAY_BELL.d)[0] + x, y, dayFlat(DAY_BELL.s, DAY_BELL.d)[2]], base = L.at(BX(0, 0.2));
  if (base && base.k > 4) {
    const K = base.k, laps = state.ended === 1 ? SS_LAPS : Math.min(SS_LAPS, Math.floor(state.pos / SS_LAP));
    const J = dayFlat(DAY_JUDGE.s, DAY_JUDGE.d), hail = rung ? 1 : 0, waves = (x: number, y: number) => {
      if (rung && !still) for (let i = 0; i < 3; i++) {
        const u = (since * 0.85 + i / 3) % 1;
        if (!over && since > 6) break;
        ctx.strokeStyle = `rgba(255,215,114,${((1 - u) * 0.6).toFixed(2)})`; // design-lint-ignore: game art (the ring's waves)
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(x, y, K * (0.5 + u * (over ? 3 : 1.6)), 0, 7);
        ctx.stroke();
      }
    };
    const bellDrawn = (): void => {
      L.line([BX(-0.62, 0.3), BX(-0.62, 2), BX(0.62, 2), BX(0.62, 0.3)], 0.1, WHITE);
      ctx.fillStyle = NAVY;
      ctx.beginPath();
      ctx.ellipse(base.x, base.y, K * 0.8, K * 0.3, 0, 0, 7);
      ctx.fill();
      for (let i = 0; i < SS_LAPS; i++) {
        ctx.fillStyle = i < laps ? "#ffd34a" : "#24377c"; // design-lint-ignore: game art (the lap lamps)
        ctx.beginPath();
        ctx.arc(base.x + (i - 1) * K * 0.36, base.y + K * 0.12, K * 0.09, 0, 7);
        ctx.fill();
      }
      const hang = L.at(BX(0, 1.95));
      if (hang) {
        ctx.save();
        ctx.translate(hang.x, hang.y);
        ctx.rotate(swing);
        ctx.fillStyle = GOLD;
        ctx.beginPath();
        ctx.moveTo(-K * 0.12, K * 0.06);
        ctx.quadraticCurveTo(-K * 0.24, K * 0.5, -K * 0.4, K * 0.74);
        ctx.lineTo(K * 0.4, K * 0.74);
        ctx.quadraticCurveTo(K * 0.24, K * 0.5, K * 0.12, K * 0.06);
        ctx.fill();
        ctx.restore();
        waves(hang.x, hang.y + K * 0.4);
      }
      const jp = (x: number, y: number): P3 => [J[0] + x, y, J[2]], tilt = still ? 0 : 0.12 * Math.sin(clock * 6);
      for (const r of [-1, 1]) L.line([jp(r * 0.09, 0.9), jp(r * 0.11, 0.05)], 0.16, NAVY);
      L.line([jp(0, 0.98), jp(0, 1.38)], 0.36, WHITE);
      L.line([jp(0.2, 1.42), jp(0.33, 1.15), jp(0.2, 0.98)], 0.09, WHITE);
      L.line(hail ? [jp(-0.2, 1.42), jp(-0.36, 1.68), jp(-0.34 + tilt, 1.98)] : [jp(-0.2, 1.42), jp(-0.28, 1.15), jp(-0.26, 0.9)], 0.09, hail ? TONES[1] : WHITE);
      const face = L.at(jp(0, 1.68));
      if (face) {
        ctx.fillStyle = TONES[1];
        ctx.beginPath();
        ctx.arc(face.x, face.y, face.k * 0.12, 0, 7);
        ctx.fill();
        ctx.fillStyle = "#2a1c14"; // design-lint-ignore: game art (hair)
        ctx.beginPath();
        ctx.arc(face.x, face.y - face.k * 0.02, face.k * 0.125, Math.PI * 0.95, Math.PI * 2.05);
        ctx.fill();
      }
    };
    if (cast) bellPhoto(L, cast, laps, swing, hail, still ? 0 : clock, waves);
    else bellDrawn();
  }

  /* ---- the swoop's arrows and the cover ring, exactly the sim's */
  if (!over) {
    const up = Math.max(state.up, state.height / 256);
    ctx.save();
    for (const exit of [...SS3D_EXITS.map((x) => x + lap), SS3D_EXITS[0]! + lap + SV_LAP]) {
      const c = ss3dChevronBands(exit, state.lv), bands = [[...c.perfect, 1], [...c.good[0], 0], [...c.good[1], 0]] as [number, number, number][];
      if (exit < s - 14 || exit > s + 70) continue;
      for (const [a, z, best] of bands) {
        ctx.globalAlpha = best ? lerp(0.28, 1, up) : lerp(0.12, 0.55, up);
        const n = Math.max(1, Math.round((z - a) / 0.9)), step = (z - a) / n, tall = (SS3D.chevE1 - SS3D.chevE0) / 4;
        for (let i = 0; i < n; i++) for (let j = 0; j < 4; j++) {
          const x = a + i * step, u = SS3D.chevE0 + j * tall;
          L.fill([dayOn(x, u + tall * 0.1), dayOn(x + step * 0.55, u + tall * 0.5), dayOn(x, u + tall * 0.9), dayOn(x + step * 0.4, u + tall * 0.9), dayOn(x + step * 0.95, u + tall * 0.5), dayOn(x + step * 0.4, u + tall * 0.1)], "#ffc53d"); // design-lint-ignore: game art (arrows)
        }
      }
    }
    ctx.restore();
    const open = slipstreamOpenAttack(state);
    if (open) {
      const o = rivalAt(state.rivals, open.r, state.tick), g = ss3dRing(o.pos / SS_M, o.lat, open.left);
      L.line(Array.from({ length: 41 }, (_, i) => dayOn(g.s + Math.cos((i / 20) * Math.PI) * ((SS3D.ringR0 + SS3D.ringR1) / 2) * g.scale, g.e + Math.sin((i / 20) * Math.PI) * ((SS3D.ringR0 + SS3D.ringR1) / 2) * g.scale, 0.02)), (SS3D.ringR1 - SS3D.ringR0) * g.scale, "#ffc93f"); // design-lint-ignore: game art (the cover ring)
    }
  }

  /* ---- each rider's slipstream, then the riders, far to near */
  const tick = Math.min(SS_RUN_TICKS, state.tick + Math.floor(run.ticks)), pack = Array.from({ length: SS_RIVALS }, (_, i) => ({ i, o: rivalAt(state.rivals, i, tick) }));
  if (!over) for (const { i, o } of pack) {
    const gap = o.pos / SS_M - s, on = state.draft === i;
    if (o.pos >= SS_DIST || gap <= 0 || gap > 40) continue;
    const d = ss3dDraftBound(o.pos / SS_M, o.lat, state.lv);
    // Its light on the boards, strongest at his wheel, filling exactly what the sim calls his slipstream.
    for (let q = 0; q < 8; q++) {
      ctx.globalAlpha = (on ? 0.2 : 0.07) * (1 - q / 9);
      const a = lerp(d.s1, d.s0, q / 8), c = lerp(d.s1, d.s0, (q + 1) / 8);
      L.fill([dayOn(a, d.e0), dayOn(c, d.e0), dayOn(c, d.e1), dayOn(a, d.e1)], "#8fe9f2"); // design-lint-ignore: game art (the slipstream)
    }
    // Threads of air over it, close together behind him and opening out as they flow back.
    const mid = (d.e0 + d.e1) / 2, half = (d.e1 - d.e0) / 2, way = (j: number, q: number): P3 => {
      const v = q / 12, r = ((j / 13) * 2 - 1) * (0.34 + 0.62 * v ** 0.7);
      return dayOn(lerp(d.s1, d.s0, v), mid + half * Math.max(-1, Math.min(1, r + 0.09 * v * Math.sin(q * 0.5 + j * 2.1 - clock * 5))), 0.02);
    };
    for (let j = 0; j < 14; j++) {
      const pts = Array.from({ length: 13 }, (_, q) => way(j, q)), ink = j % 3 ? "#7fe6f1" : "#e6fdff"; // design-lint-ignore: game art (the slipstream)
      if (coarse && j % 2) continue;
      ctx.globalAlpha = on ? 0.16 : 0.05;
      L.thread(pts, 0.07, ink, 1);
      ctx.globalAlpha = on ? 0.62 : 0.16;
      L.thread(pts.slice(0, 13 - (j % 4) * 2), 0.012, ink, 0.6);
    }
    ctx.globalAlpha = 1;
  }
  const here = L.at(dayOn(s, e, 0.9)), across = (r: number, u: number) => Math.abs((L.at(dayOn(r, u, 0.9))?.x ?? -1e4) - (here?.x ?? 0));
  const riders = pack.filter(({ o }) => o.pos / SS_M - s > -3.6 && o.pos / SS_M - s < 110).map(({ i, o }) => {
    const at = o.pos / SS_M, fin1 = state.rivals.finish[i]!;
    return { z: near(dayOn(at, trackE(o.lat))), mine: false, draw: () => {
      const crank = ss3dCrank(at, i * 1.7 + 0.6), up = o.v > state.lv.cruise && !(fin1 > 0 && tick > fin1) ? 1 : 0, sit = fin1 > 0 && tick > fin1 ? smooth(10, 50, tick - fin1) : 0;
      if (!photo(L, at, trackE(o.lat), eye, i, crank, up, sit)) rider(L, at, trackE(o.lat), { suit: SUITS[i]![0], ink: SUITS[i]![1], skin: TONES[i]!, no: `${i + 1}`, me: false }, crank, up, sit, clock);
    }, gap: at - s, x: across(at, trackE(o.lat)) };
  });
  // The other players of a live race, in their colours among the numbered five.
  for (const g of liveRivalsNow<SlipstreamState>()) {
    const at = g.run.pos / SS_M, u = slipstreamRideE(g.run.lat, g.run.height);
    if (at - s < -3.6 || at - s > 110) continue;
    riders.push({ z: near(dayOn(at, u)), mine: false, gap: at - s, x: across(at, u), draw: () => {
      const a = ctx.globalAlpha, head = L.at(dayOn(at, u, 1.9));
      ctx.globalAlpha = a * RACE_GHOST_ALPHA;
      rider(L, at, u, { suit: g.colour, ink: g.colour, skin: g.colour, no: "", me: false }, ss3dCrank(at), g.run.sprint && g.run.energy > 0 ? 1 : 0, 0, clock);
      ctx.globalAlpha = a;
      if (head) drawGhostTag(ctx, g, { x: head.x, y: head.y, w: 0, h: 0 });
    } });
  }
  const mine = near(dayOn(s, e));
  riders.push({ z: mine, mine: true, gap: 0, x: 0, draw: () => {
    if (!photo(L, s, e, eye, -1, ss3dCrank(s), sprint, 0)) rider(L, s, e, { suit: "", ink: "", skin: "", no: "", me: true }, ss3dCrank(s), sprint, 0, clock);
  } });
  // The opponent in a ranked race: your own rider where they are, washed in their colour.
  const g = over ? null : rivalGhostNow();
  if (g) {
    const at = g.gx / SS_M, on = slipstreamRideE(g.gy, g.gz ?? 0), feet = at - s > -3.6 && at - s < 110 ? L.at(dayOn(at, on)) : null;
    if (feet) {
      const k = feet.k, clear = (Math.hypot(at - s, on - e) - 0.5) / 1.3;
      riders.push({ z: near(dayOn(at, on)), mine: false, gap: 0, x: 0, draw: () => drawGhostFigure(ctx, { ...g, clear }, { x: feet.x - 1.6 * k, y: feet.y - 2.3 * k, w: 3.2 * k, h: 3 * k }, (c) => {
        const l = new Lens(cam, b, c, see);
        if (!photo(l, at, on, eye, -1, ss3dCrank(at), 0, 0)) rider(l, at, on, { suit: "", ink: "", skin: "", no: "", me: true }, ss3dCrank(at), 0, 0, clock);
      }) });
    }
  }
  // Each rider's shadow on the boards, back and down the banking from the roof's sun.
  const fall = (at: number, u: number) => {
    const c = L.at(dayOn(at - 0.7, u - 0.75)), p = L.at(dayOn(at - 1.7, u - 1.5)), q = L.at(dayOn(at - 1.15, u - 0.2));
    if (!c || !p || !q || c.k < 6) return;
    const turn = Math.atan2(p.y - c.y, p.x - c.x), long = Math.hypot(p.x - c.x, p.y - c.y), broad = c.k * 0.34;
    ctx.fillStyle = "rgba(74,40,14,.075)"; // design-lint-ignore: game art (shadow)
    for (const grow of [1.15, 0.95, 0.75]) {
      ctx.beginPath();
      ctx.ellipse(c.x, c.y, long * grow, broad * grow, turn, 0, 7);
      ctx.fill();
    }
  };
  fall(s, e);
  for (const { o } of pack) if (o.pos / SS_M - s > -2 && o.pos / SS_M - s < 45) fall(o.pos / SS_M, trackE(o.lat));
  for (const r of riders.sort((a, c) => c.z - a.z)) {
    // One between the camera and you is thinned, so you are never hidden.
    ctx.globalAlpha = !r.mine && r.gap < -0.4 && r.x < w * 0.2 ? 0.35 : 1;
    r.draw();
  }
  ctx.globalAlpha = 1;

  /* ---- the finish's light, and the one bar */
  const me = L.at(dayOn(s, e, 0.9)) ?? { x: (b.x0 + b.x1) / 2, y: b.y0 + h * 0.7 };
  if (fin?.win) {
    const k = smooth(0.05, 0.35, fin.t) * (1 - 0.82 * smooth(1, 2.6, fin.t)), c = L.at([15, 9, -46]) ?? { x: b.x0 + w * 0.4, y: b.y0 + h * 0.16 };
    ctx.globalCompositeOperation = "lighter";
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, w * 0.75);
    g.addColorStop(0, `rgba(255,200,70,${(0.5 * k).toFixed(3)})`); // design-lint-ignore: game art (the win's light)
    g.addColorStop(1, "rgba(255,180,40,0)"); // design-lint-ignore: game art (the win's light)
    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.scale(1, 0.32);
    ctx.fillStyle = g;
    ctx.fillRect(-w * 2, -h * 2, w * 4, h * 4);
    ctx.restore();
    for (let i = 0; i < 5; i++) {
      const x = b.x0 + w * (0.2 + i * 0.15), v = ctx.createLinearGradient(0, b.y0, 0, b.y0 + h * 0.45);
      v.addColorStop(0, `rgba(255,246,214,${(0.3 * k).toFixed(3)})`); // design-lint-ignore: game art (the win's light)
      v.addColorStop(1, "rgba(255,246,214,0)"); // design-lint-ignore: game art (the win's light)
      ctx.fillStyle = v;
      ctx.beginPath();
      ctx.moveTo(x - 5, b.y0);
      ctx.lineTo(x + 5, b.y0);
      ctx.lineTo(x + (i - 2) * 26 + 30, b.y0 + h * 0.45);
      ctx.lineTo(x + (i - 2) * 26 - 30, b.y0 + h * 0.45);
      ctx.fill();
    }
    ctx.globalCompositeOperation = "source-over";
  } else if (fin) {
    ctx.translate(b.x0, b.y0);
    slipstreamShade(ctx, w, h, me.x - b.x0, me.y - b.y0, smooth(0.35, 1.7, fin.t));
    ctx.translate(-b.x0, -b.y0);
  }
  ctx.translate(b.x0, b.y0);
  diveRails(ctx, w, h, state);
  slipstreamEnergyBar(ctx, w, h, state.energy / SS_E_MAX, slipstreamSprintNeed(state) / SS_E_MAX, fin ? 1 - smooth(0, 0.35, fin.t) : 1);
  ctx.restore();
}

/** The screen before the first frame: sky over the boards. */
export function slipstreamDayScene(ctx: Ctx, b: DayBounds): void {
  const g = ctx.createLinearGradient(0, b.y0, 0, b.y1);
  g.addColorStop(0, "#9ccbf0"); // design-lint-ignore: game art (sky)
  g.addColorStop(0.16, "#dcebf5"); // design-lint-ignore: game art (sky)
  g.addColorStop(0.17, "#e3b077"); // design-lint-ignore: game art (pine)
  g.addColorStop(1, "#dba76c"); // design-lint-ignore: game art (pine)
  ctx.fillStyle = g;
  ctx.fillRect(b.x0, b.y0, b.x1 - b.x0, b.y1 - b.y0);
}
