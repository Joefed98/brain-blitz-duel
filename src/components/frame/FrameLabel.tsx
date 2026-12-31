import { memo, type ReactNode } from "react";

import { FitText } from "@/components/app/FitText";

import "./header-line.css";

/**
 * The header's game name (Hybrid A, signed Dec 2026; docs/mockups/game-header-dec-2026/final/README.md): the full name in
 * Rail type, Archivo 800 at 20 px in the primary text colour, beside the timer's ring (the game's motif now sits inside the
 * ring, TimerBar's hybrid look). Never cut with "…" (Joe's rule, 4 Dec 2026): too long, it shrinks to 10 px, then takes two
 * lines. `data-frame-name` stays on the text so the checks that judge the name still find it. The intro and the Cabinet panel
 * keep FrameName (GameFrame.tsx): this label is the live round's header only.
 */
// The timer ticks independently of the title. FitText still observes changes in width.
export const FrameLabel = memo(function FrameLabel({
  title,
}: {
  type?: string | undefined;
  title: ReactNode;
}) {
  return (
    <span data-frame-label className="game-frame-label">
      <FitText data-frame-name="" className="game-frame-label-text">
        {title}
      </FitText>
    </span>
  );
});
