/**
 * Round Trip (Logic, new, Dec 2026; signed round 3 of the new-games gallery, docs/mockups/new-games-dec-2026/games/
 * roundtrip.md on #752). The rules shared by the phone (the live length, the map), the server (deal, grade) and the
 * reveal. Stamp `roundTripRev` 1.
 *
 * Draw one loop through every town, from Start and back, as short as you can. Every loop is valid; you are scored
 * against the true shortest loop, which the server proves with an exact Held–Karp solve of the dealt map (the gallery's
 * solver, src/roundtrip-solve.mjs, checked there by brute force of every loop).
 *
 * The map is 120 × 160 km. Towns sit on whole tenths of a km (0 … 1200 × 0 … 1600 units), so every distance is the
 * square root of a whole number and every phone works the same length out. Expert adds a river, stored as a polyline of
 * whole points: every crossing costs 20 km (crossings are counted exactly, in integers), except one free ferry route,
 * picked by the gallery's rule: of the legs joining towns on opposite banks that cross the river once, the shortest one
 * that is not already a leg of the toll-only best loop.
 *
 * The answer is a log of what the pen did on the round clock, "rt1:<town>@<ms>,u@<ms>,x@<ms>…" (join a town, undo the
 * last leg, clear), never a length or a score: the server replays it against the stored map and grades its own loop.
 *
 * Scoring, the puzzle standard: a closed loop is 150 + length (25, full at the best loop's length, 0 at 10 % over) +
 * speed (25, full by 30 s, 0 at the buzzer). Not closed: up to 120 by the share of legs drawn (legs ÷ towns).
 */
import { levelPaceLive, paceFullByS } from "./levelPace";
import { roomFor } from "./longRound";
import { saltSeed, seededRng } from "./seededRng";
import { STANDARD_MAX, speedPoints, standardFinish, standardUnfinished, type StandardScore } from "./standard/shape";

export const ROUND_TRIP_REV = 1;

export type RoundTripLevel = "easy" | "normal" | "hard" | "expert";
export const ROUND_TRIP_LEVELS: readonly RoundTripLevel[] = ["easy", "normal", "hard", "expert"];

/** The map in units of 0.1 km. */
export const RT_MAP_W = 1200;
export const RT_MAP_H = 1600;
/** Units per km. */
export const RT_UNIT = 10;
/** A town is never this close to the map's edge (units). */
const EDGE = 80;
/** A town is never this close to the river, measured straight up or down (units: 9 km, the gallery's). */
const RIVER_CLEAR = 90;
/** The river's points are this far apart along x (units: 2 km). */
const RIVER_STEP = 20;

export interface RoundTripLevelRule {
  towns: number;
  /** The closest two towns, km. */
  gapKm: number;
  timeMs: number;
  /** Expert: a river, every crossing costs `tollKm`, one ferry route free. */
  river: boolean;
}

/** The design page's levels (round 2, kept in round 3). */
export const ROUND_TRIP_LEVEL_RULES: Readonly<Record<RoundTripLevel, RoundTripLevelRule>> = {
  easy: { towns: 8, gapKm: 22, timeMs: 60_000, river: false },
  normal: { towns: 11, gapKm: 18, timeMs: 75_000, river: false },
  hard: { towns: 14, gapKm: 15, timeMs: 90_000, river: false },
  expert: { towns: 14, gapKm: 15, timeMs: 90_000, river: true },
};

/** The level pace's maps (paceRev 1, 2 Jan 2027): more towns from Normal up. The clocks here are levelPace.data.ts's. */
export const ROUND_TRIP_PACE_RULES: Readonly<Record<RoundTripLevel, RoundTripLevelRule>> = {
  easy: ROUND_TRIP_LEVEL_RULES.easy,
  normal: { ...ROUND_TRIP_LEVEL_RULES.normal, towns: 12, gapKm: 17 },
  hard: { ...ROUND_TRIP_LEVEL_RULES.hard, towns: 15 },
  expert: { ...ROUND_TRIP_LEVEL_RULES.expert, towns: 16, gapKm: 14 },
};

