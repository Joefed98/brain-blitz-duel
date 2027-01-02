import { supabase } from "@/integrations/supabase/client";
import { inputTypeField } from "@/lib/inputType";
import { APP_BUILD_ID } from "@/lib/appVersion";
import { trackSubmission } from "@/lib/appUpdate";
import { POLICIES, fetchFor, supabaseRead } from "@/lib/net/request";
import { liveInvited, liveWordIn, liveWordReady } from "@/lib/live/match/phoneWord";
import { showKnowsTv, showTvSays, showWantedFor } from "@/lib/live/show/phoneShow";
import { setRoomSoundsOnTv } from "@/lib/tv/tvSoundGate";
import {
  readOwnAnswers,
  readRoomById,
  readRoomByCode,
  readReleasedRounds,
  readRoundBrief,
  readRoomPlayers,
  readRoomResultRows,
} from "@/lib/data/roomReads";

import {
  advancePhaseFn,
  answerSeriesFn,
  nextSeriesGameFn,
  offerSeriesFn,
  castVetoFn,
  pickUnderdogFn,
  underdogOptionsFn,
  castDraftFn,
  checkWordFn,
  checkMovesFn,
  createRoomFn,
  heartbeatFn,
  joinRoomFn,
  leaveRoomFn,
  continueFn,
  pageDrawnFn,
  lobbyReadyFn,
  finishNowFn,
  roomPreviewFn,
  readyUpFn,
  rematchFn,
  lockRoomFn,
  removePlayerFn,
  revealAnswerFn,
  setPlayerLookFn,
  setRoomModesFn,
  setRoomSettingsFn,
  disbandRoomFn,
  checkHostPresenceFn,
  startRoomFn,
  submitAnswerFn,
  type SubmitExtra,
} from "./duel.functions";
import { commitPlayFn } from "./fairPlay.functions";
import type { MovesView } from "./moves";
import type { CommitPayload } from "./playCommits";
import { RunNotOverError } from "./roomSend";
import type { SeriesStart } from "./series";
import type { PuzzleType } from "./types";
import { OwnAnswers, ROOM_RESULT_COLUMNS, type RoomResultRow } from "./roomResults";
import type { LinkRoomState } from "./roomLink";
import { ensureSession } from "./session";
import { rememberLook, rememberedLook, type PlayerLook } from "./playerLook";
import type { DuelPlayerRow, DuelRow, PuzzleData, RoundResultRow, RoundRevealData } from "./types";
import type { PuzzleCategory } from "./types";
import type { RoomSettings } from "./roomSettings";
import { roomKind, type RoomKind } from "@/lib/party/kind";
import type { ScoringMode } from "./scoringMode";

export class DuelError extends Error {}

/* -------------------------------------------------------------------------- */
/*  Reads — row level security limits these to rooms this device is part of     */
/* -------------------------------------------------------------------------- */

export async function fetchDuelByCode(roomCode: string): Promise<DuelRow | null> {
  const { data, error } = await supabaseRead((signal) =>
    readRoomByCode(supabase, roomCode.toUpperCase(), signal),
  );
  if (error) throw new DuelError(error.message);
  return data ?? null;
}

export async function fetchDuelById(duelId: string): Promise<DuelRow | null> {
  const { data, error } = await supabaseRead((signal) => readRoomById(supabase, duelId, signal));
  if (error) throw new DuelError(error.message);
  return data ?? null;
}

/**
 * The room's released rounds, in order, as far as they run unbroken from round 1 (Security C1a: a new room's rounds are
 * readable one at a time, from each round's intro). [] when none are, or the read fails (the next phase change asks again).
 */
export async function fetchReleasedRounds(duelId: string): Promise<PuzzleData[]> {
  try {
    const { data, error } = await supabaseRead((signal) => readReleasedRounds(supabase, duelId, signal));
    if (error || !data) return [];
    const out: PuzzleData[] = [];
    for (const row of [...data].sort((a, b) => a.round_number - b.round_number)) {
      if (row.round_number !== out.length + 1 || !row.puzzle || typeof row.puzzle !== "object") break;
      out.push(row.puzzle as PuzzleData);
    }
    return out;
  } catch {
    return [];
  }
}

/** What a match's intro may say about its round before the deal is out (fairRule.ts); null for every other room. */
export async function fetchRoundBrief(duelId: string, round: number): Promise<PuzzleData | null> {
  try {
    const { data } = await supabaseRead((signal) => readRoundBrief(supabase, duelId, round, signal));
    return data?.brief && typeof data.brief === "object" ? (data.brief as PuzzleData) : null;
  } catch {
    return null;
  }
}

