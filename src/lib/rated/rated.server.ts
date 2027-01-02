/**
 * Rated play's server flow (wave 3, W3b; docs/rated/matchmaking-interface.md): the queue, live and recorded matches on
 * the rooms engine, recorded-run choice and playback, settling (W3a's recordRatedMatch once per match), live progress
 * with the hidden finish, and rematch. Server only; the phone reaches it through rated.functions.ts.
 *
 * Nothing here deals differently, grades, scores or stamps: a live match's rounds come from dealRoomRounds and
 * buildRoomPuzzles exactly as a settings room's do (Classic: today's live deal), a recorded match's are the stored run's
 * own puzzles, copied, and every score is the room's grading (submitAnswerFn) or the stored score of the run.
 */
import type { RatedMatchOutcome } from "@/lib/data/ratings";
import { modeLevel } from "@/lib/levels/modes";
import { puzzleLevel } from "@/lib/levels/levels";
import { toPublic } from "@/lib/identity/publicIds.server";
import { categoriesOfPicks, encodeRoomSettings, type RoomPick } from "@/lib/duel/roomSettings";
import { dealRoomRounds } from "@/lib/duel/roomDeal";
import { mergePuzzle, splitPuzzle } from "@/lib/duel/secrets";
import { generateRoomCode } from "@/lib/duel/puzzles";
import { puzzleTimeLimitMs } from "@/lib/duel/catalogue";
import { foundWaitMs, hasTape, stampMoments, stampTape, TAPE_MS } from "@/lib/duel/momentTimings";
import { DUEL_START_MS, ROUND_TITLE_MS } from "@/lib/duel/startPresentation";
import { tieRoundFor } from "@/lib/duel/tieBreak";
import { roundTimeUsedMs } from "@/lib/duel/scoring";
import { readLiveStoredAt } from "@/lib/data/live.server";
import { gameIndexOf } from "@/lib/duel/betaRecord.server";
import { isLiveRound, liveAbsence } from "@/lib/live/attempt/round";
import { liveFieldOf } from "@/lib/live/field/round";
import { rankedDealing } from "@/lib/live/match/rankedGames";
import { ukDayKey, ukDayWindow } from "@/lib/duel/daily";
import type { PuzzleData, RoundResultRow } from "@/lib/duel/types";
import { asJson, UNIQUE_VIOLATION, type Db, type Json } from "@/lib/data/db.server";
import { dbError, orThrow } from "@/lib/duel/dbError";
import { recordEvents } from "@/lib/data/events.server";
import { insertRoom, readDealOrigins, readRoom, startDealtRoom } from "@/lib/data/rooms.server";
import { readPlayers } from "@/lib/data/players.server";
import { readRoomResults } from "@/lib/data/results.server";
import { placeFactOf } from "@/lib/duel/placeRule";
import { finalRoundHeld } from "@/lib/replay/access";
import type { RecordedGameResult } from "./backend";
import {
  claimQueue,
  claimSettle,
  deleteClaimedEntry,
  deleteWaitingEntry,
  insertMatchPlayers,
  insertRatedMatch,
  insertRatedRuns,
  markSettled,
  readDailyAttemptSource,
  readFinishedDailyAttemptIds,
  readFinishedRoomIds,
  readFinishedRoomSource,
  readIsRatedTester,
  readLastRecordedOwner,
  readMatchPlayers,
  readOpenMatchIds,
  readRecentAborts,
  readRecentMisses,
  answerOffer,
  readProgress,
  readQueueEntry,
  readClaimed,
  readRatedMatch,
  readSettledLiveMatchesBetween,
  claimMatchEnd,
  endRatedRoom,
  endRunOutRoom,
  noteNoShowStays,
  markMatchPlayerLeft,
  markMatchPlayersGone,
  markRoomPlayersLeft,
  readRatedRoomIds,
  readDeletionRequested,
  readRatedRun,
  readRecentPracticeDeals,
  readRatedRuns,
  readRunUses,
  readWaitingNear,
  markQueueSeen,
  readMatchesLeft,
  readMatchesToSettle,
  reserveRematch,
  withdrawRematchAccepts,
  releaseClaim,
  releaseRematch,
  releaseSettle,
  useRun,
  writeProgress,
  writeQueueEntry,
  writeRematchAccept,
  readOwnAsyncRooms,
  readSeenDealOrigins,
  type RatedMatchPlayerRow,
  type RatedMatchRow,
  type RatedQueueRow,
} from "@/lib/data/rated.server";

import {
  BAND_MAX,
  REMATCH_WINDOW_MS,
  bandFor,
  bestPartner,
  chooseRecordedRun,
  FORMAT_GAMES,
  type Side,
  awaySinceMs,
  DEPARTURE_GRACE_MS,
  departureVerdict,
  droppedOut,
  type Departure,
  type DeparturePlayer,
  FORMAT_PLAYERS,
  gameVersionOf,
  gameWinner,
  isRatedChoice,
  isRatedFormat,
  matchClinched,
  matchOutcome,
  matchSettings,
  openOptions,
  opponentScoreHidden,
  RATED_GAME_MODE,
  RATED_SWITCHES,
  ratedOptionRefusal,
  ratedAccessFor,
  RECORDED_DAILY_USES,
  RECORDED_WINDOW_MS,
  recordedAgeLabel,
  recordedDue,
  recordedViewAt,
  rematchAgreed,
  rematchOpen,
  timelineValid,
  typeFitsChoice,
  type GameScores,
  type QueueEntry,
  type RatedChoice,
  type RatedFormat,
  type RatedSwitches,
  type RecordedCandidate,
  type RecordedGame,
  type RecordedSource,
  abortCooldown,
  type AbortCooldown,
  gamePlaces,
} from "./matchmaking";
import { stampLogRev } from "@/lib/duel/brokenLog";
import { stampFairRev } from "@/lib/duel/fairRule";
import { stampPlaceRev } from "@/lib/duel/placeRule";
import { RATED_ABORT_COOLDOWN, RATED_MISS_WAIT_MS } from "@/config/ratedConfig";
import { answerMatchOffer, offerMatch, offerNow, type OfferAnswer } from "./accept.server";
import { cooldownLine } from "./rules";
import { ratingsReady, toRatingsResult, type RatedSettlement, type SettledPlayer } from "./ratingsAdapter.server";
import { scoreTimeline } from "./timeline.server";
import { liveDark } from "@/lib/live/finalRound";
import { runTracks } from "./ghostTrack.server";
import { recordedGhostPart, type StoredGhostTrack } from "./recordedGhost";
import { rivalFromGhost, rivalPart, type StoredRivalTrack } from "./rivalTrack";
import { gradeFlagged } from "./practiceDeals.server";
import { repeatsSeen, seenContent, unseenRounds } from "./seenContent.server";
import { isRatedRoom, matchOfRoom } from "./ratedRoom.server";
import { guestEnergyName, ratedNameOf } from "./guestName.server";

export { isRatedRoom };

/* ------------------------------------------------------------------ shapes the phone gets */

export type RatedRefusalReason = "account" | "closed" | "option" | "banned" | "rate_limit" | "no_rating" | "in_match" | "cooldown";

export interface RatedStatus {
  account: boolean;
  open: boolean;
  options: { formats: RatedFormat[]; choices: RatedChoice[] };
  searching: { format: RatedFormat; choice: RatedChoice; joinedAtMs: number } | null;
  activeMatchId: string | null;
  /** The wait after set-up leaves (13 Nov 2026), while it runs: when it lifts (server ms) and the leaves counted. */
  cooldown: AbortCooldown | null;
}

export interface RatedMatchView {
  matchId: string;
  format: RatedFormat;
  choice: RatedChoice;
  gameMode: typeof RATED_GAME_MODE;
  kind: "live" | "recorded";
  roomId: string | null;
  roomCode: string | null;
  status: string;
  /**
   * `guest`: no account; `displayName` is then their generated energy name ("Swift Volt 48"), shown with a Guest tag.
   * `playerId` is the player's public id (Security C3), never their account id.
   */
  players: { playerId: string; slot: number; displayName: string; guest: boolean; ratingBefore: number; placement: boolean }[];
  recorded: {
    label: string;
    recordedAtMs: number;
    /** The run's owner's public id (Security C3). */
    ownerId: string;
    ownerName: string;
    /** The owner has no account: `ownerName` is their generated energy name, shown with a Guest tag. */
    ownerGuest: boolean;
    /** The owner's stored look per game (E1's `look` on the source's results; null for none). */
    look: (Json | null)[];
    fallback: boolean;
    /** The run's result in each game whose result is out, in order (never the last game's before the winner reveal). */
    results: RecordedGameResult[];
  } | null;
  rematchOf: string | null;
  /** When the room's Prepare to Duel starts, while it hasn't left it: "Opponent found" runs up to it (momentTimings.ts). */
  startsAtMs: number | null;
  /**
   * How the match ended when not by its games (Joe, 12 Nov 2026): `abort` (someone left during set-up: no result; the
   * players who stayed are searching again) or `forfeit` (away for more than 20 s: a loss for each leaver). Null while it
   * plays on or when it ends normally.
   */
  ending: { kind: "abort" | "forfeit"; leavers: PhoneLeaver[] } | null;
}

/** A leaver as a phone sees it: by public id (Security C3). */
export interface PhoneLeaver {
  playerId: string;
  at: string;
  step: string;
}

function phoneLeavers(leavers: readonly MatchLeaver[], ids: Map<string, string>): PhoneLeaver[] {
  return leavers.map(({ userId, ...l }) => ({ ...l, playerId: ids.get(userId) ?? "" }));
}

export type QueuePoll =
  | { state: "idle" }
  /** `recorded: "none"`: past 8 s with no recorded run that fits (rated audit F6, 24 Dec 2026); only a live player can come. */
  | { state: "searching"; waitedMs: number; band: number; recorded?: "none" }
  /** Matched, and asked to accept first (docs/rated/accept.md). Only a phone that said it knows the step is ever asked. */
  | OfferAnswer
  | { state: "found"; match: RatedMatchView };

export interface OpponentScore {
  round: number;
  score: number | null;
  finished: boolean;
  hidden: boolean;
}

/* ------------------------------------------------------------------ the stored recorded games */

/** A recorded match's opponent games as stored on the match (server only). */
interface StoredRecordedGame extends RecordedGame {
  timeMs: number;
  limitMs: number;
  /** The server's stored grade `extra` of this game (handed to W3a as the owner's gradeExtras; null for none). */
  extra?: Record<string, unknown> | null;
  /** A course game's position track (stage 3 PR 4, ghostTrack.server.ts): the recorded run's ghost. Absent for other games. */
  ghost?: StoredGhostTrack;
  /** A ranked race's whole run (2 Jan 2027, rivalTrack.ts): what its ghost plays. Absent for other games and older matches. */
  run?: StoredRivalTrack;
}

interface StoredRecorded {
  ownerName: string;
  /** No account: `ownerName` is their generated energy name, shown with a Guest tag. */
  ownerGuest?: boolean;
  games: StoredRecordedGame[];
  looks: (Json | null)[];
}

/** One stored round of a source run, ready to be a candidate (the puzzle merged, its result). */
interface SourceRound {
  puzzle: PuzzleData;
  score: number;
  msRemaining: number;
  reactionAvgMs: number | null;
  answer: string | null;
  look: Json | null;
  /** The server's replay flagged this stored result (`extra.flagged`): the run is never played against. */
  flagged: boolean;
  /** The server's stored grade `extra` (round_results / async_results.extra, or the practice grade's). */
  extra: Record<string, unknown> | null;
}

interface SourceRun {
  candidate: RecordedCandidate;
  ownerName: string;
  rounds: SourceRound[];
  /** The room whose deal the run played (rated and room runs); its deal origin is never one the viewer has played. */
  dealRoom?: string;
  /** The Daily the run played (Daily runs); never one the viewer has an attempt in. */
  dailyRoom?: string;
}

/* ------------------------------------------------------------------ helpers */

/** A stored grade `extra` as a plain object (null for none or anything else). */
function extraOf(extra: unknown): Record<string, unknown> | null {
  return extra && typeof extra === "object" && !Array.isArray(extra) ? (extra as Record<string, unknown>) : null;
}

const nowIso = (ms: number) => new Date(ms).toISOString();
const msOf = (iso: string | null | undefined) => (iso ? Date.parse(iso) : Number.NaN);

function ukDayStartIso(nowMs: number): string {
  return nowIso(ukDayWindow(ukDayKey(nowMs)).opensAt);
}

async function hasAccount(client: Db, userId: string): Promise<{ account: boolean; name: string | null }> {
  const { accountNameOf } = await import("@/lib/names/playerName.server");
  const name = await accountNameOf(client, userId);
  return { account: name !== null, name };
}

/** Who may queue (ratedAccessFor): everyone, guests included, once RATED_PLAY_FOR_EVERYONE is on; testers until then. */
async function isOpenTo(client: Db, userId: string, account: boolean, switches: RatedSwitches): Promise<boolean> {
  if (switches.forEveryone) return ratedAccessFor({ account, tester: false }, switches);
  if (!account) return false;
  const tester = orThrow(await readIsRatedTester(client, userId), "rated tester");
  return ratedAccessFor({ account, tester }, switches);
}

function recordedTiming({ puzzle, msRemaining, reactionAvgMs, score, extra }: SourceRound): { timeMs: number; finishMs: number | null; limitMs: number } {
  const limitMs = puzzleTimeLimitMs(puzzle);
  const row = { ms_remaining: msRemaining, reaction_avg_ms: reactionAvgMs, score, extra } as RoundResultRow;
  const timeMs = roundTimeUsedMs(row, tieRoundFor(puzzle));
  return { timeMs, finishMs: msRemaining > 0 ? Math.max(0, limitMs - msRemaining) : null, limitMs };
}

function toRecordedGame(round: SourceRound, withTimeline: boolean): StoredRecordedGame {
  const { timeMs, finishMs, limitMs } = recordedTiming(round);
  let timeline = withTimeline && round.answer ? scoreTimeline(round.puzzle, round.answer, round.score) : null;
  if (timeline && !timelineValid(timeline, round.score, Math.max(limitMs, (timeline.at(-1)?.[0] ?? 0)))) timeline = null;
  return {
    type: round.puzzle.type,
    signature: gameVersionOf(round.puzzle),
    // Only a game dealt at another level carries it (never one rated play deals; matchmaking.ts refuses the run).
    ...(puzzleLevel(round.puzzle) !== "normal" ? { level: puzzleLevel(round.puzzle) } : {}),
    score: round.score,
    finishMs,
    timeline,
    timeMs,
    limitMs,
    flagged: round.flagged,
    extra: round.extra,
    // Only a course game's run carries a track, so every other game's stored game is exactly as before.
    ...withGhost(round, withTimeline),
  };
}