export const ROUND_TRIP_TOLL_KM = 20;
/** Speed is full when the loop closes by this time on the round clock. */
export const ROUND_TRIP_FULL_BY_MS = 30_000;
/** The length part: full at the best loop, 0 at this share over it. */
export const ROUND_TRIP_ZERO_OVER = 0.1;
export const ROUND_TRIP_LENGTH_MAX = 25;
export const ROUND_TRIP_SPEED_MAX = 25;
/** An unfinished loop: up to this many points by the share of legs drawn. */
export const ROUND_TRIP_OPEN_MAX = 120;
/** The most events a log keeps. */
export const ROUND_TRIP_EVENT_MAX = 400;
export const ROUND_TRIP_LOG_PREFIX = "rt1:";
/** Network allowance between a pen event and the server receiving the log (grade.ts TIME_CLAIM_TOLERANCE_MS). */
export const ROUND_TRIP_TOLERANCE_MS = 1_500;
/** The intro's fixed example (a Normal map). */
export const ROUND_TRIP_INTRO_SEED = 20261218;

export interface RoundTripTown {
  x: number;
  y: number;
}

export interface RoundTripPuzzleData {
  type: "roundtrip";
  roundTripRev: number;
  /** Absent = Normal. */
  level?: RoundTripLevel;
  timeLimitMs: number;
  /** Towns in units (0.1 km); town 0 is Start. */
  towns: RoundTripTown[];
  /** Expert: the river's points (units), left to right, one every 2 km. */
  river?: [number, number][];
  /** Expert: the two towns the free ferry joins. */
  ferry?: [number, number];
  /** The toll a crossing costs (km), with the river. */
  tollKm?: number;
  /** The best loop's length, km (public: the player plays against it). */
  bestKm: number;
  /** A best loop (town order from Start); server-only until the reveal. */
  solution?: number[];
}

/* -------------------------------------------------------------------------- */
/*  Geometry                                                                   */
/* -------------------------------------------------------------------------- */

/** The river's height at x (units), interpolated, as a fraction num / den (den > 0). */
function riverAt(river: readonly (readonly [number, number])[], x: number): { num: number; den: number } {
  if (x <= river[0]![0]) return { num: river[0]![1], den: 1 };
  const last = river[river.length - 1]!;
  if (x >= last[0]) return { num: last[1], den: 1 };
  // Points are evenly spaced; find the segment.
  let i = 0;
  while (i + 1 < river.length && river[i + 1]![0] < x) i++;
  const [x0, y0] = river[i]!;
  const [x1, y1] = river[i + 1]!;
  if (x === x1) return { num: y1, den: 1 };
  return { num: y0 * (x1 - x) + y1 * (x - x0), den: x1 - x0 };
}

/** The river's height at x, km-units, as a float (drawing only). */
export function riverYAt(river: readonly (readonly [number, number])[], x: number): number {
  const r = riverAt(river, x);
  return r.num / r.den;
}

/** Which side of the river a point is (−1 above, 1 below, 0 on it), exactly. */
export function riverSide(river: readonly (readonly [number, number])[], p: RoundTripTown): number {
  const r = riverAt(river, p.x);
  return Math.sign(p.y * r.den - r.num);
}

/**
 * How many times the straight leg a → b crosses the river, exactly (integers only). The river is a function of x, so
 * along the leg the difference "leg height − river height" is piecewise straight between the river's points; a crossing
 * is a change of its sign (zeros, where the leg only touches, are skipped).
 */
export function riverCrossings(river: readonly (readonly [number, number])[], a: RoundTripTown, b: RoundTripTown): number {
  if (a.x === b.x) return riverSide(river, a) !== riverSide(river, b) ? 1 : 0;
  const [p, q] = a.x < b.x ? [a, b] : [b, a];
  const dx = q.x - p.x;
  // sign of (leg y − river y) at x: leg y = (p.y·(q.x − x) + q.y·(x − p.x)) / dx; river y = num / den.
  const signAt = (x: number) => {
    const r = riverAt(river, x);
    const leg = p.y * (q.x - x) + q.y * (x - p.x);
    return Math.sign(leg * r.den - r.num * dx);
  };
  const xs = [p.x];
  for (const [vx] of river) if (vx > p.x && vx < q.x) xs.push(vx);
  xs.push(q.x);
  let crossings = 0;
  let prev = 0;
  for (const x of xs) {
    const s = signAt(x);
    if (!s) continue;
    if (prev && s !== prev) crossings++;
    prev = s;
  }
  return crossings;
}

