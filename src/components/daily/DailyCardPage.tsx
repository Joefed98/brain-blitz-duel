import { useEffect, type CSSProperties, type ReactNode } from "react";

import { FitText } from "@/components/app/FitText";
import { CareerHead } from "@/components/career/CareerParts";
import { DAILY_STAR_SCORE } from "@/components/async/DailyGrid";
import { FxCountUp } from "@/components/fx/GameFx";
import { CATEGORY_NAMES } from "@/components/duel/GameFrame";
import { puzzleName } from "@/lib/duel/catalogue";
import type { PuzzleType } from "@/lib/duel/types";
import { DAILY_PERFECT, dailyCategoryRows, squareFills, type DailyCategoryRow } from "@/lib/share/dailySquares";
import { playCueSlot } from "@/lib/sound";

/** When row `i`'s squares have filled (daily-card.css: 420 ms + 70 ms a row, then 520 ms). */
export const dailyRowDoneMs = (i: number) => 420 + i * 70 + 520;

const grouped = (n: number) => n.toLocaleString("en-GB");

export interface DailyCardFacts {
  /** The Daily's day, "25 Dec". */
  day: string;
  /** "61st of 214" on today's board, "Closed at midnight" for one cut short, or null (a guest, an earlier day). */
  place: string | null;
  /** The Daily streak in days; its chip shows from day 1. */
  streak: number;
  onBack: () => void;
}

/** Five squares, 40 points each, filled in proportion: 92 is two squares and three tenths of the third. */
export function DailySquares({ score, category }: { score: number | null; category: string }) {
  return (
    <span className="dc-sq" role="img" aria-label={`${CATEGORY_NAMES[category as keyof typeof CATEGORY_NAMES]}, ${score ?? 0} of 200`}>
      {squareFills(score).map((fill, k) => (
        <i key={k} data-fill={fill}>
          {fill > 0 ? <u style={{ width: `${fill * 100}%`, "--k": k } as CSSProperties} /> : null}
        </i>
      ))}
    </span>
  );
}

/**
 * The Daily Puzzle's results (Joe's pick A, the competitive mockups, 25 Dec 2026): the total big and centred, then a row a
 * category, always in the same order, each with its game, its five squares and its score. It reads the stored scores alone.
 * A row opens that game's breakdown under it, as the tiles before it did; the Daily Arcade keeps its tiles (DailyGrid).
 */
export function DailyCardPage<R extends { round: number; type: string; score: number | null; missed: boolean }>({
  title,
  total,
  rounds,
  facts,
  open,
  onToggle,
  detail,
  chip,
  actions,
  footer,
}: {
  title: string;
  total: number;
  rounds: readonly R[];
  facts: DailyCardFacts;
  open: number | null;
  onToggle: (round: number) => void;
  detail: (round: number) => ReactNode;
  /** After the place and the streak: the Joules this Daily earned, where the pass is on. */
  chip?: ReactNode;
  actions: ReactNode;
  /** Under the first screen (Send feedback). */
  footer?: ReactNode;
}) {
  const rows = dailyCategoryRows(rounds);
  // `show.daily.star` as each row of 175 or more fills, in turn, once, as the card first opens (as the tiles played it).
  useEffect(() => {
    if (typeof window === "undefined" || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    const timers = rows.flatMap((row, i) => ((row.score ?? 0) >= DAILY_STAR_SCORE ? [window.setTimeout(() => playCueSlot("show.daily.star"), dailyRowDoneMs(i))] : []));
    return () => timers.forEach((t) => window.clearTimeout(t));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once, as the card opens
  }, []);
  return (
    <div className="dc-page" data-async-results="" data-daily-card-page="">
      <div className="dc-screen">
        <CareerHead title={title} right={facts.day} onBack={facts.onBack} />
        {/* data-theme-clip: painted through its background, as theme-check marks such text (judged in its own gold). */}
        <p className="dc-total" data-daily-total={total} data-perfect={total >= DAILY_PERFECT ? "" : undefined} data-theme-clip={total >= DAILY_PERFECT ? "" : undefined}>
          <FxCountUp value={total} cue="moment.daily.results" format={grouped} />
        </p>
        <div className="dc-chips">
          {facts.place ? (
            <span className="dc-chip" data-async-place="">
              {facts.place}
            </span>
          ) : null}
          {facts.streak >= 1 ? (
            <span className="dc-chip" data-daily-streak="">{`Day ${facts.streak} streak`}</span>
          ) : null}
          {chip}
        </div>
        <ol className="dc-rows jz-card" data-daily-grid={rows.length} data-open={open === null ? undefined : ""} aria-label="Games">
          {rows.map((row, i) => (
            <Row key={row.round} row={row} index={i} open={open === row.round} onToggle={() => onToggle(row.round)} detail={detail} />
          ))}
        </ol>
        <div className="dc-actions" data-daily-actions="">
          {actions}
        </div>
      </div>
      {footer}
    </div>
  );
}

function Row({ row, index, open, onToggle, detail }: { row: DailyCategoryRow; index: number; open: boolean; onToggle: () => void; detail: (round: number) => ReactNode }) {
  const style = { "--i": index, "--c": `var(--category-${row.category})` } as CSSProperties;
  return (
    <li className="dc-row" data-async-round={row.round} data-daily-tile="" data-category={row.category} style={style}>
      <button type="button" aria-expanded={open} onClick={onToggle} className="dc-row-face press">
        <span className="dc-names">
          <b>{CATEGORY_NAMES[row.category]}</b>
          <FitText as="small" min={10}>
            {puzzleName(row.type as PuzzleType)}
          </FitText>
        </span>
        <DailySquares score={row.score} category={row.category} />
        <span className="dc-score" data-daily-score="" data-missed={row.score === null ? "" : undefined} data-max={row.score === 200 ? "" : undefined}>
          {row.score ?? "Missed"}
        </span>
      </button>
      {open ? (
        <div className="dc-detail" data-daily-detail={row.round}>
          {detail(row.round)}
        </div>
      ) : null}
    </li>
  );
}
