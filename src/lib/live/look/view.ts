/** What a friend looking on is told of the room (src/lib/live/look): only what its own players' screens say anyway. */
import type { PuzzleData } from "@/lib/duel/types";
import type { RoomCards } from "@/lib/identity/roomCards";
import type { GameLook } from "@/lib/arcade/skins/look";
import type { LookAnswer } from "./feed";

export interface LookPlayer {
  slot: number;
  name: string;
  colour: number | null;
  icon: string | null;
  character: string | null;
  /** Their result for this round is in. */
  finished: boolean;
  gone: boolean;
}

export interface LookRoom {
  id: string;
  /** The name the room goes by: its host's. */
  host: string;
  status: "waiting" | "playing" | "finished";
  round: number;
  rounds: number;
  /** Nobody may look on in this round: the room's last, kept for its players. */
  dark: boolean;
  /** The round being played: its puzzle as every phone in the room holds it, when it began and when it ends (server ms). */
  play: { puzzle: PuzzleData; startMs: number; endMs: number } | null;
  players: LookPlayer[];
  /** The players' own looks for this game, by seat. */
  looks: Record<string, GameLook>;
  /** The players' cards, by seat number: only when asked for (`cards`). */
  cards?: RoomCards;
}

export type LookRoomAnswer = { ok: true; room: LookRoom } | { ok: false; reason: LookAnswer };
