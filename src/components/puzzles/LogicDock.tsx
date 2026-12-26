import type { ReactNode } from "react";

/**
 * The Logic redesign's dock (Joe's signed-off gallery, round 3, kit.css `.dock` / `.btn`): Undo and Reset as a pair of
 * navy secondary buttons with drawn icons, an optional quiet counter between them. Input only: each button calls the
 * stage's own handler, which changes the board exactly as taps do. Look in src/polish-logic/logic-dock.css. The stage
 * draws the row itself (`<div data-game-controls="actions" data-logic-dock="<game>" className={LOGIC_DOCK_CLASS}>`), so
 * its source names its controls row (thumb-row-check reads it); this draws the buttons inside.
 */
export const LOGIC_DOCK_CLASS = "ldock flex shrink-0 items-center gap-2 px-3";

export function UndoIcon() {
  return (
    <svg aria-hidden="true" width="20" height="20" viewBox="0 0 20 20" className="ldock-icon">
      <path d="M7 4 3 8l4 4M3.5 8H12a5 5 0 0 1 0 10H8" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function ResetIcon() {
  return (
    <svg aria-hidden="true" width="20" height="20" viewBox="0 0 20 20" className="ldock-icon">
      <path d="M16 10a6 6 0 1 1-2-4.5M16 3v4h-4" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function LogicDock({
  canUndo,
  canReset,
  onUndo,
  onReset,
  middle,
  undoCost,
}: {
  canUndo: boolean;
  canReset: boolean;
  onUndo: () => void;
  onReset: () => void;
  /** The quiet counter between the buttons (or another control). */
  middle?: ReactNode;
  /** What an Undo costs ("free", "keeps the pour"), said on the button in small print. */
  undoCost?: string | undefined;
}) {
  return (
    <>
      <button type="button" className="ldock-btn" disabled={!canUndo} onClick={onUndo}>
        <UndoIcon />
        {undoCost ? (
          <span className="ldock-two">
            <span>Undo</span>
            <span className="ldock-cost" data-undo-cost="">
              {undoCost}
            </span>
          </span>
        ) : (
          "Undo"
        )}
      </button>
      {middle ? (
        <span className="ldock-quiet" aria-live="polite">
          {middle}
        </span>
      ) : null}
      <button type="button" className="ldock-btn" disabled={!canReset} onClick={onReset}>
        <ResetIcon />
        Reset
      </button>
    </>
  );
}

/**
 * A plain line of facts above Undo and Reset, on the dock's own row (the dock wraps for it: LOGIC_DOCK_NOTED_CLASS).
 * `children` may add a small control at its end.
 */
export const LOGIC_DOCK_NOTED_CLASS = `${LOGIC_DOCK_CLASS} flex-wrap`;

export function LogicNote({ text, tone, children }: { text: string; tone?: "warn" | undefined; children?: ReactNode }) {
  return (
    <div className="ldock-note" data-logic-note="" data-tone={tone}>
      <span className="ldock-note-text">{text}</span>
      {children}
    </div>
  );
}