/**
 * The run's games as a recorded match under the fair-play rule is decided on them (fairRule.ts): the same facts a live
 * opponent's would carry. A run stored without the fact that places a game (made before it, or in a room with no such rule)
 * gets it now, from its own stored answer and grade, on this match's copy; the run and the round it came from stay as stored,
 * and no score changes.
 */
async function fairRecordedGames(games: readonly StoredRecordedGame[], rounds: readonly SourceRound[]): Promise<StoredRecordedGame[]> {
  const { placeFactFor } = await import("@/lib/duel/placeFact.server");
  return games.map((g, i) => {
    const round = rounds[i];
    if (!round) return g;
    const placeFact = placeFactOf(g.extra) ?? placeFactFor(round.puzzle, round.answer ?? "", { score: round.score, storedMs: round.msRemaining, extra: g.extra ?? {} });
    const extra = { ...(g.extra ?? {}), placeFact };
    return { ...g, extra, timeMs: recordedTiming({ ...round, puzzle: stampFairRev(round.puzzle), extra }).timeMs };
  });
}

function withGhost(round: SourceRound, withTimeline: boolean): { ghost?: StoredGhostTrack; run?: StoredRivalTrack } {
  if (!withTimeline || !round.answer || round.flagged) return {};
  const tracks = runTracks(round.puzzle, round.answer);
  return { ...(tracks?.ghost ? { ghost: tracks.ghost } : {}), ...(tracks?.run ? { run: tracks.run } : {}) };
}

/* ------------------------------------------------------------------ status and the queue */

export async function ratedStatus(
  client: Db,
  userId: string,
  switches: RatedSwitches = RATED_SWITCHES,
  nowMs: number = Date.now(),
): Promise<RatedStatus> {
  const { account } = await hasAccount(client, userId);
  const open = await isOpenTo(client, userId, account, switches);
  const entry = orThrow(await readQueueEntry(client, userId), "rated queue");
  const openIds = orThrow(await readOpenMatchIds(client, userId), "rated open matches");
  const cooldown = open ? await cooldownFor(client, userId, nowMs) : null;
  return {
    account,
    open,
    options: open ? openOptions(switches) : { formats: [], choices: [] },
    searching:
      entry && !entry.match_id && isRatedFormat(entry.format) && isRatedChoice(entry.choice)
        ? { format: entry.format, choice: entry.choice, joinedAtMs: msOf(entry.joined_at) }
        : null,
    activeMatchId: openIds[0] ?? null,
    cooldown,
  };
}

/** This player's cooldown after set-up leaves and matches not accepted at `nowMs`, or null (none, or a database without the function). */
export async function cooldownFor(client: Db, userId: string, nowMs: number): Promise<AbortCooldown | null> {
  try {
    const since = nowIso(nowMs - RATED_ABORT_COOLDOWN.periodMs);
    const [aborts, misses] = await Promise.all([readRecentAborts(client, userId, since), readRecentMisses(client, userId, since)]);
    if (aborts.error) return null;
    return abortCooldown(aborts.data, nowMs, RATED_ABORT_COOLDOWN, { timesMs: misses.error ? [] : misses.data, waitMs: RATED_MISS_WAIT_MS });
  } catch {
    return null;
  }
}

export type JoinOutcome =
  | { ok: true; joinedAtMs: number }
  | { ok: false; reason: RatedRefusalReason; message: string; retryAtMs?: number };

export async function joinQueue(
  client: Db,
  userId: string,
  input: { format: unknown; choice: unknown },
  nowMs: number,
  switches: RatedSwitches = RATED_SWITCHES,
  /**
   * `requeue`: put back in the queue because another player left during set-up (reviewDepartures); never waits.
   * `accepts`: the caller's phone knows Accept and Decline (docs/rated/accept.md); one that doesn't say so is never asked.
   */
  { requeue = false, accepts = false }: { requeue?: boolean; accepts?: boolean } = {},
): Promise<JoinOutcome> {
  const { account } = await hasAccount(client, userId);
  if (!(await isOpenTo(client, userId, account, switches))) {
    // While rated play is testers-only a guest is told it needs an account (testers are accounts).
    if (!account) return { ok: false, reason: "account", message: "Ranked play needs an account for now." };
    return { ok: false, reason: "closed", message: "Ranked play isn’t open yet." };
  }
  const refusal = ratedOptionRefusal(input.format, input.choice, switches);
  if (refusal) return { ok: false, reason: "option", message: refusal };
  const format = input.format as RatedFormat;
  const choice = input.choice as RatedChoice;
  const { roomRefusal } = await import("@/lib/safety/moderation.server");
  // The caller's own network only on their own request (a re-queued stayer's request is someone else's).
  const banned = await roomRefusal(client, userId, { caller: !requeue });
  if (banned) return { ok: false, reason: "banned", message: banned };
  // The wait after leaving matches during set-up (13 Nov 2026; RATED_ABORT_COOLDOWN).
  if (!requeue) {
    const cooldown = await cooldownFor(client, userId, nowMs);
    if (cooldown) {
      recordEvents({
        event: "rated_cooldown_applied",
        playerId: userId,
        props: { aborts: cooldown.aborts, wait_s: Math.ceil((cooldown.untilMs - nowMs) / 1000), format, choice },
      });
      return { ok: false, reason: "cooldown", message: cooldownLine(cooldown.aborts, cooldown.untilMs, nowMs, cooldown.misses), retryAtMs: cooldown.untilMs };
    }
  }
  const { withinRateLimit } = await import("@/lib/duel/rateLimit.server");
  const { RATED_QUEUE_LIMIT } = await import("./matchmaking");
  if (!(await withinRateLimit(client, userId, RATED_QUEUE_LIMIT)))
    return { ok: false, reason: "rate_limit", message: "That’s a lot of searches. Give it a few minutes." };
  // Finished matches are settled first (so W3a has every result before the next rating), and a match still being
  // played blocks a new search.
  await settleOpenMatches(client, userId, nowMs);
  const openIds = orThrow(await readOpenMatchIds(client, userId), "rated open matches");
  if (openIds.length) return { ok: false, reason: "in_match", message: "You’re already in a match." };
  const rating = await (await ratingsReady()).matchRating(userId, { format, choice });
  if (!rating) return { ok: false, reason: "no_rating", message: "Ranked play isn’t ready yet." };
  // W3d: 4 and 8 players are for placed players (placement plays recorded 1v1 runs first).
  if (rating.placement && FORMAT_PLAYERS[format] > 2)
    return { ok: false, reason: "option", message: "Finish your placement matches first." };
  // A claim from an earlier search whose match never came would refuse the new entry below.
  const earlier = orThrow(await readQueueEntry(client, userId), "rated queue");
  if (earlier?.match_id) {
    // An offer still up (this page was opened again): the next poll shows it, for whatever is left of its ring.
    const offer = accepts ? await offerNow(client, userId, earlier.match_id, nowMs) : null;
    if (offer && offer !== "over") return { ok: true, joinedAtMs: msOf(earlier.joined_at) };
    if (await orphanedClaim(client, earlier, nowMs)) orThrow(await releaseClaim(client, userId, earlier.match_id), "rated queue");
    // A match this player was never told about has ended since (their app was closed): its claim is done with.
    else if (orThrow(await readMatchPlayers(client, earlier.match_id), "rated match players").length) orThrow(await deleteClaimedEntry(client, userId, earlier.match_id), "rated queue");
    // A match, or a rematch they agreed to, is being made for them this moment.
    else return { ok: false, reason: "in_match", message: "You’re already in a match." };
  }
  // Searching for someone else takes back a rematch they were waiting for (reserved together, or not at all).
  orThrow(await withdrawRematchAccepts(client, userId, nowIso(nowMs - REMATCH_MAKE_MS)), "rated rematch");
  const { error } = await writeQueueEntry(client, {
    user_id: userId,
    format,
    choice,
    rating: Math.round(rating.rating),
    placement: rating.placement,
    joined_at: nowIso(nowMs),
    ...(accepts ? { accepts: true } : {}),
  });
  if (error) throw new Error("Couldn’t start the search. Give it another go.");
  recordEvents({ event: "queue_joined", playerId: userId, props: { format, choice } });
  return { ok: true, joinedAtMs: nowMs };
}

export async function leaveQueue(client: Db, userId: string): Promise<void> {
  // Leaving while a match is on offer turns it down (nothing happens to one everyone has accepted).
  const row = orThrow(await readQueueEntry(client, userId), "rated queue");
  if (row?.match_id) orThrow(await answerOffer(client, userId, row.match_id, false), "rated offer");
  orThrow(await deleteWaitingEntry(client, userId), "rated queue");
}

/** How long a claimed searcher waits for their match to be made before the claim counts as abandoned. */
const CLAIM_GRACE_MS = 20_000;

/**
 * Whether this searcher was put in a match that was never made (the call making it stopped or failed): no player row of
 * theirs in it, and longer ago than a match takes to make. They are free to search again.
 */
async function orphanedClaim(client: Db, row: RatedQueueRow, nowMs: number): Promise<boolean> {
  if (!row.match_id || nowMs - msOf(row.claimed_at ?? row.joined_at) < CLAIM_GRACE_MS) return false;
  const players = orThrow(await readMatchPlayers(client, row.match_id), "rated match players");
  return !players.some((p) => p.user_id === row.user_id);
}

/** Makes a match for claimed searchers; if it can't be made they all go back to searching and the caller retries. */
async function orReleaseClaims<T>(client: Db, users: readonly string[], matchId: string, make: () => Promise<T>): Promise<T> {
  try {
    return await make();
  } catch (error) {
    // A release that fails too is picked up by orphanedClaim.
    for (const user of users) {
      const { error: held } = await releaseClaim(client, user, matchId);
      if (held) dbError(held, "rated claim release");
    }
    throw error;
  }
}

function entryOf(row: RatedQueueRow): QueueEntry | null {
  if (!isRatedFormat(row.format) || !isRatedChoice(row.choice)) return null;
  return {
    userId: row.user_id, format: row.format, choice: row.choice, rating: row.rating, joinedAtMs: msOf(row.joined_at),
    placement: row.placement,
    ...(row.accepts ? { accepts: true } : {}),
  };
}

/**
 * The player's answer to the match on offer (docs/rated/accept.md), then what their search is now: the offer still waiting for
 * the other player, the match, or the search (nobody is in one after a decline).
 */
export async function answerOfferedMatch(client: Db, userId: string, matchId: string, accept: boolean, nowMs: number): Promise<QueuePoll> {
  await answerMatchOffer(client, userId, matchId, accept, async (run) => {
    const look = orThrow(await readClaimed(client, matchId), "rated queue");
    const players = look.map(entryOf).filter((e): e is QueueEntry => e !== null);
    const first = players[0];
    if (!first) return false;
    if (run === null) {
      if (players.length !== 2) return false;
      await createLiveMatch(client, { matchId, format: first.format, choice: first.choice, players, rematchOf: null }, nowMs);
      return true;
    }
    return makeClaimedRecordedMatch(client, { ...(run as unknown as HeldRun), me: first, matchId, dayStart: ukDayStartIso(nowMs) }, nowMs);
  });
  return pollQueue(client, userId, nowMs);
}

function foundEvent(userId: string, entry: QueueEntry, kind: "live" | "recorded", nowMs: number): void {
  recordEvents({
    event: "match_found",
    playerId: userId,
    props: { kind, waited_s: Math.max(0, Math.round((nowMs - entry.joinedAtMs) / 100) / 10), format: entry.format, choice: entry.choice },
  });
}

/** An offer that has just ended: the search goes on from where it was, unless its seat is somehow still held. */
async function pollAgain(client: Db, userId: string, was: RatedQueueRow, nowMs: number): Promise<QueuePoll> {
  const row = orThrow(await readQueueEntry(client, userId), "rated queue");
  if (!row) return { state: "idle" };
  if (row.match_id !== was.match_id) return pollQueue(client, userId, nowMs);
  orThrow(await releaseClaim(client, userId, was.match_id!), "rated queue");
  return { state: "searching", waitedMs: nowMs - msOf(row.joined_at), band: bandFor(nowMs - msOf(row.joined_at)) };
}

/**
 * No place in the queue: nothing, unless they are in a match. The answer that says "found" takes them out of the queue, and the
 * search page may not be the one it was given to (the last of the two to accept is told by that Accept) or may never get it.
 */
async function foundAlready(client: Db, userId: string, nowMs: number): Promise<QueuePoll> {
  const [matchId] = orThrow(await readOpenMatchIds(client, userId), "rated open matches") ?? [];
  const match = matchId ? await matchView(client, matchId, userId, nowMs) : null;
  return match?.status === "playing" ? { state: "found", match } : { state: "idle" };
}

