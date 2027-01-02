import { usesWordPlay } from "./wordPlay/stamps";
import { createServerFn } from "@tanstack/react-start";

import { wordSlideSize } from "./wordSlide";
import { ANSWER_MAX, CODE_MAX, COUNT_MAX, EXTRA_MAX, FOUND_MAX, ID_MAX, LIST_MAX, LOOK_MAX, NAME_MAX, NUMBER_MAX, PATH_MAX, SHORT_MAX, WORD_MAX } from "./inputLimits";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { staleSubmissionNote } from "@/lib/appVersion";

import { type SubmitExtra } from "./grade";
import { normaliseCategories, STANDARD_CATEGORIES } from "./categories";
import { dealRoomRounds } from "./roomDeal";
import { resultColumns } from "@/lib/round/result";
import { encodeRoomSettings, inRoomsEra, readRoomSettings, roomLevelOf } from "./roomSettings";
import { NORMAL, puzzleLevel, type Level } from "@/lib/levels/levels";
import { placeSeatsOf, stampPlaceSeats } from "./placeRule";
import { scoringModeFor } from "./roomScoring.server";
import { DEFAULT_SCORING_MODE, roomScoringMode } from "./scoringMode";
import { dealtTypesInCategory } from "./catalogue";
import { puzzleCloseReason } from "./roomClose";
import { isKnockedOut, knockoutStateOf, stillInPlayers } from "./roomFormats/knockout";
import { generateRoomCode } from "./puzzles";
import { linkRoomState } from "./roomLink";
import { mergePuzzle, splitPuzzle } from "./secrets";
import { SHOW_CHANNEL_ENABLED } from "@/config/liveRoomConfig";
import { TV_SHOW_ENABLED } from "@/config/tvShowConfig";
import { crowdFieldOf } from "@/lib/live/crowd/round";
import { liveFieldOf } from "@/lib/live/field/round";
import { isLiveRound } from "@/lib/live/attempt/round";
import { LIVE_WORD_MAX, liveDealing } from "@/lib/live/match/dealing";
import { allContinued, allIntroReady, betweenScreenDue, forfeitOutcome, hostAway, isContinuePhase, isHere, LOBBY_READY, roomLeadKey } from "./roomFlow";
import { isSeat } from "./seatKey";
import { duelOutcome } from "./scoring";
import {
  acceptOffer,
  answerNeedsStart,
  endSeries,
  makeOffer,
  offerNeedsStart,
  offerOpen,
  readSeries,
  recordGame,
  seriesActive,
  type SeriesStart,
} from "./series";
import { roomTieRounds } from "./tieBreak";
import {
  FINISH_NOW_MATCH_MESSAGE,
  finishGame,
  finishNowRefusal,
  forfeitEntry,
  forfeitRecord,
  leaveBetweenRoundScreen,
  recordContinue,
  recordForfeitInHistory,
  setPhase,
} from "./roomPhase.server";
import { drawnFirst, recordTieWinnerInHistory, tieWinnerRecord } from "./historyWinner.server";
import {
  gameIndexOf,
  joinViaFrom,
  recordJoin,
  recordRoomEvent,
  recordRoundRecords,
  roundRecords,
} from "./betaRecord.server";
import { loadRoundReveal } from "./reveal.server";
import { finishedBeforeBuzzer } from "./buzzer";
import { clearSubmitted, markSubmitted } from "./finishedPing.server";
import { recordHeartbeat, withPresence } from "./presence.server";
import {
  changePlayerLook,
  hasLookColumns,
  insertPlayerWithLook,
  persistAutoColours,
  RoomSeatsError,
  type LookPreference,
} from "./playerLook.server";
import { acceptsAnswers } from "./answerWindow";
import { seatFor } from "./roomSeats";
import { saveReadingReceipt } from "@/lib/data/rooms.server";
import { readingRoom, withPageReceipt, settleMs, handMs } from "./momentTimings";
import { leadChange, momentsOf, prepareMs, PACE_GO_EARLY_MS, pacedRoom, paceShiftMs, prepareStartsAtMs, revealPhaseMs, samePeopleAgain, stampInterval, stampReadingRoom, titleMs } from "./momentTimings";
import { WINNER_REVEAL_MS } from "./startPresentation";
import { winnerRevealMsFor } from "./winnerScene";
import {
  INACTIVE_AFTER_MISSED,
  INTRO_MS,
  INTRO_WAIT_MS,
  MAX_PLAYERS,
  MIN_PLAYERS,
  NEXT_ROUND_AUTO_MS,
  roomCapacity,
  roomFullMessage,
  STANDINGS_MS,
  TOTAL_ROUNDS,
  type DuelPhase,
  type DuelPlayerRow,
  type DuelRow,
  type PuzzleData,
  type PuzzleType,
  type StoredPuzzleType,
  type PuzzleCategory,
  type RoundResultRow,
  wordHuntMinLength,
  wordsmithMinLength,
} from "./types";
import { dbError, isMissingRelation, isUuid, orThrow } from "./dbError";
import { DEAL_CLAIM_MS, DEALING_MESSAGE, dealClaimFresh } from "./dealClaim";
import { checkOverride } from "@/lib/checkOverride";
import { partyRoomsOn } from "@/lib/live/lastRound";
import { ROOM_KINDS, type RoomKind } from "@/lib/party/kind";
import { bool, compact, listOf, maybe, numIn, oneOf, optional, record, sizedRecord, text, uuid, whole } from "@/lib/validate";
import { adminDb, asJson, UNIQUE_VIOLATION, type Db } from "@/lib/data/db.server";
import { playedMs, recordEvents } from "@/lib/data/events.server";
import {
  claimRoomDeal,
  disbandRoom,
  setJoinLock,
  disbandStaleRoom,
  finishAfterWinnerReveal,
  handOverFinishedRoom,
  insertRoom,
  moveTimedPhase,
  pullIntroStart,
  readHostLastCategories,
  readHostRecentOrders,
  readHostRecentPuzzles,
  readPrivatePuzzles,
  readRoom,
  readRoomByCode,
  readRoomPreview,
  releaseRoomDeal,
  restartRoom,
  restartRoomAs,
  startDealtRoom,
  writeStartStamp,
  writeRoomCategories,
  writeRoomSeries,
} from "@/lib/data/rooms.server";
import {
  deletePlayerAtSlot,
  insertRoomRemoval,
  markIntroReady,
  markLobbyReady,
  readPlayer,
  reopenPlayerSeat,
  readPlayers,
  readRoomRemoval,
  readUserAtSlot,
  setPlayerStatus as writePlayerStatus,
  setPlayerStatusInRoom,
} from "@/lib/data/players.server";
import {
  insertRoundResult,
  readAnsweredSlots,
  readRoomResults,
  readStoredResultId,
} from "@/lib/data/results.server";

/** How many of the host's recent rooms feed the repeat-avoiding draw. */
const RECENT_ROOMS = 3;
/** How many of the host's recent rooms' banked boards a new room avoids. */
const RECENT_BANK_ROOMS = 20;

/* -------------------------------------------------------------------------- */
/*  Server-only helpers                                                        */
/*                                                                             */
/*  The tables are still named duels / duel_players / duel_secrets — a room is  */
/*  simply a duel with two to ten players.                                      */
/* -------------------------------------------------------------------------- */

/** The service-role client, typed on the generated schema (src/lib/data/db.server.ts). */
const db = adminDb;

/** Stores a player's status, or throws the retryable error: nothing carries on as if it had been stored. */
async function setPlayerStatus(client: Db, playerId: string, status: Parameters<typeof writePlayerStatus>[2]): Promise<void> {
  orThrow(await writePlayerStatus(client, playerId, status), "player status");
}

/** A signed-in player's username, or null for a guest (src/lib/names/playerName.server.ts). */
async function accountNameOf(client: Db, userId: string): Promise<string | null> {
  const { accountNameOf: lookup } = await import("@/lib/names/playerName.server");
  return lookup(client, userId);
}

/** The shared name cleaner (displayName.server.ts): NFKC, no control / bidi / zero-width characters, 16 code points. */
async function cleanName(name: unknown): Promise<string> {
  const { cleanDisplayName } = await import("./displayName.server");
  const cleaned = cleanDisplayName(name);
  return cleaned.length > 0 ? cleaned : "Player";
}

/**
 * Why a name a player typed can't be used in a room (offensive or reserved: the shared guest-name check,
 * src/lib/names/names.server.ts, on the name cleanDisplayName(name) stores), with three suggestions, or null.
 */
async function roomNameRefusal(
  name: unknown,
): Promise<import("@/lib/names/names.server").NameRefusalInfo | null> {
  const { cleanDisplayName } = await import("./displayName.server");
  const { checkGuestName, refusalWithSuggestions } = await import("@/lib/names/names.server");
  const checked = checkGuestName(cleanDisplayName(name));
  if (checked.ok) return null;
  return refusalWithSuggestions("guest", checked.reason);
}

function nowIso(): string {
  return new Date().toISOString();
}

async function getRoom(client: Db, roomId: string): Promise<DuelRow> {
  // An id that can't be a room is answered here, before any database read.
  if (!isUuid(roomId)) throw new Error("That room no longer exists.");
  const { data, error } = await readRoom(client, roomId);
  if (error) throw dbError(error, "duel");
  if (!data) throw new Error("That room no longer exists.");
  return data;
}

async function getPlayers(client: Db, roomId: string): Promise<DuelPlayerRow[]> {
  const { data, error } = await readPlayers(client, roomId);
  if (error) throw dbError(error, "duel");
  return data ?? [];
}

/**
 * The players with each one's last seen from the heartbeat table as well (presence.server.ts, Speed fix 3): for the
 * calls whose rules ask who is still connected (advance, READY, Continue, Finish now).
 */
async function getPlayersSeen(client: Db, roomId: string): Promise<DuelPlayerRow[]> {
  return withPresence(client, roomId, await getPlayers(client, roomId));
}

/** Players still in the room (anyone who has not tapped Leave). */
function present(players: DuelPlayerRow[]): DuelPlayerRow[] {
  return players.filter((p) => p.status !== "left");
}

/**
 * Players whose answers the room waits for. In a knockout room (stage 9 PR 4) a player who has been knocked out plays
 * no more rounds, so the room never waits for them (and they are never marked quiet for not answering).
 */
function activePlayers(players: DuelPlayerRow[], formatState?: unknown): DuelPlayerRow[] {
  const knockout = knockoutStateOf(formatState);
  return players.filter((p) => p.status === "active" && !isKnockedOut(knockout, p.player_slot));
}

/** Throws unless the caller has a player row in this room. */
async function requireParticipant(
  client: Db,
  roomId: string,
  userId: string,
): Promise<DuelPlayerRow> {
  if (!isUuid(roomId)) throw new Error("You are not part of this room.");
  const { data, error } = await readPlayer(client, roomId, userId);
  // L12 (Dec 2026): a failed read is the database's, said as a retryable error, never "You are not part of this room".
  if (error) throw dbError(error, "requireParticipant");
  if (!data) throw new Error("You are not part of this room.");
  return data;
}

/** The server has taken this call: in a rated match it counts as its player being there (rated.server.ts). */
async function signOfLife(client: Db, roomId: string, userId: string): Promise<void> {
  const { noteSignOfLife } = await import("@/lib/rated/rated.server");
  await noteSignOfLife(client, { roomId }, userId);
}

/**
 * The paths that play or change a room (answers, READY, word and move checks, the lobby look) are for players still
 * in it: a player who left or was removed is answered with LEFT_PLAYER_MESSAGE. Rejoining a room still waiting stays joinRoomFn's job; a
 * player who only went quiet ("inactive") keeps being brought back by answering.
 */
export const LEFT_PLAYER_MESSAGE = "You left this game.";
/** A word check refused for going past the room-check bucket (ROOM_CHECK_LIMIT): far above any real round. */
export const ROOM_CHECK_BUSY_MESSAGE = "Slow down a moment.";
export function playerHasLeft(player: Pick<DuelPlayerRow, "status">): boolean {
  return player.status === "left";
}

/** Ends a room for everyone, its TV code with it. */
async function closeRoom(client: Db, roomId: string): Promise<void> {
  orThrow(await disbandRoom(client, roomId, nowIso()), "disband room");
  const { deleteTvCodeForRoom } = await import("@/lib/data/tv.server");
  // The closed room itself refuses the code, so a failed tidy-up is not a failed disband.
  await deleteTvCodeForRoom(client, roomId);
}

/** A rated match's or a tournament's room: nobody hosts it. */
/** Whether the TV game show is on a television in this room now (docs/live/tv-show.md), a match's own apart. Asks nothing with the show off; never throws. */
async function showOnTv(client: Db, room: DuelRow): Promise<boolean> {
  if (!TV_SHOW_ENABLED) return false;
  try {
    const [{ showWanted }, { roomHasShow }] = await Promise.all([import("@/lib/live/show/app.server"), import("@/lib/tv/show/door.server")]);
    return (await showWanted(client, room.id, Date.now())) && (await roomHasShow(client, room.id, Date.now(), room.host_user_id)) && !(await isMatchRoom(client, room.id));
  } catch {
    return false;
  }
}

async function isMatchRoom(client: Db, roomId: string): Promise<boolean> {
  const { isRatedRoom } = await import("@/lib/rated/rated.server");
  if (await isRatedRoom(client, roomId)) return true;
  const { isTournamentRoom } = await import("@/lib/tournaments/tournaments.server");
  return isTournamentRoom(client, roomId);
}

async function privatePuzzles(client: Db, roomId: string): Promise<Record<string, unknown>[]> {
  // A failed read is never "no answers stored": a round can't be graded, checked or shown without its private half.
  return orThrow(await readPrivatePuzzles(client, roomId), "private puzzles");
}

async function insertPlayer(
  client: Db,
  roomId: string,
  slot: number,
  userId: string,
  displayName: string,
  look: LookPreference = {},
): Promise<void> {
  // With the colour/icon columns, a free colour (the remembered one when it can) and the icon.
  await insertPlayerWithLook(
    client,
    {
      duel_id: roomId,
      player_slot: slot,
      user_id: userId,
      // A signed-in player is seated under their username whatever was typed (playerName.server.ts); a guest
      // under the name they typed. Lobby, standings, results, chat and share cards read this one stored name.
      display_name: (await accountNameOf(client, userId)) ?? (await cleanName(displayName)),
      status: "active",
    },
    look,
  );
}

/**
 * Everyone active has tapped READY: pull the intro's start stamp back so only
 * the 3-2-1 countdown is left. Guarded on the stamp itself, so a burst of taps
 * shifts the round forward exactly once.
 */
async function startIntroCountdown(client: Db, room: DuelRow, round: number): Promise<void> {
  const cutoff = new Date(Date.now() - INTRO_WAIT_MS).toISOString();
  orThrow(await pullIntroStart(client, room.id, round, cutoff), "intro start");
}

