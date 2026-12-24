/**
 * The shared pieces of a puzzle's play screen (the December 2026 looks build; docs/build-dec-2026/README.md "Shared
 * placement"): the count above the board and the bottom buttons. Each game opts in by using them; a game that does not is
 * unchanged. Arcade lives, square boards and the Word colours are lib/gameFrame/placement.ts.
 */
import type { ButtonHTMLAttributes, ReactNode } from "react";
import { createPortal } from "react-dom";

import { usePlayCountHost } from "./PuzzleFrame";
import "./placement.css";

/**
 * Moves, par or progress: bold white text straight on the game's background above the board, no pill and no box. Say the
 * whole thing ("30 moves", "Par 64"), one child a fact; small pictures may stand beside a figure. On a phone it has its own
 * strip at the top of the play space, and it replaces the frame's big figure, its default figures and the goal line, so
 * remove the game's own copies (`useFrameFigure`, status pills).
 */
export function PlayCount({
  children,
  size = "regular",
}: {
  children: ReactNode;
  size?: "regular" | "large";
}) {
  const host = usePlayCountHost();
  const count = (
    <div
      data-play-count=""
      data-play-clean=""
      data-size={size}
      aria-live="polite"
      className="play-count"
    >
      {children}
    </div>
  );
  return host ? createPortal(count, host) : count;
}

/** For a game with no count: takes the goal line's words off the play screen (a screen reader still has them). */
export function NoInstructions() {
  return <span data-play-clean="" hidden />;
}

/** The bottom buttons' row: centred, each button its own width, never the screen's. */
export function PlayActions({ children }: { children: ReactNode }) {
  return (
    <div data-game-controls="" className="play-actions">
      {children}
    </div>
  );
}

/** The signed buttons' colours. Pick the one that suits the game's background; gold marks the one action that plays. */
export type PlayTone =
  | "gold"
  | "brown"
  | "rose"
  | "steel"
  | "violet"
  | "brick"
  | "teal"
  | "indigo"
  | "blue"
  | "green"
  | "iris"
  | "sky"
  | "cyan"
  | "lemon"
  | "lilac"
  | "peach"
  | "honey"
  | "amber"
  | "walnut";

export interface PlayButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  tone: PlayTone;
}

/** A bottom button. A colour no tone has: pass `style` with --pb-top, --pb-foot, --pb-lip and --pb-ink. */
export function PlayButton({ tone, className, type = "button", ...rest }: PlayButtonProps) {
  return (
    <button
      type={type}
      data-tone={tone}
      className={className ? `play-button ${className}` : "play-button"}
      {...rest}
    />
  );
}

/** The one clean button all nine Word games share. */
export function WordButton(props: PlayButtonProps) {
  return <PlayButton data-word="" {...props} />;
}