/** One poll of a searcher: pair them live (placement with placement, placed with placed), or from 8 s give them a recorded run (a beginner's for placement). */
export async function pollQueue(client: Db, userId: string, nowMs: number): Promise<QueuePoll> {
  const row = orThrow(await readQueueEntry(client, userId), "rated queue");
  if (!row) return foundAlready(client, userId, nowMs);
  const me = entryOf(row);
  if (!me) return { state: "idle" };
  if (row.match_id) {
    const offer = await offerNow(client, userId, row.match_id, nowMs);
    if (offer === "over") return pollAgain(client, userId, row, nowMs);
    if (offer === "wait") return { state: "searching", waitedMs: nowMs - me.joinedAtMs, band: bandFor(nowMs - me.joinedAtMs) };
    if (offer) return offer;
    const view = await matchView(client, row.match_id, userId, nowMs);
    if (!view && (await orphanedClaim(client, row, nowMs))) orThrow(await releaseClaim(client, userId, row.match_id), "rated queue");
    if (!view) return { state: "searching", waitedMs: nowMs - me.joinedAtMs, band: bandFor(nowMs - me.joinedAtMs) };
    await deleteClaimedEntry(client, userId, row.match_id);
    foundEvent(userId, me, view.kind, nowMs);
    return { state: "found", match: view };
  }
  // Still here: nobody is paired with a searcher whose phone has stopped asking (mm_queue_lease).
  orThrow(await markQueueSeen(client, userId), "rated queue");
  const waitedMs = nowMs - me.joinedAtMs;
  let band = bandFor(waitedMs);
  // W3d: 4 and 8 players group through src/lib/rated/multi/multiQueue.server.ts (W3b's own pairing rule, createLiveMatch).
  if (FORMAT_PLAYERS[me.format] > 2) {
    const { pollMultiQueue } = await import("./multi/multiQueue.server");
    const step = await pollMultiQueue(client, me, nowMs, (input) =>
      orReleaseClaims(client, input.players.map((p) => p.userId), input.matchId, () => createLiveMatch(client, input, nowMs)),
    );
    return step.state === "matched" ? pollQueue(client, userId, nowMs) : step;
  }
  // Placement players pair live with other placement players, placed with placed (canPair), within the same widening.
  {
    const rows = orThrow(await readWaitingNear(client, me, BAND_MAX), "rated queue");
    const waiting = rows.map(entryOf).filter((e): e is QueueEntry => e !== null && e.userId !== me.userId);
    // The range as it really is: the wider of the two waits decides a pair, so a longer waiter widens it for both.
    band = Math.max(band, ...waiting.map((e) => bandFor(nowMs - e.joinedAtMs)));
    const partner = FORMAT_PLAYERS[me.format] === 2 ? bestPartner(me, waiting, nowMs) : null;
    if (partner) {
      const matchId = crypto.randomUUID();
      // Asked first, unless neither phone knows the step (docs/rated/accept.md): one that doesn't counts as accepted.
      if (me.accepts || partner.accepts) {
        if (await offerMatch(client, { matchId, users: [me, partner], kind: "live" })) return pollQueue(client, userId, nowMs);
        return { state: "searching", waitedMs, band };
      }
      const claimed = orThrow(await claimQueue(client, { users: [me.userId, partner.userId], matchId, format: me.format, choice: me.choice }), "rated claim");
      if (claimed) {
        await orReleaseClaims(client, [me.userId, partner.userId], matchId, () =>
          createLiveMatch(client, { matchId, format: me.format, choice: me.choice, players: [me, partner], rematchOf: null }, nowMs),
        );
        return pollQueue(client, userId, nowMs);
      }
    }
  }
  // From 8 s with no live partner: a recorded run (for a placement player, a beginner's).
  if (recordedDue(waitedMs)) {
    const made = await makeRecordedMatch(client, me, nowMs);
    if (made) return pollQueue(client, userId, nowMs);
    return { state: "searching", waitedMs, band, recorded: "none" };
  }
  return { state: "searching", waitedMs, band };
}

/* ------------------------------------------------------------------ making matches */

interface NewRoomPlayer {
  userId: string;
  slot: number;
}

/** An ordinary room, already started, holding exactly these puzzles and players (the rooms engine runs it from here). */
async function createStartedRoom(
  client: Db,
  input: { players: NewRoomPlayer[]; puzzles: PuzzleData[]; picks: readonly RoomPick[]; dealOrigin?: string | null },
  nowMs: number,
  /** Before Prepare to Duel, for "Opponent found" (momentTimings.ts); 0 for a room nobody searched for. */
  waitMs = 0,
  /** Opens on the tale of the tape (docs/rated/tape.md), which has its own length. */
  tape = false,
): Promise<{ id: string; code: string }> {
  const startedAt = nowIso(nowMs);
  const stamp = tape ? stampTape : (values: string[]) => values;
  const split = input.puzzles.map(splitPuzzle);
  const roundOrder = input.puzzles.map((p) => p.type);
  for (let attempt = 0; attempt < 8; attempt++) {
    const { data, error } = await insertRoom(client, {
      room_code: generateRoomCode(),
      status: "waiting",
      host_user_id: input.players[0]!.userId,
      max_players: input.players.length,
      round_count: roundOrder.length,
      round_order: [],
      selected_categories: stamp(stampMoments(encodeRoomSettings({ picks: [...input.picks], rounds: roundOrder.length }), "match")),
      // Rated keeps its own rules (games won, or multi/rules.ts): its room stays on Total score, never the rooms' default.
      scoring_mode: "total",
      puzzles_public: [],
      current_round: 0,
      // Claimed from the start (no host taps Start): start_dealt_room below takes this exact claim.
      start_claimed_at: startedAt,
    });
    if (error) {
      if (error.code === UNIQUE_VIOLATION) continue;
      throw new Error("Couldn’t set up the match. Give it another go.");
    }
    const room = data!;
    const { insertPlayerWithLook } = await import("@/lib/duel/playerLook.server");
    const { accountNameOf } = await import("@/lib/names/playerName.server");
    for (const p of input.players) {
      await insertPlayerWithLook(client, {
        duel_id: room.id,
        player_slot: p.slot,
        user_id: p.userId,
        // An account under its username; a guest under their generated energy name, never a typed one (strangers meet here).
        display_name: (await accountNameOf(client, p.userId)) ?? guestEnergyName(p.userId),
        status: "active",
      });
    }
    // One transaction (Security C1a): the room, the private halves and the held public halves, released round by round.
    const { data: outcome, error: startError } = await startDealtRoom(client, {
      roomId: room.id,
      claim: startedAt,
      roundOrder,
      puzzlesPublic: asJson(split.map((s) => s.pub)),
      puzzlesPrivate: asJson(split.map((s) => s.priv)),
      startedAt: nowIso(nowMs + waitMs),
      minPlayers: input.players.length,
      phase: "starting",
      dealOrigin: input.dealOrigin ?? null,
    });
    if (startError || outcome !== "started") throw new Error("Couldn’t set up the match. Give it another go.");
    const { recordRoundRecords, roundRecords } = await import("@/lib/duel/betaRecord.server");
    await recordRoundRecords(
      client,
      room.id,
      roundRecords(input.puzzles as unknown as (Record<string, unknown> & { type: string })[], (p) => puzzleTimeLimitMs(p as unknown as PuzzleData)),
    );
    return { id: room.id, code: room.room_code };
  }
  throw new Error("Couldn’t set up the match. Give it another go.");
}

/**
 * A match's room: a fresh Classic deal from the format's and choice's room picks on a new room seed, the same for every
 * player, already started. Used by live rated matches and by tournaments (wave 4, W4b: the Arena's duels, which are
 * never rated matches, so no rating moves).
 */
export async function createDealtMatchRoom(
  client: Db,
  input: { format: RatedFormat; choice: RatedChoice; userIds: readonly string[]; displayNames?: readonly (string | null)[]; rated?: boolean; waitMs?: number; tape?: boolean; /** Two people in Ranked: its games may be live. */ live?: boolean },
  nowMs: number,
): Promise<{ id: string; code: string }> {
  const settings = matchSettings(input.format, input.choice, input.rated === true);
  const { newRoomSeed } = await import("@/lib/duel/selection");
  const { buildRoomPuzzles, dealRounds } = await import("@/lib/duel/generate.server");
  const { drawUnblockRow } = await import("@/lib/duel/unblock.server");
  const seed = newRoomSeed();
  const types = dealRoomRounds(settings, { seed }).types;
  const [unblockRow, seen] = await Promise.all([drawUnblockRow(client), seenContent(client, input.userIds, types)]);
  const { puzzles } = buildRoomPuzzles({
    seed,
    recent: [],
    categories: categoriesOfPicks(settings.picks),
    unblockRow,
    recentBankKeys: new Set(),
    roundOrder: types,
    // Rated matches (and the tournament duels dealt here) are always Normal (src/lib/levels/modes.ts): ratings never
    // mix levels. Named, not left to the default, so a later setting can't reach it by accident.
    level: modeLevel("rated", null),
  });
  const players = input.userIds.map((userId, i) => ({ userId, slot: i + 1, displayName: input.displayNames?.[i] ?? null }));
  // Dealt with the agreed tie rules, as every new room is (placeRule.ts); a rated match also with the broken-log rule
  // (brokenLog.ts), never a tournament's duel, which has its own.
  // Both with the fair-play rule (fairRule.ts): the server's clock closes play and times it.
  // No board its players have met before, in any mode, while there is another (seenContent.server.ts).
  const fresh = unseenRounds(puzzles, seen, seed, (type, again) => dealRounds([type], { seed: again, level: modeLevel("rated", null) })[0]!);
  const dealt = fresh.map((p) => stampFairRev(stampPlaceRev(p)));
  const games = input.rated ? dealt.map(stampLogRev) : dealt;
  // The games both phones can play live are dealt live (docs/rated/live-ranked.md). Off, or on any doubt: as they are.
  const live = input.live && rankedDealing() ? await (await import("@/lib/live/match/ranked.server")).dealRankedLive(client, input.userIds, games, nowMs) : games;
  return createStartedRoom(client, { players, puzzles: live, picks: settings.picks }, nowMs, input.waitMs, input.tape);
}

/**
 * Whether a 1v1 opens on the tale of the tape: where both phones know it (they say so with Accept and Decline; a rematch
 * as its first match did), and the two aren't rivals, who have their own page.
 */
async function opensOnTape(client: Db, input: { players: QueueEntry[]; rematchOf: string | null }): Promise<boolean> {
  const [a, b] = input.players;
  if (!a || !b || input.players.length !== 2) return false;
  let known = !!a.accepts && !!b.accepts;
  if (!known && input.rematchOf) {
    const { data: before } = await readRatedMatch(client, input.rematchOf);
    const { data: room } = before?.duel_id ? await readRoom(client, before.duel_id) : { data: null };
    known = !!room && hasTape(room as never);
  }
  return known && (await (await import("./tape.server")).tapeForPair(client, a.userId, b.userId));
}

/** A live match: a fresh Classic deal from the room picks on a new room seed, the same for every player. */
export async function createLiveMatch(
  client: Db,
  input: { matchId: string; format: RatedFormat; choice: RatedChoice; players: QueueEntry[]; rematchOf: string | null },
  nowMs: number,
): Promise<void> {
  // Two players see "Opponent found" first; a match of 4 or 8 goes straight to Prepare to Duel.
  const waitMs = input.players.length === 2 ? foundWaitMs(input.rematchOf !== null) : 0;
  const tape = await opensOnTape(client, input);
  const room = await createDealtMatchRoom(
    client,
    { format: input.format, choice: input.choice, userIds: input.players.map((p) => p.userId), rated: true, waitMs, tape, live: FORMAT_PLAYERS[input.format] === 2 },
    nowMs,
  );
  const { error } = await insertRatedMatch(client, {
    id: input.matchId,
    format: input.format,
    choice: input.choice,
    game_mode: RATED_GAME_MODE,
    kind: "live",
    duel_id: room.id,
    rematch_of: input.rematchOf,
    intro_at: nowIso(firstIntroAtMs(nowMs + waitMs, tape)),
  });
  if (error) throw new Error("Couldn’t set up the match. Give it another go.");
  orThrow(
    await insertMatchPlayers(
      client,
      input.players.map((p, i) => ({ match_id: input.matchId, user_id: p.userId, slot: i + 1, rating_before: p.rating, placement: p.placement })),
    ),
    "rated match players",
  );
}

/** Recorded runs from rated matches (the first pool). */
async function ratedRunCandidates(client: Db, me: QueueEntry, sinceIso: string): Promise<SourceRun[]> {
  const runs = orThrow(await readRatedRuns(client, me.format, me.choice, sinceIso), "rated runs");
  const out: SourceRun[] = [];
  for (const run of runs) {
    if (run.owner_id === me.userId) continue;
    const games = Array.isArray(run.games) ? (run.games as unknown as StoredRecordedGame[]) : [];
    out.push({
      candidate: {
        key: run.key,
        source: "rated",
        ownerId: run.owner_id,
        ownerRating: run.owner_rating,
        format: isRatedFormat(run.format) ? run.format : null,
        choice: isRatedChoice(run.choice) ? run.choice : null,
        games,
        recordedAtMs: msOf(run.recorded_at),
        usesToday: 0,
      },
      ownerName: "",
      // The rounds (the deals) are read only for the chosen run (sourceRounds).
      rounds: [],
      dealRoom: run.duel_id,
    });
  }
  return out;
}

/** The name accounts.forget_user gives a removed account's rows (docs/accounts/README.md): such runs are never shown. */
const DELETED_NAMES = new Set(["Deleted player"]);

/** How many rooms and Daily attempts the fallback looks through (newest first). */
const FALLBACK_SCAN = 40;

/** A room or Daily attempt's rounds that fit the choice, as one owner's run of exactly the format's games. */
function sourceRunOf(
  base: { key: string; source: RecordedSource; ownerId: string; recordedAtMs: number; ownerName: string },
  rounds: SourceRound[],
  me: QueueEntry,
): SourceRun | null {
  const fitting = rounds.filter((r) => !liveFieldOf(r.puzzle) && typeFitsChoice(r.puzzle.type, me.choice)).slice(0, FORMAT_GAMES[me.format]);
  if (fitting.length !== FORMAT_GAMES[me.format]) return null;
  const games = fitting.map((r) => toRecordedGame(r, false));
  return {
    candidate: { key: base.key, source: base.source, ownerId: base.ownerId, ownerRating: null, format: null, choice: null, games, recordedAtMs: base.recordedAtMs, usesToday: 0 },
    ownerName: base.ownerName,
    rounds: fitting,
  };
}

/** The fallback pool: real players' server-graded runs from rooms and the Daily (their owners' ratings never move). */
async function fallbackCandidates(client: Db, me: QueueEntry, sinceIso: string): Promise<SourceRun[]> {
  const out: SourceRun[] = [];
  const roomIds = orThrow(await readFinishedRoomIds(client, sinceIso, FALLBACK_SCAN), "rated fallback rooms");
  const ratedRooms = orThrow(await readRatedRoomIds(client, roomIds), "rated fallback rooms");
  for (const roomId of roomIds) {
    if (ratedRooms.has(roomId)) continue;
    const src = orThrow(await readFinishedRoomSource(client, roomId), "rated fallback room");
    if (!src || !Array.isArray(src.room.puzzles_public)) continue;
    const pubs = src.room.puzzles_public as unknown as PuzzleData[];
    for (const player of src.players) {
      if (!player.user_id || player.user_id === me.userId) continue;
      const rounds: SourceRound[] = [];
      for (let i = 0; i < pubs.length; i++) {
        const result = src.results.find((r) => r.player_slot === player.player_slot && r.round_number === i + 1);
        if (!result) continue;
        rounds.push({
          puzzle: mergePuzzle(pubs[i]!, src.privatePuzzles[i]),
          score: result.score,
          msRemaining: result.ms_remaining,
          reactionAvgMs: result.reaction_avg_ms,
          answer: result.answer,
          look: result.look,
          flagged: gradeFlagged(result.extra),
          extra: extraOf(result.extra),
        });
      }
      const run = sourceRunOf(
        { key: `room:${roomId}:${player.player_slot}`, source: "room", ownerId: player.user_id, recordedAtMs: msOf(src.room.phase_started_at), ownerName: player.display_name },
        rounds,
        me,
      );
      if (run) out.push({ ...run, dealRoom: roomId });
    }
  }
  const attemptIds = orThrow(await readFinishedDailyAttemptIds(client, sinceIso, FALLBACK_SCAN), "rated fallback dailies");
  for (const attemptId of attemptIds) {
    const src = orThrow(await readDailyAttemptSource(client, attemptId), "rated fallback daily");
    if (!src || src.attempt.user_id === me.userId || !Array.isArray(src.room.puzzles_public)) continue;
    const pubs = src.room.puzzles_public as unknown as PuzzleData[];
    const rounds: SourceRound[] = [];
    for (let i = 0; i < pubs.length; i++) {
      const result = src.results.find((r) => r.round_number === i + 1 && r.answered);
      if (!result) continue;
      rounds.push({
        puzzle: mergePuzzle(pubs[i]!, src.privatePuzzles[i]),
        score: result.score,
        msRemaining: result.ms_remaining,
        reactionAvgMs: result.reaction_avg_ms,
        answer: result.answer,
        look: result.look,
        flagged: gradeFlagged(result.extra),
        extra: extraOf(result.extra),
      });
    }
    const run = sourceRunOf(
      { key: `daily:${attemptId}`, source: "daily", ownerId: src.attempt.user_id, recordedAtMs: msOf(src.attempt.finished_at), ownerName: src.attempt.display_name },
      rounds,
      me,
    );
    if (run) out.push({ ...run, dailyRoom: src.room.id });
  }
  out.push(...(await practiceCandidates(client, me, sinceIso)));
  return out;
}