/** The straight distance between two towns, km (the square root of a whole number of units², so every engine agrees). */
export function legDistanceKm(a: RoundTripTown, b: RoundTripTown): number {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return Math.sqrt(dx * dx + dy * dy) / RT_UNIT;
}

function isFerry(p: Pick<RoundTripPuzzleData, "ferry">, i: number, j: number): boolean {
  const f = p.ferry;
  return Boolean(f && ((f[0] === i && f[1] === j) || (f[0] === j && f[1] === i)));
}

/** A leg's cost, km: its distance, plus the toll for every river crossing (none on the ferry route). */
export function legCostKm(p: Pick<RoundTripPuzzleData, "towns" | "river" | "ferry" | "tollKm">, i: number, j: number): number {
  const a = p.towns[i]!;
  const b = p.towns[j]!;
  const d = legDistanceKm(a, b);
  if (!p.river || !p.tollKm) return d;
  const crossings = riverCrossings(p.river, a, b);
  const paid = isFerry(p, i, j) ? Math.max(0, crossings - 1) : crossings;
  return d + paid * p.tollKm;
}

/** Every leg's cost, km. */
export function roundTripCosts(p: Pick<RoundTripPuzzleData, "towns" | "river" | "ferry" | "tollKm">): number[][] {
  const n = p.towns.length;
  return Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 0 : legCostKm(p, i, j))));
}

/** Held–Karp: the exact shortest closed loop through every town, from town 0 and back. O(2^n · n²); n ≤ 14 here. */
export function heldKarp(C: readonly (readonly number[])[]): { len: number; tour: number[] } {
  const n = C.length;
  if (n === 1) return { len: 0, tour: [0] };
  const m = n - 1;
  const full = 1 << m;
  const dp = new Float64Array(full * m).fill(Infinity);
  const par = new Int8Array(full * m).fill(-1);
  for (let j = 0; j < m; j++) dp[(1 << j) * m + j] = C[0]![j + 1]!;
  for (let S = 1; S < full; S++) {
    for (let j = 0; j < m; j++) {
      if (!(S & (1 << j))) continue;
      const v = dp[S * m + j]!;
      if (v === Infinity) continue;
      for (let k = 0; k < m; k++) {
        if (S & (1 << k)) continue;
        const S2 = S | (1 << k);
        const nv = v + C[j + 1]![k + 1]!;
        if (nv < dp[S2 * m + k]!) {
          dp[S2 * m + k] = nv;
          par[S2 * m + k] = j;
        }
      }
    }
  }
  let best = Infinity;
  let last = -1;
  for (let j = 0; j < m; j++) {
    const v = dp[(full - 1) * m + j]! + C[j + 1]![0]!;
    if (v < best) {
      best = v;
      last = j;
    }
  }
  const tour: number[] = [];
  for (let S = full - 1, j = last; j >= 0; ) {
    tour.push(j + 1);
    const p = par[S * m + j]!;
    S &= ~(1 << j);
    j = p;
  }
  return { len: best, tour: [0, ...tour.reverse()] };
}

/** A loop's length, km (the order from Start; the leg home included). */
export function loopLengthKm(C: readonly (readonly number[])[], order: readonly number[]): number {
  let sum = 0;
  for (let i = 0; i < order.length; i++) sum += C[order[i]!]![order[(i + 1) % order.length]!]!;
  return sum;
}

/** The open path's length, km (no leg home). */
export function pathLengthKm(C: readonly (readonly number[])[], order: readonly number[]): number {
  let sum = 0;
  for (let i = 0; i + 1 < order.length; i++) sum += C[order[i]!]![order[i + 1]!]!;
  return sum;
}

