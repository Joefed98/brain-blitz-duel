/**
 * What a live game for two gives the shared screens (docs/live/versus/README.md): its rules, one drawn table and its words. The
 * screens round it are the live games' kit (../kit); this layer feeds them, so that a new game is a sim, a table and a spec.
 * Every state here is this player's own view: their seat first, their end at the bottom (`turn`).
 */
import type { PuzzleType } from "@/lib/duel/types";
import type { FieldGame } from "../../field/game";
import type { HudWord } from "../kit/hud";

/** Something worth a word, a mark on the chart or a stop in the replay. */
export interface VersusMoment {
  tick: number;
  mine: boolean;
  /** What the replay calls it: "You claimed 8%". */
  text: string;
  /** Said over the table as it happens. */
  word?: HudWord;
  /** A stop for the replay's two arrows, and a dot on the chart. */
  stop: boolean;
}

/** A moment of a match, as a table draws it. */
export interface Look<S> {
  /** This player's own doings to this very moment, the rival's guessed on. */
  now: S;
  /** The last moment the rival's doings are known to: draw the rival from here. */
  known: S;
  /** What the server has settled: nothing in it will be taken back. */
  sure: S;
  /** The match's clock for `now` and for `known`, in ticks with their fraction. */
  time: number;
  knownTime: number;
  points: readonly [number, number];
  /** Not begun: the other player isn't in yet. */
  waiting: boolean;
  over: boolean;
  /** The rival's line is down. */
  away: boolean;
  /** No movement but the game's own (Reduce Motion, Battery saver). */
  still: boolean;
  /** Who looks: a player, a replay (it may stand still or jump), or the room's TV, which has no "you". */
  as: "player" | "replay" | "tv";
}
/** An input from this player's own view. */
export type VersusInput = readonly [k: number, payload: readonly number[]];
export type FingerKind = "down" | "move" | "up" | "cancel";

/** One game's table, kept for as long as it is on screen. Its own memory (flashes, a card held) is display only. */
export interface VersusTable<S> {
  /** Takes in a new look: what is fresh, what to sound. `at`: ms. */
  see(look: Look<S>, at: number): void;
  /** In CSS px. */
  draw(ctx: CanvasRenderingContext2D, size: { width: number; height: number }): void;
  /** The place was moved: nothing that follows is news. */
  forget(): void;
  /** A finger on it, in CSS px. What it sends, if anything. */
  finger?(kind: FingerKind, x: number, y: number, size: { width: number; height: number }, at: number): VersusInput | null;
  /** A key of a computer's keyboard: what it sends; true when it was the game's but sends nothing. */
  key?(kind: "down" | "up", key: string): VersusInput | boolean;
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
  /** A score as a whole number to show, and what follows it ("%"). */
  shown(points: number): number;
  unit?: string;
  turn(s: S): S;
  /** False where both see the same table from the same side: the replay has no other end to turn to. */
  turns?: boolean;
  /** An input from the other end, if that differs. */
  turnInput?(k: number, payload: readonly number[]): readonly number[];
  /** `rival`: their name. `sounds`: false for a picture. */
  table(rival: string, sounds: boolean): VersusTable<S>;
  /** The table's widest shape on a computer, width over height. */
  widest: number;
  /** What happened between two states, from this player's view. */
  moments(was: S, now: S, rival: string): VersusMoment[];
  /** One line on how it was won, without "you" when `me` is a name. Forfeits are said for every game alike. */
  why(match: VersusMatch<S>, rival: string, me: string | null): string;
  /** Said when one of them is a step from winning. */
  nearly(points: readonly [number, number]): "me" | "them" | null;
  /** What extra time asks for: "Next claim wins". */
  extra: string;
  /** At most four lines under the chart. */
  stats(match: VersusMatch<S>): { label: string; mine: string; theirs: string }[];
  scoreNote: string;
  /** The TV turns the table on its side: the first seat's end to the left. */
  tvSideways?: boolean;
  /** The picture before a round: a moment of a real match, from the first seat's end. */
  still: { state(): S; caption: string; width: number; height: number; shownW: number };
}
export const sayScore = <S extends { tick: number }>(spec: VersusSpec<S>, points: number): string => `${spec.shown(points)}${spec.unit ?? ""}`;