/** How many recent Practice deals the fallback looks through. */
const PRACTICE_SCAN = 400;

/**
 * Practice runs (from C1a's fresh start, stored by practiceDeals.server.ts): one owner's newest graded plays of
 * different games that fit the choice, the format's count of them, as one run. Flagged plays are never stored as usable.
 */
async function practiceCandidates(client: Db, me: QueueEntry, sinceIso: string): Promise<SourceRun[]> {
  const deals = orThrow(await readRecentPracticeDeals(client, sinceIso, me.userId, PRACTICE_SCAN), "rated practice runs");
  const byOwner = new Map<string, typeof deals>();
  for (const d of deals) {
    const list = byOwner.get(d.user_id) ?? [];
    list.push(d);
    byOwner.set(d.user_id, list);
  }
  const out: SourceRun[] = [];
  const need = FORMAT_GAMES[me.format];
  for (const [ownerId, plays] of byOwner) {
    const seen = new Set<string>();
    const picked: SourceRound[] = [];
    let ids: number[] = [];
    // The run's age is its OLDEST game's (the label never makes a stitched run look newer than it is).
    let oldest = Number.POSITIVE_INFINITY;
    for (const d of plays ?? []) {
      if (picked.length >= need || d.flagged || seen.has(d.game) || !typeFitsChoice(d.game, me.choice)) continue;
      seen.add(d.game);
      ids.push(d.play_id);
      oldest = Math.min(oldest, msOf(d.recorded_at));
      picked.push({
        puzzle: d.puzzle as unknown as PuzzleData,
        score: d.score,
        msRemaining: d.ms_remaining,
        reactionAvgMs: d.reaction_avg_ms,
        answer: d.answer,
        look: null,
        flagged: d.flagged,
        extra: extraOf(d.extra),
      });
    }
    if (picked.length !== need) continue;
    ids = [...ids].sort((a, b) => a - b);
    const run = sourceRunOf({ key: `practice:${ownerId}:${ids.join("-")}`, source: "practice", ownerId, recordedAtMs: oldest, ownerName: "" }, picked, me);
    if (run) out.push(run);
  }
  return out;
}

/** A rated run's rounds: its room's stored puzzles and the owner's results there. */
async function ratedRunRounds(client: Db, key: string, me: QueueEntry): Promise<{ rounds: SourceRound[]; ownerName: string } | null> {
  const run = orThrow(await readRatedRun(client, key), "rated run");
  if (!run || run.format !== me.format || run.choice !== me.choice) return null;
  const src = orThrow(await readFinishedRoomSource(client, run.duel_id), "rated run's room");
  if (!src || !Array.isArray(src.room.puzzles_public)) return null;
  const pubs = src.room.puzzles_public as unknown as PuzzleData[];
  const rounds: SourceRound[] = [];
  for (let i = 0; i < pubs.length; i++) {
    const result = src.results.find((r) => r.player_slot === run.slot && r.round_number === i + 1);
    rounds.push({
      puzzle: mergePuzzle(pubs[i]!, src.privatePuzzles[i]),
      score: result?.score ?? 0,
      msRemaining: result?.ms_remaining ?? 0,
      reactionAvgMs: result?.reaction_avg_ms ?? null,
      answer: result?.answer ?? null,
      look: result?.look ?? null,
      flagged: gradeFlagged(result?.extra),
      extra: extraOf(result?.extra),
    });
  }
  // Never a flagged run (storeRatedRuns keeps none; this is the guard).
  if (rounds.some((r) => r.flagged)) return null;
  const ownerName = src.players.find((p) => p.player_slot === run.slot)?.display_name ?? "Player";
  return { rounds, ownerName };
}

/**
 * Which of `pool` the viewer may be served: a rated or room run only when its room's deal origin is none the viewer has
 * played (mm_seen_deal_origins: every room they sat in, Play again's games included), a Daily run only when the viewer
 * has no attempt in that Daily. Practice runs are only ever their owner's own deals.
 */
async function unseenDeals(client: Db, viewerId: string, pool: readonly SourceRun[]): Promise<(run: SourceRun) => boolean> {
  const rooms = [...new Set(pool.map((r) => r.dealRoom).filter((id): id is string => !!id))];
  const dailies = [...new Set(pool.map((r) => r.dailyRoom).filter((id): id is string => !!id))];
  const [seen, origins, myDailies] = (
    await Promise.all([readSeenDealOrigins(client, viewerId), readDealOrigins(client, rooms), readOwnAsyncRooms(client, viewerId, dailies)])
  ).map((answer) => orThrow<unknown>(answer, "rated seen deals")) as [Set<string>, Map<string, string>, Set<string>];
  return (run) => {
    if (run.dealRoom && seen.has(origins.get(run.dealRoom) ?? run.dealRoom)) return false;
    if (run.dailyRoom && myDailies.has(run.dailyRoom)) return false;
    return true;
  };
}

/** How many recorded runs are looked at for one on boards the viewer has not met. */
const RECORDED_LOOKS = 5;

/** A recorded match for `me`: the chosen run's deals copied into a new room. False: nothing fits yet. */
export async function makeRecordedMatch(client: Db, me: QueueEntry, nowMs: number): Promise<boolean> {
  const sinceIso = nowIso(nowMs - RECORDED_WINDOW_MS);
  const dayStart = ukDayStartIso(nowMs);
  const rated = await ratedRunCandidates(client, me, sinceIso);
  const pool = [...rated, ...(await fallbackCandidates(client, me, sinceIso))];
  const uses = orThrow(await readRunUses(client, pool.map((r) => r.candidate.key), dayStart), "rated run uses");
  for (const run of pool) run.candidate.usesToday = uses.get(run.candidate.key) ?? 0;
  const lastOwnerId = orThrow(await readLastRecordedOwner(client, me.userId), "rated last owner");
  const backend = await ratingsReady();
  const ctx = {
    viewerId: me.userId,
    rating: me.placement ? backend.startingRating : me.rating,
    format: me.format,
    choice: me.choice,
    lastOwnerId,
    nowMs,
    beginnerMax: me.placement ? backend.beginnerMax : null,
  };
  // Never a run of an account whose deletion was asked for (hidden at once; accounts.forget_user removes its stored
  // runs after 30 days, the mm_forget_removed_user trigger), nor a room or Daily row already forgotten.
  const deleting = orThrow(await readDeletionRequested(client, [...new Set(pool.map((r) => r.candidate.ownerId))]), "rated deletions");
  // Never a run from a deal the viewer has played (Joe, 13 Nov 2026): a room they sat in, any room copied from one, or
  // a Daily they have an attempt in.
  const unseen = await unseenDeals(client, me.userId, pool);
  let candidates = pool
    .filter((r) => !deleting.has(r.candidate.ownerId) && !DELETED_NAMES.has(r.ownerName) && unseen(r))
    .map((r) => r.candidate);
  // Nor a run on boards the viewer has met elsewhere, while there is another (seenContent.server.ts): the first few picks
  // are looked at, and the first of all stands when each repeats something.
  type Pick = { picked: NonNullable<ReturnType<typeof chooseRecordedRun>>; run: SourceRun; read: SourceRound[] };
  let first: Pick | null = null;
  let choice: Pick | null = null;
  for (let look = 0; look < RECORDED_LOOKS && !choice; look++) {
    const picked = chooseRecordedRun(candidates, ctx, backend.startingRating);
    if (!picked) break;
    const run = pool.find((r) => r.candidate.key === picked.candidate.key)!;
    const read = run.candidate.source === "rated" ? ((await ratedRunRounds(client, run.candidate.key, me))?.rounds ?? null) : run.rounds;
    candidates = candidates.filter((c) => c.key !== picked.candidate.key);
    if (!read) continue;
    const puzzles = read.map((r) => r.puzzle);
    const met = repeatsSeen(puzzles, await seenContent(client, [me.userId], puzzles.map((p) => p.type)));
    first ??= { picked, run, read };
    if (!met) choice = { picked, run, read };
  }
  choice ??= first;
  if (!choice) return false;
  const { picked, run, read: rounds } = choice;
  // The owner is shown as in a rated match: their username, or a guest's energy name with a Guest tag, never the name
  // a guest typed in a room or the Daily (strangers meet here).
  const owner = await ratedNameOf(client, run.candidate.ownerId);
  const matchId = crypto.randomUUID();
  if (me.accepts) {
    // The run is held by the offer and used only once the player accepts (makeClaimedRecordedMatch's useRun).
    const held: HeldRun = { run: { ...run, rounds: [] }, rounds, owner, fallback: picked.fallback };
    const rival = { ownerId: run.candidate.ownerId, ownerName: owner.name, ownerGuest: owner.guest, recordedAtMs: run.candidate.recordedAtMs, fallback: picked.fallback, looks: rounds.map((r) => r.look) };
    await offerMatch(client, { matchId, users: [me], kind: "recorded", rival, run: held });
    return true;
  }
  const claimed = orThrow(await claimQueue(client, { users: [me.userId], matchId, format: me.format, choice: me.choice }), "rated claim");
  if (!claimed) return true; // paired live meanwhile: the next poll finds it
  return orReleaseClaims(client, [me.userId], matchId, () => makeClaimedRecordedMatch(client, { me, matchId, run, rounds, owner, dayStart, fallback: picked.fallback }, nowMs));
}

/** What a recorded offer keeps until its player accepts (server only). */
interface HeldRun {
  run: SourceRun;
  rounds: SourceRound[];
  owner: { name: string; guest: boolean };
  fallback: boolean;
}

/** The recorded match itself, once its player is claimed for it. False: the run had its last use today meanwhile. */
async function makeClaimedRecordedMatch(
  client: Db,
  input: {
    me: QueueEntry;
    matchId: string;
    run: SourceRun;
    rounds: SourceRound[];
    owner: { name: string; guest: boolean };
    dayStart: string;
    fallback: boolean;
  },
  nowMs: number,
): Promise<boolean> {
  const { me, matchId, run, rounds, owner, dayStart } = input;
  const used = orThrow(await useRun(client, { key: run.candidate.key, viewerId: me.userId, matchId, dayStartIso: dayStart, max: RECORDED_DAILY_USES }), "rated run use");
  if (!used) {
    orThrow(await releaseClaim(client, me.userId, matchId), "rated queue");
    return false;
  }
  // The stored games played against (with their timelines, made now from the stored runs; a rated run's are stored).
  const games: StoredRecordedGame[] =
    run.candidate.source === "rated"
      ? (run.candidate.games as StoredRecordedGame[])
      : rounds.map((r) => toRecordedGame(r, true));
  const stored: StoredRecorded = { ownerName: owner.name, ownerGuest: owner.guest, games: await fairRecordedGames(games, rounds), looks: rounds.map((r) => r.look) };
  // The copy plays its source room's deal: it carries that room's origin, so nobody who played the deal meets it again.
  const origin = run.dealRoom ? (orThrow(await readDealOrigins(client, [run.dealRoom]), "rated deal origin").get(run.dealRoom) ?? run.dealRoom) : null;
  const room = await createStartedRoom(
    client,
    { players: [{ userId: me.userId, slot: 1 }], puzzles: rounds.map((r) => stampFairRev(stampLogRev(stampPlaceRev(r.puzzle)))), picks: matchSettings(me.format, me.choice).picks, dealOrigin: origin },
    nowMs,
    foundWaitMs(false),
    !!me.accepts,
  );
  const { error } = await insertRatedMatch(client, {
    id: matchId,
    format: me.format,
    choice: me.choice,
    game_mode: RATED_GAME_MODE,
    kind: "recorded",
    duel_id: room.id,
    recorded_key: run.candidate.key,
    recorded_source: run.candidate.source,
    recorded_owner: run.candidate.ownerId,
    recorded_owner_rating: run.candidate.ownerRating,
    recorded_fallback: input.fallback,
    recorded_at: nowIso(run.candidate.recordedAtMs),
    recorded_games: asJson(stored),
    recorded_look: asJson(stored.looks),
    intro_at: nowIso(firstIntroAtMs(nowMs + foundWaitMs(false), !!me.accepts)),
  });
  if (error) throw new Error("Couldn’t set up the match. Give it another go.");
  orThrow(
    await insertMatchPlayers(client, [{ match_id: matchId, user_id: me.userId, slot: 1, rating_before: me.rating, placement: me.placement }]),
    "rated match players",
  );
  return true;
}

/* ------------------------------------------------------------------ the match view */

function storedRecorded(match: RatedMatchRow): StoredRecorded | null {
  const raw = match.recorded_games as unknown as StoredRecorded | null;
  return raw && Array.isArray(raw.games) ? raw : null;
}

/** The run's results the room may show now: the games played, and this one once its result screens are up. */
function recordedResults(stored: StoredRecorded, room: Parameters<typeof finalRoundHeld>[0] & { current_round: number }): RecordedGameResult[] {
  const round = room.current_round;
  const before = ["starting", "round_title", "intro", "puzzle"].includes(room.phase) && room.status !== "finished";
  const out = before || finalRoundHeld(room, round) ? round - 1 : round;
  return stored.games.slice(0, Math.max(0, out)).map((g) => ({
    score: g.score,
    msRemaining: Math.max(0, Math.round(g.limitMs - g.timeMs)),
    placeFact: placeFactOf(g.extra) ?? null,
  }));
}

