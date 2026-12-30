/**
 * One-game challenges on the server (stage 8 PR 8; oneGameChallenge.ts has the rules): making one from a stored result
 * the caller owns, and what its link shows. Playing it is the friend challenge's own path (startChallenge, then the
 * async-room calls), so a friend's round is dealt, timed and graded exactly as a challenge round is.
 *
 * Only a result the caller owns, graded and stored by the server, and settled: a room round once it stops taking
 * answers (never while anyone may still answer it), a counted Practice play (its kept deal), a Daily round once the day
 * has closed (its board and solutions are open by then), or the caller's own finished one-game challenge. Never a run
 * the server flagged, a missed round or a retired game. The challenger's row is copied as it was stored (never
 * regraded) and their score fixed in the challenge's row.
 */
import { platesFor } from "@/lib/identity/plates.server";
import { puzzleLevel } from "@/lib/levels/levels";
import { recordEvents } from "@/lib/data/events.server";
import { readAttempt } from "@/lib/data/async.server";
import { readChallengeFromResult, readPracticeResult } from "@/lib/data/challenges.server";
import type { Db } from "@/lib/data/db.server";
import { readPlayers } from "@/lib/data/players.server";
import { readRoundResults } from "@/lib/data/results.server";
import { readPrivatePuzzles, readRoom } from "@/lib/data/rooms.server";
import { readAsyncPrivate } from "@/lib/data/async.server";

import {
  attemptFor,
  attemptView,
  boardAttemptsIn,
  importFinishedAttempt,
  resultsOf,
  retiredClosed,
  roomById,
  type AsyncResultRow,
} from "./asyncRoom.server";
import { dbError, orThrow } from "./dbError";
import { gameIndexOf, recordChallengeEvent } from "./betaRecord.server";
import { CHALLENGE_MAX_PLAYERS, CHALLENGE_ROOM_KIND } from "./challenge";
// challenge.server.ts is loaded when needed (as challenge.functions.ts does): it imports generate.server.ts, and a static
// import from here made the production build's generate.server chunk a shared one with mangled export names
// (standard-live-check reads `gradeAnswer` and `buildRoomPuzzles` from it by name; src/lib/round/deal.server.ts).
import type { ChallengeRow } from "./challenge.server";
const challengeServer = () => import("./challenge.server");
import { oneGameRefParts, roundAnswersIn, type OneGameInfo, type OneGameSource } from "./oneGameChallenge";
import { isLiveRound } from "@/lib/live/attempt/round";
import { isPlayable, puzzlePrepMs, puzzleTimeLimitMs } from "./registry";
import { mergePuzzle } from "./secrets";
import { newRoomSeed } from "./selection";
import type { DuelRow, PuzzleData } from "./types";

type Who = { name: string; colour: number | null; icon: string | null };
type Fail = { ok: false; message: string };
type CopiedRow = Omit<AsyncResultRow, "id" | "room_id" | "attempt_id" | "user_id">;

const iso = (ms: number) => new Date(ms).toISOString();
const msOf = (stamp: string | null | undefined) => (stamp ? Date.parse(stamp) : Number.NaN);

/** The Daily's own kinds (never the Plus archive's replays, never Score Attack). */
const DAILY_KINDS = new Set(["daily_puzzle", "daily_arcade"]);
/** A room round stops taking answers once its reveal is over. */
const SETTLED_PHASES = new Set(["result", "standings", "winner_reveal"]);

const NOT_YOURS: Fail = { ok: false, message: "That result can’t be turned into a challenge." };

/** The server's own flag on a stored grade (a replayed arcade run that didn't hold up). */
function flagged(extra: unknown): boolean {
  return typeof extra === "object" && extra !== null && (extra as { flagged?: unknown }).flagged === true;
}

/** A stored round as the challenge copies it: its receipt kept, its start set from the time it used. */
function copied(
  puzzle: PuzzleData,
  stored: {
    answer: string | null;
    is_correct: boolean;
    ms_remaining: number;
    reaction_avg_ms: number | null;
    correct_count?: number | null;
    errors?: number | null;
    extra: unknown;
    score: number;
  },
  answeredMs: number,
): CopiedRow {
  const used = puzzlePrepMs(puzzle) + Math.max(0, puzzleTimeLimitMs(puzzle) - Math.max(0, stored.ms_remaining));
  return {
    round_number: 1,
    started_at: iso(answeredMs - used),
    answered: true,
    answered_at: iso(answeredMs),
    missed: false,
    answer: stored.answer,
    is_correct: stored.is_correct,
    ms_remaining: stored.ms_remaining,
    reaction_avg_ms: stored.reaction_avg_ms,
    correct_count: stored.correct_count ?? null,
    errors: stored.errors ?? null,
    extra: (stored.extra as Record<string, unknown> | null) ?? null,
    score: stored.score,
  };
}

type Loaded = { puzzle: PuzzleData; row: CopiedRow; seed: number } | Fail;

