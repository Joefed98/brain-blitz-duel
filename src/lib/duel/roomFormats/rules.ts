/**
 * The room formats' rules (stage 9 PR 1): pure functions of stored facts and the room seed, so the server can decide
 * every outcome once and every phone can show the same. Nothing here is called by a room yet: the flows (PRs 2–5)
 * call these, and room-formats-check pins them.
 *
 * Every random choice draws from its own salted stream of the room seed (never the deal's streams, roomDeal.ts),
 * so adding a format can never change a room's other rounds.
 */
import { matchAhead, type LiveVerdict } from "../roundRank";
import { seededRng } from "../selection";
import type { PuzzleType } from "../types";
import { DRAFT_POOL, UNDERDOG_OPTIONS } from "./format";

/** Salts, one stream each (and apart from roomDeal.ts's SHARE / ORDER / GAME salts). */
export const SALT = {
  deal: 0x51a9_e009,
  vetoTie: 0x2b7e_1516,
  underdogTie: 0x28ae_d2a6,
  underdogFill: 0x0ab7_f158,
  knockoutTie: 0x09cf_4f3c,
  draftFirst: 0x76c3_d1a7,
  draftFill: 0x3c6e_f372,
  draftDecider: 0x1f83_d9ab,
  mystery: 0x5be0_cd19,
  mysteryDecoys: 0x6a09_e667,
  mysteryWheel: 0x243f_6a88,
  draftPickTie: 0x85a3_08d3,
} as const;

/** A seeded shuffle of a copy (Fisher–Yates on its own stream). */
function seededOrder<T>(items: readonly T[], seed: number, salt: number): T[] {
  const rng = seededRng((seed ^ salt) >>> 0);
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
}

/* ───────────────────────────── Veto ───────────────────────────── */

export interface VetoResult {
  /** Votes per shown game (0 for none), in the shown order. */
  counts: number[];
  /** The games that drop out, in the shown order. */
  dropped: PuzzleType[];
  /** The games that stay, in the shown (dealt) order: the room's rounds before the final. */
  kept: PuzzleType[];
  /** True when the seed settled a tie at the cut (the reveal's wheel shows it). */
  tieAtCut: boolean;
  /**
   * A tie at the cut (Joe, 4 Dec 2026, question 2): the tied games, in the shown order, and the ones the wheel keeps,
   * in the order it lands on them (one spin each, usually one). Seeded from the room, the same for everyone. Null
   * with no tie at the cut.
   */
  tie: { games: PuzzleType[]; stays: PuzzleType[] } | null;
}

/**
 * The veto's outcome. `votes` holds one entry per player (a game, or null for no vote); a vote for a game that was
 * not shown is ignored. The `drops` most-vetoed games go; a tie at the cut is settled by a seeded wheel holding the
 * tied games, the game it lands on staying in (open question 2 as Joe changed it, 4 Dec 2026).
 */
export function vetoOutcome(
  shown: readonly PuzzleType[],
  votes: readonly (PuzzleType | null)[],
  drops: number,
  seed: number,
): VetoResult {
  const counts = shown.map((t) => votes.filter((v) => v === t).length);
  const n = Math.max(0, Math.min(drops, shown.length - 1));
  const tieOrder = seededOrder(shown.map((_, i) => i), seed, SALT.vetoTie);
  const rank = (i: number) => tieOrder.indexOf(i);
  const order = shown.map((_, i) => i).sort((a, b) => counts[b]! - counts[a]! || rank(a) - rank(b));
  const out = new Set(order.slice(0, n));
  const cutCount = n > 0 ? counts[order[n - 1]!]! : -1;
  const tieAtCut = n > 0 && n < shown.length && counts[order[n]!] === cutCount;
  const tied = tieAtCut ? shown.map((_, i) => i).filter((i) => counts[i] === cutCount) : [];
  // The wheel lands on the tied games that stay in the seeded order's sequence (those ranked after the cut).
  const stays = order.filter((i) => tied.includes(i) && !out.has(i));
  return {
    counts,
    dropped: shown.filter((_, i) => out.has(i)),
    kept: shown.filter((_, i) => !out.has(i)),
    tieAtCut,
    tie: tieAtCut ? { games: tied.map((i) => shown[i]!), stays: stays.map((i) => shown[i]!) } : null,
  };
}

/* ─────────────────────────── Underdog ─────────────────────────── */

export interface StandingRow {
  /** The player's seat (slot). */
  slot: number;
  /** Their place in the standings (1 = first; shared places allowed), from ranking.ts. */
  place: number;
  /** Their score in the latest round. */
  lastRound: number;
}

/**
 * Who chooses the final round: last place; among players sharing it, the lower latest-round score, then the seed
 * (open question 5). Null for an empty room.
 */
