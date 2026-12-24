/**
 * What the December 2026 Pattern looks share (docs/build-dec-2026/): the plain white count above the board, the small
 * bottom buttons' icons, and the finish's clock. Presentation only: nothing here reads or writes a move or a score.
 */
import { useCallback, useMemo, useState, type CSSProperties, type ReactNode } from "react";
import { createPortal } from "react-dom";

import { roundEndProgress, useRoundEnd } from "@/lib/roundEnd/moment";
import type { RoundOutcome } from "@/lib/roundEnd/types";
import { BOARD_FINISH_REDUCED_MS, type BoardFinishHandlers } from "@/lib/frame/puzzleFrame";

import "./looks.css";

/** One figure of the count row: "Pieces 6 / 11", "Par 34". */
export interface LookCountItem {
  /** The words before the figure ("Pieces"), or after it (`after`: "17 slides"). */
  label: string;
  value: number;
  of?: number | undefined;
  after?: boolean | undefined;
}

/**
 * The count above the board: bold white words straight on the background, no pill (build rule 2). It stands in the live
 * round's goal row, in place of the goal; a demo or a bare board has no row, so it shows none.
 */
export function useLookCount(items: readonly LookCountItem[] | null, extra?: ReactNode): ReactNode {
  const [row, setRow] = useState<Element | null>(null);
  const locate = useCallback((node: HTMLSpanElement | null) => {
    if (node) setRow(node.closest("[data-round-layout]")?.querySelector(".game-goal-row") ?? null);
  }, []);
  return (
    <>
      <span hidden ref={locate} />
      {row && items
        ? createPortal(
            <span className="look-count" aria-live="polite" aria-atomic="true">
              {items.map((item) => (
                <span key={item.label}>
                  {item.after ? `${item.value} ${item.label}` : `${item.label} ${item.value}`}
                  {item.of !== undefined ? ` / ${item.of}` : null}
                </span>
              ))}
              {extra}
            </span>,
            row,
          )
        : null}
    </>
  );
}

const ICONS = {
  undo: "M9 6 4.5 10.5 9 15M5 10.5h8.2a5 5 0 0 1 0 10H9.5",
  reset: "M14.8 5.6H11a7.4 7.4 0 1 0 7.4 7.6M13.2 1.8l4.1 3.8-4.1 3.8",
  back: "M9.2 5.6H13a7.4 7.4 0 1 1-7.4 7.6M4.8 1.800v4.200h4.200",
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

/** Reduced motion's settled frame stands this long (ms) before the round moves on. */
const STILL_MS = BOARD_FINISH_REDUCED_MS;

/**
 * The finish on the board, whichever sequence calls it: the shared round end (its clock leads), or, for a round that ends
 * through the frame's board finish, `handlers` (give them to `useBoardFinish`). `board` names the board, so a new one on
 * the same screen starts clean.
 */
export function useLookFinish(type: string, lengths: { win: number; loss: number }, board: unknown): { clock: FinishClock | null; handlers: BoardFinishHandlers } {
  const shared = useFinishClock(type, lengths);
  const [own, setOwn] = useState<{ board: unknown; clock: FinishClock } | null>(null);
  const handlers = useMemo<BoardFinishHandlers>(() => {
    const play = (outcome: RoundOutcome, ms: number) => ({ reduced }: { reduced: boolean }) => {
      setOwn({ board, clock: { outcome, still: reduced, at: reduced ? 1 : 0, style: { "--seek": reduced ? `${ms}ms` : "0ms", "--look-play": "running" } as CSSProperties } });
      return reduced ? STILL_MS : ms;
    };
    return { win: play({ result: "win" }, lengths.win), loss: play({ result: "loss", cause: "clock" }, lengths.loss) };
  }, [board, lengths]);
  return { clock: shared ?? (own && own.board === board ? own.clock : null), handlers };
}
