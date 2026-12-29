/**
 * Swish's signed look (the December 2026 looks build; binRev 12, today's stamp; display only). The after-hours office of the
 * signed mock-up (branch claude/sports-mockups-a, round-4/bintoss): dusk over the city, three brass pendants, the red bin,
 * the springy pad, the cardboard boxes, the books on their stool, the brass and glass shelf, the green fan and paper balls
 * thrown from the walnut desk, its own scene re-staged round the game's booth and rendered to pieces by
 * scripts/looks-art/sports-a/.
 *
 * The sim's places, sizes and camera are untouched: every piece was rendered at the sim's own size through the booth's camera
 * (swishLayout.ts), and each is laid corner to corner on where the sim has it now (`swLookMap`), so what is seen is what a
 * ball meets. What the player has called wears the gold line, and on a two-object call its number is painted on it; there are
 * no words, tags, aim line or power bar. Older stamps keep swish10.renderer.ts's boardwalk.
 */
import { scoreOutcome, WIN_SCORE, type RoundOutcome } from "@/lib/roundEnd/types";
import { arcadeReducedEffects } from "@/lib/fx/lowEnd";
import type { CameraMatrices } from "@/lib/three/projection";
import { beam, clamp01, dusk, footed, kitDraw, lightAt, mix, ramp, shadeAt, smooth, spareCanvas, type KitPiece, type LookSize } from "./lookKit.renderer";
import { countWord, lookFinishNow, type LookFinish } from "./lookFinish";
import { sportsSprite } from "./sportsSprites";
import {
  BINTOSS_REV_FLICK, SW_BALL_R, SW_BOOKS, SW_CRATE, SW_FAN, SW_FAN_HALF, SW_FAN_LEN, SW_FLY, SW_GLASS, SW_GLASS_MID, SW_GLASS_RISE, SW_GLASS_T, SW_H0,
  SW_ITEMS, SW_PAD, SW_RAIL_Z, SW_READY, SW_RIM_H, SW_RIM_R, SW_SHOW, SW_SWING_AMP, SW_THROWS, swBucketAt, swItemAt, swScore, type SwItem, type SwState,
} from "./swish10";
import { SW_EYE, SW_FIT_ASPECT, SW_FOV, swCamera, swPx, swScene, swScreen } from "./swishLayout";
import { swSetupNow, swSyncCall, type SwView } from "./swish10.renderer";
import { SWISH_KIT } from "./swishLook.data";

type Ctx = CanvasRenderingContext2D;
type Pt = { x: number; y: number };
type Size = LookSize;
type Pieces = Record<string, KitPiece>;
const KIT = SWISH_KIT as unknown as Pieces;

const P = 256;
const px = (v: number) => v / P;
/** public/sports/swish/: the pictures this look draws. */
export const SWISH_LOOK_ART = ["room", "kit"] as const;
/** Whether the run is won as it stands (150 or more: Joe, 24 Dec 2026). */
export const swWon = (s: SwState) => swScore(s) >= WIN_SCORE;
/** Today's stamp wears the signed look; every older one keeps the boardwalk. */
export const swSignedLook = (s: { rev?: number }) => (s.rev ?? 0) >= BINTOSS_REV_FLICK;

/* ------------------------------------------------------------------ the camera */

/** The booth's own camera over the whole play area (the signed screen has no bar under it). */
export const swLookCamera = (size: Size): CameraMatrices => swCamera(size.width, size.height - (size.foot ?? 0));

/** The signed 390 px screen's focal length, and the room picture's size and centre in its px. */
const TAN = Math.tan((SW_FOV * Math.PI) / 360);
const FOCAL = 195 / (TAN * SW_FIT_ASPECT);
const ROOM = { w: 520, h: 880, cx: 260, cy: 440 };
/** The desk's far edge, below the picture's centre. */
const DESK = 189;

interface Frame {
  cam: CameraMatrices;
  /** Canvas px to a signed px; the picture's centre. */
  u: number;
  cx: number;
  cy: number;
  w: number;
  h: number;
  /** Where the play area ends: above the phone's home bar, the picture's foot without one. */
  floor: number;
  desk: number;
}

export function swLookFrame(size: Size): Frame {
  const { width: w } = size;
  const h = size.height - (size.foot ?? 0);
  const u = (w / h >= SW_FIT_ASPECT ? h / 2 / TAN : w / 2 / (TAN * SW_FIT_ASPECT)) / FOCAL;
  return { cam: swLookCamera(size), u, cx: w / 2, cy: h / 2, w, h: size.height, floor: h, desk: h / 2 + DESK * u };
}

const pt = (f: Frame, x: number, z: number, h: number): Pt => swScreen(f.cam, swScene(x, z, h));
const pxAt = (f: Frame, x: number, z: number, h: number, r: number) => swPx(f.cam, swScene(x, z, h), r);

/** The signed screen the pieces were cut on, its centre at (0, 0). */
const REF = swLookFrame({ width: 390, height: 792 });
const refPt = (x: number, z: number, h: number): Pt => {
  const p = pt(REF, x, z, h);
  return { x: p.x - REF.cx, y: p.y - REF.cy };
};
const REF_BALL = pxAt(REF, 0, 0, SW_H0, SW_BALL_R);
const REF_BIN = pxAt(REF, 0, 265, 0, 1);
const REF_FAN = pxAt(REF, 74, 241, 0, 1);

/* ------------------------------------------------------------------ the objects */

/** Where each object stood when its picture was cut: its middle (sim px, the bin at 0, 265) and its face's angle. */
const POSES: Readonly<Record<string, readonly [number, number, number]>> = {
  "crate-0": [48, 265, 56409],
  "crate-180": [-48, 265, 9127],
  "crate-225": [-33.94, 231.06, 13049],
  "crate-315": [33.94, 231.06, 52487],
  "books-0": [46, 265, 56448],
  "books-45": [32.53, 297.53, 60872],
  "books-135": [-32.53, 297.53, 4664],
  "books-180": [-46, 265, 9088],
  "books-225": [-32.53, 232.47, 13013],
  "books-315": [32.53, 232.47, 52523],
  "pad-0": [47, 265, 56429],
  "pad-45": [33.23, 298.23, 60861],
  "pad-90": [0, 312, 0],
  "pad-135": [-33.23, 298.23, 4675],
  "pad-180": [-47, 265, 9107],
  "pad-225": [-33.23, 231.77, 13031],
  "pad-315": [33.23, 231.77, 52505],
  "glass-45": [38.89, 303.89, 60776],
  "glass-90": [0, 320, 0],
  "glass-135": [-38.89, 303.89, 4760],
};
const NAMES: Readonly<Record<number, string>> = { [SW_BOOKS]: "books", [SW_CRATE]: "crate", [SW_PAD]: "pad", [SW_GLASS]: "glass" };

interface Post {
  base: Pt;
  top: Pt;
  far: number;
}

const farOf = (x: number, z: number) => Math.hypot(x - SW_EYE[0], z + SW_EYE[2]);

/**
 * An object's four corners as the sim's hit test has them (rectHit: along = dx·cos + dz·sin, across = −dx·sin + dz·cos),
 * in sim px. swish10.renderer.ts's swItemCorners leans its corners the other way across, so the older stamps' boardwalk
 * draws a turned object up to a few px skewed; that is left as those rounds have always been drawn.
 */
export function swSimCorners(it: SwItem, tick: number): [number, number][] {
  const p = swItemAt(it, tick);
  const k = SW_ITEMS[it.kind]!;
  const a = (p.ang / 65536) * Math.PI * 2;
  const c = Math.cos(a);
  const s = Math.sin(a);
  return ([[-1, -1], [1, -1], [1, 1], [-1, 1]] as const).map(([u, w]) => [px(p.x) + c * u * k.hw - s * w * k.hd, px(p.z) + s * u * k.hw + c * w * k.hd]);
}

function posts(corners: readonly [number, number][], h1: number, at: (x: number, z: number, h: number) => Pt): Post[] {
  return corners.map(([x, z]) => ({ base: at(x, z, 0), top: at(x, z, h1), far: farOf(x, z) }));
}

const wrap = (a: number, turn: number) => {
  const m = ((a % turn) + turn) % turn;
  return m > turn / 2 ? m - turn : m;
};

export interface SwStrip {
  /** Source px (from the signed screen's centre) this strip covers, and its map to the canvas: a b c d e f. */
  x0: number;
  x1: number;
  m: readonly [number, number, number, number, number, number];
  /** Where the block's top edge runs across this strip (its lid is laid by itself above that line). */
  y0: number;
  y1: number;
}
export interface SwMap {
  piece: string;
  strips: SwStrip[];
  /** The block's lid: its corners on the picture (left, behind, right, near) and its own map. */
  lid: { at: readonly Pt[]; m: SwStrip["m"] };
  /** The object's own corners that can be seen, as the map lays them and as the sim has them (the check compares them). */
  laid: Pt[];
  sim: Pt[];
}

function affine(a: Pt, b: Pt, c: Pt, A: Pt, B: Pt, C: Pt): SwStrip["m"] {
  const x1 = b.x - a.x;
  const y1 = b.y - a.y;
  const x2 = c.x - a.x;
  const y2 = c.y - a.y;
  const d = x1 * y2 - x2 * y1 || 1;
  const m = (u: "x" | "y") => {
    const p = B[u] - A[u];
    const q = C[u] - A[u];
    return [(p * y2 - q * y1) / d, (q * x1 - p * x2) / d] as const;
  };
  const [ax, cx] = m("x");
  const [ay, cy] = m("y");
  return [ax, ay, cx, cy, A.x - ax * a.x - cx * a.y, A.y - ay * a.x - cy * a.y];
}
const mid = (a: Pt, b: Pt): Pt => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });

/** Lays an object's picture on the sim's own block, upright by upright: each face its own strips. */
export function swLookMap(f: Frame, it: SwItem, tick: number): SwMap {
  const k = SW_ITEMS[it.kind]!;
  const turn = it.kind === SW_GLASS ? 65536 : 32768;
  const ang = swItemAt(it, tick).ang;
  const name = NAMES[it.kind]!;
  let piece = "";
  let off = Infinity;
  for (const n in POSES) {
    if (!n.startsWith(name)) continue;
    const d = Math.abs(wrap(POSES[n]![2] - ang, turn));
    if (d < off) {
      off = d;
      piece = n;
    }
  }
  const [rx, rz, ra] = POSES[piece]!;
  const from = posts(swSimCorners({ ...it, x: rx * P, z: rz * P, ang: ra, mv: 0 }, 0), k.h1, refPt);
  // A box half a turn round is the same box, its corners two along.
  const flip = turn === 32768 && Math.abs(wrap(ra - ang, 65536)) > 16384 ? 2 : 0;
  const now = posts(swSimCorners(it, tick), k.h1, (x, z, h) => pt(f, x, z, h));
  const to = from.map((_, i) => now[(i + flip) % 4]!);
  let L = 0;
  let R = 0;
  let N = 0;
  from.forEach((p, i) => {
    if (p.base.x < from[L]!.base.x) L = i;
    if (p.base.x > from[R]!.base.x) R = i;
    if (p.far < from[N]!.far) N = i;
  });
  const strips: SwStrip[] = [];
  const both = from[N]!.base.x - from[L]!.base.x > 1 && from[R]!.base.x - from[N]!.base.x > 1;
  const F = 6 - L - N - R;
  // seen face on, only its front shows: its two nearest uprights, the two behind them in the lid
  const order = [0, 1, 2, 3].sort((i, j) => from[i]!.far - from[j]!.far);
  const [fl, fr] = from[order[0]!]!.base.x < from[order[1]!]!.base.x ? [order[0]!, order[1]!] : [order[1]!, order[0]!];
  const back = both ? [F] : [order[2]!, order[3]!];
  // each face in four upright slices, so its edges stay on the sim's as the perspective changes across it
  const along = (p: Pt, q: Pt, t: number): Pt => ({ x: mix(p.x, q.x, t), y: mix(p.y, q.y, t) });
  const face = (a: number, b: number) => {
    const cut = (t: number, set: Post[]) => ({ base: along(set[a]!.base, set[b]!.base, t), top: along(set[a]!.top, set[b]!.top, t) });
    for (let i = 0; i < 4; i++) {
      const [q, r, Q, R1] = [cut(i / 4, from), cut((i + 1) / 4, from), cut(i / 4, to), cut((i + 1) / 4, to)] as const;
      strips.push({ x0: q.base.x, x1: r.base.x, m: affine(q.base, r.base, mid(q.top, r.top), Q.base, R1.base, mid(Q.top, R1.top)), y0: q.top.y, y1: r.top.y });
    }
  };
  if (both) {
    face(L, N);
    face(N, R);
  } else face(fl, fr);
  strips[0]!.x0 = -999;
  strips.at(-1)!.x1 = 999;
  const tops = (set: Post[], i: number) => set[i]!.top;
  const behind = (set: Post[]) => mid(tops(set, back[0]!), tops(set, back[1] ?? back[0]!));
  const lid = both
    ? { at: [L, F, R, N].map((i) => tops(from, i)), m: affine(tops(from, L), tops(from, N), tops(from, R), tops(to, L), tops(to, N), tops(to, R)) }
    : { at: [tops(from, fl), behind(from), tops(from, fr), mid(tops(from, fl), tops(from, fr))], m: affine(tops(from, fl), tops(from, fr), behind(from), tops(to, fl), tops(to, fr), behind(to)) };
  const laid: Pt[] = [];
  const sim: Pt[] = [];
  from.forEach((p, i) => {
    for (const part of ["base", "top"] as const) {
      const q = p[part];
      // the corner behind: its foot is never seen, its top only in the lid
      if (back.includes(i) && part === "base") continue;
      if (back.includes(i)) {
        laid.push({ x: lid.m[0] * q.x + lid.m[2] * q.y + lid.m[4], y: lid.m[1] * q.x + lid.m[3] * q.y + lid.m[5] });
        sim.push(to[i]!.top);
        continue;
      }
      const m = (strips.find((s) => q.x >= s.x0 - 0.01 && q.x <= s.x1 + 0.01) ?? strips[0]!).m;
      laid.push({ x: m[0] * q.x + m[2] * q.y + m[4], y: m[1] * q.x + m[3] * q.y + m[5] });
      sim.push(to[i]![part]);
    }
  });
  return { piece, strips, lid, laid, sim };
}

function drawMapped(ctx: Ctx, img: CanvasImageSource, map: SwMap): void {
  const p = KIT[map.piece]!;
  {
    const [l, f, r, n] = map.lid.at as [Pt, Pt, Pt, Pt];
    ctx.save();
    ctx.transform(...map.lid.m);
    ctx.beginPath();
    ctx.moveTo(l.x - 2, l.y + 0.6);
    ctx.lineTo(l.x - 2, l.y - 1);
    ctx.lineTo(l.x - 2, f.y - 2);
    ctx.lineTo(r.x + 2, f.y - 2);
    ctx.lineTo(r.x + 2, r.y - 1);
    ctx.lineTo(r.x + 2, r.y + 0.6);
    ctx.lineTo(n.x, n.y + 0.6);
    ctx.clip();
    ctx.drawImage(img, p[0], p[1], p[2], p[3], p[4], p[5], p[6], p[7]);
    ctx.restore();
  }
  for (const s of map.strips) {
    const x0 = Math.max(p[4], s.x0 - (s.x0 > -900 ? 1.2 : 0));
    const x1 = Math.min(p[4] + p[6], s.x1);
    if (x1 <= x0) continue;
    ctx.save();
    ctx.transform(...s.m);
    ctx.beginPath();
    ctx.moveTo(x0, s.y0);
    ctx.lineTo(x1, s.y1);
    ctx.lineTo(x1, p[5] + p[7]);
    ctx.lineTo(x0, p[5] + p[7]);
    ctx.clip();
    const k = p[2] / p[6];
    ctx.drawImage(img, p[0] + (x0 - p[4]) * k, p[1], (x1 - x0) * k, p[3], x0, p[5], x1 - x0, p[7]);
    ctx.restore();
  }
}

/** Until the pictures arrive: the object's own block, in its colour. */
function drawPlain(ctx: Ctx, f: Frame, it: SwItem, tick: number): void {
  const k = SW_ITEMS[it.kind]!;
  const c = swSimCorners(it, tick);
  ctx.fillStyle = ["#2a56b0", "#b9854a", "#12a594", "rgba(169,214,234,0.5)", "#12a594"][it.kind]!;
  const h0 = it.kind === SW_GLASS ? k.h0 : 0;
  for (let i = 0; i < 4; i++) {
    const a = c[i]!;
    const b = c[(i + 1) % 4]!;
    ctx.beginPath();
    for (const [n, q] of [pt(f, a[0], a[1], h0), pt(f, b[0], b[1], h0), pt(f, b[0], b[1], k.h1), pt(f, a[0], a[1], k.h1)].entries()) {
      if (n) ctx.lineTo(q.x, q.y);
      else ctx.moveTo(q.x, q.y);
    }
    ctx.fill();
  }
}

/** The fan's head turns with its swing (five pictures across it), its blades running. */
function drawFan(ctx: Ctx, img: CanvasImageSource, f: Frame, it: SwItem, tick: number, run: number): void {
  const p = swItemAt(it, tick);
  const x = px(p.x);
  const z = px(p.z);
  const at = pt(f, x, z, 0);
  const s = pxAt(f, x, z, 0, 1) / REF_FAN;
  const side = it.ang >= 16384 && it.ang < 49152 ? "r" : "l";
  const i = Math.max(0, Math.min(4, Math.round((wrap(p.ang - it.ang, 65536) / SW_SWING_AMP) * 2) + 2));
  kitDraw(ctx, img, KIT[`fanstand${side}`]!, at.x, at.y, s);
  kitDraw(ctx, img, KIT[`fan${side}${i}`]!, at.x, at.y, s);
  const c = pt(f, x, z, 51);
  const r = pxAt(f, x, z, 51, 8);
  ctx.save();
  ctx.translate(c.x, c.y);
  ctx.scale(0.44, 1);
  ctx.rotate(run * (side === "r" ? -1 : 1));
  ctx.strokeStyle = "rgba(196,255,236,0.34)";
  ctx.lineWidth = r * 0.3;
  for (let b = 0; b < 4; b++) {
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.62, b * (Math.PI / 2), b * (Math.PI / 2) + 0.55);
    ctx.stroke();
  }
  ctx.restore();
}