async function createRoomRow(
  client: Db,
  userId: string,
  displayName: string,
  /** The room's stored settings (roomSettings.ts: picks then `rounds:N`), or a legacy category list. */
  categories: readonly string[] = STANDARD_CATEGORIES,
  look: LookPreference = {},
): Promise<DuelRow> {
  for (let attempt = 0; attempt < 8; attempt++) {
    const { data, error } = await insertRoom(client, {
      room_code: generateRoomCode(),
      status: "waiting",
      host_user_id: userId,
      max_players: MAX_PLAYERS,
      round_count: TOTAL_ROUNDS,
      round_order: [],
      selected_categories: categories,
      // Every new room starts on position points (scoringMode.ts), whatever the host's last room used: a stored 'total'
      // can't be told from the old default. The host can choose Total score in the settings sheet.
      scoring_mode: DEFAULT_SCORING_MODE,
      puzzles_public: [],
      current_round: 0,
    });

    if (error) {
      if (error.code === UNIQUE_VIOLATION) continue; // room code collision
      throw dbError(error, "duel");
    }

    const room = data as DuelRow;
    await insertPlayer(client, room.id, 1, userId, displayName, look);
    await recordJoin(client, { duel_id: room.id, user_id: userId, player_slot: 1, game_index: 0, via: "host" });
    return room;
  }
  throw new Error("Couldn’t make a room just now. Give it another go.");
}

/**
 * How many active players have answered a round. A player who answered and then left still has a
 * row, so counting every row could end the round while an active player was still playing.
 */
async function activeAnsweredCount(client: Db, roomId: string, round: number, players: DuelPlayerRow[], formatState?: unknown): Promise<number> {
  const slots = await answeredSlots(client, roomId, round);
  return activePlayers(players, formatState).filter((p) => slots.has(p.player_slot)).length;
}

/** Slots that answered a round. */
async function answeredSlots(client: Db, roomId: string, round: number): Promise<Set<number>> {
  const data = orThrow(await readAnsweredSlots(client, roomId, round), "answered slots");
  return new Set((data ?? []).map((r) => r.player_slot));
}

/**
 * A player who has answered nothing for two rounds in a row stops holding the
 * room up. Any later answer puts them straight back to active.
 */
async function markInactivity(client: Db, roomId: string, round: number, formatState?: unknown): Promise<void> {
  if (round < INACTIVE_AFTER_MISSED) return;
  const players = activePlayers(await getPlayers(client, roomId), formatState);
  if (players.length === 0) return;
  const recent = await Promise.all(
    Array.from({ length: INACTIVE_AFTER_MISSED }, (_, i) =>
      answeredSlots(client, roomId, round - i),
    ),
  );
  const missing = players.filter((p) => recent.every((slots) => !slots.has(p.player_slot)));
  for (const player of missing) {
    await setPlayerStatus(client, player.id, "inactive");
  }
}

/**
 * The round orders of the host's last three tournaments, including this room.
 */
async function recentRoundOrders(
  client: Db,
  room: DuelRow,
  hostUserId: string | null,
): Promise<StoredPuzzleType[][]> {
  const orders: StoredPuzzleType[][] = [];

  if (hostUserId) {
    const { data } = await readHostRecentOrders(client, hostUserId);
    const tournaments: { date: string; order: StoredPuzzleType[] }[] = [];
    for (const row of data ?? []) {
      if (row.status === "finished" && row.round_order?.length && !row.disbanded_at)
        tournaments.push({ date: row.phase_started_at ?? row.created_at, order: row.round_order });
      for (const entry of row.tournament_history ?? [])
        if (entry.round_order?.length)
          tournaments.push({ date: entry.date, order: entry.round_order });
    }
    tournaments.sort((a, b) => b.date.localeCompare(a.date));
    orders.push(...tournaments.map((entry) => entry.order));
  }

  // Repeated orders represent separate tournaments and still count toward recency.
  return orders.slice(0, RECENT_ROOMS);
}

/** Banked boards (puzzleBank.server.ts) from the host's recent rooms, so a new room skips them. */
async function recentBankKeys(client: Db, hostUserId: string | null): Promise<Set<string>> {
  const keys = new Set<string>();
  if (!hostUserId) return keys;
  const { data } = await readHostRecentPuzzles(client, hostUserId, RECENT_BANK_ROOMS);
  const { bankKey } = await import("./puzzleBank.server");
  for (const row of data ?? []) {
    if (!Array.isArray(row.puzzles_public)) continue;
    for (const puzzle of row.puzzles_public) {
      const key = bankKey(puzzle);
      if (key) keys.add(key);
    }
  }
  return keys;
}

/* -------------------------------------------------------------------------- */
/*  Server functions — the only way any of the tables is written               */
/* -------------------------------------------------------------------------- */

export const createRoomFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { displayName: string; look?: LookPreference; kind?: RoomKind }) => {
    const b = record(input);
    return compact({ kind: optional(b["kind"], (x) => oneOf(x, ROOM_KINDS, "kind")), displayName: text(b["displayName"], NAME_MAX, "displayName"), look: maybe(b["look"], (x) => sizedRecord(x, LOOK_MAX, "look")) as LookPreference | undefined });  })
  .handler(async ({ data, context }) => {
    const client = await db();
    // A signed-in player's rooms show their username (insertPlayer); only a guest's typed name is checked.
    const accountName = await accountNameOf(client, context.userId);
    const refused = accountName ? null : await roomNameRefusal(data.displayName);
    if (refused) {
      const { NameRefusedError } = await import("@/lib/names/names.server");
      throw new NameRefusedError(refused);
    }
    // Safety (10 Nov 2026, docs/moderation.md): a banned player can't make a room.
    const { roomRefusal } = await import("@/lib/safety/moderation.server");
    const banned = await roomRefusal(client, context.userId, { caller: true });
    if (banned) throw new Error(banned);
    const { CREATE_ROOM_LIMIT, IP_CREATE_ROOM_LIMIT, withinIpRateLimit, withinRateLimit } = await import("./rateLimit.server");
    if (!(await withinRateLimit(client, context.userId, CREATE_ROOM_LIMIT)))
      throw new Error("You’ve made a lot of rooms. Try again later.");
    if (!(await withinIpRateLimit(IP_CREATE_ROOM_LIMIT, client)))
      throw new Error("You’ve made a lot of rooms. Try again later.");
    // Remember the host's room settings from their last room (roomSettings.server.ts: a room from before
    // settings is read as settings, Arcade as its five groups; a first room gets Mixed, 6 rounds).
    const { data: previous } = await readHostLastCategories(client, context.userId);
    const { kindRefusal, rememberedAsKind, rememberedSettings } = await import("./roomSettings.server");
    // The kind its host chose from the three pictures (2 Jan 2027); without one, the room is made exactly as before.
    const notThat = data.kind ? await kindRefusal(client, context.userId, data.kind) : null;
    if (notThat) throw new Error(notThat);
    const remembered = rememberedSettings(previous?.selected_categories);
    const room = await createRoomRow(
      client,
      context.userId,
      data.displayName,
      data.kind ? rememberedAsKind(remembered, data.kind) : remembered,
      data.look ?? {},
    );
    recordEvents({ event: "room_created", playerId: context.userId, mode: "room", roomId: room.id });
    return { roomId: room.id, roomCode: room.room_code };
  });

/**
 * What a visitor who is not (yet) in a room may know about it from its link:
 * whether it can be joined, and nothing else (no puzzles, answers or names).
 */
export const roomPreviewFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { roomCode: string }) => {
    const b = record(input);
    return { roomCode: text(b["roomCode"], CODE_MAX, "roomCode") };
  })
  .handler(async ({ data, context }) => {
    const client = await db();
    const { ROOM_LOOKUP_LIMIT, roomCodeTries, withinRateLimit } = await import("./rateLimit.server");
    if (!(await withinRateLimit(client, context.userId, ROOM_LOOKUP_LIMIT)))
      throw new Error("That’s a lot of codes. Give it a few minutes.");
    const tries = await roomCodeTries(client);
    if (tries.spent) throw new Error("That’s a lot of codes. Give it a few minutes.");
    const code = String(data.roomCode ?? "").trim().toUpperCase().slice(0, 8);
    const found = orThrow(await readRoomPreview(client, code), "room preview");
    if (!found) {
      await tries.wrong();
      return { found: false as const };
    }
    const room = found;
    const players = present(await getPlayers(client, room.id));
    return {
      found: true as const,
      roomCode: code,
      state: linkRoomState(room),
      playerCount: players.length,
      maxPlayers: roomCapacity(room),
      /** Locked by the host, or since a removal: no new player joins (join_lock). */
      ...(room.join_lock ? { locked: true as const } : {}),
    };
  });

/** The join's answer to a player the host removed from this game's lobby. */
export const ROOM_REMOVED_MESSAGE = "The host removed you from this game. You can join again when they play again.";

/** The join's answer to a new player while the room is locked. */
export const ROOM_LOCKED_MESSAGE = "This room is locked. Ask the host to open it.";

export const joinRoomFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    (input: {
      roomCode: string;
      displayName: string;
      /** How the phone reached this join (beta recording only); older copies send nothing. */
      via?: "code" | "link";
      /** The colour and icon this phone last chose; older copies send nothing. */
      look?: LookPreference;
    }) => {
      const body = record(input);
      return {
        roomCode: text(body["roomCode"], 32, "roomCode"),
        displayName: text(body["displayName"] ?? "", 200, "displayName"),
        via: optional(body["via"], (v) => text(v, 16, "via")) as "code" | "link" | undefined,
        // Validation batch 1 (14 Nov 2026): the look is sized like every other (inputLimits.ts).
        look: body["look"] == null ? undefined : (sizedRecord(body["look"], LOOK_MAX, "look") as LookPreference),
      };
    },
  )
  .handler(async ({ data, context }) => {
    const client = await db();
    const { ROOM_LOOKUP_LIMIT, roomCodeTries, withinRateLimit } = await import("./rateLimit.server");
    if (!(await withinRateLimit(client, context.userId, ROOM_LOOKUP_LIMIT)))
      return { ok: false as const, message: "That’s a lot of tries. Give it a few minutes." };
    const tries = await roomCodeTries(client);
    if (tries.spent) return { ok: false as const, message: "That’s a lot of tries. Give it a few minutes." };
    // Safety (10 Nov 2026, docs/moderation.md): a banned player can't join (or rejoin) a room.
    const { roomRefusal } = await import("@/lib/safety/moderation.server");
    const banned = await roomRefusal(client, context.userId, { caller: true });
    if (banned) return { ok: false as const, message: banned, banned: true as const };
    const accountName = await accountNameOf(client, context.userId);
    const refused = accountName ? null : await roomNameRefusal(data.displayName);
    if (refused) {
      const { NameRefusedError } = await import("@/lib/names/names.server");
      return { ok: false as const, message: new NameRefusedError(refused).message, suggestions: refused.suggestions };
    }
    const via = joinViaFrom(data.via);
    const code = String(data.roomCode ?? "").trim().toUpperCase().slice(0, 8);
    const found = orThrow(await readRoomByCode(client, code), "room by code");
    if (!found) {
      await tries.wrong();
      return { ok: false as const, message: "No room with that code. Check it with the host." };
    }

    const room = found;
    if (room.disbanded_at) return { ok: false as const, message: "This room has been disbanded." };
    // A player the host removed from this game's lobby can join again after Play again (13 Nov 2026).
    const removed = orThrow(await readRoomRemoval(client, room.id, context.userId, gameIndexOf(room)), "room removal");
    if (removed) return { ok: false as const, message: ROOM_REMOVED_MESSAGE };
    const players = await getPlayers(client, room.id);
    const mine = players.find((p) => p.user_id === context.userId);

    if (mine) {
      if (mine.status === "left") {
        if (room.status !== "waiting")
          return { ok: false as const, message: "This game’s already started." };
        // Their own seat, left while the room still waits: opened again first (setPlayerStatus never moves a left seat).
        if (playerHasLeft(mine)) orThrow(await reopenPlayerSeat(client, mine.id), "rejoin");
        await setPlayerStatus(client, mine.id, "active");
        await recordJoin(client, {
          duel_id: room.id,
          user_id: context.userId,
          player_slot: mine.player_slot,
          game_index: gameIndexOf(room),
          via,
          rejoin: true,
        });
        recordEvents({ event: "room_joined", playerId: context.userId, mode: "room", roomId: room.id, props: { via, rejoin: true } });
      }
      return { ok: true as const, roomId: room.id, roomCode: room.room_code };
    }

    if (room.status !== "waiting") {
      return { ok: false as const, message: "This game’s already started." };
    }
    // A locked room takes nobody new; everyone with a seat came in above (26 Dec 2026).
    if (room.join_lock) return { ok: false as const, message: ROOM_LOCKED_MESSAGE };
    const seat = seatFor(players, room);
    if (!seat.ok) return { ok: false as const, message: seat.message };
    const slot = seat.slot;
    try {
      await insertPlayer(client, room.id, slot, context.userId, data.displayName, data.look ?? {});
      await recordJoin(client, {
        duel_id: room.id,
        user_id: context.userId,
        player_slot: slot,
        game_index: gameIndexOf(room),
        via,
      });
      recordEvents({ event: "room_joined", playerId: context.userId, mode: "room", roomId: room.id, props: { via } });
    } catch (error) {
      // Before the 16-player migration the database still refuses slots past 10 (seatsBefore16). Only insertPlayer
      // throws RoomSeatsError; anything else, recordJoin's included, is rethrown as before.
      if (error instanceof RoomSeatsError) return { ok: false as const, message: roomFullMessage(error.seats) };
      throw error;
    }
    return { ok: true as const, roomId: room.id, roomCode: room.room_code };
  });

/** Host only: generates the rounds and opens the shared, unskippable start screen. */
export const startRoomFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { roomId: string }) => {
    const b = record(input);
    return { roomId: text(b["roomId"], ID_MAX, "roomId") };
  })
  .handler(async ({ data, context }) => startRoomFor(await db(), data.roomId, context.userId));

/** Whether this host's rooms may be of a kind (src/lib/roomFeatures/door.server.ts), asked only about a room that says it is one. */
const kindsOpenFor = async (client: Db, host: string | null): Promise<boolean> => (await import("@/lib/roomFeatures/door.server")).kindsOpen(client, host);

/**
 * The host's Start (startRoomFn), also run by the friendly best of 3 for the room's host when the next game begins
 * (stage 8 PR 10): exactly the same claim, deal and start.
 */
