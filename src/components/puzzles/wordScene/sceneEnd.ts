import { useMemo, type CSSProperties } from "react";

import { useRoundEnd } from "@/lib/roundEnd/moment";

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
  const moment = useRoundEnd(type);
  return useMemo(() => {
    if (!moment) return { end: null, attrs: {}, style: {} };
    const settled = moment.still || moment.phase !== "finish";
    const from = settled ? 0 : Math.min(0, moment.startedAt - performance.now());
    return {
      end: { result: moment.outcome.result, cause: moment.outcome.result === "loss" ? moment.outcome.cause : null, settled, boxed: moment.phase === "box" },
      attrs: { "data-end": moment.outcome.result, "data-end-settled": settled ? "" : undefined, "data-end-boxed": moment.phase === "box" ? "" : undefined },
      style: { "--end-from": `${Math.round(from)}ms` } as CSSProperties,
    };
  }, [moment]);
}

/** A finish element's own start and length on the finish's timeline (word-scene.css `[data-t]`). */
export const timed = (start: number, length: number, style?: CSSProperties): CSSProperties =>
  ({ ...style, "--t0": `${start}ms`, "--t": `${length}ms` }) as CSSProperties;
