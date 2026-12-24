import { useRef, useState, type CSSProperties, type ReactNode } from "react";

import { useBoardFinish } from "@/components/frame/PuzzleFrame";
import { useRoundEnd } from "@/lib/roundEnd/moment";
import type { RoundOutcome } from "@/lib/roundEnd/types";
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

const endOf = (outcome: RoundOutcome, still: boolean): LookEnd =>
  outcome.result === "win" ? { result: "win", cause: "", still } : { result: "loss", cause: outcome.cause, still };

/**
 * The finish a stage draws: the shared round-end moment (src/lib/roundEnd/moment.ts), and until its sequence calls it, the
 * puzzle frame's own finish call on the verdict or the buzzer, so the same finish plays in both. `cause` names a loss that
 * is not the clock's.
 */
export function useLookEnd(
  type: string,
  ms: { win: number; loss: number },
  extra: { cause?: string | undefined; onWin?: () => void; onLoss?: () => void } = {},
): LookEnd | null {
  const moment = useRoundEnd(type);
  const [local, setLocal] = useState<LookEnd | null>(null);
  const latest = useRef(extra);
  latest.current = extra;
  useBoardFinish({
    win: ({ reduced }) => {
      setLocal({ result: "win", cause: "", still: reduced });
      latest.current.onWin?.();
      return reduced ? 240 : ms.win;
    },
    loss: ({ reduced }) => {
      setLocal({ result: "loss", cause: latest.current.cause ?? "clock", still: reduced });
      latest.current.onLoss?.();
      return reduced ? 240 : ms.loss;
    },
  });
  if (!moment) return local;
  return endOf(moment.outcome, moment.still);
}

export function LookStage({
  game,
  className,
  solved,
  end,
  count,
  countLabel,
  children,
  actions,
  scenery,
  style,
  arena,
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
  actions?: ReactNode;
  /** Drawn behind everything, the whole play space (the game's own background art). */
  scenery?: ReactNode;
  style?: CSSProperties;
  /** Extra attributes for the board's box. */
  arena?: Record<string, unknown>;
}) {
  return (
    <div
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
      <div className="look-count" data-look-count="" aria-label={countLabel}>
        {count}
      </div>
      <div {...arena} data-game-arena="logic" className="look-arena">
        {children}
      </div>
      {actions ? (
        <div data-game-controls="actions" data-logic-dock={game} className="look-actions">
          {actions}
        </div>
      ) : null}
    </div>
  );
}

/** One of the buttons under the board: its words, the game's own colour (the `--look-btn-*` tokens). */
export function LookButton({ children, disabled, onPress, label }: { children: ReactNode; disabled?: boolean; onPress: () => void; label?: string }) {
  return (
    <button type="button" className="look-btn" disabled={disabled} onClick={onPress} aria-label={label}>
      <span className="look-btn-face">{children}</span>
    </button>
  );
}