async function startRoomFor(client: Db, roomId: string, userId: string) {
  const data = { roomId };
  const context = { userId };
  await requireParticipant(client, data.roomId, context.userId);
  let room = await getRoom(client, data.roomId);
  if (room.host_user_id !== context.userId) {
    return { ok: false as const, message: "Only the host can start the game." };
  }
  if (room.status !== "waiting") return { ok: true as const };
  {
    const { START_ROOM_LIMIT, withinRateLimit } = await import("./rateLimit.server");
    if (!(await withinRateLimit(client, context.userId, START_ROOM_LIMIT)))
      return { ok: false as const, message: "That’s a lot of starts. Give it a few minutes." };
  }
  const players = present(await getPlayers(client, room.id));
  if (players.length < MIN_PLAYERS) {
    return { ok: false as const, message: "You need at least two players. Rope someone in." };
  }

  // Claimed before anything is built (Security C1a): a second Start while the rounds are being dealt builds nothing,
  // and the deal reads the settings as they stood when the claim was taken (settings can't change while it holds).
  const { data: claim, error: claimError } = await claimRoomDeal(client, room.id, nowIso(), DEAL_CLAIM_MS);
  if (claimError) throw dbError(claimError, "duel");
  if (!claim) return { ok: true as const };
  // The deal reads the room's settings as the claim saw them.
  room = { ...room, selected_categories: claim.selected_categories as unknown as DuelRow["selected_categories"] };

  let roundOrder: StoredPuzzleType[];
  let puzzles: PuzzleData[];
  // The room's level as the host set it (analytics' room_started; each round carries the level it was dealt at).
  let roomLevel: Level = NORMAL;
  let formatStart: import("./roomFormats/veto.server").FormatStart | null = null;
  try {
    const { buildRoomPuzzles } = await import("./generate.server");
    const { drawUnblockRow } = await import("./unblock.server");
    const unblockRow = await drawUnblockRow(client);
    const recent = await recentRoundOrders(client, room, room.host_user_id);
    const recentBanked = await recentBankKeys(client, room.host_user_id);
    // A room saved with settings (roomSettings.ts) deals from them (roomDeal.ts); an older room keeps its
    // category rule exactly (roomRoundCount rounds shared between the selected categories).
    const stored = readRoomSettings(room.selected_categories);
    const categories = stored.legacy ? normaliseCategories(room.selected_categories) : stored.categories;
    if (!categories.some((category) => dealtTypesInCategory(category).length > 0)) {
      await releaseRoomDeal(client, room.id, claim.claimed_at);
      return {
        ok: false as const,
        message: "Pick at least one category with games in it.",
      };
    }
    // Check-only: a deal that fails part-way (room-start-check); a production build never reads it.
    if (checkOverride<boolean>("__DUELZ_FAIL_ROOM_DEAL__") === true) throw new Error("the deal failed");
    const { newRoomSeed, pickRoundOrder } = await import("./selection");
    const roomSeed = newRoomSeed();
    // A format room (stage 9 PRs 2–3; formats are switched off, so none today) builds its held rounds (or the veto's 8
    // shown games) and the underdog's three options, and may open on the veto; every other room deals exactly as
    // before.
    const { formatStartFor } = await import("./roomFormats/veto.server");
    formatStart = stored.legacy ? null : formatStartFor(stored.settings, {
          seed: roomSeed,
          players: players.length,
          slots: players.map((p) => p.player_slot),
          recent,
        });
    const dealt = formatStart
      ? formatStart.build
      : stored.legacy
        ? undefined
        : dealRoomRounds(stored.settings, { seed: roomSeed, recent }).types;
    // (An older room's category rule draws from the games of its day too: inRoomsEra.)
    ({ roundOrder, puzzles } = buildRoomPuzzles({
      seed: roomSeed,
      recent,
      categories,
      unblockRow,
      recentBankKeys: recentBanked,
      roundOrder: dealt ?? inRoomsEra(stored.settings, () => pickRoundOrder({ seed: roomSeed, recent, categories })),
      // The host's level for the room (room settings; Normal for a legacy room): every player's rounds at it.
      level: stored.legacy ? undefined : roomLevelOf(stored.settings),
    }));
    // Every room dealt from 24 Dec 2026 places its rounds by the agreed tie rules; from 25 Dec 2026 its points once given
    // never change and a round score of 0 earns none (placeRule.ts, placeRev 2).
    puzzles = puzzles.map((puzzle) => stampPlaceSeats(puzzle, players.length));
    // Rounds every phone here can play live are dealt live (live/match/deal.server.ts). Off, or on any doubt: as they are.
    if (liveDealing() && !formatStart && !stored.legacy)
      puzzles = await (await import("@/lib/live/match/deal.server")).dealLiveRounds(client, room.id, players.map((p) => p.player_slot), puzzles, Date.now(), room.host_user_id);
    // A Party or Mixed room's party rounds, played by the whole room round its TV (party/deal.server.ts). Off, or on any doubt: as they are.
    if (liveDealing()?.crowd && !formatStart && !stored.legacy && stored.settings.party) {
      puzzles = await (await import("@/lib/party/deal.server")).dealPartyRounds(client, puzzles, { roomId: room.id, host: room.host_user_id, slots: players.map((p) => p.player_slot), party: stored.settings.party, seed: roomSeed, now: Date.now() });
      roundOrder = puzzles.map((puzzle) => puzzle.type);
    }
    // A draft's scouting: what each player averages at each game on show, worked out once for everyone (draftScout.ts).
    const drafting = formatStart?.formatState.draft;
    if (drafting?.rev === 2) {
      const { draftScoutFor } = await import("./roomFormats/groupDraft.server");
      const scout = await draftScoutFor(client, players, puzzles.slice(0, "shown" in drafting ? drafting.shown.length : drafting.pool.length), nowIso());
      if (scout) drafting.scout = scout;
    }
    roomLevel = stored.legacy ? NORMAL : roomLevelOf(stored.settings);
    console.log(
      `[room-selection] room=${room.room_code} ${stored.legacy ? `categories=${categories.join(",")}` : `settings=${encodeRoomSettings(stored.settings).join(",")}`} recentRooms=${recent.length} order=${roundOrder.join(",")}`,
    );
  } catch (e) {
    // The claim is given back, so the host can start again at once.
    await releaseRoomDeal(client, room.id, claim.claimed_at);
    console.warn(`[room-deal] room=${room.room_code} the deal failed: ${e instanceof Error ? e.message : "unknown"}`);
    return { ok: false as const, message: "Couldn’t deal the rounds. Give it another go." };
  }

  // The underdog's options (stage 9 PR 3) stay out of the held rounds: their halves wait in format_private.
  const heldCount = formatStart ? formatStart.held : puzzles.length;
  const finals = puzzles.slice(heldCount).map(splitPuzzle);
  puzzles = puzzles.slice(0, heldCount);
  roundOrder = roundOrder.slice(0, heldCount);
  const formatPrivate = formatStart
    ? {
        seed: formatStart.seed,
        ...(finals.length
          ? { final: { types: finals.map((f) => f.pub.type), pub: finals.map((f) => f.pub), priv: finals.map((f) => f.priv) } }
          : {}),
      }
    : null;
  const split = puzzles.map(splitPuzzle);
  // The moments' stamp (momentTimings.ts), written on the claimed room, so the start below (which checks the settings are
  // still the ones the deal read) takes it with everything else. Not written (the claim was lost, or the settings
  // changed): the start answers "lost" by itself.
  const again = samePeopleAgain(room.tournament_history, players);
  const stamped = stampReadingRoom(claim.selected_categories, again ? "again" : "room");
  // The interval is for a room whose TV is the game show as it starts (docs/live/tv-show.md).
  const settings = asJson(!formatStart && (await showOnTv(client, room)) ? stampInterval(stamped) : stamped);
  const { error: stampError } = await writeStartStamp(client, room.id, claim, settings);
  if (stampError) {
    await releaseRoomDeal(client, room.id, claim.claimed_at);
    throw dbError(stampError, "duel");
  }
  // Prepare to Duel begins as "Room starting" ends: 1.6 s after the claim every phone saw (0.6 s for the same people
  // again), or as soon as a slower deal is ready. A room that opens on its veto or draft starts at once.
  const startedAt = formatStart && formatStart.phase !== "starting" ? nowIso() : new Date(prepareStartsAtMs(Date.parse(claim.claimed_at), Date.now(), again)).toISOString();
  // One transaction: the room, and in duel_secrets the private halves and the held public halves (released round
  // by round).
  const { data: outcome, error: startError } = await startDealtRoom(client, {
    roomId: room.id,
    claim: claim.claimed_at,
    roundOrder,
    puzzlesPublic: JSON.parse(JSON.stringify(split.map((s) => s.pub))),
    puzzlesPrivate: JSON.parse(JSON.stringify(split.map((s) => s.priv))),
    startedAt,
    minPlayers: MIN_PLAYERS,
    phase: formatStart ? formatStart.phase : "starting",
    selectedCategories: settings,
    ...(formatStart ? { formatState: asJson(formatStart.formatState), formatPrivate: asJson(formatPrivate) } : {}),
  });
  if (startError) {
    await releaseRoomDeal(client, room.id, claim.claimed_at);
    throw dbError(startError, "duel");
  }
  if (outcome === "too_few") {
    return { ok: false as const, message: "You need at least two players. Rope someone in." };
  }
  if (outcome === "lost" && (await getRoom(client, room.id)).status === "waiting") {
    // The settings changed between the claim and the start (the claim was given back): deal again from them.
    return { ok: false as const, message: "The room settings changed. Start again." };
  }
  const dealt = outcome === "started";

  const choosesFirst = formatStart?.phase === "veto" || formatStart?.phase === "draft";
  if (dealt && !choosesFirst) {
    // Beta recording (G1 archive): each round's effective limit and stamps, best-effort. A veto or draft room records
    // its rounds when the veto or draft closes (advancePhaseFn), once they are known.
    const { puzzleTimeLimitMs } = await import("./catalogue");
    await recordRoundRecords(
      client,
      room.id,
      roundRecords(puzzles as unknown as (Record<string, unknown> & { type: string })[], (p) =>
        puzzleTimeLimitMs(p as unknown as PuzzleData),
      ),
    );
    await recordRoomEvent(client, {
      duel_id: room.id,
      game_index: gameIndexOf(room),
      round_number: 0,
      event: "game_started",
      at: startedAt,
    });
    recordEvents({
      event: "room_started",
      playerId: context.userId,
      mode: "room",
      roomId: room.id,
      props: {
        players: players.length,
        rounds: roundOrder.length + (formatStart?.formatState.underdog ? 1 : 0),
        game_index: gameIndexOf(room),
        level: roomLevel,
      },
    });
  }
  if (dealt && choosesFirst && formatStart) {
    await recordRoomEvent(client, {
      duel_id: room.id,
      game_index: gameIndexOf(room),
      round_number: 0,
      event: "game_started",
      at: startedAt,
    });
    recordEvents({
      event: "room_started",
      playerId: context.userId,
      mode: "room",
      roomId: room.id,
      props: {
        players: players.length,
        rounds: formatStart.formatState.draft
          ? (formatStart.rounds ?? 3)
          : roundOrder.length - (formatStart.formatState.veto?.drops ?? 0) + (formatStart.formatState.underdog ? 1 : 0),
        game_index: gameIndexOf(room),
        level: roomLevel,
        ...(formatStart.formatState.draft ? { draft: true } : { veto: true }),
      },
    });
  }
  return { ok: true as const };
}

/** Host only, in the lobby: chooses the round categories. */
export const setRoomModesFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { roomId: string; categories: PuzzleCategory[] }) => {
    const b = record(input);
    return { roomId: text(b["roomId"], ID_MAX, "roomId"), categories: listOf(b["categories"], LIST_MAX, (x, f) => text(x, SHORT_MAX, f), "categories") as PuzzleCategory[] };
  })
  .handler(async ({ data, context }) => {
    const client = await db();
    await requireParticipant(client, data.roomId, context.userId);
    const room = await getRoom(client, data.roomId);
    if (room.host_user_id !== context.userId) {
      return { ok: false as const, message: "Only the host can change this." };
    }
    if (room.status !== "waiting") {
      return { ok: false as const, message: "This game’s already started." };
    }
    if (
      !Array.isArray(data.categories) ||
      data.categories.length === 0 ||
      normaliseCategories(data.categories).length !== new Set(data.categories).size
    )
      return { ok: false as const, message: "Pick at least one category." };
    // Not while the rounds are being dealt (Security C1a): the deal reads the picks as they stood at its claim.
    if (dealClaimFresh(room.start_claimed_at, Date.now())) return { ok: false as const, message: DEALING_MESSAGE };
    const categories = normaliseCategories(data.categories);
    const { data: written, error } = await writeRoomCategories(client, room.id, categories);
    if (error) throw dbError(error, "duel");
    if (!written) {
      const now = await getRoom(client, room.id);
      return { ok: false as const, message: now.status === "waiting" ? DEALING_MESSAGE : "This game’s already started." };
    }
    console.log(`[room-selection] room=${room.room_code} categories=${categories.join(",")}`);

    return { ok: true as const };
  });

/**
 * Host only, in the lobby: the room settings sheet's categories, round count (roomSettings.ts) and scoring
 * (scoringMode.ts, only when the sheet sends it),
 * validated and stored by changeRoomSettings; a guest's or a started room's change is refused.
 */
export const setRoomSettingsFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { roomId: string; picks: string[]; rounds: number; scoring?: string; level?: string; mode?: string; extras?: string[]; joulz?: boolean; party?: boolean; showLastRound?: boolean; kind?: RoomKind }) => {
    const b = record(input);
    return compact({ kind: optional(b["kind"], (x) => oneOf(x, ROOM_KINDS, "kind")), party: optional(b["party"], (x) => bool(x, "party")), showLastRound: optional(b["showLastRound"], (x) => bool(x, "showLastRound")), roomId: text(b["roomId"], ID_MAX, "roomId"), picks: listOf(b["picks"], LIST_MAX, (x, f) => text(x, SHORT_MAX, f), "picks"), rounds: numIn(b["rounds"], -NUMBER_MAX, NUMBER_MAX, "rounds"), scoring: optional(b["scoring"], (x) => text(x, SHORT_MAX, "scoring")), level: optional(b["level"], (x) => text(x, SHORT_MAX, "level")), mode: optional(b["mode"], (x) => text(x, SHORT_MAX, "mode")), extras: optional(b["extras"], (x) => listOf(x, LIST_MAX, (y, f) => text(y, SHORT_MAX, f), "extras")), joulz: optional(b["joulz"], (x) => bool(x, "joulz")) });  })
  .handler(async ({ data, context }) => {
    const client = await db();
    await requireParticipant(client, data.roomId, context.userId);
    const { changeRoomSettings, kindRefusal } = await import("./roomSettings.server");
    // A kind of room (src/lib/party/kind.ts), and a party room asked for without one, go through the same door.
    const kind: RoomKind | undefined = data.kind ?? (data.party && partyRoomsOn() ? "party" : undefined);
    const notThat = data.kind ? await kindRefusal(client, context.userId, data.kind) : kind && !(await kindsOpenFor(client, context.userId)) ? "Party rooms aren’t available yet." : null;
    if (notThat) return { ok: false as const, message: notThat };
    const result = await changeRoomSettings(client, data.roomId, context.userId, {
      picks: data.picks,
      rounds: data.rounds,
      // The room's level (validated in roomSettings.ts validateRoomSettings).
      ...(data.level !== undefined ? { level: data.level } : {}),
      // The room's format (stage 9; roomFormats/format.ts): refused while formats are off.
      ...(data.mode !== undefined ? { format: { mode: data.mode, extras: data.extras ?? [] } } : {}),
      // A party room (live/lastRound.ts): refused while party rooms are off.
      ...(data.party || kind === "party" || kind === "mixed" ? { party: { showLastRound: data.showLastRound !== false, ...(kind === "mixed" ? { mixed: true } : {}) } } : {}),
      ...(kind === "classic" ? { classic: true } : {}),
      ...(data.scoring !== undefined ? { scoring: data.scoring } : {}),
      // The Joulz final round's switch (roomSettings.ts `joulz`).
      ...(data.joulz !== undefined ? { joulz: data.joulz } : {}),
    });
    return result.ok ? { ok: true as const } : result;
  });

