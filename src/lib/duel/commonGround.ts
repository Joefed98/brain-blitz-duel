/**
 * Common Ground (working name; Attention, 11 Dec 2026), the rules shared by the phone (live feedback, layout), the
 * server (deal, grading) and the reveal. Stamp `commonGroundRev` 1.
 *
 * Two cards are on screen. Each shows `order + 1` symbols and the two share exactly one; find it and tap it (on either
 * card). The right card slides over and a new card comes in. Clear as many pairs as you can in 60 s; every player in a
 * room plays the same sequence of cards.
 *
 * The deck is a finite projective plane of order n over GF(n) (n = 5, 7, 8 or 9 by level): n² + n + 1 cards and as many
 * symbols, n + 1 symbols a card, every two cards sharing exactly one symbol (each pair of lines meets in exactly one
 * point). The room's sequence is seeded shuffles of the whole deck back to back, never the same card twice running, so
 * every pair on screen shares exactly one symbol (common-ground-check proves both).
 *
 * The answer is a tap log, "cg1:s@t,s@t…" (symbol id at round-clock ms), never a count: the server replays it against
 * the stored sequence and works out every right and wrong tap itself (as tapLog.ts does for Flash, Bang On and
 * Ascend). Pure; integers only (layout floats are display only).
 *
 * Not yet registered (no PuzzleType): the second half adds `CommonGroundPuzzleData` to types.ts's union, the registry,
 * catalogue, names, levels and identity. Until then the type lives here.
 */
import { commonGroundPlay, commonGroundPlayLayout, type CommonGroundPlayRules } from "./attentionPlay/commonGround";
import { saltSeed, seededRng } from "./seededRng";

export const COMMON_GROUND_REV = 1;

export type CommonGroundLevel = "easy" | "normal" | "hard" | "expert";
export const COMMON_GROUND_LEVELS: readonly CommonGroundLevel[] = ["easy", "normal", "hard", "expert"];

export interface CommonGroundLevelRule {
  /** The plane's order n: n + 1 symbols a card, n² + n + 1 cards and symbols. */
  order: 5 | 7 | 8 | 9;
  /** Pairs for the Pairs part in full (a flawless run reaching it scores 200). */
  fullAt: number;
  /** A symbol's drawn size as a share of the card's diameter (before the per-symbol scale). */
  symbolSize: number;
  /** Per-symbol scale spread (each symbol drawn at 1 ± this). */
  scaleSpread: number;
}

/** A proposal for Joe's tuning; the clock is 60 s at every level. */
export const COMMON_GROUND_LEVEL_RULES: Readonly<Record<CommonGroundLevel, CommonGroundLevelRule>> = {
  easy: { order: 5, fullAt: 24, symbolSize: 0.27, scaleSpread: 0.08 },
  normal: { order: 7, fullAt: 22, symbolSize: 0.22, scaleSpread: 0.15 },
  hard: { order: 8, fullAt: 20, symbolSize: 0.2, scaleSpread: 0.22 },
  expert: { order: 9, fullAt: 18, symbolSize: 0.17, scaleSpread: 0.25 },
};

export const COMMON_GROUND_TIME_MS = 60_000;
/** Cards in the dealt sequence (far more than anyone clears in 60 s). */
export const COMMON_GROUND_SEQUENCE = 120;
/** A tap sooner than this after a pair appears is too fast to be a person's: dropped (Flash's floor is 100 ms). */
export const COMMON_GROUND_FASTEST_MS = 150;
/** After a wrong tap the cards lock for this long: taps inside it are ignored (so tapping at random is slow). */
export const COMMON_GROUND_LOCK_MS = 800;
/** The most taps a log keeps. */
export const COMMON_GROUND_TAP_MAX = 600;
export const COMMON_GROUND_LOG_PREFIX = "cg1:";

export interface CommonGroundPuzzleData {
  type: "commonground";
  commonGroundRev: number;
  /** Absent = Normal. */
  level?: CommonGroundLevel;
  timeLimitMs: number;
  order: number;
  /** Pairs for the Pairs part in full, stamped on the deal so a retune never changes a stored round. */
  fullAt: number;
  /** The dealt sequence: each card's symbol ids (0 … 90, the glyph library) in drawing order. Pair i is cards i, i + 1. */
  cards: number[][];
  /** The layout seed (each card's places, sizes and turns: commonGroundLayout). */
  look: number;
  /** commonGroundRev 2 (attentionPlay/commonGround.ts): what the round is drawn and graded on. */
  play?: CommonGroundPlayRules;
}