export function underdogOf(rows: readonly StandingRow[], seed: number): number | null {
  if (!rows.length) return null;
  const worst = Math.max(...rows.map((r) => r.place));
  const last = rows.filter((r) => r.place === worst);
  const low = Math.min(...last.map((r) => r.lastRound));
  const tied = last.filter((r) => r.lastRound === low).map((r) => r.slot).sort((a, b) => a - b);
  return seededOrder(tied, seed, SALT.underdogTie)[0]!;
}

/** The game the wheel chooses when the underdog runs out of time (open question 6). */
export function underdogFallback(options: readonly PuzzleType[], seed: number): PuzzleType {
  return seededOrder(options.slice(0, UNDERDOG_OPTIONS), seed, SALT.underdogFill)[0]!;
}

/** The underdog's choice as the server takes it: one of the options, else the seeded fallback. */
export function underdogChoice(options: readonly PuzzleType[], chosen: unknown, seed: number): PuzzleType {
  return typeof chosen === "string" && options.includes(chosen as PuzzleType)
    ? (chosen as PuzzleType)
    : underdogFallback(options, seed);
}

/* ─────────────────────────── Knockout ─────────────────────────── */

/** The rounds a knockout room plays: the host's rounds, never more than players − 1 (one out at least each round). */
export function knockoutRounds(players: number, rounds: number): number {
  return Math.max(1, Math.min(rounds, players - 1));
}

/**
 * How many go out this round: spread so one player is left after the last round, front-loaded (open question 9).
 * `left` counts players still in, `roundsLeft` this round and the ones after it. 16 over 9 rounds: 2, 2, 2, 2, 2,
 * 2, 1, 1, 1.
 */
export function knockoutDrops(left: number, roundsLeft: number): number {
  if (left <= 1 || roundsLeft <= 0) return 0;
  return Math.min(left - 1, Math.ceil((left - 1) / roundsLeft));
}

/** The whole plan for a room at its start: the drops round by round. */
export function knockoutPlan(players: number, rounds: number): number[] {
  const total = knockoutRounds(players, rounds);
  const out: number[] = [];
  let left = players;
  for (let r = 0; r < total; r++) {
    const d = knockoutDrops(left, total - r);
    out.push(d);
    left -= d;
  }
  return out;
}

export interface KnockoutRow {
  slot: number;
  /** This round's stored score (0 for no answer). */
  score: number;
  /** Time used this round in ms (the round's clock when timed out). */
  timeMs: number;
  /** A live round: how their own match ended (roundRank.ts). */
  match?: LiveVerdict | null;
}

/**
 * Who goes out this round: the `drops` lowest scores; on the line, a live match's loser goes before its winner, then more
 * time used goes first, then the seed (open question 10). Returns slots, lowest first.
 */
export function knockoutOut(rows: readonly KnockoutRow[], drops: number, seed: number, round: number): number[] {
  const tie = seededOrder([...rows].map((r) => r.slot).sort((a, b) => a - b), seed ^ Math.imul(round, 0x9e37_79b9), SALT.knockoutTie);
  const order = [...rows].sort((a, b) => a.score - b.score || matchAhead(a.match, b.match) || b.timeMs - a.timeMs || tie.indexOf(a.slot) - tie.indexOf(b.slot));
  return order.slice(0, Math.max(0, Math.min(drops, rows.length - 1))).map((r) => r.slot);
}

/* ───────────────────────────── Draft ──────────────────────────── */

export type DraftAction = "ban" | "pick";
export interface DraftStep {
  action: DraftAction;
  /** 0 = the player who goes first, 1 = the other. */
  by: 0 | 1;
}
/** Ban, ban, pick, pick, each in turn; then the wheel shows the decider from the two left. */
export const DRAFT_STEPS: readonly DraftStep[] = [
  { action: "ban", by: 0 },
  { action: "ban", by: 1 },
  { action: "pick", by: 0 },
  { action: "pick", by: 1 },
];

/** Which of the two seats goes first (the lower slot is seat 0 of `slots`). */
export function draftFirst(slots: readonly [number, number], seed: number): number {
  return seededOrder([...slots].sort((a, b) => a - b), seed, SALT.draftFirst)[0]!;
}

export interface DraftState {
  pool: PuzzleType[];
  banned: PuzzleType[];
  picked: PuzzleType[];
}

/** The games still open in the draft. */
export function draftOpen(state: DraftState): PuzzleType[] {
  return state.pool.filter((t) => !state.banned.includes(t) && !state.picked.includes(t));
}

/**
 * One step: the player's choice if it is open, else (a missed turn, open question 12) a seeded one from the open
 * games. Returns the next state.
 */
