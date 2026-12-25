/**
 * Trio (Pattern), shared rules (Dec 2026, trioRev 1): phone and server read the same file, pure, integers only.
 *
 * Twelve cards lie on the table. Each card differs in SHAPE, COLOUR, NUMBER (of marks) and FILL, three values each. A
 * trio is three cards where, for each of the four, the three are all the same or all different. Find as many as you can
 * in 90 s. A trio taken from the table is replaced from the seeded deck (the same cards in the same order for everyone;
 * `trioClaim`), and a wrong claim locks the table for TRIO_LOCK_MS.
 *
 * Levels (Joe's round 3, 18 Dec 2026; Trio had never been dealt, so changed in place with no stamp): Easy shows three
 * differences (shape, colour, fill; one mark on every card), a deck of the 27 one-mark cards; Normal, Hard and Expert
 * use all four, the deck of 81; Expert lays nine cards on the table instead of twelve. A card keeps its four digits on
 * every level, so the trio rule is the same sum on every level (an Easy card's count digit is always "one").
 *
 * The answer is a claim log, "log1:a.b.c@t,…": the three table slots (0–11) and the round-clock ms of each claim. The
 * server replays it against the stored deal (`replayTrio`), so what each claim found, and when, is the server's.
 *
 * Every table dealt holds at least one trio. The first table is repaired until it does, and a replacement takes the
 * next two deck cards and then the first card after them that leaves the table with a trio (skipped cards keep their
 * place in the queue); the deal proves it (trio.server.ts `proveTrioDeal`: every claim sequence, as deep as the goal).
 */

import { roomFor } from "./longRound";

export const TRIO_REV = 1;
/**
 * trioRev 2 (22 Dec 2026, docs/gameplay/games/trio.md): a wrong claim costs only TRIO_LOCK_SHORT_MS of time, and taken
 * cards go to the back of the deck, so the table always holds a trio not yet taken (a taken trio never comes back whole).
 */
export const TRIO_REV_SHORT = 2;
/** TRIAL (Joe tunes): how long a wrong claim locks the table on trioRev 2. */
export const TRIO_LOCK_SHORT_MS = 1_000;
/** Cards on the table (Expert: TRIO_TABLE_EXPERT). */
export const TRIO_TABLE = 12;
export const TRIO_TABLE_EXPERT = 9;
/** The round's clock. */
export const TRIO_TIME_MS = 90_000;
/** A wrong claim locks the table for this long (claims inside it are ignored). */
export const TRIO_LOCK_MS = 3_000;
/** The most claims the server reads; the phone stops logging here. */
export const TRIO_LOG_MAX = 400;

/** Each difference has three values. */
export const TRIO_VALUES = 3;
/** The differences: shape, colour, number, fill. Easy shows three (the number is always one). */
export const TRIO_DIMS_NORMAL = 4;
export const TRIO_DIMS_EASY = 3;
/** Every card code is below this (four base-3 digits), on every level. */
export const TRIO_CODES = 81;

export type TrioLevel = "easy" | "hard" | "expert";

export interface TrioPuzzleData {
  type: "trio";
  /** 1: the first rules, born on the scoring standard. 2: a one-second lock and an endless deck (TRIO_REV_SHORT). */
  trioRev?: number;
  timeLimitMs?: number;
  /** "easy": three differences and a deck of 27; "hard" and "expert" (nine on the table); absent = Normal. */
  level?: TrioLevel;
  /** Trios to find for a finish (10; Easy 6), public: the HUD counts to it. */
  goal: number;
  /** The whole deck in dealing order: the first 12 are the table, the rest the replacements. Public: the phone draws them. */
  deck: number[];
}

export function isTrioPuzzle(puzzle: unknown): puzzle is TrioPuzzleData {
  const p = puzzle as Partial<TrioPuzzleData> | null | undefined;
  return !!p && p.type === "trio" && Array.isArray(p.deck) && typeof p.goal === "number";
}

/** The stored puzzle as a Trio deal, or null. (The guard above narrows a union that has no Trio yet to `never`; this reads cleanly.) */
export function trioDealOf(puzzle: unknown): TrioPuzzleData | null {
  return isTrioPuzzle(puzzle) ? (puzzle as TrioPuzzleData) : null;
}

export function trioTimeLimitMs(puzzle: Pick<TrioPuzzleData, "timeLimitMs">): number {
  return typeof puzzle.timeLimitMs === "number" && puzzle.timeLimitMs > 0 ? puzzle.timeLimitMs : TRIO_TIME_MS;
}

/** How many differences the puzzle shows (4, or 3 on Easy: every Easy card has one mark). */
export function trioDims(puzzle: Pick<TrioPuzzleData, "level">): number {
  return puzzle.level === "easy" ? TRIO_DIMS_EASY : TRIO_DIMS_NORMAL;
}