/* -------------------------------------------------------------------------- */
/*  The plane                                                                  */
/* -------------------------------------------------------------------------- */

interface Field {
  q: number;
  add: number[][];
  mul: number[][];
}

/** GF(q) for q = p^m: elements 0 … q − 1 as base-p digit vectors; multiplication mod an irreducible polynomial. */
function field(q: number): Field {
  const spec: Record<number, { p: number; m: number; poly: number[] }> = {
    5: { p: 5, m: 1, poly: [] },
    7: { p: 7, m: 1, poly: [] },
    // x³ = x + 1 (x³ + x + 1 is irreducible over GF(2)): coefficients of x⁰, x¹, x² for the reduction.
    8: { p: 2, m: 3, poly: [1, 1, 0] },
    // x² = −1 = 2 (x² + 1 is irreducible over GF(3)).
    9: { p: 3, m: 2, poly: [2, 0] },
    // Small orders for the check's exhaustive proofs.
    2: { p: 2, m: 1, poly: [] },
    3: { p: 3, m: 1, poly: [] },
    4: { p: 2, m: 2, poly: [1, 1] },
  };
  const s = spec[q];
  if (!s) throw new Error(`no field of order ${q}`);
  const { p, m, poly } = s;
  const digits = (v: number) => Array.from({ length: m }, (_, i) => Math.floor(v / p ** i) % p);
  const value = (d: readonly number[]) => d.reduce((acc, x, i) => acc + x * p ** i, 0);
  const add = Array.from({ length: q }, (_, a) => Array.from({ length: q }, (_, b) => value(digits(a).map((x, i) => (x + digits(b)[i]!) % p))));
  const mul = Array.from({ length: q }, (_, a) =>
    Array.from({ length: q }, (_, b) => {
      if (m === 1) return (a * b) % p;
      const da = digits(a);
      const db = digits(b);
      const prod = new Array<number>(2 * m - 1).fill(0);
      da.forEach((x, i) => db.forEach((y, j) => (prod[i + j] = (prod[i + j]! + x * y) % p)));
      // Reduce x^k for k ≥ m using x^m = poly.
      for (let k = prod.length - 1; k >= m; k--) {
        const c = prod[k]!;
        if (!c) continue;
        prod[k] = 0;
        poly.forEach((coef, i) => (prod[k - m + i] = (prod[k - m + i]! + c * coef) % p));
      }
      return value(prod.slice(0, m));
    }),
  );
  return { q, add, mul };
}

const PLANES = new Map<number, number[][]>();

/**
 * The projective plane of order q as cards: card j (a line) lists its q + 1 points (symbols 0 … q² + q), ascending.
 * Points and lines are the normalised triples (1, a, b), (0, 1, a), (0, 0, 1); a point lies on a line when their dot
 * product is 0 in GF(q).
 */
export function projectivePlane(q: number): number[][] {
  const cached = PLANES.get(q);
  if (cached) return cached;
  const f = field(q);
  const triples: [number, number, number][] = [];
  for (let a = 0; a < q; a++) for (let b = 0; b < q; b++) triples.push([1, a, b]);
  for (let a = 0; a < q; a++) triples.push([0, 1, a]);
  triples.push([0, 0, 1]);
  const dot = (u: readonly number[], v: readonly number[]) => f.add[f.add[f.mul[u[0]!]![v[0]!]!]![f.mul[u[1]!]![v[1]!]!]!]![f.mul[u[2]!]![v[2]!]!]!;
  const cards = triples.map((line) => triples.map((pt, i) => (dot(line, pt) === 0 ? i : -1)).filter((i) => i >= 0));
  PLANES.set(q, cards);
  return cards;
}

/** The symbols two cards share. */
export function sharedSymbols(a: readonly number[], b: readonly number[]): number[] {
  const set = new Set(a);
  return b.filter((s) => set.has(s));
}