/** Proper crossings between non-adjacent legs of a path (closed: the leg home too), for the live warning. */
export function legCrossings(towns: readonly RoundTripTown[], order: readonly number[], closed: boolean): { x: number; y: number; legs: [number, number] }[] {
  const pts = closed ? [...order, order[0]!] : [...order];
  const legs = pts.length - 1;
  const out: { x: number; y: number; legs: [number, number] }[] = [];
  const o = (p: RoundTripTown, q: RoundTripTown, r: RoundTripTown) => Math.sign((q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x));
  for (let i = 0; i < legs; i++)
    for (let j = i + 2; j < legs; j++) {
      if (closed && i === 0 && j === legs - 1) continue;
      const a = towns[pts[i]!]!;
      const b = towns[pts[i + 1]!]!;
      const c = towns[pts[j]!]!;
      const d = towns[pts[j + 1]!]!;
      if (o(a, b, c) * o(a, b, d) < 0 && o(c, d, a) * o(c, d, b) < 0) {
        const den = (a.x - b.x) * (c.y - d.y) - (a.y - b.y) * (c.x - d.x);
        const u = ((a.x - c.x) * (c.y - d.y) - (a.y - c.y) * (c.x - d.x)) / den;
        out.push({ x: a.x + u * (b.x - a.x), y: a.y + u * (b.y - a.y), legs: [i, j] });
      }
    }
  return out;
}

/* -------------------------------------------------------------------------- */
/*  The deal                                                                   */
/* -------------------------------------------------------------------------- */

export function roundTripLevelOf(p: Pick<RoundTripPuzzleData, "level">): RoundTripLevel {
  return p.level ?? "normal";
}

/** The river (units): the gallery's two-wave shape, its phases from the deal's rng, whole points every 2 km. */
function dealRiver(next: () => number): [number, number][] {
  const a = next() * Math.PI * 2;
  const b = next() * Math.PI * 2;
  const pts: [number, number][] = [];
  for (let x = -RIVER_STEP; x <= RT_MAP_W + RIVER_STEP; x += RIVER_STEP)
    pts.push([x, Math.round(RT_MAP_H * 0.5 + 70 * Math.sin(x / 190 + a) + 30 * Math.sin(x / 80 + b))]);
  return pts;
}

/**
 * The ferry route by the gallery's rule: of the legs joining towns on opposite banks that cross the river once, the
 * shortest one that is not a leg of the toll-only best loop. Null when there is none (the deal draws again).
 */
export function pickFerry(p: Pick<RoundTripPuzzleData, "towns" | "river" | "tollKm">): [number, number] | null {
  const river = p.river!;
  const tollOnly = heldKarp(roundTripCosts({ towns: p.towns, river, tollKm: p.tollKm ?? ROUND_TRIP_TOLL_KM })).tour;
  const n = p.towns.length;
  const inBest = (a: number, b: number) => tollOnly.some((v, i) => (v === a && tollOnly[(i + 1) % n] === b) || (v === b && tollOnly[(i + 1) % n] === a));
  let best: { a: number; b: number; d: number } | null = null;
  for (let a = 0; a < n; a++)
    for (let b = a + 1; b < n; b++) {
      const ta = p.towns[a]!;
      const tb = p.towns[b]!;
      if (riverSide(river, ta) === riverSide(river, tb) || riverCrossings(river, ta, tb) !== 1 || inBest(a, b)) continue;
      const d = legDistanceKm(ta, tb);
      if (!best || d < best.d) best = { a, b, d };
    }
  return best ? [best.a, best.b] : null;
}

/**
 * The room's map from its seed (salted by type and level): towns at the level's spacing, Expert's river (every town
 * 9 km clear of it, at least four towns on each bank) and ferry, then the exact best loop. Pure; the server deals it once
 * and stores it.
 */