export async function matchView(client: Db, matchId: string, userId: string, nowMs: number): Promise<RatedMatchView | null> {
  if (!(await isMatchPlayer(client, matchId, userId))) return null;
  await reviewDepartures(client, matchId, nowMs);
  const match = orThrow(await readRatedMatch(client, matchId), "rated match");
  if (!match || !isRatedFormat(match.format) || !isRatedChoice(match.choice)) return null;
  const players = orThrow(await readMatchPlayers(client, matchId), "rated match players");
  if (!players.some((p) => p.user_id === userId)) return null;
  const room = match.duel_id ? orThrow(await readRoom(client, match.duel_id), "rated room") : null;
  const roomPlayers = room ? (orThrow(await readPlayers(client, room.id), "rated room players") ?? []) : [];
  const stored = storedRecorded(match);
  const accounts = new Set<string>();
  for (const p of players) if (!(await ratedNameOf(client, p.user_id)).guest) accounts.add(p.user_id);
  const settled = match.status === "settled" ? (match.result as unknown as RatedSettlement | null) : null;
  const now = settled?.players ? await nowNamed(client, matchId, settled) : (id: string) => id;
  const leavers = storedLeavers(match).map((l) => ({ ...l, userId: now(l.userId) }));
  // Every player named by public id, never their account id (Security C3).
  const ids = await toPublic(client, [...players.map((p) => p.user_id), match.recorded_owner, ...leavers.map((l) => l.userId)]);
  return {
    matchId,
    format: match.format,
    choice: match.choice,
    gameMode: RATED_GAME_MODE,
    kind: match.kind === "recorded" ? "recorded" : "live",
    roomId: room?.id ?? null,
    roomCode: room?.room_code ?? null,
    status: match.status,
    players: players.map((p) => ({
      playerId: ids.get(p.user_id) ?? "",
      slot: p.slot,
      displayName: roomPlayers.find((rp) => rp.user_id === p.user_id)?.display_name ?? guestEnergyName(p.user_id),
      guest: !accounts.has(p.user_id),
      ratingBefore: p.rating_before,
      placement: p.placement,
    })),
    recorded:
      match.kind === "recorded" && match.recorded_owner && stored
        ? {
            label: recordedAgeLabel(msOf(match.recorded_at), nowMs),
            recordedAtMs: msOf(match.recorded_at),
            ownerId: ids.get(match.recorded_owner) ?? "",
            ownerName: stored.ownerName,
            ownerGuest: stored.ownerGuest === true,
            look: stored.looks,
            fallback: match.recorded_fallback === true,
            results: room ? recordedResults(stored, room) : [],
          }
        : null,
    rematchOf: match.rematch_of,
    startsAtMs: room?.phase === "starting" && room.phase_started_at ? msOf(room.phase_started_at) : null,
    ending: match.ended === "abort" || match.ended === "forfeit" ? { kind: match.ended, leavers: phoneLeavers(leavers, ids) } : null,
  };
}

/* ------------------------------------------------------------------ live scores and the hidden finish */

/** Whether this account plays the match (nobody else's call moves anything in it). */
async function isMatchPlayer(client: Db, matchId: string, userId: string): Promise<boolean> {
  return (orThrow(await readMatchPlayers(client, matchId), "rated match players") ?? []).some((p) => p.user_id === userId);
}

async function participantMatch(client: Db, matchId: string, userId: string) {
  const match = orThrow(await readRatedMatch(client, matchId), "rated match");
  if (!match || !match.duel_id) return null;
  const players = orThrow(await readMatchPlayers(client, matchId), "rated match players");
  if (!players.some((p) => p.user_id === userId)) return null;
  const room = orThrow(await readRoom(client, match.duel_id), "rated room");
  if (!room) return null;
  return { match, players, room };
}

/** The caller's live score this game (display only: never read to grade, rank or rate). */
export async function reportProgress(client: Db, userId: string, input: { matchId: string; round: number; score: number }): Promise<boolean> {
  const found = await participantMatch(client, input.matchId, userId);
  if (!found) return false;
  const { room } = found;
  if (room.phase !== "puzzle" || room.current_round !== input.round) return false;
  const score = Math.max(0, Math.min(1000, Math.round(Number(input.score) || 0)));
  const { error } = await writeProgress(client, { match_id: input.matchId, user_id: userId, round_number: input.round, score, at: new Date().toISOString() });
  return !error;
}

/** The opponent's score for the current game, as the caller may see it now. */
export async function opponentScore(client: Db, userId: string, matchId: string, nowMs: number): Promise<OpponentScore | null> {
  if (!(await isMatchPlayer(client, matchId, userId))) return null;
  await reviewDepartures(client, matchId, nowMs);
  const found = await participantMatch(client, matchId, userId);
  if (!found) return null;
  const { match, players, room } = found;
  const round = room.current_round;
  const puzzles = Array.isArray(room.puzzles_public) ? (room.puzzles_public as unknown as PuzzleData[]) : [];
  const puzzle = puzzles[round - 1];
  if (!puzzle) return { round, score: null, finished: false, hidden: false };
  const limitMs = puzzleTimeLimitMs(puzzle);
  const inPlay = room.phase === "puzzle";
  const elapsedMs = inPlay ? nowMs - msOf(room.phase_started_at) : 0;
  const before = room.phase === "starting" || room.phase === "round_title" || room.phase === "intro";
  // A room's last game (stage 3 PR 10, the dark final round): the opponent's score is hidden for the whole game and its
  // result screen, and stored from the winner reveal on (finalRoundHeld, the round_results read policy's own rule).
  if (!before && finalRoundHeld(room, round)) return { round, score: null, finished: false, hidden: true };
  if (match.kind === "recorded") {
    const game = storedRecorded(match)?.games[round - 1];
    if (!game) return { round, score: null, finished: false, hidden: false };
    if (before) return { round, score: null, finished: false, hidden: false };
    if (inPlay) {
      const view = recordedViewAt(game, elapsedMs, limitMs);
      return { round, score: view.score, finished: view.finished, hidden: view.hidden };
    }
    return { round, score: game.score, finished: true, hidden: false };
  }
  const other = players.find((p) => p.user_id !== userId);
  if (!other || before) return { round, score: null, finished: false, hidden: false };
  if (inPlay) {
    if (opponentScoreHidden(elapsedMs, limitMs)) return { round, score: null, finished: false, hidden: true };
    const progress = orThrow(await readProgress(client, matchId), "rated progress");
    const row = progress.find((p) => p.user_id === other.user_id && p.round_number === round);
    return { round, score: row?.score ?? 0, finished: false, hidden: false };
  }
  // The game's result is out: the stored score.
  const results = orThrow(await readRoomResults(client, room.id), "rated results");
  const stored = (results ?? []).find((r) => r.player_slot === other.slot && r.round_number === round);
  return { round, score: stored?.score ?? 0, finished: true, hidden: false };
}

/** A recorded game's ghost as the caller may see it now (stage 3 PR 4). */
export interface OpponentGhost {
  round: number;
  /** The recorded run's positions up to a little ahead of now, never into the hidden final 20 %. */
  track: StoredGhostTrack;
}

/** A ranked race's recorded run in one piece (2 Jan 2027, rivalTrack.ts). */
export interface OpponentRun {
  round: number;
  run: StoredRivalTrack;
}

/**
 * The recorded opponent's run for the ranked race on now, as far as the hidden final 20 % and never past it, so that their ghost
 * is there when the race starts and moves with every frame. The same limits as opponentGhost below: their players only, never the
 * match's last game; and never a game not yet reached (from its title on). Null when there is nothing to show.
 */
export async function opponentRun(client: Db, userId: string, matchId: string): Promise<OpponentRun | null> {
  const found = await participantMatch(client, matchId, userId);
  if (!found) return null;
  const { match, room } = found;
  if (match.kind !== "recorded" || !["round_title", "intro", "puzzle"].includes(room.phase)) return null;
  const round = room.current_round;
  if (liveDark(round, room.round_count)) return null;
  const puzzles = Array.isArray(room.puzzles_public) ? (room.puzzles_public as unknown as PuzzleData[]) : [];
  const puzzle = puzzles[round - 1];
  const game = storedRecorded(match)?.games[round - 1];
  if (!puzzle || !game || game.type !== puzzle.type) return null;
  const run = game.run ?? rivalFromGhost(game.type, game.ghost);
  return run ? { round, run: rivalPart(run, puzzleTimeLimitMs(puzzle)) } : null;
}

/**
 * The recorded run's ghost for the current game: only in a match against a recorded run, only while the game plays, never in
 * the match's last game (the dark final round: nothing about the other side shows) and never past the hidden 20 %
 * (recordedGhostPart). Null when there is nothing to show.
 */
export async function opponentGhost(client: Db, userId: string, matchId: string, nowMs: number): Promise<OpponentGhost | null> {
  const found = await participantMatch(client, matchId, userId);
  if (!found) return null;
  const { match, room } = found;
  if (match.kind !== "recorded" || room.phase !== "puzzle") return null;
  const round = room.current_round;
  if (liveDark(round, room.round_count)) return null;
  const puzzles = Array.isArray(room.puzzles_public) ? (room.puzzles_public as unknown as PuzzleData[]) : [];
  const puzzle = puzzles[round - 1];
  const game = storedRecorded(match)?.games[round - 1];
  if (!puzzle || !game?.ghost || game.type !== puzzle.type) return null;
  const elapsedMs = nowMs - msOf(room.phase_started_at);
  const track = recordedGhostPart(game.ghost, elapsedMs, puzzleTimeLimitMs(puzzle));
  return track.length ? { round, track } : null;
}

/* ------------------------------------------------------------------ settling */

export function roomFinishedAtMs(room: { status: string; phase: string; phase_started_at: string | null; disbanded_at: string | null }): number | null {
  if (room.disbanded_at) return msOf(room.disbanded_at);
  if (room.status === "finished") return msOf(room.phase_started_at);
  return null;
}

/** The server's result of a finished match (pure on what is stored). */
export function buildMatchResult(input: {
  match: RatedMatchRow;
  players: RatedMatchPlayerRow[];
  puzzles: PuzzleData[];
  results: RoundResultRow[];
  finishedAt: string;
  /** A forfeit (Joe, 12 Nov 2026): the live players who were away past the grace, in the order they went. */
  leavers?: readonly MatchLeaver[];
}): RatedSettlement {
  const { match, players, puzzles, results } = input;
  const leavers = input.leavers ?? [];
  const gone = new Set(leavers.map((l) => l.userId));
  const sideOf = (slot: number) => {
    const scores: number[] = [];
    const timesMs: number[] = [];
    const extras: (Record<string, unknown> | null)[] = [];
    puzzles.forEach((puzzle, i) => {
      const row = results.find((r) => r.player_slot === slot && r.round_number === i + 1);
      scores.push(row?.score ?? 0);
      timesMs.push(roundTimeUsedMs(row, tieRoundFor(puzzle)));
      // The server's own stored grade for this game (W3a reads its flag): never anything the phone sent.
      extras.push(extraOf(row?.extra));
    });
    return { scores, timesMs, extras };
  };
  const recorded = match.kind === "recorded" ? storedRecorded(match) : null;
  const a = sideOf(players[0]?.slot ?? 1);
  const b = recorded
    ? { scores: recorded.games.map((g) => g.score), timesMs: recorded.games.map((g) => g.timeMs), extras: recorded.games.map((g) => g.extra ?? null) }
    : sideOf(players[1]?.slot ?? 2);
  const games: GameScores[] = puzzles.map((_, i) => ({ a: a.scores[i] ?? 0, b: b.scores[i] ?? 0, aTimeMs: a.timesMs[i] ?? 0, bTimeMs: b.timesMs[i] ?? 0, ...gamePlaces(a.extras[i], b.extras[i]) }));
  const outcome = matchOutcome(games);
  // Level on games won is a draw, as it is rated; what the points (then the time) say is kept beside it.
  const level = outcome.winsA === outcome.winsB;
  const sides = [a, b];
  const many = !recorded && players.length > 2;
  const allSides = players.map((p, i) => (many ? sideOf(p.slot) : (sides[i] ?? sideOf(p.slot))));
  const resultPlayers: SettledPlayer[] = players.map((p, i) => {
    const side = allSides[i]!;
    if (many)
      return {
        userId: p.user_id,
        slot: p.slot,
        ratingBefore: p.rating_before,
        placement: p.placement,
        scores: side.scores,
        timesMs: side.timesMs,
        extras: side.extras,
        // Games this player won outright (the highest score, or first by the placing rule).
        gamesWon: puzzles.filter((_, g) => allSides.every((o, j) => j === i || gameWinner({ a: side.scores[g] ?? 0, b: o.scores[g] ?? 0, aTimeMs: 0, bTimeMs: 0, ...gamePlaces(side.extras[g], o.extras[g]) }) === "a")).length,
        total: side.scores.reduce((s, v) => s + v, 0),
      };
    return {
      userId: p.user_id,
      slot: p.slot,
      ratingBefore: p.rating_before,
      placement: p.placement,
      scores: side.scores,
      timesMs: side.timesMs,
      extras: side.extras,
      gamesWon: i === 0 ? outcome.winsA : outcome.winsB,
      total: side.scores.reduce((s, v) => s + v, 0),
    };
  });
  return {
    matchId: match.id,
    format: match.format as RatedFormat,
    choice: match.choice as RatedChoice,
    gameMode: RATED_GAME_MODE,
    kind: match.kind === "recorded" ? "recorded" : "live",
    rematchOf: match.rematch_of,
    finishedAt: input.finishedAt,
    players: resultPlayers,
    games: puzzles.map((p, i) => ({ type: p.type, signature: gameVersionOf(p), winner: gameWinner(games[i]!), ...(isLiveRound(p) && !results.some((r) => r.round_number === i + 1) ? { noResult: true as const } : {}) })),
    // A forfeit: the player who stayed wins whatever the score (a 1v1); 4 and 8 players are decided by their placings.
    winner: many ? "draw" : leavers.length > 0 && !recorded ? (gone.has(players[0]?.user_id ?? "") ? "b" : "a") : level ? "draw" : outcome.winner,
    ...(!many && leavers.length === 0 && level ? { tiebreak: outcome.winner } : {}),
    // 4 and 8 players settle through W3d's multiSettlement (its placings and W3b's leaver rule), never here.
    placings: null,
    ending: leavers.length > 0 ? { kind: "forfeit", leavers: leavers.map((l) => l.userId) } : null,
    recorded:
      recorded && match.recorded_owner && match.recorded_key && match.recorded_source
        ? {
            ownerId: match.recorded_owner,
            key: match.recorded_key,
            source: match.recorded_source as RecordedSource,
            fallback: match.recorded_fallback === true,
            scores: b.scores,
            timesMs: b.timesMs,
            extras: b.extras,
          }
        : null,
    ratings: null,
  };
}