/** The one symbol a pair shares, or −1 when it isn't exactly one. */
export function commonSymbol(a: readonly number[], b: readonly number[]): number {
  const s = sharedSymbols(a, b);
  return s.length === 1 ? s[0]! : -1;
}

/* -------------------------------------------------------------------------- */
/*  The deal                                                                   */
/* -------------------------------------------------------------------------- */

/** Glyphs in the library (commonGroundSymbols.ts): enough for order 9's 91 symbols. */
export const COMMON_GROUND_GLYPHS = 91;

export function commonGroundLevelOf(p: Pick<CommonGroundPuzzleData, "level">): CommonGroundLevel {
  return p.level ?? "normal";
}

/**
 * The room's deal from its seed: the level's plane, its symbols mapped to a seeded choice of glyphs, then seeded
 * shuffles of the whole deck back to back (each card's symbols in a seeded order), never one card twice running.
 * Pure, so the server deals it and the check rebuilds it; the phone gets it stored, never rebuilds it.
 */
export function dealCommonGround(seed: number, level: CommonGroundLevel = "normal"): CommonGroundPuzzleData {
  const rule = COMMON_GROUND_LEVEL_RULES[level];
  const rng = seededRng(saltSeed(seed, `commonground:${level}`));
  const plane = projectivePlane(rule.order);
  const glyphs = rng.shuffle(Array.from({ length: COMMON_GROUND_GLYPHS }, (_, i) => i)).slice(0, plane.length);
  const cards: number[][] = [];
  let last = -1;
  while (cards.length < COMMON_GROUND_SEQUENCE) {
    const order = rng.shuffle(plane.map((_, i) => i));
    // A shuffle starting with the card just shown swaps its first two, so no card follows itself.
    if (order[0] === last) [order[0], order[1]] = [order[1]!, order[0]!];
    for (const j of order) {
      if (cards.length >= COMMON_GROUND_SEQUENCE) break;
      cards.push(rng.shuffle(plane[j]!.map((s) => glyphs[s]!)));
      last = j;
    }
  }
  return {
    type: "commonground",
    commonGroundRev: COMMON_GROUND_REV,
    ...(level === "normal" ? {} : { level }),
    timeLimitMs: COMMON_GROUND_TIME_MS,
    order: rule.order,
    fullAt: rule.fullAt,
    cards,
    look: rng.int(0, 0x7fffffff),
  };
}

/* -------------------------------------------------------------------------- */
/*  The tap log                                                                */
/* -------------------------------------------------------------------------- */

export interface CommonGroundTap {
  /** The symbol tapped. */
  s: number;
  /** Round-clock ms. */
  t: number;
}

export function encodeCommonGroundTaps(taps: readonly CommonGroundTap[]): string {
  return COMMON_GROUND_LOG_PREFIX + taps.map((x) => `${Math.trunc(x.s)}@${Math.round(x.t)}`).join(",");
}

export interface CommonGroundDiag {
  received: number;
  /** Taps dropped: unreadable, before or after the round, past the cap. */
  dropped: number;
  /** Taps moved up to the tap before (out of order). */
  clamped: number;
  first: string | null;
}

const INT = /^\d+$/;

/** Reads a log, repairing it as tapLog.ts does (drops unreadable or out-of-round taps, clamps out-of-order ones). */
export function decodeCommonGroundTaps(answer: string, latestMs: number): { taps: CommonGroundTap[]; diag: CommonGroundDiag } {
  const diag: CommonGroundDiag = { received: 0, dropped: 0, clamped: 0, first: null };
  const issue = (r: string) => {
    if (!diag.first) diag.first = r;
  };
  const raw = typeof answer === "string" ? answer : "";
  if (!raw.startsWith(COMMON_GROUND_LOG_PREFIX)) {
    if (raw.length) {
      diag.received = 1;
      diag.dropped = 1;
      issue("not a tap log");
    }
    return { taps: [], diag };
  }
  const body = raw.slice(COMMON_GROUND_LOG_PREFIX.length);
  const items = body.length ? body.split(",") : [];
  diag.received = items.length;
  const taps: CommonGroundTap[] = [];
  let previous = 0;
  items.forEach((item, index) => {
    if (index >= COMMON_GROUND_TAP_MAX) {
      diag.dropped++;
      issue("beyond the tap cap");
      return;
    }
    const [sRaw = "", tRaw = ""] = item.split("@");
    if (!INT.test(sRaw) || !INT.test(tRaw)) {
      diag.dropped++;
      issue("unreadable tap");
      return;
    }
    let t = Number(tRaw);
    if (t > latestMs) {
      diag.dropped++;
      issue("tap after the round");
      return;
    }
    if (t < previous) {
      t = previous;
      diag.clamped++;
      issue("tap out of order");
    }
    previous = t;
    taps.push({ s: Number(sRaw), t });
  });
  return { taps, diag };
}

