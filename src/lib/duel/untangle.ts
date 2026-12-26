/**
 * Untangle (Pattern, Dec 2026, untangleRev 1), shared rules: phone and server read this file. Pure, integers only.
 *
 * Beads on threads. Drag the beads until no two threads cross. The board is a square of UNTANGLE_U × UNTANGLE_U units,
 * drawn stretched to the board's box: crossings are counted on the units (integer orientation tests, so the phone and
 * the server always agree), and a stretch never changes whether two straight lines cross. Only a proper crossing counts:
 * threads that share a bead never cross, and touching is not crossing.
 *
 * Par is exact: every set of fewer free beads leaves some crossing whose four beads all stay put (`untangleLowerBound`,
 * a smallest hitting set over the start's crossings), so no fewer drags can untangle it; and the deal keeps drags of
 * exactly par beads that do (the private `home` and `order`, replayed by untangleDealProblems).
 *
 * The answer is the move log, "ut1:3>512.640@4100,u@5000,1>200.300@6100,r@7000": bead 3 dropped at (512, 640), Undo,
 * Reset, each at its round-clock ms. The server replays it (standard/untangle.server.ts): the first drop that leaves no
 * crossing is the finish. One drag is one move; Undo takes the last move back and Reset all of them (both free).
 */

import { roomFor, timeDigits } from "./longRound";
import { untangleLevelOf, type UntangleLevel } from "./untangleLevels";

export const UNTANGLE_REV = 1;
/**
 * untangleRev 2 (22 Dec 2026, docs/gameplay/games/untangle.md): a drop must leave a legal layout (no bead on another, no
 * thread through a bead it does not join, so no two threads lie along each other), a drop that barely moves is no drag,
 * and an unfinished round scores the crossings gone from its final layout.
 */
export const UNTANGLE_REV_LEGAL = 2;
/** TRIAL (Joe tunes): a thread may pass no nearer an unrelated bead's middle than this, in board units. */
export const UNTANGLE_THREAD_GAP = 28;
/** TRIAL (Joe tunes): a drop nearer than this to where the bead was is a slip of the finger, not a move (board units). */
export const UNTANGLE_MIN_DRAG = 30;
/** The board's side in units. */
export const UNTANGLE_U = 1000;
/** A bead may sit no nearer an edge than this. */
export const UNTANGLE_EDGE = 60;
/** A bead may not be dropped nearer another bead than this (units, about two thirds of a bead across the board): beads never stack. */
export const UNTANGLE_DROP_GAP = 70;
export const UNTANGLE_LOG_PREFIX = "ut1:";
export const UNTANGLE_MAX_N = 16;

export type UntanglePoint = readonly [number, number];
export type UntangleEdge = readonly [number, number];

export interface UntanglePuzzleData {
  type: "untangle";
  /** 1: the first rules, born on the puzzle scoring standard. 2: legal layouts only (UNTANGLE_REV_LEGAL). */
  untangleRev?: number;
  n: number;
  par: number;
  timeLimitMs: number;
  fullByMs: number;
  /** The beads' starting spots, in units. */
  dots: number[][];
  /** The threads, as pairs of bead indexes. */
  edges: number[][];
  /** Beads that cannot be dragged (from Normal up). */
  pins: number[];
  /** Crossings at the start. */
  start: number;
  /** Private (secrets.ts): the layout with no crossings the deal scrambled, for the reveal. Absent on the phone. */
  home?: number[][];
  /** Private: the par beads in the order a careful player puts them back. */
  order?: number[];
  /** Absent: Normal. */
  level?: "easy" | "hard" | "expert";
}

export function isUntanglePuzzle(p: unknown): p is UntanglePuzzleData {
  const x = p as Partial<UntanglePuzzleData> | null | undefined;
  return !!x && x.type === "untangle" && typeof x.n === "number" && Array.isArray(x.dots) && Array.isArray(x.edges);
}

export function untangleDealOf(p: unknown): UntanglePuzzleData | null {
  return isUntanglePuzzle(p) ? p : null;
}

export function untangleShape(level: UntangleLevel): Pick<UntanglePuzzleData, "untangleRev" | "n" | "timeLimitMs" | "fullByMs"> {
  return { untangleRev: UNTANGLE_REV, n: level.n, timeLimitMs: level.timeLimitMs, fullByMs: level.fullByMs };
}

export function untangleTimeLimitMs(p: Pick<UntanglePuzzleData, "timeLimitMs" | "level">): number {
  return typeof p.timeLimitMs === "number" && p.timeLimitMs > 0 ? p.timeLimitMs : untangleLevelOf(p.level).timeLimitMs;
}

/* ================================ Geometry ================================ */

