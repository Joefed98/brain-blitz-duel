/**
 * Runs played away from the server (offline practice, 31 Oct 2026). Each finished run is stored on the phone
 * (IndexedDB) with its game, stamps, pack seed, the full answer (move list or input log, exactly what the
 * phone would have sent) and when it was played. When there is a connection the queue is sent, oldest first,
 * to the server's practice grading (practiceGradeQueuedFn), which replays and grades each run exactly as
 * online practice does; the server's score is the one kept. A run stays queued until the server has
 * confirmed or rejected it: a failed send leaves it for the next try. Confirmed runs update this device's
 * practice best; a rejected run shows "Couldn't be confirmed", never a score. Practice only: no room,
 * tournament, daily or challenge ever reads this queue.
 *
 * 24 Dec 2026 (the offline pass; docs/offline-practice.md): a run the server fails on is left for later and the rest
 * still go; only one tab sends at a time; a full phone never loses the round on screen (`held` below); and with
 * src/config/offlineScoresConfig.ts on, a run also keeps the phone's own result (`phone`), shown until the server's
 * comes. That result is never sent: `queuedPayload` is the whole message.
 *
 * 25 Dec 2026 (Joe): a run is sent only while the player who played it is signed in, and only they see it waiting.
 */
import { APP_BUILD_ID } from "@/lib/appVersion";
import { splitClientCounters } from "@/lib/arcade/diagnosticsWire";
import { practiceRunRecord, runStarLine, type PracticeRunProgress } from "@/lib/practice/progress";
import { setProvisionalRuns } from "@/lib/practice/provisionalRuns";
import { levelOf } from "@/lib/practice/progressRules";
import { applyPracticeRun, sessionUserId } from "@/lib/practice/useProgress";
import { recordPracticeGoals } from "@/lib/duel/practiceGoals";
import { queueChallengeMoments } from "@/lib/challenges/challengesClient";
import { stampSignature } from "@/lib/duel/practiceStamps";
import type { SubmitExtra } from "@/lib/duel/grade";
import type { PuzzleData, PuzzleType } from "@/lib/duel/types";

import { deleteOne, getAll, putOne, update } from "./db";
import { emitOfflineChange } from "./events";
import { isOnline } from "./online";
import type { PhoneResult } from "./phoneGrade";

export type QueuedRunStatus = "queued" | "confirmed" | "rejected";

export interface QueuedRun {
  id: string;
  type: PuzzleType;
  /** The deal's stamp signature: the stamps the run was played (and is graded) on. */
  stamp: string;
  /** The pack seed (null for a live deal whose answer couldn't be sent). */
  packSeed: number | null;
  puzzle: PuzzleData;
  sealed: string;
  answer: string;
  msRemaining: number;
  extra?: SubmitExtra;
  playedAt: number;
  /** The phone's own score for an arcade run (its simulation's), shown as provisional; null for puzzles. */
  provisional: number | null;
  status: QueuedRunStatus;
  attempts: number;
  /** The server's result once confirmed. */
  score?: number;
  isCorrect?: boolean;
  /** This run beat the device's practice best when confirmed. */
  improved?: boolean;
  /** This run earned its game's star on its level when the server counted it. */
  starEarned?: boolean;
  resolvedAt?: number;
  reason?: string;
  /** How often the server failed on this run (not a lost connection): such a run is sent after the others. */
  failures?: number;
  /** Who played it (the session's auth id): only they see it, and it is sent only for them. On this phone only. */
  player?: string | null;
  /** The phone's own result (phoneGrade.ts), shown until the server's comes. On this phone only: never sent. */
  phone?: PhoneResult;
  /** The server's breakdown, kept only when its score isn't the phone's (the answer screen, if still open, takes it). */
  serverExtra?: Record<string, unknown> | null;
}

/** Confirmed and rejected runs are kept this long for the Practice tab's list, then dropped. */
export const RESOLVED_KEEP_MS = 7 * 24 * 3600_000;

/** The phone's own score in an arcade run's answer (the counters after "~"), or null. */
export function provisionalScore(answer: string): number | null {
  const score = splitClientCounters(answer).counters?.["score"];
  return typeof score === "number" && Number.isFinite(score) ? Math.max(0, score) : null;
}

/** Runs this phone couldn't store (its storage is full or blocked): kept until the app closes, and still sent. */
const held = new Map<string, QueuedRun>();

export async function readRuns(): Promise<QueuedRun[]> {
  let stored: QueuedRun[] = [];
  try {
    stored = await getAll<QueuedRun>("runs");
  } catch {
    /* storage blocked: only what this visit holds */
  }
  return [...stored.filter((r) => !held.has(r.id)), ...held.values()].sort((a, b) => a.playedAt - b.playedAt);
}

