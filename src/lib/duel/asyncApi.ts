/**
 * The phone's side of the async-room and daily calls (21 Oct 2026): each makes sure the device has
 * its anonymous session first, as the room API does (api.ts). Nothing here grades or stores.
 */
import { solutionLockText, type SolutionLock } from "./asyncRoom";
import { inputTypeField } from "@/lib/inputType";
import { APP_BUILD_ID } from "@/lib/appVersion";

import {
  asyncAttemptFn,
  asyncCheckMovesFn,
  asyncCheckWordFn,
  asyncRevealFn,
  asyncRoundStartFn,
  asyncSubmitFn,
} from "./asyncRoom.functions";
import { dailyBoardFn, dailyStartFn, dailyStatusFn } from "./daily.functions";
import type { AsyncAttemptView } from "./asyncRoom";
import type { DailyBoardView, DailyKind, DailyStatus } from "./daily";
import type { SubmitExtra } from "./grade";
import type { MovesView } from "./moves";
import type { PuzzleData, RoundResultRow } from "./types";
import { ensureSession } from "./session";

export async function dailyStatus(): Promise<DailyStatus> {
  // No session is started for this: a visitor who never plays stays signed out.
  const status = (await dailyStatusFn()) as DailyStatus;
  // The server couldn't tell: a failed load, as a lost connection is (the Daily's Try again; Home keeps its last card).
  if (status.failed) throw new Error("The Daily couldn't be read");
  return status;
}

export async function startDaily(
  kind: DailyKind,
  displayName: string,
  look: { colour?: number | null; icon?: string | null },
): Promise<
  | { ok: true; roomId: string; created: boolean }
  | { ok: false; message: string; nameRefused?: boolean; suggestions?: string[] }
> {
  await ensureSession();
  return (await dailyStartFn({
    data: { kind, displayName, colour: look.colour ?? null, icon: look.icon ?? null },
  })) as never;
}

export async function dailyBoard(
  kind: DailyKind,
  day: "today" | "yesterday",
): Promise<DailyBoardView> {
  await ensureSession();
  return (await dailyBoardFn({ data: { kind, day } })) as DailyBoardView;
}

export async function asyncAttempt(roomId: string): Promise<AsyncAttemptView | null> {
  await ensureSession();
  const result = (await asyncAttemptFn({ data: { roomId } })) as {
    ok: boolean;
    view?: AsyncAttemptView;
  };
  return result.ok && result.view ? result.view : null;
}

export async function startAsyncRound(
  roomId: string,
  roundNumber: number,
  /** Asked for this long before the 3-2-1 ends: the round's clock starts then (asyncRoom.ts ASYNC_GO_EARLY_MS). */
  leadMs = 0,
): Promise<{ ok: true; puzzle: PuzzleData; startedAt: number } | { ok: false; message: string }> {
  await ensureSession();
  return (await asyncRoundStartFn({ data: { roomId, roundNumber, leadMs } })) as never;
}

export interface AsyncSendPayload {
  duelId: string;
  roundNumber: number;
  answer: string;
  msRemaining: number;
  extra?: SubmitExtra;
}

/** The room sender's transport for an async round (roomSend.ts retries a send that throws). */
export async function submitAsyncAnswer(payload: AsyncSendPayload): Promise<unknown> {
  await ensureSession();
  return asyncSubmitFn({
    data: {
      roomId: payload.duelId,
      roundNumber: payload.roundNumber,
      answer: payload.answer,
      msRemaining: payload.msRemaining,
      ...(payload.extra ? { extra: payload.extra } : {}),
      clientVersion: APP_BUILD_ID,
      ...inputTypeField(),
    },
  });
}

export interface AsyncReveal {
  puzzle: PuzzleData;
  result: RoundResultRow;
  missed: boolean;
  summary: string;
  detail: string[];
  correctAnswer: string | null;
  /** The solution's lock while the room is open (the puzzle is then its public half only; asyncRoom.ts SolutionLock). */
  solutionLock?: SolutionLock | null;
  /** The look the round was played in (async_results.look: skin, world, card back; display only). */
  look?: unknown;
}

export async function asyncReveal(
  roomId: string,
  roundNumber: number,
): Promise<AsyncReveal | null> {
  await ensureSession();
  const result = (await asyncRevealFn({ data: { roomId, roundNumber } })) as {
    ok: boolean;
    json?: string;
  };
  if (!result.ok || !result.json) return null;
  try {
    return JSON.parse(result.json) as AsyncReveal;
  } catch {
    return null;
  }
}

export async function asyncCheckWord(
  roomId: string,
  roundNumber: number,
  word: string,
  found: string[],
  path?: number[],
) {
  await ensureSession();
  return asyncCheckWordFn({ data: { roomId, roundNumber, word, found, path: path ?? [] } });
}

export async function asyncCheckMoves(
  roomId: string,
  roundNumber: number,
  moves: string,
): Promise<MovesView | null> {
  await ensureSession();
  return (await asyncCheckMovesFn({ data: { roomId, roundNumber, moves } })) as MovesView | null;
}

/** The reveal's locked-solution line for an async reveal, or null when the solution is open (SolutionLock). */
export function revealLockLine(reveal: Pick<AsyncReveal, "solutionLock"> | null | undefined): string | null {
  return reveal?.solutionLock ? solutionLockText(reveal.solutionLock) : null;
}