/** The fan's breath: a few pale wisps running along its own stream. */
function drawBreeze(ctx: Ctx, f: Frame, it: SwItem, tick: number, k: number): void {
  if (k <= 0) return;
  const p = swItemAt(it, tick);
  const a = (p.ang / 65536) * Math.PI * 2;
  const c = Math.cos(a);
  const s = Math.sin(a);
  ctx.save();
  ctx.lineCap = "round";
  for (let i = 0; i < 6; i++) {
    const w = -SW_FAN_HALF + 5 + (i * (SW_FAN_HALF * 2 - 10)) / 5;
    const h = 46 + ((i * 29) % 54);
    const run = (tick * 1.9 + i * 41) % (SW_FAN_LEN - 14);
    const fade = Math.min(1, run / 26) * Math.min(1, (SW_FAN_LEN - 14 - run) / 30);
    const at = (d: number) => pt(f, px(p.x) + c * (12 + run + d) - s * w, px(p.z) + s * (12 + run + d) + c * w, h + Math.sin((run + d) * 0.09 + i) * 2.2);
    ctx.strokeStyle = `rgba(214,244,238,${0.34 * fade * k})`;
    ctx.lineWidth = 1.5 * f.u;
    ctx.beginPath();
    const q = [at(-9), at(-3), at(4), at(10)] as const;
    ctx.moveTo(q[0].x, q[0].y);
    ctx.bezierCurveTo(q[1].x, q[1].y, q[2].x, q[2].y, q[3].x, q[3].y);
    ctx.stroke();
  }
  ctx.restore();
}

/** A point of the glass, along it (−1 to 1), up its thickness (−1 to 1), across it (−1 to 1). */
function glassAt(f: Frame, it: SwItem, tick: number, along: number, up: number, across: number): Pt {
  const p = swItemAt(it, tick);
  const a = (p.ang / 65536) * Math.PI * 2;
  const k = SW_ITEMS[SW_GLASS]!;
  const u = along * k.hw;
  const w = across * k.hd;
  return pt(f, px(p.x) + Math.cos(a) * u - Math.sin(a) * w, px(p.z) + Math.sin(a) * u + Math.cos(a) * w, SW_GLASS_MID + along * SW_GLASS_RISE + up * SW_GLASS_T);
}

/** The cracks: a white star from where it was struck, running out along the pane; a second knock drops half of it. */
function drawCracks(ctx: Ctx, f: Frame, it: SwItem, tick: number, seed: number, grown: number, broken: boolean): void {
  const c = swSimCorners(it, tick);
  const near = farOf(...c[0]!) + farOf(...c[1]!) < farOf(...c[2]!) + farOf(...c[3]!) ? -1 : 1;
  const x0 = ((seed * 37) % 60) / 100 - 0.3;
  const face = (x: number, y: number) => (y <= 1 ? glassAt(f, it, tick, x, y, near) : glassAt(f, it, tick, x, 1, near * (1 - (y - 1))));
  ctx.save();
  ctx.lineJoin = "round";
  for (let i = 0; i < (broken ? 15 : 10); i++) {
    const a = (i / (broken ? 15 : 10)) * Math.PI * 2 + 0.35;
    const L = (0.5 + ((i * 53 + seed * 17) % 50) / 100) * grown;
    ctx.strokeStyle = `rgba(255,255,255,${i % 3 ? 0.78 : 0.95})`;
    ctx.lineWidth = (i % 3 ? 0.8 : 1.2) * f.u;
    ctx.beginPath();
    for (let n = 0; n <= 4; n++) {
      const j = n && n < 4 ? (((i * 7 + n * 13 + seed) % 9) / 9 - 0.5) * 0.12 : 0;
      const q = face(Math.max(-0.97, Math.min(0.97, x0 + (Math.cos(a) * L * n) / 4 + j)), Math.max(-0.95, Math.min(2.6, 0.2 + (Math.sin(a) * 2.6 * L * n) / 4 + j)));
      if (n) ctx.lineTo(q.x, q.y);
      else ctx.moveTo(q.x, q.y);
    }
    ctx.stroke();
  }
  ctx.restore();
}

/** What an object covers on the canvas: its drawn middle and its half width and height (for a tap, a light, a badge). */
function boxOf(f: Frame, it: SwItem, tick: number): { x: number; y: number; w: number; h: number; foot: Pt } {
  const k = SW_ITEMS[it.kind]!;
  const p = swItemAt(it, tick);
  const foot = pt(f, px(p.x), px(p.z), 0);
  let x0 = Infinity;
  let x1 = -Infinity;
  let y0 = Infinity;
  let y1 = -Infinity;
  for (const c of swSimCorners(it, tick))
    for (const h of [0, k.h1]) {
      const q = pt(f, c[0], c[1], h);
      x0 = Math.min(x0, q.x);
      x1 = Math.max(x1, q.x);
      y0 = Math.min(y0, q.y);
      y1 = Math.max(y1, q.y);
    }
  return { x: (x0 + x1) / 2, y: (y0 + y1) / 2, w: (x1 - x0) / 2, h: (y1 - y0) / 2, foot };
}

/** The object under a canvas point: the one drawn there, or the nearest within a finger's reach (null: none). */
export function swLookItemUnder(s: SwState, size: Size, x: number, y: number): number | null {
  const f = swLookFrame(size);
  let best: number | null = null;
  let near = 1;
  swSetupNow(s).items.forEach((it, i) => {
    const b = boxOf(f, it, s.tick);
    const d = Math.hypot((x - b.x) / Math.max(26, b.w + 9), (y - b.y) / (b.h + 9));
    if (d < near) {
      near = d;
      best = i;
    }
  });
  return best;
}

/* ---- the call: a gold line round it, its number painted on it ---- */

const LINE = "#ffcf3d";

function drawObject(ctx: Ctx, img: CanvasImageSource | null, f: Frame, it: SwItem, tick: number, run: number): void {
  if (!img) drawPlain(ctx, f, it, tick);
  else if (it.kind === SW_FAN) drawFan(ctx, img, f, it, tick, run);
  else drawMapped(ctx, img, swLookMap(f, it, tick));
}

/**
 * The gold line round a called object, its soft glow with it, built once. An object that slides carries it along: it is
 * built again only when the object has turned, or come nearer or gone further, by enough to show.
 */
interface Line {
  key: string;
  c: HTMLCanvasElement;
  /** Where the picture's top left stands from the object's middle, the object's size then and how it was turned. */
  dx: number;
  dy: number;
  w: number;
  h: number;
  ang: number;
}
const lines = new WeakMap<SwItem, Line>();
/** The rings the shape is laid out in: how far (at a 390 screen) and how strong; the last is the line itself. */
const RINGS = [[7.5, 0.05], [5.4, 0.09], [2.7, 1]] as const;

function lineOf(img: CanvasImageSource, f: Frame, it: SwItem, tick: number, k: number, first: boolean): { line: Line; x: number; y: number } | null {
  const b = boxOf(f, it, tick);
  const ang = swItemAt(it, tick).ang;
  const glow = !arcadeReducedEffects();
  const key = `${f.w} ${f.h} ${f.floor} ${k} ${first} ${glow}`;
  const had = lines.get(it);
  const turn = had ? Math.abs((((ang - had.ang) % 65536) + 98304) % 65536 - 32768) : 0;
  if (had && had.key === key && turn < 180 && Math.abs(b.w - had.w) < 0.4 && Math.abs(b.h - had.h) < 0.4) return { line: had, x: b.x + had.dx, y: b.y + had.dy };
  const pad = 14 * f.u;
  const w = Math.ceil((b.w * 2 + pad * 2) * k);
  const h = Math.ceil((b.h * 2 + pad * 2) * k);
  const shape = spareCanvas(w, h);
  const g = shape?.getContext("2d");
  const c = had && had.c.width === w && had.c.height === h ? had.c : spareCanvas(w, h);
  const o = c?.getContext("2d");
  if (!shape || !g || !c || !o) return null;
  const [dx, dy] = [-b.w - pad, -b.h - pad];
  g.setTransform(k, 0, 0, k, -(b.x + dx) * k, -(b.y + dy) * k);
  drawObject(g as Ctx, img, f, it, tick, 0);
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.globalCompositeOperation = "source-in";
  g.fillStyle = LINE;
  g.fillRect(0, 0, w, h);
  o.setTransform(1, 0, 0, 1, 0, 0);
  o.clearRect(0, 0, w, h);
  for (const [r, a] of glow ? RINGS : RINGS.slice(2)) {
    o.globalAlpha = a === 1 ? 1 : a * (first ? 1.25 : 1);
    for (let i = 0; i < 12; i++) o.drawImage(shape, Math.cos((i * Math.PI) / 6) * r * f.u * k, Math.sin((i * Math.PI) / 6) * r * f.u * k);
  }
  o.globalAlpha = 1;
  const line = { key, c, dx, dy, w: b.w, h: b.h, ang };
  lines.set(it, line);
  return { line, x: b.x + dx, y: b.y + dy };
}

function drawCalledLine(ctx: Ctx, img: CanvasImageSource, f: Frame, it: SwItem, tick: number, a: number, first: boolean): void {
  if (a <= 0) return;
  const b = boxOf(f, it, tick);
  shadeAt(ctx, b.foot.x, b.foot.y, b.w * 2.1, b.w * 0.62, 0.34 * a, "255,178,58");
  const k = Math.max(1, Math.min(2, Math.abs(ctx.getTransform().a) || 1));
  const got = lineOf(img, f, it, tick, k, first);
  if (!got) return;
  ctx.save();
  ctx.globalAlpha *= a;
  ctx.drawImage(got.line.c, got.x, got.y, got.line.c.width / k, got.line.c.height / k);
  ctx.restore();
}

