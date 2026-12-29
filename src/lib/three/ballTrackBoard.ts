/**
 * Ball Tracker's board layout (btRev 11, comebacks build 2, 18 Dec 2026; display only, no three.js import): where every
 * paddle, rail, cup, marble and the frame sit on a board box of a given size, in CSS px (x right, y down). The 2D board
 * (SVG), the DOM touch targets and the 3D view (games/balltrack3d.ts) all draw from it, so a tap lands on the paddle the
 * player sees in either view.
 *
 * Geometry is the signed-off gallery's (docs/mockups/retired-return-dec-2026/source/games/balltrack.js): boards in units
 * (x right, y up), a paddle plate of radius 0.35, rails 0.2 apart, cups on a walnut shelf. The board fills the box's
 * width; the tree is spaced out vertically (×1 to ×2.3, drawing only, the switch graph unchanged) to fill its height, and
 * where a level is too tall even at ×1 it fits by height instead (Expert at 375 × 667), as the gallery's round 2.
 */
import type { BtlBoard, BtlRun } from "@/lib/duel/ballTrackLogic";

/** Unit sizes (the gallery's). */
export const BT_FR = 0.17; // brass frame width
export const BT_HALF = 0.1; // half the rail gauge
export const BT_MR = 0.19; // marble radius
export const BT_PLATE_R = 0.35; // paddle plate radius
export const BT_CUP_Y = -0.55; // cups' centre line
const SIDE = 0.82; // room each side of the outermost paddle or cup
const TOP_ROOM = 1.3; // from the first paddle up to the frame's inner top
const BOTTOM_ROOM = 0.62 + 0.1; // from the cup line down to the frame's inner bottom (the shelf under the cups)
/** The least touch target round a paddle (CSS px), whatever the board's scale. */
export const BT_TARGET_MIN = 44;

export interface Pt {
  x: number;
  y: number;
}

/** A cubic Bézier in px. */
export interface Cubic {
  a: Pt;
  b: Pt;
  c: Pt;
  d: Pt;
}

export interface BtBoardLayout {
  width: number;
  height: number;
  /** Px per board unit. */
  s: number;
  /** The frame's outer box and its inner (walnut) box. */
  frame: { x: number; y: number; w: number; h: number };
  inner: { x: number; y: number; w: number; h: number };
  /** Each paddle's centre. */
  paddles: Pt[];
  /** Each cup's centre line (x) and its rim / foot y, its rim's half width. */
  cups: { x: number; rimY: number; footY: number; rimR: number; footR: number }[];
  /** The shelf under the cups. */
  shelf: { x: number; y: number; w: number; h: number };
  /** Every rail: the queue line, the entry, each paddle's two outlets ("<i><d>"). */
  rails: { key: string; curve: Cubic }[];
  /** Linked pairs' rods (a quadratic as a cubic). */
  rods: Cubic[];
  /** The queue's slots (marble k waits at slot k − first), first nearest the drop, and the queue marbles' radius. */
  queue: Pt[];
  queueR: number;
  /** The marble's radius on the board. */
  marbleR: number;
  /** A paddle's touch radius (at least BT_TARGET_MIN / 2). */
  touchR: number;
  /** Where marble c of a cup rests (c = how many are already in it). */
  rest: (cup: number, c: number) => Pt;
  /** A paddle's inlet and its two outlets. */
  inlet: (i: number) => Pt;
  outlet: (i: number, d: number) => Pt;
  /** The crossover's bridge rail key (Expert), or null. */
  bridge: string | null;
}

const lerp = (a: Pt, b: Pt, t: number): Pt => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });

/** A point on a cubic. */
export function cubicAt(c: Cubic, t: number): Pt {
  const u = 1 - t;
  return {
    x: u * u * u * c.a.x + 3 * u * u * t * c.b.x + 3 * u * t * t * c.c.x + t * t * t * c.d.x,
    y: u * u * u * c.a.y + 3 * u * u * t * c.b.y + 3 * u * t * t * c.c.y + t * t * t * c.d.y,
  };
}

/** A quadratic (a, q, b) as a cubic. */
export function quadCubic(a: Pt, q: Pt, b: Pt): Cubic {
  return { a, b: lerp(a, q, 2 / 3), c: lerp(b, q, 2 / 3), d: b };
}