export async function fetchPlayers(duelId: string): Promise<DuelPlayerRow[]> {
  const { data, error } = await supabaseRead((signal) => readRoomPlayers(supabase, duelId, signal));
  if (error) throw new DuelError(error.message);
  return data ?? [];
}

/** This device's own stored answers, fetched once a row (roomResults.ts). */
const ownAnswers = new OwnAnswers();

/**
 * The room's results: every row's scores, verdicts, times and `extra`, without the stored answers (an arcade
 * run's input log; roomResults.ts), plus `mySlot`'s own answers, each fetched once.
 */
export async function fetchResults(duelId: string, mySlot: number | null): Promise<RoundResultRow[]> {
  const { data, error } = await supabaseRead((signal) =>
    readRoomResultRows(supabase, duelId, ROOM_RESULT_COLUMNS, signal),
  );
  if (error) throw new DuelError(error.message);
  const rows: RoomResultRow[] = data ?? [];
  const missing = ownAnswers.missing(rows, mySlot);
  if (missing.length > 0) {
    const own = await supabaseRead((signal) => readOwnAnswers(supabase, missing, signal));
    // A failed fetch leaves those answers out this time (the next refetch asks again).
    if (!own.error) ownAnswers.remember(own.data ?? []);
  }
  return ownAnswers.attach(rows, mySlot);
}

/* -------------------------------------------------------------------------- */
/*  Writes — every one goes through a server function                          */
/* -------------------------------------------------------------------------- */

export async function createRoom(displayName: string, /** Chosen from the three pictures; left out without them. */ kind?: RoomKind): Promise<{ roomCode: string }> {
  await ensureSession();
  // The colour and icon this device last chose, used when free (playerLook.ts).
  const result = await createRoomFn({ data: { displayName, look: rememberedLook(), ...(kind ? { kind } : {}) } });
  return { roomCode: result.roomCode };
}

export async function joinRoomByCode(
  roomCode: string,
  displayName: string,
  /** How the player got here: the home screen's code boxes or a room link (beta recording only). */
  via?: "code" | "link",
): Promise<{ roomCode: string }> {
  await ensureSession();
  const result = await joinRoomFn({
    data: { roomCode, displayName, look: rememberedLook(), ...(via ? { via } : {}) },
  });
  // A refused name carries the backend's three suggestions (names.server.ts) for the screen to offer.
  if (!result.ok) throw Object.assign(new DuelError(result.message), { suggestions: "suggestions" in result ? result.suggestions : undefined });
  return { roomCode: result.roomCode };
}

export async function startRoom(roomId: string): Promise<void> {
  const result = await startRoomFn({ data: { roomId } });
  if (!result.ok) throw new DuelError(result.message);
}

export async function setRoomModes(
  roomId: string,
  categories: PuzzleCategory[],
): Promise<void> {
  const result = await setRoomModesFn({ data: { roomId, categories } });
  if (!result.ok) throw new DuelError(result.message);
}

/**
 * Host only, in the lobby: the room's categories and round count (roomSettings.ts) and, once the room row has the
 * column, its scoring (scoringMode.ts; left out before the migration).
 */
export async function setRoomSettings(roomId: string, settings: RoomSettings, scoring?: ScoringMode): Promise<void> {
  const kind = roomKind(settings);
  const result = await setRoomSettingsFn({
    data: {
      roomId,
      picks: [...settings.picks],
      rounds: settings.rounds,
      level: settings.level ?? "normal",
      // Sent only for a format other than Classic with no extras (stage 9), so today's requests are unchanged.
      ...(settings.format ? { mode: settings.format.mode, extras: [...settings.format.extras] } : {}),
      ...(scoring ? { scoring } : {}),
      ...(settings.joulz !== undefined ? { joulz: settings.joulz } : {}),
      // Sent for a room that has a kind, every time: a save without it leaves an ordinary room.
      ...(kind ? { kind, ...(settings.party ? { showLastRound: settings.party.showLastRound } : {}) } : {}),
    },
  });
  if (!result.ok) throw new DuelError(result.message);
}

/** In the lobby: change my colour and/or icon; the device remembers the choice for the next room. */
export async function setPlayerLook(roomId: string, look: Partial<PlayerLook>): Promise<void> {
  const result = await setPlayerLookFn({ data: { roomId, ...look } });
  if (!result.ok) throw new DuelError(result.message);
  rememberLook(look);
}

export async function disbandRoom(roomId: string): Promise<void> {
  const result = await disbandRoomFn({ data: { roomId } });
  if (!result.ok) throw new DuelError(result.message);
}

export async function checkHostPresence(roomId: string): Promise<void> {
  await checkHostPresenceFn({ data: { roomId }, fetch: fetchFor(POLICIES.step) });
}

export async function removePlayer(roomId: string, slot: number): Promise<void> {
  const result = await removePlayerFn({ data: { roomId, slot } });
  if (!result.ok) throw new DuelError(result.message);
}