export type CommonGroundOutcome = "right" | "wrong" | "locked" | "fast" | "over";

export interface CommonGroundReplay {
  /** Pairs cleared (the index of the pair now on screen). */
  right: number;
  /** Wrong taps (a symbol that isn't the pair's common one, on screen or not). */
  wrong: number;
  /** Wrong taps naming a symbol on neither card (an honest phone never sends one). */
  offScreen: number;
  /** Taps ignored inside a wrong tap's lock, too fast after a pair appeared, or after the sequence ran out. */
  ignored: number;
  /** What each tap did, in log order. */
  outcomes: CommonGroundOutcome[];
  /** The round-clock ms each pair was cleared at. */
  clearedAt: number[];
  /** When the pair now on screen appeared. */
  shownAt: number;
  /** The lock's end (round-clock ms; 0 when none). */
  lockedUntil: number;
}

/**
 * Walks a log against the stored sequence. A tap on the pair's common symbol clears it (the next pair appears at that
 * moment); any other symbol is a wrong tap and locks the cards for COMMON_GROUND_LOCK_MS. Taps inside the lock, sooner
 * than COMMON_GROUND_FASTEST_MS after a pair appears, or after `upTo` are not counted. The phone walks the same log
 * for its feedback; the server's walk is the grade.
 */
export function replayCommonGround(
  puzzle: Pick<CommonGroundPuzzleData, "cards"> & Partial<CommonGroundPuzzleData>,
  taps: readonly CommonGroundTap[],
  upTo = Number.POSITIVE_INFINITY,
): CommonGroundReplay {
  const out: CommonGroundReplay = {
    right: 0,
    wrong: 0,
    offScreen: 0,
    ignored: 0,
    outcomes: [],
    clearedAt: [],
    shownAt: 0,
    lockedUntil: 0,
  };
  // commonGroundRev 2 ends at the goal: no tap after it counts, right or wrong.
  const last = commonGroundPlay(puzzle) ? puzzle.fullAt! : puzzle.cards.length - 1;
  for (const tap of taps) {
    if (tap.t > upTo) break;
    if (out.right >= last) {
      out.ignored++;
      out.outcomes.push("over");
      continue;
    }
    if (tap.t < out.lockedUntil) {
      out.ignored++;
      out.outcomes.push("locked");
      continue;
    }
    if (tap.t - out.shownAt < COMMON_GROUND_FASTEST_MS) {
      out.ignored++;
      out.outcomes.push("fast");
      continue;
    }
    const a = puzzle.cards[out.right]!;
    const b = puzzle.cards[out.right + 1]!;
    if (tap.s === commonSymbol(a, b)) {
      out.right++;
      out.clearedAt.push(tap.t);
      out.shownAt = tap.t;
      out.outcomes.push("right");
    } else {
      out.wrong++;
      if (!a.includes(tap.s) && !b.includes(tap.s)) out.offScreen++;
      out.lockedUntil = tap.t + COMMON_GROUND_LOCK_MS;
      out.outcomes.push("wrong");
    }
  }
  return out;
}

/* -------------------------------------------------------------------------- */
/*  Scoring                                                                    */
/* -------------------------------------------------------------------------- */

/** Pairs: up to this many, on a straight line to `fullAt` pairs. */
export const COMMON_GROUND_PAIRS_MAX = 180;
/** Clean: up to this many, by the same share, less COMMON_GROUND_CLEAN_PER a wrong tap (never below 0). */
export const COMMON_GROUND_CLEAN_MAX = 20;
export const COMMON_GROUND_CLEAN_PER = 5;

