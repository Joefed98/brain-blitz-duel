/**
 * The performance box's host (its own chunk, loaded only for a game with one registered): it centres the game's own object
 * in the play area, counts the stored figures up and hands them to it through `usePerformanceBox`. It draws nothing itself.
 */
import { useEffect, useMemo, useState } from "react";

import { useGameDef } from "@/lib/duel/gameLoader";
import type { PuzzleData } from "@/lib/duel/types";
import { counted } from "@/lib/roundEnd/boxSounds";
import type { RoundEndResult } from "@/lib/roundEnd/result";
import {
  BOX_ARRIVE_MS,
  BOX_PART_MS,
  BOX_PART_STAGGER_MS,
  BOX_SCORE_MS,
} from "@/lib/roundEnd/timing";
import type { RoundEndDefinition, RoundOutcome } from "@/lib/roundEnd/types";

import { boxValues, type BoxValues } from "./boxValues";
import { PerformanceBoxContext, type BoxPart, type PerformanceBox } from "./performanceBox";
import { useBoxSounds } from "./useBoxSounds";

import "./round-end.css";

/** When everything has counted (ms from the count's start). */
export function countLength(parts: number): number {
  return Math.max(BOX_SCORE_MS, BOX_PART_STAGGER_MS * parts + BOX_PART_MS);
}

/** The figures to draw `t` ms into the count: each ends exactly on the stored one. */
export function countAt(values: BoxValues, t: number): { score: number | null; parts: BoxPart[] } {
  return {
    score: values.score === null ? null : counted(values.score, t, BOX_SCORE_MS),
    parts: values.parts.map((p, i) => {
      const at = t - BOX_PART_STAGGER_MS * (i + 1);
      const shown = p.value === null ? null : counted(p.value, at, BOX_PART_MS);
      return {
        name: p.name,
        value: p.value,
        max: p.max,
        shown,
        text: p.words ?? String(shown ?? ""),
      };
    }),
  };
}

/** Every stored figure of a result, by its stored name (nothing is worked out, and the answer is left out). */
export function storedFigures(result: RoundEndResult | null): Readonly<Record<string, unknown>> {
  if (!result || result.offline || result.score === null) return {};
  const { extra, correctCount, errors, reactionAvgMs, msRemaining } = result;
  const row = Object.entries({ correctCount, errors, reactionAvgMs, msRemaining });
  return { ...Object.fromEntries(row.filter(([, v]) => v != null)), ...extra };
}

/** The count's clock: it starts once the object has arrived and there is a score, and stops drawing when it ends. */
function useCount(ready: boolean, still: boolean, length: number): { t: number; arrived: boolean } {
  const [arrived, setArrived] = useState(still);
  const [t, setT] = useState(still ? Infinity : 0);
  useEffect(() => {
    // A preference change during the count cancels its animation frame. Land
    // the values as well, or the button stays in the counting state forever.
    if (still) {
      setArrived(true);
      setT(Infinity);
      return;
    }
    if (arrived) return;
    const timer = setTimeout(() => setArrived(true), BOX_ARRIVE_MS);
    return () => clearTimeout(timer);
  }, [arrived, still]);
  const landed = t === Infinity;
  useEffect(() => {
    if (!ready || !arrived || still || landed) return;
    const start = performance.now();
    let frame = requestAnimationFrame(function draw() {
      const now = performance.now() - start;
      setT(now >= length ? Infinity : now);
      if (now < length) frame = requestAnimationFrame(draw);
    });
    return () => cancelAnimationFrame(frame);
  }, [ready, arrived, still, length, landed]);
  return { t, arrived };
}

export default function RoundEndBox({
  puzzle,
  definition,
  outcome,
  result,
  still,
  asked = false,
  onNext,
}: {
  puzzle: PuzzleData;
  definition: RoundEndDefinition;
  outcome: RoundOutcome;
  result: RoundEndResult | null;
  still: boolean;
  /** Continue was tapped and the box is still up: what it waits for (the score, or the round's reveal) isn't here yet. */
  asked?: boolean | undefined;
  onNext: () => void;
}) {
  const achieved = useGameDef(puzzle.type)?.achieved;
  const values = useMemo(
    () => boxValues(puzzle, result, achieved, definition.boxParts, definition.line),
    [puzzle, result, achieved, definition.boxParts, definition.line],
  );
  const stored = useMemo(() => storedFigures(result), [result]);
  const pending = values.score === null;
  const { t, arrived } = useCount(!pending, still, countLength(values.parts.length));
  const { score, parts } = countAt(values, pending ? 0 : t);
  const sounds = useBoxSounds({
    type: puzzle.type,
    win: outcome.result === "win",
    arrived,
    value: values.score,
    shown: score,
    still,
    paid: values.parts.map((p) => (p.value ?? 0) > 0),
    line: values.line,
  });
  const box: PerformanceBox = {
    outcome,
    stage: !arrived ? "arriving" : pending || t !== Infinity ? "counting" : "ready",
    score: {
      shown: score,
      value: values.score,
      max: 200,
      text: score === null ? values.waiting : String(score),
      pending,
    },
    parts,
    stored,
    count: (name) => {
      const value = stored[name];
      return typeof value === "number" ? counted(value, t, BOX_PART_MS) : null;
    },
    line: values.line,
    button: {
      label: asked ? (pending ? values.waiting : "One moment…") : "Continue",
      onPress: () => {
        sounds.pressed();
        onNext();
      },
    },
    still,
  };
  const { Box } = definition;
  return (
    <div
      data-round-end-box=""
      data-box-game={puzzle.type}
      data-stage={box.stage}
      data-outcome={outcome.result}
      className="round-end-box"
    >
      <PerformanceBoxContext.Provider value={box}>
        <Box />
      </PerformanceBoxContext.Provider>
    </div>
  );
}
