/**
 * The Number looks' shared pieces (December 2026; docs/build-dec-2026/README.md). Presentation only: nothing here reads or
 * writes an answer, a log or a score.
 *
 * - `NumberScene`: a game's own world, drawn edge to edge from under the header to the foot (src/polish-number/looks.css).
 * - `PlayCounts`: the moves and par, bold white straight on the background.
 * - `useFinishClock`: how far the round's finish has run, frame by frame, for a finish drawn as one function of time.
 */
import { useEffect, useRef, useState, type CSSProperties, type ReactNode, type Ref } from "react";

import { useBeforePaint } from "@/components/puzzles/useBeforePaint";
import { arenaFrame, cancelArenaFrame } from "@/lib/battery";
import { roundEndProgress, useRoundEnd } from "@/lib/roundEnd/moment";
import type { RoundOutcome } from "@/lib/roundEnd/types";
import "@/polish-number/looks.css";

export interface SceneSize {
  width: number;
  height: number;
}

/** An element's size, read before the first paint and kept up to date. */
export function useSceneSize<T extends HTMLElement>(first: SceneSize = { width: 390, height: 792 }): { ref: Ref<T>; size: SceneSize } {
  const ref = useRef<T | null>(null);
  const [size, setSize] = useState(first);
  useBeforePaint(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => {
      const next = { width: el.clientWidth, height: el.clientHeight };
      if (next.width > 0 && next.height > 0) setSize((s) => (s.width === next.width && s.height === next.height ? s : next));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return { ref, size };
}

/** The moves, the allowance and par: bold white text on the background, no pill (puzzle-finals.md rule 2). */
export function PlayCounts({ children, className, style }: { children: ReactNode; className?: string; style?: CSSProperties }) {
  return (
    <div data-play-counts="" className={`nl-counts${className ? ` ${className}` : ""}`} style={style}>
      {children}
    </div>
  );
}

export interface FinishClock {
  outcome: RoundOutcome;
  /** 0 at the finish's start, 1 once it has settled (and all the while the box is up, or under reduced motion). */
  p: number;
}

/** The finish as it stands now, or null while the round is played. Draws only while the finish is moving. */
export function useFinishClock(type: string): FinishClock | null {
  const moment = useRoundEnd(type);
  const [p, setP] = useState(0);
  useEffect(() => {
    if (!moment || moment.phase !== "finish") return;
    let frame = 0;
    const draw = () => {
      const now = roundEndProgress(moment, performance.now());
      setP(now);
      if (now < 1) frame = arenaFrame(draw, 5000);
    };
    draw();
    return () => cancelArenaFrame(draw, frame);
  }, [moment]);
  if (!moment) return null;
  return { outcome: moment.outcome, p: moment.phase === "finish" ? (moment.still ? 1 : p) : 1 };
}

/** 0 to 1 as `p` runs from `from` to `to`, eased out. */
export function span(p: number, from: number, to: number): number {
  const t = Math.max(0, Math.min(1, (p - from) / (to - from)));
  return 1 - (1 - t) * (1 - t);
}

/**
 * True in the intro's recorded demo (PuzzleDemo.tsx's own state key). Its saved touches are places on the screen they were
 * recorded on, so a game draws that older layout there until its demo is recorded again.
 */
export const inIntroDemo = (stateKey: string | undefined): boolean => stateKey?.startsWith("intro-demo-") === true;
