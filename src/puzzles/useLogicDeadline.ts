import { useEffect, useRef } from "react";
import { puzzlePrepMs, puzzleTimeLimitMs } from "@/lib/duel/catalogue";
import { serverNow } from "@/lib/duel/clock";
import type { PuzzleStageProps } from "./types";

/** Flood and Mosaic only. Routes key the stage by round and own the network claim.
 * A pointer event can precede both the next clock sample and React's draft effect. */
export function useLogicDeadline<T extends number[]>(
  { puzzle, phaseStartedAt, now, stateKey, onDraftAnswer }: Pick<
    PuzzleStageProps, "puzzle" | "phaseStartedAt" | "now" | "stateKey"
  > & { onDraftAnswer: PuzzleStageProps["onDraftAnswer"] },
  value: T,
  set: (next: T | ((before: T) => T)) => void,
  encode: (next: T) => string,
) {
  const revised = puzzle.type === "flood" ? puzzle.floodDeadlineRev === 1
    : puzzle.type === "nonogram" && puzzle.nonogramDeadlineRev === 1;
  const end = revised ? phaseStartedAt + puzzlePrepMs(puzzle) + puzzleTimeLimitMs(puzzle) : Infinity;
  const local = stateKey?.startsWith("practice-") || (stateKey?.startsWith("intro-demo-") && !stateKey.startsWith("intro-demo-staged-"));
  const latest = useRef(value);
  const sent = useRef<T | undefined>(undefined);
  useEffect(() => {
    // The restored draft is the only revised draft that needs publishing after mount.
    if (revised && (sent.current === value || latest.current !== value)) return;
    onDraftAnswer?.(encode(value));
    sent.current = value;
  }, [revised, value, encode, onDraftAnswer]);

  const expired = () => revised && Math.max(now, local ? Date.now() : serverNow()) >= end;
  const read = () => revised ? latest.current : value;
  const update = (next: T | ((before: T) => T)) => {
    if (!revised) return set(next);
    const result = typeof next === "function" ? next(latest.current) : next;
    latest.current = result;
    set(result);
    sent.current = result;
    onDraftAnswer?.(encode(result));
  };
  return { revised, expired, read, update };
}
