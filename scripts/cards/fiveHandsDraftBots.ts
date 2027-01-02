/**
 * Five Hands fiveHandsRev 5's players (22 Dec 2026), scripts only: a search that sees the whole deck (the proof lines),
 * and people-like players that see the grid, the pair and the next pair alone (the decks' levels and the checks).
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { recordInput, type ArcadeInputEvent } from "../../src/lib/arcade/engine";
import { encodeFiveHandsRun, replayFiveHandsRun } from "../../src/lib/duel/cards";
import { FH_CHECKPOINT_INTERVAL, FH_INPUT_PICK, FH_ROWS, FH_TURNS, fhCheckpoint, fhPicking, type FhState } from "../../src/lib/arcade/cards/fiveHands";
import { FH_INPUT_DRAFT, FH_REV_DRAFT, FH_SQUARES, fiveHandsDraftGame, fhBestColumnOf, fhDraftApply, fhDraftInit, fhPair, fhSquareGain, fhStartSquare, type FhDraftLevel } from "../../src/lib/arcade/cards/fiveHandsDraft";

/** A turn: which card of the pair (0 or 1) and its square. */
export type FhDraftLine = [card: number, square: number][];
export interface FhDraftRun {
  line: FhDraftLine;
  column: number;
  /** The five rows' hands plus the column's, before the cap. */
  total: number;
  rows: number;
}

/** The proof lines of the dealt decks (scripts/fivehands-draft-decks.ts writes them). */
let proofs: Record<FhDraftLevel, { seed: number; line: FhDraftLine }[]> | null = null;
export function fhDraftProofs(level: FhDraftLevel): { seed: number; line: FhDraftLine }[] {
  proofs ??= JSON.parse(readFileSync(join(import.meta.dir, "../fixtures/fivehands-draft-decks.json"), "utf8")) as Record<FhDraftLevel, { seed: number; line: FhDraftLine }[]>;
  return proofs[level];
}

/** Plays a line (and names its best column) as the phone records it, `gap` ticks an input, and encodes the run. */
export function fhDraftEncode(seed: number, level: FhDraftLevel, line: FhDraftLine, gap = 24, claim?: number, rev: number = FH_REV_DRAFT): string {
  const game = fiveHandsDraftGame(level, rev);
  let s = game.init(seed);
  const events: ArcadeInputEvent[] = [];
  const checkpoints: ReturnType<typeof fhCheckpoint>[] = [];
  let k = 0;
  while (!game.isOver(s) && s.tick < game.runTicks) {
    const t = s.tick + 1;
    let input: ArcadeInputEvent | null = null;
    if (k <= line.length && t >= gap * (k + 1)) {
      const turn = line[k];
      if (turn) input = { t, k: FH_INPUT_DRAFT, a: turn[0], b: turn[1], c: 0, d: 0 };
      else if (fhPicking(s)) input = { t, k: FH_INPUT_PICK, a: fhBestColumnOf(s).column, b: 0, c: 0, d: 0 };
      k++;
    }
    s = game.step(s, input ? recordInput(events, input, game.inputRanges) : null);
    if (s.tick % FH_CHECKPOINT_INTERVAL === 0) checkpoints.push(fhCheckpoint(s));
  }
  return encodeFiveHandsRun({ seed, claimedScore: claim ?? game.score(s), events, endTick: s.tick, checkpoints });
}

/** Deck `k` of a level's proof line through the server's replay. */
export function fhDraftProofRun(level: FhDraftLevel, k: number, rev: number = FH_REV_DRAFT) {
  const { seed, line } = fhDraftProofs(level)[k]!;
  return replayFiveHandsRun(seed, fhDraftEncode(seed, level, line, 24, undefined, rev), rev, level);
}

export function fhRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 0x1_0000_0000;
  };
}

/** A five-card hand's points on fiveHandsRev 5's table, fast. */
function points(a: number, b: number, c: number, d: number, e: number): number {
  const r = [a % 13, b % 13, c % 13, d % 13, e % 13];
  const s = (a / 13) | 0;
  const flush = ((b / 13) | 0) === s && ((c / 13) | 0) === s && ((d / 13) | 0) === s && ((e / 13) | 0) === s;
  let mask = 0;
  let same = 0;
  for (let i = 0; i < 5; i++) {
    mask |= 1 << r[i]!;
    for (let j = 0; j < i; j++) if (r[i] === r[j]) same++;
  }
  if (same === 0) {
    const straight = mask === 0b1111000000001 || mask >> (31 - Math.clz32(mask & -mask)) === 31;
    return straight && flush ? 50 : flush ? 35 : straight ? 30 : 0;
  }
  return same === 6 ? 45 : same === 4 ? 40 : same === 3 ? 25 : same === 2 ? 20 : 15;
}

function gridTotal(g: Int32Array): number {
  let t = 0;
  let col = 0;
  for (let k = 0; k < 5; k++) {
    t += points(g[k * 5]!, g[k * 5 + 1]!, g[k * 5 + 2]!, g[k * 5 + 3]!, g[k * 5 + 4]!);
    col = Math.max(col, points(g[k]!, g[k + 5]!, g[k + 10]!, g[k + 15]!, g[k + 20]!));
  }
  return t + col;
}

