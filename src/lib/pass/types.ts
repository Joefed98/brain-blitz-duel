/**
 * What the pass server functions answer (wave 2, session D2; docs/economy/pass.md). Shared by the phone and the server.
 */
import type { PassTrack } from "./rewards";
import type { WeeklyTier } from "./weekly";

/**
 * "withdrawn": the level's item is withdrawn (13 Nov 2026, docs/cosmetics-review): a gap shown as being redrawn, not
 * claimable, until Joe restores the item (then it is claimable as usual).
 */
export type CellState = "claimed" | "claimable" | "locked" | "withdrawn";

export interface PassCell {
  track: PassTrack;
  level: number;
  /** coins | ticket | freeze | title | item */
  kind: string;
  title: string;
  detail: string;
  /** An item's rarity (lower case), or null. */
  rarity: string | null;
  itemId: string | null;
  /** The item's kind (card-art, frame, name-colour… : how its picture is drawn), or null. */
  itemKind: string | null;
  state: CellState;
  /** Premium cells for a player without the premium track. */
  needsPremium: boolean;
}

export interface PassWeekly {
  id: string;
  tier: WeeklyTier;
  text: string;
  joules: number;
  done: number;
  need: number;
  completed: boolean;
}

/** Which season a call is about (left out by an older phone: the one it is shown). */
export interface PassSeasonRef {
  id: string;
  epoch: number;
}

export interface PassOtherSeason extends PassSeasonRef {
  name: string;
  claimable: number;
  claimBy: string | null;
}

export interface PassView {
  open: true;
  season: {
    id: string;
    /** This account's start in the season: sent back with a claim, so it is the season on the screen that is claimed. */
    epoch: number;
    name: string;
    test: boolean;
    endsAt: string | null;
    daysLeft: number | null;
    ended: boolean;
    /** The last moment its rewards can be claimed (null: no end set). */
    claimBy: string | null;
  };
  /** Other seasons still open for claiming that have something to claim, newest first. */
  others: PassOtherSeason[];
  joules: number;
  level: number;
  /** Joules into the current level, and its size. */
  into: number;
  of: number;
  premium: { source: "test" | "purchase" | "plus" } | null;
  /** May use a test purchase (testers only). */
  tester: boolean;
  levels: { level: number; free: PassCell | null; premium: PassCell | null }[];
  claimable: number;
  weekly: { weekStart: string; challenges: PassWeekly[] } | null;
  /** A level reached that the in-app notice hasn't shown yet (null: none). */
  levelNotice: number | null;
}

export type PassClosedReason = "guest" | "not_tester" | "no_season" | "busy" | "error";
export interface PassClosed {
  open: false;
  reason: PassClosedReason;
}

export type PassRefusal = "not_open" | "season_closed" | "not_reached" | "needs_premium" | "no_reward" | "withdrawn" | "not_tester" | "already" | "busy" | "error";
export type PassActionResult = { ok: true; view: PassView } | { ok: false; reason: PassRefusal; message: string };

export const PASS_MESSAGES: Record<PassRefusal, string> = {
  not_open: "The pass isn’t open right now.",
  season_closed: "That season’s rewards have closed.",
  not_reached: "Reach that level first.",
  needs_premium: "That reward is on the premium track.",
  no_reward: "There’s no reward there.",
  withdrawn: "That reward is being redrawn. It’ll be back.",
  not_tester: "Test purchases are for testers only.",
  already: "You already have the premium track.",
  busy: "That’s a lot of taps. Give it a minute.",
  error: "Something went wrong. Try again.",
};