export interface CommonGroundScore {
  score: number;
  pairs: number;
  clean: number;
  /** Points off for wrong taps: each one a pair's worth (180 ÷ fullAt), so tapping at random never pays. */
  cost: number;
  right: number;
  wrong: number;
}

/**
 * An unfinished run (short of `fullAt` pairs) is held to the puzzle standard's unfinished cap: its parts are scaled by
 * 130 ÷ 200, so it never passes 130 and only the full count reaches 150 or more (Joe, 18 Dec 2026; never dealt, so no
 * stamp).
 */
export const COMMON_GROUND_UNFINISHED_MAX = 130;

/**
 * Pairs 180 (a straight line to `fullAt` pairs) + Clean 20 (the same share, less 5 a wrong tap) − a pair's worth for
 * every wrong tap, never below 0, at most 200. Tapping a card's symbols in turn makes (n − 1) ÷ 2 wrong taps a pair on
 * average (3.5 at Normal), each costing a whole pair, so guessing scores 0; a flawless run to `fullAt` pairs scores 200.
 * Short of the full count, all three parts are scaled to COMMON_GROUND_UNFINISHED_MAX (at most 130).
 */
export function scoreCommonGround(fullAt: number, right: number, wrong: number): CommonGroundScore {
  const full = Math.max(1, fullAt);
  const share = Math.min(1, Math.max(0, right) / full);
  const pairs = COMMON_GROUND_PAIRS_MAX * share;
  const clean = Math.max(0, COMMON_GROUND_CLEAN_MAX * share - COMMON_GROUND_CLEAN_PER * Math.max(0, wrong));
  const cost = (COMMON_GROUND_PAIRS_MAX / full) * Math.max(0, wrong);
  const k = right >= full ? 1 : COMMON_GROUND_UNFINISHED_MAX / 200;
  const cap = right >= full ? 200 : COMMON_GROUND_UNFINISHED_MAX;
  const score = Math.max(0, Math.min(cap, Math.round(k * (pairs + clean - cost))));
  return { score, pairs: Math.round(k * pairs), clean: Math.round(k * clean), cost: Math.round(k * cost), right, wrong };
}

/* -------------------------------------------------------------------------- */
/*  Layout (display only)                                                      */
/* -------------------------------------------------------------------------- */

export interface CommonGroundPlace {
  s: number;
  /** Centre on a card of radius 1 centred at 0, 0. */
  x: number;
  y: number;
  /** Diameter as a share of the card's diameter. */
  size: number;
  /** Degrees. */
  turn: number;
  /** Mirrored before it is turned (commonGroundRev 2). */
  flip?: true;
}

/**
 * Where each symbol of card `index` in the sequence sits: one in the middle and the rest on a ring, the ring turned,
 * each symbol sized and turned, all from the deal's `look` (the same on every phone). Display only.
 */
export function commonGroundLayout(puzzle: Pick<CommonGroundPuzzleData, "cards" | "look" | "level"> & Partial<CommonGroundPuzzleData>, index: number): CommonGroundPlace[] {
  const play = commonGroundPlay(puzzle);
  if (play) return commonGroundPlayLayout(puzzle, play, index);
  const card = puzzle.cards[index] ?? [];
  const rule = COMMON_GROUND_LEVEL_RULES[commonGroundLevelOf(puzzle)];
  const rng = seededRng(saltSeed(puzzle.look, `card:${index}`));
  const ring = card.length - 1;
  const start = rng.next() * 360;
  const radius = ring >= 8 ? 0.64 : 0.6;
  return card.map((s, i) => {
    const size = rule.symbolSize * (1 - rule.scaleSpread + 2 * rule.scaleSpread * rng.next());
    const turn = Math.round(rng.next() * 360);
    if (i === 0) return { s, x: 0, y: 0, size, turn };
    const a = ((start + ((i - 1) * 360) / ring) * Math.PI) / 180;
    return { s, x: radius * Math.cos(a), y: radius * Math.sin(a), size, turn };
  });
}

/** The fixed intro example: Normal's deal from seed 1 (the stage and intro draw its first pair). */
export const COMMON_GROUND_INTRO_SEED = 1;