/** Anneals the whole deck's best grid until it holds `target` hand points: the proof line, or null. */
export function fhDraftSolve(deck: readonly number[], seed: number, target: number, steps = 250_000, tries = 6): FhDraftLine | null {
  const rnd = fhRng(seed ^ 0x51ed270b);
  const start = new Set(Array.from({ length: FH_ROWS }, (_, i) => fhStartSquare(i)));
  const open = Array.from({ length: FH_SQUARES }, (_, i) => i).filter((i) => !start.has(i));
  for (let t = 0; t < tries; t++) {
    const g = new Int32Array(FH_SQUARES);
    /** Which turn fills each open square, and which of its two cards. */
    const turn = new Int32Array(FH_SQUARES).fill(-1);
    const side = new Int32Array(FH_SQUARES);
    for (let i = 0; i < FH_ROWS; i++) g[fhStartSquare(i)] = deck[i]!;
    open.forEach((sq, k) => (turn[sq] = k));
    const put = (sq: number) => (g[sq] = deck[FH_ROWS + 2 * turn[sq]! + side[sq]!]!);
    open.forEach(put);
    let cur = gridTotal(g);
    for (let i = 0; i < steps; i++) {
      const heat = 12 * (1 - i / steps) + 0.6;
      const a = open[(rnd() * open.length) | 0]!;
      const flip = rnd() < 0.4;
      const b = flip ? a : open[(rnd() * open.length) | 0]!;
      const turnA = turn[a]!;
      const sideA = side[a]!;
      const turnB = turn[b]!;
      const sideB = side[b]!;
      if (flip) side[a] = 1 - sideA;
      else {
        turn[a] = turnB;
        side[a] = sideB;
        turn[b] = turnA;
        side[b] = rnd() < 0.3 ? 1 - sideA : sideA;
      }
      put(a);
      put(b);
      const v = gridTotal(g);
      if (v >= cur || rnd() < Math.exp((v - cur) / heat)) {
        cur = v;
        if (cur >= target) {
          const line: FhDraftLine = new Array(FH_TURNS);
          for (const sq of open) line[turn[sq]!] = [side[sq]!, sq];
          return line;
        }
      } else {
        turn[b] = turnB;
        side[b] = sideB;
        turn[a] = turnA;
        side[a] = sideA;
        put(a);
        put(b);
      }
    }
  }
  return null;
}

/** What a player does: `slip` the share of turns played at random, `ahead` whether the next pair is read too. */
export interface FhDraftPlayer {
  slip: number;
  ahead: boolean;
  /** Reads the column as well as the row. */
  columns: boolean;
}
export const FH_DRAFT_PLAYERS = {
  random: { slip: 1, ahead: false, columns: false },
  weak: { slip: 0.25, ahead: false, columns: false },
  average: { slip: 0.08, ahead: false, columns: true },
  good: { slip: 0, ahead: false, columns: true },
  great: { slip: 0, ahead: true, columns: true },
} as const satisfies Record<string, FhDraftPlayer>;
export type FhDraftPlayerName = keyof typeof FH_DRAFT_PLAYERS;

/** The best move for the turn, reading only what is in sight. */
export function fhDraftMove(s: FhState, p: FhDraftPlayer): [number, number] {
  const grid = s.grid!;
  const pair = fhPair(s.deck, s.turn)!;
  const next = p.ahead ? fhPair(s.deck, s.turn + 1) : null;
  const moves: { card: number; sq: number; v: number }[] = [];
  for (let card = 0; card < 2; card++) for (let sq = 0; sq < FH_SQUARES; sq++) if (grid[sq]! < 0) moves.push({ card, sq, v: fhSquareGain(grid, pair[card]!, sq, p.columns) });
  moves.sort((a, b) => b.v - a.v || a.card - b.card || a.sq - b.sq);
  if (!next) return [moves[0]!.card, moves[0]!.sq];
  let best = moves[0]!;
  let bestV = -Infinity;
  for (const m of moves.slice(0, 12)) {
    const g = grid.slice();
    g[m.sq] = pair[m.card]!;
    let after = 0;
    for (const c of next) for (let sq = 0; sq < FH_SQUARES; sq++) if (g[sq]! < 0) after = Math.max(after, fhSquareGain(g, c, sq, p.columns));
    if (m.v + after > bestV) {
      bestV = m.v + after;
      best = m;
    }
  }
  return [best.card, best.sq];
}

export function fhDraftPlay(seed: number, level: FhDraftLevel, p: FhDraftPlayer, playerSeed = 1): FhDraftRun {
  const rnd = fhRng(seed ^ Math.imul(playerSeed, 0x9e3779b1));
  let s = fhDraftInit(seed, level);
  const line: FhDraftLine = [];
  while (s.turn < FH_TURNS) {
    let move: [number, number];
    if (rnd() < p.slip) {
      const open = s.grid!.map((c, i) => (c < 0 ? i : -1)).filter((i) => i >= 0);
      move = [rnd() < 0.5 ? 0 : 1, open[(rnd() * open.length) | 0]!];
    } else move = fhDraftMove(s, p);
    s = fhDraftApply(s, move[0], move[1])!;
    line.push(move);
  }
  if (!fhPicking(s)) throw new Error("the grid should be full");
  const col = fhBestColumnOf(s);
  const rows = s.rows.reduce((a, r) => a + points(r[0]!, r[1]!, r[2]!, r[3]!, r[4]!), 0);
  return { line, column: col.column, rows, total: rows + col.points };
}
