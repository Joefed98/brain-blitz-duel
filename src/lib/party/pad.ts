/**
 * What a party game puts on a player's phone (signed 27 Dec 2026: docs/design/mockups-dec-2026/party-games, tv-round). The phone is
 * a controller and the player looks at the TV: so one short headline, one stick and one button at the most, and everything a thumb
 * has to find is large and always in the same place. A game says only this; the screen itself is every game's
 * (components/party/PartyPad.tsx). Read from the settled match alone, never a guess. Pure.
 */
import type { PartyState } from "@/lib/live/games/party/kit";
import type { Bid } from "@/lib/live/games/party/bluff";
import type { OwnSecret } from "@/lib/live/match/secrets";

export interface PadRead {
  /** Under the name: one fact about this player. */
  status: string;
  /** What to do now. */
  head: string;
  sub?: string;
  /** Under the headline, full or part full. */
  bar?: number;
  stick?: string;
  /** In place of the stick: pull back from the middle and let go (`pull`), or slide a shield along its arc (`slide`). Both are sent as the stick. */
  pull?: string;
  slide?: string;
  /**
   * In place of the stick: one of a few things in a row, chosen with a tap and changed as often as they like while `open`. The
   * phone keeps the choice to itself and sends it only while `send`, so a secret is in no screen's hands until it is out.
   */
  choose?: {
    of: number;
    /** What the match has for this player, from 0; -1 nothing yet. */
    now: number;
    open: boolean;
    send: boolean;
    /** The time left, 1 down to 0. */
    left: number;
  };
  button?: {
    label: string;
    /** How much of its wait is over, 1 when it can be pressed. */
    ready?: number;
    /** Held to fill, in this many ms: the phone fills the ring itself, at once. */
    charge?: number;
    /** The big button's sign, in a game played with it alone. */
    sign?: "up" | "stop" | "go" | "turn" | "fire";
    /** In the danger colour. */
    danger?: boolean;
  };
  /** Dice only this phone shows, 1 to 6 (a one is the bolt); and the number being counted, which lights those that do. */
  dice?: readonly number[];
  face?: number;
  /** A bid to make or a lie to call: a count and a number, begun at `start`. A new `key` is a new turn. */
  bid?: { key: number; last: Bid | null; start: Bid; dice: number; open: boolean; raise: boolean };
  /** Which side to back: 1 true, 2 a lie, 0 not yet. */
  sides?: { key: number; now: number };
  /** The time left to answer either, 1 down to 0. */
  left?: number;
  /** A lives row, as so many of so many. */
  lives?: readonly [left: number, of: number];
  /** Which of that row are lit, a bit each, when it matters which. */
  lit?: number;
  /** "Find me" is put away: nobody may be pointed out on the TV. */
  unseen?: boolean;
  /** The whole phone glows hot: it is on you now. */
  alarm?: boolean;
  /** Nothing to do for now: the pad is dimmed. */
  rest?: boolean;
  /** Whatever this player should feel: when it goes up, a small knock; when `hit` does, a hard one. */
  knock?: number;
  hit?: number;
  /** Public points earned in this go, for the phone flash only. */
  score?: number;
}
/** What a pad may also need: this phone's own secrets, and what the others are called. */
export interface PadMore {
  own: readonly OwnSecret[];
  name(seat: number): string;
}
export type PadOf<S extends PartyState = PartyState> = (
  state: S,
  seat: number,
  more?: PadMore,
) => PadRead;

/** What every game says while the players find themselves, and to one who has come too late for now. */
export const WATCH: PadRead = {
  status: "Watching",
  head: "You’re in next time",
  sub: "Watch the TV",
  rest: true,
};
/** "1st", "2nd"… */
export const nth = (n: number): string =>
  `${n}${n % 100 > 10 && n % 100 < 14 ? "th" : (["th", "st", "nd", "rd"][n % 10] ?? "th")}`;
export const secondsLeft = (ticks: number): string => `${Math.max(0, Math.ceil(ticks / 60))} s`;
