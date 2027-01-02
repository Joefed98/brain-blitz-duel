/**
 * The frame loop of a live game's table: one canvas that fills its box, the play screen's own frame timing, and a tap on the
 * game's own hook for each frame. `frame` works out what is to be seen and gives back how to draw it (null: nothing this time).
 */
import { useEffect, useRef } from "react";
import { useArcadeFrameTiming } from "@/components/puzzles/useArcadeFrameTiming";
import { useNoTouchScroll } from "@/components/puzzles/noScroll";
import { reducedMotion } from "@/lib/arcade/art.renderer";
import { resetArcadeClock } from "@/lib/arcade/clock";
import { arenaFrame, cancelArenaFrame } from "@/lib/battery";
import { arcadeReducedEffects } from "@/lib/fx/lowEnd";
import { sized } from "./Stage";

export type DrawTable = (ctx: CanvasRenderingContext2D, size: { width: number; height: number }) => void;

/** `begin` is called once per `deps`, and gives the function every frame calls: the time now and the ms since the last frame. */
export function useTable(begin: () => (now: number, ms: number, still: boolean) => DrawTable | null, deps: readonly unknown[]) {
  const wrap = useRef<HTMLDivElement | null>(null);
  const canvas = useRef<HTMLCanvasElement | null>(null);
  const timing = useArcadeFrameTiming(canvas);
  useNoTouchScroll(wrap);
  useEffect(() => {
    const frame = begin();
    let id = 0;
    let last = Date.now();
    resetArcadeClock();
    const loop = (time: number) => {
      timing.begin(time);
      id = arenaFrame(loop);
      const now = Date.now();
      const draw = frame(now, now - last, reducedMotion() || arcadeReducedEffects());
      last = now;
      timing.draw();
      const size = sized(canvas.current, wrap.current);
      const ctx = canvas.current?.getContext("2d");
      if (draw && size && ctx) draw(ctx, size);
      timing.rendered();
      timing.end();
    };
    id = arenaFrame(loop);
    return () => cancelArenaFrame(loop, id);
  }, deps); // eslint-disable-line react-hooks/exhaustive-deps
  return { wrap, canvas };
}

/** Keeps a hud in React's state, changed only when it says something else. */
export function onChange<T>(set: (value: T) => void): (value: T) => void {
  let shown = "";
  return (value) => {
    const key = JSON.stringify(value);
    if (key === shown) return;
    shown = key;
    set(value);
  };
}