/**
 * In the lobby: the caller changes their own colour (any one no one else holds) and/or icon (one of
 * PLAYER_ICON_IDS, or null for their initial). Display data only, written here like every other
 * player field; clients still have no write access to the table.
 */
export const setPlayerLookFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { roomId: string; colour?: number; icon?: string | null }) => {
    const b = record(input);
    return compact({ roomId: text(b["roomId"], ID_MAX, "roomId"), colour: optional(b["colour"], (x) => numIn(x, -NUMBER_MAX, NUMBER_MAX, "colour")), icon: maybe(b["icon"], (x) => text(x, SHORT_MAX, "icon")) });  })
  .handler(async ({ data, context }) => {
    const client = await db();
    const me = await requireParticipant(client, data.roomId, context.userId);
    if (playerHasLeft(me)) return { ok: false as const, message: LEFT_PLAYER_MESSAGE };
    const room = await getRoom(client, data.roomId);
    if (room.status !== "waiting" || room.disbanded_at)
      return { ok: false as const, message: "Colours can only change in the lobby." };
    const { PLAYER_LOOK_LIMIT, withinRateLimit } = await import("./rateLimit.server");
    if (!(await withinRateLimit(client, context.userId, PLAYER_LOOK_LIMIT)))
      return { ok: false as const, message: "That’s a lot of changes. Give it a minute." };
    return changePlayerLook(client, me, data);
  });

/** Host only, in the lobby: takes a player out of the room. */
export const removePlayerFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { roomId: string; slot: number }) => {
    const body = record(input);
    return { roomId: uuid(body["roomId"], "roomId"), slot: whole(body["slot"], 1, MAX_PLAYERS, "slot") };
  })
  .handler(async ({ data, context }) => {
    const client = await db();
    const room = await getRoom(client, data.roomId);
    if (room.host_user_id !== context.userId) {
      return { ok: false as const, message: "Only the host can remove players." };
    }
    if (room.status !== "waiting") {
      return { ok: false as const, message: "This game’s already started." };
    }
    // The removal is recorded for this game (13 Nov 2026), so the join refuses the player until Play again.
    // The record is written before the seat goes: were the seat gone first, a retry would find nobody to record.
    const target = orThrow(await readUserAtSlot(client, room.id, data.slot), "removed seat");
    if (target && target.user_id !== context.userId) {
      orThrow(await insertRoomRemoval(client, room.id, target.user_id, gameIndexOf(room)), "room removal record");
      // Everything they could come back with ends before the seat does (26 Dec 2026): the four letters, as a
      // new guest (the room locks until the host opens it or plays again), and the TV code.
      if (!room.join_lock) orThrow(await setJoinLock(client, room.id, "removed"), "room lock");
      const { deleteTvCodeForRoom } = await import("@/lib/data/tv.server");
      orThrow(await deleteTvCodeForRoom(client, room.id), "tv code");
    }
    orThrow(await deletePlayerAtSlot(client, room.id, data.slot, context.userId), "remove player");
    return { ok: true as const };
  });

/** Host only: locks the room to new players, or opens it again. Everyone with a seat comes and goes as before. */
export const lockRoomFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { roomId: string; locked: boolean }) => {
    const b = record(input);
    return { roomId: uuid(b["roomId"], "roomId"), locked: bool(b["locked"], "locked") };
  })
  .handler(async ({ data, context }) => {
    const client = await db();
    await requireParticipant(client, data.roomId, context.userId);
    const room = await getRoom(client, data.roomId);
    if (room.host_user_id !== context.userId) return { ok: false as const, message: "Only the host can lock the room." };
    orThrow(await setJoinLock(client, room.id, data.locked ? "host" : null), "room lock");
    return { ok: true as const };
  });

/** Leaving the room. A departing host closes the room. */
export const leaveRoomFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { roomId: string; playOn?: boolean }) => {
    const b = record(input);
    return compact({ roomId: text(b["roomId"], ID_MAX, "roomId"), playOn: optional(b["playOn"], (x) => bool(x, "playOn")) });
  })
  .handler(async ({ data, context }) => {
    const client = await db();
    // Only someone seated here has anything to leave: anyone else's call touches no match (26 Dec 2026).
    const { data: me, error: meError } = isUuid(data.roomId) ? await readPlayer(client, data.roomId, context.userId) : { data: null, error: null };
    if (meError) throw dbError(meError, "leave room");
    if (!me) return { ok: true as const };
    const room = await getRoom(client, data.roomId);
    orThrow(await setPlayerStatusInRoom(client, room.id, context.userId, "left"), "leave room");
    const { tvCodeAfterLeave } = await import("@/lib/tv/tv.server");
    await tvCodeAfterLeave(client, room.id, context.userId, Date.now());
    // A rated match (wave 3, W3b; Joe 12 Nov 2026): a Leave is noted (an abort during set-up, else the 20 s grace and
    // then a forfeit), and never disbands the room under the player who stayed. Every ordinary room goes on as before.
    if (room.status === "in_progress") {
      const { leaveRatedRoom } = await import("@/lib/rated/rated.server");
      if (await leaveRatedRoom(client, room.id, context.userId, Date.now())) return { ok: true as const };
    }

    // Left in the middle of a round (Joe, 2 Jan 2027): it counts as unfinished for the one who left, host or not, and the
    // others play on; the lowest seat still here leads in an absent host's place (roomLeadKey). The last one out closes it.
    const playing = room.status === "in_progress" && data.playOn === true;
    const othersIn = playing && (await getPlayers(client, room.id)).some((p) => p.user_id !== context.userId && !playerHasLeft(p));
    if (othersIn) return { ok: true as const };

    if (playing || room.host_user_id === context.userId) {
      // Nor a tournament's room (24 Dec 2026): closed early it would settle on the games so far, so a host could lead,
      // leave and be given the match. The player who stayed plays on; the one who left scores 0.
      // Nor a rated match's, whatever its status: closing a finished one moved its finish time and rematch window.
      if (await isMatchRoom(client, room.id)) return { ok: true as const };
      await closeRoom(client, room.id);
      if (room.status === "in_progress")
        await recordRoomEvent(client, {
          duel_id: room.id,
          game_index: gameIndexOf(room),
          round_number: 0,
          event: "game_ended",
          reason: "host_left",
        });
      if (room.status === "in_progress") recordEvents({ event: "room_finished", mode: "room", roomId: room.id, props: { reason: "host_left", game_index: gameIndexOf(room) } });
    }
    return { ok: true as const };
  });

/**
 * Host only: ends the room for everyone. Never a rated match's room (rated audit F2, 24 Dec 2026): its host is only the
 * player dealt slot 1, and ending it early would throw a loss away or bank a win. It plays on to its own end, as
 * finishNowFn has it.
 */
export const disbandRoomFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { roomId: string }) => {
    const b = record(input);
    return { roomId: text(b["roomId"], ID_MAX, "roomId") };
  })
  .handler(async ({ data, context }) => {
    const client = await db();
    const room = await getRoom(client, data.roomId);
    // A tournament's room plays on to its own end (see leaveRoomFn): its host is only the player dealt slot 1.
    const { isTournamentRoom } = await import("@/lib/tournaments/tournaments.server");
    if (await isTournamentRoom(client, room.id)) return { ok: false as const, message: FINISH_NOW_MATCH_MESSAGE };
    if (room.host_user_id !== context.userId)
      return { ok: false as const, message: "Only the host can disband this room." };
    const { isRatedRoom } = await import("@/lib/rated/rated.server");
    if (await isRatedRoom(client, room.id)) return { ok: false as const, message: FINISH_NOW_MATCH_MESSAGE };
    await closeRoom(client, room.id);
    if (room.status === "in_progress")
      await recordRoomEvent(client, {
        duel_id: room.id,
        game_index: gameIndexOf(room),
        round_number: 0,
        event: "game_ended",
        reason: "disbanded",
      });
    if (room.status === "in_progress") recordEvents({ event: "room_finished", mode: "room", roomId: room.id, props: { reason: "disbanded", game_index: gameIndexOf(room) } });
    return { ok: true as const };
  });

export const checkHostPresenceFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { roomId: string }) => {
    const b = record(input);
    return { roomId: text(b["roomId"], ID_MAX, "roomId") };
  })
  .handler(async ({ data, context }) => {
    const client = await db();
    await requireParticipant(client, data.roomId, context.userId);
    await disbandStaleRoom(client, data.roomId);
    return { ok: true as const };
  });

/**
 * The single place the room's phase, round and status change. Idempotent: it
 * decides from the stored timestamps what (if anything) is due next, and every
 * write is guarded on the round and phase it is moving away from.
 */
/**
 * Ends a match won at game `round`'s result, so the room goes to the winner reveal as after a last round; true when it
 * did. Every ordinary room answers false to all three and moves on as before. Asked by the timer (advancePhaseFn) and by
 * everyone's Continue (continueFn) alike; until 24 Dec 2026 only the timer asked, so two Continues dealt a third game
 * (rated audit F1).
 */
async function endDecidedMatch(client: Db, room: DuelRow, round: number): Promise<boolean> {
  if (room.phase !== "result") return false;
  // A rated match (wave 3, W3b) stops as soon as it is won (2–0 in a best of 3).
  const { ratedMatchClinched } = await import("@/lib/rated/rated.server");
  if (await ratedMatchClinched(client, room, round)) {
    await leaveBetweenRoundScreen(client, { ...room, round_count: round }, round);
    return true;
  }
  // A 1v1 draft's best of three (stage 9 PR 5) stops the same way once one player has won two.
  const { draftMatchClinched } = await import("./roomFormats/draft.server");
  if (await draftMatchClinched(client, room, round)) {
    await leaveBetweenRoundScreen(client, { ...room, round_count: round }, round);
    return true;
  }
  // An Arena duel (wave 4, W4b) stops the same way once won.
  const { arenaDuelClinched } = await import("@/lib/tournaments/tournaments.server");
  if (await arenaDuelClinched(client, room, round)) {
    await leaveBetweenRoundScreen(client, { ...room, round_count: round }, round);
    return true;
  }
  return false;
}