/** Where a called object wears its number: its middle, the way across it, one sim px and its radius in those. */
export function swNumberAt(f: Frame, it: SwItem, tick: number): { c: Pt; ax: Pt; one: number; r: number; skew: number } {
  const p = swItemAt(it, tick);
  const x = px(p.x);
  const z = px(p.z);
  const k = SW_ITEMS[it.kind]!;
  const h = it.kind === SW_PAD ? 54 : it.kind === SW_CRATE ? 25 : it.kind === SW_BOOKS ? 67 : it.kind === SW_GLASS ? SW_GLASS_MID : 30;
  // the face turned most to you carries it, square to that face where it can be read there
  const t = (p.ang / 65536) * Math.PI * 2;
  let c = pt(f, x, z, h);
  const one = pxAt(f, x, z, h, 1);
  let ax = { x: 1, y: 0 };
  let r = it.kind === SW_FAN || it.kind === SW_GLASS ? 9 : 11;
  if (it.kind === SW_PAD || it.kind === SW_CRATE) {
    const faces = [[Math.cos(t), Math.sin(t), k.hd], [-Math.sin(t), Math.cos(t), k.hw]].flatMap(([dx, dz, off]) => [-1, 1].map((q) => ({ dx: dx!, dz: dz!, nx: -dz! * q, nz: dx! * q, off: off! })));
    const see = faces
      .map((q) => {
        const cx = x + q.nx * q.off;
        const cz = z + q.nz * q.off;
        const d = farOf(cx, cz);
        return { ...q, cx, cz, turn: (q.nx * (SW_EYE[0] - cx) + q.nz * (-SW_EYE[2] - cz)) / d };
      })
      .sort((m, q) => q.turn - m.turn);
    const v = it.kind === SW_PAD ? see.find((q) => q.off === k.hd)! : see[0]!;
    if (v.turn > 0.5) {
      const o = pt(f, v.cx, v.cz, h);
      const e = pt(f, v.cx + v.dx, v.cz + v.dz, h);
      const sg = e.x >= o.x ? 1 : -1;
      c = o;
      ax = { x: ((e.x - o.x) * sg) / one, y: ((e.y - o.y) * sg) / one };
      r = it.kind === SW_PAD ? 18 : 14;
    }
  }
  // A printed, slightly slanted badge. Keep the number legible even on a receding face.
  const wide = Math.max(0.84, ax.x);
  const radius = Math.min(26 * f.u, Math.max(14 * f.u, one * r));
  return { c, ax: { x: wide, y: ax.y }, one, r: radius / one, skew: 0.14 };
}

