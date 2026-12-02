import type { CSSProperties } from "react";

import { Arc } from "@/design/motifs";

/**
 * CardArc (stage 8 PR 1): the cyan arc struck once between two player cards on the versus screen. It is stage 1's Arc
 * motif (src/design/motifs/Arc.tsx), unchanged: this wrapper only times it. It strikes after `delayMs`, stays lit while
 * VS lands, then dims to a third at `dimAtMs` and rests there (it never flickers on: Joe, 30 Nov 2026, "strikes once").
 * Under reduced motion it fades in and holds (the Arc's own rule); Battery saver strikes once with no dim.
 *
 * `from` and `to` are in the box's own pixels; the box is the wrapper's positioned parent.
 */
export type CardArcProps = {
  from: { x: number; y: number };
  to: { x: number; y: number };
  width: number;
  height: number;
  delayMs?: number;
  /** When the lit arc dims to a third, ms from the same start as `delayMs`. */
  dimAtMs?: number;
  /** The same seed draws the same jags on every phone. */
  seed?: number;
  play?: boolean;
  className?: string;
};

export function CardArc({ from, to, width, height, delayMs = 0, dimAtMs, seed = 1, play = true, className }: CardArcProps) {
  const dimAt = dimAtMs ?? delayMs + 1320;
  return (
    <div
      aria-hidden="true"
      data-jz="card-arc"
      data-play={play ? "" : undefined}
      className={`jz-card-arc${className ? ` ${className}` : ""}`}
      style={{ "--show-delay": `${delayMs}ms`, "--show-dim-at": `${dimAt}ms` } as CSSProperties}
    >
      <Arc from={from} to={to} width={width} height={height} seed={seed} />
    </div>
  );
}