/** A room or rated match round the caller played, once it stopped taking answers. */
async function fromRoom(client: Db, userId: string, source: OneGameSource, nowMs: number): Promise<Loaded> {
  const { id, numbers } = oneGameRefParts(source);
  const [game, round] = numbers as [number, number];
  const duel = orThrow(await readRoom(client, id), "challenge");
  if (!duel) return NOT_YOURS;
  const room: DuelRow = duel;
  if (gameIndexOf(room) !== game || round < 1 || round > (room.round_count || 0)) return NOT_YOURS;
  const players = orThrow(await readPlayers(client, room.id, { ordered: false }), "challenge");
  const me = (players ?? []).find((p) => p.user_id === userId);
  if (!me) return NOT_YOURS;
  const rows = orThrow(await readRoundResults(client, room.id, round), "challenge");
  // The round has stopped taking answers: past its reveal, or on its reveal once every player still in the room has a
  // stored answer (one answer a player, so nobody is left to answer; roundAnswersIn in oneGameChallenge.ts).
  const answered = new Set((rows ?? []).map((r) => r.player_slot));
  const settled =
    room.status === "finished" ||
    room.current_round > round ||
    (room.current_round === round &&
      (SETTLED_PHASES.has(room.phase) ||
        (room.phase === "reveal" && roundAnswersIn((players ?? []).map((p) => ({ status: p.status, answered: answered.has(p.player_slot) }))))));
  if (!settled) return { ok: false, message: "Wait for the round to finish." };
  const mine = (rows ?? []).find((r) => r.player_slot === me.player_slot);
  const pub = (room.puzzles_public ?? [])[round - 1] as PuzzleData | undefined;
  if (!mine || !pub) return NOT_YOURS;
  // A match two players played live is no deal for one alone.
  if (isLiveRound(pub)) return { ok: false, message: "A live round can’t be turned into a challenge." };
  const priv = orThrow(await readPrivatePuzzles(client, room.id), "challenge")[round - 1];
  if (!priv) throw dbError({ message: `room ${room.id} round ${round} has no private half` }, "challenge");
  const puzzle = mergePuzzle(pub, priv);
  const at = msOf(mine.submitted_at);
  const seed = Number((room as unknown as { seed?: number }).seed) || newRoomSeed();
  return { puzzle, row: copied(puzzle, mine, Number.isFinite(at) ? at : nowMs), seed };
}

/** A counted Practice play the caller made (its deal kept 15 days). */
async function fromPractice(client: Db, userId: string, source: OneGameSource): Promise<Loaded> {
  const data = orThrow(await readPracticeResult(client, Number(source.ref)), "challenge");
  if (!data || data.deal.user_id !== userId) return { ok: false, message: "That Practice game can’t be turned into a challenge any more." };
  const d = data.deal;
  const puzzle = d.puzzle as unknown as PuzzleData;
  if (d.flagged) return NOT_YOURS;
  const row = copied(
    puzzle,
    {
      answer: d.answer,
      is_correct: data.isCorrect,
      ms_remaining: d.ms_remaining,
      reaction_avg_ms: d.reaction_avg_ms,
      extra: d.extra,
      score: d.score,
    },
    msOf(d.recorded_at),
  );
  return { puzzle, row, seed: newRoomSeed() };
}

/** A Daily round the caller played once the day has closed, or their own finished one-game challenge. */
async function fromAsync(client: Db, userId: string, source: OneGameSource, nowMs: number): Promise<Loaded> {
  const { id, numbers } = oneGameRefParts(source);
  const round = source.kind === "daily" ? numbers[0]! : 1;
  const room = await roomById(client, id);
  if (!room) return NOT_YOURS;
  if (source.kind === "daily") {
    if (!DAILY_KINDS.has(room.kind)) return NOT_YOURS;
    if (nowMs < msOf(room.closes_at)) return { ok: false, message: "Today’s Daily can be shared as a challenge once the day is over." };
  } else {
    // "Challenge them back": a one-game challenge only (a friend challenge's set is shared by its own link).
    const { challengeById } = await challengeServer();
    const found = await challengeById(client, room.id);
    if (room.kind !== CHALLENGE_ROOM_KIND || found?.meta.source !== "result") return NOT_YOURS;
  }
  const attempt = orThrow(await readAttempt(client, room.id, userId), "challenge");
  if (!attempt) return NOT_YOURS;
  const stored = (await resultsOf(client, attempt.id)).find((r) => r.round_number === round);
  const pub = room.puzzles_public[round - 1];
  if (!stored || !stored.answered || stored.missed || !pub) return NOT_YOURS;
  const priv = orThrow(await readAsyncPrivate(client, room.id), "challenge")?.[round - 1];
  if (!priv) throw dbError({ message: `room ${room.id} round ${round} has no private half` }, "challenge");
  const puzzle = mergePuzzle(pub, priv);
  const at = msOf(stored.answered_at);
  return { puzzle, row: copied(puzzle, stored, Number.isFinite(at) ? at : nowMs), seed: Number(room.seed) || newRoomSeed() };
}

