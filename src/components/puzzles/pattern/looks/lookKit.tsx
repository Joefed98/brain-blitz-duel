/**
 * What the December 2026 Pattern looks share (docs/build-dec-2026/): the bottom row at its signed places (on the shared
 * Placement.tsx pieces), its buttons' icons, and the finish's clock. Presentation only: nothing here reads or writes a move or a score.
 */
import { useMemo, type CSSProperties, type ReactNode, type Ref } from "react";

import { PlayActions, PlayButton, type PlayButtonProps } from "@/components/frame/Placement";
import { roundEndProgress, useRoundEnd } from "@/lib/roundEnd/moment";
import type { PuzzleRoundEnd, RoundOutcome } from "@/lib/roundEnd/types";

import "./looks.css";

const ICONS = {
  undo: "M9.2 5.2 4.6 9.700 9.200 14.200M5 9.700h9.400a4.700 4.700 0 0 1 0 9.400H11.200",
  reset: "M14.8 5.6H11a7.4 7.4 0 1 0 7.4 7.6M13.2 1.8l4.1 3.8-4.1 3.8",
  back: "M4.600 12.400a7.400 7.400 0 1 0 7.400-7.400 8 8 0 0 0-5.500 2.250L4.800 9M4.800 4.700V9h4.300",
  turn: "M14.8 5.6H11a7.4 7.4 0 1 0 7.4 7.6M13.2 1.8l4.1 3.8-4.1 3.8",
} as const;

/** A bottom button's icon, drawn (never a font glyph, so no phone swaps it for its own). */
export function LookIcon({ name, size = 22 }: { name: keyof typeof ICONS | "mirror"; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {name === "mirror" ? (
        <>
          <path d="M9 5.5v13H3.2ZM15 5.5v13h5.8Z" strokeWidth="1.7" />
          <path d="M12 3.4v17.2" strokeWidth="1.5" strokeDasharray="2.6 2.2" />
        </>
      ) : (
        <path d={ICONS[name]} />
      )}
    </svg>
  );
}

export interface FinishClock {
  outcome: RoundOutcome;
  /** Settled: reduced motion, or the box is up; the last frame, nothing moving. */
  still: boolean;
  /** How far the finish had run when it was drawn, 0 to 1. */
  at: number;
  /**
   * For the finish's root (`.look-finish`): its CSS animations take their delay from `--seek`, so a finish can be drawn
   * at any moment of its length and holds its last frame under the box.
   */
  style: CSSProperties;
}

/**
 * The bottom row: the shared actions and buttons (components/frame/Placement.tsx) at the signed places and shapes, small
 * icon keys at the row's edges in the game's own colour (`--look-*`, looks.css). Out of sight, its room kept, on a finish.
 */
export function LookActions({ className, hidden, rowRef, children, ...rest }: { className: string; hidden?: boolean; rowRef?: Ref<HTMLDivElement>; children: ReactNode } & Record<`data-${string}`, string>) {
  return (
    <div {...rest} ref={rowRef} className={`look-actions ${className}`} style={hidden ? { visibility: "hidden" } : undefined}>
      <PlayActions>{children}</PlayActions>
    </div>
  );
}

/** One of its buttons: the shared one, its shape and colour the signed picture's. */
export function LookButton({ className, tone = "indigo", ...rest }: Omit<PlayButtonProps, "tone"> & { tone?: PlayButtonProps["tone"] } & Record<`data-${string}`, unknown>) {
  return <PlayButton tone={tone} className={className ? `look-btn ${className}` : "look-btn"} {...rest} />;
}

/** The game's finish while the shared round-end sequence plays it, or null (the round is being played). */
export function useFinishClock(type: string, lengths: { win: number; loss: number }): FinishClock | null {
  const moment = useRoundEnd(type);
  return useMemo(() => {
    if (!moment) return null;
    const ms = moment.outcome.result === "win" ? lengths.win : lengths.loss;
    // Past the finish the last frame stays (every part has ended by then; reduced motion's global rule ends them at once); a moment held at one point (the review frames) stays there.
    const done = moment.phase !== "finish" || moment.still;
    const held = moment.phase === "finish" && moment.ms > 60_000;
    const at = done ? 1 : roundEndProgress(moment, performance.now());
    return {
      outcome: moment.outcome,
      still: done,
      at,
      style: { "--seek": `${Math.round(at * ms)}ms`, "--look-play": held && !done ? "paused" : "running" } as CSSProperties,
    };
  }, [moment, lengths]);
}

/**
 * The outcome of a game that can only be lost to the clock (lib/roundEnd/outcomes.data.ts): the stored verdict, and every
 * loss the clock's, because these stages send their own board as time runs out ("submit") as well as leaving it to the
 * buzzer ("clock").
 */
export function clockOutcome({ correct }: PuzzleRoundEnd): RoundOutcome | null {
  return correct === null ? null : correct ? { result: "win" } : { result: "loss", cause: "clock" };
}
