import { useRef } from "react";

import { ARC_BLEND_MS, arcBlend, arcColourAt, arcStepFor, type ArcStep } from "@/lib/results/arcColour";

/**
 * The band arc's colour while a reveal's arc charges (answer reveal redesign, 4 Dec 2026; arcColour.ts): one colour at a
 * time, blending to the next step's over ARC_BLEND_MS as the shown value crosses it. `now` is the charge's own clock
 * (ms); when nothing charges (no sequence, reduced motion, or the charge has landed) the colour is the stored score's,
 * drawn at once.
 */
export function useArcColour(shown: number | null, score: number | null, charging: boolean, now: number): string {
  const at = useRef<{ from: ArcStep; step: ArcStep; t: number }>({ from: 1, step: 1, t: 0 });
  if (!charging) return arcColourAt(score);
  const step = arcStepFor(shown);
  if (step !== at.current.step) at.current = { from: at.current.step, step, t: now };
  return arcBlend(at.current.from, step, (now - at.current.t) / ARC_BLEND_MS);
}