/**
 * Makes (or finds) the one-game challenge for a stored result the caller owns, with the caller's own result copied in
 * as the finished attempt to beat. The function layer has checked the name and the rate limits.
 */
export async function createOneGameChallenge(
  client: Db,
  userId: string,
  source: OneGameSource,
  who: Who,
  nowMs: number,
): Promise<{ ok: true; code: string; roomId: string; created: boolean } | Fail> {
  const existing = orThrow(await readChallengeFromResult(client, userId, source.kind, source.ref), "challenge");
  // Made already, and whole once the caller's own finished attempt is in it; a call that stopped before that copy is
  // finished below, from the same stored result.
  if (existing && (await attemptFor(client, existing.room_id, userId))?.finished_at)
    return { ok: true, code: existing.code, roomId: existing.room_id, created: false };
  const loaded =
    source.kind === "room"
      ? await fromRoom(client, userId, source, nowMs)
      : source.kind === "practice"
        ? await fromPractice(client, userId, source)
        : await fromAsync(client, userId, source, nowMs);
  if ("ok" in loaded) return loaded;
  const { puzzle, row, seed } = loaded;
  if (!isPlayable(puzzle.type) || flagged(row.extra) || !Number.isFinite(row.score)) return NOT_YOURS;
  if (existing) {
    const made = await roomById(client, existing.room_id);
    if (!made) throw dbError({ message: `challenge ${existing.code}: no room` }, "challenge");
    const stored = Math.max(0, Math.min(200, Math.round(row.score)));
    await importFinishedAttempt(client, made, { userId, ...who }, [{ ...row, score: stored }], msOf(made.opens_at));
    return { ok: true, code: existing.code, roomId: existing.room_id, created: false };
  }
  const { CHALLENGE_CREATE_PER_HOUR, challengesMadeLastHour, storeChallenge } = await challengeServer();
  if ((await challengesMadeLastHour(client, userId, nowMs)) >= CHALLENGE_CREATE_PER_HOUR)
    return { ok: false, message: "That’s a lot of challenges. Try again in a while." };
  const score = Math.max(0, Math.min(200, Math.round(row.score)));
  const { room, meta } = await storeChallenge(client, {
    userId,
    seed,
    puzzles: [puzzle],
    nowMs,
    source: "result",
    categories: [],
    result: { kind: source.kind, ref: source.ref, score },
  });
  await importFinishedAttempt(client, room, { userId, ...who }, [{ ...row, score }], nowMs);
  await recordChallengeEvent(client, { room_id: room.id, code: meta.code, user_id: userId, event: "created", source: "result" });
  recordEvents({
    event: "challenge_created",
    playerId: userId,
    mode: "challenge",
    roomId: room.id,
    props: { source: "result", from: source.kind },
  });
  return { ok: true, code: meta.code, roomId: room.id, created: true };
}

/** What a one-game challenge's link shows this device (anything else, or a set of rounds, is "not found"). */
export async function oneGameInfo(client: Db, code: string, viewerId: string, nowMs: number): Promise<OneGameInfo> {
  const { challengeByCode } = await challengeServer();
  const found = await challengeByCode(client, code);
  if (!found || found.meta.source !== "result") return { found: false };
  const { room, meta } = found as { room: typeof found.room; meta: ChallengeRow };
  const puzzle = room.puzzles_public[0];
  if (!puzzle) return { found: false };
  const attempts = await boardAttemptsIn(client, room);
  const theirs = attempts.find((a) => a.user_id === meta.created_by);
  // The challenger as the viewer may see them: a hidden player (an under-18 to anyone else) is "A Joulz player".
  let challenger: { name: string; colour: number | null } | null = null;
  if (theirs) {
    // A failed read hides them (fails closed, as the plates do).
    const plates = await platesFor(
      client,
      viewerId,
      [{ userId: theirs.user_id, name: theirs.display_name, ...(theirs.colour !== null ? { colour: theirs.colour } : {}) }],
      nowMs,
    ).catch(() => null);
    const plate = plates?.get(theirs.user_id);
    if (plate && plate.kind !== "hidden") challenger = { name: theirs.display_name, colour: theirs.colour };
  }
  let mine = attempts.find((a) => a.user_id === viewerId) ?? null;
  if (mine && mine.user_id !== meta.created_by) mine = (await attemptView(client, room, mine, nowMs)).attempt;
  const closed = nowMs >= msOf(room.closes_at) || retiredClosed(room);
  const state = mine
    ? mine.finished_at || closed
      ? "done"
      : "continue"
    : closed
      ? "closed"
      : attempts.length >= CHALLENGE_MAX_PLAYERS
        ? "full"
        : "play";
  return {
    found: true,
    code: meta.code,
    roomId: room.id,
    type: puzzle.type,
    level: puzzleLevel(puzzle),
    score: meta.challenger_score ?? theirs?.total_score ?? 0,
    challenger,
    isCreator: viewerId === meta.created_by,
    state,
    expiresAt: msOf(room.closes_at),
    myScore: mine?.finished_at ? mine.total_score : null,
  };
}

