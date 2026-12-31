import { useCallback, useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";

import { holdScreen, screenOnShow, type ScreenHold } from "@/components/moments/screenHold";
import { INTRO_COUNTDOWN_MS, INTRO_MS } from "@/lib/duel/types";

/**
 * Practice's intro clock (24 Dec 2026; display only). Practice has no server clock behind its 3-2-1: the round's own clock
 * starts later, once the board can be played (startGate.ts). So the count may take as long as this phone needs, and every
 * number is seen:
 *
 *  - a quick 2D start replaces the loader with the first digit, already at full strength (RoundIntro);
 *  - for instructions or a 3D start, the loader stays over the intro until the phone is keeping up;
 *  - a 3D game straight into the count also waits, within the same limit, for the board behind the count (CountdownPreview)
 *    to be drawn: building its scene would otherwise freeze the 3 for as long as it takes;
 *  - then the clock starts, on a fresh 3;
 *  - during the count a stuck frame adds one tick, never a number's worth.
 */

/** The most one tick of the count may add. */
export const COUNT_STEP_MS = 250;
/** The loading screen's picture stays at least this long over the intro, and at most HOLD_MAX_MS. */
const HOLD_MIN_MS = 150;
const HOLD_MAX_MS = 2_500;
/** The board behind the count is not on its picture yet. */
const PREVIEW_COMING = '[data-countdown-preview="wait"], [data-countdown-preview="drawing"]';
/** Two frames this close together: the phone is keeping up. */
const SMOOTH_MS = 100;

const COUNT_FROM = INTRO_MS - INTRO_COUNTDOWN_MS;

export function nextIntroMs(at: number, gap: number, hidden: boolean): number {
  // Before the count the clock is an ordinary one, but it never runs into the count; a page nobody sees doesn't wait.
  if (hidden) return at + gap;
  return at < COUNT_FROM ? Math.min(COUNT_FROM, at + gap) : at + Math.min(gap, COUNT_STEP_MS);
}

export interface IntroClock {
  /** Time into the intro, ms (INTRO_MS is GO). */
  elapsed: number;
  /** The loading screen's picture is still over it. */
  held: boolean;
  /** Begin on the instructions or straight on 3. Only a 3D count needs to draw its scene under cover. */
  begin: (counting: boolean, threeD: boolean) => void;
}

export function useIntroClock(
  active: boolean,
  tickMs: number,
  startedAt: number,
): IntroClock {
  const [elapsed, setElapsed] = useState(0);
  const position = useRef(0);
  const [held, setHeld] = useState(false);
  const hold = useRef<ScreenHold | null>(null);
  const waitForScene = useRef(false);

  const begin = useCallback((counting: boolean, threeD: boolean) => {
    hold.current?.release();
    const cover = !counting || threeD;
    const shown = cover ? screenOnShow() : null;
    hold.current = shown ? holdScreen(shown, "loader") : null;
    waitForScene.current = counting && threeD;
    position.current = counting ? COUNT_FROM : 0;
    setElapsed(position.current);
    setHeld(cover);
  }, []);

  useEffect(() => {
    if (!active) {
      // Back, or a round that never opened: nothing stays over the next screen.
      hold.current?.release();
      hold.current = null;
      setHeld(false);
      return;
    }
    if (!held) {
      let last = performance.now();
      let hidden = document.hidden;
      // Match the timestamp that RoundIntro and the route use for GO. Adding
      // elapsed time to an epoch timestamp can round a fractional ms onto a
      // second boundary that a comparison of bare durations would miss.
      const displayedSecond = (ms: number) => {
        const now = startedAt + ms;
        return Math.ceil((INTRO_MS - (now - startedAt)) / 1000);
      };
      const id = window.setInterval(() => {
        const now = performance.now();
        const gap = now - last;
        last = now;
        const away = hidden && document.hidden;
        hidden = document.hidden;
        const at = position.current;
        const next = nextIntroMs(at, gap, away);
        position.current = next;
        // Keep the same clock samples and GO tick. During the count the
        // screen only reads the number, so don't redraw it between ticks.
        if (at < COUNT_FROM || displayedSecond(at) !== displayedSecond(next)) {
          setElapsed(next);
        }
      }, tickMs);
      return () => window.clearInterval(id);
    }
    const since = performance.now();
    let last = 0;
    let smooth = 0;
    let frame = 0;
    const open = () => {
      flushSync(() => setHeld(false));
      for (const a of screenOnShow()?.getAnimations?.({ subtree: true }) ?? []) if ((a as CSSAnimation).animationName === "round-in") a.finish();
      hold.current?.release();
      hold.current = null;
    };
    const look = (time: number) => {
      smooth = last && time - last < SMOOTH_MS ? smooth + 1 : 0;
      last = time;
      const waited = performance.now() - since;
      const drawing = waitForScene.current && document.querySelector(PREVIEW_COMING) !== null;
      if ((smooth >= 2 && waited >= HOLD_MIN_MS && !drawing) || waited >= HOLD_MAX_MS) return open();
      frame = requestAnimationFrame(look);
    };
    frame = requestAnimationFrame(look);
    // A page put away mid-load gets no frames: the clock starts anyway.
    const late = window.setTimeout(() => {
      cancelAnimationFrame(frame);
      open();
    }, HOLD_MAX_MS + 500);
    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(late);
    };
  }, [active, held, tickMs, startedAt]);

  useEffect(
    () => () => {
      hold.current?.release();
      hold.current = null;
    },
    [],
  );
  return { elapsed, held, begin };
}