export function cubicPath(c: Cubic): string {
  const f = (p: Pt) => `${p.x.toFixed(1)} ${p.y.toFixed(1)}`;
  return `M${f(c.a)}C${f(c.b)} ${f(c.c)} ${f(c.d)}`;
}

/** The layout of `board` in a box `width` × `height` px. */
/** The least vertical spacing of the tree's rows (1 = the board's own units) before the board fits by height. */
export const BT_MIN_YS = 0.85;

export function btBoardLayout(board: BtlBoard, width: number, height: number): BtBoardLayout {
  const xs = [...board.s.map((s) => s[0]), ...board.cups];
  const minX = Math.min(...xs) - SIDE;
  const maxX = Math.max(...xs) + SIDE;
  const top = board.s[0]![1];
  const span = top - BT_CUP_Y;
  const wUnits = maxX - minX + 2 * BT_FR;
  const fixedH = TOP_ROOM + BOTTOM_ROOM + 2 * BT_FR;
  let s = width / wUnits;
  let ys = (height / s - fixedH) / span;
  if (ys < BT_MIN_YS) {
    // Too tall even pressed to BT_MIN_YS: fit by height (the board narrows and is centred). Down to BT_MIN_YS the tree's
    // rows close up instead, so the board keeps the full width (a short phone's Normal and Hard; drawing only).
    ys = BT_MIN_YS;
    s = height / (span * BT_MIN_YS + fixedH);
  }
  ys = Math.min(2.3, ys);
  const boardW = wUnits * s;
  const ox = (width - boardW) / 2;
  const P = board.s.map(([x, y]) => [x, BT_CUP_Y + (y - BT_CUP_Y) * ys] as const);
  const topInner = P[0]![1] + TOP_ROOM;
  // The frame fills the box's height: the extra (where ys is capped) goes under the shelf's lip into the frame's foot.
  const X = (x: number) => ox + (x - minX + BT_FR) * s;
  const Y = (y: number) => (topInner + BT_FR - y) * s;
  const pt = (x: number, y: number): Pt => ({ x: X(x), y: Y(y) });
  const frame = { x: ox, y: 0, w: boardW, h: height };
  const inner = { x: ox + BT_FR * s, y: BT_FR * s, w: boardW - 2 * BT_FR * s, h: height - 2 * BT_FR * s };
  const paddles = P.map(([x, y]) => pt(x, y));
  const inletU = (t: string): [number, number] => (t[0] === "s" ? [P[+t.slice(1)]![0], P[+t.slice(1)]![1] + 0.42] : [board.cups[+t.slice(1)]!, BT_CUP_Y + 0.56]);
  const outletU = (i: number, d: number): [number, number] => [P[i]![0] + (d ? 0.38 : -0.38), P[i]![1] - 0.32];
  // A pressed tree's rails bend in less, so a short drop stays a smooth curve.
  const k = Math.min(1, ys);
  const rails: { key: string; curve: Cubic }[] = [];
  board.s.forEach((_, i) => {
    for (const d of [0, 1]) {
      const [ax, ay] = outletU(i, d);
      const [zx, zy] = inletU(board.s[i]![2 + d] as string);
      const dy = ay - zy;
      rails.push({
        key: `${i}${d}`,
        curve: { a: pt(ax, ay), b: pt(ax + (d ? 0.14 : -0.14), ay - Math.max(0.3 * k, dy * 0.3)), c: pt(zx, zy + Math.max(0.45 * k, dy * 0.38)), d: pt(zx, zy) },
      });
    }
  });
  const queueY = P[0]![1] + 0.95;
  const [i0x, i0y] = inletU("s0");
  rails.push({ key: "entry", curve: { a: pt(P[0]![0] - 0.12, queueY), b: pt(P[0]![0] + 0.2, queueY - 0.04), c: pt(P[0]![0], P[0]![1] + 0.72), d: pt(i0x, i0y) } });
  const qa = pt(minX + 0.05, queueY + 0.1);
  const qb = pt(P[0]![0] - 0.12, queueY);
  rails.push({ key: "queue", curve: { a: qa, b: lerp(qa, qb, 1 / 3), c: lerp(qa, qb, 2 / 3), d: qb } });
  const rods = board.links.map(([a, c]) => {
    const p = pt(P[a]![0], P[a]![1]);
    const q = pt(P[c]![0], P[c]![1]);
    const mid = { x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 - 0.5 * s };
    return quadCubic(p, mid, q);
  });
  // The queue: first nearest the drop. Expert's nine marbles would run past the frame at full size: the queue's marbles
  // shrink until every one fits (the order is part of the puzzle, so none is hidden).
  const n = board.balls;
  const x0 = P[0]![0] - 0.3;
  const room = x0 - (minX + 0.06 + BT_MR);
  const step = Math.min(BT_MR * 2 + 0.02, n > 1 ? room / (n - 1) : 1);
  const queueR = Math.min(BT_MR, (step - 0.02) / 2) * s;
  const queue: Pt[] = [];
  for (let k = 0; k < n; k++) {
    const x = x0 - k * step;
    const f = (x0 - x) / Math.max(0.5, x0 - (minX + 0.05));
    queue.push(pt(x, queueY + 0.02 + f * 0.1 + (queueR / s - BT_MR)));
  }
  const cups = board.cups.map((x) => ({ x: X(x), rimY: Y(BT_CUP_Y + 0.37), footY: Y(BT_CUP_Y - 0.47), rimR: 0.43 * s, footR: 0.36 * s }));
  const shelfTop = Y(BT_CUP_Y - 0.48);
  const shelf = { x: inner.x, y: shelfTop, w: inner.w, h: Math.max(0.12 * s, inner.y + inner.h - shelfTop) };
  const rest = (cup: number, c: number): Pt => pt(board.cups[cup]! + ((c % 2) - 0.5) * 0.3 + (Math.floor(c / 2) % 2) * 0.03, BT_CUP_Y - 0.37 + BT_MR + Math.floor(c / 2) * 0.33);
  return {
    width,
    height,
    s,
    frame,
    inner,
    paddles,
    cups,
    shelf,
    rails,
    rods,
    queue,
    queueR,
    marbleR: BT_MR * s,
    touchR: Math.max(BT_TARGET_MIN / 2, 0.43 * s),
    rest,
    inlet: (i) => pt(...inletU(`s${i}`)),
    outlet: (i, d) => pt(...outletU(i, d)),
    bridge: board.crossover ? "61" : null,
  };
}

