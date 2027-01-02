/**
 * What a live game for two gives the shared screens (docs/live/versus/README.md): the match, its result and its replay are one
 * set of screens, and a game adds its rules, its board and its words. Every state here is this player's own view of it: their
 * seat first, their end at the bottom (`turn`).
 */
import type { ComponentType } from "react";
import type { PuzzleType } from "@/lib/duel/types";
import type { FieldGame } from "../../field/game";
import type { LivePerson } from "../../match/people";

export type Tone = "you" | "them" | "plain";
export interface VersusWord {
  tone: Tone;
  text: string;
  small?: string;
  icon?: "offline";
}

/** Something worth a word, a mark on the timeline or a stop in the replay. */
export interface VersusMoment {
  tick: number;
  mine: boolean;
  /** What the replay calls it: "You claimed 8%". */
  text: string;
  /** Said over the board as it happens. */
  word?: VersusWord;
  /** A stop for the replay's two arrows, and a dot on the timeline. */
  stop: boolean;
}

/** A moment of a match, as a board draws it. */
export interface Look<S> {
  /** This player's own doings to this very moment, the rival's guessed on. */
  now: S;
  /** The last moment the rival's doings are known to: draw the rival from here. */
  known: S;
  /** The match's clock for each, in ticks with their fraction. */
  time: number;
  knownTime: number;
  points: readonly [number, number];
  /** Not begun: the other player isn't in yet. */
  waiting: boolean;
  /** Ended. */
  over: boolean;
  /** The rival's line is down. */
  away: boolean;
  /** No movement but the game's own (Reduce Motion, Battery saver). */
  still: boolean;
  /** A replay: it may stand still or jump, and says both names itself. */
  replay: boolean;
}
/** The newest look, and a call for every new one. */
export interface Feed<S> {
  look: Look<S> | null;
  on(listen: (look: Look<S>) => void): () => void;
}
export interface BoardProps<S> {
  feed: Feed<S>;
  me: LivePerson;
  rival: LivePerson;
  /** Sends this player's input, from their own view. Absent in a replay. */
  send?: ((k: number, payload: readonly number[]) => void) | undefined;
  label: string;
  /** Moves each time a replay jumps, so nothing is taken for news. */
  jump: number;
}

/** A stored match, read back. */
export interface VersusMatch<S> {
  states: S[];
  moments: VersusMoment[];
  /** Both scores each time either changed. */
  course: { tick: number; points: readonly [number, number] }[];
  end: number;
  final: readonly [number, number];
  won: boolean | null;
  scores: readonly [number, number];
  left: "me" | "them" | "both" | null;
}

export interface VersusSpec<S extends { tick: number }> {
  type: PuzzleType;
  game: FieldGame<S>;
  /** The match's own length, seconds, and the points that win it at once. */
  seconds: number;
  target: number;
  /** A score as the header and the result say it. */
  say(points: number): string;
  /** The state from the other end. */
  turn(s: S): S;
  /** An input from the other end, if that differs. */
  turnInput?(k: number, payload: readonly number[]): readonly number[];
  Board: ComponentType<BoardProps<S>>;
  /** What happened between two states, from this player's view. */
  moments(was: S, now: S, rival: string): VersusMoment[];
  /** One line on how it was won. Forfeits are said for every game alike. */
  why(match: VersusMatch<S>, rival: string): string;
  /** Said when one of them is a step from winning. */
  nearly(points: readonly [number, number]): "me" | "them" | null;
  /** What extra time asks for: "Next claim wins". */
  extra: string;
  /** At most three lines under the timeline, this player's and the rival's. */
  stats(match: VersusMatch<S>): { label: string; mine: string; theirs: string }[];
  /** How the round's score was worked out. */
  scoreNote: string;
}