export type SettleOutcome =
  | { state: "playing" }
  | { state: "settled"; result: RatedSettlement }
  | { state: "missing" }
  /** Left during set-up (Joe, 12 Nov 2026): no result, no rating, no Joules; the players who stayed are searching again. */
  | { state: "aborted"; leavers: MatchLeaver[]; /** Nobody left: no game of it came to a result (nothingPlayed). */ unplayed?: true };

/**
 * A settlement as the phone gets it: every stored grade (`extras`) left out (they are for the ratings engine only), and
 * every player named by public id, never their account id (Security C3): the players, the placings' keys, the leavers,
 * the recorded run's owner and W3a's per-player changes. The recorded run's `key` stays on the server (it can hold the
 * owner's account id).
 */
export type PublicSettlement = Omit<RatedSettlement, "players" | "recorded" | "ratings" | "ending"> & {
  /** `youDropped`: the caller lost it to their connection, never having pressed Leave. Said to nobody else. */
  ending?: { kind: "forfeit"; leavers: string[]; youDropped: boolean } | null;
  players: (Omit<SettledPlayer, "extras" | "userId"> & { playerId: string })[];
  recorded: Omit<NonNullable<RatedSettlement["recorded"]>, "extras" | "key"> | null;
  ratings: RatedMatchOutcome | null;
};
export type PublicSettleOutcome =
  | { state: "playing" }
  | { state: "settled"; result: PublicSettlement }
  | { state: "missing" }
  /** `youDropped`: the caller is one of its leavers and never pressed Leave. Said to nobody else. */
  | { state: "aborted"; leavers: PhoneLeaver[]; youDropped?: true; unplayed?: true };

/**
 * The account ids stored inside a settlement, as the match's own rows name them now (E11, 26 Dec 2026). A deleted
 * account's rows are moved to a stand-in id, but the stored result keeps the id it was written with and is never
 * rewritten: the seat says which stand-in that player is, so every answer about the match names them the same.
 */
async function nowNamed(client: Db, matchId: string, result: Pick<RatedSettlement, "players" | "recorded">): Promise<(id: string) => string> {
  const [rows, match] = await Promise.all([readMatchPlayers(client, matchId), readRatedMatch(client, matchId)]);
  // Rows that can't be read never cost a player their report: it names everyone as it was stored.
  if (rows.error || match.error) return (id) => id;
  const seats = new Map((rows.data ?? []).map((p) => [p.slot, p.user_id]));
  const owner = match.data?.recorded_owner;
  const moved = new Map<string, string>(result.recorded && owner ? [[result.recorded.ownerId, owner]] : []);
  for (const p of result.players) moved.set(p.userId, seats.get(p.slot) ?? p.userId);
  return (id) => moved.get(id) ?? id;
}

/** Whether a match this player lost, or cancelled, by going was their connection's doing: never said when it can't be read. */
async function viewerDropped(client: Db, matchId: string, viewerId: string): Promise<boolean> {
  const [rows, match] = await Promise.all([readMatchPlayers(client, matchId), readRatedMatch(client, matchId)]);
  const me = (rows.data ?? []).find((p) => p.user_id === viewerId);
  return !!me && !!match.data && droppedOut(match.data, me);
}

/** `matchId`: which match, for an abort (it carries no result to say). `viewerId`: who asked. Their own Joules are what the pass credited them, not what the match pays (rewards.server.ts). */
export async function publicSettleOutcome(client: Db, outcome: SettleOutcome, viewerId?: string, matchId?: string): Promise<PublicSettleOutcome> {
  if (outcome.state === "aborted") {
    const ids = await toPublic(client, outcome.leavers.map((l) => l.userId));
    const mine = viewerId ? outcome.leavers.find((l) => l.userId === viewerId) : undefined;
    const dropped = !!mine && !!matchId && (await viewerDropped(client, matchId, mine.userId));
    return { state: "aborted", leavers: phoneLeavers(outcome.leavers, ids), ...(dropped ? { youDropped: true as const } : {}), ...(outcome.unplayed ? { unplayed: true as const } : {}) };
  }
  if (outcome.state !== "settled") return outcome;
  const { players, recorded, placings, ending, ratings, ...rest } = outcome.result;
  const now = await nowNamed(client, rest.matchId, outcome.result);
  const ids = await toPublic(
    client,
    [
      ...players.map((p) => p.userId),
      ...(recorded ? [recorded.ownerId] : []),
      ...Object.keys(placings ?? {}),
      ...(ending?.leavers ?? []),
      ...(ratings?.ok ? ratings.players.map((p) => p.playerId) : []),
    ].map(now),
  );
  const pub = (id: string) => ids.get(now(id)) ?? "";
  const mine = ratings?.ok ? ratings.players.find((p) => p.playerId === viewerId) : undefined;
  const credited =
    ratings?.ok && mine && mine.joules > 0 ? ((await (await import("./rewards.server")).creditedJoules(client, mine.playerId, ratings.matchId)) ?? { amount: 0, owed: false }) : null;
  return {
    state: "settled",
    result: {
      ...rest,
      players: players.map(({ extras: _extras, userId, ...p }) => ({ ...p, playerId: pub(userId) })),
      recorded: recorded ? (({ extras: _extras, key: _key, ownerId, ...r }) => ({ ...r, ownerId: pub(ownerId) }))(recorded) : null,
      ...(placings !== undefined ? { placings: placings ? Object.fromEntries(Object.entries(placings).map(([id, place]) => [pub(id), place])) : null } : {}),
      ...(ending !== undefined ? { ending: ending ? { kind: ending.kind, leavers: ending.leavers.map(pub), youDropped: !!viewerId && ending.leavers.some((id) => now(id) === viewerId) && (await viewerDropped(client, rest.matchId, viewerId)) } : null } : {}),
      ratings: ratings?.ok ? { ...ratings, players: ratings.players.map((p) => ({ ...p, ...(credited && p === mine ? { joules: credited.amount, joulesOwed: credited.owed } : {}), playerId: pub(p.playerId) })) } : ratings,
    },
  };
}

/**
 * The stored rows a finished match is settled on. Every read must succeed: a score of zero for an unanswered game is
 * only ever the answer of a successful read (server reliability, 24 Dec 2026).
 */
async function readForSettling(client: Db, matchId: string, roomId: string) {
  const { readPrivatePuzzles } = await import("@/lib/data/rooms.server");
  const players = orThrow(await readMatchPlayers(client, matchId), "rated settle: players");
  const results = orThrow(await readRoomResults(client, roomId), "rated settle: results") ?? [];
  const priv = orThrow(await readPrivatePuzzles(client, roomId), "rated settle: private puzzles");
  if (players.length === 0) throw new Error("the match has no players");
  return { players, results, priv };
}

/**
 * Settles a finished match once: builds the result, calls W3a's recordRatedMatch, stores the players' runs. The claim
 * is a lease (claimSettle): a match whose settler stopped is settled by a later caller, and W3a answers a match it has
 * already recorded with its stored outcome, so nothing moves twice. "playing" also means "not settled yet, ask again".
 */
export async function settleMatch(client: Db, matchId: string, nowMs: number): Promise<SettleOutcome> {
  await reviewDepartures(client, matchId, nowMs);
  const match = orThrow(await readRatedMatch(client, matchId), "rated match");
  if (!match) return { state: "missing" };
  if (match.status === "settled" && match.result) return { state: "settled", result: match.result as unknown as RatedSettlement };
  // An abort (left during set-up, Joe 12 Nov 2026): never settled, never handed to the ratings engine.
  if (match.ended === "abort") return { state: "aborted", leavers: storedLeavers(match), ...(match.ended_step === UNPLAYED_STEP ? { unplayed: true as const } : {}) };
  if (!match.duel_id) return { state: "missing" };
  const room = orThrow(await readRoom(client, match.duel_id), "rated room");
  if (!room) return { state: "missing" };
  const finishedMs = roomFinishedAtMs(room);
  if (finishedMs === null || (match.status !== "playing" && match.status !== "settling")) return { state: "playing" };
  const finishedAt = nowIso(Number.isFinite(finishedMs) ? finishedMs : nowMs);
  if (await nothingPlayed(client, match, room)) {
    orThrow(await claimMatchEnd(client, matchId, { ended: "abort", at: finishedAt, step: UNPLAYED_STEP, leavers: asJson([]) }), "rated match end");
    return settleMatch(client, matchId, nowMs);
  }
  const claimed = orThrow(await claimSettle(client, matchId, finishedAt), "rated settle claim");
  if (!claimed) return { state: "playing" };
  try {
    const { players, results, priv } = await readForSettling(client, matchId, room.id);
    const pubs = Array.isArray(room.puzzles_public) ? (room.puzzles_public as unknown as PuzzleData[]) : [];
    const puzzles = pubs.map((p, i) => mergePuzzle(p, priv[i]));
    // W3d: a 4- or 8-player match is settled on its placings (multiSettlement); then every match takes the same path.
    const multi = FORMAT_PLAYERS[match.format as RatedFormat] > 2 ? await import("./multi/multiQueue.server") : null;
    // The games played: every dealt game, or fewer when the match stopped as soon as it was won (matchClinched).
    // A forfeit ends the room mid-match: the games fully played when it ended (at least the first).
    const forfeit = match.ended === "forfeit";
    const upTo = forfeit
      ? Math.max(1, room.current_round - (["starting", "round_title", "intro", "puzzle"].includes(room.phase) ? 1 : 0))
      : room.current_round;
    let played = puzzles.slice(0, Math.max(1, Math.min(puzzles.length, upTo)));
    // A forfeit's leavers; or, in a 4- or 8-player match that played on, the players found gone for good on the way.
    const leavers = forfeit
      ? storedLeavers(match)
      : players
          .filter((p) => p.gone_at)
          .sort((x, y) => msOf(x.gone_at!) - msOf(y.gone_at!))
          .map((p) => ({ userId: p.user_id, at: p.gone_at!, step: "" }));
    // W3d: a 4- or 8-player match settles through multiSettlement (placings by points, then total score; W3b's leaver
    // rule: leavers below everyone who stayed, latest leaver highest). A 1v1 through buildMatchResult.
    const build = (rows: RoundResultRow[]) =>
      multi
        ? multi.multiSettlement({ match, players, puzzles: played, results: rows, finishedAt, leavers })
        : buildMatchResult({ match: { ...match, finished_at: finishedAt }, players, puzzles: played, results: rows, finishedAt, leavers });
    let result = build(results);
    // W3a's recordRatedMatch, once per match (idempotent on the id): a passing failure throws and the settle retries.
    const forRatings = toRatingsResult(result);
    if (forRatings) result.ratings = await (await ratingsReady()).recordRatedMatch(forRatings);
    // Rated by an earlier settler that stopped before saying so: the report shows the scores it was rated on.
    if (result.ratings?.ok && result.ratings.status === "duplicate") {
      const { readRatedRecord } = await import("@/lib/data/ratings.server");
      const rated = resultsAsRated(orThrow(await readRatedRecord(client, matchId), "rated settle: rated input")?.result ?? null, players, results);
      if (rated && (rated.changed || rated.games !== played.length)) {
        played = puzzles.slice(0, rated.games);
        result = { ...build(rated.results), ratings: result.ratings };
      }
    }
    if (!orThrow(await markSettled(client, matchId, claimed, asJson(result), nowIso(nowMs)), "rated settle: result")) {
      // Another caller took the claim over and settled it: their stored result is the match's.
      const now = orThrow(await readRatedMatch(client, matchId), "rated match");
      if (now?.status === "settled" && now.result) return { state: "settled", result: now.result as unknown as RatedSettlement };
      throw new Error("the match left settlement before its result was stored");
    }
    // The match is settled whatever becomes of the recorded-run pool (a run missing from it is one opponent fewer).
    try {
      await storeRatedRuns(client, match, players, puzzles, results);
    } catch (error) {
      console.error("[rated] runs not stored", matchId, error instanceof Error ? error.message : error);
    }
    if (multi) multi.recordMultiFinished(result);
    return { state: "settled", result };
  } catch (error) {
    // A release that fails too runs out with the lease.
    const { error: held } = await releaseSettle(client, matchId, claimed);
    if (held) dbError(held, "rated settle release");
    console.error("[rated] settle failed", matchId, error instanceof Error ? error.message : error);
    return { state: "playing" };
  }
}

/** Where such a match is said to have ended (`ended_step`). */
const UNPLAYED_STEP = "live";
/**
 * Whether every game of this match was played live and not one came to a result (the live server was down, or both lines went
 * each time; docs/rated/live-ranked.md): there is nothing to rate, and 0–0 would be rated as a draw. It ends as a match that
 * nobody left does, with nobody named. Never true of a match with an ordinary game in it, or one already ended.
 */
async function nothingPlayed(client: Db, match: RatedMatchRow, room: { id: string; current_round: number; puzzles_public: unknown }): Promise<boolean> {
  if (match.kind !== "live" || match.status !== "playing" || match.ended) return false;
  const played = (Array.isArray(room.puzzles_public) ? (room.puzzles_public as unknown as PuzzleData[]) : []).slice(0, Math.max(1, room.current_round));
  if (!played.length || !played.every((p) => isLiveRound(p))) return false;
  return !(orThrow(await readRoomResults(client, room.id), "rated settle: results") ?? []).length;
}

/** The room's results with each live player's scores as the ratings engine recorded them (null: nothing to go by). */
function resultsAsRated(input: Json | null, players: RatedMatchPlayerRow[], results: RoundResultRow[]): { results: RoundResultRow[]; games: number; changed: boolean } | null {
  const games = (input as { games?: unknown } | null)?.games;
  if (!Array.isArray(games) || !games.length) return null;
  let changed = false;
  const out = [...results];
  games.forEach((g, i) => {
    for (const p of players) {
      const score = (g as { scores?: Record<string, unknown> } | null)?.scores?.[p.user_id];
      if (typeof score !== "number") continue;
      const at = out.findIndex((r) => r.player_slot === p.slot && r.round_number === i + 1);
      if (at < 0 ? score === 0 : out[at]!.score === score) continue;
      changed = true;
      // An answer that wasn't there when the match was rated, or was graded otherwise: only its score is put back.
      if (at < 0) out.push({ player_slot: p.slot, round_number: i + 1, score } as RoundResultRow);
      else out[at] = { ...out[at]!, score };
    }
  });
  return { results: out, games: games.length, changed };
}

