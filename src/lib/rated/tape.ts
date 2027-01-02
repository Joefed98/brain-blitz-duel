/** The tale of the tape (docs/rated/tape.md): what it compares and how each line reads. Pure, for the phone and the server. */
import type { RankView } from "./tierDisplay";

export type TapeMark = "win" | "loss" | "draw";

export interface TapeSide {
  /** The season's counted ranked matches; null where the player's figures aren't shown. */
  record: { wins: number; losses: number; draws: number } | null;
  best: { type: string; score: number } | null;
  /** Newest last, as the marks are drawn: at most five. */
  last: TapeMark[];
}
export interface Tape {
  /** The season both records are of, or null. */
  season: string | null;
  me: TapeSide;
  them: TapeSide;
  /** Our live meetings, newest last, and the whole count; null against a recorded run. */
  met: { wins: number; losses: number; latest: TapeMark[] } | null;
}

/** Head-to-head marks on one line. */
export const TAPE_MET_SHOWN = 7;

/** Wins and losses; draws only where there are any. */
export const recordText = (r: TapeSide["record"]): string => (r && r.wins + r.losses + r.draws > 0 ? `${r.wins}–${r.losses}${r.draws ? `–${r.draws}` : ""}` : "–");
export const winRate = (r: TapeSide["record"]): number | null => {
  const played = r ? r.wins + r.losses + r.draws : 0;
  return r && played > 0 ? Math.round((r.wins / played) * 100) : null;
};

/** Which side a line favours: the better figure is drawn bright and the other dimmed; level, or one missing, neither is. */
export function better(mine: number | null, theirs: number | null): "me" | "them" | null {
  return mine === null || theirs === null || mine === theirs ? null : mine > theirs ? "me" : "them";
}

/** The Joulz Rating as a line compares it. */
export const ratingOf = (rank: RankView | null): number | null => (rank ? Math.round(rank.rating) : null);
