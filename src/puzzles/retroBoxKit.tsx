/**
 * The few things the Retro part A performance boxes share (the December 2026 looks build): the steps an object is put
 * together in, and a line of text that shrinks to its space. Never a look: each game draws its own object.
 */
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";

/** The host centres in the stage, which stops 16 px short of the play area's foot; the signed boxes centre in all of it. */
export const BOX_TOP = 8;

/** Counts 1, 2, … `steps` as the object is put together, `gap` ms apart; all of them at once when `still`. */
export function useAssembly(steps: number, still: boolean, gap = 320): number {
  const [step, setStep] = useState(still ? steps : 0);
  useEffect(() => {
    if (still) {
      setStep(steps);
      return;
    }
    // The first part moves in from the frame after it is mounted, so its own transition runs.
    const timers = Array.from({ length: steps }, (_, i) => setTimeout(() => setStep((n) => Math.max(n, i + 1)), 20 + i * gap));
    return () => timers.forEach(clearTimeout);
  }, [steps, still, gap]);
  return step;
}

/** A part of the object: out of place and unseen until its step, then settling in. */
export function settle(on: boolean, still: boolean, from: string, ms = 300): CSSProperties {
  return {
    opacity: on ? 1 : 0,
    transform: on ? "none" : from,
    visibility: on ? "visible" : "hidden",
    ...(still ? {} : { transition: `transform ${ms}ms cubic-bezier(0.2, 0.9, 0.3, 1.15), opacity ${Math.round(ms * 0.6)}ms ease-out` }),
  };
}

/** Text on one line at `px`, smaller (never under 12 px) when its space is narrower; past that it takes two lines. */
export function FitText({ px, className, style, children }: { px: number; className?: string; style?: CSSProperties | undefined; children: ReactNode }) {
  const node = useRef<HTMLSpanElement | null>(null);
  useLayoutEffect(() => {
    const el = node.current;
    const room = el?.parentElement?.clientWidth ?? 0;
    if (!el || !room) return;
    el.style.whiteSpace = "nowrap";
    el.style.fontSize = `${px}px`;
    const wide = el.offsetWidth;
    if (wide <= room) return;
    const fit = Math.floor(((px * room) / wide) * 10) / 10;
    el.style.fontSize = `${Math.max(12, fit)}px`;
    if (fit < 12) el.style.whiteSpace = "normal";
  });
  return (
    <span ref={node} className={className} style={{ display: "inline-block", fontSize: px, ...style }}>
      {children}
    </span>
  );
}