/** Cards on the table for the level: twelve, nine on Expert. */
export function trioTableSize(puzzle: Pick<TrioPuzzleData, "level">): number {
  return puzzle.level === "expert" ? TRIO_TABLE_EXPERT : TRIO_TABLE;
}

/** The deal's cards: every code on the full game; on Easy the 27 with one mark (the number digit 0). */
export function trioDeckCards(level: TrioLevel | undefined): number[] {
  return Array.from({ length: TRIO_CODES }, (_, i) => i).filter((c) => level !== "easy" || Math.floor(c / 9) % 3 === 0);
}

/** Cards in the full deck for `dims` differences (81, or 27). */
export function trioDeckSize(dims: number): number {
  return TRIO_VALUES ** dims;
}

/** A card is its four values as base-3 digits: shape + 3 × colour + 9 × number + 27 × fill. */
export function trioValues(card: number): [number, number, number, number] {
  return [card % 3, Math.floor(card / 3) % 3, Math.floor(card / 9) % 3, Math.floor(card / 27) % 3];
}
export const TRIO_SHAPE = 0;
export const TRIO_COLOUR = 1;
export const TRIO_NUMBER = 2;
export const TRIO_FILL = 3;

export function trioShortRules(puzzle: Pick<TrioPuzzleData, "trioRev">): boolean {
  return (puzzle.trioRev ?? 1) >= TRIO_REV_SHORT;
}

/** How long a wrong claim locks this deal's table. */
export function trioLockMs(puzzle: Pick<TrioPuzzleData, "trioRev">): number {
  return trioShortRules(puzzle) ? TRIO_LOCK_SHORT_MS : TRIO_LOCK_MS;
}

/** The features three cards fail on (two alike and one not), as TRIO_SHAPE, TRIO_COLOUR, TRIO_NUMBER or TRIO_FILL. */
export function trioFailedFeatures(cards: readonly number[]): number[] {
  const v = cards.map(trioValues);
  return [TRIO_SHAPE, TRIO_COLOUR, TRIO_NUMBER, TRIO_FILL].filter((f) => new Set(v.map((x) => x[f as 0])).size === 2);
}
export const TRIO_FEATURE_NAMES = ["shape", "colour", "count", "fill"] as const;

/** True when the three cards are a trio: for every difference, all the same or all different (the digits add to 0 mod 3). */
export function isTrio(a: number, b: number, c: number, _dims: number = TRIO_DIMS_NORMAL): boolean {
  // Every card carries four digits on every level (an Easy card's number digit is always 0), so the sum runs over four.
  const dims = TRIO_DIMS_NORMAL;
  if (a === b || b === c || a === c) return false;
  let pa = a;
  let pb = b;
  let pc = c;
  for (let d = 0; d < dims; d++) {
    if ((pa + pb + pc) % 3 !== 0) return false;
    pa = Math.floor(pa / 3);
    pb = Math.floor(pb / 3);
    pc = Math.floor(pc / 3);
  }
  return true;
}

/** The one card that makes a trio with `a` and `b`. */
export function trioThird(a: number, b: number, _dims: number = TRIO_DIMS_NORMAL): number {
  const dims = TRIO_DIMS_NORMAL;
  let out = 0;
  let pa = a;
  let pb = b;
  let mul = 1;
  for (let d = 0; d < dims; d++) {
    out += mul * ((6 - ((pa % 3) + (pb % 3))) % 3);
    pa = Math.floor(pa / 3);
    pb = Math.floor(pb / 3);
    mul *= 3;
  }
  return out;
}

/** Every trio on a table, as slot triples in ascending order (empty slots are skipped). */
export function findTrios(table: readonly (number | null)[], dims: number = TRIO_DIMS_NORMAL): [number, number, number][] {
  const slotOf = new Map<number, number>();
  table.forEach((card, s) => {
    if (card !== null && card !== undefined) slotOf.set(card, s);
  });
  const out: [number, number, number][] = [];
  for (let i = 0; i < table.length; i++) {
    const a = table[i];
    if (a === null || a === undefined) continue;
    for (let j = i + 1; j < table.length; j++) {
      const b = table[j];
      if (b === null || b === undefined) continue;
      const k = slotOf.get(trioThird(a, b, dims));
      if (k !== undefined && k > j) out.push([i, j, k]);
    }
  }
  return out;
}

export function hasTrio(table: readonly (number | null)[], dims: number = TRIO_DIMS_NORMAL): boolean {
  const present = new Uint8Array(TRIO_CODES);
  for (const c of table) if (c !== null && c !== undefined) present[c] = 1;
  for (let i = 0; i < table.length; i++) {
    const a = table[i];
    if (a === null || a === undefined) continue;
    for (let j = i + 1; j < table.length; j++) {
      const b = table[j];
      if (b === null || b === undefined) continue;
      // The third of two different cards is a third card, so a present one is a trio.
      if (present[trioThird(a, b, dims)] === 1) return true;
    }
  }
  return false;
}