export const advancePhaseFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { roomId: string; hostNext?: boolean }) => {
    const b = record(input);
    return compact({ roomId: text(b["roomId"], ID_MAX, "roomId"), hostNext: optional(b["hostNext"], (x) => bool(x, "hostNext")) });  })
  .handler(async ({ data, context }) => {
    const client = await db();
    const caller = await requireParticipant(client, data.roomId, context.userId);
    let room = await getRoom(client, data.roomId);

    if (room.status !== "in_progress") return { ok: true };
    // A rated match's leavers (W3b, Joe 12 Nov 2026): an abort or forfeit ends the room here; ordinary rooms: nothing.
    {
      const { reviewRatedRoom } = await import("@/lib/rated/rated.server");
      await reviewRatedRoom(client, room.id, Date.now());
      room = await getRoom(client, data.roomId);
      if (room.status !== "in_progress") return { ok: true };
      await signOfLife(client, room.id, context.userId);
    }

    const round = room.current_round;
    if (round < 1) return { ok: true };

    const stamp = room.phase_started_at ?? room.round_started_at;
    const phaseStart = stamp ? Date.parse(stamp) : Date.now();
    let elapsed = Date.now() - phaseStart;
    const puzzle = room.puzzles_public[round - 1];
    // A room with the pace between rounds (momentTimings.ts) counts to the lengths below, each this much longer or shorter.
    elapsed -= paceShiftMs(room, room.phase, puzzle);
    const players = await getPlayersSeen(client, room.id);
    const waitingOn = activePlayers(players, room.format_state);

    // A veto room (stage 9 PR 2): the veto closes when everyone still in has locked in, or its window ends; the reveal
    // then runs its fixed length (the same on every phone) before Prepare to Duel.
    if (room.phase === "veto") {
      const { vetoDue, vetoStateOf } = await import("./roomFormats/veto");
      const state = vetoStateOf(room.format_state);
      if (!state || !vetoDue(state, elapsed, waitingOn.length)) return { ok: true };
      const { closeVeto } = await import("./roomFormats/veto.server");
      const closed = await closeVeto(client, {
        roomId: room.id,
        gameIndex: gameIndexOf(room),
        state,
        activeUserIds: waitingOn.map((p) => p.user_id),
        at: nowIso(),
      });
      if (closed) {
        // Beta recording (G1 archive): the rounds the veto kept, as startRoomFn records any other room's.
        const kept = await getRoom(client, room.id);
        const { puzzleTimeLimitMs } = await import("./catalogue");
        await recordRoundRecords(
          client,
          room.id,
          roundRecords(kept.puzzles_public as unknown as (Record<string, unknown> & { type: string })[], (p) =>
            puzzleTimeLimitMs(p as unknown as PuzzleData),
          ),
        );
      }
      return { ok: true };
    }

    if (room.phase === "veto_reveal") {
      const { vetoRevealMs, vetoStateOf } = await import("./roomFormats/veto");
      const state = vetoStateOf(room.format_state);
      const revealMs = state ? vetoRevealMs(state) : 0;
      if (elapsed < revealMs) return { ok: true };
      const startAt = new Date(phaseStart + revealMs).toISOString();
      const { error } = await moveTimedPhase(client, room.id, round, "veto_reveal", stamp, "starting", startAt);
      if (error) throw dbError(error, "duel");
      return { ok: true };
    }

    // A draft room (stage 9 PR 5): a turn not taken in its 15 s is filled from the open games by the room's seed; the
    // fourth step closes the draft (fillDraftTurn). The reveal then runs its fixed length before Prepare to Duel.
    if (room.phase === "draft") {
      // Three or more (groupDraft.ts): a step closes when everyone still in has locked in, or its time is up.
      const { groupDraftOf, groupStepDue } = await import("./roomFormats/groupDraft");
      const group = groupDraftOf(room.format_state);
      if (group) {
        if (!groupStepDue(group, elapsed, waitingOn.map((p) => p.player_slot))) return { ok: true };
        const { moveGroupDraft } = await import("./roomFormats/groupDraft.server");
        const closed = await moveGroupDraft(client, { room, gameIndex: gameIndexOf(room), state: group, active: waitingOn, phaseStart, at: nowIso() });
        if (closed) await recordDraftRounds(client, room.id);
        return { ok: true };
      }
      const { draftFillDue, draftStateOf, draftTurnMs } = await import("./roomFormats/draft");
      const state = draftStateOf(room.format_state);
      if (!state || !draftFillDue(elapsed, draftTurnMs(state))) return { ok: true };
      const { takeDraftStep } = await import("./roomFormats/draft.server");
      const closed = await takeDraftStep(client, { room, state, choice: null, at: nowIso() });
      if (closed) await recordDraftRounds(client, room.id);
      return { ok: true };
    }

    if (room.phase === "draft_reveal") {
      const { DRAFT_REVEAL_MS, draftRevealMs, draftStateOf } = await import("./roomFormats/draft");
      const { groupDraftOf, groupLineupMs } = await import("./roomFormats/groupDraft");
      const group = groupDraftOf(room.format_state);
      const two = draftStateOf(room.format_state);
      const revealMs = group ? groupLineupMs(group.lineup?.length ?? 0) : two ? draftRevealMs(two) : DRAFT_REVEAL_MS;
      if (elapsed < revealMs) return { ok: true };
      const startAt = new Date(phaseStart + revealMs).toISOString();
      const { error } = await moveTimedPhase(client, room.id, round, "draft_reveal", stamp, "starting", startAt);
      if (error) throw dbError(error, "duel");
      return { ok: true };
    }

    // The underdog's pick and the Mystery reveal (stage 9 PR 3): the 10 s pick closes on the wheel's fallback; each
    // wheel's reveal runs its fixed length, then the round's title as usual.
    if (room.phase === "underdog") {
      const { underdogDue } = await import("./roomFormats/extras");
      if (!underdogDue(elapsed)) return { ok: true };
      const { closeUnderdog } = await import("./roomFormats/extras.server");
      await closeUnderdog(client, room.id, null, nowIso());
      return { ok: true };
    }

    if (room.phase === "underdog_reveal" || room.phase === "mystery_reveal") {
      const { WHEEL_REVEAL_MS } = await import("./roomFormats/extras");
      if (elapsed < WHEEL_REVEAL_MS) return { ok: true };
      const titleAt = new Date(phaseStart + WHEEL_REVEAL_MS).toISOString();
      const { error } = await moveTimedPhase(client, room.id, round, room.phase, stamp, "round_title", titleAt);
      if (error) throw dbError(error, "duel");
      return { ok: true };
    }

    if (room.phase === "starting") {
      if (elapsed < prepareMs(room)) return { ok: true };
      // Fixed deadlines preserve the same title position after reconnects.
      const titleAt = new Date(phaseStart + prepareMs(room)).toISOString();
      const { error } = await moveTimedPhase(client, room.id, round, "starting", stamp, "round_title", titleAt);
      if (error) throw dbError(error, "duel");
      return { ok: true };
    }

    if (room.phase === "round_title") {
      if (elapsed < titleMs(room)) return { ok: true };
      const introAt = new Date(phaseStart + titleMs(room)).toISOString();
      const { error } = await moveTimedPhase(client, room.id, round, "round_title", stamp, "intro", introAt);
      if (error) throw dbError(error, "duel");
      return { ok: true };
    }

    if (room.phase === "intro") {
      const allReady = elapsed < INTRO_WAIT_MS && allIntroReady(stillInPlayers(players, room.format_state), round, Date.now());
      // A round played live has its 3-2-1 on its own court, once both players are there: their Ready opens it at once.
      if (allReady && !isLiveRound(puzzle)) {
        await startIntroCountdown(client, room, round);
        return { ok: true };
      }
      // With the pace the round is moved on during the 3-2-1, and starts as it ends: every phone has it by
      // GO, where it used to ask only then and hold "1" until the answer was back. A live round has no 3-2-1 here.
      const early = pacedRoom(room) && !isLiveRound(puzzle) && elapsed < INTRO_MS;
      if (elapsed >= INTRO_MS - (early ? PACE_GO_EARLY_MS : 0) || allReady) {
        const at = await setPhase(client, room.id, round, "intro", "puzzle", early ? new Date(phaseStart + INTRO_MS).toISOString() : undefined);
        if (at)
          await recordRoomEvent(client, {
            duel_id: room.id,
            game_index: gameIndexOf(room),
            round_number: round,
            event: "round_started",
            at,
          });
        if (at)
          recordEvents(
            waitingOn.map((p) => ({
              event: "game_started" as const,
              playerId: p.user_id,
              game: puzzle?.type ?? null,
              mode: "room" as const,
              roomId: room.id,
              props: { round, level: puzzleLevel(puzzle) },
            })),
          );
        // A round played live: who plays it, on what terms and by when is fixed now (live/attempt/).
        if (at && isLiveRound(puzzle))
          await (await import("@/lib/live/attempt/attempt.server")).attemptOf(client, { ...room, phase: "puzzle", phase_started_at: at });
      }
      return { ok: true };
    }

    // A round played live ends with its match, or once no result can come any more; never on this clock (live/attempt/).
    if (room.phase === "puzzle" && isLiveRound(puzzle)) {
      await (await import("@/lib/live/attempt/attempt.server")).liveRoundPending(client, room, Date.now());
      return { ok: true };
    }

    if (room.phase === "puzzle") {
      const slots = await answeredSlots(client, room.id, round);
      const answered = waitingOn.filter((p) => slots.has(p.player_slot)).length;
      // Everyone in, or the clock (arcade rounds wait a little longer for a late run, but not for players who are away,
      // the rooms audit's F3): roomClose.ts.
      const missing = waitingOn.filter((p) => !slots.has(p.player_slot));
      const missingAllAway = missing.length > 0 && missing.every((p) => !isHere(p, Date.now()));
      const reason = puzzleCloseReason(puzzle, elapsed, answered, waitingOn.length, missingAllAway);
      if (reason) {
        const at = await setPhase(client, room.id, round, "puzzle", "reveal");
        if (at)
          await recordRoomEvent(client, {
            duel_id: room.id,
            game_index: gameIndexOf(room),
            round_number: round,
            event: "round_ended",
            reason,
            at,
          });
      }
      return { ok: true };
    }

    if (room.phase === "reveal") {
      // The room's own reveal length (Joe, 5 Dec 2026: "Your run", then "Room", neither quick): roomRevealMs, after
      // "Round over" in a room with the moments (momentTimings.ts).
      if (elapsed >= revealPhaseMs(room, puzzle)) {
        await setPhase(client, room.id, round, "reveal", "result");
        await markInactivity(client, room.id, round, room.format_state);
      }
      return { ok: true };
    }

    if (room.phase === "winner_reveal") {
      // Timer-driven only: the host cannot skip the reveal. Its length is the scene's (stage 8 PR 3: rows, podiums,
      // the blank count, the names), worked out from the stored results exactly as every phone does.
      if (elapsed < WINNER_REVEAL_MS) return { ok: true };
      const stored = orThrow(await readRoomResults(client, room.id), "winner reveal results");
      // A rated match's room waits as a Total score room whatever its column says (roomScoring.server.ts).
      const revealMs =
        (await scoringModeFor(client, room)) === "total"
          ? winnerRevealMsFor(players, stored ?? [], round)
          : placeSeatsOf(room.puzzles_public[0]) !== undefined
            ? winnerRevealMsFor(players, stored ?? [], round, roomScoringMode(room), roomTieRounds(room.puzzles_public))
            : winnerRevealMsFor(players, stored ?? [], round, roomScoringMode(room));
      if (elapsed < revealMs) return { ok: true };
      orThrow(await finishAfterWinnerReveal(client, room.id, round), "finish room");
      return { ok: true };
    }

    // The host's Next: never from a host who has left, nor in a rated or tournament room, whose host is only the player
    // dealt slot 1 (26 Dec 2026).
    const hostNext = data.hostNext === true && context.userId === room.host_user_id && !playerHasLeft(caller) && !(await isMatchRoom(client, room.id));

    if (!isContinuePhase(room.phase)) return { ok: true };
    // The timer is the most a between-round screen waits; it ends early once
    // every connected active player has tapped Continue.
    const finalRound = room.phase === "result" && round >= (room.round_count ?? TOTAL_ROUNDS);
    // A lead change plays before the standings (momentTimings.ts), so their timer starts after it.
    if (room.phase === "standings" && elapsed >= STANDINGS_MS && momentsOf(room.selected_categories))
      elapsed -= leadChange(room, players, orThrow(await readRoomResults(client, room.id), "lead change results") ?? [])?.ms ?? 0;
    if (!betweenScreenDue(room.phase, elapsed, players, round, Date.now(), hostNext, finalRound))
      return { ok: true };
    if (!(await endDecidedMatch(client, room, round))) await leaveBetweenRoundScreen(client, room, round);
    return { ok: true };
  });

export type { SubmitExtra };

/**
 * Checks the answer against the stored puzzle content and scores it on the
 * server. Clients never send `is_correct` or `score`.
 */
export const submitAnswerFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { roomId: string; roundNumber: number; answer: string; msRemaining: number; extra?: SubmitExtra; clientVersion?: string; inputType?: string }) => {
    const b = record(input);
    return compact({ roomId: text(b["roomId"], ID_MAX, "roomId"), roundNumber: whole(b["roundNumber"], 0, COUNT_MAX, "roundNumber"), answer: text(b["answer"], ANSWER_MAX, "answer"), msRemaining: numIn(b["msRemaining"], -NUMBER_MAX, NUMBER_MAX, "msRemaining"), extra: maybe(b["extra"], (x) => sizedRecord(x, EXTRA_MAX, "extra")) as SubmitExtra | undefined, clientVersion: optional(b["clientVersion"], (x) => text(x, SHORT_MAX, "clientVersion")), inputType: optional(b["inputType"], (x) => text(x, SHORT_MAX, "inputType")) });  })
  .handler(async ({ data, context }) => {
    // Before any read of the database: a slow one never makes an answer late.
    const arrivedAt = Date.now();
    const client = await db();
    const player = await requireParticipant(client, data.roomId, context.userId);
    if (playerHasLeft(player)) return { ok: false as const, message: LEFT_PLAYER_MESSAGE };
    const room = await getRoom(client, data.roomId);

    // Log only: grading never depends on the client's version.
    const staleNote = staleSubmissionNote(
      "submit_answer",
      data.clientVersion,
      `room ${room.id}, round ${data.roundNumber}, slot ${player.player_slot}`,
    );
    if (staleNote) console.warn(staleNote);

    // A knocked-out player (stage 9 PR 4) watches: they play no more rounds.
    if (isKnockedOut(knockoutStateOf(room.format_state), player.player_slot, data.roundNumber - 1))
      return { ok: false as const, message: "You’re out of this room’s knockout. Watch the rest from here." };

    // Late answers are taken through the reveal phase, never once others' answers are readable.
    if (!acceptsAnswers(room, data.roundNumber)) {
      return { ok: false as const, message: "That round is over." };
    }
    // The round still takes this player's answer. Before the grading, which can be slow.
    await signOfLife(client, room.id, context.userId);

    const existing = await readStoredResultId(client, room.id, player.player_slot, data.roundNumber);
    orThrow(existing, "stored result");
    if (existing.data) return { ok: true as const, alreadySubmitted: true };

    const pub = room.puzzles_public[data.roundNumber - 1];
    if (!pub) return { ok: false as const, message: "That round is over." };
    const priv = (await privatePuzzles(client, room.id))[data.roundNumber - 1];
    const puzzle: PuzzleData = mergePuzzle(pub, priv);

    // A round played live is stored by the live server's call alone (src/lib/live/field/settle.server.ts, crowd/settle.server.ts).
    if (liveFieldOf(puzzle) || crowdFieldOf(puzzle)) return { ok: false as const, message: "This round is scored by the match itself." };

    // The same grade practice gives, timed by the server's receipt (roomGrade.server.ts).
    const { gradeRoomAnswer } = await import("./roomGrade.server");
    const { gradeSeen } = await import("./roomGrade.server");
    // A match dealt with the fair-play rule (fairRule.ts): what was played in time, timed from the round's own start.
    const { fairAnswer, runStillOwesMs } = await import("./fairPlay.server");
    const fair = await fairAnswer(client, room, player.player_slot, data.roundNumber, puzzle, data, arrivedAt);
    // A paced round is stored during its 3-2-1 (momentTimings.ts PACE_GO_EARLY_MS): nothing arrives before it starts.
    const receivedAt = Math.max(Date.now(), room.phase === "puzzle" ? Date.parse(room.phase_started_at ?? "") || 0 : 0);
    // What the live check was really asked counts, whatever list is sent (askedMoves.server.ts). A fair-play round holds its
    // own record for the games it keeps attempts of (attempts.server.ts), and that one alone decides there.
    const { askedKey, gradedAnswerFor } = await import("./askedMoves.server");
    const { attemptsOf } = await import("./attempts.server");
    const answer =
      fair && attemptsOf(puzzle, "") !== null
        ? fair.answer
        : await gradedAnswerFor(client, askedKey.room(room.id, gameIndexOf(room), data.roundNumber, player.player_slot), puzzle, fair ? fair.answer : data.answer);
    let grade = fair
      ? gradeSeen(puzzle, { ...fair, answer, arrivedMs: fair.arrivedMs - fair.startMs }, fair.seen, fair.asked)
      : gradeRoomAnswer(puzzle, { phase: room.phase, phaseStartedAt: room.phase_started_at ?? room.round_started_at, nowMs: receivedAt }, answer, data.msRemaining, data.extra);
    // The arcade wall-clock trial (log only, src/lib/round/wallClock.ts): an answer in the puzzle phase, timed from it.
    if (room.phase === "puzzle") {
      const { noteSlowArcadeRun } = await import("@/lib/round/wallClock.server");
      noteSlowArcadeRun({ mode: "room", puzzle, startMs: room.phase_started_at ? Date.parse(room.phase_started_at) : null, nowMs: receivedAt, roomId: room.id, playerId: context.userId });
      // The early-arrival trial (L8, log only): a run that arrived before its own play could have finished.
      const { noteEarlyArcadeRun } = await import("@/lib/round/wallClock.server");
      noteEarlyArcadeRun({ mode: "room", puzzle, startMs: room.phase_started_at ? Date.parse(room.phase_started_at) : null, nowMs: receivedAt, extra: grade.graded.extra as Record<string, unknown> | null | undefined, roomId: room.id, playerId: context.userId });
    }
    // Under the rule a run counts once its own length has passed: the phone is told how long is left and sends it again.
    const owesMs = fair ? runStillOwesMs(puzzle, fair, grade.graded.extra as Record<string, unknown> | null | undefined) : 0;
    if (fair && owesMs > 0) {
      if (!fair.late) return { ok: false as const, message: "That run isn’t over yet.", waitMs: Math.ceil(owesMs) };
      grade = gradeRoomAnswer(puzzle, fair.receipt, "", 0);
    }
    const { graded, clamped, serverMs, msLeft } = grade;
    if (clamped) {
      console.warn(
        `submit_answer: time claim ${data.msRemaining}ms beyond server ${Math.round(serverMs)}ms (room ${room.id}, round ${data.roundNumber})`,
      );
    }
    // The stored result's columns come from the round engine (src/lib/round/result.ts), the same as an async round's.
    const { error } = await insertRoundResult(client, {
      duel_id: room.id,
      player_slot: player.player_slot,
      round_number: data.roundNumber,
      ...resultColumns(graded),
      extra: asJson(graded.extra),
    });
    if (error && error.code !== UNIQUE_VIOLATION) throw dbError(error, "duel");
    // How it was played (touch, mouse, keyboard), beside the stored result; best effort, never graded.
    if (!error) {
      const { recordInputType } = await import("./inputType.server");
      await recordInputType(client, "round_results", { duel_id: room.id, player_slot: player.player_slot, round_number: data.roundNumber }, data.inputType);
      const { puzzleTimeLimitMs } = await import("./catalogue");
      recordEvents({
        event: "game_finished",
        playerId: context.userId,
        game: puzzle.type,
        mode: "room",
        score: graded.score,
        completed: graded.isCorrect,
        durationMs: playedMs(puzzleTimeLimitMs(puzzle), msLeft, graded.extra as Record<string, unknown> | null | undefined),
        roomId: room.id,
        inputType: data.inputType,
        props: { round: data.roundNumber, level: puzzleLevel(puzzle) },
      });
    }
    // The live "finished" ping: only the round number, after the result is stored, and only for a
    // finish before the buzzer (finishedPing.server.ts, buzzer.ts): never a time-out or a late answer.
    if (finishedBeforeBuzzer(puzzle, room.phase, msLeft)) await markSubmitted(client, player.id, data.roundNumber);

    // Answering again brings a player who had gone quiet back into the room.
    if (player.status !== "active") {
      // The answer is stored: a failure here must not say it wasn't (getting ready for the next round brings them back).
      // Never one who left while it was being graded (setPlayerStatus leaves a left seat alone).
      await setPlayerStatus(client, player.id, "active").catch(() => undefined);
    }

    /**
     * The round is over the moment the last active player's answer lands — no
     * waiting for the clock. `setPhase` is guarded on the round and the phase it
     * moves away from, so this and a timer expiry arriving together cannot
     * double-advance.
     */
    const players = await getPlayers(client, room.id);
    const waitingOn = activePlayers(players, room.format_state).length || 1;
    const answered = await activeAnsweredCount(client, room.id, data.roundNumber, players, room.format_state);
    if (answered >= waitingOn) {
      const at = await setPhase(client, room.id, data.roundNumber, "puzzle", "reveal");
      if (at)
        await recordRoomEvent(client, {
          duel_id: room.id,
          game_index: gameIndexOf(room),
          round_number: data.roundNumber,
          event: "round_ended",
          reason: "all_answered",
          at,
        });
    }
    return { ok: true as const };
  });

