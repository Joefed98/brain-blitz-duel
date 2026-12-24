/**
 * The signed play-screen pieces the six Logic A games share (December 2026 looks: Ball Tracker, Island Link, Codebreaker,
 * Loopline, Regions, Colour Flood): the count straight on the background above the board, and the bottom buttons. They
 * carry the names the looks guide fixes for the shared placement helpers (docs/build-dec-2026/README.md), so a game moves
 * to those by changing its import. Presentation only. Look: src/polish-logic/look-a.css.
 */
import { useMemo, type ButtonHTMLAttributes, type CSSProperties, type ReactNode } from "react";

import "@/polish-logic/look-a.css";
import { useRoundEnd } from "@/lib/roundEnd/moment";

/** Bold white count above the board, no pill ("3 changes   Par 4"). Each part keeps to one line. */
export function PlayCount({ parts, label }: { parts: readonly ReactNode[]; label?: string }) {
  return (
    <p className="la-count" data-play-count="" aria-label={label}>
      {parts.map((part, i) => (
        <span key={i}>{part}</span>
      ))}
    </p>
  );
}

/** The row of buttons under the board: centred, never full width. */
export function PlayActions({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div data-game-controls="actions" className={`la-actions${className ? ` ${className}` : ""}`}>
      {children}
    </div>
  );
}

export interface PlayButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** "gold": the one main action (Go, Check). Otherwise the game's own tint (--la-btn-* on its stage). */
  tone?: "gold";
}

export function PlayButton({ tone, className, children, ...rest }: PlayButtonProps) {
  return (
    <button type="button" data-puzzle-label="" data-la-tone={tone} {...rest} className={`la-btn${className ? ` ${className}` : ""}`}>
      <span>{children}</span>
    </button>
  );
}

/** How a round's finish stands on the board: the win, or the loss and why. */
export interface LookFinish {
  win: boolean;
  /** The loss's cause ("clock", "tries", "moves"); "" on a win. */
  cause: string;
  /**
   * Put on the stage: `--at` is the time already run, as a negative delay, so every part of the finish is a CSS animation
   * that starts where the moment stands (`animation-delay: calc(var(--d) + var(--at))`). Reduced motion and the box hold
   * the settled last frame.
   */
  style: CSSProperties;
}

/** The round end's moment for a stage: null while the round is played. Observes only (src/lib/roundEnd/moment.ts). */
export function useLookFinish(type: string): LookFinish | null {
  const moment = useRoundEnd(type);
  return useMemo(() => {
    if (!moment) return null;
    const settled = moment.still || moment.phase !== "finish";
    const at = settled ? 60_000 : Math.max(0, Math.round(performance.now() - moment.startedAt));
    return {
      win: moment.outcome.result === "win",
      cause: moment.outcome.result === "win" ? "" : moment.outcome.cause,
      style: { "--at": `${-at}ms` } as CSSProperties,
    };
  }, [moment]);
}
