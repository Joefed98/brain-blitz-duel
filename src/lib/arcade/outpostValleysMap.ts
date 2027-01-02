/**
 * Outpost's valleys on outpostRev 3: the roads as a small net of nodes and edges, and the whole ways over it that a raider
 * walks. Whole numbers only: a field of 360 x 470 in 1/256 of a pixel. The curves are worked out here once from a few
 * points a road (Hermite, integer steps) and walked at one point every 2 px, so a place on a road is a look-up.
 *
 * Every valley has one drawbridge and one ford round it. A way has a `down` line (over the bridge while it is down) and,
 * where troops and bikes can turn off, an `up` line (round by the ford). The two are the same road as far as `turn`.
 */
import { isqrt } from "./engine";
import { VALLEY_NETS } from "./outpostValleys.data";

export const VY_U = 256;
export const VY_W = 360;
export const VY_H = 470;
/** A walked line has a point every 2 px. */
export const VY_STEP = 512;

export type XY = readonly [number, number];
export interface ValleyNet {
  name: string;
  /** x, y, and which way the road runs through it (px). */
  nodes: Readonly<Record<string, readonly [number, number, number, number]>>;
  /** From, to, and the points between. */
  edges: Readonly<Record<string, readonly [string, string, ...XY[]]>>;
  /** Two ways: the edges with the bridge down, and the edges round it (none: nobody turns off there). */
  ways: readonly { down: readonly string[]; up?: readonly string[]; /** Edges shared before the turn. */ same?: number }[];
  /** The river's middle line, left to right (x, y). */
  river: readonly XY[];
  /** Places a tower may stand, by part of the valley: a deal uses this many of each part's. */
  sites: readonly (readonly [number, readonly XY[]])[];
  /** The flyers' two lines: from, the bend, (to the base). */
  air: readonly (readonly [XY, XY])[];
  base: XY;
  /** How tough the raiders are here, percent (tuned so no valley is a gift). */
  even: number;
  /** Ground speed here, percent. */
  pace: number;
}

/** A line to walk: x and y at every 2 px, and its length (1/256 px). */
export interface VyLine {
  x: Int32Array;
  y: Int32Array;
  n: number;
  len: number;
}
export interface VyWay {
  down: VyLine;
  up: VyLine | null;
  /** How far along both lines the two part (only meaningful with `up`). */
  turn: number;
  /** Where the bridge starts and ends along `down` (-1: this way does not use the bridge). */
  gate: number;
  over: number;
  /** The water of the ford along `down` and along `up` (from, to; -1: that line has none). */
  wadeDown: readonly [number, number];
  wadeUp: readonly [number, number];
}
export interface VyMap {
  id: number;
  flip: boolean;
  name: string;
  net: ValleyNet;
  ways: VyWay[];
  air: VyLine[];
  /** Every edge once, for drawing. */
  edges: { key: string; line: VyLine }[];
  river: { x: number; y: number }[];
  /** The bridge's middle and the ford's (1/256 px). */
  bridge: { x: number; y: number };
  ford: { x: number; y: number };
  /** Every place a tower may stand, and how many of each run of them a deal uses. */
  sites: { x: number; y: number }[];
  take: { from: number; to: number; n: number }[];
  base: { x: number; y: number };
}

const SUB = 20;
/** One Hermite piece in whole numbers: 1/256 px points at SUB steps. */
function hermite(out: number[], a: XY, ta: XY, b: XY, tb: XY, first: boolean): void {
  const D = SUB * SUB * SUB;
  for (let k = first ? 0 : 1; k <= SUB; k++) {
    const k2 = k * k * SUB, k3 = k * k * k, k1 = k * SUB * SUB;
    const h00 = 2 * k3 - 3 * k2 + D, h10 = k3 - 2 * k2 + k1, h01 = -2 * k3 + 3 * k2, h11 = k3 - k2;
    for (const q of [0, 1] as const) out.push(Math.trunc(((h00 * a[q] + h10 * ta[q] + h01 * b[q] + h11 * tb[q]) * VY_U) / D));
  }
}
function pointsOf(net: ValleyNet, key: string, flip: boolean): number[] {
  const [from, to, ...mid] = net.edges[key]!;
  const A = net.nodes[from]!, B = net.nodes[to]!;
  const pts: XY[] = [[A[0], A[1]], ...mid, [B[0], B[1]]];
  const tan = pts.map((_, i): XY => {
    if (i === 0) return [A[2], A[3]];
    if (i === pts.length - 1) return [B[2], B[3]];
    return [Math.trunc((pts[i + 1]![0] - pts[i - 1]![0]) / 2), Math.trunc((pts[i + 1]![1] - pts[i - 1]![1]) / 2)];
  });
  const out: number[] = [];
  for (let i = 0; i + 1 < pts.length; i++) hermite(out, pts[i]!, tan[i]!, pts[i + 1]!, tan[i + 1]!, i === 0);
  if (flip) for (let i = 0; i < out.length; i += 2) out[i] = VY_W * VY_U - out[i]!;
  return out;
}
/** The same line with a point every 2 px. */
function walked(raw: readonly number[]): VyLine {
  const xs: number[] = [raw[0]!], ys: number[] = [raw[1]!];
  let need = VY_STEP;
  for (let i = 2; i < raw.length; i += 2) {
    let x0 = raw[i - 2]!, y0 = raw[i - 1]!;
    const x1 = raw[i]!, y1 = raw[i + 1]!;
    let l = isqrt((x1 - x0) * (x1 - x0) + (y1 - y0) * (y1 - y0));
    while (l >= need && l > 0) {
      x0 += Math.trunc(((x1 - x0) * need) / l);
      y0 += Math.trunc(((y1 - y0) * need) / l);
      xs.push(x0);
      ys.push(y0);
      l = isqrt((x1 - x0) * (x1 - x0) + (y1 - y0) * (y1 - y0));
      need = VY_STEP;
    }
    need -= l;
  }
  return { x: Int32Array.from(xs), y: Int32Array.from(ys), n: xs.length, len: (xs.length - 1) * VY_STEP };
}
const joined = (net: ValleyNet, keys: readonly string[], flip: boolean): number[] => {
  const out: number[] = [];
  for (const k of keys) out.push(...(out.length ? pointsOf(net, k, flip).slice(2) : pointsOf(net, k, flip)));
  return out;
};