/**
 * "READY" on the round intro. Stored per player per round so a refresh comes
 * back with the right state, and the round starts as soon as every active
 * player is in.
 */
export const readyUpFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { roomId: string; roundNumber: number }) => {
    const b = record(input);
    return { roomId: text(b["roomId"], ID_MAX, "roomId"), roundNumber: whole(b["roundNumber"], 0, COUNT_MAX, "roundNumber") };
  })
  .handler(async ({ data, context }) => {
    const client = await db();
    const player = await requireParticipant(client, data.roomId, context.userId);
    if (playerHasLeft(player)) return { ok: true as const };
    const room = await getRoom(client, data.roomId);
    const round = data.roundNumber;
    if (room.status !== "in_progress" || room.current_round !== round || room.phase !== "intro") {
      return { ok: true as const };
    }

    await signOfLife(client, room.id, context.userId);
    orThrow(await markIntroReady(client, player.id, round), "intro ready");

    const players = await getPlayersSeen(client, room.id);
    // A live round has its count on its own court: the phones' next tick opens it (advancePhaseFn).
    if (!isLiveRound(room.puzzles_public[round - 1]) && allIntroReady(stillInPlayers(players, room.format_state), round, Date.now())) await startIntroCountdown(client, room, round);
    return { ok: true as const };
  });

/** "I'm ready" in the lobby, asked for while the room's TV has the game show (docs/live/tv-show.md). It is shown; the host still starts. */
export const lobbyReadyFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { roomId: string }) => ({ roomId: text(record(input)["roomId"], ID_MAX, "roomId") }))
  .handler(async ({ data, context }) => {
    const client = await db();
    const player = await requireParticipant(client, data.roomId, context.userId);
    const room = await getRoom(client, data.roomId);
    const shown = TV_SHOW_ENABLED && room.status === "waiting" && !playerHasLeft(player) && (await (await import("@/lib/tv/show/door.server")).roomHasShow(client, room.id, Date.now()));
    if (shown) orThrow(await markLobbyReady(client, player.id, LOBBY_READY, new Date().toISOString()), "lobby ready");
    return { ok: true as const };
  });

/**
 * A veto (stage 9 PR 2): a tap marks the player's veto (changeable), Lock in fixes it. Only during the veto's window,
 * only a shown game, only a player still in; the server keeps who vetoed what to itself and deletes it at the close.
 * When the last player still in locks in, the phones' next tick closes it (advancePhaseFn, the one close path).
 */
export const castVetoFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { roomId: string; game: string; lock?: boolean }) => {
    const b = record(input);
    return compact({
      roomId: text(b["roomId"], ID_MAX, "roomId"),
      game: text(b["game"], SHORT_MAX, "game"),
      lock: optional(b["lock"], (x) => bool(x, "lock")),
    });
  })
  .handler(async ({ data, context }) => {
    const client = await db();
    const player = await requireParticipant(client, data.roomId, context.userId);
    if (playerHasLeft(player)) return { ok: false as const, message: "You’ve left this room." };
    const { VETO_CAST_GRACE_MS, VETO_MS } = await import("./roomFormats/veto");
    const { castRoomVeto } = await import("@/lib/data/roomChoices.server");
    const { data: cast, error } = await castRoomVeto(client, {
      roomId: data.roomId,
      userId: context.userId,
      choice: data.game,
      lock: data.lock === true,
      windowMs: VETO_MS + VETO_CAST_GRACE_MS,
    });
    if (error) throw dbError(error, "duel");
    if (cast === "closed") return { ok: false as const, message: "The veto has closed." };
    if (cast === "locked") return { ok: false as const, message: "Your veto is locked in." };
    if (cast !== "ok") return { ok: false as const, message: "That game isn’t in the veto." };
    return { ok: true as const };
  });

/**
 * The underdog's pick (stage 9 PR 3): only last place, only during the 10 s (and the cast grace), only one of the three
 * dealt options. The pick closes at once; the wheel's reveal shows it to everyone.
 */
export const pickUnderdogFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { roomId: string; game: string }) => {
    const b = record(input);
    return { roomId: text(b["roomId"], ID_MAX, "roomId"), game: text(b["game"], SHORT_MAX, "game") };
  })
  .handler(async ({ data, context }) => {
    const client = await db();
    const player = await requireParticipant(client, data.roomId, context.userId);
    if (playerHasLeft(player)) return { ok: false as const, message: "You’ve left this room." };
    const room = await getRoom(client, data.roomId);
    const { UNDERDOG_GRACE_MS, UNDERDOG_MS, underdogStateOf } = await import("./roomFormats/extras");
    const underdog = underdogStateOf(room.format_state);
    const stamp = room.phase_started_at ?? room.round_started_at;
    const elapsed = stamp ? Date.now() - Date.parse(stamp) : 0;
    if (room.phase !== "underdog" || !underdog || elapsed > UNDERDOG_MS + UNDERDOG_GRACE_MS)
      return { ok: false as const, message: "The pick has closed." };
    if (underdog.chooser !== player.player_slot) return { ok: false as const, message: "Only last place chooses." };
    const { closeUnderdog, underdogOptionsFor } = await import("./roomFormats/extras.server");
    const options = await underdogOptionsFor(client, room, player.player_slot);
    if (!options?.includes(data.game as PuzzleType)) return { ok: false as const, message: "That game isn’t one of the three." };
    await closeUnderdog(client, room.id, data.game, nowIso());
    return { ok: true as const };
  });

/**
 * A 1v1 draft's ban or pick (stage 9 PR 5): only the player whose turn it is, only during the turn's 15 s (and the
 * grace), only a game still open. The step lands at once (both phones see it); the fourth closes the draft.
 *
 * In a draft of three or more (groupDraft.ts) everyone chooses at once: a tap is the player's ban or pick and can change,
 * `lock` fixes it, and the phones' next tick moves the draft on once all are in (advancePhaseFn).
 */
export const castDraftFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { roomId: string; game: string; lock?: boolean }) => {
    const b = record(input);
    return compact({
      roomId: text(b["roomId"], ID_MAX, "roomId"),
      game: text(b["game"], SHORT_MAX, "game"),
      lock: optional(b["lock"], (x) => bool(x, "lock")),
    });
  })
  .handler(async ({ data, context }) => {
    const client = await db();
    const player = await requireParticipant(client, data.roomId, context.userId);
    if (playerHasLeft(player)) return { ok: false as const, message: "You’ve left this room." };
    const room = await getRoom(client, data.roomId);
    const { GROUP_GRACE_MS, groupDraftOf, groupWindowMs } = await import("./roomFormats/groupDraft");
    const group = groupDraftOf(room.format_state);
    if (group) {
      const { castRoomDraft } = await import("@/lib/data/roomChoices.server");
      const windowMs = groupWindowMs(group.step) + GROUP_GRACE_MS;
      const { data: cast, error } = await castRoomDraft(client, { roomId: room.id, userId: context.userId, choice: data.game, lock: data.lock === true, windowMs });
      if (error) throw dbError(error, "duel");
      if (cast === "closed") return { ok: false as const, message: "Time’s up for that one." };
      if (cast === "locked") return { ok: false as const, message: "You’re locked in." };
      if (cast !== "ok") return { ok: false as const, message: "That game isn’t in the draft." };
      return { ok: true as const };
    }
    const { DRAFT_GRACE_MS, draftLeft, draftStateOf, draftTurn, draftTurnMs } = await import("./roomFormats/draft");
    const state = draftStateOf(room.format_state);
    const turn = state ? draftTurn(state) : null;
    const stamp = room.phase_started_at ?? room.round_started_at;
    const elapsed = stamp ? Date.now() - Date.parse(stamp) : 0;
    if (room.phase !== "draft" || !state || !turn || elapsed > draftTurnMs(state) + DRAFT_GRACE_MS)
      return { ok: false as const, message: "That turn has closed." };
    if (turn.slot !== player.player_slot) return { ok: false as const, message: "It’s not your turn." };
    if (!draftLeft(state).includes(data.game as PuzzleType))
      return { ok: false as const, message: "That game isn’t open in the draft." };
    const { takeDraftStep } = await import("./roomFormats/draft.server");
    const closed = await takeDraftStep(client, { room, state, choice: data.game, at: nowIso() });
    if (closed) await recordDraftRounds(client, room.id);
    return { ok: true as const };
  });

/** Beta recording (G1 archive) once a draft closes: the three rounds it kept, as startRoomFn records any other room's. */
async function recordDraftRounds(client: Db, roomId: string): Promise<void> {
  const kept = await getRoom(client, roomId);
  const { puzzleTimeLimitMs } = await import("./catalogue");
  await recordRoundRecords(
    client,
    roomId,
    roundRecords(kept.puzzles_public as unknown as (Record<string, unknown> & { type: string })[], (p) =>
      puzzleTimeLimitMs(p as unknown as PuzzleData),
    ),
  );
}

/** The underdog's three options, for last place's phone only (stage 9 PR 3); null for anyone else. */
export const underdogOptionsFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { roomId: string }) => {
    const b = record(input);
    return { roomId: text(b["roomId"], ID_MAX, "roomId") };
  })
  .handler(async ({ data, context }) => {
    const client = await db();
    const player = await requireParticipant(client, data.roomId, context.userId);
    if (playerHasLeft(player)) return { options: null };
    const room = await getRoom(client, data.roomId);
    const { underdogOptionsFor } = await import("./roomFormats/extras.server");
    return { options: await underdogOptionsFor(client, room, player.player_slot) };
  });

/** A receipt can bring the common deadline forward, never push it back.
 * A stale phase, duplicate receipt or lost packet simply uses the bound. */
export const pageDrawnFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { roomId: string; roundNumber: number; phase: string; stamp: string }) => {
    const b = record(input);
    return {
      roomId: text(b["roomId"], ID_MAX, "roomId"),
      roundNumber: whole(b["roundNumber"], 1, COUNT_MAX, "roundNumber"),
      phase: text(b["phase"], SHORT_MAX, "phase"),
      stamp: text(b["stamp"], SHORT_MAX, "stamp"),
    };
  })
  .handler(async ({ data, context }) => {
    const client = await db();
    const player = await requireParticipant(client, data.roomId, context.userId);
    const { phase, roundNumber, stamp } = data;
    if (phase !== "reveal" && phase !== "standings") return;
    const [players, first] = await Promise.all([getPlayers(client, data.roomId), getRoom(client, data.roomId)]);
    if (!readingRoom(first) || first.current_round !== roundNumber || first.phase !== phase ||
        !first.phase_started_at || Date.parse(first.phase_started_at) !== Date.parse(stamp)) return;
    const seats = activePlayers(players, first.format_state).map((p) => p.player_slot);
    const before = phase === "reveal"
      ? settleMs(first, first.puzzles_public[roundNumber - 1]) + handMs(first)
      : leadChange(first, players, orThrow(await readRoomResults(client, first.id), "reading lead") ?? [])?.ms ?? 0;
    const start = Date.parse(stamp) + before;
    for (let attempt = 0; attempt < seats.length; attempt++) {
      const room = attempt ? await getRoom(client, first.id) : first;
      if (room.status !== "in_progress" || room.current_round !== roundNumber ||
          room.phase !== phase || room.phase_started_at !== first.phase_started_at) return;
      const next = withPageReceipt(room, phase, player.player_slot, seats, Date.now() - start);
      if (!next) return;
      if (orThrow(await saveReadingReceipt(client, room, next), "page receipt")?.length) {
        // Record activity after committing the deadline. As with Continue,
        // this is a no-op for casual rooms, the only ones stamped today.
        await signOfLife(client, room.id, context.userId);
        return;
      }
    }
  });