export interface TrioState {
  /** The twelve slots; null once the deck can't fill one. */
  table: (number | null)[];
  /** The cards still to come, in dealing order (a skipped card stays in its place). */
  queue: number[];
  /** trioRev 2: the trios taken so far (sorted card triples); their cards are at the back of the queue. */
  taken?: readonly (readonly number[])[];
}

/** The first table: the deck's first twelve, repaired from the last slot back until it holds a trio. */
export function trioStart(puzzle: Pick<TrioPuzzleData, "deck" | "level" | "trioRev">): TrioState {
  const dims = trioDims(puzzle);
  const size = trioTableSize(puzzle);
  const table = puzzle.deck.slice(0, size) as (number | null)[];
  const queue = puzzle.deck.slice(size);
  let slot = size - 1;
  for (let guard = 0; guard < 400 && !hasTrio(table, dims) && queue.length > 0; guard++) {
    // The card on this slot goes to the back of the queue; the queue's front takes its place.
    queue.push(table[slot] as number);
    table[slot] = queue.shift()!;
    slot = slot === 0 ? size - 1 : slot - 1;
  }
  return trioShortRules(puzzle) ? { table, queue, taken: [] } : { table, queue };
}

/**
 * trioRev 2's refill: the taken cards join the back of the queue, then each empty slot takes the first queue card that
 * would not put a taken trio back together, the last one also leaving a trio on the table. Every card not on the table is
 * in the queue, so the third card of any two is always there to be found.
 */
function refillShort(state: TrioState, slots: readonly number[], dims: number): TrioState {
  const table = [...state.table];
  const cards = slots.map((s) => state.table[s]!);
  const taken = [...state.taken!, [...cards].sort((x, y) => x - y)];
  const queue = [...state.queue, ...cards];
  for (const s of slots) table[s] = null;
  slots.forEach((slot, i) => {
    const on = table.filter((c): c is number => c !== null);
    const whole = (card: number) => taken.some((t) => t.includes(card) && t.every((c) => c === card || on.includes(c)));
    const last = i === slots.length - 1 && !hasTrio(table, dims);
    const makes = (card: number) => on.some((x, a) => on.some((y, b) => b > a && trioThird(x, y, dims) === card));
    let at = queue.findIndex((card) => !whole(card) && (!last || makes(card)));
    if (at < 0) at = 0;
    table[slot] = queue.splice(at, 1)[0]!;
  });
  return { table, queue, taken };
}

/**
 * Claims slots `slots` (any order). Returns the new state when the three cards are a trio, otherwise null. The three
 * taken slots are refilled in ascending slot order from the queue: the next two cards, then the first card after them
 * that leaves the table with a trio (the next card if none does). With fewer than three cards left, the slots the queue
 * can't fill stay empty.
 */
export function trioClaim(state: TrioState, slots: readonly number[], dims: number = TRIO_DIMS_NORMAL): TrioState | null {
  if (slots.length !== 3) return null;
  const [a, b, c] = [...slots].sort((x, y) => x - y) as [number, number, number];
  if (!(a >= 0 && c < state.table.length && a < b && b < c)) return null;
  const ca = state.table[a];
  const cb = state.table[b];
  const cc = state.table[c];
  if (ca === null || cb === null || cc === null || ca === undefined || cb === undefined || cc === undefined) return null;
  if (!isTrio(ca, cb, cc, dims)) return null;
  if (state.taken) return refillShort(state, [a, b, c], dims);
  const table = [...state.table];
  const queue = [...state.queue];
  const taken = [a, b, c];
  if (queue.length >= 3) {
    table[a] = queue.shift()!;
    table[b] = queue.shift()!;
    table[c] = null;
    // The third card: the first in the queue that leaves the table with a trio. That is the queue's front when the
    // eleven cards already hold one, else the first queue card that is the third of two of them.
    let pick = 0;
    if (!hasTrio(table, dims)) {
      const thirds = new Uint8Array(TRIO_CODES);
      for (let i = 0; i < table.length; i++) {
        const x = table[i];
        if (x === null || x === undefined) continue;
        for (let j = i + 1; j < table.length; j++) {
          const y = table[j];
          if (y !== null && y !== undefined) thirds[trioThird(x, y, dims)] = 1;
        }
      }
      const at = queue.findIndex((card) => thirds[card] === 1);
      if (at >= 0) pick = at;
    }
    table[c] = queue.splice(pick, 1)[0]!;
  } else {
    for (const s of taken) table[s] = queue.length ? queue.shift()! : null;
  }
  return { table, queue };
}

/** A claim as logged: three table slots and the round-clock ms. */
export interface TrioClaim {
  slots: [number, number, number];
  t: number;
}

