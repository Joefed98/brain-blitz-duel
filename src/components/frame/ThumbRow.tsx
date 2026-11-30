import { createContext, useContext, type ReactNode } from "react";
import { createPortal } from "react-dom";

import "./thumb-row.css";

/**
 * The thumb row (stage 2a PR 3, 29 Nov 2026; Joe's decision: the frame supplies the row only). For a game that has on-screen
 * buttons (lib/gameFrame/thumbRow.ts) GameLayout draws `ThumbRowHost` at the foot of the game's column and provides it through
 * `ThumbRowContext`; the game keeps drawing its own buttons where it does until it moves them into `<ThumbRow>`, which puts
 * them in the host. The host is empty, and takes no room, until something is in it.
 */
export const ThumbRowContext = createContext<HTMLElement | null>(null);

/** The row itself: the foot of the game's column. Hidden while empty (CSS), so a game that has not adopted it moves by nothing. */
export function ThumbRowHost({ setNode }: { setNode: (node: HTMLElement | null) => void }) {
  return <div ref={setNode} data-thumb-row role="group" aria-label="Controls" className="frame-thumb-row" />;
}

/** A game's buttons, in the frame's row where there is one (a live round of a game in the table), else where they are written. */
export function ThumbRow({ children }: { children: ReactNode }) {
  const host = useContext(ThumbRowContext);
  return host ? createPortal(children, host) : <>{children}</>;
}