/**
 * "Continue" on the round results or standings. Stored per player as a rising
 * mark (roomFlow.continueMark) so a refresh comes back with the right state;
 * the screen moves on as soon as every connected active player is in, and
 * never later than its timer.
 */
export const continueFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { roomId: string; roundNumber: number; phase: string }) => {
    const b = record(input);
    return { roomId: text(b["roomId"], ID_MAX, "roomId"), roundNumber: whole(b["roundNumber"], 0, COUNT_MAX, "roundNumber"), phase: text(b["phase"], SHORT_MAX, "phase") };
  })
  .handler(async ({ data, context }) => {
    const client = await db();
    const player = await requireParticipant(client, data.roomId, context.userId);
    // A player who left has nothing to continue (26 Dec 2026): Continue brings back only one who went quiet.
    if (playerHasLeft(player)) return { ok: true as const };
    const room = await getRoom(client, data.roomId);
    const round = data.roundNumber;
    if (
      room.status !== "in_progress" ||
      room.current_round !== round ||
      !isContinuePhase(room.phase) ||
      room.phase !== data.phase
    ) {
      return { ok: true as const };
    }
    // Before the mark, which is dated now: a player back after the grace is looked at as they were.
    await signOfLife(client, room.id, context.userId);
    await recordContinue(client, player.id, round, room.phase);

    const players = await getPlayersSeen(client, room.id);
    if (allContinued(players, round, room.phase, Date.now()) && !(await endDecidedMatch(client, room, round)))
      await leaveBetweenRoundScreen(client, room, round);
    return { ok: true as const };
  });

/**
 * "Finish now": the last player still here ends the game. Everyone who had
 * left or dropped out is stored as left, and the room finishes outside the
 * winner reveal, which is how screens recognise a forfeit (roomFlow.endedByForfeit).
 * Stored rounds and scores are untouched.
 */
export const finishNowFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { roomId: string }) => ({ roomId: uuid(record(input)["roomId"], "roomId") }))
  .handler(async ({ data, context }) => {
    const client = await db();
    await requireParticipant(client, data.roomId, context.userId);
    const room = await getRoom(client, data.roomId);
    const players = await getPlayersSeen(client, room.id);
    // Rated matches and tournament rooms (Arena duels, the Category Cup, the Championship) play on to their own end.
    const { isRatedRoom } = await import("@/lib/rated/rated.server");
    const { isTournamentRoom } = await import("@/lib/tournaments/tournaments.server");
    const refusal = await finishNowRefusal(room.id, {
      rated: (id) => isRatedRoom(client, id),
      tournament: (id) => isTournamentRoom(client, id),
    });
    if (refusal) return { ok: false as const, message: refusal };
    const result = await finishGame(client, room, players, context.userId, Date.now());
    if (!result.ok) return { ok: false as const, message: result.message };
    return { ok: true as const };
  });

export const heartbeatFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { roomId: string; live?: string[] }) => {
    const b = record(input);
    // `live`: the live games this phone can play (live/match/phoneWord.ts). Never sent while live games are off.
    return { roomId: text(b["roomId"], ID_MAX, "roomId"), live: optional(b["live"], (v) => listOf(v, LIVE_WORD_MAX, (x, f) => text(x, 40, f), "live")) };
  })
  .handler(async ({ data, context }) => {
    // Speed fix 3: the heartbeat no longer reaches every phone through realtime; its reply carries the room's
    // last-seen times instead (presence.server.ts), and only to a player of the room.
    if (!isUuid(data.roomId)) return { ok: true as const };
    const client = await db();
    // Someone with no seat in the room moves nothing on in it (26 Dec 2026); a seat that can't be read waits for the next beat.
    const { data: seat } = await readPlayer(client, data.roomId, context.userId);
    if (!seat) return { ok: true as const };
    if (data.live && liveDealing()) await (await import("@/lib/live/match/deal.server")).noteLivePhone(client, data.roomId, seat.player_slot, data.live, Date.now());
    // A rated match's leavers are found on every heartbeat (W3b, Joe 12 Nov 2026); ordinary rooms: nothing. Looked at
    // before this beat is stored (26 Dec 2026): if both phones had gone, the first one back doesn't win by being first.
    const { reviewRatedRoom } = await import("@/lib/rated/rated.server");
    await reviewRatedRoom(client, data.roomId, Date.now());
    const seen = await recordHeartbeat(client, data.roomId, context.userId, nowIso());
    if (!seen) return { ok: true as const };
    // Keyed by each player's public id for the phone (Security C1b): never an account id.
    const { seenForPhone } = await import("./presence.server");
    // The TV as the show (5 Dec 2026): a TV attached with its sound on takes the room's own sounds (tvShow.ts).
    const { tvAttachedFor } = await import("@/lib/tv/tv.server");
    const tv = await tvAttachedFor(client, data.roomId, Date.now()).catch(() => false);
    // A player who left hears nothing of who is still there.
    const shown = await seenForPhone(client, data.roomId, seen, context.userId);
    if (!shown) return { ok: true as const };
    // The show channel (docs/live/server-plan.md section 13): a TV is showing the room, so the phone opens its line. Off: nothing said.
    const show = (SHOW_CHANNEL_ENABLED || TV_SHOW_ENABLED) && (await (await import("@/lib/live/show/app.server")).showWanted(client, data.roomId, Date.now()).catch(() => false)) && (await (await import("@/lib/tv/show/door.server")).roomOnChannel(client, data.roomId, Date.now()));
    // And that TV is the game show (docs/live/tv-show.md): the phones leave it the room's reveals and its pace.
    const stage = show && TV_SHOW_ENABLED && (await (await import("@/lib/tv/show/door.server")).roomHasShow(client, data.roomId, Date.now()));
    // The room's host is let in (live/match/door.server.ts): its phones say what they can play live. Any other room: nothing said.
    const live = !!liveDealing()?.door && (await (await import("@/lib/live/match/door.server")).roomLetIn(client, data.roomId, Date.now()));
    return { ok: true as const, seen: shown, tv, ...(show ? { show: true as const } : {}), ...(stage ? { stage: true as const } : {}), ...(live ? { live: true as const } : {}) };
  });

/**
 * The answer for one round — only ever returned once that round has ended.
 * Other players' answers only once late answers stop (reveal.server.ts).
 */
export const revealAnswerFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { roomId: string; roundNumber: number }) => {
    const b = record(input);
    return { roomId: text(b["roomId"], ID_MAX, "roomId"), roundNumber: whole(b["roundNumber"], 0, COUNT_MAX, "roundNumber") };
  })
  .handler(async ({ data, context }) => {
    const client = await db();
    const me = await requireParticipant(client, data.roomId, context.userId);
    const room = await getRoom(client, data.roomId);
    // The game goes on without a player who left: its answers are theirs only once it is over (as the room's rows are,
    // public.is_duel_participant).
    if (playerHasLeft(me) && room.status !== "finished") return { ok: false as const, message: LEFT_PLAYER_MESSAGE };
    await signOfLife(client, room.id, context.userId);
    return loadRoundReveal(client, room, data.roundNumber, me.player_slot);
  });

/**
 * "Play again": atomically reset this room; keep the code and archive its winner.
 */
/* ------------------------------------------------- the friendly best of 3 (stage 8 PR 10, series.ts) */

const SERIES_CARRIES_ON = "Your best of 3 carries on: tap Next game.";

/** The finished room's series with its current game recorded (series.ts recordGame), and that game's winner by slot. */
async function seriesContext(client: Db, room: DuelRow) {
  const players = await getPlayers(client, room.id);
  const here = present(players);
  // Read or refused, never empty: a missing result would make this game a draw in the stored series for good.
  const rows = (orThrow(await readRoomResults(client, room.id), "series results") ?? []) as RoundResultRow[];
  const game = room.tournament_history?.length ?? 0;
  let winner: number | null = null;
  const forfeit = forfeitOutcome(room, players);
  if (forfeit) winner = forfeit.winner.player_slot;
  else if (players.length === 2) {
    const [a, b] = [players[0]!.player_slot, players[1]!.player_slot];
    const o = duelOutcome(rows, a, b, roomTieRounds(room.puzzles_public), roomScoringMode(room), room.round_count ?? TOTAL_ROUNDS);
    winner = o === "win" ? a : o === "loss" ? b : null;
  }
  let series = readSeries(room.series);
  if (series && seriesActive(series)) {
    series = recordGame(series, game, winner);
    // A player who left before it was decided ends it: it counts for nothing.
    if (seriesActive(series) && series.slots.some((slot) => !here.some((p) => p.player_slot === slot))) series = endSeries(series);
  }
  return { series, players, here, game, winner };
}

/** Why this room can't hold a friendly best of 3, or null. */
async function seriesRefusal(client: Db, room: DuelRow, here: DuelPlayerRow[], players: DuelPlayerRow[]): Promise<string | null> {
  if (room.status !== "finished" || room.disbanded_at) return "The game has to finish first.";
  if (players.length !== 2 || here.length !== 2) return "Best of 3 is for two players.";
  const { isRatedRoom } = await import("@/lib/rated/rated.server");
  if (await isRatedRoom(client, room.id)) return "Ranked matches use Rematch.";
  const { isTournamentRoom } = await import("@/lib/tournaments/tournaments.server");
  const { isBigEventRoom } = await import("@/lib/tournaments/eventsFlow.server");
  if ((await isTournamentRoom(client, room.id)) || (await isBigEventRoom(client, room.id))) return "Tournament matches carry on from the event.";
  return null;
}

/** Plays the series' next game: Play again, then Start, both as the room's host (the same reset and deal as theirs). */
async function startSeriesGame(client: Db, room: DuelRow): Promise<{ ok: true } | { ok: false; message: string }> {
  const host = room.host_user_id;
  if (!host) return { ok: false, message: "Can’t start the next game." };
  const again = await playAgainFor(client, room.id, host, true);
  if (!again.ok) return again;
  const started = await startRoomFor(client, room.id, host);
  return started.ok ? { ok: true } : started;
}

const seriesStart = (v: unknown): SeriesStart | null => (v === "counts" || v === "level" ? v : null);

/** Best of 3 from the two-player final: either player offers; the other has SERIES_OFFER_MS to answer. */
export const offerSeriesFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { roomId: string; start?: SeriesStart }) => {
    const b = record(input);
    return compact({ roomId: text(b["roomId"], ID_MAX, "roomId"), start: optional(b["start"], (x) => oneOf(x, ["counts", "level"] as const, "start")) });
  })
  .handler(async ({ data, context }) => {
    const client = await db();
    const me = await requireParticipant(client, data.roomId, context.userId);
    if (playerHasLeft(me)) return { ok: false as const, message: LEFT_PLAYER_MESSAGE };
    const room = await getRoom(client, data.roomId);
    const ctx = await seriesContext(client, room);
    const refusal = await seriesRefusal(client, room, ctx.here, ctx.players);
    if (refusal) return { ok: false as const, message: refusal };
    const now = Date.now();
    const current = ctx.series;
    if (seriesActive(current)) return { ok: false as const, message: SERIES_CARRIES_ON };
    if (offerOpen(current, now)) {
      if (current.by === me.player_slot) return { ok: true as const };
      return { ok: false as const, message: "They’ve asked you first: answer their offer." };
    }
    const start = seriesStart(data.start);
    if (offerNeedsStart(me.player_slot, ctx.winner) && !start) return { ok: false as const, message: "Choose how it starts." };
    const other = ctx.here.find((p) => p.player_slot !== me.player_slot)!;
    const offer = makeOffer({ by: me.player_slot, to: other.player_slot, game: ctx.game, firstWinner: ctx.winner, start, now });
    const { data: written, error } = await writeRoomSeries(client, room.id, asJson(offer));
    if (error) throw dbError(error, "series");
    if (!written) return { ok: false as const, message: "The game has to finish first." };
    return { ok: true as const };
  });

/** The other player's answer: accept (with the start, when game 1's loser decides it) or Not now. */
export const answerSeriesFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { roomId: string; accept: boolean; start?: SeriesStart }) => {
    const b = record(input);
    return compact({
      roomId: text(b["roomId"], ID_MAX, "roomId"),
      accept: bool(b["accept"], "accept"),
      start: optional(b["start"], (x) => oneOf(x, ["counts", "level"] as const, "start")),
    });
  })
  .handler(async ({ data, context }) => {
    const client = await db();
    const me = await requireParticipant(client, data.roomId, context.userId);
    if (playerHasLeft(me)) return { ok: false as const, message: LEFT_PLAYER_MESSAGE };
    const room = await getRoom(client, data.roomId);
    const ctx = await seriesContext(client, room);
    const offer = ctx.series;
    if (!offerOpen(offer, Date.now()) || offer.to !== me.player_slot) return { ok: false as const, message: "That offer has run out." };
    if (!data.accept) {
      const { error } = await writeRoomSeries(client, room.id, asJson({ ...offer, state: "declined" }));
      if (error) throw dbError(error, "series");
      return { ok: true as const };
    }
    const refusal = await seriesRefusal(client, room, ctx.here, ctx.players);
    if (refusal) return { ok: false as const, message: refusal };
    const start = seriesStart(data.start);
    if (answerNeedsStart(offer) && !start) return { ok: false as const, message: "Choose how it starts." };
    const { data: written, error } = await writeRoomSeries(client, room.id, asJson(acceptOffer(offer, start)));
    if (error) throw dbError(error, "series");
    if (!written) return { ok: false as const, message: "That offer has run out." };
    return startSeriesGame(client, room);
  });

/** A best of 3 being played: records the game just finished and, unless that decided it, starts the next. */
export const nextSeriesGameFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { roomId: string }) => {
    const b = record(input);
    return { roomId: text(b["roomId"], ID_MAX, "roomId") };
  })
  .handler(async ({ data, context }) => {
    const client = await db();
    const me = await requireParticipant(client, data.roomId, context.userId);
    if (playerHasLeft(me)) return { ok: false as const, message: LEFT_PLAYER_MESSAGE };
    const room = await getRoom(client, data.roomId);
    if (room.status !== "finished") return { ok: true as const };
    const ctx = await seriesContext(client, room);
    const before = readSeries(room.series);
    if (!ctx.series || !before || before.state !== "active") return { ok: false as const, message: "There’s no best of 3 to carry on." };
    if (JSON.stringify(ctx.series) !== JSON.stringify(before)) {
      const { error } = await writeRoomSeries(client, room.id, asJson(ctx.series));
      if (error) throw dbError(error, "series");
    }
    if (!seriesActive(ctx.series)) return { ok: true as const, decided: true as const };
    return startSeriesGame(client, room);
  });

export const rematchFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { roomId: string }) => {
    const b = record(input);
    return { roomId: text(b["roomId"], ID_MAX, "roomId") };
  })
  .handler(async ({ data, context }) => playAgainFor(await db(), data.roomId, context.userId));

/**
 * Play again (rematchFn), also run by the friendly best of 3 for the room's host before its next game (stage 8 PR 10):
 * exactly the same reset.
 */
