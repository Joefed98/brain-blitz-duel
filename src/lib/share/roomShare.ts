/**
 * What a room's final screen shares (ShareResultButton → shareResult): the text, the link and the
 * results card's data. Built only from what the final screen already shows every player — place,
 * totals, the top three's names, the round games and the room code — never an answer, a puzzle, a
 * board or a round's details (share-check proves no answer reaches it).
 */
import { roomKnockout } from "@/lib/duel/roomFormats/knockout";
import { HIDDEN_PLAYER_NAME } from "@/design/identity/nameplate";
import { PLAYER_COLOURS } from "@/lib/duel/playerLook";
import { roomScoringMode } from "@/lib/duel/scoringMode";
import { APP_NAME } from "@/lib/brand";
import { gameRecord } from "@/lib/duel/deviceHistory";
import { ordinal } from "@/lib/duel/ordinal";
import { ptsLabel } from "@/lib/duel/resultPresentation";
import { standings } from "@/lib/duel/scoring";
import { roomTieRounds } from "@/lib/duel/tieBreak";
import {
  TOTAL_ROUNDS,
  type DuelPlayerRow,
  type DuelRow,
  type RoundResultRow,
  type StoredPuzzleType,
} from "@/lib/duel/types";

import { bragLine } from "./brag";
import type { RoomCard } from "./cards";
import { HIDDEN_SHARER, shortLink, type SharePlayer } from "./cards/frame";

/** The query a shared link carries, so an arrival from it can be counted (shareRef.ts). */
export const SHARE_REF = "share";

export interface RoomShareTop {
  place: number;
  name: string;
  total: number;
  /** Position points rooms: the placing points the image shows in the total's place. */
  points?: number;
}

export interface RoomShareData {
  title: string;
  /** The message lines (shareResult adds "Play: <link>"). */
  lines: string[];
  link: string;
  /** The sharer's place (ties share it), or null after leaving or a forfeit loss. */
  place: number | null;
  total: number;
  /** Position points rooms: the sharer's placing points (absent on a Total score room). */
  points?: number;
  players: number;
  rounds: number;
  /** The top three as the podium shows them (ties share a place, so there may be fewer distinct places). */
  top: RoomShareTop[];
  /** The round games in order (their icons on the card). */
  games: StoredPuzzleType[];
  roomCode: string;
  /** The word before the code on the card: "ROOM" when absent (a friend challenge: "CHALLENGE"). */
  codeLabel?: string;
  /** For the beta recording: which room and which game in it. */
  duelId: string;
  gameIndex: number;
  /** The share card (stage 8 PR 6: the bragging line first, the player card, the podium, the round games). */
  card: RoomCard;
}

/** A seat's colour (an index into PLAYER_COLOURS) as #rrggbb, or null. */
export function seatColour(index: number | null | undefined): string | null {
  return index === null || index === undefined ? null : (PLAYER_COLOURS[index]?.hex ?? null);
}

/** The sharer on the card: their name and colour, or null when they are hidden outside the room (no card). */
export function sharePlayer(name: string, colour: string | null, hidden: boolean, sub: string | null = null): SharePlayer | null {
  return hidden ? null : { name: name.trim() || HIDDEN_SHARER, colour, sub };
}

/**
 * The shared link: always the room's own, with ?ref=share. Where it leads is decided when it's
 * opened, not when it's shared (JoinFromLink → shareRef.ts shareLinkJoinable): straight to the lobby
 * while a newcomer can join, else the home with the welcome card. So friends who open it after the
 * host presses Play again join the next game.
 */
export function roomShareLink(origin: string, roomCode: string): string {
  return `${origin.replace(/\/+$/, "")}/duel/${roomCode}?ref=${SHARE_REF}`;
}

/**
 * "I came 2nd in a 6-round Joulz room – 612 pts." (or "I played …" without a place). A position points room says its
 * placing points, then the total: "… – 18 pts, 612 on score."
 */
export function roomShareLine(place: number | null, rounds: number, total: number, points?: number): string {
  const room = `a ${rounds}-round ${APP_NAME} room`;
  const pts = points === undefined ? `${total} pts` : `${ptsLabel(points)}, ${total} on score`;
  return place ? `I came ${ordinal(place)} in ${room} – ${pts}.` : `I played ${room} – ${pts}.`;
}

export function roomShareData(input: {
  duel: DuelRow;
  players: readonly DuelPlayerRow[];
  results: RoundResultRow[];
  me: DuelPlayerRow;
  origin: string;
  /**
   * The slots that read "Hidden player" on the image (Joe, 13 Nov 2026: it leaves the room): under-18s by default,
   * adults who opted out, accounts waiting for deletion (the room's card answer, roomCards.ts).
   */
  hiddenSlots?: ReadonlySet<number>;
}): RoomShareData {
  const { duel, players, results, me } = input;
  const record = gameRecord(duel, players, results, me);
  const rounds = duel.round_count ?? (duel.round_order?.length || TOTAL_ROUNDS);
  const table = standings(
    [...players],
    results,
    rounds,
    undefined,
    roomTieRounds(duel.puzzles_public),
    roomScoringMode(duel),
    // Knockout rooms (stage 9 PR 4): places from the shared ranking with each player's round out.
    roomKnockout(duel),
  );
  const link = roomShareLink(input.origin, duel.room_code);
  const top = table
    .filter((row) => row.position <= 3)
    .slice(0, 3)
    .map((row) => ({ place: row.position, name: input.hiddenSlots?.has(row.slot) ? HIDDEN_PLAYER_NAME : row.name, total: row.total, ...(row.points !== undefined ? { points: row.points } : {}) }));
  // Who the sharer beat next: the first row placed below them (the bragging line's rules 1 and 5).
  const mine = table.find((row) => row.slot === me.player_slot);
  const below = mine ? table.find((row) => row.position > mine.position) : undefined;
  const rank = (row: { points?: number | null; total: number }) => row.points ?? row.total;
  const next =
    mine && below
      ? { name: input.hiddenSlots?.has(below.slot) ? HIDDEN_PLAYER_NAME : below.name, by: rank(mine) - rank(below), placing: mine.points !== undefined }
      : null;
  const games = [...(duel.round_order ?? [])].slice(0, rounds);
  // The figure the room was ranked on: placing points in a position points room (Joe, 24 Dec 2026), else the total.
  const points = record.placing;
  const pointsPart = points === undefined ? {} : { points };
  const shown = points === undefined ? `${record.points}` : ptsLabel(points);
  const card: RoomCard = {
    kind: "room",
    brag: bragLine({
      beat: next,
      podium: record.place ? { place: record.place, next } : null,
      fallback: `${shown} in Room ${duel.room_code}`,
    }),
    player: sharePlayer(me.display_name, seatColour(me.colour), !!input.hiddenSlots?.has(me.player_slot)),
    place: record.place,
    players: record.players,
    total: record.points,
    ...pointsPart,
    roomLine: `Room ${duel.room_code} · ${rounds} rounds${points === undefined ? "" : ` · ${record.points} on score`}`,
    top,
    games,
    foot: `Can you beat ${shown}? ${shortLink(link)}`,
  };
  return {
    title: `${APP_NAME} results`,
    lines: [roomShareLine(record.place, rounds, record.points, points)],
    link,
    place: record.place,
    total: record.points,
    ...pointsPart,
    players: record.players,
    rounds,
    top,
    games,
    roomCode: duel.room_code,
    duelId: duel.id,
    gameIndex: duel.tournament_history?.length ?? 0,
    card,
  };
}
