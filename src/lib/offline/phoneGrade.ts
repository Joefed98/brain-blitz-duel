/**
 * The phone marks the round it has just played (24 Dec 2026; docs/offline-practice.md "The phone's own score"), with the
 * server's own code (phoneGradePlugin.ts) and exactly as the server marks a queued run (practice.functions.ts
 * gradePracticeRun: the time left held to the round's length, then gradeAnswer). The result is provisional: it is shown
 * and kept beside the round on this phone, never sent, and the server's replaces it.
 *
 * A sealed game's hidden part is not here. Any read of it is noticed and the round gets no phone result, so a score never
 * rests on, or gives away, something the phone doesn't hold.
 */
import { phoneScores } from "@/config/offlineScoresConfig";
import type { Graded, SubmitExtra } from "@/lib/duel/grade";
import { stampNoRun } from "@/lib/duel/noRun";
import { sealedKeysOf } from "@/lib/duel/secrets";
import type { PuzzleData } from "@/lib/duel/types";

/** A round's result as this phone worked it out. */
export interface PhoneResult {
  provisional: true;
  score: number;
  isCorrect: boolean;
  msRemaining: number;
  reactionAvgMs: number | null;
  correctCount: number | null;
  errors: number | null;
  extra: Record<string, unknown> | null;
}

/** The result with the answer as the grade read it, for the answer screen; the kept round has the answer already. */
export interface PhoneGraded {
  result: PhoneResult;
  answer: string;
}

/** The server's own functions, as phoneGradePlugin.ts bundles them. */
export interface Marking {
  gradeAnswer: (puzzle: PuzzleData, sent: string, msRemaining: number, extra?: SubmitExtra, receivedMsRemaining?: number) => Graded;
  practiceTrustedMs: (puzzle: PuzzleData, claimedMs: number, start: undefined) => { ms: number };
}

/**
 * The puzzle with a stand-in in every sealed field the phone lacks. The marking may pass a stand-in about (it often copies
 * the whole puzzle); looking inside one, comparing it as a number or listing it is what `touched` reports.
 */
export function watchSealed(puzzle: PuzzleData): { puzzle: PuzzleData; touched: () => boolean } {
  let touched = false;
  const note = () => {
    touched = true;
  };
  const handler: ProxyHandler<unknown[]> = {};
  for (const trap of ["get", "has", "ownKeys", "getOwnPropertyDescriptor", "getPrototypeOf"] as const)
    (handler as Record<string, unknown>)[trap] = (...args: unknown[]) => {
      note();
      return (Reflect[trap] as (...a: unknown[]) => unknown)(...args);
    };
  const standIn = new Proxy<unknown[]>([], handler);
  const watched = { ...(puzzle as unknown as Record<string, unknown>) };
  for (const key of sealedKeysOf(puzzle)) if (!(key in watched)) watched[key] = standIn;
  return { puzzle: watched as unknown as PuzzleData, touched: () => touched };
}

/** Marks a round with the server's own code, or null when it needs something the phone doesn't hold. */
export function gradeOnPhone(marking: Marking, puzzle: PuzzleData, answer: string, msRemaining: number, sent?: SubmitExtra): PhoneGraded | null {
  const watched = watchSealed(puzzle);
  let graded: Graded;
  let extra: Record<string, unknown> | null;
  try {
    const { ms } = marking.practiceTrustedMs(puzzle, msRemaining, undefined);
    // How a round nobody played is marked is a stamp the phone never sees (noRun.ts): every deal this version is given has it.
    graded = marking.gradeAnswer(stampNoRun(watched.puzzle), answer, ms, sent, undefined);
    // As the server sends it: through JSON (which also looks inside a stand-in that reached the breakdown).
    extra = graded.extra ? (JSON.parse(JSON.stringify(graded.extra)) as Record<string, unknown>) : null;
  } catch {
    return null;
  }
  if (watched.touched() || !Number.isFinite(graded.score)) return null;
  return {
    answer: graded.answer,
    result: {
      provisional: true,
      score: graded.score,
      isCorrect: graded.isCorrect,
      msRemaining: graded.storedMs,
      reactionAvgMs: graded.reactionAvgMs,
      correctCount: graded.correctCount,
      errors: graded.errors,
      extra,
    },
  };
}

let loading: Promise<Marking | null> | null = null;

/** Fetches the marking code ahead of the finish (from the offline copy), so the result is ready when the round ends. */
export function loadPhoneGrade(): Promise<Marking | null> {
  loading ??= import("./phoneGradeCode").then(
    ({ gradeAnswer, practiceTrustedMs }) => (gradeAnswer && practiceTrustedMs ? { gradeAnswer, practiceTrustedMs } : null),
    () => {
      loading = null;
      return null;
    },
  );
  return loading;
}

/** The phone's own result for a round played away from the server, or null (switched off, or it needs the server). */
export async function phoneGrade(puzzle: PuzzleData, answer: string, msRemaining: number, extra?: SubmitExtra): Promise<PhoneGraded | null> {
  if (!phoneScores(puzzle.type)) return null;
  const marking = await loadPhoneGrade();
  return marking ? gradeOnPhone(marking, puzzle, answer, msRemaining, extra) : null;
}
