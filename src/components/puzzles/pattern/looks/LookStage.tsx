/**
 * The play screen shared by the Pattern part B looks (Pipeline, Heave, Turntable, Trio, Gridlock, Untangle; Dec 2026), from
 * their signed pictures: the game's own wall behind the whole screen, one bold white count on it, the board, and two small
 * corner buttons. Layout only: each game draws its own wall, board and button colours. The count and buttons carry the
 * names the looks guide fixes (PlayCount, PlayActions, PlayButton), to be swapped for the shared ones when they land.
 */
import { useCallback, useState, type ButtonHTMLAttributes, type CSSProperties, type ReactNode } from "react";
import { createPortal } from "react-dom";

/** Puts the game's wall behind the whole play screen; inside the stage where there is no screen (a demo, a bare render). */
function Wall({ children }: { children: ReactNode }) {
  const [screen, setScreen] = useState<Element | null>(null);
  const find = useCallback((node: HTMLElement | null) => {
    if (!node) return;
    const stage = node.closest("[data-game-stage]"), play = node.closest("[data-puzzle-play]");
    setScreen(stage && play ? play.querySelector(":scope > .screen-background") : null);
  }, []);
  return (
    <div ref={find} className="look-wall" aria-hidden="true">
      {screen ? createPortal(<div className="look-wall-full">{children}</div>, screen) : children}
    </div>
  );
}

export function LookStage({ look, polish, wall, count, spoken, children, actions, style, ...data }: {
  /** The look's own name: `.look[data-look="pipes"]` in polish-pattern/looks.css. */
  look: string;
  /** The stage's existing data-polish name. */
  polish?: string;
  wall: ReactNode;
  count: ReactNode;
  /** What changes on the board, for a screen reader. */
  spoken?: ReactNode;
  children: ReactNode;
  actions?: ReactNode;
  style?: CSSProperties;
  [data: `data-${string}`]: string | undefined;
}) {
  return (
    <div data-stage-column="3" data-polish={polish} className="look-column" style={style}>
      <div className="look" data-look={look} {...data}>
        <Wall>{wall}</Wall>
        {count}
        <div data-game-arena="board" className="look-arena">
          {children}
        </div>
        {actions}
        {spoken}
      </div>
    </div>
  );
}

/** The count: "27 turns  Par 42". Bold white straight on the wall. */
export function PlayCount({ children }: { children: ReactNode }) {
  return (
    <p className="look-count" aria-live="polite" aria-atomic="true" data-play-count="">
      {children}
    </p>
  );
}

export function PlayActions({ children }: { children: ReactNode }) {
  return (
    <div data-game-controls="actions" className="look-actions">
      {children}
    </div>
  );
}

const ICONS = {
  undo: "M20 10.5 11 18.5l9 8M11.5 18.5h15.6a7.2 7.2 0 0 1 0 14.4H23",
  reset: "M13 10v9h9M13.6 18.4A10.4 10.4 0 1 1 13 27",
} as const;
export type LookIcon = keyof typeof ICONS;

/** One 44 px corner button with a picture and its spoken name. */
export function PlayButton({ icon, label, armed, ...rest }: { icon: LookIcon; label: string; armed?: boolean } & Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children">) {
  return (
    <button type="button" className="look-button" aria-label={label} title={label} aria-pressed={armed} data-armed={armed ? "true" : undefined} {...rest}>
      <svg viewBox="0 0 44 44" aria-hidden="true">
        <path d={ICONS[icon]} />
      </svg>
    </button>
  );
}
