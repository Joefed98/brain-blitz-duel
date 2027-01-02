/**
 * What a live game must provide, and nothing else about it is known to the framework (docs/live/server-plan.md section 2.1
 * and "How to add a game"). One sim, two seats: the server runs the only copy that counts, and every phone runs the same
 * code to draw ahead of it. Three shapes fit this one contract:
 *
 *  - two players on one field in real time (Rally, Puck Rush): write the contract directly;
 *  - two players on separate boards who send effects to each other (Blockzone): `boardsGame` (boards.ts);
 *  - turn-taking on one table (Cue Ball, Curl Champ): `turnsGame` (turns.ts).
 *
 * The rules are the arcade engine's (src/lib/arcade/engine.ts): 60 ticks a second, integers only, randomness seeded and
 * carried in the state, `step` pure. The one difference is that a tick takes an input per seat instead of one.
 * Pure: no React, no Supabase, no Cloudflare.
 */
import type { ArcadeInputEvent, InputRange } from "@/lib/arcade/engine";
import type { Level } from "@/lib/levels/levels";
import type { Opening, SecretRules } from "../match/secrets";
import { liveNoResult, type LiveRules } from "../match/rules";

/** How this match is set up, fixed by the server when the round is dealt and the same for both players. */
export interface FieldSetup {
  level: Level;
  /** A decider: level at the end plays on until the next point (the game's own rule for it). */
  decider: boolean;
  /**
   * There whenever the round belongs to a ranked or knockout match, in every round and whatever the room's score; never in
   * a friendly room. A game reads it only if its rules treat those matches differently (Blockzone does: Joe, 24 Dec 2026).
   */
  mustWin?: true;
  /** The rules for how it ends (../match/rules.ts); left out for a match dealt before them. */
  rules?: LiveRules;
}
export const FIELD_SETUP: FieldSetup = { level: "normal", decider: false };

/** How the game itself stands. Seats are 0-based here; 1-based in tickets and stored rows. */
export interface FieldStanding {
  /** Each seat's points under the game's own win condition (goals, points, frames, or the score so far). They may go down, as a foul's do. */
  points: number[];
  /** The seat ahead, or null when level. */
  winner: number | null;
}

/** What a finished match comes to. */
export interface FieldResult extends FieldStanding {
  /** The tick the match ended on. */
  endTick: number;
  /** The seats that had left when it ended (they forfeit); empty for a match played out. */
  left: number[];
}

export interface FieldGame<S extends { tick: number }> {
  /** The live game's id in tickets. Lower case letters and digits. */
  id: string;
  /** The rules' version stamp. */
  rev: number;
  seats: number;
  /** It plays the same at every level, and its rounds are dealt as Normal (round.ts `dealtLive`), so no room names a level the match ignores. */
  oneLevel?: true;
  /** The longest a match can run, a decider's extra time included. */
  runTicks: number;
  /**
   * How far behind real time the server settles a tick. An input this late still counts on the tick it was made. Rally's
   * is short, because both players act on one ball; separate boards and turns can afford a long one.
   */
  delayTicks: number;
  /**
   * What becomes of an input later than that. "latest": only a position matters, so the newest takes the next open tick.
   * "queue": every press matters, so each takes the next open tick in turn.
   */
  late: "latest" | "queue";
  /** How often a phone speaks when its player does nothing, ms (an input under "queue" goes at once). */
  sendMs: number;
  /** The ranges a phone's input may take, as an arcade game declares them. */
  inputRanges: readonly InputRange[];
  init: (seed: number, setup: FieldSetup) => S;
  /** One tick. `inputs[seat]` is that seat's input on this tick, or null. `opened`: only in a game with `secrets`, what they said opens on it. */
  step: (state: S, inputs: readonly (ArcadeInputEvent | null)[], opened?: Opening | null) => S;
  isOver: (state: S) => boolean;
  /** Points are what players notice: each change is stored before anybody hears of it, so it is never undone. */
  standing: (state: S) => FieldStanding;
  /** What a seat scored, a whole number from 0 to 200. The match's winner is then given the higher of the two (round.ts `liveScores`). */
  score: (result: FieldResult, seat: number) => number;
  /** Every number that decides play, for the checksum two sims compare. */
  sums: (state: S) => number[];
  /**
   * Whether an input about to be played on `state` still counts, given the tick its player made it on: a turn's shot never
   * lands in a later turn, and nobody is heard out of turn. One that doesn't is dropped before the sim and the record see
   * it. Left out: every input counts.
   */
  counts?: (state: S, seat: number, input: ArcadeInputEvent, made: number) => boolean;
  /** The seat nobody can catch any more in a match still going on, or null (../match/rules.ts). Left out: it is won only when it is over. */
  won?: (state: S) => number | null;
  /** While true, neither player may learn what the other has done (an opener both play at once): the server keeps it. */
  sealed?: (state: S) => boolean;
  /** What one player knows and the other must not (../match/secrets.ts). Never together with `sealed`. Left out: there is nothing of the kind. */
  secrets?: SecretRules<S>;
}

/** Any live game, its state opaque to the framework and the wire. */
export type AnyFieldGame = FieldGame<{ tick: number }>;

/**
 * The match's result. The game decides it, except when somebody left: one player gone forfeits to the other whatever the
 * points, and both gone leaves it as it stood. Whether that is then the round's result: `fieldNoResult`.
 */
export function fieldResult<S extends { tick: number }>(game: FieldGame<S>, state: S, left: readonly number[]): FieldResult {
  const { points, winner } = game.standing(state);
  const stayed = left.length === 1 && game.seats === 2 ? 1 - left[0]! : winner;
  return { points, winner: stayed, endTick: state.tick, left: [...left] };
}

/** Why a finished match has no result, or null (../match/rules.ts). `noShow`: the seats that never came. */
export function fieldNoResult<S extends { tick: number }>(game: FieldGame<S>, { rules }: FieldSetup, ranked: boolean, state: S, { winner, left }: FieldResult, logs: readonly (readonly unknown[])[], noShow: readonly number[]): string | null {
  const won = game.isOver(state) || (game.won?.(state) ?? null) !== null;
  return liveNoResult({ rules, ranked, allGone: left.length === game.seats, won, winnersPlayed: winner === null ? [] : [logs[winner]!.length > 0], rivalsCame: !noShow.length });
}

/** FNV-1a over 32-bit integers: the same on every device. */
export function fieldChecksum(values: readonly number[]): number {
  let h = 0x811c9dc5;
  for (const value of values) {
    const v = value | 0;
    for (let shift = 0; shift < 32; shift += 8) {
      h ^= (v >>> shift) & 0xff;
      h = Math.imul(h, 0x01000193);
    }
  }
  return h >>> 0;
}
