/**
 * How a performance box's pieces come in (Sports A, Dec 2026). Motion only, no look: each box marks its own pieces with
 * `data-arrive="<name>"` and gives the start of each. The pieces stand in place by themselves; the move plays over them
 * once, so a phone with reduced motion (or without Web Animations) has the finished object at once.
 */
import { useLayoutEffect, type RefObject } from "react";

import type { PerformanceBox } from "@/components/roundEnd/performanceBox";

export interface Arrival {
  /** The first frame; the last is always the piece as it stands. */
  from: Keyframe;
  via?: Keyframe[];
  delay: number;
  ms: number;
  easing?: string;
}

export function useArrival(ref: RefObject<HTMLElement | null>, still: boolean, pieces: Readonly<Record<string, Arrival>>): void {
  useLayoutEffect(() => {
    const root = ref.current;
    if (!root || still || typeof root.animate !== "function") return;
    const running: Animation[] = [];
    for (const [name, a] of Object.entries(pieces)) {
      for (const el of root.querySelectorAll<HTMLElement>(`[data-arrive="${name}"]`)) {
        running.push(el.animate([a.from, ...(a.via ?? []), { opacity: 1, transform: "none" }], { duration: a.ms, delay: a.delay, easing: a.easing ?? "cubic-bezier(0.2, 0.9, 0.3, 1)", fill: "backwards" }));
      }
    }
    return () => running.forEach((r) => r.cancel());
    // The pieces are a module constant; the object arrives once.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [still]);
}

/** The score's size for its place: a figure at `big`, the app's waiting words ("Scoring…") at `words`. */
export function scoreSize(text: string, big: number, words: number): number {
  return /^\d+$/.test(text) ? big : words;
}

/** Counts the server stored with the result, by stored name, as a box draws a part: none unless every one is there. */
export function storedCounts(box: PerformanceBox, names: readonly (readonly [stored: string, shown: string])[]): { name: string; text: string }[] {
  const all = names.map(([stored, name]) => ({ name, n: box.count(stored) }));
  return all.some((c) => c.n === null) ? [] : all.map((c) => ({ name: c.name, text: String(c.n) }));
}
