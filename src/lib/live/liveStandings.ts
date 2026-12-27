/**
 * The live standings a finished player sees while the others play (stage 3 PR 5, 4 Dec 2026; LiveStandings.tsx). Pure rules:
 * which players are finished (`submitted_round`, the column the "finished" pings read), each still-playing player's live
 * score where the race feed has one (liveSeats.ts), and the order. Display only.
 *
 * What a row shows:
 *  - you: your own stored score (your answer is stored; you may always read your own row), with a tick;
 *  - another player who has finished: a tick and "Finished" (their stored score opens at the round's reveal, the server's
 *    rule, so it is not shown here);
 *  - another player still playing: their live score, marked LIVE, in an arcade round whose stage sends one; "Hidden till the
 *    end" in a rated or tournament game's final 20 %; otherwise "Playing". The final round shows no rival's live score.
 * Order: the finished first (you, then the others by seat), then the players still playing by live score, highest first.
 */
import type { LiveSeats } from "./liveSeats";

export interface LiveStandingPlayer {
  player_slot: number;
  display_name: string | null;
  status: string;
  submitted_round?: number | null;
  /** The character they play as (a catalogue item id; Follow draws it). */
  character_id?: string | null;
}

export type LiveRowState = "you" | "finished" | "playing";

export interface LiveRow {
  slot: number;
  name: string;
  state: LiveRowState;
  /** Your own stored score (state "you"), or a still-playing player's live score; null otherwise. */
  score: number | null;
  /** The score is a live one (marked LIVE). */
  live: boolean;
  /** A still-playing player's score is hidden till the end (the hidden final 20 %). */
  hidden: boolean;
}

export function liveStandingRows({
  players,
  round,
  mySlot,
  myScore,
  seats,
}: {
  players: readonly LiveStandingPlayer[];
  round: number;
  mySlot: number;
  myScore: number | null;
  seats: LiveSeats | null;
}): LiveRow[] {
  const heard = new Map((seats?.readings ?? []).map((r) => [Number(r.key), r]));
  const rows: LiveRow[] = players
    .filter((p) => p.status !== "left")
    .map((p): LiveRow => {
      const name = p.display_name?.trim() || "Player";
      if (p.player_slot === mySlot) return { slot: p.player_slot, name, state: "you", score: myScore, live: false, hidden: false };
      if (p.submitted_round === round) return { slot: p.player_slot, name, state: "finished", score: null, live: false, hidden: false };
      const sc = heard.get(p.player_slot)?.sc;
      if (seats?.hidden) return { slot: p.player_slot, name, state: "playing", score: null, live: false, hidden: true };
      return { slot: p.player_slot, name, state: "playing", score: sc ?? null, live: sc !== undefined, hidden: false };
    });
  const rank = (r: LiveRow) => (r.state === "you" ? 0 : r.state === "finished" ? 1 : 2);
  return rows.sort((a, b) => rank(a) - rank(b) || (a.state === "playing" ? (b.score ?? -1) - (a.score ?? -1) : 0) || a.slot - b.slot);
}

/** The names of the players still playing (every one in the room not finished, you excluded). */
export function stillPlayingNames(players: readonly LiveStandingPlayer[], round: number, mySlot: number): string[] {
  return players
    .filter((p) => p.player_slot !== mySlot && p.status !== "left" && p.submitted_round !== round)
    .sort((a, b) => a.player_slot - b.player_slot)
    .map((p) => p.display_name?.trim() || "Player");
}

/** The chat composer's line while others still play: "Sam, Kit and Jo will see these when they finish." */
export function heldChatLine(names: readonly string[]): string | null {
  if (names.length === 0) return null;
  const who =
    names.length === 1
      ? names[0]!
      : names.length <= 3
        ? `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`
        : `${names.slice(0, 2).join(", ")} and ${names.length - 2} others`;
  return `${who} will see these when they finish.`;
}

/** "Round closes in 0:24" from the time left on the round's clock. */
export function closesInText(msLeft: number): string {
  const s = Math.max(0, Math.ceil(msLeft / 1000));
  return `Round closes in ${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

/** This player's answer for the live round is stored and they are still in the room: they watch the round (the live standings, chat open). */
export function roundFinishedWatching(status: string | undefined, phase: string, answered: boolean, myStatus: string | undefined): boolean {
  return status === "in_progress" && phase === "puzzle" && answered && myStatus !== "left";
}

/** A player still playing the live round has chat held: no dot, toast or sound until they finish (the messages wait for them). */
export function roundChatHeld(status: string | undefined, phase: string, answered: boolean): boolean {
  return status === "in_progress" && phase === "puzzle" && !answered;
}
