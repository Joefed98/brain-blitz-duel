/** What the Pattern games' performance boxes share: a part's figure and a type size that fits. No look of its own. */
import type { BoxPart } from "@/components/roundEnd/performanceBox";

/** A part's counting figure; empty while the stored score has not arrived. */
export function BoxFigure({ part }: { part: BoxPart }) {
  return <>{part.shown === null ? "" : Math.round(part.shown)}</>;
}

/** A line's type size: `size` px up to `chars` characters, smaller past it, never under 12 px (it wraps instead). */
export function boxTextSize(text: string, size: number, chars: number): number {
  return Math.max(12, Math.min(size, (size * chars) / Math.max(1, text.length)));
}
