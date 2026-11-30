import type { CSSProperties } from "react";

import { useBatterySaver } from "@/lib/battery";
import { useReducedMotion } from "@/lib/motion";

/**
 * StageBackdrop (stage 4 PR 4.1, 30 Nov 2026; to stage 8's spec; DESIGN.md section 5): the stage's navy depth and
 * soft light, one shared background for the screens between rounds (round results, standings, the final round's
 * "Scores are in"), the answer reveals (depth only) and stage 8's versus, lineup and winner reveal. CSS only
 * (src/design/backdrop.css); its parent must be positioned, and the content above it sits on its own layer.
 *
 * - `mode`: "spotlight" (the gold light from above), "depth" (over a game's own reveal gradient: a soft white light
 *   and the vignette, no new colour) or "versus" (each player's colour from their own side, the category band).
 * - `warmth`: 0–1, the spotlight's strength; a change eases over 450 ms. Under reduced motion and Battery saver it
 *   steps in quarters with no easing, and Battery saver drops the vignette.
 * - versus: `a` and `b` the two players' colours (any CSS colour, normally a `--jz-player-N` token), `category` the
 *   game's category colour, `wide` the computer's left and right glows, `rated` the fine gold edge.
 */
export type StageBackdropProps = {
  mode?: "spotlight" | "depth" | "versus";
  warmth?: number;
  a?: string;
  b?: string;
  category?: string;
  wide?: boolean;
  rated?: boolean;
  className?: string;
};

/** Warmth in 0–1; in quarters when `stepped` (reduced motion, Battery saver). */
export function backdropWarmth(warmth: number, stepped: boolean): number {
  const w = Number.isFinite(warmth) ? Math.max(0, Math.min(1, warmth)) : 0;
  return stepped ? Math.round(w * 4) / 4 : w;
}

export function StageBackdrop({ mode = "spotlight", warmth = 0, a, b, category, wide, rated, className }: StageBackdropProps) {
  const reduced = useReducedMotion();
  const saver = useBatterySaver();
  const style = {
    "--bd-warmth": String(backdropWarmth(warmth, reduced || saver)),
    ...(a ? { "--bd-a": a } : {}),
    ...(b ? { "--bd-b": b } : {}),
    ...(category ? { "--bd-cat": category } : {}),
  } as CSSProperties;
  return (
    <div
      aria-hidden="true"
      data-jz="stage-backdrop"
      data-mode={mode}
      data-wide={wide ? "" : undefined}
      data-rated={rated ? "" : undefined}
      className={`jz-backdrop${className ? ` ${className}` : ""}`}
      style={style}
    />
  );
}
