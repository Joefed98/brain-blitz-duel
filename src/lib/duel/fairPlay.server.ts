/**
 * What a room grades on a round dealt with the fair-play rule (fairRule.ts), server only: the answer as it was sent while
 * the round's own deadline stood, or the last play the phone had sent in time. submitAnswerFn grades what this returns.
 */
import { TICKS_PER_SECOND } from "@/lib/arcade/engine";
import type { Db } from "@/lib/data/db.server";
import { commitMoves, commitPlay, readCommits, readRoundStart } from "@/lib/data/fairPlay.server";
import { readStoredResultId } from "@/lib/data/results.server";
import { arcadeEarlyArrival } from "@/lib/round/wallClock";

import { gameIndexOf } from "./betaRecord.server";
import { gradedNoRun } from "./brokenLog";
import { isMissingRelation, orThrow } from "./dbError";
import { lastInTime, playCutoffMs, puzzleUsesFairRev, type Commit } from "./fairRule";
import type { SubmitExtra } from "./grade";
import type { RoomReceipt } from "./roomGrade.server";
import type { DuelRow, PuzzleData } from "./types";

export interface SentAnswer {
  answer: string;
  msRemaining: number;
  extra?: SubmitExtra | undefined;
}

export interface FairAnswer extends SentAnswer {
  receipt: RoomReceipt;
  /** Arrived after the deadline, or with nothing in it: this is the last play sent in time, whatever the answer brought. */
  late: boolean;
  startMs: number;
  /** When what is graded reached the server. */
  arrivedMs: number;
  /** The play the server had seen by then, which the answer's own account of itself is held to (fairHistory.server.ts). */
  seen: Commit[];
  /** The attempts it had asked a verdict on (attempts.server.ts), each list ended by a comma. */
  asked: Commit[];
}

type Room = Pick<DuelRow, "id"> & Partial<Pick<DuelRow, "tournament_history">>;

/** The round's start on the server, ms; null for a round with none noted (dealt without the rule, or before its tables). */
export async function roundStartMs(client: Db, room: Room, round: number): Promise<number | null> {
  const read = await readRoundStart(client, { duelId: room.id, gameIndex: gameIndexOf(room), round });
  if (read.error && isMissingRelation(read.error)) return null;
  const at = Date.parse(orThrow(read, "round start") ?? "");
  return Number.isFinite(at) ? at : null;
}

async function commitsOf(client: Db, room: Room, round: number, slot: number): Promise<{ drafts: Commit[]; asked: Commit[] }> {
  const rows = orThrow(await readCommits(client, { duelId: room.id, gameIndex: gameIndexOf(room), round, slot }), "round commits") ?? [];
  const of = (kind: "draft" | "moves") => rows.filter((r) => r.kind === kind).map((r) => ({ seq: r.seq, atMs: r.at_ms, answer: r.answer }));
  return { drafts: of("draft"), asked: of("moves") };
}

/** What to grade for an answer that reached the server at `arrivedMs`; null: as every room always has. */
export async function fairAnswer(client: Db, room: Room, slot: number, round: number, puzzle: PuzzleData, sent: SentAnswer, arrivedMs: number): Promise<FairAnswer | null> {
  if (!puzzleUsesFairRev(puzzle)) return null;
  const startMs = await roundStartMs(client, room, round);
  if (startMs === null) return null;
  // Timed from the round's own start, in the reveal too: the room's stamp is the reveal's by then.
  const receipt = (nowMs: number): RoomReceipt => ({ phase: "puzzle", phaseStartedAt: new Date(startMs).toISOString(), nowMs });
  const { drafts, asked } = await commitsOf(client, room, round, slot);
  const kept = lastInTime(puzzle, drafts);
  const seen = drafts.filter((c) => c.atMs <= playCutoffMs(puzzle));
  // Nothing in the answer, and play on record: a phone that came back without its board (another device, storage gone)
  // keeps what it had done.
  const emptied = !sent.answer && !!kept?.answer;
  if (arrivedMs - startMs <= playCutoffMs(puzzle) && !emptied) return { ...sent, receipt: receipt(arrivedMs), late: false, startMs, arrivedMs, seen, asked };
  const at = startMs + (kept ? kept.atMs : playCutoffMs(puzzle));
  // A draft claims no time left, as the time-out's own answer does.
  return { answer: kept?.answer ?? "", msRemaining: 0, receipt: receipt(at), late: true, startMs, arrivedMs: at, seen, asked };
}

/**
 * Ms until an arcade run could have been played on the server's clock; 0 when it could, and for every puzzle. The run's
 * length is the server's own replay of it, so a crash at 11 s is a run of 11 s (Night Shift stores only the replay's last
 * tick). A 2 s slack covers the phone's own clock (wallClock.ts EARLY_SLACK_MS).
 */
export function runStillOwesMs(puzzle: PuzzleData, fair: Pick<FairAnswer, "startMs" | "arrivedMs">, extra: Record<string, unknown> | null | undefined): number {
  if (gradedNoRun(extra)) return 0;
  const endTick = (extra?.["diag"] as Record<string, unknown> | null | undefined)?.["replayEndTick"];
  const ended = extra?.["endedSeconds"] ?? (typeof endTick === "number" ? endTick / TICKS_PER_SECOND : undefined);
  return arcadeEarlyArrival(puzzle, fair.startMs, fair.arrivedMs, { endedSeconds: ended })?.earlyMs ?? 0;
}

/**
 * Whether a round's solution may go to this player now: their own answer is stored, or play has closed for good. Before
 * that the round can still take an answer (a slow phone's), so nothing that would help one goes out.
 */
export async function maySeeSolution(client: Db, room: Room, slot: number, round: number, puzzle: PuzzleData, nowMs: number): Promise<boolean> {
  if (!puzzleUsesFairRev(puzzle)) return true;
  if (orThrow(await readStoredResultId(client, room.id, slot, round), "stored result")) return true;
  const startMs = await roundStartMs(client, room, round);
  return startMs === null || nowMs - startMs > playCutoffMs(puzzle);
}

/**
 * Keeps the attempts a verdict is asked on, before the verdict (attempts.server.ts). False: this list goes back on
 * attempts already answered, or the round is over, so it gets none.
 */
export async function keepAttempts(client: Db, c: { duelId: string; userId: string; round: number; puzzle: PuzzleData; moves: string; arrivedMs: number }): Promise<boolean> {
  if (!puzzleUsesFairRev(c.puzzle)) return true;
  const { attemptList, attemptsMayRestart, attemptsOf } = await import("./attempts.server");
  const moves = attemptList(attemptsOf(c.puzzle, c.moves) ?? []);
  if (!moves) return true;
  const saved = await commitMoves(client, { duelId: c.duelId, userId: c.userId, round: c.round, at: new Date(c.arrivedMs).toISOString(), moves, any: attemptsMayRestart(c.puzzle) });
  if (saved.error && isMissingRelation(saved.error)) return true;
  return orThrow(saved, "round attempts") === true;
}

/** Keeps what a phone has played so far; false when the round takes none. */
export async function keepPlay(client: Db, c: { duelId: string; userId: string; round: number; seq: number; answer: string; latestOnly: boolean; arrivedMs: number }): Promise<boolean> {
  const { arrivedMs, ...rest } = c;
  const saved = await commitPlay(client, { ...rest, at: new Date(arrivedMs).toISOString(), kind: "draft" });
  if (saved.error && isMissingRelation(saved.error)) return false;
  return orThrow(saved, "round commit") === true;
}
