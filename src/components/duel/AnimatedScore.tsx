import { useEffect, useRef, useState } from "react";
import { prefersReducedMotion } from "@/lib/motion";
import { visualFx } from "@/lib/fx";
import { countUpDing, countUpTick } from "@/lib/fx/celebrations";
import { cueHasFile, playCueSlot } from "@/lib/sound";

/**
 * Counts up quickly whenever the value changes. `from` starts the first count
 * somewhere else (the podium counts every total up from 0); `quiet` skips the
 * score-pop effect for counts that aren't a newly revealed score; `skip` (the results count-up's
 * tap to skip, src/lib/fx/celebrations.ts) jumps straight to the value; `countSound` (the celebrations'
 * count-up) ticks as the number changes, at most 12 a second, and dings once it lands (a string names a slot of its own,
 * Joe's decisions of 6 Dec 2026: N076 on the podium, N081 on the two-player final; it plays once as the count starts, in
 * place of the ticks and the ding, once its file has decoded, else the ticks and ding as before); `delayMs` holds the
 * starting number that long before counting (the standings' broadcast reveal lands rows in turn).
 */
export function AnimatedScore({
  value,
  className,
  from: start,
  durationMs = 450,
  delayMs = 0,
  quiet = false,
  skip = false,
  countSound = false,
}: {
  value: number;
  className?: string;
  from?: number;
  durationMs?: number;
  delayMs?: number;
  quiet?: boolean;
  skip?: boolean;
  countSound?: boolean | string;
}) {
  // Reduce motion: the final number from the very first frame (never one frame of the starting number before the
  // effect below jumps it; the components step, 14 Nov 2026, found that frame on the podium).
  const [display, setDisplay] = useState(() => (prefersReducedMotion() ? value : (start ?? value)));
  const fromRef = useRef(display);
  const skipRef = useRef(skip);
  skipRef.current = skip;

  useEffect(() => {
    const from = fromRef.current;
    if (from === value) return;
    if (value > from && !quiet) visualFx("onRevealScore", value - from);
    // A slot of its own for the whole count-up: sounded as it starts (the rows count together, so its play cap keeps it to one).
    const own = typeof countSound === "string" && cueHasFile(countSound);
    const ticking = countSound === true || (typeof countSound === "string" && !own);
    if (prefersReducedMotion() || skipRef.current) { setDisplay(value); fromRef.current = value; return; }
    if (own && typeof countSound === "string") playCueSlot(countSound);
    const duration = durationMs;
    const start = performance.now() + delayMs;
    let frame = 0;

    const step = (time: number) => {
      if (skipRef.current) {
        setDisplay(value);
        fromRef.current = value;
        if (ticking) countUpDing();
        return;
      }
      const progress = Math.max(0, Math.min(1, (time - start) / duration));
      const eased = 1 - Math.pow(1 - progress, 3);
      const next = Math.round(from + (value - from) * eased);
      if (ticking && next !== fromRef.current && progress < 1) countUpTick(time);
      setDisplay(next);
      fromRef.current = next;
      if (progress < 1) frame = requestAnimationFrame(step);
      else {
        fromRef.current = value;
        if (ticking) countUpDing();
      }
    };

    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [value]); // eslint-disable-line react-hooks/exhaustive-deps

  return <span className={className}>{display}</span>;
}