export function dealRoundTrip(seed: number, level: RoundTripLevel = "normal"): RoundTripPuzzleData {
  const rule = (levelPaceLive() ? ROUND_TRIP_PACE_RULES : ROUND_TRIP_LEVEL_RULES)[level];
  const rng = seededRng(saltSeed(seed, `roundtrip:${level}`));
  const gap = rule.gapKm * RT_UNIT;
  for (let attempt = 0; attempt < 200; attempt++) {
    const river = rule.river ? dealRiver(rng.next) : undefined;
    const towns: RoundTripTown[] = [];
    let tries = 0;
    while (towns.length < rule.towns && tries < 20_000) {
      tries++;
      const x = rng.int(EDGE, RT_MAP_W - EDGE);
      const y = rng.int(EDGE, RT_MAP_H - EDGE);
      if (!towns.every((t) => (t.x - x) ** 2 + (t.y - y) ** 2 >= gap * gap)) continue;
      if (river) {
        const r = riverAt(river, x);
        if (Math.abs(y * r.den - r.num) < RIVER_CLEAR * r.den) continue;
      }
      towns.push({ x, y });
    }
    if (towns.length < rule.towns) continue;
    const base: RoundTripPuzzleData = {
      type: "roundtrip",
      roundTripRev: ROUND_TRIP_REV,
      ...(level === "normal" ? {} : { level }),
      timeLimitMs: rule.timeMs,
      towns,
      bestKm: 0,
    };
    if (river) {
      const above = towns.filter((t) => riverSide(river, t) < 0).length;
      if (above < 4 || towns.length - above < 4) continue;
      base.river = river;
      base.tollKm = ROUND_TRIP_TOLL_KM;
      const ferry = pickFerry(base);
      if (!ferry) continue;
      base.ferry = ferry;
    }
    const best = heldKarp(roundTripCosts(base));
    base.bestKm = best.len;
    base.solution = best.tour;
    return base;
  }
  throw new Error(`roundtrip: no ${level} map for seed ${seed}`);
}

/* -------------------------------------------------------------------------- */
/*  The answer: the pen's log                                                  */
/* -------------------------------------------------------------------------- */

/** `finish` (written "f") only on roundTripRev 2 (agreed/roundTrip.ts); an older log never carries it. */
export type RoundTripEvent = { k: "join"; town: number; t: number } | { k: "undo"; t: number } | { k: "clear"; t: number } | { k: "finish"; t: number };

export function encodeRoundTrip(events: readonly RoundTripEvent[]): string {
  return (
    ROUND_TRIP_LOG_PREFIX +
    events.map((e) => `${e.k === "join" ? Math.trunc(e.town) : e.k === "undo" ? "u" : e.k === "finish" ? "f" : "x"}@${Math.max(0, Math.round(e.t))}`).join(",")
  );
}

export interface RoundTripDiag {
  received: number;
  /** Events dropped: unreadable, after the round, past the cap. */
  dropped: number;
  /** Events moved up to the one before (out of order). */
  clamped: number;
}

const INT = /^\d+$/;

/** Reads a log, repairing it as the tap logs do: unreadable or late events dropped, out-of-order ones moved up. */
export function decodeRoundTrip(answer: string, latestMs = Infinity, withFinish = false): { events: RoundTripEvent[]; diag: RoundTripDiag } {
  const diag: RoundTripDiag = { received: 0, dropped: 0, clamped: 0 };
  const raw = typeof answer === "string" ? answer : "";
  if (!raw.startsWith(ROUND_TRIP_LOG_PREFIX)) {
    if (raw.length) diag.received = diag.dropped = 1;
    return { events: [], diag };
  }
  const body = raw.slice(ROUND_TRIP_LOG_PREFIX.length);
  const items = body.length ? body.split(",") : [];
  diag.received = items.length;
  const events: RoundTripEvent[] = [];
  let previous = 0;
  items.forEach((item, index) => {
    const at = item.indexOf("@");
    const head = at < 0 ? "" : item.slice(0, at);
    const tail = at < 0 ? "" : item.slice(at + 1);
    if (index >= roomFor(ROUND_TRIP_EVENT_MAX) || !INT.test(tail) || !(head === "u" || head === "x" || (withFinish && head === "f") || INT.test(head))) {
      diag.dropped++;
      return;
    }
    let t = Number(tail);
    if (t > latestMs) {
      diag.dropped++;
      return;
    }
    if (t < previous) {
      t = previous;
      diag.clamped++;
    }
    previous = t;
    if (head === "u") events.push({ k: "undo", t });
    else if (head === "x") events.push({ k: "clear", t });
    else if (head === "f") events.push({ k: "finish", t });
    else events.push({ k: "join", town: Number(head), t });
  });
  return { events, diag };
}

