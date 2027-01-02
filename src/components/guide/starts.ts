import { useEffect, useRef, useState } from "react";

import type { ArcadeInputEvent } from "@/lib/arcade/engine";
import { preloadGameArt } from "@/lib/arcade/gameArt.renderer";
import { preloadGameData } from "@/lib/duel/gamePreload";
import { stillOf, type Guide } from "@/lib/guides/types";

/** What an arcade clip carries on from: the run's own inputs and its sim's state after `tick`. */
export interface Start {
  feed: { events: Map<number, ArcadeInputEvent>; taps: Set<number> };
  state: unknown;
  tick: number;
}
/** The slice of each frame spent stepping ahead (ms). */
const SLICE_MS = 7;

export const partKey = (step: number, part: number): string => `${step}.${part}`;

/**
 * Steps each recorded run through the game's own sim to every part's first tick, a slice a frame, the first step's run
 * first. `calm` (Reduce Motion): to the moment each step's still is of.
 */
export function useStarts(guide: Guide, calm: boolean): { ready: boolean; starts: Map<string, Start> } {
  const starts = useRef(new Map<string, Start>()).current;
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let off = false;
    const { puzzle, log, steps } = guide;
    void (async () => {
      const [{ makeStepper, parseRun }, { decodeInputEvents, TICKS_PER_SECOND }] = await Promise.all([import("@/lib/replay/steppers"), import("@/lib/arcade/engine"), preloadGameArt(puzzle.type), preloadGameData(puzzle.type)]);
      const wanted = steps.flatMap((step, s) => {
        const still = calm && step.parts.length ? stillOf(guide, step) : null;
        return step.parts.map((part, p) => {
          const clip = log.clips[part.clip]!;
          return { key: partKey(s, p), run: clip.run ?? 0, tick: (clip.from ?? 0) + (still?.[0] === p ? Math.round((still[1] * TICKS_PER_SECOND) / 1000) : 0) };
        });
      });
      if (!log.runs) return void (off || setReady(true));
      const first = (calm && wanted.find((w) => w.key === partKey(0, stillOf(guide, steps[0]!)[0]))) || wanted[0]!;
      const order = [first.run, ...log.runs.keys()].filter((r, i, all) => all.indexOf(r) === i);
      let sliceEnds = performance.now() + SLICE_MS;
      for (const index of order) {
        const due = wanted.filter((w) => w.run === index).sort((a, b) => a.tick - b.tick);
        if (!due.length) continue;
        const run = log.runs[index]!;
        const stepper = makeStepper(puzzle, run);
        if (!stepper) throw new Error(`no replay for ${puzzle.type}`);
        const field = parseRun(run).inputField;
        // A tap game's log is its ticks alone; every other game's events carry a kind and their values.
        const tapLog = !field.includes(":");
        const feed: Start["feed"] = {
          events: new Map(tapLog ? [] : decodeInputEvents(field).map((e) => [e.t, e])),
          taps: new Set(tapLog ? field.split(",").filter(Boolean).map(Number) : []),
        };
        let state = stepper.init();
        let tick = 0;
        for (const want of due) {
          while (tick < want.tick && !stepper.isOver(state)) {
            state = stepper.step(state, ++tick);
            if (performance.now() > sliceEnds) {
              await new Promise(requestAnimationFrame);
              if (off) return;
              sliceEnds = performance.now() + SLICE_MS;
            }
          }
          starts.set(want.key, { feed, state: structuredClone(state), tick });
          if (want === first && !off) setReady(true);
        }
      }
    })().catch((error) => console.error("[guide] could not step its run", error));
    return () => {
      off = true;
    };
  }, [guide, calm, starts]);
  return { ready, starts };
}
