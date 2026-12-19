import type { ReactNode, Ref } from "react";

import { FitText } from "@/components/app/FitText";
import { WaitingLine } from "@/components/duel/Dots";
import { Icon } from "@/design/components";

import "./reveal-strip.css";

/** The strip's colour by score (option B's treatment): coral below 100, cyan from 100, gold at 200. Never a win or a loss. */
export function stripTone(score: number | null): "low" | "mid" | "top" | null {
  if (score === null) return null;
  return score >= 200 ? "top" : score >= 100 ? "mid" : "low";
}

/**
 * The answer reveal's score strip (option B, signed Dec 2026; docs/design/answer-reveal/round-3/HANDOVER.md "Score and motion"):
 * above the board, under the header. The stored score in the strongest type with "/200", the headline beside it (the tier word
 * from 150, else the game's outcome, "One error") over one line of detail, and Breakdown on the right; the whole number-and-words
 * area is a tap target for the same sheet. A 3 px line along its foot fills by the share of 200 awarded. 200 sits on the cut gold
 * plate with the bolt. Pending: the strip's height is held with "Scoring…" (a missing score is not zero). Display only: the
 * number is the server's stored score (a count towards it may run during the reveal's beat, decorative).
 */
export function ScoreStrip({
  score,
  shown,
  word,
  line,
  breakdown,
  onBreakdown,
  breakdownOpen = false,
  breakdownLabel,
  summary,
  scoreRef,
  hero,
  className,
  ...rest
}: {
  /** The stored score (null while pending). */
  score: number | null;
  /** What the number reads now (the beat's count; the stored score at rest). */
  shown?: number | null | undefined;
  word?: ReactNode;
  line?: ReactNode;
  /** Draw the Breakdown button (the sheet is the caller's). */
  breakdown: boolean;
  onBreakdown?: (() => void) | undefined;
  breakdownOpen?: boolean | undefined;
  /** The words a screen reader hears for the tap (the parts, "150 + 20 par + 30 speed"). */
  breakdownLabel?: string | undefined;
  /** The breakdown tap's state ("open" / "closed"), on the Breakdown button (data-reveal-summary, as the folded line's was). */
  summary?: "open" | "closed" | undefined;
  scoreRef?: Ref<HTMLParagraphElement> | undefined;
  /** The Captain's lane (celebrations): along the strip's foot, out of its flow. */
  hero?: ReactNode;
  className?: string | undefined;
} & Record<`data-${string}`, string | undefined>) {
  const tone = stripTone(score);
  const value = shown ?? score;
  const share = value === null ? 0 : Math.max(0, Math.min(1, value / 200));
  const perfect = score === 200;
  const number =
    score === null ? (
      <div data-reveal-score="pending" className="reveal-strip-pending">
        <WaitingLine label="Scoring…" />
      </div>
    ) : (
      <span className={`reveal-strip-plate${perfect ? " is-perfect" : ""}`}>
        {perfect ? (
          <span aria-hidden="true" className="reveal-strip-bolt">
            <svg viewBox="0 0 24 24" width="18" height="18">
              <path d="M13.5 2 4 13.5h6.5L9 22l11-12.5h-6.8L13.5 2Z" fill="currentColor" />
            </svg>
          </span>
        ) : null}
        <p ref={scoreRef} data-reveal-score={score} aria-label={`${score} ${score === 1 ? "point" : "points"} of 200`} className="reveal-strip-score">
          {value}
        </p>
        {perfect ? null : (
          <span aria-hidden="true" className="reveal-strip-of">
            of 200
          </span>
        )}
      </span>
    );
  const words = (
    <span className="reveal-strip-words">
      {word}
      {line ? <span className="reveal-strip-line-text">{line}</span> : null}
    </span>
  );
  return (
    <div data-reveal-strip="" data-strip-tone={tone ?? undefined} className={`reveal-strip${className ? ` ${className}` : ""}`} {...rest}>
      {hero}
      <div className="reveal-strip-row">
        {breakdown && onBreakdown && score !== null ? (
          <button type="button" data-reveal-strip-tap="" aria-haspopup="dialog" aria-expanded={breakdownOpen} aria-label={`${score ?? 0} of 200${breakdownLabel ? `: ${breakdownLabel}` : ""}. Open the breakdown`} onClick={onBreakdown} className="reveal-strip-main">
            {number}
            {words}
          </button>
        ) : (
          <div className="reveal-strip-main">
            {number}
            {words}
          </div>
        )}
        {breakdown && onBreakdown && score !== null ? (
          <button type="button" data-strip-breakdown="" data-reveal-summary={summary} aria-label="See breakdown" aria-haspopup="dialog" aria-expanded={breakdownOpen} onClick={onBreakdown} className="reveal-strip-breakdown press">
            <FitText min={10} className="reveal-strip-breakdown-label">
              Breakdown
            </FitText>
            <Icon name="chevron-right" size={18} />
          </button>
        ) : null}
      </div>
      <span aria-hidden="true" className="reveal-strip-progress">
        <span className="reveal-strip-progress-fill" style={{ transform: `scaleX(${share})` }} />
      </span>
    </div>
  );
}

/** A plain headline in the strip (the outcome under 150): bold, fitted, never "…". */
export function StripWord({ children, ...rest }: { children: ReactNode } & Record<`data-${string}`, string | undefined>) {
  return (
    <FitText min={10} className="reveal-strip-word" {...rest}>
      {children}
    </FitText>
  );
}
