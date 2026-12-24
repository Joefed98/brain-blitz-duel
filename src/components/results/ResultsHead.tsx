import { createContext, useContext, type ReactNode } from "react";

import { FitText } from "@/components/app/FitText";
import type { ResultsLine } from "@/lib/duel/resultsCopy";

/**
 * The results screens' shared pieces (24 Dec 2026, the signed mockups; styles in src/polish-layout/results-final.css):
 * the head row with the screen's title, the round and the room's menu, the round progress, and the line about you.
 */

/** The room's "⋯" menu, handed down by the room route so the head row draws it beside the title. */
export const ResultsAction = createContext<ReactNode>(null);

export function ResultsHead({ title, meta, kicker, tag, children }: { title: string; meta?: string; /** The cyan line over the title ("Final results / 6 players"). */ kicker?: string; /** The head to head's cyan tag before the title. */ tag?: string; children?: ReactNode }) {
  const action = useContext(ResultsAction);
  return (
    <header className="rsx-head" data-results-head="">
      {tag ? <span className="rsx-tag">{tag}</span> : null}
      <span className="rsx-head-text">
        {kicker ? <span className="rsx-kicker">{kicker}</span> : null}
        <FitText as="h1" min={16} className={tag ? "rsx-title rsx-title-small" : "rsx-title"}>
          {title}
        </FitText>
      </span>
      {meta ? <span className="rsx-meta">{meta}</span> : null}
      {children}
      {action ? <span className="rsx-action">{action}</span> : null}
    </header>
  );
}

/** One slanted step a round, the played ones cyan. */
export function RoundProgress({ round, totalRounds }: { round: number; totalRounds: number }) {
  return (
    <div className="rsx-progress" data-results-progress={round} aria-hidden="true">
      {Array.from({ length: Math.max(1, totalRounds) }, (_, i) => (
        <span key={i} data-on={i < round ? "" : undefined} />
      ))}
    </div>
  );
}

/** The line about you: the gap, then your place or what is left. */
export function YouLine({ line, children }: { line: ResultsLine | null; children?: ReactNode }) {
  if (!line) return null;
  return (
    <div className="rsx-you" data-results-you="">
      <FitText as="h2" min={16} className="rsx-headline">
        {line.headline}
      </FitText>
      <span className="rsx-you-sub">
        {line.sub ? (
          <span className="rsx-sub-line" data-tone={line.tone}>
            {line.sub}
          </span>
        ) : null}
        {children}
      </span>
    </div>
  );
}

/** The columns' names over the rows. */
export function ColumnHeads({ label, gain = "Gain", total = "Total", final = false }: { label: string; gain?: string; total?: string; /** The match finish: no movement column, room for the rows' chevron. */ final?: boolean }) {
  return (
    <div className="rsx-cols" data-results-cols="" data-final={final ? "" : undefined} aria-hidden="true">
      <span>#</span>
      {final ? null : <span />}
      <span className="rsx-cols-name">{label}</span>
      <span>{gain}</span>
      <span>{total}</span>
      {final ? <span /> : null}
    </div>
  );
}

/** The head to head's place tile ("2nd", "=1") with the margin beside it. */
export function DuelPlace({ label, headline, sub, children }: { label: string; headline: string; sub: string | null; children?: ReactNode }) {
  return (
    <div className="rsx-place" data-results-you="">
      <span className="rsx-place-tile">
        <FitText min={14}>{label}</FitText>
      </span>
      <span className="rsx-place-text">
        <FitText as="h2" min={16} className="rsx-headline">
          {headline}
        </FitText>
        {sub ? <span className="rsx-place-sub">{sub}</span> : null}
        {children}
      </span>
    </div>
  );
}

/** The round's score out of 200 as a line in the player's colour, along the foot of their row. */
export function GainLine({ score }: { score: number }) {
  return (
    <span className="rsx-line" aria-hidden="true">
      <span style={{ width: `${Math.max(0, Math.min(100, score / 2))}%` }} />
    </span>
  );
}