/** Each live player's run of a settled match joins the recorded-run pool (a player who answered every game). */
async function storeRatedRuns(client: Db, match: RatedMatchRow, players: RatedMatchPlayerRow[], puzzles: PuzzleData[], results: RoundResultRow[]): Promise<void> {
  // A match played live is between two people: nobody can play against one side of it later.
  if (puzzles.some((p) => isLiveRound(p))) return;
  const rows = [];
  for (const p of players) {
    const rounds: SourceRound[] = [];
    for (let i = 0; i < puzzles.length; i++) {
      const row = results.find((r) => r.player_slot === p.slot && r.round_number === i + 1);
      if (!row) break;
      rounds.push({
        puzzle: puzzles[i]!, score: row.score, msRemaining: row.ms_remaining, reactionAvgMs: row.reaction_avg_ms, answer: row.answer,
        look: (row as { look?: Json | null }).look ?? null, flagged: gradeFlagged(row.extra), extra: extraOf(row.extra),
      });
    }
    // Only a run of every dealt game (a match stopped early, 2–0, leaves none), and never one the replay flagged.
    if (rounds.length !== puzzles.length || rounds.some((r) => r.flagged)) continue;
    rows.push({
      key: `rated:${match.id}:${p.user_id}`,
      owner_id: p.user_id,
      match_id: match.id,
      format: match.format,
      choice: match.choice,
      owner_rating: p.rating_before,
      games: asJson(rounds.map((r) => toRecordedGame(r, true))),
      duel_id: match.duel_id!,
      slot: p.slot,
      look: asJson(rounds.map((r) => r.look)),
    });
  }
  orThrow(await insertRatedRuns(client, rows), "rated runs");
}

/** Settles every finished match the player is in (a queue join runs it first). */
export async function settleOpenMatches(client: Db, userId: string, nowMs: number): Promise<void> {
  const ids = orThrow(await readOpenMatchIds(client, userId), "rated open matches");
  for (const id of ids) await settleMatch(client, id, nowMs);
}

/** How long after a match ends the phones have it to themselves before the sweep settles it. */
const SETTLE_QUIET_S = 60;
/** Matches settled in one sweep. */
const SETTLE_BATCH = 25;

/**
 * Settles finished matches nobody's phone came back for (the Cron Trigger, every 5 minutes): both players closed the
 * app at the finish, or settling failed and nobody asked again. The same settleMatch, so it still happens once.
 */
export async function settleFinishedMatches(client: Db, nowMs: number): Promise<{ found: number; settled: number }> {
  const finished = orThrow(await readMatchesToSettle(client, SETTLE_QUIET_S, SETTLE_BATCH), "rated matches to settle");
  // Matches still open that every phone has left: settling reviews who has gone first, which ends them.
  const left = orThrow(await readMatchesLeft(client, SETTLE_QUIET_S, SETTLE_BATCH), "rated matches left");
  const ids = [...new Set([...finished, ...left])];
  let settled = 0;
  for (const id of ids) {
    try {
      if ((await settleMatch(client, id, nowMs)).state === "settled") settled += 1;
    } catch (error) {
      console.error("[rated] sweep: not settled", id, error instanceof Error ? error.message : error);
    }
  }
  return { found: ids.length, settled };
}

/* ------------------------------------------------------------------ rematch */

export type RematchOutcome = { state: "waiting" } | { state: "agreed"; match: RatedMatchView } | { state: "closed" };

/** How long after the match an agreed rematch may still be made (a failed or stopped attempt is made again); then it is off. */
const REMATCH_MAKE_MS = REMATCH_WINDOW_MS + 2 * CLAIM_GRACE_MS;

/**
 * The players of an agreed rematch as they stand now, "closed" when they may not play it (one is banned, ranked play
 * closed to one, or one has finished placement and the other hasn't: placement only ever meets placement), or null
 * when a rating can't be read (ask again).
 */
async function rematchEntries(client: Db, userId: string, match: RatedMatchRow, players: RatedMatchPlayerRow[], nowMs: number, switches: RatedSwitches): Promise<QueueEntry[] | "closed" | null> {
  const { roomRefusal } = await import("@/lib/safety/moderation.server");
  const option = { format: match.format as RatedFormat, choice: match.choice as RatedChoice };
  const entries: QueueEntry[] = [];
  for (const p of players) {
    const { account } = await hasAccount(client, p.user_id);
    if (!(await isOpenTo(client, p.user_id, account, switches))) return "closed";
    if (await roomRefusal(client, p.user_id, { caller: p.user_id === userId })) return "closed";
    const rating = await (await ratingsReady()).matchRating(p.user_id, option);
    if (!rating) return null;
    entries.push({ userId: p.user_id, ...option, rating: Math.round(rating.rating), joinedAtMs: nowMs, placement: rating.placement });
  }
  return entries.some((e) => e.placement !== entries[0]!.placement) ? "closed" : entries;
}

export async function requestRematch(client: Db, userId: string, matchId: string, nowMs: number, switches: RatedSwitches = RATED_SWITCHES): Promise<RematchOutcome> {
  const found = await participantMatch(client, matchId, userId);
  if (!found || found.match.kind !== "live") return { state: "closed" };
  const { match, room } = found;
  if (match.ended) return { state: "closed" };
  const finishedMs = roomFinishedAtMs(room);
  const over = finishedMs === null || nowMs - finishedMs > REMATCH_MAKE_MS;
  if (match.rematch_match_id) {
    const view = await matchView(client, match.rematch_match_id, userId, nowMs);
    if (view) return { state: "agreed", match: view };
    // Reserved but never made (the caller making it stopped): let go after a while, and made again if there is time.
    const freed = orThrow(await releaseRematch(client, matchId, match.rematch_match_id, CLAIM_GRACE_MS / 1000), "rated rematch");
    if (!freed) return { state: over ? "closed" : "waiting" };
  }
  if (over) return { state: "closed" };
  const accepted = (rows: RatedMatchPlayerRow[]) => rematchAgreed(finishedMs, rows.map((p) => (p.rematch_at ? msOf(p.rematch_at) : null)));
  if (!rematchOpen(finishedMs, nowMs) && !accepted(found.players)) return { state: "closed" };
  if (ratedOptionRefusal(match.format, match.choice, switches)) return { state: "closed" };
  const mine = found.players.find((p) => p.user_id === userId)!;
  if (!mine.rematch_at) {
    orThrow(await writeRematchAccept(client, matchId, userId, nowIso(nowMs)), "rated rematch");
    recordEvents({ event: "rematch_requested", playerId: userId, props: { format: match.format } });
  }
  const players = orThrow(await readMatchPlayers(client, matchId), "rated match players");
  if (!accepted(players)) return { state: "waiting" };
  // Both are in: the match is settled first (W3a's 4-a-day count sees it, and placement may have ended with it).
  if ((await settleMatch(client, matchId, nowMs)).state !== "settled") return { state: "waiting" };
  const entries = await rematchEntries(client, userId, match, players, nowMs, switches);
  if (entries === "closed") return { state: "closed" };
  if (!entries) return { state: "waiting" };
  // Then one caller takes both seats at once, or nobody does, and makes the match.
  const rematchId = crypto.randomUUID();
  const reserve = orThrow(await reserveRematch(client, matchId, rematchId), "rated rematch");
  // Someone has gone on to another search or match.
  if (reserve === "busy") return { state: "closed" };
  if (reserve === "reserved") {
    try {
      await createLiveMatch(client, { matchId: rematchId, format: match.format as RatedFormat, choice: match.choice as RatedChoice, players: entries, rematchOf: matchId }, nowMs);
    } catch (error) {
      // A release that fails too is picked up by the next call, or a new search (orphanedClaim).
      const { error: held } = await releaseRematch(client, matchId, rematchId);
      if (held) dbError(held, "rated rematch release");
      throw error;
    }
    // The seats are the match's now. A row left behind is cleared by the player's next search.
    for (const p of entries) await deleteClaimedEntry(client, p.userId, rematchId);
    recordEvents({ event: "rematch_accepted", playerId: userId, props: { format: match.format } });
  }
  const again = orThrow(await readRatedMatch(client, matchId), "rated match");
  const view = again?.rematch_match_id ? await matchView(client, again.rematch_match_id, userId, nowMs) : null;
  return view ? { state: "agreed", match: view } : { state: "waiting" };
}

/**
 * Whether a rated room's match is won once game `round` has its result (best of N stops as soon as one side can't be
 * caught, matchClinched). False for every ordinary room, and on any read failure (play simply goes on).
 */
export async function ratedMatchClinched(client: Db, room: { id: string; round_count: number; puzzles_public: unknown }, round: number): Promise<boolean> {
  try {
    return await clinchedBy(client, room, round);
  } catch {
    return false;
  }
}

/** ratedMatchClinched, throwing on a failed read (a game with no stored result counts as 0, as everywhere). */
async function clinchedBy(client: Db, room: { id: string; round_count: number; puzzles_public: unknown }, round: number): Promise<boolean> {
  const { readMatchByRoom } = await import("@/lib/data/rated.server");
  const match = orThrow(await readMatchByRoom(client, room.id), "rated match by room");
  if (!match || round >= room.round_count) return false;
  const pubs = Array.isArray(room.puzzles_public) ? (room.puzzles_public as unknown as PuzzleData[]) : [];
  // A failed read is not a round nobody scored in: thrown, so play goes on (the catch below).
  const rows = orThrow(await readRoomResults(client, room.id), "rated results") ?? [];
  const recorded = match.kind === "recorded" ? storedRecorded(match) : null;
  const games: GameScores[] = [];
  for (let i = 0; i < round; i++) {
    const puzzle = pubs[i];
    if (!puzzle) return false;
    const tie = tieRoundFor(puzzle);
    const a = rows.find((r) => r.player_slot === 1 && r.round_number === i + 1);
    const b = recorded ? undefined : rows.find((r) => r.player_slot === 2 && r.round_number === i + 1);
    const rec = recorded?.games[i];
    games.push({
      a: a?.score ?? 0,
      b: recorded ? (rec?.score ?? 0) : (b?.score ?? 0),
      aTimeMs: roundTimeUsedMs(a, tie),
      bTimeMs: recorded ? (rec?.timeMs ?? tie.limitMs) : roundTimeUsedMs(b, tie),
      ...gamePlaces(a?.extra, recorded ? rec?.extra : b?.extra),
    });
  }
  return matchClinched(games, room.round_count);
}

/* ------------------------------------------------------------------ W3c: head to head, a room's match */

/** Two players' rated record against each other, from the caller's side (live rated matches only). */
export interface HeadToHead {
  wins: number;
  losses: number;
  draws: number;
  played: number;
}

/**
 * Who won a settled 1v1, as it was rated (rated audit F4, 24 Dec 2026): level on games is a draw to the ratings engine,
 * while the stored `winner` breaks it on points. The engine's own answer where it gave one, else the stored winner.
 */
export function ratedWinnerOf(result: Pick<RatedSettlement, "winner" | "players" | "ratings"> | null): Side | undefined {
  const first = result?.players?.[0];
  const rated = result?.ratings?.ok && first ? result.ratings.players?.find((p) => p.playerId === first.userId)?.result : undefined;
  if (!first || !rated) return result?.winner;
  const mine: Side = first.slot === 1 ? "a" : "b";
  return rated === "draw" ? "draw" : rated === "win" ? mine : mine === "a" ? "b" : "a";
}

/** Whether a settled match counts towards a head-to-head record: never one the ratings engine froze for a flagged run (a match from before 25 Dec 2026). */
function countsHeadToHead(result: unknown): boolean {
  const r = result as { ratings?: { ok?: boolean; players?: { frozen?: string | null }[] } | null } | null;
  const players = r?.ratings && r.ratings.ok ? (r.ratings.players ?? []) : [];
  return !players.some((p) => p.frozen === "flagged_run");
}

/**
 * The caller's rated record against `opponentId`: wins, losses and draws in settled live rated matches between the two
 * (the stored winner, slot 1 = side a). Recorded matches are left out (a recorded run's owner never played the caller),
 * and so is a match frozen for a flagged run (it moved nobody's rating). The caller against themselves: all zero.
 */
export async function headToHead(client: Db, userId: string, opponentId: string): Promise<HeadToHead> {
  const record: HeadToHead = { wins: 0, losses: 0, draws: 0, played: 0 };
  if (!opponentId || opponentId === userId) return record;
  const between = orThrow(await readSettledLiveMatchesBetween(client, userId, opponentId), "rated head to head");
  for (const mine of between) {
    const winner = ratedWinnerOf(mine.result as unknown as RatedSettlement | null);
    if ((winner !== "a" && winner !== "b" && winner !== "draw") || !countsHeadToHead(mine.result)) continue;
    record.played += 1;
    if (winner === "draw") record.draws += 1;
    else if ((winner === "a") === (mine.slot === 1)) record.wins += 1;
    else record.losses += 1;
  }
  return record;
}

/** A room's rated match, as the room screen needs it after a reload, in another tab or on another device. */
export interface RatedRoomInfo {
  matchId: string;
  format: RatedFormat;
  choice: RatedChoice;
  kind: "live" | "recorded";
  /** The dealt games (a best of N's N; the match may stop sooner once decided). */
  totalGames: number;
  status: string;
  /** An abort or a forfeit (Joe, 12 Nov 2026), else null. */
  ended: "abort" | "forfeit" | null;
}

/**
 * From a room id: the rated match it is (match id, format, choice, kind), or null when it is not a rated room, or the
 * caller is not one of the match's players (nothing about another player's rated match is given away).
 */
export async function ratedRoomInfo(client: Db, roomId: string, userId: string): Promise<RatedRoomInfo | null> {
  const match = await matchOfRoom(client, roomId);
  if (!match || !isRatedFormat(match.format) || !isRatedChoice(match.choice)) return null;
  const players = orThrow(await readMatchPlayers(client, match.id), "rated match players");
  if (!players.some((p) => p.user_id === userId)) return null;
  return {
    matchId: match.id,
    format: match.format,
    choice: match.choice,
    kind: match.kind === "recorded" ? "recorded" : "live",
    totalGames: FORMAT_GAMES[match.format],
    status: match.status,
    ended: match.ended === "abort" || match.ended === "forfeit" ? match.ended : null,
  };
}

/* ------------------------------------------------------------------ leaving a match (Joe, 12 Nov 2026) */

/** When the first game's intro appears in a room whose Prepare to Duel starts then: its own fixed deadlines (starting, then the title). */
export function firstIntroAtMs(startsMs: number, tape = false): number {
  return startsMs + (tape ? TAPE_MS : DUEL_START_MS) + ROUND_TITLE_MS;
}

function introAtOf(match: RatedMatchRow): number {
  return match.intro_at ? msOf(match.intro_at) : firstIntroAtMs(msOf(match.created_at));
}

/** The set-up step a moment falls in: the VS screen ("starting") or the first game's title. */
function setupStepAt(match: RatedMatchRow, atMs: number): string {
  return atMs < introAtOf(match) - ROUND_TITLE_MS ? "starting" : "round_title";
}

