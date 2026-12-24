import { useMemo, useRef, type CSSProperties } from "react";

import { useRoundEnd } from "@/lib/roundEnd/moment";
import type { PuzzleRoundEnd, RoundOutcome } from "@/lib/roundEnd/types";

/**
 * The round's end as a word scene draws it (display only): what the scene's root carries, and whether a finish is on.
 * The finishes are CSS timelines measured from the finish's first moment; `--end-from` starts a scene that mounts late
 * where the finish has got to, and a held or still finish stands at its settled last frame.
 */
export interface SceneEnd {
  result: "win" | "loss";
  cause: string | null;
  /** The settled last frame, nothing moving: reduced motion, and from the box on. */
  settled: boolean;
  /** The performance box is up. */
  boxed: boolean;
}

export function useSceneEnd(type: string): { end: SceneEnd | null; attrs: Record<`data-${string}`, string | undefined>; style: CSSProperties } {
  const live = useRoundEnd(type);
  // The moment is let go as the box closes, a little before the reveal is up: the board keeps its settled end till then.
  const last = useRef(live);
  if (live) last.current = live;
  const ended = !live && last.current !== null;
  const moment = last.current;
  return useMemo(() => {
    if (!moment) return { end: null, attrs: {}, style: {} };
    const settled = ended || moment.still || moment.phase !== "finish";
    const from = settled ? 0 : Math.min(0, moment.startedAt - performance.now());
    return {
      end: { result: moment.outcome.result, cause: moment.outcome.result === "loss" ? moment.outcome.cause : null, settled, boxed: moment.phase === "box" },
      attrs: { "data-end": moment.outcome.result, "data-end-settled": settled ? "" : undefined, "data-end-boxed": moment.phase === "box" ? "" : undefined },
      style: { "--end-from": `${Math.round(from)}ms` } as CSSProperties,
    };
  }, [moment, ended]);
}

/** A finish element's own start and length on the finish's timeline (word-scene.css `[data-t]`). */
export const timed = (start: number, length: number, style?: CSSProperties): CSSProperties =>
  ({ ...style, "--t0": `${start}ms`, "--t": `${length}ms` }) as CSSProperties;

/**
 * The stored verdict, and what ended the round. `spent` names the end a board can also reach by itself (Strikeout's
 * strikes, Swapword's swaps); left out, the clock is the only loss, even where the stage sends its own answer as it runs out.
 */
export const wordOutcome = (spent?: "strikes" | "swaps") => (end: PuzzleRoundEnd): RoundOutcome | null =>
  end.correct === null ? null : end.correct ? { result: "win" } : { result: "loss", cause: spent && end.by === "submit" ? spent : "clock" };