/** Stores a run. With no room: the runs already answered for go first, then it is held in memory. */
async function saveRun(run: QueuedRun): Promise<void> {
  try {
    await putOne("runs", run);
    held.delete(run.id);
    return;
  } catch {
    held.set(run.id, run);
  }
  try {
    const answered = (await getAll<QueuedRun>("runs")).filter((r) => r.status !== "queued");
    if (answered.length === 0) return;
    for (const old of answered) await deleteOne("runs", old.id);
    await putOne("runs", run);
    held.delete(run.id);
  } catch {
    /* held */
  }
}

/** Notes what became of a run. With no room even for that, an answered run leaves the store, so it is never sent again. */
async function changeRun(run: QueuedRun, patch: Partial<QueuedRun>): Promise<void> {
  const inMemory = held.get(run.id);
  if (inMemory) {
    held.set(run.id, { ...inMemory, ...patch });
    return;
  }
  try {
    await update<QueuedRun>("runs", run.id, (r) => (r ? { ...r, ...patch } : r));
  } catch {
    held.set(run.id, { ...run, ...patch });
    if (patch.status) await deleteOne("runs", run.id).catch(() => {});
  }
}

/** Whether a run is this player's. One with no known player (an older version's, or played before any sign-in) is anyone's. */
export function playedBy(run: Pick<QueuedRun, "player">, player: string | null): boolean {
  return !run.player || run.player === player;
}

/** The signed-in player's own runs, for the Practice tab. */
export async function readMyRuns(): Promise<QueuedRun[]> {
  const runs = await readRuns();
  if (!runs.some((r) => r.player)) return runs;
  const player = await sessionUserId();
  return runs.filter((r) => playedBy(r, player));
}

/** Lays this player's waiting runs over their bests, stars and challenge bars (practice/provisionalRuns.ts). */
export async function showWaitingRuns(): Promise<void> {
  const waiting = (await readMyRuns()).filter((r) => r.status === "queued" && r.phone);
  setProvisionalRuns(
    waiting.map((r) => ({ type: r.type, level: levelOf((r.puzzle as { level?: unknown }).level), score: r.phone!.score, extra: r.phone!.extra })),
  );
}

/** Asks the browser not to clear this app's storage, once there is a round to lose. Firefox asks the player, so not there. */
function protectStorage(): void {
  try {
    if (/firefox/i.test(navigator.userAgent)) return;
    void navigator.storage?.persist?.().catch(() => {});
  } catch {
    /* no such API */
  }
}