/** Host only: locks the room to new players, or opens it. */
export async function lockRoom(roomId: string, locked: boolean): Promise<void> {
  const result = await lockRoomFn({ data: { roomId, locked } });
  if (!result.ok) throw new DuelError(result.message);
}

/** `playOn`: leaving in the middle of a round, which never ends the game for the others, whoever leaves. */
export async function leaveRoom(roomId: string, playOn = false): Promise<void> {
  await leaveRoomFn({ data: { roomId, ...(playOn ? { playOn } : {}) } });
}

export async function advancePhase(roomId: string, hostNext = false): Promise<void> {
  await advancePhaseFn({ data: { roomId, hostNext }, fetch: fetchFor(POLICIES.step) });
}

export async function submitAnswer(params: {
  duelId: string;
  roundNumber: number;
  answer: string;
  msRemaining: number;
  extra?: SubmitExtra;
}): Promise<void> {
  // The build id lets the server log answers from stale copies; no reload starts
  // while the answer is on its way.
  const reply = await trackSubmission(
    submitAnswerFn({
      data: {
        roomId: params.duelId,
        roundNumber: params.roundNumber,
        answer: params.answer,
        msRemaining: params.msRemaining,
        extra: params.extra ?? {},
        clientVersion: APP_BUILD_ID,
        ...inputTypeField(),
      },
      // A send past its limit fails like a dropped one, so the room's sender sends it again (roomSend.ts).
      fetch: fetchFor(POLICIES.submit),
    }),
  );
  // Early for its own run (fairRule.ts): the sender sends the same answer again when the time has passed.
  if (reply && "waitMs" in reply && typeof reply.waitMs === "number") throw new RunNotOverError(reply.waitMs);
}

/** The play so far, kept by the server while the round runs (playCommits.ts). */
export async function commitPlay(payload: CommitPayload): Promise<void> {
  const { duelId, ...rest } = payload;
  await commitPlayFn({ data: { roomId: duelId, ...rest }, fetch: fetchFor(POLICIES.commit) });
}

/** A veto (stage 9 PR 2): a tap marks it, Lock in fixes it. The server's refusal, or null when it counted. */
export async function castVeto(roomId: string, game: string, lock: boolean): Promise<string | null> {
  const reply = (await castVetoFn({ data: { roomId, game, lock }, fetch: fetchFor(POLICIES.step) })) as
    | { ok: true }
    | { ok: false; message: string }
    | null;
  return reply && reply.ok === false ? reply.message : null;
}

/** The underdog's pick (stage 9 PR 3). The server's refusal, or null when it counted. */
export async function pickUnderdog(roomId: string, game: string): Promise<string | null> {
  const reply = (await pickUnderdogFn({ data: { roomId, game }, fetch: fetchFor(POLICIES.step) })) as
    | { ok: true }
    | { ok: false; message: string }
    | null;
  return reply && reply.ok === false ? reply.message : null;
}

/** A draft's ban or pick (stage 9 PR 5); in a room of three or more, `lock` fixes it. The server's refusal, or null when it counted. */
export async function castDraft(roomId: string, game: string, lock?: boolean): Promise<string | null> {
  const reply = (await castDraftFn({ data: { roomId, game, ...(lock === undefined ? {} : { lock }) }, fetch: fetchFor(POLICIES.step) })) as
    | { ok: true }
    | { ok: false; message: string }
    | null;
  return reply && reply.ok === false ? reply.message : null;
}

/** The underdog's three options, asked by last place's phone only (null for anyone else). */
export async function underdogOptions(roomId: string): Promise<PuzzleType[] | null> {
  const reply = (await underdogOptionsFn({ data: { roomId }, fetch: fetchFor(POLICIES.step) })) as { options: PuzzleType[] | null } | null;
  return reply?.options ?? null;
}

/** Tapping READY on the round intro. */
export async function readyUp(roomId: string, roundNumber: number): Promise<void> {
  await readyUpFn({ data: { roomId, roundNumber }, fetch: fetchFor(POLICIES.step) });
}

/**
 * This device's heartbeat. The reply carries the room's last-seen times by user id (presence.server.ts, Speed fix 3),
 * or none for a device that isn't one of the room's players.
 */