function orient(a: UntanglePoint, b: UntanglePoint, c: UntanglePoint): number {
  return (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
}

/** Whether two segments cross properly (each strictly separates the other's ends). */
export function untangleSegCross(p1: UntanglePoint, p2: UntanglePoint, p3: UntanglePoint, p4: UntanglePoint): boolean {
  const d1 = orient(p3, p4, p1);
  const d2 = orient(p3, p4, p2);
  const d3 = orient(p1, p2, p3);
  const d4 = orient(p1, p2, p4);
  return ((d1 > 0 && d2 < 0) || (d1 < 0 && d2 > 0)) && ((d3 > 0 && d4 < 0) || (d3 < 0 && d4 > 0));
}

/** Every crossing, as the two threads' indexes (i < j). */
export function untangleCrossings(dots: readonly UntanglePoint[] | readonly number[][], edges: readonly UntangleEdge[] | readonly number[][]): Array<[number, number]> {
  const out: Array<[number, number]> = [];
  for (let i = 0; i < edges.length; i++)
    for (let j = i + 1; j < edges.length; j++) {
      const [a, b] = edges[i]!;
      const [c, d] = edges[j]!;
      if (a === c || a === d || b === c || b === d) continue;
      if (untangleSegCross(dots[a!] as UntanglePoint, dots[b!] as UntanglePoint, dots[c!] as UntanglePoint, dots[d!] as UntanglePoint)) out.push([i, j]);
    }
  return out;
}

export function untangleCount(dots: readonly UntanglePoint[] | readonly number[][], edges: readonly UntangleEdge[] | readonly number[][]): number {
  return untangleCrossings(dots, edges).length;
}

/** Where two crossing threads meet (display only: the ruby knots). */
export function untangleCrossPoint(p1: UntanglePoint, p2: UntanglePoint, p3: UntanglePoint, p4: UntanglePoint): [number, number] {
  const d = (p1[0] - p2[0]) * (p3[1] - p4[1]) - (p1[1] - p2[1]) * (p3[0] - p4[0]);
  const a = p1[0] * p2[1] - p1[1] * p2[0];
  const b = p3[0] * p4[1] - p3[1] * p4[0];
  return [(a * (p3[0] - p4[0]) - (p1[0] - p2[0]) * b) / d, (a * (p3[1] - p4[1]) - (p1[1] - p2[1]) * b) / d];
}

/** A drop spot pulled onto the board (whole units, inside the edge). */
export function untangleClampSpot(x: number, y: number): [number, number] {
  const c = (v: number) => Math.max(UNTANGLE_EDGE, Math.min(UNTANGLE_U - UNTANGLE_EDGE, Math.round(v)));
  return [c(x), c(y)];
}

/** True for a puzzle on untangleRev 2's rules. */
export function untangleLegalRules(p: Pick<UntanglePuzzleData, "untangleRev">): boolean {
  return (p.untangleRev ?? 1) >= UNTANGLE_REV_LEGAL;
}

/** Whether point `c` is nearer than `gap` to the segment a–b: whole numbers only, so every device agrees. */
export function untangleNearThread(c: UntanglePoint, a: UntanglePoint, b: UntanglePoint, gap = UNTANGLE_THREAD_GAP): boolean {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const ex = c[0] - a[0];
  const ey = c[1] - a[1];
  const len2 = dx * dx + dy * dy;
  const along = ex * dx + ey * dy;
  if (along <= 0) return ex * ex + ey * ey < gap * gap;
  if (along >= len2) return (c[0] - b[0]) ** 2 + (c[1] - b[1]) ** 2 < gap * gap;
  const across = ex * dy - ey * dx;
  return across * across < gap * gap * len2;
}

/** Whether, with bead k at (x, y), a thread passes through a bead it does not join (only what k's move can change). */
export function untangleThreadsHitBead(dots: readonly number[][], edges: readonly number[][], k: number, x: number, y: number): boolean {
  const at = (v: number): UntanglePoint => (v === k ? [x, y] : [dots[v]![0]!, dots[v]![1]!]);
  for (const [a, b] of edges) {
    if (a === k || b === k) {
      for (let v = 0; v < dots.length; v++) if (v !== a && v !== b && untangleNearThread(at(v), at(a!), at(b!))) return true;
    } else if (untangleNearThread([x, y], at(a!), at(b!))) return true;
  }
  return false;
}

/** Why a drop is refused, or null when it may be made: a pinned bead, off the board, onto another bead, or where it was. */
export function untangleDropProblem(p: Pick<UntanglePuzzleData, "n" | "pins" | "untangleRev"> & { edges?: readonly number[][] }, dots: readonly number[][], k: number, x: number, y: number): string | null {
  if (!(Number.isInteger(k) && k >= 0 && k < p.n)) return "no such bead";
  if (p.pins.includes(k)) return "a pinned bead";
  if (!(Number.isInteger(x) && Number.isInteger(y)) || x < UNTANGLE_EDGE || y < UNTANGLE_EDGE || x > UNTANGLE_U - UNTANGLE_EDGE || y > UNTANGLE_U - UNTANGLE_EDGE) return "off the board";
  const at = dots[k]!;
  if (at[0] === x && at[1] === y) return "where it was";
  for (let m = 0; m < dots.length; m++) {
    if (m === k) continue;
    const dx = dots[m]![0]! - x;
    const dy = dots[m]![1]! - y;
    if (dx * dx + dy * dy < UNTANGLE_DROP_GAP * UNTANGLE_DROP_GAP) return "onto another bead";
  }
  if (untangleLegalRules(p)) {
    if ((at[0]! - x) ** 2 + (at[1]! - y) ** 2 < UNTANGLE_MIN_DRAG * UNTANGLE_MIN_DRAG) return "hardly moved";
    if (untangleThreadsHitBead(dots, p.edges ?? [], k, x, y)) return "a thread through a bead";
  }
  return null;
}

/**
 * The fewest free beads that touch every crossing at this layout: a lower bound on the drags any untangling needs (a
 * crossing whose four beads all stay put is still there). Pinned beads never move. n ≤ 16, so every set is tried.
 */
export function untangleLowerBound(dots: readonly number[][], edges: readonly number[][], pins: readonly number[], n: number): number {
  const masks = untangleCrossings(dots, edges).map(([i, j]) => (1 << edges[i]![0]!) | (1 << edges[i]![1]!) | (1 << edges[j]![0]!) | (1 << edges[j]![1]!));
  if (!masks.length) return 0;
  let pinMask = 0;
  for (const k of pins) pinMask |= 1 << k;
  let best = n + 1;
  for (let m = 0; m < 1 << n; m++) {
    if (m & pinMask) continue;
    let bits = 0;
    for (let v = m; v; v &= v - 1) bits++;
    if (bits >= best) continue;
    if (masks.every((c) => (c & m) !== 0)) best = bits;
  }
  return best;
}

/* ================================ The log ================================ */

export type UntangleEvent = { k: "m"; d: number; x: number; y: number; t: number } | { k: "u" | "r"; t: number };

export function encodeUntangleLog(events: readonly UntangleEvent[]): string {
  return `${UNTANGLE_LOG_PREFIX}${events
    .map((e) => {
      const t = Math.max(0, Math.round(e.t));
      return e.k === "m" ? `${e.d}>${e.x}.${e.y}@${t}` : `${e.k}@${t}`;
    })
    .join(",")}`;
}

export interface UntangleLogDiag {
  received: number;
  clamped: number;
  dropped: number;
  first: string | null;
}

/** The most events a log may carry (far past any real round). */
export const UNTANGLE_MAX_EVENTS = 400;

/** Reads a move log, repairing what it can and counting what it drops; never trusts it (the replay checks each drop). */
export function decodeUntangleLog(answer: string, latestMs: number): { events: UntangleEvent[]; diag: UntangleLogDiag } {
  const diag: UntangleLogDiag = { received: 0, clamped: 0, dropped: 0, first: null };
  const events: UntangleEvent[] = [];
  const text = typeof answer === "string" ? answer.trim() : "";
  if (!text.startsWith(UNTANGLE_LOG_PREFIX)) {
    if (text) {
      diag.dropped = 1;
      diag.first = "not a move log";
    }
    return { events, diag };
  }
  const body = text.slice(UNTANGLE_LOG_PREFIX.length);
  if (!body) return { events, diag };
  const note = (why: string) => {
    diag.first ??= why;
  };
  const re = /^(?:(\d{1,2})>(\d{1,4})\.(\d{1,4})|([ur]))@(\d{1,8})$/;
  let last = 0;
  for (const raw of body.split(",")) {
    diag.received++;
    if (events.length >= roomFor(UNTANGLE_MAX_EVENTS)) {
      diag.dropped++;
      note("too many moves");
      continue;
    }
    const m = re.exec(raw);
    if (!m || m[5]!.length > timeDigits()) {
      diag.dropped++;
      note(`unreadable move "${raw.slice(0, 14)}"`);
      continue;
    }
    let t = Number(m[5]);
    if (t > latestMs) {
      diag.dropped++;
      note("a move after the round's end or the server's receipt");
      continue;
    }
    if (t < last) {
      t = last;
      diag.clamped++;
      note("moves out of order");
    }
    last = t;
    if (m[4]) events.push({ k: m[4] as "u" | "r", t });
    else events.push({ k: "m", d: Number(m[1]), x: Number(m[2]), y: Number(m[3]), t });
  }
  return { events, diag };
}

/* ================================ The replay ================================ */

export interface UntangleReplay {
  /** The beads at the finish, or at the log's end. */
  dots: number[][];
  /** Moves made (drags kept after Undo and Reset) at the finish, or at the log's end. */
  moves: number;
  /** Drops made in all, Undo and Reset aside. */
  drops: number;
  undos: number;
  resets: number;
  crossings: number;
  finished: boolean;
  finishMs: number | null;
  /** The fewest crossings reached, and the first ms it was. */
  least: number;
  leastMs: number | null;
  /** Drops the rules refused (a pinned bead, off the board, onto another bead) and Undo/Reset with nothing to undo. */
  refused: number;
}

/** Walks the log from the deal's start: the first drop that leaves no crossing is the finish. */
export function replayUntangle(p: Pick<UntanglePuzzleData, "n" | "dots" | "edges" | "pins" | "untangleRev">, events: readonly UntangleEvent[]): UntangleReplay {
  const dots = p.dots.map((q) => [q[0]!, q[1]!]);
  const hist: Array<{ d: number; from: [number, number] }> = [];
  const start = untangleCount(dots, p.edges);
  let least = start;
  let leastMs: number | null = null;
  let drops = 0;
  let undos = 0;
  let resets = 0;
  let refused = 0;
  let crossings = start;
  for (const e of events) {
    if (e.k === "m") {
      if (untangleDropProblem(p, dots, e.d, e.x, e.y)) {
        refused++;
        continue;
      }
      hist.push({ d: e.d, from: [dots[e.d]![0]!, dots[e.d]![1]!] });
      dots[e.d] = [e.x, e.y];
      drops++;
      crossings = untangleCount(dots, p.edges);
      if (crossings < least) {
        least = crossings;
        leastMs = e.t;
      }
      if (crossings === 0) return { dots, moves: hist.length, drops, undos, resets, crossings, finished: true, finishMs: e.t, least, leastMs, refused };
    } else if (e.k === "u") {
      const last = hist.pop();
      if (!last) {
        refused++;
        continue;
      }
      dots[last.d] = last.from;
      undos++;
      crossings = untangleCount(dots, p.edges);
    } else {
      if (!hist.length) {
        refused++;
        continue;
      }
      while (hist.length) {
        const last = hist.pop()!;
        dots[last.d] = last.from;
      }
      resets++;
      crossings = start;
    }
  }
  return { dots, moves: hist.length, drops, undos, resets, crossings, finished: false, finishMs: null, least, leastMs, refused };
}

/** The deal's rule breaks (empty when sound): the generator and the checks call it. */
export function untangleDealProblems(p: UntanglePuzzleData): string[] {
  const out: string[] = [];
  if (!(p.n >= 4 && p.n <= UNTANGLE_MAX_N) || p.dots.length !== p.n) out.push(`${p.dots.length} beads for ${p.n}`);
  if (p.dots.some((q) => q.length !== 2 || q.some((v) => !Number.isInteger(v) || v < UNTANGLE_EDGE || v > UNTANGLE_U - UNTANGLE_EDGE))) out.push("a bead off the board");
  if (p.edges.some(([a, b]) => !(a! >= 0 && a! < p.n && b! >= 0 && b! < p.n && a !== b))) out.push("a thread to no bead");
  const start = untangleCount(p.dots, p.edges);
  if (start !== p.start) out.push(`start ${p.start}, counted ${start}`);
  if (start === 0) out.push("no crossing at the start");
  if (p.timeLimitMs > 120_000) out.push(`a ${p.timeLimitMs} ms clock`);
  if (untangleLegalRules(p))
    for (let k = 0; k < p.n; k++) if (untangleThreadsHitBead(p.dots, p.edges, k, p.dots[k]![0]!, p.dots[k]![1]!)) out.push(`a thread through a bead by bead ${k}`);
  const lower = untangleLowerBound(p.dots, p.edges, p.pins, p.n);
  if (lower !== p.par) out.push(`par ${p.par}, at least ${lower} drags`);
  if (p.home) {
    if (untangleCount(p.home, p.edges) !== 0) out.push("the home layout crosses");
    const moved = p.home.map((q, k) => (q[0] !== p.dots[k]![0] || q[1] !== p.dots[k]![1] ? k : -1)).filter((k) => k >= 0);
    if (moved.length !== p.par) out.push(`${moved.length} beads out of place, par ${p.par}`);
    if (moved.some((k) => p.pins.includes(k))) out.push("a pinned bead out of place");
    if (p.order && [...p.order].sort((a, b) => a - b).join() !== moved.join()) out.push("the order is not the moved beads");
    // Par drags really untangle it: each bead put home in the order is a drop the rules allow.
    if (p.order) {
      const r = replayUntangle(p, p.order.map((k, i) => ({ k: "m" as const, d: k, x: p.home![k]![0]!, y: p.home![k]![1]!, t: i })));
      if (!r.finished || r.moves !== p.par) out.push("par drags do not untangle it");
    }
  }
  return out;
}
