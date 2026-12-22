import type { ReactNode } from "react";

import { FitText } from "@/components/app/FitText";

import "./reveal-strip.css";

/**
 * The answer reveal's header (option B, signed Dec 2026; docs/design/answer-reveal/round-3/README.md and HANDOVER.md): the live
 * header's Hybrid A shape, so the reveal reads as the same screen. The 46 px ring round the game's 28 px motif (the reveal's
 * own clock: in a room it drains with the reveal's seconds; practice has a static, full ring), the game's name in Rail type over
 * its context ("Round 3 of 6", "Practice · Normal"), and on the right the room's seconds or practice's milestone, then the
 * actions (Who's ahead, the speaker). Decorative ring; the seconds are text.
 */
export function RevealHead({
  motif,
  name,
  context,
  progress,
  right,
  actions,
}: {
  motif: ReactNode;
  name: string;
  context: string;
  /** The reveal clock's share left, 0 to 1; null for practice's static ring. */
  progress: number | null;
  right?: ReactNode;
  actions?: ReactNode;
}) {
  const p = progress === null ? 1 : Math.max(0, Math.min(1, progress));
  return (
    <div data-reveal-head="" data-reveal-head-look="hybrid" className="rs-head reveal-head shrink-0">
      <span aria-hidden="true" className="reveal-head-ring" data-ring-static={progress === null ? "" : undefined}>
        <svg viewBox="0 0 46 46" className="reveal-head-ring-svg">
          <circle cx="23" cy="23" r="21" className="reveal-head-ring-track" />
          <circle cx="23" cy="23" r="21" pathLength="100" strokeDasharray="100" strokeDashoffset={100 - p * 100} transform="rotate(-90 23 23)" className="reveal-head-ring-fill" />
        </svg>
        <span className="reveal-head-motif">{motif}</span>
      </span>
      <span className="reveal-head-titles">
        <FitText min={10} className="reveal-title reveal-head-name">
          {name}
        </FitText>
        <FitText min={10} data-reveal-context="" className="reveal-head-context">
          {context}
        </FitText>
      </span>
      {right ? <span className="reveal-head-right">{right}</span> : null}
      {actions ? (
        <span className="reveal-head-actions">
          <span aria-hidden="true" className="reveal-head-rule" />
          {actions}
        </span>
      ) : null}
    </div>
  );
}
