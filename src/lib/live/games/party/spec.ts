/** What a whole-room game gives the shared screens (docs/live/versus/room.md): its rules, one drawn table, where faces go on it, and its words. */
import type { PuzzleType } from "@/lib/duel/types";
import type { CrowdGame } from "../../crowd/game";
import type { PartyState, PartyTuning } from "./party";

export type Size = { width: number; height: number };

/** A moment of a match, as a table draws it. */
export interface PartyLook<C> {
  /** This player's own doings to this very moment; everybody else's as far as they are known. */
  now: PartyState<C>;
  /** The match's clock for `now`, in ticks with their fraction. */
  time: number;
  /** The seat this phone plays; -1 for a screen that only watches. */
  me: number;
  /** Not begun. */
  waiting: boolean;
  over: boolean;
  /** No movement but the game's own (Reduce Motion, Battery saver). */
  still: boolean;
  as: "player" | "replay" | "tv";
}
/** Somebody's face on the table, on what they took. */
export interface PartySpot {
  key: string;
  seats: readonly number[];
  x: number;
  y: number;
  size: number;
  /** What it brought, while it is news. Null: a small face that stays. */
  points: number | null;
}
export interface PartyTable<C> {
  see(look: PartyLook<C>, at: number): void;
  /** In CSS px. */
  draw(ctx: CanvasRenderingContext2D, size: Size): void;
  /** A tap on it, in CSS px: what it sends, if anything. */
  tap(x: number, y: number, size: Size): readonly [k: number, payload: readonly number[]] | null;
  /** The place was moved: nothing that follows is news. */
  forget(): void;
}
export interface PartySpec<C> {
  type: PuzzleType;
  game: CrowdGame<PartyState<C>> & { tuning: PartyTuning };
  table(sounds: boolean): PartyTable<C>;
  /** Where faces are at a moment, for a table of this size. */
  spots(s: PartyState<C>, time: number, size: Size): PartySpot[];
  /** What to do, in the line under the strip until this player has taken or tried something. */
  hint: string;
  /** "card", "cards". */
  noun: readonly [string, string];
  /** The table's widest shape on a computer, width over height. */
  widest: number;
  /** The picture before a round. */
  still: { state(): PartyState<C>; caption: string };
}
/** How long a take is news, ticks. */
export const NEWS_TICKS = 66;
export const ORDINALS = ["1st", "2nd", "3rd"];
export const placeWord = (n: number): string => ORDINALS[n - 1] ?? `${n}th`;
export const TIMES_WORD: Readonly<Record<number, string>> = { 2: "Double points", 3: "Triple points" };