/** A polyline sampled along a run's path (entry, then through each paddle and down its outlet's rail). */
export function btRunPath(l: BtBoardLayout, run: BtlRun): { pts: Pt[]; passAt: number[]; length: number } {
  const pts: Pt[] = [];
  const passAt: number[] = [];
  const add = (c: Cubic, n: number) => {
    for (let k = pts.length ? 1 : 0; k <= n; k++) pts.push(cubicAt(c, k / n));
  };
  const rail = (key: string) => l.rails.find((r) => r.key === key)!.curve;
  add(rail("entry"), 16);
  for (const step of run.path) {
    const p = l.paddles[step.i]!;
    add(quadCubic(l.inlet(step.i), { x: p.x, y: p.y - 0.05 * l.s }, l.outlet(step.i, step.d)), 8);
    passAt.push(pts.length - 1);
    add(rail(`${step.i}${step.d}`), 20);
  }
  // Down into the cup: from its inlet to the top of the stack.
  let length = 0;
  const cum = [0];
  for (let k = 1; k < pts.length; k++) {
    length += Math.hypot(pts[k]!.x - pts[k - 1]!.x, pts[k]!.y - pts[k - 1]!.y);
    cum.push(length);
  }
  return { pts, passAt: passAt.map((k) => cum[k]! / Math.max(1, length)), length };
}

/** The point a share `u` (0 … 1) along a sampled path. */
export function btPathAt(path: { pts: Pt[]; length: number }, u: number): Pt {
  const want = Math.max(0, Math.min(1, u)) * path.length;
  let acc = 0;
  for (let k = 1; k < path.pts.length; k++) {
    const a = path.pts[k - 1]!;
    const b = path.pts[k]!;
    const seg = Math.hypot(b.x - a.x, b.y - a.y);
    if (acc + seg >= want) return lerp(a, b, seg > 0 ? (want - acc) / seg : 0);
    acc += seg;
  }
  return path.pts[path.pts.length - 1] ?? { x: 0, y: 0 };
}

