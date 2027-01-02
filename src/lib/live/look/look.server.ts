/**
 * Watching's server side (src/lib/live/look): the door (src/lib/roomFeatures/door.server.ts), then the database's own rules
 * (public.room_look_on). A friend's page is told the room as its players' screens have it, and a round's puzzle only once it is being
 * played and may be watched: never a round to come, never an answer, a result or an account id.
 */
import { lookFromStored, isSkinnableGame, type GameLook } from "@/lib/arcade/skins/look";
import type { Db } from "@/lib/data/db.server";
import { readAreFriends } from "@/lib/data/friends.server";
import { lookOn, readLookAccess } from "@/lib/data/look.server";
import { readRoomGameLooks } from "@/lib/data/looks.server";
import { readPlayers } from "@/lib/data/players.server";
import { readHiddenOutside } from "@/lib/data/plates.server";
import { readRoomByCode } from "@/lib/data/rooms.server";
import { orThrow } from "@/lib/duel/dbError";
import { puzzlePauseMs, puzzleTimeLimitMs } from "@/lib/duel/catalogue";
import type { DuelPlayerRow, DuelRow, PuzzleData } from "@/lib/duel/types";
import { platesFor } from "@/lib/identity/plates.server";
import type { RoomCards } from "@/lib/identity/roomCards";
import { featuresForHost, featuresForRoom } from "@/lib/roomFeatures/door.server";
import { lookingOnDark } from "../lastRound";
import type { LookAnswer } from "./feed";
import { LOOK_MS } from "./wire";
import type { LookRoom, LookRoomAnswer } from "./view";

const ANSWERS: readonly string[] = ["ok", "closed", "friends", "playing", "wait", "dark"] satisfies LookAnswer[];
const answerOf = (said: string | null | undefined): LookAnswer => (said && ANSWERS.includes(said) ? (said as LookAnswer) : "closed");

/** Looks at these seats for a few seconds more. */
export async function askToLook(client: Db, userId: string, roomId: string, seats: number[], fresh: boolean): Promise<LookAnswer> {
  if (!(await featuresForRoom(client, roomId)).watch) return "off";
  return answerOf(orThrow(await lookOn(client, userId, roomId, seats, fresh, LOOK_MS), "look"));
}

/** The round being played and watchable, or null. */
function playOf(room: DuelRow, dark: boolean): LookRoom["play"] {
  const puzzle = room.status === "in_progress" && room.phase === "puzzle" && !dark ? (room.puzzles_public?.[room.current_round - 1] as PuzzleData | undefined) : undefined;
  const startMs = Date.parse(room.phase_started_at ?? "");
  return puzzle && Number.isFinite(startMs) ? { puzzle, startMs, endMs: startMs + puzzleTimeLimitMs(puzzle) + puzzlePauseMs(puzzle) } : null;
}

const HIDDEN = "Hidden player";

/** The players who read "Hidden player" outside their room, as on a shared picture; never to their own friends. Unread, everybody does. */
async function hiddenTo(client: Db, viewerId: string, players: readonly DuelPlayerRow[]): Promise<ReadonlySet<string>> {
  const ids = players.map((p) => p.user_id);
  const { data, error } = await readHiddenOutside(client, ids);
  const hidden = error || !data ? ids : data;
  const friends = await Promise.all(hidden.map((id) => readAreFriends(client, viewerId, id)));
  return new Set(hidden.filter((_, i) => friends[i]!.data !== true));
}

/** The cards of the players shown by name, by seat number (as on any list: an under-18 draws on their room colour). */
async function cardsOf(client: Db, viewerId: string, shown: readonly DuelPlayerRow[]): Promise<RoomCards> {
  const plates = await platesFor(client, viewerId, shown.map((p) => ({ userId: p.user_id, name: p.display_name })), Date.now()).catch(() => null);
  const cards: RoomCards = {};
  for (const p of shown) {
    const plate = plates?.get(p.user_id);
    if (plate?.kind === "card") cards[String(p.player_slot)] = { card: plate.card, playerNumber: plate.playerNumber ?? null, tier: plate.tier ?? null };
  }
  return cards;
}

/** A friend's page: the room as it is now. */
export async function lookRoom(client: Db, userId: string, code: string, withCards: boolean): Promise<LookRoomAnswer> {
  const room = orThrow(await readRoomByCode(client, code), "look room");
  if (!room) return { ok: false, reason: "closed" };
  const [features, access] = await Promise.all([featuresForHost(client, room.host_user_id), readLookAccess(client, userId, room.id)]);
  if (!features.watch) return { ok: false, reason: "off" };
  const may = orThrow(access, "look access");
  if (!may?.ok) return { ok: false, reason: answerOf(may?.reason) };
  const rounds = room.round_count ?? room.puzzles_public?.length ?? 0;
  // Rated and tournament rooms were refused above.
  const dark = lookingOnDark(room, room.current_round, rounds, false);
  const play = playOf(room, dark);
  const players = orThrow(await readPlayers(client, room.id), "look players") ?? [];
  const hidden = await hiddenTo(client, userId, players);
  const nameOf = (p: DuelPlayerRow) => (hidden.has(p.user_id) ? HIDDEN : p.display_name);
  const host = players.find((p) => p.user_id === room.host_user_id) ?? players[0];
  const looks: Record<string, GameLook> = {};
  if (play && isSkinnableGame(play.puzzle.type)) {
    const { data } = await readRoomGameLooks(client, room.id, play.puzzle.type);
    const unnamed = new Set(players.filter((p) => hidden.has(p.user_id)).map((p) => p.player_slot));
    for (const row of data ?? []) {
      if (unnamed.has(row.player_slot)) continue;
      const look = lookFromStored(play.puzzle.type, row.look);
      if (look.skin || look.world || look.back) looks[String(row.player_slot)] = look;
    }
  }
  const seated = players.filter((p) => p.status !== "left");
  return {
    ok: true,
    room: {
      id: room.id,
      host: host ? nameOf(host) : "Joulz",
      status: room.disbanded_at || room.status === "finished" ? "finished" : room.status === "in_progress" ? "playing" : "waiting",
      round: room.current_round,
      rounds,
      dark: room.status === "in_progress" && dark,
      play,
      players: seated.map((p) => ({
        slot: p.player_slot,
        name: nameOf(p),
        colour: p.colour ?? null,
        icon: hidden.has(p.user_id) ? null : (p.icon ?? null),
        character: hidden.has(p.user_id) ? null : (p.character_id ?? null),
        finished: (p.submitted_round ?? 0) >= room.current_round,
        gone: p.status !== "active",
      })),
      looks,
      ...(withCards ? { cards: await cardsOf(client, userId, seated.filter((p) => !hidden.has(p.user_id))) } : {}),
    },
  };
}

/** Which of these rooms (the friends page's) this account may watch now. */
export async function watchableRooms(client: Db, userId: string, codes: readonly string[]): Promise<string[]> {
  const may = await Promise.all(
    codes.map(async (code) => {
      const { data: room } = await readRoomByCode(client, code);
      if (!room || room.status !== "in_progress" || !(await featuresForHost(client, room.host_user_id)).watch) return null;
      const { data } = await readLookAccess(client, userId, room.id);
      return data?.ok && data.outsider ? code : null;
    }),
  );
  return may.filter((code) => code !== null);
}