export interface RoundTripReplay {
  /** The towns in the order joined, from Start. */
  order: number[];
  closed: boolean;
  /** Round-clock ms the loop closed, or null. */
  closedAt: number | null;
  /** Joins that did nothing (a town already on the loop, unknown, after the close). */
  ignored: number;
  undos: number;
  clears: number;
}

/** Walks the log against the map: the loop as the server sees it (the phone walks the same log to draw it). */
export function replayRoundTrip(p: Pick<RoundTripPuzzleData, "towns">, events: readonly RoundTripEvent[]): RoundTripReplay {
  const n = p.towns.length;
  let order = [0];
  let closed = false;
  let closedAt: number | null = null;
  let ignored = 0;
  let undos = 0;
  let clears = 0;
  for (const e of events) {
    if (closed) {
      ignored++;
      continue;
    }
    if (e.k === "finish") ignored++;
    else if (e.k === "undo") {
      if (order.length > 1) order = order.slice(0, -1);
      undos++;
    } else if (e.k === "clear") {
      order = [0];
      clears++;
    } else if (e.town === 0 && order.length === n && n > 1) {
      closed = true;
      closedAt = e.t;
    } else if (Number.isInteger(e.town) && e.town > 0 && e.town < n && !order.includes(e.town)) {
      order = [...order, e.town];
    } else ignored++;
  }
  return { order, closed, closedAt, ignored, undos, clears };
}

/**
 * The length part: full at the best loop's length, falling evenly to 0 at 10 % over. Only the best loop takes the full
 * 25: any longer loop is held to 24 at most, so a loop a few metres over can never round up to 200.
 */
export function roundTripLengthPoints(lenKm: number, bestKm: number): number {
  if (!(bestKm > 0)) return 0;
  // A float hair over the best (the same loop added in another order) is the best.
  if (lenKm <= bestKm * (1 + 1e-9)) return ROUND_TRIP_LENGTH_MAX;
  const over = lenKm / bestKm - 1;
  return Math.min(ROUND_TRIP_LENGTH_MAX - 1, ROUND_TRIP_LENGTH_MAX * Math.max(0, Math.min(1, 1 - over / ROUND_TRIP_ZERO_OVER)));
}

export interface RoundTripScore extends StandardScore {
  closed: boolean;
  lenKm: number;
  /** Share over the best loop (closed only). */
  over: number | null;
  legs: number;
  speed: number;
  length: number;
}

/** The score of a replayed loop on the puzzle standard. */
export function scoreRoundTrip(p: RoundTripPuzzleData, r: RoundTripReplay): RoundTripScore {
  const C = roundTripCosts(p);
  const n = p.towns.length;
  const legs = r.closed ? n : r.order.length - 1;
  if (r.closed && r.closedAt !== null) {
    const lenKm = loopLengthKm(C, r.order);
    const length = roundTripLengthPoints(lenKm, p.bestKm);
    const limit = p.timeLimitMs;
    const speed = speedPoints(ROUND_TRIP_SPEED_MAX, limit - r.closedAt, limit, (paceFullByS(p) ?? ROUND_TRIP_FULL_BY_MS / 1000) * 1000);
    const s = standardFinish({ speed, bonus: length, measure: "length" });
    return { ...s, score: Math.min(STANDARD_MAX, s.score), closed: true, lenKm, over: lenKm / p.bestKm - 1, legs, speed: s.parts.speed ?? 0, length: s.parts.efficiency ?? 0 };
  }
  const s = standardUnfinished((ROUND_TRIP_OPEN_MAX * legs) / n);
  return { ...s, closed: false, lenKm: pathLengthKm(C, r.order), over: null, legs, speed: 0, length: 0 };
}

/** "+1.5%" (one decimal). */
export function formatOver(over: number): string {
  const v = Math.max(0, over) * 100;
  return `+${v.toFixed(1)}%`;
}