export function draftApply(state: DraftState, choice: unknown, seed: number): DraftState {
  const step = DRAFT_STEPS[state.banned.length + state.picked.length];
  if (!step) return state;
  const open = draftOpen(state);
  const index = state.banned.length + state.picked.length;
  const game =
    typeof choice === "string" && open.includes(choice as PuzzleType)
      ? (choice as PuzzleType)
      : seededOrder(open, seed ^ Math.imul(index + 1, 0x85eb_ca6b), SALT.draftFill)[0]!;
  return step.action === "ban"
    ? { ...state, banned: [...state.banned, game] }
    : { ...state, picked: [...state.picked, game] };
}

/** The match's games once the draft is done: the two picks, then the decider the wheel shows. */
export function draftGames(state: DraftState, seed: number): PuzzleType[] | null {
  if (state.picked.length < 2 || state.pool.length < DRAFT_POOL) return null;
  const left = draftOpen(state);
  const decider = seededOrder(left, seed, SALT.draftDecider)[0];
  return decider ? [state.picked[0]!, state.picked[1]!, decider] : null;
}

/* ───────────────── Draft, three or more players ───────────────── */

/**
 * Everybody's bans, counted (groupDraft.ts): the veto's own rule (vetoOutcome: most votes go, a tie at the cut settled by
 * the room's seed), except that a game nobody banned never goes. So three players who ban three games lose those three,
 * and a room where only one game was banned loses one.
 */
export function groupBans(shown: readonly PuzzleType[], votes: readonly (PuzzleType | null)[], bans: number, seed: number): VetoResult {
  const named = shown.filter((t) => votes.includes(t)).length;
  return vetoOutcome(shown, votes, Math.min(bans, named), seed);
}

/** One drafted round: its game and the seats that picked it (none: the room's draw filled it). */
export interface DraftedRound {
  game: PuzzleType;
  by: number[];
}

/**
 * The rounds everybody's picks make: the most-picked of the open games fill them, a tie settled by the room's seed, and the
 * seed fills any round nobody picked a game for. Played from the fewest picks to the most, so the room's favourite is last.
 */
export function groupLineup(open: readonly PuzzleType[], picks: readonly { slot: number; game: PuzzleType }[], rounds: number, seed: number): DraftedRound[] {
  const tie = seededOrder(open, seed, SALT.draftPickTie);
  const by = (t: PuzzleType) => picks.filter((p) => p.game === t).map((p) => p.slot).sort((a, b) => a - b);
  return tie
    .map((game) => ({ game, by: by(game) }))
    .map((r, i) => ({ r, i }))
    .sort((a, b) => b.r.by.length - a.r.by.length || a.i - b.i)
    .slice(0, Math.max(0, rounds))
    .reverse()
    .map((x) => x.r);
}

/* ─────────────────────────── Mystery ──────────────────────────── */

/**
 * The Mystery round (1-based): never the first or the last (open question 7). Rooms of under three rounds have none.
 */
export function mysteryRound(rounds: number, seed: number): number | null {
  if (rounds < 3) return null;
  const middle = Array.from({ length: rounds - 2 }, (_, i) => i + 2);
  return seededOrder(middle, seed, SALT.mystery)[0]!;
}

/**
 * The Mystery round's wheel: its game and two decoys (games of the room's picks that no round of the room plays, when
 * there are two such; else any other of the picks), in a seeded order. Display only: the round's game was dealt with
 * the room; the wheel only reveals it.
 */
export function mysteryWheel(
  game: PuzzleType,
  picksTypes: readonly PuzzleType[],
  roundTypes: readonly string[],
  seed: number,
): PuzzleType[] {
  const unplayed = picksTypes.filter((t) => t !== game && !roundTypes.includes(t));
  const pool = unplayed.length >= 2 ? unplayed : picksTypes.filter((t) => t !== game);
  const decoys = seededOrder([...new Set(pool)], seed, SALT.mysteryDecoys).slice(0, 2);
  return seededOrder([game, ...decoys], seed, SALT.mysteryWheel);
}

/* ──────────────────────────── Wheel ───────────────────────────── */

/**
 * The Mystery wheel's segments: the options repeated round the wheel (at least six segments), so it reads as a
 * wheel even with two or three games. Display only.
 */
export function wheelSegments<T>(options: readonly T[]): T[] {
  if (!options.length) return [];
  const per = Math.max(1, Math.ceil(6 / options.length));
  return Array.from({ length: options.length * per }, (_, i) => options[i % options.length]!);
}

/**
 * Where the wheel stops, in degrees of clockwise turn from rest, so segment `index` (of `count`, segment 0 centred
 * under the pointer at rest) lands under the pointer after `turns` full turns. Display only: the server has already
 * decided the game; this only aims the reveal.
 */
export function wheelStopDegrees(index: number, count: number, turns = 4): number {
  if (count <= 0) return 0;
  const segment = 360 / count;
  const i = ((index % count) + count) % count;
  return turns * 360 + ((360 - i * segment) % 360);
}
