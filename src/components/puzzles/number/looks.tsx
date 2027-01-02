/**
 * The Number looks' shared pieces (December 2026; docs/build-dec-2026/README.md). Presentation only: nothing here reads or
 * writes an answer, a log or a score.
 *
 * - `NumberScene`: a game's own world, drawn edge to edge from under the header to the foot (src/polish-number/looks.css).
 * - `useFinishClock`: how far the round's finish has run, frame by frame, for a finish drawn as one function of time.
 */
import { useEffect, useRef, useState, type CSSProperties, type ReactNode, type Ref } from "react";
import { flushSync } from "react-dom";

import { useBeforePaint } from "@/components/puzzles/useBeforePaint";
import { arenaFrame, cancelArenaFrame } from "@/lib/battery";
import { roundEndProgress, useRoundEnd } from "@/lib/roundEnd/moment";
import type { PuzzleStageProps } from "@/puzzles/types";
import type { RoundOutcome } from "@/lib/roundEnd/types";
import "@/polish-number/looks.css";

// These number boards no longer consult the clock or accept input once
// locked. Their own moment subscriptions, state and resize observers stay live.
export function sameLockedBoard(a: PuzzleStageProps, b: PuzzleStageProps): boolean {
  return a.locked && b.locked && a.puzzle === b.puzzle && a.stateKey === b.stateKey
    && a.practice === b.practice && a.phaseStartedAt === b.phaseStartedAt;
}

export interface SceneSize {
  width: number;
  height: number;
}

/**
 * Reads an element's size at once, and again whenever it changes, in the frame that changes it (a phone settles its screen
 * a frame or two after a round opens: scripts/first-paint-check.ts). Returns the stop.
 */
export function watchSize(el: HTMLElement, measure: () => void): () => void {
  measure();
  const now = () => flushSync(measure);
  // The window's own change comes first in a frame, before anything reads the page; the observer has every other one.
  window.addEventListener("resize", now);
  const observer = new ResizeObserver(now);
  observer.observe(el);
  return () => {
    window.removeEventListener("resize", now);
    observer.disconnect();
  };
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
    return watchSize(el, measure);
  }, []);
  return { ref, size };
}

export interface FinishClock {
  outcome: RoundOutcome;
  /** 0 at the finish's start, 1 once it has settled (and all the while the box is up, or under reduced motion). */
  p: number;
}

/** The finish as it stands now, or null while the round is played. Draws only while the finish is moving. */
export function useFinishClock(type: string, animate: "both" | "loss" = "both", until = 1): FinishClock | null {
  const moment = useRoundEnd(type);
  const moving = moment?.phase === "finish" && !moment.still && (animate === "both" || moment.outcome.result === "loss");
  const [p, setP] = useState(0);
  useEffect(() => {
    if (!moment || !moving) return;
    let frame = 0;
    const draw = () => {
      const now = roundEndProgress(moment, performance.now());
      setP(now);
      if (now < until) frame = arenaFrame(draw, 5000);
    };
    draw();
    return () => cancelArenaFrame(draw, frame);
  }, [moment, moving, until]);
  if (!moment) return null;
  return { outcome: moment.outcome, p: moving ? p : 1 };
}

/** 0 to 1 as `p` runs from `from` to `to`, eased out. */
export function span(p: number, from: number, to: number): number {
  const t = Math.max(0, Math.min(1, (p - from) / (to - from)));
  return 1 - (1 - t) * (1 - t);
}

/**
 * True in the intro's recorded demo (PuzzleDemo.tsx's own state key). Its saved touches are places on the screen they were
 * recorded on, so a game draws that older layout there until its demo is recorded again. A staged demo (StagedDemo.tsx) is
 * recorded on today's screen and plays on it.
 */
export const inIntroDemo = (stateKey: string | undefined): boolean => stateKey?.startsWith("intro-demo-") === true && !stateKey.startsWith("intro-demo-staged-");

/**
 * A fixed drawing with moving attributes. Mount its settled pose once and
 * update only the lit pieces on the existing arena clock. No React state or
 * layout reads in the frame loop. A resized drawing resumes at its current age.
 */
export function useWinPaint(type: string, prepare: () => ((p: number) => void) | undefined) {
  const moment = useRoundEnd(type);
  useBeforePaint(() => {
    if (moment?.outcome.result !== "win") return;
    const paint = prepare();
    if (!paint) return;
    let frame = 0;
    const draw = () => {
      const p = moment.phase === "finish" ? roundEndProgress(moment, performance.now()) : 1;
      paint(p);
      if (p < 1) frame = arenaFrame(draw, 5000);
    };
    draw();
    return () => cancelArenaFrame(draw, frame);
  }, [moment, prepare]);
}