async function playAgainFor(client: Db, roomId: string, userId: string, fromSeries = false) {
  const data = { roomId };
  const context = { userId };
  const me = await requireParticipant(client, data.roomId, context.userId);
  const room = await getRoom(client, data.roomId);
  // A best of 3 being played carries on through Next game (stage 8 PR 10); a decided one doesn't hold Play again up.
  if (!fromSeries && room.status === "finished") {
    const ctx = await seriesContext(client, room);
    if (seriesActive(ctx.series)) return { ok: false as const, message: SERIES_CARRIES_ON };
  }

  // The host's phone has gone (the rooms audit's F1): the player leading the room in their place (roomLeadKey: the
  // lowest seat still here once the host has been away AWAY_MS) may play again; they become the host just before the
  // reset, after every refusal below (rated and tournament rooms are never touched).
  let standIn = false;
  if (room.host_user_id !== context.userId) {
    const seen = await getPlayersSeen(client, room.id);
    const now = Date.now();
    standIn =
      !fromSeries &&
      room.status === "finished" &&
      me.status !== "left" &&
      !!room.host_user_id &&
      hostAway(room, seen, now) &&
      seen.find((p) => isSeat(p, roomLeadKey(room, seen, now)))?.user_id === context.userId;
    if (!standIn) return { ok: false as const, message: "Waiting for the host to play again." };
  }
  // A rated match's room (wave 3, W3b) is never played again: its rematch is a new rated match (ratedRematchFn).
  const { isRatedRoom } = await import("@/lib/rated/rated.server");
  if (await isRatedRoom(client, room.id)) return { ok: false as const, message: "Ranked matches use Rematch." };
  // A Category Cup or Championship match's room (wave 4, W4c) is never played again: the event pairs the next match.
  const { isBigEventRoom } = await import("@/lib/tournaments/eventsFlow.server");
  if (await isBigEventRoom(client, room.id)) {
    const { BIG_EVENT_PLAY_AGAIN_LINE } = await import("@/lib/tournaments/eventRules");
    return { ok: false as const, message: BIG_EVENT_PLAY_AGAIN_LINE };
  }
  // An Arena duel's room (wave 4, W4b) is never played again: the next duel comes from the Arena.
  const { isTournamentRoom } = await import("@/lib/tournaments/tournaments.server");
  if (await isTournamentRoom(client, room.id)) return { ok: false as const, message: "Arena duels carry on from the Arena." };
  // A host who left (and forfeited) can't restart: the reset removes left players.
  if (me.status === "left") return { ok: false as const, message: "You left this game." };
  // Everything the reset clears is read first: a failed read stops here, before the host moves or anything is cleared.
  const resultRows = orThrow(await readRoomResults(client, room.id), "play again results");
  const roomPlayers = await getPlayers(client, room.id);
  if (standIn) {
    const { data: moved, error: moveError } = await handOverFinishedRoom(client, room.id, room.host_user_id!, context.userId);
    if (moveError) throw dbError(moveError, "duel");
    if (!moved) return { ok: false as const, message: "Waiting for the host to play again." };
  }
  // A forfeit's outcome, worked out before the reset clears statuses and results.
  const forfeit = forfeitRecord(room, roomPlayers, (resultRows ?? []) as RoundResultRow[]);
  // tieRev 1 rooms: the saved winner is the standings' winner (tie-break time, not slot).
  const tieWinner = forfeit
    ? null
    : tieWinnerRecord(room, roomPlayers, (resultRows ?? []) as RoundResultRow[]);
  // A drawn game also keeps everyone who shared first, so the lobby can say so.
  const drawn = tieWinner ? drawnFirst(room, roomPlayers, (resultRows ?? []) as RoundResultRow[]) : null;
  if (tieWinner && drawn) tieWinner.drawn = drawn;
  // Play again keeps everyone's colour: store the ones still shown from the slot first (resolved
  // with the players who left, as every phone shows them; those rows go with the reset).
  if (await hasLookColumns(client)) await persistAutoColours(client, roomPlayers);
  // The reset and the winner's history entry in one transaction (play_again_with_winner): both happen or neither does.
  const winner = forfeit ? forfeitEntry(forfeit) : tieWinner ? { winner: tieWinner.winner, score: tieWinner.score, ...(drawn ? { drawn } : {}) } : null;
  const together = winner ? await restartRoomAs(client, room.id, context.userId, asJson(winner)) : null;
  const atOnce = together !== null && !isMissingRelation(together.error);
  // No winner to correct, or a database without that function yet: the reset alone, and the entry written after it.
  const { data: restarted, error } = atOnce ? together : await restartRoom(client, room.id, context.userId);
  if (error) throw dbError(error, "play again");
  if (!restarted) return { ok: false as const, message: "Can’t play again just yet." };
  await clearSubmitted(client, room.id);
  // A removal holds for its own game (13 Nov 2026), and so does its lock; the host's own lock stays.
  if (room.join_lock === "removed") orThrow(await setJoinLock(client, room.id, null, "removed"), "room lock");
  if (atOnce) return { ok: true as const, roomId: room.id, roomCode: room.room_code };
  if (forfeit && !(await recordForfeitInHistory(client, room.id, forfeit)))
    console.warn(`[rematch] room=${room.room_code}: forfeit winner not recorded in history`);
  if (tieWinner && !(await recordTieWinnerInHistory(client, room.id, tieWinner)))
    console.warn(`[rematch] room=${room.room_code}: standings winner not recorded in history`);
  return { ok: true as const, roomId: room.id, roomCode: room.room_code };
}

/**
 * Word puzzles: checks one submitted word or rung while the round is running. The
 * dictionary stays on the server; only the verdict travels back.
 */
export const checkWordFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { roomId: string; roundNumber: number; word: string; found: string[]; path?: number[] }) => {
    const b = record(input);
    return compact({ roomId: text(b["roomId"], ID_MAX, "roomId"), roundNumber: whole(b["roundNumber"], 0, COUNT_MAX, "roundNumber"), word: text(b["word"], WORD_MAX, "word"), found: listOf(b["found"], FOUND_MAX, (x, f) => text(x, WORD_MAX, f), "found"), path: optional(b["path"], (x) => listOf(x, PATH_MAX, (y, f) => whole(y, -COUNT_MAX, COUNT_MAX, f), "path")) });  })
  .handler(async ({ data, context }) => {
    const client = await db();
    const me = await requireParticipant(client, data.roomId, context.userId);
    if (playerHasLeft(me)) return { valid: false as const, points: 0, word: "", reason: LEFT_PLAYER_MESSAGE };
    const { ROOM_CHECK_LIMIT, withinRateLimit } = await import("./rateLimit.server");
    const [allowed, room] = await Promise.all([
      withinRateLimit(client, context.userId, ROOM_CHECK_LIMIT),
      getRoom(client, data.roomId),
    ]);
    if (!allowed) return { valid: false as const, points: 0, word: "", reason: ROOM_CHECK_BUSY_MESSAGE };

    // Only while the puzzle is live: during the reveal a lagging player could
    // otherwise keep probing the private solution before sending a late answer.
    if (
      room.status !== "in_progress" ||
      room.current_round !== data.roundNumber ||
      room.phase !== "puzzle"
    ) {
      return { valid: false as const, points: 0, word: "", reason: "That round is over." };
    }
    await signOfLife(client, room.id, context.userId);
    const pub = room.puzzles_public[data.roundNumber - 1];
    const found = Array.isArray(data.found) ? data.found.slice(0, 200).map(String) : [];

    if (pub?.type === "letterwheel") {
      const priv = (await privatePuzzles(client, room.id))[data.roundNumber - 1];
      const puzzle = mergePuzzle(pub, priv);
      if (puzzle.type !== "letterwheel") return { valid: false as const, points: 0, word: "" };
      const { checkLetterWheelWord } = await import("./letterWheel");
      const { isWord } = await import("./dictionary.server");
      const word = String(data.word ?? "").trim().toLowerCase();
      return checkLetterWheelWord(puzzle.words ?? [], word, found, word.length >= 3 && isWord(word));
    }
    if (pub?.type === "wordsearch") {
      // Matched against the private placements; only the verdict goes back.
      const priv = (await privatePuzzles(client, room.id))[data.roundNumber - 1];
      const puzzle = mergePuzzle(pub, priv);
      if (puzzle.type !== "wordsearch") return { valid: false as const, points: 0, word: "" };
      const { checkLookoutSpacing, LOOKOUT_SPACE } = await import("./wordPlay/lookout");
      const { checkLookoutClues, LOOKOUT_CLUE, usesLookoutClues, withLookoutClue } = await import("./wordPlay/lookoutClues");
      if (usesLookoutClues(puzzle) && (data.word === LOOKOUT_SPACE || data.word === LOOKOUT_CLUE)) return checkLookoutClues(puzzle, data.word, found, Array.isArray(data.path) ? data.path.map(Number) : []);
      if (data.word === LOOKOUT_SPACE) return checkLookoutSpacing(puzzle, found, Array.isArray(data.path) ? data.path.map(Number) : []);
      const { checkWordSearchPath, wsRowsOf, checkLookoutHint, LOOKOUT_HINT } = await import("./wordSearch");
      if (data.word === LOOKOUT_HINT) return checkLookoutHint(puzzle, found);
      const path = Array.isArray(data.path) ? data.path.slice(0, 16).map(Number) : [];
      return withLookoutClue(puzzle, found, checkWordSearchPath(puzzle.placements ?? [], puzzle.size, path, found, puzzle.bonus, wsRowsOf(puzzle)));
    }
    if (pub?.type === "wordhunt") {
      const { checkWordHuntPath } = await import("./wordHunt.server");
      const path = Array.isArray(data.path) ? data.path.slice(0, 16).map(Number) : [];
      return checkWordHuntPath(pub.grid, path, found, wordHuntMinLength(pub));
    }
    if (pub?.type === "tilegrid") {
      if (usesWordPlay(pub, "tilegrid")) return (await import("./wordPlay/interlock.server")).checkInterlockWord(pub, String(data.word ?? ""));
      const { checkTileGridWord } = await import("./tileGrid.server");
      return checkTileGridWord(String(data.word ?? ""));
    }
    if (pub?.type === "wordslide") {
      const { checkWordSlideRow } = await import("./wordSlide.server");
      return checkWordSlideRow(String(data.word ?? ""), wordSlideSize(pub));
    }
    if (!pub || pub.type !== "wordsmith") {
      return { valid: false as const, points: 0, word: "", reason: "Not this round." };
    }

    if (usesWordPlay(pub, "wordsmith")) return (await import("./wordPlay/nucleus.server")).checkNucleusWord(pub, String(data.word ?? ""), found);
    const { checkWordsmithWord } = await import("./wordsmith.server");
    return checkWordsmithWord(pub.letters, String(data.word ?? ""), found, pub.wordsmithRev, wordsmithMinLength(pub));
  });

/**
 * Strikeout, Cryptogrid and Swapword: replays the player's moves so far against
 * the private puzzle and returns only what the board may show next.
 */
export const checkMovesFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { roomId: string; roundNumber: number; moves: string }) => {
    const b = record(input);
    return { roomId: text(b["roomId"], ID_MAX, "roomId"), roundNumber: whole(b["roundNumber"], 0, COUNT_MAX, "roundNumber"), moves: text(b["moves"], ANSWER_MAX, "moves") };
  })
  .handler(async ({ data, context }) => {
    const client = await db();
    const me = await requireParticipant(client, data.roomId, context.userId);
    if (playerHasLeft(me)) return null;
    const { ROOM_CHECK_LIMIT, withinRateLimit } = await import("./rateLimit.server");
    const [allowed, room] = await Promise.all([
      withinRateLimit(client, context.userId, ROOM_CHECK_LIMIT),
      getRoom(client, data.roomId),
    ]);
    if (!allowed) return null;
    if (room.status === "in_progress" && room.current_round === data.roundNumber) await signOfLife(client, room.id, context.userId);
    // Word Thief once this round's puzzle phase is over for everyone (its reveal, result or standings): only the best
    // words the letters held, for the loss on the board (thiefAfterView). Never before: the letters stay on the server.
    // The reveal still takes a late answer, so there only a player whose own answer is stored gets them.
    if (
      room.status === "in_progress" &&
      room.current_round === data.roundNumber &&
      (room.phase === "reveal" || room.phase === "result" || room.phase === "standings") &&
      room.puzzles_public[data.roundNumber - 1]?.type === "wordthief"
    ) {
      if (room.phase === "reveal") {
        const mine = await readStoredResultId(client, room.id, me.player_slot, data.roundNumber);
        orThrow(mine, "stored result");
        if (!mine.data) return null;
      }
      const priv = (await privatePuzzles(client, room.id))[data.roundNumber - 1];
      const { thiefAfterView } = await import("./wordThief.server");
      const { isWordThiefPuzzle } = await import("./wordThief");
      const merged = mergePuzzle(room.puzzles_public[data.roundNumber - 1]!, priv);
      // Under the fair-play rule, not before this player's own answer is in or play has closed (fairPlay.server.ts).
      const { maySeeSolution } = await import("./fairPlay.server");
      if (!(await maySeeSolution(client, room, me.player_slot, data.roundNumber, merged, Date.now()))) return null;
      return isWordThiefPuzzle(merged) && merged.letters ? thiefAfterView(merged) : null;
    }
    if (
      room.status !== "in_progress" ||
      room.current_round !== data.roundNumber ||
      room.phase !== "puzzle"
    )
      return null;
    const pub = room.puzzles_public[data.roundNumber - 1];
    if (!pub || (pub.type !== "strikeout" && pub.type !== "codeword" && pub.type !== "swapword" && pub.type !== "wordthief" && pub.type !== "codebreaker" && !(pub.type === "bomb" && pub.bombInstant) && !(pub.type === "safe" && pub.safeRev))) return null;
    const priv = (await privatePuzzles(client, room.id))[data.roundNumber - 1];
    const { askedKey, checkAskedMoves } = await import("./askedMoves.server");
    const { withoutBestWords } = await import("./wordThief");
    // The round's clock on the server (Word Thief's dripped letters): the puzzle phase's own start, as the phone's clock.
    const stamp = room.phase_started_at ?? room.round_started_at;
    const startMs = stamp ? Date.parse(stamp) : NaN;
    const puzzle = mergePuzzle(pub, priv);
    // Under the fair-play rule the attempts are kept before the answer goes back (attempts.server.ts).
    const { keepAttempts } = await import("./fairPlay.server");
    if (!(await keepAttempts(client, { duelId: room.id, userId: context.userId, round: data.roundNumber, puzzle, moves: data.moves, arrivedMs: Date.now() }))) return null;
    const key = askedKey.room(room.id, gameIndexOf(room), data.roundNumber, me.player_slot);
    return withoutBestWords(await checkAskedMoves(client, key, puzzle, data.moves, Number.isFinite(startMs) ? Date.now() - startMs : null));
  });