/** Games fully played in a room: every round before the current one, and the current one from its reveal on. */
function gamesPlayed(room: { current_round: number; phase: string; status: string }): number {
  if (room.status === "finished") return room.current_round;
  return Math.max(0, room.current_round - (["starting", "round_title", "intro", "puzzle"].includes(room.phase) ? 1 : 0));
}

/** A stored leaver of a match. */
export interface MatchLeaver {
  userId: string;
  at: string;
  step: string;
}

export function storedLeavers(match: { leavers?: Json | null }): MatchLeaver[] {
  const raw = Array.isArray(match.leavers) ? (match.leavers as unknown[]) : [];
  return raw.flatMap((x) => {
    const r = x as Partial<MatchLeaver> | null;
    return r && typeof r.userId === "string" && typeof r.at === "string" ? [{ userId: r.userId, at: r.at, step: String(r.step ?? "") }] : [];
  });
}

/** The room's players as the server sees them now (heartbeats laid over). */
async function seenPlayers(client: Db, roomId: string) {
  const { withPresence } = await import("@/lib/duel/presence.server");
  return withPresence(client, roomId, orThrow(await readPlayers(client, roomId), "rated room players") ?? []);
}

export type DepartureOutcome = { state: "none" } | { state: "aborted"; leavers: MatchLeaver[] } | { state: "forfeit"; leavers: MatchLeaver[] };

/**
 * Looks at who has left a live rated match and acts once (every heartbeat and poll calls it; every step is guarded, so
 * any number of callers make one ending). A recorded match is left alone unless its player pressed Leave
 * (runOutLeftRecorded). An abort marks the match abandoned, closes the room and puts the players who stayed straight back
 * in the queue; a forfeit ends the room now (it then settles as a loss for the leavers, settleMatch); a 4- or 8-player
 * leaver is marked gone and the rest play on.
 */
export async function reviewDepartures(client: Db, matchId: string, nowMs: number): Promise<DepartureOutcome> {
  const match = orThrow(await readRatedMatch(client, matchId), "rated match");
  if (match && match.kind === "recorded") await runOutLeftRecorded(client, match, nowMs);
  if (!match || match.kind !== "live" || !match.duel_id) return { state: "none" };
  if (match.ended === "abort" || match.ended === "forfeit") {
    // The match is ended first, then its room: a call that stopped between the two is finished by the next one (guarded
    // on the room still playing, so nothing already ended changes).
    if (match.status !== "settled") orThrow(await endRatedRoom(client, match.duel_id, match.ended_at ?? nowIso(nowMs), match.ended === "abort"), "rated room end");
    return { state: match.ended === "abort" ? "aborted" : "forfeit", leavers: storedLeavers(match) };
  }
  if (match.status !== "playing") return { state: "none" };
  const room = orThrow(await readRoom(client, match.duel_id), "rated room");
  if (!room || room.status !== "in_progress") return { state: "none" };
  // A round played live is decided by its match first, which has its own rule for who has gone; then this looks.
  if (room.phase === "puzzle" && isLiveRound(room.puzzles_public[room.current_round - 1])) {
    await (await import("@/lib/live/attempt/attempt.server")).liveRoundPending(client, room, nowMs);
    return { state: "none" };
  }
  const roster = orThrow(await readMatchPlayers(client, matchId), "rated match players");
  const seen = await seenPlayers(client, room.id);
  const players: DeparturePlayer[] = roster.map((p) => {
    const row = seen.find((s) => s.user_id === p.user_id);
    const last = row ? Math.max(msOf(row.last_seen_at), msOf(row.joined_at)) : null;
    return {
      userId: p.user_id,
      lastSeenMs: last !== null && Number.isFinite(last) ? last : null,
      leftAtMs: p.left_at ? msOf(p.left_at) : null,
      goneAtMs: p.gone_at ? msOf(p.gone_at) : null,
    };
  });
  let played = gamesPlayed(room);
  if (roster.length === 2 && played < room.current_round && players.every((p) => nowMs - (awaySinceMs(p) ?? 0) > DEPARTURE_GRACE_MS)) {
    // Both gone, but each had already sent this game in: it was played, though nobody was there to reveal it.
    const rows = orThrow(await readRoomResults(client, room.id), "rated results") ?? [];
    if ([1, 2].every((slot) => rows.some((r) => r.player_slot === slot && r.round_number === room.current_round))) played = room.current_round;
  }
  // Thrown on a failed read, never taken for "undecided": a match won on its games must not end any other way.
  const decided = roster.length === 2 && (await clinchedBy(client, room, played));
  const playedOut = roster.length === 2 && played >= room.round_count;
  const verdict = departureVerdict({ nowMs, introAtMs: introAtOf(match), players, decided, playedOut });
  if (verdict.kind === "none") return { state: "none" };
  if (verdict.kind === "over") {
    // Decided and nobody left to press on: the room ends as of its last step, and the match settles on its games.
    orThrow(await endRatedRoom(client, room.id, room.phase_started_at ?? nowIso(nowMs), false), "rated room end");
    return { state: "none" };
  }
  const at = nowIso(nowMs);
  if (verdict.kind === "nobody") {
    // No result (Joe, 26 Dec 2026): closed like an abort, with nobody named as its leaver, so nobody's rating or Joules
    // move and neither waits longer for their next search. Neither is put back in the queue: their phones aren't there.
    const claimed = orThrow(await claimMatchEnd(client, matchId, { ended: "abort", at, step: room.phase, leavers: asJson([]) }), "rated match end");
    if (!claimed) return reviewDepartures(client, matchId, nowMs);
    orThrow(await endRatedRoom(client, room.id, at, true), "rated room end");
    return { state: "aborted", leavers: [] };
  }
  const toStored = (list: Departure[], step: (d: Departure) => string): MatchLeaver[] =>
    list.map((d) => ({ userId: d.userId, at: nowIso(d.atMs), step: step(d) }));

  if (verdict.kind === "abort") {
    const leavers = toStored(verdict.leavers, (d) => setupStepAt(match, d.atMs));
    const claimed = orThrow(
      await claimMatchEnd(client, matchId, { ended: "abort", at, step: leavers[0]?.step ?? room.phase, leavers: asJson(leavers) }),
      "rated match end",
    );
    if (!claimed) return reviewDepartures(client, matchId, nowMs);
    // The stayers go back to searching whatever happens here; the next review ends a room this couldn't.
    const { error: unended } = await endRatedRoom(client, room.id, at, true);
    if (unended) dbError(unended, "rated room end");
    recordEvents(leavers.map((l) => ({ event: "rated_match_aborted" as const, playerId: l.userId, props: { step: l.step, format: match.format } })));
    // The players who stayed go straight back to searching, for the same format and choice.
    const gone = new Set(leavers.map((l) => l.userId));
    for (const p of roster) {
      if (gone.has(p.user_id)) continue;
      // Only a player whose phone is still there: if everyone has gone, nobody searches until they are back.
      const seat = players.find((x) => x.userId === p.user_id);
      if (!seat || nowMs - (awaySinceMs(seat) ?? 0) > DEPARTURE_GRACE_MS) continue;
      try {
        await joinQueue(client, p.user_id, { format: match.format, choice: match.choice }, nowMs, RATED_SWITCHES, { requeue: true });
      } catch {
        // A refused or failed search leaves them on the abort notice; they can search again from it.
      }
    }
    return { state: "aborted", leavers };
  }

  const stepNow = room.phase;
  if (verdict.kind === "gone") {
    // gone_at is when they went (their Leave or last heartbeat), so the latest leaver places highest of them.
    for (const d of verdict.leavers) orThrow(await markMatchPlayersGone(client, matchId, [d.userId], nowIso(d.atMs)), "rated leaver");
    orThrow(await markRoomPlayersLeft(client, room.id, verdict.leavers.map((d) => d.userId)), "rated leaver");
    return { state: "none" };
  }
  // A forfeit: every leaver (earlier ones of a 4- or 8-player match included), in the order they went.
  const leavers = toStored(verdict.leavers, () => stepNow);
  const claimed = orThrow(await claimMatchEnd(client, matchId, { ended: "forfeit", at, step: stepNow, leavers: asJson(leavers) }), "rated match end");
  if (!claimed) return reviewDepartures(client, matchId, nowMs);
  // The room ends first: it is what the settle waits for. The leavers are on the match (storedLeavers) already.
  orThrow(await endRatedRoom(client, room.id, at, false), "rated room end");
  for (const l of leavers) {
    const { error: unmarked } = await markMatchPlayersGone(client, matchId, [l.userId], l.at);
    if (unmarked) dbError(unmarked, "rated leaver");
  }
  const { error: unseated } = await markRoomPlayersLeft(client, room.id, leavers.map((l) => l.userId));
  if (unseated) dbError(unseated, "rated leaver");
  recordEvents(
    leavers.map((l) => ({ event: "rated_match_forfeited" as const, playerId: l.userId, props: { format: match.format, games_played: gamesPlayed(room) } })),
  );
  return { state: "forfeit", leavers };
}

/**
 * A recorded match whose player pressed Leave (rated audit F3, 24 Dec 2026). Leave is for good ("You can't rejoin this
 * game") and nobody else is in the room to move it on, so its open match refused every later search. The games left run
 * out as the room's own timers would have them, unplayed at 0 against the run's scores, and the match then settles as any
 * other. A closed app is not a Leave: that player's next search goes back to the match.
 */
async function runOutLeftRecorded(client: Db, match: RatedMatchRow, nowMs: number): Promise<void> {
  if (match.status !== "playing" || !match.duel_id) return;
  const room = orThrow(await readRoom(client, match.duel_id), "rated room");
  if (!room || room.status !== "in_progress") return;
  const seats = orThrow(await readPlayers(client, room.id), "rated room players") ?? [];
  if (!seats.length || seats.some((p) => p.status !== "left")) return;
  // It stops at the game that decides it, as a played match does.
  let last = Math.max(1, room.current_round);
  while (last < room.round_count && !(await clinchedBy(client, room, last))) last += 1;
  orThrow(await endRunOutRoom(client, room.id, last, nowIso(nowMs)), "rated room end");
}

/** From a room id: review its rated match's departures (heartbeat, phase moves, Leave). Ordinary rooms: nothing. */
export async function reviewRatedRoom(client: Db, roomId: string, nowMs: number): Promise<void> {
  try {
    const match = await matchOfRoom(client, roomId);
    if (match && match.kind === "live" && match.status === "playing") await reviewDepartures(client, match.id, nowMs);
  } catch (error) {
    console.error("[rated] departure review failed", roomId, error instanceof Error ? error.message : error);
  }
}

/** A sign of life this fresh isn't stored again: the header's score alone asks once a second. */
const SIGN_OF_LIFE_EVERY_MS = 2_000;

/**
 * Any call the server accepts from a phone is its player being there (Joe, 27 Dec 2026): in a live match being played it
 * is stored as a heartbeat is, so a player whose answers get through is never taken for gone because their heartbeats
 * don't. Asked once the server has taken the call, never for one it refused; ordinary rooms: nothing. As with a
 * heartbeat, who has left is looked at before a player silent past the grace counts as back: coming back first never wins
 * a match both had gone from. It never fails the call it came with.
 */
export async function noteSignOfLife(client: Db, where: { roomId: string } | { matchId: string }, userId: string): Promise<void> {
  try {
    const match = "matchId" in where ? orThrow(await readRatedMatch(client, where.matchId), "rated match") : await matchOfRoom(client, where.roomId);
    if (!match || match.kind !== "live" || match.status !== "playing" || match.ended || !match.duel_id) return;
    const me = (await seenPlayers(client, match.duel_id)).find((p) => p.user_id === userId);
    if (!me || me.status === "left") return;
    const silentMs = Date.now() - Math.max(msOf(me.last_seen_at), msOf(me.joined_at));
    if (silentMs < SIGN_OF_LIFE_EVERY_MS) return;
    if (silentMs > DEPARTURE_GRACE_MS) await reviewDepartures(client, match.id, Date.now());
    const { recordSeen } = await import("@/lib/duel/presence.server");
    await recordSeen(client, match.duel_id, userId, nowIso(Date.now()));
  } catch (error) {
    console.error("[rated] sign of life failed", error instanceof Error ? error.message : error);
  }
}

/**
 * A player who never got to a live game, and so lost it and was marked as leaving (live/attempt noShowsLeft), is here after
 * all: their phone says so, with the room in front of them, inside the same twenty seconds (docs/rated/live-ranked.md). The
 * game stays lost; the match goes on. Never undoes a Leave they pressed: that one came before the game was settled, or has
 * no such game behind it. True when the match goes on for them.
 */
export async function stayAfterNoShow(client: Db, roomId: string, userId: string, nowMs: number): Promise<boolean> {
  const match = await matchOfRoom(client, roomId);
  if (!match || match.kind !== "live") return false;
  // Too late is too late: who has gone is looked at first.
  await reviewDepartures(client, match.id, nowMs);
  const [now, room] = [orThrow(await readRatedMatch(client, match.id), "rated match"), orThrow(await readRoom(client, roomId), "rated room")];
  if (!now || now.status !== "playing" || now.ended || !room || room.status !== "in_progress") return false;
  const round = gamesPlayed(room);
  const settled = orThrow(await readLiveStoredAt(client, { duel_id: roomId, game_index: gameIndexOf(room), round_number: round }), "rated stay: live");
  if (!settled) return false;
  // Twice: the mark may be made between the read and the write.
  for (let go = 0; go < 2; go++) {
    const me = orThrow(await readMatchPlayers(client, match.id), "rated match players").find((p) => p.user_id === userId);
    if (!me || (me.left_at && msOf(me.left_at) < msOf(settled))) return false;
    // A pair's no-show has a row that says so; in a race they have none.
    const mine = (orThrow(await readRoomResults(client, roomId), "rated results") ?? []).find((r) => r.player_slot === me.slot && r.round_number === round);
    if (mine && liveAbsence(mine.extra).missed !== "me") return false;
    if (orThrow(await noteNoShowStays(client, match.id, userId, me.left_at, nowIso(Math.max(nowMs, msOf(settled)))), "rated stay")) return true;
  }
  return false;
}

/** A player's own Leave in a rated room: noted (it starts their grace, or aborts during set-up), never a disband. */
export async function leaveRatedRoom(client: Db, roomId: string, userId: string, nowMs: number): Promise<boolean> {
  const match = await matchOfRoom(client, roomId);
  if (!match) return false;
  if (match.kind === "live" && match.status === "playing") {
    orThrow(await markMatchPlayerLeft(client, match.id, userId, nowIso(nowMs)), "rated leave");
    await reviewDepartures(client, match.id, nowMs);
  } else if (match.kind === "recorded") {
    await settleMatch(client, match.id, nowMs);
  }
  return true;
}