/** What the board shows at one moment (both views draw this). */
export interface BtBoardPose {
  /** Each paddle's side (0 left, 1 right) and how far through a flip it is (1 = settled). */
  sides: number[];
  flip: number[];
  /** Paddles changed from the deal (teal ring) and paddles just flipped by a marble (teal glow). */
  changed: boolean[];
  flipped: boolean[];
  /** Every marble: where it is, its colour, its radius (px) and its roll (radians); hidden marbles are left out. */
  marbles: { at: Pt; colour: number; r: number; spin: number; /** Its place in the order (1 first), while it waits in the queue. */ order?: number }[];
  /** Cups lit (the win). */
  cupsLit: boolean;
  /** The finish dims the board (the loss). */
  dim: number;
}

/** A run in progress: its start, the runs it gives and the seconds since Go. */
export interface BtRunClock {
  cfg: number[];
  runs: BtlRun[];
  /** Seconds since Go, and the seconds each marble takes. */
  t: number;
  dur: number;
}

/** The seconds a flip takes on the board. */
export const BT_FLIP_S = 0.12;

/**
 * The board's pose: the shown starts (no run) or a run `clock.t` seconds after Go (marble k rolls from k × dur to
 * (k + 1) × dur, each paddle it passes flipping as it goes by; the gallery's runAt).
 */
export function btPose(
  board: BtlBoard,
  l: BtBoardLayout,
  colours: readonly number[],
  opts: { cfg: readonly number[]; changed: readonly boolean[]; clock: BtRunClock | null; cupsLit?: boolean; dim?: number },
): BtBoardPose & { rolling: number; flippedLast: number } {
  const n = colours.length;
  const flip = board.s.map(() => 1);
  const flipped = board.s.map(() => false);
  const marbles: BtBoardPose["marbles"] = [];
  const queueAt = (from: number) => {
    for (let k = from; k < n; k++) marbles.push({ at: l.queue[k - from]!, colour: colours[k]!, r: l.queueR, spin: 0, order: k + 1 });
  };
  if (!opts.clock) {
    queueAt(0);
    return { sides: opts.cfg.slice(), flip, changed: opts.changed.slice(), flipped, marbles, cupsLit: Boolean(opts.cupsLit), dim: opts.dim ?? 0, rolling: -1, flippedLast: -1 };
  }
  const { runs, t, dur } = opts.clock;
  const doneK = Math.max(0, Math.min(n, Math.floor(t / dur)));
  const live = doneK > 0 ? runs[doneK - 1]!.after.slice() : opts.clock.cfg.slice();
  const inCup = board.cups.map(() => 0);
  for (let k = 0; k < doneK; k++) {
    const cup = runs[k]!.cup;
    marbles.push({ at: l.rest(cup, inCup[cup]!++), colour: colours[k]!, r: l.marbleR, spin: 0 });
  }
  let rolling = -1;
  let flippedLast = -1;
  if (doneK < n) {
    const k = doneK;
    rolling = k;
    const u = Math.min(1, t / dur - k);
    const path = btRunPath(l, runs[k]!);
    const lastPt = path.pts[path.pts.length - 1]!;
    const restPt = l.rest(runs[k]!.cup, inCup[runs[k]!.cup]!);
    // The last tenth drops the marble from the cup's inlet onto the stack.
    const at = u < 0.9 ? btPathAt(path, u / 0.9) : lerp(lastPt, restPt, (u - 0.9) / 0.1);
    marbles.push({ at, colour: colours[k]!, r: l.marbleR, spin: -u * 18 });
    runs[k]!.path.forEach((step, j) => {
      const passU = path.passAt[j]! * 0.9;
      if (u > passU) {
        btlTapLocal(board, live, step.i);
        const since = (u - passU) * dur;
        const ff = Math.min(1, since / BT_FLIP_S);
        flip[step.i] = ff;
        const p = partnerOf(board, step.i);
        if (p >= 0) flip[p] = ff;
        flippedLast = step.i;
      }
    });
    queueAt(k + 1);
  }
  if (flippedLast >= 0) flipped[flippedLast] = true;
  return { sides: live, flip, changed: board.s.map(() => false), flipped, marbles, cupsLit: Boolean(opts.cupsLit), dim: opts.dim ?? 0, rolling, flippedLast };
}

function partnerOf(b: BtlBoard, i: number): number {
  for (const [a, c] of b.links) {
    if (a === i) return c;
    if (c === i) return a;
  }
  return -1;
}

function btlTapLocal(b: BtlBoard, cfg: number[], i: number): void {
  cfg[i] = cfg[i]! ^ 1;
  const p = partnerOf(b, i);
  if (p >= 0) cfg[p] = cfg[p]! ^ 1;
}