/** Where a line stands at a distance, written into `at` (x, y) with `lane` 1/256 px to its left. */
export function vyAt(line: VyLine, d: number, lane: number, at: { x: number; y: number }): void {
  const last = line.n - 2;
  let i = d >> 9;
  if (i < 0) i = 0;
  else if (i > last) i = last;
  const f = d - (i << 9), x0 = line.x[i]!, y0 = line.y[i]!, dx = line.x[i + 1]! - x0, dy = line.y[i + 1]! - y0;
  at.x = x0 + ((dx * f - dy * lane) >> 9);
  at.y = y0 + ((dy * f + dx * lane) >> 9);
}

const riverAt = (river: readonly { x: number; y: number }[], x: number): number => {
  for (let i = 1; i < river.length; i++)
    if (x <= river[i]!.x || i === river.length - 1) {
      const a = river[i - 1]!, b = river[i]!;
      return a.y + Math.trunc(((b.y - a.y) * (x - a.x)) / Math.max(1, b.x - a.x));
    }
  return river[0]!.y;
};
/** Half the river's width, and how far short of its middle the raiders stop (px). */
export const VY_RIVER_HALF = 20;
const GATE = 27, WADE = 24;

const maps = new Map<number, VyMap>();
export const VY_VALLEYS = VALLEY_NETS.length;
export function vyMap(id: number, flip: boolean): VyMap {
  const key = id * 2 + (flip ? 1 : 0);
  const hit = maps.get(key);
  if (hit) return hit;
  const net = VALLEY_NETS[id]!;
  const X = (x: number) => (flip ? VY_W - x : x) * VY_U;
  const river = (flip ? [...net.river].reverse() : net.river).map(([x, y]) => ({ x: X(x), y: y * VY_U }));
  const crossing = (line: VyLine, half = GATE): { at: number; a: number; b: number } => {
    let at = -1, a = 0;
    for (let i = 0; i < line.n; i++) {
      const gap = line.y[i]! - riverAt(river, line.x[i]!);
      if (gap >= -half * VY_U && !a) a = i;
      if (gap >= 0 && at < 0) at = i;
      if (gap >= half * VY_U) return { at, a: a * VY_STEP, b: i * VY_STEP };
    }
    throw new Error(`${net.name}: a road never crosses the river`);
  };
  const ways = net.ways.map((w): VyWay => {
    const down = walked(joined(net, w.down, flip)), up = w.up ? walked(joined(net, w.up, flip)) : null;
    const uses = w.down.some((k) => k.startsWith("bridge"));
    const c = crossing(down);
    let turn = 0;
    if (up) {
      turn = walked(joined(net, w.down.slice(0, w.same ?? 1), flip)).len;
      // Walked from one start over the same points, so the two agree to the point up to the turn.
      while (turn > 0 && (down.x[turn >> 9] !== up.x[turn >> 9] || down.y[turn >> 9] !== up.y[turn >> 9])) turn -= VY_STEP;
    }
    const water = (line: VyLine | null): readonly [number, number] => {
      if (!line) return [-1, -1];
      const q = crossing(line, WADE);
      return [q.a, q.b];
    };
    return { down, up, turn, gate: uses ? c.a : -1, over: uses ? c.b : -1, wadeDown: uses ? [-1, -1] : water(down), wadeUp: water(up) };
  });
  const edges = Object.keys(net.edges).map((k) => ({ key: k, line: walked(pointsOf(net, k, flip)) }));
  const mid = (start: string) => {
    for (const e of edges) if (e.key.startsWith(start)) {
      const c = crossing(e.line);
      return { x: e.line.x[c.at]!, y: e.line.y[c.at]! };
    }
    throw new Error(`${net.name}: no ${start}`);
  };
  const base = { x: X(net.base[0]), y: net.base[1] * VY_U };
  const air = net.air.map(([from, bend]) => {
    const raw: number[] = [];
    const t = (p: number, q: number) => Math.trunc((q - p) / 2);
    hermite(raw, from, [bend[0] - from[0], bend[1] - from[1]], bend, [t(from[0], net.base[0]), t(from[1], net.base[1])], true);
    hermite(raw, bend, [t(from[0], net.base[0]), t(from[1], net.base[1])], net.base, [net.base[0] - bend[0], net.base[1] - bend[1]], false);
    if (flip) for (let i = 0; i < raw.length; i += 2) raw[i] = VY_W * VY_U - raw[i]!;
    return walked(raw);
  });
  let from = 0;
  const take = net.sites.map(([n, list]) => {
    from += list.length;
    return { from: from - list.length, to: from, n };
  });
  const m: VyMap = { id, flip, name: net.name, net, ways, air, edges, river, bridge: mid("bridge"), ford: mid("ford"), sites: net.sites.flatMap((g) => g[1].map(([x, y]) => ({ x: X(x), y: y * VY_U }))), take, base };
  maps.set(key, m);
  return m;
}
