import { useEffect, useRef, useState } from "react";

import type { Loaded } from "./Film";
import { stepTotal } from "./lesson";

export type Mode = "first" | "room" | "again";
/** The points step has no clip of its own: it stands this long. */
export const SCORE_MS = 4800;
/** Today's room intro: 30 s, then 3-2-1 (INTRO_MS, INTRO_COUNTDOWN_MS in src/lib/duel/types.ts). */
export const ROOM_MS = 30_000;
/** The other four players of the mock room, and when each taps Ready. */
const OTHERS = [7_000, 12_500, 17_000, 24_500];

export interface Lesson {
  step: number;
  /** How far into the step, 0 to 1. */
  done: number;
  /** The step has been shown once through (the whole-lesson page then points at the next). */
  seen: boolean;
  again: number;
  paused: boolean;
  secondsLeft: number;
  readyCount: number;
  ready: boolean;
  count: number | null;
  over: boolean;
  go: (step: number) => void;
  hold: (on: boolean) => void;
  press: () => void;
  onWall: (ms: number) => void;
  onEnd: () => void;
}

/**
 * Where a player is in the lesson. `first`: this phone alone (it plays itself when `auto`, else waits for a tap).
 * `room`: one clock for everybody, started when the round's intro started, so every phone is on the same step; a tap may
 * look at another step for a moment (`peek`), and the next change of step brings the player back.
 */
export function useLesson(film: Loaded, mode: Mode, auto: boolean, peek: boolean): Lesson {
  const steps = film.game.steps;
  const totals = steps.map((s) => (s.parts.length ? stepTotal(s, film.rec) : SCORE_MS));
  (window as unknown as { __steps?: number[] }).__steps = steps.map((s) => s.parts.length);
  const [step, setStep] = useState(0);
  const [again, setAgain] = useState(0);
  const [seen, setSeen] = useState(false);
  const [done, setDone] = useState(0);
  const [paused, setPaused] = useState(false);
  const [ready, setReady] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [count, setCount] = useState<number | null>(null);
  const [over, setOver] = useState(false);
  const room = mode === "room";
  const now = useRef({ step, again, paused, over: false, ready: false, countFrom: null as number | null, since: 0, roomStep: 0 });
  Object.assign(now.current, { step, paused, over, ready });
  const go = (to: number) => {
    const next = Math.max(0, Math.min(steps.length - 1, to));
    now.current.since = 0;
    setDone(0);
    setSeen(false);
    setStep(next);
    setAgain((a) => a + 1);
  };
  const ended = () => {
    setSeen(true);
    setDone(1);
    const at = now.current.step;
    if (!room && auto && at < steps.length - 1) go(at + 1);
    else if (steps[at]!.parts.length) setAgain((a) => a + 1);
  };
  useEffect(() => {
    const t0 = window.__clock.real();
    let last = t0;
    const id = window.setInterval(() => {
      const t = window.__clock.real();
      const dt = t - last;
      last = t;
      const at = now.current;
      if (at.over) return;
      if (room) {
        const ms = t - t0;
        setElapsed(ms);
        let sum = 0;
        let want = steps.length - 1;
        for (let i = 0; i < steps.length; i++) {
          sum += totals[i]!;
          if (ms < sum) {
            want = i;
            break;
          }
        }
        if (want !== at.roomStep) {
          at.roomStep = want;
          go(want);
        }
        const everyone = at.ready && OTHERS.every((o) => ms > o);
        if (at.countFrom === null && (everyone || ms >= ROOM_MS)) at.countFrom = t;
      }
      if (at.countFrom !== null) {
        const left = 3000 - (t - at.countFrom);
        if (left <= 0) {
          setCount(null);
          setOver(true);
        } else setCount(Math.ceil(left / 1000));
        return;
      }
      if (!steps[at.step]!.parts.length && !at.paused) {
        at.since += dt;
        setDone(Math.min(1, at.since / SCORE_MS));
        if (at.since >= SCORE_MS && at.since - dt < SCORE_MS) ended();
      }
    }, 50);
    return () => window.clearInterval(id);
  }, [film, mode]); // eslint-disable-line react-hooks/exhaustive-deps
  return {
    step,
    done,
    seen,
    again,
    paused,
    secondsLeft: Math.max(0, Math.ceil((ROOM_MS - elapsed) / 1000)),
    readyCount: OTHERS.filter((o) => elapsed > o).length + (ready ? 1 : 0),
    ready,
    count,
    over,
    go: (to) => {
      if (!room || peek) go(to);
    },
    hold: (on) => {
      if (!room) setPaused(on);
    },
    press: () => {
      setReady(true);
      if (!room) now.current.countFrom = window.__clock.real();
    },
    onWall: (ms) => setDone(Math.min(1, ms / totals[now.current.step]!)),
    onEnd: ended,
  };
}