/** The gold disc and its number, `r` round, about (0, 0). */
export function swNumber(ctx: Ctx, n: number, r: number): void {
  ctx.fillStyle = "#ffc93a";
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#fff3cf";
  ctx.lineWidth = r * 0.075;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.895, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = "#17120a";
  ctx.font = `800 ${r * 1.44}px 'Archivo', system-ui, sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(String(n), n === 1 ? -r * 0.05 : 0, r * 0.09);
}

function drawNumber(ctx: Ctx, f: Frame, it: SwItem, tick: number, n: number, a: number): void {
  if (a <= 0) return;
  const { c, ax, one, r, skew } = swNumberAt(f, it, tick);
  ctx.save();
  ctx.globalAlpha = a;
  ctx.transform(ax.x * one, ax.y * one, -skew * one, one, c.x, c.y);
  swNumber(ctx, n, r);
  ctx.restore();
}

/* ------------------------------------------------------------------ the bin */

interface Bin {
  x: number;
  z: number;
  foot: Pt;
  rim: Pt;
  rx: number;
  ry: number;
  s: number;
  /** The rattle: a small turn about its foot. */
  rock: number;
}

function binOf(f: Frame, s: SwState, rattle: number): Bin {
  const b = swBucketAt(swSetupNow(s), s.tick);
  const x = px(b.x);
  const z = px(b.z);
  const foot = pt(f, x, z, 0);
  const rim = pt(f, x, z, SW_RIM_H);
  const rx = pxAt(f, x, z, SW_RIM_H, SW_RIM_R);
  const ry = (pt(f, x, z - SW_RIM_R, SW_RIM_H).y - pt(f, x, z + SW_RIM_R, SW_RIM_H).y) / 2;
  const tall = foot.y - rim.y;
  // never more than a px and a half at the rim
  const rock = (rattle * 1.5) / tall;
  return { x, z, foot, rim: { x: rim.x, y: (pt(f, x, z - SW_RIM_R, SW_RIM_H).y + pt(f, x, z + SW_RIM_R, SW_RIM_H).y) / 2 }, rx, ry, s: pxAt(f, x, z, 0, 1) / REF_BIN, rock };
}

function rocked(ctx: Ctx, b: Bin, draw: () => void): void {
  ctx.save();
  ctx.translate(b.foot.x, b.foot.y);
  ctx.rotate(b.rock);
  ctx.translate(-b.foot.x, -b.foot.y);
  draw();
  ctx.restore();
}

/** The papers in the bin so far: their tops show once it fills. */
const topOf = (heap: number) => Math.min(46, 32 + heap * 1.9);
const heapOf = (b: Bin, heap: number) =>
  ([[0, -9, 8], [1, 9, 7], [2, 0, -2], [0, -14, -4], [1, 14, -5]] as const).map(([left, dx, dz]) => ({ left, at: { x: b.x + dx, z: b.z + dz, h: topOf(heap) - 3 + ((left * 5) % 4) }, turn: left * 1.3 + dx }));

function drawBin(ctx: Ctx, img: CanvasImageSource | null, f: Frame, b: Bin, rolls: boolean, lit: number, heap: number, inside?: () => void): void {
  shadeAt(ctx, b.foot.x + 5 * f.u, b.foot.y + 1 * f.u, b.rx * 1.35, b.ry * 2.1, 0.5);
  if (rolls && img) kitDraw(ctx, img, KIT["dolly"]!, b.foot.x, b.foot.y, b.s);
  rocked(ctx, b, () => {
    if (img) kitDraw(ctx, img, KIT["bin"]!, b.foot.x, b.foot.y, b.s);
    else {
      ctx.fillStyle = "#c81c0c";
      ctx.beginPath();
      ctx.moveTo(b.rim.x - b.rx, b.rim.y);
      ctx.lineTo(b.foot.x - b.rx * 0.78, b.foot.y);
      ctx.lineTo(b.foot.x + b.rx * 0.78, b.foot.y);
      ctx.lineTo(b.rim.x + b.rx, b.rim.y);
      ctx.fill();
      ctx.fillStyle = "#5a120c";
      ctx.beginPath();
      ctx.ellipse(b.rim.x, b.rim.y, b.rx, b.ry, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // its warm mouth, brighter as a paper drops in
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(b.rim.x, b.rim.y, b.rx * 0.95, b.ry * 0.9, 0, 0, Math.PI * 2);
    ctx.clip();
    lightAt(ctx, b.rim.x, b.rim.y + b.ry * 0.5, b.rx * 1.1, "255,120,34", 0.2 + 0.75 * lit, b.ry * 1.5);
    ctx.restore();
    if (img && heap > 0) {
      // the papers in it so far, their tops showing once it fills
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(b.rim.x, b.rim.y, b.rx * 0.95, b.ry * 0.92, 0, 0, Math.PI);
      ctx.rect(b.rim.x - b.rx * 0.95, b.rim.y - b.ry * 6, b.rx * 1.9, b.ry * 6);
      ctx.clip();
      for (const p of heapOf(b, heap)) {
        const q = pt(f, p.at.x, p.at.z, p.at.h);
        drawPaper(ctx, img, `left${p.left}`, q.x, q.y, pxAt(f, b.x, b.z, topOf(heap), SW_BALL_R * 1.15), p.turn);
      }
      ctx.restore();
    }
  });
  if (!inside) return;
  inside();
  // the front of the bin over whatever is in its mouth
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(b.rim.x - b.rx - 4 * f.u, b.rim.y);
  ctx.lineTo(b.rim.x - b.rx, b.rim.y);
  ctx.ellipse(b.rim.x, b.rim.y - 0.6 * f.u, b.rx, b.ry, 0, Math.PI, 0, true);
  ctx.lineTo(b.rim.x + b.rx + 4 * f.u, b.rim.y);
  ctx.lineTo(b.rim.x + b.rx + 4 * f.u, b.foot.y + 20 * f.u);
  ctx.lineTo(b.rim.x - b.rx - 4 * f.u, b.foot.y + 20 * f.u);
  ctx.closePath();
  ctx.clip();
  if (img) rocked(ctx, b, () => kitDraw(ctx, img, KIT["bin"]!, b.foot.x, b.foot.y, b.s));
  ctx.restore();
}

/* ------------------------------------------------------------------ the paper */

/** A crumpled ball of radius `r` (canvas px) with its middle at (x, y). */
function drawPaper(ctx: Ctx, img: CanvasImageSource | null, name: string, x: number, y: number, r: number, turn = 0): void {
  if (!img) {
    ctx.fillStyle = "#efe6da";
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  const s = r / REF_BALL;
  // (a crumple hangs a little low about its middle)
  if (!turn) return kitDraw(ctx, img, KIT[name]!, x, y - r * 0.045, s);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(turn);
  kitDraw(ctx, img, KIT[name]!, 0, 0, s);
  ctx.restore();
}

/** One of the ten turns of the paper in the air, end over end. */
const tumble = (turns: number) => `ball${((Math.floor(turns * 10) % 10) + 10) % 10}`;

interface Loose {
  x: number;
  z: number;
  h: number;
  /** Turns so far. */
  spin: number;
}

/** The desk's top, and the floor beyond its far edge. */
const DESK_H = SW_H0 - SW_BALL_R;
const groundAt = (z: number) => (z < 5 ? DESK_H : 0) + SW_BALL_R;

/** A paper that has missed, as it comes to rest (after the sim is done with it): it falls, bounces, rolls and stops. */
function looseAt(from: { x: number; z: number; h: number; vx: number; vz: number; vh: number }, ticks: number): Loose {
  let { x, z, h, vx, vz, vh } = from;
  let spin = 0;
  for (let t = 0; t < Math.min(ticks, 160); t++) {
    vh -= 0.125;
    h += vh;
    x += vx;
    z += vz;
    spin += Math.hypot(vx, vz) / 34 + (h > groundAt(z) + 1 ? 0.012 : 0);
    if (z > SW_RAIL_Z - SW_BALL_R) {
      z = SW_RAIL_Z - SW_BALL_R;
      vz *= -0.3;
    }
    const g = groundAt(z);
    if (h < g) {
      h = g;
      vh = vh < -0.7 ? -vh * 0.36 : 0;
      vx *= 0.8;
      vz *= 0.8;
    }
  }
  return { x, z, h, spin };
}

/** The last throw of a lost round comes back to you: off the floor, over the desk's edge, and to rest beside you. */
export const SW_BACK = { ticks: 74, x: 24, z: -26 } as const;
function backAt(from: { x: number; z: number; h: number }, t: number): Loose {
  const side = from.x < -4 ? -1 : 1;
  const k = clamp01(t / 46);
  const roll = smooth((t - 46) / (SW_BACK.ticks - 46));
  const ground = mix(from.h, DESK_H + SW_BALL_R, k);
  const hop = t < 46 ? 4 * k * (1 - k) * 34 : t < 58 ? Math.sin(((t - 46) / 12) * Math.PI) * 5 : t < 66 ? Math.sin(((t - 58) / 8) * Math.PI) * 1.4 : 0;
  return { x: mix(from.x, side * (SW_BACK.x - 7), k) + side * 7 * roll, z: mix(from.z, SW_BACK.z + 8, k) - 8 * roll, h: ground + hop, spin: k * 1.4 + roll * 0.35 };
}

function looseShade(ctx: Ctx, f: Frame, b: Loose): void {
  const g = groundAt(b.z);
  const r = pxAt(f, b.x, b.z, b.h, SW_BALL_R);
  const sh = pt(f, b.x, b.z, g - SW_BALL_R);
  const up = clamp01((b.h - g) / 90);
  if (b.z < 5 || sh.y < f.desk) shadeAt(ctx, sh.x + r * 0.18, sh.y, r * (1.25 + up), r * (0.36 + 0.2 * up), 0.62 * (1 - 0.72 * up));
}

const returnScale = (fin: SwFinish | null) => fin?.cause === "rim" ? 1 + 0.14 * ramp(fin.t, 0, 900) : 1;

function drawLoose(ctx: Ctx, img: CanvasImageSource | null, f: Frame, b: Loose, seed: number, scale = 1): void {
  looseShade(ctx, f, b);
  const c = pt(f, b.x, b.z, b.h);
  drawPaper(ctx, img, tumble(b.spin + seed * 0.3), c.x, c.y, pxAt(f, b.x, b.z, b.h, SW_BALL_R) * scale);
}

/** The short pale wake behind a flying paper: where it has just been, never where it is going. */
function drawWake(ctx: Ctx, f: Frame, s: SwState, back: number): void {
  const b = s.ball!;
  const n = Math.min(back, 6);
  if (n < 1) return;
  const at = (k: number) => {
    const x = px(b.x - b.vx * k);
    const z = px(b.z - b.vz * k);
    const h = px(b.h - b.vh * k) - (0.125 * k * (k - 1)) / 2;
    return { ...pt(f, x, z, h), r: pxAt(f, x, z, h, SW_BALL_R) };
  };
  const a = at(0);
  const e = at(n);
  const d = Math.hypot(e.x - a.x, e.y - a.y);
  if (d < 2) return;
  const nx = -(e.y - a.y) / d;
  const ny = (e.x - a.x) / d;
  // straight up the screen the ball hardly moves on it, so the wake is never shorter than the ball is wide
  const far = Math.max(d, a.r * 1.7);
  const tx = a.x + ((e.x - a.x) / d) * far;
  const ty = a.y + ((e.y - a.y) / d) * far;
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  const g = ctx.createLinearGradient(a.x, a.y, tx, ty);
  g.addColorStop(0, "rgba(255,255,255,0.5)");
  g.addColorStop(0.35, "rgba(232,240,255,0.26)");
  g.addColorStop(1, "rgba(220,232,255,0)");
  ctx.fillStyle = g;
  for (const w of [0.85, 0.5]) {
    ctx.beginPath();
    ctx.moveTo(a.x + nx * a.r * w, a.y + ny * a.r * w);
    ctx.quadraticCurveTo((a.x + tx) / 2 + nx * a.r * w * 0.55, (a.y + ty) / 2 + ny * a.r * w * 0.55, tx, ty);
    ctx.quadraticCurveTo((a.x + tx) / 2 - nx * a.r * w * 0.55, (a.y + ty) / 2 - ny * a.r * w * 0.55, a.x - nx * a.r * w, a.y - ny * a.r * w);
    ctx.fill();
  }
  ctx.restore();
}

/* ------------------------------------------------------------------ what the picture remembers */

interface Memory {
  throwIndex: number;
  /** The banks seen so far this throw, and when each object was last struck (sim ticks). */
  seen: number;
  struck: Map<number, number>;
  where: Pt | null;
  glass: number;
}
const memories = new WeakMap<object, Memory>();
function remember(view: object, s: SwState): Memory {
  let m = memories.get(view);
  if (!m || m.throwIndex !== s.throwIndex || (s.phase === SW_READY && m.seen)) {
    m = { throwIndex: s.throwIndex, seen: 0, struck: new Map(), where: null, glass: 0 };
    memories.set(view, m);
  }
  const on = s.ball?.contact ?? 0;
  if (s.phase === SW_FLY && s.ball) {
    swSetupNow(s).items.forEach((_, i) => {
      if ((on >> i) & 1 && s.tick - (m.struck.get(i) ?? -99) > 6) m.struck.set(i, s.tick);
    });
    m.seen = s.ball.order.length;
  }
  return m;
}

/* ------------------------------------------------------------------ the finish */

/** The box's result line, from what is stored: the throws taken when time ran out. Nothing for a full round. */
export function swResultLine(stored: Readonly<Record<string, unknown>>): string | null {
  const { results } = stored;
  const n = Array.isArray(results) && results.length < SW_THROWS ? countWord(results.length) : null;
  return n && `${n} ${n === "One" ? "throw" : "throws"} before the buzzer`;
}

export const SW_FINISH_MS = { win: 3400, loss: 3200 } as const;
export type SwFinish = LookFinish<"clock" | "rim">;

/** The round's outcome as Joe's rule reads it: 150 or more is a win; else the clock, or a last throw that was not enough. */
export const swOutcome = (s: SwState): RoundOutcome => scoreOutcome(swScore(s), s.ended === 2 ? "clock" : "rim");
export const swFinishNow = (s: SwState, view: object): SwFinish | null => lookFinishNow("bintoss", view, !!s.ended, () => swOutcome(s), SW_FINISH_MS);

/** The papers a win throws up out of the bin: across (bin radii), how high (sim px over the rim), when, how long. */
const FOUNTAIN: readonly (readonly [number, number, number, number])[] = [
  [-1.5, 88, 330, 2020], [1.35, 100, 380, 2090], [-0.55, 121, 430, 2180], [0.6, 135, 340, 2270],
  [-2.5, 70, 460, 1830], [2.45, 76, 440, 1890], [0.05, 162, 540, 2300],
];
/** Where the heap settles over the rim: across, back, up (sim px). */
const HEAP: readonly (readonly [number, number, number])[] = [[-13, 6, 3], [13, 5, 3], [0, 10, 5], [-6, -5, 6], [8, -7, 5], [1, 1, 13]];

const mouthBeam = (ctx: Ctx, f: Frame, b: Bin, t: number) =>
  beam(ctx, b.rim.x, b.rim.y, b.rim.x, b.rim.y - 250 * f.u, b.rx * 0.8, b.rx * 2.1, "255,190,84", 0.5 * ramp(t, 240, 620) * (1 - 0.55 * ramp(t, 1500, 2600)));

function drawWin(ctx: Ctx, img: CanvasImageSource | null, f: Frame, b: Bin, t: number): void {
  mouthBeam(ctx, f, b, t);
  const r = pxAt(f, b.x, b.z, SW_RIM_H, 1) * SW_BALL_R * 1.12;
  for (const p of winPapers(b, t)) {
    const q = pt(f, p.at.x, p.at.z, p.at.h);
    drawPaper(ctx, img, p.left !== undefined ? `left${p.left}` : tumble(p.turns ?? 0), q.x, q.y, r * p.k, p.turn);
  }
}

/** A win's papers: the heap that settles over the rim, and the fountain out of the mouth, wide at the top and back in over it. */
function winPapers(b: Bin, t: number): { at: { x: number; z: number; h: number }; k: number; left?: number; turns?: number; turn: number }[] {
  const out: ReturnType<typeof winPapers> = [];
  HEAP.forEach(([x, z, h], i) => {
    const at = 1250 + i * 150;
    const k = clamp01((t - at) / 260);
    if (k <= 0) return;
    const drop = (1 - k * k) * 46 + (k >= 1 ? Math.max(0, Math.sin(clamp01((t - at - 260) / 190) * Math.PI)) * 2.4 : 0);
    out.push({ at: { x: b.x + x, z: b.z + z, h: SW_RIM_H + h + drop }, k: 1, ...(i < 3 ? { left: i } : { turns: ((i * 3) % 10) / 10 + 0.01 }), turn: i * 1.1 });
  });
  FOUNTAIN.forEach(([dx, up, at, ms], i) => {
    const k = (t - at) / ms;
    if (k <= 0 || k >= 1) return;
    // Fan the seven tumbling sheets apart, opening to full size at the crest.
    const lift = 4 * k * (1 - k);
    const x = dx * SW_RIM_R * Math.sin(Math.PI * k) * 1.28;
    out.push({ at: { x: b.x + x, z: b.z, h: SW_RIM_H + lift * up - 6 }, k: 1 + 1.32 * lift * lift, turns: k * 2.2 * (i % 2 ? 1 : -1) + i * 0.3, turn: 0 });
  });
  return out;
}

/* ------------------------------------------------------------------ the picture */

function drawRoom(ctx: Ctx, f: Frame, only?: "desk"): void {
  const img = sportsSprite("swish", "room");
  ctx.save();
  if (only) {
    ctx.beginPath();
    ctx.rect(0, f.desk, f.w, f.h - f.desk);
    ctx.clip();
  }
  if (!img) {
    const g = ctx.createLinearGradient(0, 0, 0, f.desk);
    g.addColorStop(0, "#3b4a96");
    g.addColorStop(0.45, "#a06a8c");
    g.addColorStop(0.62, "#c98a5c");
    g.addColorStop(0.63, "#5a3a20");
    g.addColorStop(1, "#8a6a46");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, f.w, f.desk);
    ctx.fillStyle = "#6a3413";
    ctx.fillRect(0, f.desk, f.w, f.h - f.desk);
  } else {
    const w = ROOM.w * f.u;
    const h = ROOM.h * f.u;
    const x = f.cx - ROOM.cx * f.u;
    const y = f.cy - ROOM.cy * f.u;
    // a computer or a television can be wider than the room was drawn: its walls carry on
    if (x > 0) {
      const nw = img.naturalWidth;
      const nh = img.naturalHeight;
      ctx.drawImage(img, 0, 0, 4, nh, 0, y, x + 1, h);
      ctx.drawImage(img, nw - 4, 0, 4, nh, x + w - 1, y, x + 1, h);
    }
    ctx.drawImage(img, x, y, w, h);
  }
  ctx.restore();
}

/** Continue the blue mat over the near edge, leaving a strip of walnut for the spare papers. */
function drawMat(ctx: Ctx, f: Frame): void {
  const edge = f.floor - Math.max(86 * f.u, f.floor * 0.124);
  if (edge <= f.desk) return;
  const top = f.desk - 2;
  const blue = ctx.createLinearGradient(0, top, 0, edge);
  blue.addColorStop(0, "#193858");
  blue.addColorStop(0.18, "#113456");
  blue.addColorStop(1, "#062343");
  ctx.fillStyle = blue;
  ctx.fillRect(0, top, f.w, edge - top);
  ctx.fillStyle = "#ba8643";
  ctx.fillRect(0, edge - 2, f.w, 1);
  ctx.fillStyle = "#301508";
  ctx.fillRect(0, edge, f.w, 3);
}

/** The papers still to throw, in a row on the desk before you. */
function drawLeft(ctx: Ctx, img: CanvasImageSource | null, f: Frame, n: number, slide: number): void {
  leftAt(f, n, slide).forEach(({ x, y, r, turn }, i) => {
    leftShade(ctx, x, y, r);
    drawPaper(ctx, img, `left${i % 3}`, x, y, r, turn);
  });
}
const leftShade = (ctx: Ctx, x: number, y: number, r: number) => shadeAt(ctx, x + r * 0.16, y + r * 0.78, r * 1.35, r * 0.5, 0.62);
function leftAt(f: Frame, n: number, slide: number): { x: number; y: number; r: number; turn: number }[] {
  const r = Math.min(17 * f.u, (f.floor - f.desk) * 0.15);
  const y = Math.min(f.floor - r * 1.7, f.floor - f.floor * 0.0745);
  const step = Math.min(r * 2.3, (f.w - r * 3) / Math.max(1, SW_THROWS - 1));
  return Array.from({ length: n }, (_, i) => ({ x: f.w / 2 + (i - (n - 1) / 2 + slide / 2) * step, y, r, turn: (i * 2.4) % 6.28 }));
}

const LAMPS = [-89.7, 0, 89.7] as const;

/** What both pictures of a state share, the 2D one below and the 3D office (three/games/swishhall3d.ts). */
export type SwNow = ReturnType<typeof swLookNow>;
export function swLookNow(s: SwState, size: Size, view: SwView, reveal = false) {
  view.size = footed(size, view);
  view.last = s;
  swSyncCall(s, view);
  const f = swLookFrame(view.size);
  const mem = remember(view, s);
  const fin: SwFinish | null = reveal && s.ended ? { t: 9999, win: swWon(s), cause: s.ended === 2 ? "clock" : "rim" } : swFinishNow(s, view);
  const setup = swSetupNow(s);
  const tick = s.tick;
  const last = s.throws.at(-1);
  const since = tick - s.phaseTick;
  // after the round the sim's clock stands still: the finish's own time runs what still moves
  const still = fin ? (fin.t * 60) / 1000 : 0;
  const showing = s.phase === SW_SHOW || (fin !== null && last !== undefined && s.phaseTick > 0 && s.ended === 1);
  const after = s.phase === SW_SHOW ? since : showing ? since + still : 0;
  const done = s.ended !== 0;
  // what is called: the one tapped while the ball is in hand, the one thrown after
  const called = s.phase === SW_READY && !done ? view.pick : (setup.calls[s.call - 1] ?? []);
  const wobble = tick - s.wobbleTick + (done ? still : 0);
  const rattle = wobble >= 0 && wobble < 46 ? Math.exp(-wobble / 11) * Math.cos(wobble * 1.25) : 0;
  const sunk = showing && last?.in ? 1 : 0;
  const flying = s.phase === SW_FLY && !!s.ball && !done;
  if (flying && s.ball!.contact) mem.where = pt(f, px(s.ball!.x), px(s.ball!.z), px(s.ball!.h));
  // the desk before you: the papers left, and the one in hand
  const thrown = done ? Math.min(SW_THROWS, s.throws.length) : s.throwIndex + (s.phase === SW_READY ? 0 : 1);
  const inHand = s.phase === SW_READY && !done;
  return {
    s, f, view, mem, fin, setup, tick, since, still, showing, after, done, called, sunk, flying, inHand,
    ran: tick + still,
    bin: binOf(f, s, rattle),
    dropIn: sunk ? 1 - ramp(after, 4, 34) : 0,
    heap: s.baskets - (sunk && after < 9 ? 1 : 0),
    lost: done ? !(fin?.win ?? false) : s.throwIndex >= SW_THROWS - 1 && !swWon(s),
    from: s.ball ? { x: px(s.ball.x), z: px(s.ball.z), h: px(s.ball.h), vx: px(s.ball.vx), vz: px(s.ball.vz), vh: px(s.ball.vh) } : null,
    fresh: inHand && s.throwIndex > 0 ? 1 - ramp(tick - s.readyTick, 0, 12) : 0,
    rest: Math.max(0, SW_THROWS - thrown - (inHand || (fin && fin.cause === "clock") ? 1 : 0)),
  };
}

/** How long ago an object was struck, and how it gives: a px at most, and rings still. */
function knock(now: SwNow, i: number): { hit: number; give: number } {
  const hit = now.tick - (now.mem.struck.get(i) ?? -999);
  return { hit, give: hit >= 0 && hit < 26 ? Math.exp(-hit / 6) * Math.cos(hit * 1.5) : 0 };
}
const leanOf = (now: SwNow, give: number, b: { h: number }) => ({ x: (give * 1.4 * now.f.u * Math.sign((now.s.ball?.vx ?? 1) || 1)) / (b.h * 2), y: 1 - (give * 0.8 * now.f.u) / (b.h * 2) });
/** The fan's blades slow on a loss. */
const bladesOf = ({ fin, ran, still }: SwNow) => ran * 0.42 * (fin && !fin.win ? Math.max(0.12, 1 - still / 150) : 1);
function itemShade(ctx: Ctx, f: Frame, it: SwItem, b: ReturnType<typeof boxOf>): void {
  const r = it.kind === SW_GLASS ? b.w * 0.34 : it.kind === SW_FAN ? b.w * 1.5 : b.w * 1.18;
  shadeAt(ctx, b.foot.x + 4 * f.u, b.foot.y + 1.5 * f.u, r, Math.min(r * 0.36, 17 * f.u), it.kind === SW_GLASS ? 0.4 : 0.5);
}
function itemCracks(ctx: Ctx, now: SwNow, it: SwItem, i: number): void {
  const { s, f, tick, mem } = now;
  if (it.kind === SW_GLASS && (s.ball?.glass ?? 0) >= 1 && s.phase !== SW_READY) drawCracks(ctx, f, it, tick, s.throwIndex + 3, 0.35 + 0.65 * clamp01((tick - (mem.struck.get(i) ?? -99)) / 5), (s.ball?.glass ?? 0) >= 2);
}
/** Where it was struck: a flash of the lamps on it. Not on offer this throw: it shrugs, a pale light passing over it. */
function itemLight(ctx: Ctx, now: SwNow, i: number, hit: number, b: ReturnType<typeof boxOf>): void {
  const { s, f, mem, view, tick, done } = now;
  if (hit >= 0 && hit < 12 && s.phase === SW_FLY && mem.where) lightAt(ctx, mem.where.x, mem.where.y, 26 * f.u, "255,236,196", 0.75 * (1 - hit / 12));
  if (view.refused?.item === i && s.phase === SW_READY && !done) lightAt(ctx, b.x, b.y, b.w * 1.7, "188,206,255", 0.4 * (1 - ramp(tick - view.refused.tick, 4, 40)), b.h * 1.2);
}
const breeze = (ctx: Ctx, { f, tick, ran, fin }: SwNow, it: SwItem) => drawBreeze(ctx, f, it, Math.floor(ran), fin && !fin.win ? 1 - ramp(fin.t, 200, 1100) : 1);
/** The flying paper's shade: none over the bin's mouth, or on floor the desk hides from you. */
function flightShade(ctx: Ctx, now: SwNow): void {
  const { f, bin } = now;
  const { x, z, h } = now.from!;
  const g = groundAt(z) - SW_BALL_R;
  const sh = pt(f, x, z, Math.max(0, h < g ? 0 : g));
  const r = pxAt(f, x, z, h, SW_BALL_R);
  const up = clamp01(h / 210);
  if (Math.hypot(x - bin.x, z - bin.z) >= SW_RIM_R && (z < 5 || sh.y < f.desk)) shadeAt(ctx, sh.x + r * 0.2, sh.y, r * (1.2 + 0.7 * up), r * (0.34 + 0.2 * up), 0.6 * (1 - 0.6 * up));
}
const flightTurns = ({ s, since }: SwNow) => (since / 34) * (1 + 0.5 * s.ball!.order.length) * (s.ball!.vx < 0 ? -1 : 1);
const flightWake = (ctx: Ctx, { f, s, tick, mem }: SwNow) => drawWake(ctx, f, s, tick - Math.max(s.phaseTick, ...mem.struck.values(), s.wobbleTick));
/** The paper that missed, as it comes to rest, or back to you on the round's last throw. */
const missedAt = ({ s, from, lost, after }: SwNow) => (lost && s.throwIndex >= SW_THROWS - 1 ? backAt(looseAt(from!, 3), after) : looseAt(from!, after));

/** Swish's whole picture on today's stamp. `reveal`: the run's last picture, settled, in the room's own light. */
export function drawSwishLook(ctx: Ctx, s: SwState, size: Size, view: SwView, reveal = false): void {
  const now = swLookNow(s, size, view, reveal);
  const { f, fin, setup, tick, showing, after, done, called, bin, sunk, dropIn, heap, flying, from, inHand, fresh, rest } = now;
  const two = called.length > 1;
  const img = sportsSprite("swish", "kit");

  drawRoom(ctx, f);
  drawMat(ctx, f);

  const things: { z: number; draw: () => void }[] = [];
  setup.items.forEach((it, i) => {
    const p = swItemAt(it, tick);
    things.push({
      z: px(p.z),
      draw: () => {
        const b = boxOf(f, it, tick);
        itemShade(ctx, f, it, b);
        const n = called.indexOf(i);
        const { hit, give } = knock(now, i);
        ctx.save();
        if (give) {
          ctx.translate(b.foot.x, b.foot.y);
          const lean = leanOf(now, give, b);
          ctx.transform(1, 0, lean.x, lean.y, 0, 0);
          ctx.translate(-b.foot.x, -b.foot.y);
        }
        if (n >= 0 && img) drawCalledLine(ctx, img, f, it, tick, 1, n === 0);
        drawObject(ctx, img, f, it, tick, bladesOf(now));
        itemCracks(ctx, now, it, i);
        if (n >= 0 && two) drawNumber(ctx, f, it, tick, n + 1, 1);
        ctx.restore();
        itemLight(ctx, now, i, hit, b);
        if (it.kind === SW_FAN) breeze(ctx, now, it);
      },
    });
  });

  // the paper: in hand, in the air, dropping in, or come to rest
  let desk: (() => void) | null = null;
  things.push({
    z: bin.z,
    draw: () =>
      drawBin(ctx, img, f, bin, setup.per > 0, Math.max(dropIn, fin?.win ? ramp(fin.t, 200, 600) : 0), fin?.win && fin.t > 1250 ? 0 : heap, sunk && from && after < 14
        ? () => {
            const k = after;
            // it drops out of sight inside, and stops there: never on through the bin's bottom
            const h = from.h + from.vh * k - 0.06 * k * k;
            if (h < SW_BALL_R * 2) return;
            const q = pt(f, from.x + from.vx * k * 0.7, from.z + from.vz * k * 0.5, h);
            drawPaper(ctx, img, tumble(k / 16), q.x, q.y, pxAt(f, from.x, from.z, SW_RIM_H, SW_BALL_R));
          }
        : fin?.win
          ? () => drawWin(ctx, img, f, bin, fin.t)
          : undefined),
  });
  if (flying) {
    const { x, z, h } = from!;
    const paint = () => {
      flightShade(ctx, now);
      flightWake(ctx, now);
      const c = pt(f, x, z, h);
      drawPaper(ctx, img, tumble(flightTurns(now)), c.x, c.y, pxAt(f, x, z, h, SW_BALL_R));
    };
    things.push({ z: z - 0.01, draw: paint });
  } else if (showing && !sunk && from) {
    const at = missedAt(now);
    if (at.z < 5) desk = () => drawLoose(ctx, img, f, at, s.throwIndex, returnScale(fin));
    else things.push({ z: at.z, draw: () => drawLoose(ctx, img, f, at, s.throwIndex) });
  }
  things.sort((a, b) => b.z - a.z);
  for (const t of things) t.draw();
  // a paper that falls short goes behind the desk
  const low = from && (flying ? from.z > 4 && from.h < DESK_H + 12 : false);
  if (low || (showing && !sunk && !desk)) {
    drawRoom(ctx, f, "desk");
    drawMat(ctx, f);
  }

  if (fin && !reveal) drawLight(ctx, f, fin, bin);

  drawLeft(ctx, img, f, rest, fresh);
  desk?.();
  if (inHand) {
    const h = handAt(now);
    handShade(ctx, h);
    handLight(ctx, now, h);
    drawPaper(ctx, img, "ball0", h.x, h.y, h.r * h.k);
  } else if (fin && fin.cause === "clock" && s.throws.length < SW_THROWS) {
    drawDropped(ctx, img, f, fin);
  }
  if (fin && !reveal) drawDim(ctx, f, fin);
}

/** Time ran out: the paper you never threw rolls off to the corner of the desk (a win leaves it where it lay). */
function drawDropped(ctx: Ctx, img: CanvasImageSource | null, f: Frame, fin: SwFinish): void {
  const d = droppedAt(f, fin);
  droppedShade(ctx, d);
  drawPaper(ctx, img, tumble(d.turns), d.x, d.y, d.r);
}
function droppedAt(f: Frame, fin: SwFinish): { x: number; y: number; r: number; turns: number } {
  const c = pt(f, 0, 0, SW_H0);
  const r = pxAt(f, 0, 0, SW_H0, SW_BALL_R);
  const k = fin.win ? 0 : smooth((fin.t - 120) / 1500);
  return { x: mix(c.x, r * 0.55, k), y: mix(c.y, f.h - r * 0.12, k * k * 0.75 + k * 0.25), r: r * mix(1, 1.18, k), turns: -k * 2.1 };
}
const droppedShade = (ctx: Ctx, { x, y, r }: { x: number; y: number; r: number }) => shadeAt(ctx, x + r * 0.2, y + r * 0.92, r * 1.35, r * 0.42, 0.6);

/** The paper in hand: picked up from the row, lifted a little while it is held. */
function handAt({ f, view, fresh }: SwNow): { x: number; y: number; r: number; k: number; fresh: number; c: Pt } {
  const c = pt(f, 0, 0, SW_H0);
  return { x: c.x, y: mix(c.y, f.floor - f.floor * 0.0745, fresh) - (view.held ? 1.5 * f.u : 0), r: pxAt(f, 0, 0, SW_H0, SW_BALL_R), k: mix(1, 0.62, fresh), fresh, c };
}
const handShade = (ctx: Ctx, { c, r, fresh }: ReturnType<typeof handAt>) => shadeAt(ctx, c.x + r * 0.2, c.y + r * 0.9, r * 1.35, r * 0.42, 0.66 * (1 - fresh));
function handLight(ctx: Ctx, { view }: SwNow, { c, r }: ReturnType<typeof handAt>): void {
  if (view.held) lightAt(ctx, c.x, c.y, r * 2.1, "255,214,140", 0.4);
}

/** The room answers: the pendants come up one after another on a win, and go down one after another on a loss. */
function drawLight(ctx: Ctx, f: Frame, fin: SwFinish, bin: Bin): void {
  if (fin.win) {
    LAMPS.forEach((x, i) => {
      const q = pt(f, x, 334, 276);
      const k = ramp(fin.t, 260 + i * 170, 520 + i * 170);
      lightAt(ctx, q.x, q.y, 74 * f.u, "255,206,120", 0.72 * k);
      beam(ctx, q.x, q.y + 4 * f.u, mix(q.x, bin.rim.x, 0.72), bin.foot.y, 12 * f.u, 74 * f.u, "255,196,110", 0.3 * k);
    });
    lightAt(ctx, bin.rim.x, bin.rim.y, 190 * f.u, "255,186,84", 0.3 * ramp(fin.t, 260, 900));
  }
}

function drawDim(ctx: Ctx, f: Frame, fin: SwFinish): void {
  if (fin.win) return;
  lossDusk(ctx, f, fin);
  lossLamp(ctx, f, fin, 1);
}
const lossDusk = (ctx: Ctx, f: Frame, fin: SwFinish) => dusk(ctx, f.w, f.h, ramp(fin.t, 150, 1300), undefined, "14,14,40", 0.6, 0.42);
/** The middle lamp is the last one on, low over the bin. */
function lossLamp(ctx: Ctx, f: Frame, fin: SwFinish, more: number): void {
  const b = swScreen(f.cam, swScene(0, 262, 26));
  lightAt(ctx, b.x, b.y, 150 * f.u, "255,168,84", 0.2 * more * ramp(fin.t, 150, 1300), 110 * f.u);
}

/* ------------------------------------------------------------------ for the 3D office (three/games/swishhall3d.ts) */

/** A paper where it is: in the room (sim px), or at a place on the screen (canvas px) with its radius there. */
export interface SwPaper {
  at?: { x: number; z: number; h: number };
  on?: { x: number; y: number };
  /** Its radius: a share of the ball's own in the room, canvas px on the screen. */
  r: number;
  /** Which of the three papers lies, or (with `turns`) the one that flies, end over end. */
  left?: number | undefined;
  turns?: number | undefined;
  /** Turned flat to you by this much more. */
  turn: number;
}
export function swPapersNow(now: SwNow): SwPaper[] {
  const { s, f, fin, bin, sunk, after, from, flying, showing, inHand, heap, fresh, rest } = now;
  const out: SwPaper[] = [];
  if (heap > 0 && !(fin?.win && fin.t > 1250)) for (const p of heapOf(bin, heap)) out.push({ at: p.at, r: 1.15, left: p.left, turn: p.turn });
  if (sunk && from && after < 14) {
    const h = from.h + from.vh * after - 0.06 * after * after;
    if (h >= SW_BALL_R * 2) out.push({ at: { x: from.x + from.vx * after * 0.7, z: from.z + from.vz * after * 0.5, h }, r: 1, turns: after / 16, turn: 0 });
  } else if (fin?.win) for (const p of winPapers(bin, fin.t)) out.push({ at: p.at, r: 1.12 * p.k, left: p.left, turns: p.turns, turn: p.turn });
  if (flying) out.push({ at: { x: from!.x, z: from!.z, h: from!.h }, r: 1, turns: flightTurns(now), turn: 0 });
  else if (showing && !sunk && from) {
    const p = missedAt(now);
    out.push({ at: { x: p.x, z: p.z, h: p.h }, r: returnScale(fin), turns: p.spin + s.throwIndex * 0.3, turn: 0 });
  }
  leftAt(f, rest, fresh).forEach((p, i) => out.push({ on: p, r: p.r, left: i % 3, turn: p.turn }));
  if (inHand) {
    const h = handAt(now);
    out.push({ on: h, r: h.r * h.k, turns: 0, turn: 0 });
  } else if (fin?.cause === "clock" && s.throws.length < SW_THROWS) {
    const d = droppedAt(f, fin);
    out.push({ on: d, r: d.r, turns: d.turns, turn: 0 });
  }
  return out;
}

/** An object as it stands this frame: its give under a knock (across, and how tall), its place among the called, its blades. */
export function swItemNow(now: SwNow, i: number): { lean: { x: number; y: number }; called: number; blades: number; swing: number; far: number } {
  const it = now.setup.items[i]!;
  const { give } = knock(now, i);
  const p = swItemAt(it, now.tick);
  const far = Math.max(...swSimCorners(it, now.tick).map(([x, z]) => farOf(x, z)));
  return { lean: give ? leanOf(now, give, boxOf(now.f, it, now.tick)) : { x: 0, y: 1 }, called: now.called.indexOf(i), blades: bladesOf(now), swing: wrap(p.ang - it.ang, 65536), far };
}
/** The gold line round a called object, as a picture and where it lies. */
export function swLineNow(now: SwNow, i: number, k: number): { c: HTMLCanvasElement; x: number; y: number; w: number; h: number } | null {
  const img = sportsSprite("swish", "kit");
  const it = now.setup.items[i]!;
  const got = img && lineOf(img, now.f, it, now.tick, k, now.called.indexOf(i) === 0);
  return got ? { c: got.line.c, x: got.x, y: got.y, w: got.line.c.width / k, h: got.line.c.height / k } : null;
}
/** How lit the bin's mouth is. */
export const swMouthLit = ({ dropIn, fin }: SwNow) => 0.2 + 0.75 * Math.max(dropIn, fin?.win ? ramp(fin.t, 200, 600) : 0);

/** What lies on the floor and the desk under everything: each thing's soft shade, and a called one's warm pool. */
export function drawSwishLookUnder(ctx: Ctx, now: SwNow): void {
  drawMat(ctx, now.f);
  const { f, setup, tick, called, bin, fin, flying, showing, sunk, from, inHand, rest, fresh, s } = now;
  setup.items.forEach((it, i) => {
    const b = boxOf(f, it, tick);
    itemShade(ctx, f, it, b);
    if (called.includes(i)) shadeAt(ctx, b.foot.x, b.foot.y, b.w * 2.1, b.w * 0.62, 0.34, "255,178,58");
  });
  shadeAt(ctx, bin.foot.x + 5 * f.u, bin.foot.y + 1 * f.u, bin.rx * 1.35, bin.ry * 2.1, 0.5);
  if (flying) flightShade(ctx, now);
  else if (showing && !sunk && from) looseShade(ctx, f, missedAt(now));
  for (const p of leftAt(f, rest, fresh)) leftShade(ctx, p.x, p.y, p.r);
  if (inHand) handShade(ctx, handAt(now));
  else if (fin?.cause === "clock" && s.throws.length < SW_THROWS) droppedShade(ctx, droppedAt(f, fin));
}

/** The light the look adds behind the papers: a flying one's wake, the held one's warmth, the bin's beam on a win. False: none. */
export function drawSwishLookBehind(ctx: Ctx, now: SwNow): boolean {
  const { f, fin, bin, flying, view, inHand } = now;
  if (!fin?.win && !flying && !(view.held && inHand)) return false;
  if (flying) flightWake(ctx, now);
  if (inHand) handLight(ctx, now, handAt(now));
  if (fin?.win) mouthBeam(ctx, f, bin, fin.t);
  return true;
}
/** And over everything: a knock's flash, a refused thing's pale light, the lamps of each finish. False when there is none. */
export function drawSwishLookGlow(ctx: Ctx, now: SwNow): boolean {
  const { f, fin, setup, tick, bin, flying, view } = now;
  if (!fin && !flying && view.refused === null) return false;
  setup.items.forEach((it, i) => itemLight(ctx, now, i, knock(now, i).hit, boxOf(f, it, tick)));
  if (fin) drawLight(ctx, f, fin, bin);
  // (the dusk is laid over this one, so it is as much stronger)
  if (fin && !fin.win) lossLamp(ctx, f, fin, 1 + 1.1 * ramp(fin.t, 150, 1300));
  return true;
}

/** Over the 3D office: the glass's cracks, the fan's breath and a loss's dusk. */
export function drawSwishLookOver(ctx: Ctx, now: SwNow): void {
  now.setup.items.forEach((it, i) => {
    itemCracks(ctx, now, it, i);
    if (it.kind === SW_FAN) breeze(ctx, now, it);
  });
  if (now.fin && !now.fin.win) lossDusk(ctx, now.f, now.fin);
}

/* ------------------------------------------------------------------ for the check */

/** One object, or the bin, or a paper, alone (scripts/sports-looks-check.ts measures it against the sim). */
export function swLookAlone(ctx: Ctx, s: SwState, size: Size, what: SwItem | "bin" | "paper"): void {
  const f = swLookFrame(size);
  const img = sportsSprite("swish", "kit");
  if (what === "paper") {
    const c = pt(f, 0, 0, SW_H0);
    drawPaper(ctx, img, "ball0", c.x, c.y, pxAt(f, 0, 0, SW_H0, SW_BALL_R));
  } else if (what === "bin") {
    const b = binOf(f, s, 0);
    if (img) kitDraw(ctx, img, KIT["bin"]!, b.foot.x, b.foot.y, b.s);
  } else drawObject(ctx, img, f, what, s.tick, 0);
}
