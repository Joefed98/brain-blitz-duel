import { useRef, useState, type CSSProperties, type ReactNode } from "react";

import { PlayActions, PlayButton, PlayCount, type PlayTone } from "@/components/frame/Placement";
import { useBeforePaint } from "@/components/puzzles/useBeforePaint";
import { squareBoard } from "@/lib/gameFrame/placement";
import { useRoundEnd } from "@/lib/roundEnd/moment";
import "@/polish-logic/looks-logic-c.css";

/**
 * The December 2026 looks build, Logic part C (Shikaku, Box Six, Tents and Trees, Hanoi, Trail, Polypotions): what their six
 * play screens share. The stage fills the play space itself: the count in bold white under the header, the board between it
 * and one or two buttons that are never full width, the game's own background behind (src/polish-logic/looks-logic-c.css).
 * Presentation only: each button calls the stage's own handler.
 */

/** The round's end as a stage draws it: null while the round is played, then until its screen goes. */
export interface LookEnd {
  result: "win" | "loss";
  /** The loss's cause ("clock"), "" for a win. */
  cause: string;
  /** Draw the settled last frame, nothing moving. */
  still: boolean;
}

/** The finish a stage draws: the shared round-end moment (src/lib/roundEnd/moment.ts), held on its last frame under the box. */
export function useLookEnd(type: string): LookEnd | null {
  const moment = useRoundEnd(type);
  if (!moment) return null;
  const { outcome, still } = moment;
  return outcome.result === "win" ? { result: "win", cause: "", still } : { result: "loss", cause: outcome.cause, still };
}

/** An Easy board of square cells: its shape, the signed Easy picture's own cell, and what its frame takes of the room (CSS px). */
export interface EasyBoard {
  cols: number;
  rows: number;
  maxCell: number;
  around: readonly [number, number];
}

/** A play area this wide is a computer's or a TV's: the board fills it as it always has, still in square cells. */
const PHONE_MAX = 480;

/** The shared `squareBoard` for the room the stage gives, as css lengths (`--look-cell`, `--look-board-w`, `--look-board-h`). */
function useEasyBoard(easy: EasyBoard | undefined) {
  const arena = useRef<HTMLDivElement>(null);
  const [room, setRoom] = useState<{ width: number; height: number } | null>(null);
  const on = easy !== undefined;
  useBeforePaint(() => {
    const el = arena.current;
    if (!on || !el) return;
    const measure = () => {
      const { clientWidth: width, clientHeight: height } = el;
      if (width && height) setRoom((was) => (was?.width === width && was.height === height ? was : { width, height }));
    };
    measure();
    const seen = new ResizeObserver(measure);
    seen.observe(el);
    return () => seen.disconnect();
  }, [on]);
  if (!easy || !room) return { arena, vars: undefined };
  const { cols, rows, maxCell, around } = easy;
  const board = squareBoard(cols, rows, { width: room.width - around[0], height: room.height - around[1] }, room.width > PHONE_MAX ? Infinity : maxCell);
  return { arena, vars: { "--look-cell": `${board.cell}px`, "--look-board-w": `${board.width}px`, "--look-board-h": `${board.height}px` } as CSSProperties };
}

export function LookStage({
  game,
  className,
  solved,
  end,
  count,
  countLabel,
  children,
  pad,
  actions,
  scenery,
  style,
  easy,
  arena,
  attrs,
}: {
  /** The game's id: `data-look` on the stage, which every rule in the css hangs on. */
  game: string;
  className?: string;
  /** The solve's own short effect window (useSolveFx). */
  solved?: boolean;
  end: LookEnd | null;
  /** The live count, bold white straight on the background. */
  count: ReactNode;
  countLabel?: string;
  children: ReactNode;
  /** A row of keys between the board and the buttons (its place is the game's own css). */
  pad?: ReactNode;
  actions?: ReactNode;
  /** Drawn behind everything, the whole play space (the game's own background art). */
  scenery?: ReactNode;
  style?: CSSProperties;
  /** Easy's square board; other levels size themselves in css. */
  easy?: EasyBoard | undefined;
  /** Extra attributes for the board's box. */
  arena?: Record<string, unknown>;
  /** Extra attributes for the stage. */
  attrs?: Record<string, unknown>;
}) {
  const board = useEasyBoard(easy);
  return (
    <div
      {...attrs}
      data-logic-stage={game}
      data-look={game}
      data-look-end={end?.result}
      data-look-cause={end?.cause || undefined}
      data-look-still={end?.still ? "" : undefined}
      data-logic-solved={solved ? "" : undefined}
      data-stage-column="2"
      className={`look-stage${className ? ` ${className}` : ""}`}
      style={style}
    >
      <span aria-hidden="true" className="logic-calm-glow" />
      {scenery ? (
        <div aria-hidden="true" className="look-scenery">
          {scenery}
        </div>
      ) : null}
      <PlayCount>
        <span className="look-count" data-count={game} aria-label={countLabel}>
          {count}
        </span>
      </PlayCount>
      <div {...arena} ref={board.arena} data-game-arena="logic" className="look-arena" style={board.vars}>
        {children}
      </div>
      {pad}
      {actions}
    </div>
  );
}

/** The shared bottom buttons' row (components/frame/Placement.tsx), in its place under the board: a `LookStage`'s `actions`. */
export function LookActions({ dock, children, className = "", ...row }: { dock: string; children: ReactNode; className?: string; "data-game-controls": "actions" }) {
  return (
    <div data-logic-dock={dock} {...row} className={`look-actions ${className}`}>
      <PlayActions>{children}</PlayActions>
    </div>
  );
}

/** One shared `PlayButton`, at the signed Logic buttons' size and in the game's own paint (the `--look-btn-*` tokens). */
export function LookButton({
  tone,
  children,
  disabled,
  onPress,
  label,
  on,
  className,
  attrs,
}: {
  tone: PlayTone;
  children: ReactNode;
  disabled?: boolean;
  onPress: () => void;
  label?: string;
  /** A mode that is switched on (drawn amber). */
  on?: boolean;
  className?: string;
  attrs?: Record<string, unknown>;
}) {
  return (
    <PlayButton
      {...attrs}
      tone={on ? "gold" : tone}
      className={`look-btn${className ? ` ${className}` : ""}`}
      disabled={disabled}
      onClick={onPress}
      aria-label={label}
      aria-pressed={on}
      data-on={on ? "" : undefined}
    >
      <span className="look-btn-face">{children}</span>
    </PlayButton>
  );
}
