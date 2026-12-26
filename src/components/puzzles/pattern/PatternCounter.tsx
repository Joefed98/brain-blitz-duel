import { useCallback, useState } from "react";
import { createPortal } from "react-dom";
import { useFrameFigure, type FrameFigure } from "@/components/frame/PuzzleFrame";

// Keep the counter in the live round's existing goal row even when there isn't
// room for the optional figure slot. Demos and standalone boards have no row.
// `on`: false where the round draws its December 2026 count instead (looks/lookKit.tsx).
export function usePatternCounter(shown: FrameFigure | null, on = true) {
  const figure = on ? shown : null;
  const [row, setRow] = useState<Element | null>(null);
  const locate = useCallback((node: HTMLSpanElement | null) => {
    setRow(node?.closest("[data-round-layout]")?.querySelector(".game-goal-row") ?? null);
  }, []);
  const fallback = useFrameFigure(row ? null : figure);
  const counter = (
    <>
      <span hidden ref={locate} />
      {row && figure && createPortal(
        <span className="pattern-counter" aria-live="polite" aria-atomic="true" data-tone={figure.tone}>
          <span>{figure.label} <b>{figure.value}</b></span>
          {figure.of !== undefined && <span>{figure.unit === "par" ? "Par" : "Total"} <b>{figure.of}</b></span>}
        </span>,
        row,
      )}
    </>
  );
  return { counter, figureShown: row ? Boolean(figure) : fallback };
}
