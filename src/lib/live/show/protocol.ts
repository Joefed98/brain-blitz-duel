/**
 * What a room's TV and phones say on the show channel, and are told (docs/live/server-plan.md section 13). Types, and the few
 * values the screens need too; the server's side and its checks of every message are host.ts.
 */
import type { TvAnswer, TvView } from "@/lib/tv/tv";

export const SHOW_VERSION = 1;
/** A screen says this every SHOW_PING_MS and Cloudflare answers it without waking the object. */
export const SHOW_PING = "p";
export const SHOW_PONG = "q";
export const SHOW_PING_MS = 10_000;
/** Nothing heard for this long: the line is dead, whatever the socket says. */
export const SHOW_SILENT_MS = 25_000;
/** How long before each new try to connect; the last one repeats. */
export const SHOW_RETRY_MS: readonly number[] = [1_000, 2_000, 4_000, 8_000];
/** Closed because the ticket is no good (ask for a new one), or because the code no longer opens a room (don't). */
export const SHOW_REFUSED = 4401;
export const SHOW_ENDED = 4410;
/** Closed because the same player opened the room somewhere else: this line stays down until its screen takes it back. */
export const SHOW_REPLACED = 4000;

/** The whole way through a puzzle. */
export const SHOW_FAR_MAX = 1_000;

/** A combo's milestone, as the race strip's packet names it (../packet.ts). */
export type ShowMoment = "m3" | "m4";

export type ShowClientMessage =
  /** `sound`: the TV's own sound is on, so the phones leave the room's sounds to it. */
  | { v: 1; m: "hello"; ticket: string; sound?: boolean }
  /* A TV. */
  | { v: 1; m: "sound"; on: boolean }
  /* A phone. */
  /** The room moved, as this phone sees it: `<status>:<phase>`, the round, and whether its own answer is in; `who`: only the players changed. */
  | { v: 1; m: "moved"; at: string; r: number; f: boolean; who?: true }
  /** `r`, here and below: the round it is about, so a late word isn't taken for the next one's. */
  | { v: 1; m: "live"; sc: number; rk?: number; mo?: ShowMoment; r?: number }
  /** How far through a puzzle, 0 to SHOW_FAR_MAX: a puzzle has no live score. */
  | { v: 1; m: "far"; pr: number; r?: number }
  /** The app's own receipt for a reaction it has let through (`sendReactionFn`). */
  | { v: 1; m: "react"; ok: string }
  /** A piece of this phone's own run, in a round the TV may show being played (pictured.ts). */
  | ({ v: 1; m: "pic"; r: number } & ShowPiece);

/**
 * A piece of a player's inputs, as they were made: from input `n` of the run up to tick `tk`, every input of which it holds
 * or an earlier piece did. `e`: input events; `p`: a tap game's ticks (../follow/wire.ts writes and reads both). `at`: the
 * furthest the player had got along the course by then, where the game is one.
 */
export interface ShowPiece {
  n: number;
  tk: number;
  at?: number;
  e?: string;
  p?: string;
}
/** A piece is never longer than this, so a message stays inside the channel's own limit. */
export const SHOW_PIECE_CHARS = 3_600;

/** How a room's match on one field stands (section 12), by seat. */
export interface ShowRace {
  /** The room's game the round is of, and the match's own tick: an older word than the last is dropped. */
  gi?: number;
  tick?: number;
  round: number;
  seats: number[];
  points: number[];
  places: number[];
  marks: number[];
  over: boolean;
}

export type ShowServerMessage =
  /* To a TV. */
  | { v: 1; m: "view"; view: TvView; crowd: string | null }
  /** The newest live score of each player who has a new one: slot, score, points at risk. */
  | { v: 1; m: "live"; s: [number, number, number?][] }
  /** The same of how far through a puzzle: slot, 0 to SHOW_FAR_MAX. Drawn as progress, never as a number. */
  | { v: 1; m: "far"; s: [number, number][] }
  /** `id` names the event itself, so a TV that is told twice shows and sounds it once. */
  | { v: 1; m: "moment"; id: string; slot: number; mo: ShowMoment }
  | ({ v: 1; m: "race" } & ShowRace)
  /** `code`: an emoji, or an emote of a pack its sender has equipped. */
  | { v: 1; m: "react"; id: string; slot: number; code: string }
  /** Pieces of the runs, each once everyone still playing has been where it is (host.ts `released`): slot, the piece. */
  | { v: 1; m: "pics"; r: number; s: [number, Omit<ShowPiece, "at">][] }
  /** The code no longer opens this room. */
  | { v: 1; m: "end"; reason: "code" | "ended" | "busy" }
  /* To a phone: whether a TV is showing the room, and has its sound on. */
  | { v: 1; m: "tv"; on: boolean; sound: boolean };

/** The app's answer to the object: the TV's view under the room's own rules, and what else the object may let through. */
export interface ShowAnswer {
  answer: TvAnswer;
  /** Live things may be shown in this round: not a dark last one, and not a rated or tournament room. */
  lit: boolean;
  /** The TV's ticket to the round's match, when the room is playing on one field. */
  crowd: string | null;
  /** Which of the room's games this is, and who holds each seat (app.server.ts seatMark): a phone's ticket must be theirs. */
  gi?: number;
  seats?: Record<number, string>;
}

export function readShowMessage(raw: unknown): ShowServerMessage | null {
  try {
    const body = JSON.parse(String(raw)) as ShowServerMessage;
    return body?.v === SHOW_VERSION && typeof body.m === "string" ? body : null;
  } catch {
    return null;
  }
}
