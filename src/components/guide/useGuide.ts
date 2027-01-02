import { useEffect, useRef, useState } from "react";

import { hasGuide, loadGuide } from "@/lib/guides";
import { stepAt, stepMs, type Guide } from "@/lib/guides/types";
import type { PuzzleType } from "@/lib/duel/types";

/** A guide that hasn't come by now (no signal) is given up: the intro's own text and demo take its place. */
const GIVE_UP_MS = 2500;
/** The last step stands this long on its last picture, then shows its move again. */
const REST_MS = 1300;

export type GuideLoad = "none" | "loading" | Guide;

/** The game's guide where it has one on today's stamps; "loading" while it is fetched. */
export function useGuideLoad(type: PuzzleType, wanted: boolean): GuideLoad {
  const has = wanted && hasGuide(type);
  const [got, setGot] = useState<{ type: string; guide: Guide | null } | null>(null);
  useEffect(() => {
    if (!has) return;
    let off = false;
    const done = (guide: Guide | null) => {
      if (!off) setGot((g) => (g?.type === type && g.guide ? g : { type, guide }));
    };
    const timer = window.setTimeout(() => done(null), GIVE_UP_MS);
    void loadGuide(type).then((guide) => {
      window.clearTimeout(timer);
      done(guide);
    });
    return () => {
      off = true;
      window.clearTimeout(timer);
    };
  }, [type, has]);
  if (!has) return "none";
  return got?.type === type ? (got.guide ?? "none") : "loading";
}

export interface GuideRun {
  step: number;
  /** Grows at every change of step and each showing again: what the words, the bars and the film are keyed by. */
  turn: number;
  /** How long this step takes, and how far into it this phone came in. */
  ms: number;
  into: number;
  paused: boolean;
  /** Nobody can move it: a room, where it runs on the shared clock. */
  shared: boolean;
  first: boolean;
  last: boolean;
  go: (by: -1 | 1) => void;
  hold: (on: boolean) => void;
  /** The film has shown a step through. */
  ended: (step: number) => void;
}

/**
 * Where the guide is. Alone (`elapsed` null) it plays itself, each step handing over to the next as its picture ends, and a
 * tap goes on or back. In a room everybody is on the same step at the same moment: it is read from the room's own clock, so a
 * phone that comes late comes in where the others are. Either way it rests on the last step, the master's skill.
 * `calm` (Reduce Motion): alone, it waits for a tap.
 */
export function useGuideRun(guide: Guide | null, elapsed: number | null, calm: boolean): GuideRun {
  const shared = elapsed !== null;
  const clock = useRef({ elapsed: 0, at: 0 });
  if (elapsed !== null && elapsed !== clock.current.elapsed) clock.current = { elapsed, at: performance.now() };
  const since = () => clock.current.elapsed + (clock.current.at ? performance.now() - clock.current.at : 0);
  const [at, setAt] = useState(() => (guide && shared ? { ...stepAt(guide, since()), turn: 1 } : { step: 0, into: 0, turn: 1 }));
  const [paused, setPaused] = useState(false);
  const again = useRef(0);
  useEffect(() => () => window.clearTimeout(again.current), []);
  const count = guide?.steps.length ?? 0;
  const to = (step: number, into = 0) => {
    window.clearTimeout(again.current);
    setAt((a) => ({ step, into, turn: a.turn + 1 }));
  };

  useEffect(() => {
    if (!guide || !shared) return;
    const follow = () => {
      const now = stepAt(guide, since());
      setAt((a) => (a.step === now.step ? a : { ...now, turn: a.turn + 1 }));
    };
    follow();
    const id = window.setInterval(follow, 50);
    return () => window.clearInterval(id);
  }, [guide, shared]); // eslint-disable-line react-hooks/exhaustive-deps

  // The score has no film of its own to end it.
  const step = guide?.steps[at.step];
  const left = useRef(0);
  const scoring = Boolean(step && !step.parts.length);
  useEffect(() => {
    if (step && scoring) left.current = stepMs(guide!, step) - at.into;
  }, [at.turn, scoring]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!scoring || shared || paused || calm) return;
    const began = performance.now();
    const id = window.setTimeout(() => to(Math.min(at.step + 1, count - 1)), left.current);
    return () => {
      window.clearTimeout(id);
      left.current -= performance.now() - began;
    };
  }, [at.turn, scoring, shared, paused, calm]); // eslint-disable-line react-hooks/exhaustive-deps

  const shownAt = useRef(0);
  useEffect(() => {
    shownAt.current = performance.now();
  }, [at.turn]);

  return {
    step: at.step,
    turn: at.turn,
    into: at.into,
    ms: guide && step ? stepMs(guide, step) : 0,
    paused,
    shared,
    first: at.step === 0,
    last: at.step === count - 1,
    go: (by) => {
      const next = at.step + by;
      if (!shared && next >= 0 && next < count) to(next);
    },
    hold: (on) => {
      if (!shared) setPaused(on);
    },
    ended: (done) => {
      if (calm || done !== at.step || !guide) return;
      if (at.step === count - 1) again.current = window.setTimeout(() => to(at.step), REST_MS);
      // A short film still leaves time to read its words.
      else if (!shared) again.current = window.setTimeout(() => to(at.step + 1), Math.max(0, stepMs(guide, guide.steps[at.step]!) - (performance.now() - shownAt.current)));
    },
  };
}