export async function queueRun(run: Omit<QueuedRun, "id" | "status" | "attempts" | "stamp" | "provisional" | "player"> & { arcade: boolean }): Promise<QueuedRun> {
  const { arcade, ...rest } = run;
  const record: QueuedRun = {
    ...rest,
    id: `${run.playedAt.toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
    stamp: stampSignature(run.puzzle),
    provisional: run.phone ? run.phone.score : arcade ? provisionalScore(run.answer) : null,
    status: "queued",
    attempts: 0,
    player: await sessionUserId(),
  };
  await saveRun(record);
  protectStorage();
  await showWaitingRuns();
  emitOfflineChange();
  // Analytics (lib/analytics/clientEvents.ts): queued with its time and sent once the phone is back online.
  void import("@/lib/analytics/clientEvents").then(({ trackClientEvent }) =>
    trackClientEvent("offline_game_played", { game: String(run.puzzle.type) }),
  );
  return record;
}

export interface GradeResponse {
  classicClock?: import("../duel/practiceChallenges").ClassicClock;
  status: "graded" | "rejected";
  reason?: string;
  score?: number;
  isCorrect?: boolean;
  /** The server's stored extra as JSON text (practice goals read its parts). */
  extraJson?: string | null;
  /** What the run did to the account's stars and bests once the server counted it (wave 2 C1a). */
  progress?: PracticeRunProgress | null;
}

export interface FlushDeps {
  /** Signs in again (a fresh token) before anything is sent. */
  ensureSession: () => Promise<unknown>;
  grade: (run: QueuedRun) => Promise<GradeResponse>;
}

/** Everything a queued run sends: the deal, its seal, the inputs and the time left. Never a score or the phone's result. */
export function queuedPayload(run: QueuedRun) {
  return {
    puzzle: run.puzzle,
    sealed: run.sealed,
    answer: run.answer,
    msRemaining: run.msRemaining,
    ...(run.extra ? { extra: run.extra } : {}),
    clientVersion: APP_BUILD_ID,
  };
}

async function defaultGrade(run: QueuedRun): Promise<GradeResponse> {
  const { practiceGradeQueuedFn } = await import("@/lib/duel/practice.functions");
  return (await practiceGradeQueuedFn({ data: queuedPayload(run) })) as GradeResponse;
}

async function defaultSession(): Promise<unknown> {
  const { ensureSession } = await import("@/lib/duel/session");
  return ensureSession();
}

let flushing: Promise<void> | null = null;

/** Failures in a row before a send gives up for now: the server is unwell, rather than one run being bad. */
const FAILURES_IN_A_ROW = 3;
/** How long a tab waits for another tab's send before leaving it to the next try. */
const OTHER_TAB_MS = 30_000;

/** The connection dropped, or the server asked us to wait: nothing else would get through now either. */
function stopSending(error: unknown): boolean {
  if (!isOnline()) return true;
  const text = error instanceof Error ? `${error.name} ${error.message}` : String(error);
  return /failed to fetch|load failed|networkerror|network connection|timed? ?out|abort|busy right now/i.test(text);
}

/** One tab sends at a time, so two never store the same run twice. The one that waited then reads what is left. */
async function onlyThisTab(send: () => Promise<void>): Promise<void> {
  const locks = typeof navigator === "undefined" ? undefined : navigator.locks;
  if (!locks) return send();
  const name = "joulz-offline-queue";
  const free = await locks.request(name, { ifAvailable: true }, async (lock) => {
    if (lock) await send();
    return lock !== null;
  });
  if (free) return;
  const wait = new AbortController();
  const timer = setTimeout(() => wait.abort(), OTHER_TAB_MS);
  try {
    await locks.request(name, { signal: wait.signal }, async () => {
      clearTimeout(timer);
      // The other tab has sent them: the screens here re-read the store.
      emitOfflineChange();
      await send();
    });
  } catch (error) {
    if (!wait.signal.aborted) throw error;
  } finally {
    clearTimeout(timer);
  }
}

/** Sends this player's queued runs, oldest first (ones the server has failed on last); a lost connection leaves the rest queued. */
export function flushQueue(deps: FlushDeps = { ensureSession: defaultSession, grade: defaultGrade }): Promise<void> {
  if (flushing) return flushing;
  if (!isOnline()) return Promise.resolve();
  flushing = onlyThisTab(async () => {
    try {
      const runs = await readRuns();
      const now = Date.now();
      // Old confirmed or rejected runs are dropped (the queue never loses one that isn't resolved).
      for (const run of runs) {
        if (run.status !== "queued" && (run.resolvedAt ?? now) < now - RESOLVED_KEEP_MS) {
          await update<QueuedRun>("runs", run.id, () => null).catch(() => null);
        }
      }
      const queued = runs.filter((r) => r.status === "queued").sort((a, b) => (a.failures ?? 0) - (b.failures ?? 0));
      if (queued.length === 0) return;
      let inARow = 0;
      // An expired sign-in is refreshed first; without one, nothing is sent.
      try {
        await deps.ensureSession();
      } catch {
        return;
      }
      for (const run of queued) {
        // Another player's round waits for them (asked again each time: the player can change while the queue is going).
        if (!playedBy(run, await sessionUserId())) continue;
        let result: GradeResponse;
        try {
          result = await deps.grade(run);
        } catch (error) {
          const stop = stopSending(error);
          await changeRun(run, { attempts: run.attempts + 1, ...(stop ? {} : { failures: (run.failures ?? 0) + 1 }) });
          if (stop || ++inARow >= FAILURES_IN_A_ROW) return;
          continue;
        }
        inARow = 0;
        if (result.status === "rejected") {
          await changeRun(run, { status: "rejected", reason: result.reason ?? "rejected", resolvedAt: Date.now() });
        } else {
          const score = Math.max(0, Number(result.score) || 0);
          // Stars and bests count only now, once the server has graded the run (its own `progress`).
          const best = practiceRunRecord(result.progress, null);
          applyPracticeRun(run.type, result.progress);
          // Practice challenges from the server's own grade, as an online run's (device ticks until C1b).
          let extra: Record<string, unknown> | null = null;
          try {
            extra = result.extraJson ? (JSON.parse(result.extraJson) as Record<string, unknown>) : null;
          } catch {
            extra = null;
          }
          recordPracticeGoals(run.type, score, extra, best.best, undefined, result.classicClock);
          // Practice challenges (wave 2 C1b): the ones the server completed on this synced run, for the list's moment.
          queueChallengeMoments((result as { challenges?: unknown }).challenges);
          await changeRun(run, {
            status: "confirmed",
            score,
            isCorrect: result.isCorrect === true,
            improved: best.improved,
            starEarned: runStarLine(result.progress) !== null,
            resolvedAt: Date.now(),
            ...(run.phone && run.phone.score !== score ? { serverExtra: extra } : {}),
          });
        }
        await showWaitingRuns();
        emitOfflineChange();
      }
    } catch {
      /* the store went away mid-send: the next try reads it again */
    }
  }).finally(() => {
    flushing = null;
  });
  return flushing;
}

/** Someone else is signed in now: the Practice tab shows their runs, and theirs are sent. */
export function playerChanged(): Promise<void> {
  emitOfflineChange();
  return flushQueue();
}