export function encodeTrioClaims(claims: readonly TrioClaim[]): string {
  return "log1:" + claims.map((c) => `${c.slots.join(".")}@${Math.round(c.t)}`).join(",");
}

const INT = /^-?\d+$/;

export interface TrioLogDiag {
  received: number;
  clamped: number;
  dropped: number;
  first: string | null;
}

/**
 * Reads a claim log the way tapLog.ts reads a tap log: claims out of order are moved up to the one before, claims before
 * the round, after `latestMs` (the round's end, or the server's receipt plus the network allowance), beyond the cap or
 * unreadable are dropped; each repair is counted.
 */
export function decodeTrioClaims(answer: string, latestMs: number): { claims: TrioClaim[]; diag: TrioLogDiag } {
  const diag: TrioLogDiag = { received: 0, clamped: 0, dropped: 0, first: null };
  const issue = (reason: string) => {
    if (!diag.first) diag.first = reason;
  };
  const raw = typeof answer === "string" ? answer : "";
  if (!raw.startsWith("log1:")) {
    if (raw.length > 0) {
      diag.received = 1;
      diag.dropped = 1;
      issue("not a claim log");
    }
    return { claims: [], diag };
  }
  const body = raw.slice(5);
  const items = body.length ? body.split(",") : [];
  diag.received = items.length;
  const claims: TrioClaim[] = [];
  let previous = 0;
  items.forEach((item, index) => {
    if (index >= roomFor(TRIO_LOG_MAX)) {
      diag.dropped += 1;
      issue("beyond the claim cap");
      return;
    }
    const [slotPart = "", tPart = ""] = item.split("@");
    const nums = slotPart.split(".");
    if (nums.length !== 3 || !nums.every((n) => INT.test(n)) || !INT.test(tPart)) {
      diag.dropped += 1;
      issue("unreadable claim");
      return;
    }
    let t = Number(tPart);
    if (t < 0) {
      diag.dropped += 1;
      issue("claim before the round");
      return;
    }
    if (t > latestMs) {
      diag.dropped += 1;
      issue("claim after the round");
      return;
    }
    if (t < previous) {
      t = previous;
      diag.clamped += 1;
      issue("claim out of order");
    }
    previous = t;
    claims.push({ slots: nums.map(Number) as [number, number, number], t });
  });
  return { claims, diag };
}

export type TrioOutcome = "found" | "wrong" | "locked";

export interface TrioReplay {
  /** Each trio found: the claim's round-clock ms, the three slots and the three cards. */
  found: { t: number; slots: [number, number, number]; cards: [number, number, number] }[];
  /** The round-clock ms of each wrong claim. */
  wrongAt: number[];
  /** What each claim did, in log order. */
  outcomes: TrioOutcome[];
  /** The table and queue after the last claim read. */
  state: TrioState;
  /** The round-clock ms the table unlocks (0 when it never locked). */
  lockedUntil: number;
  /** Each wrong claim's failed features (trioFailedFeatures), in order. */
  failed: number[][];
}

/** Walks a claim log against the deal. `upTo` stops the walk early (the phone's live feedback). */
export function replayTrio(puzzle: Pick<TrioPuzzleData, "deck" | "level" | "trioRev">, claims: readonly TrioClaim[], upTo = Number.POSITIVE_INFINITY): TrioReplay {
  const dims = trioDims(puzzle);
  let state = trioStart(puzzle);
  const found: TrioReplay["found"] = [];
  const wrongAt: number[] = [];
  const outcomes: TrioOutcome[] = [];
  const failed: number[][] = [];
  const lockMs = trioLockMs(puzzle);
  let lockedUntil = 0;
  for (const claim of claims) {
    if (claim.t > upTo) break;
    if (claim.t < lockedUntil) {
      outcomes.push("locked");
      continue;
    }
    const next = trioClaim(state, claim.slots, dims);
    if (!next) {
      wrongAt.push(claim.t);
      outcomes.push("wrong");
      failed.push(trioFailedFeatures(claim.slots.map((s) => state.table[s]).filter((c): c is number => typeof c === "number")));
      lockedUntil = claim.t + lockMs;
      continue;
    }
    const sorted = [...claim.slots].sort((x, y) => x - y) as [number, number, number];
    found.push({ t: claim.t, slots: sorted, cards: sorted.map((s) => state.table[s]!) as [number, number, number] });
    outcomes.push("found");
    state = next;
  }
  return { found, wrongAt, outcomes, state, lockedUntil, failed };
}

/** The feature most wrong claims failed on (the first of equals), or null with no wrong claim. */
export function trioTopFailed(failed: readonly (readonly number[])[]): number | null {
  const n = [0, 0, 0, 0];
  for (const f of failed.flat()) n[f]!++;
  const most = Math.max(...n);
  return most > 0 ? n.indexOf(most) : null;
}