export async function heartbeat(roomId: string): Promise<Record<string, string> | null> {
  // Before a game: the live games this phone can play, so the room's rounds can be dealt live (null while they are off).
  const live = liveWordIn(roomId);
  const reply = (await heartbeatFn({ data: { roomId, ...(live ? { live } : {}) }, fetch: fetchFor(POLICIES.heartbeat) })) as { seen?: Record<string, string>; tv?: boolean; show?: true; stage?: true; live?: true };
  // The TV as the show (5 Dec 2026): while the room's TV plays the room's sounds, this phone keeps only its game's own.
  // The show channel says so itself, and sooner, while this phone has a line to it (live/show/phoneShow.ts).
  if (!showKnowsTv()) setRoomSoundsOnTv(reply?.tv === true);
  if (reply) showTvSays(reply.stage === true);
  if (reply?.show)
    void showWantedFor(roomId, () => import("@/lib/live/show/show.functions").then(({ showTicketFn }) => () => showTicketFn({ data: { roomId } })));
  // This room may be dealt live rounds (live/match/door.server.ts): this phone finds out what it can play, and says so at once.
  if (liveInvited(roomId, reply?.live === true)) void liveWordReady().then((some) => (some ? heartbeat(roomId) : null)).catch(() => null);
  return reply?.seen ?? null;
}

/** The correct answer for a finished round, fetched only at reveal time. */
export async function fetchRevealPuzzle(
  duelId: string,
  roundNumber: number,
): Promise<RoundRevealData | null> {
  const result = await revealAnswerFn({ data: { roomId: duelId, roundNumber }, fetch: fetchFor(POLICIES.read) });
  return result.ok ? (result.data as RoundRevealData) : null;
}

/** Word puzzles: asks the server whether one submitted word or rung counts. */
export async function checkWord(
  duelId: string,
  roundNumber: number,
  word: string,
  found: string[],
  path?: number[],
): Promise<{ valid: boolean; points: number; word: string; reason?: string; bonus?: boolean; stuck?: boolean }> {
  return checkWordFn({
    data: { roomId: duelId, roundNumber, word, found, path: path ?? [] },
    fetch: fetchFor(POLICIES.read),
  });
}

/** Strikeout, Cryptogrid and Swapword: the server's view of the board after these moves. */
export async function checkMoves(
  duelId: string,
  roundNumber: number,
  moves: string,
): Promise<MovesView | null> {
  return (await checkMovesFn({ data: { roomId: duelId, roundNumber, moves }, fetch: fetchFor(POLICIES.read) })) as MovesView | null;
}

/** "I'm ready", in the lobby of a room whose TV has the game show. */
export async function readyInLobby(roomId: string): Promise<void> {
  await lobbyReadyFn({ data: { roomId }, fetch: fetchFor(POLICIES.step) });
}

/** "Continue" on the round results or standings screen. */
export async function continueOn(
  roomId: string,
  roundNumber: number,
  phase: "result" | "standings",
): Promise<void> {
  await continueFn({ data: { roomId, roundNumber, phase }, fetch: fetchFor(POLICIES.step) });
}

/** The last player still in the game ends it as a win. */
export async function finishNow(roomId: string): Promise<void> {
  const result = await finishNowFn({ data: { roomId } });
  if (!result.ok) throw new DuelError(result.message);
}

export type RoomPreview =
  | { found: false }
  | {
      found: true;
      roomCode: string;
      state: LinkRoomState;
      /** No new player joins until the host opens it. */
      locked?: true;
      playerCount: number;
      maxPlayers: number;
    };

/** What a room link says to someone who is not in the room yet. */
export async function fetchRoomPreview(roomCode: string): Promise<RoomPreview> {
  await ensureSession();
  return (await roomPreviewFn({ data: { roomCode }, fetch: fetchFor(POLICIES.read) })) as RoomPreview;
}

/**
 * The friendly best of 3 (stage 8 PR 10, series.ts): offer it, answer an offer, or carry on to the next game. Each gives
 * back null on success or the server's line to show.
 */
export async function offerSeries(roomId: string, start?: SeriesStart): Promise<string | null> {
  const r = await offerSeriesFn({ data: start ? { roomId, start } : { roomId } });
  return r.ok ? null : r.message;
}
export async function answerSeries(roomId: string, accept: boolean, start?: SeriesStart): Promise<string | null> {
  const r = await answerSeriesFn({ data: start ? { roomId, accept, start } : { roomId, accept } });
  return r.ok ? null : r.message;
}
export async function nextSeriesGame(roomId: string): Promise<string | null> {
  const r = await nextSeriesGameFn({ data: { roomId } });
  return r.ok ? null : r.message;
}

/** Host only: resets this room for another tournament. */
export async function ensureRematch(roomId: string): Promise<{ roomCode: string }> {
  const result = await rematchFn({ data: { roomId } });
  if (!result.ok) throw new DuelError(result.message);
  return { roomCode: result.roomCode };
}

export async function pageDrawn(roomId: string, roundNumber: number, phase: "reveal" | "standings", stamp: string) {
  await pageDrawnFn({ data: { roomId, roundNumber, phase, stamp }, fetch: fetchFor(POLICIES.step) });
}
