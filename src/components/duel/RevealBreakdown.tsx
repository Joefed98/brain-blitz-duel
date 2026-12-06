import { createContext, useContext, useEffect, useRef } from "react";

import { batterySaverOn } from "@/lib/battery";
import { breakdownRows, pointsWord, type BreakdownRow } from "@/lib/duel/revealBreakdown";
import { prefersReducedMotion } from "@/lib/motion";
import { SEQUENCE } from "@/lib/results/timings";
import { playCueSlot } from "@/lib/sound";

/**
 * The score breakdown as a short list (3 Nov 2026, Joe's audit; display only): one row a part, its name, what the run
 * did and its points of the part's maximum with a bar; Overcharge's doubled points as their own gold bar, penalties,
 * the at-least-1 and the cap at 200 written out; the total last, so the rows add up to the score shown (PR 4.2,
 * results-addup-check). Every row carries its stored line (`data-line`), never rewritten in storage.
 *
 * The bars fill from empty one after another once `play` is true and the list is shown (the reveal's score has
 * landed); reduced motion and Battery saver draw them full at once. Transform only, `fill: "backwards"`, so a bar ends
 * as drawn.
 */
/** Whether the bars may fill yet: the arcade reveal holds them until its score has landed. */
export const BreakdownPlay = createContext(true);

export function RevealBreakdown({
  lines,
  score,
  extra = [],
  hidden = false,
  play: playProp,
}: {
  lines: readonly string[];
  score: number | null;
  /** Stored tiles and cost rows shown as plain label / value rows under the parts. */
  extra?: readonly { label: string; value: string }[];
  hidden?: boolean;
  /** Whether the bars may fill now (false while the reveal's score is still charging). */
  play?: boolean;
}) {
  return <RevealBreakdownRows rows={breakdownRows(lines, score)} extra={extra} hidden={hidden} play={playProp} />;
}

/** The breakdown's list for rows already read (the breakdown sheet's, answer reveal PR 4, and RevealBreakdown's). */
export function RevealBreakdownRows({
  rows,
  extra = [],
  hidden = false,
  play: playProp,
}: {
  rows: readonly BreakdownRow[];
  extra?: readonly { label: string; value: string }[];
  hidden?: boolean;
  play?: boolean | undefined;
}) {
  const play = useContext(BreakdownPlay) && playProp !== false;
  const list = useRef<HTMLUListElement>(null);
  const filled = useRef(false);
  useEffect(() => {
    const el = list.current;
    if (!el || hidden || !play || filled.current) return;
    filled.current = true;
    const bars = [...el.querySelectorAll<HTMLElement>("[data-breakdown-fill]")];
    // Overcharge's doubled points have their own gold row (lane D, N006): its sound as its bar starts to fill (at once where the bars
    // are drawn full), never the score's own sting.
    const doubled = bars.findIndex((bar) => bar.closest("[data-breakdown-kind='overcharge']"));
    const still = prefersReducedMotion() || batterySaverOn() || typeof Element === "undefined" || !Element.prototype.animate;
    const ocSound =
      doubled >= 0
        ? window.setTimeout(() => playCueSlot("moment.overcharge.breakdown"), still ? 0 : doubled * SEQUENCE.bars.staggerMs)
        : undefined;
    if (still) return () => window.clearTimeout(ocSound);
    const runs = bars.map((bar, i) =>
      bar.animate([{ transform: "scaleX(0)" }, { transform: "scaleX(1)" }], {
        duration: SEQUENCE.bars.fillMs,
        delay: i * SEQUENCE.bars.staggerMs,
        easing: "cubic-bezier(0.22, 1, 0.36, 1)",
        fill: "backwards",
      }),
    );
    return () => {
      window.clearTimeout(ocSound);
      runs.forEach((run) => run.finish());
    };
  }, [hidden, play]);
  if (!rows.length && !extra.length) return null;
  return (
    <ul ref={list} data-reveal-breakdown="" hidden={hidden} className="reveal-breakdown w-full animate-fade-in">
      {rows.map((row, i) => (
        <BreakdownItem key={`${i}-${row.kind}-${row.name}`} row={row} />
      ))}
      {extra.map((tile) => (
        <li key={`tile-${tile.label}`} data-breakdown-kind="tile" className="reveal-breakdown-row">
          <span className="reveal-breakdown-name">{tile.label}</span>
          <span className="reveal-breakdown-points">{tile.value}</span>
        </li>
      ))}
    </ul>
  );
}

function BreakdownItem({ row }: { row: BreakdownRow }) {
  const figure =
    row.points === null
      ? null
      : row.max !== null
        ? `${row.points} of ${row.max}`
        : (row.kind === "adjust" || row.kind === "overcharge") && row.points > 0
          ? `+${pointsWord(row.points)}`
          : pointsWord(row.points);
  const barOf = row.max ?? row.barOf ?? null;
  const share = barOf ? Math.max(0, Math.min(1, (row.points ?? 0) / barOf)) : null;
  return (
    <li data-breakdown-kind={row.kind} data-line={row.line || undefined} className="reveal-breakdown-row">
      <span className="reveal-breakdown-text">
        <span className="reveal-breakdown-name">{row.name}</span>
        {row.detail ? <span className="reveal-breakdown-detail">{row.detail}</span> : null}
      </span>
      {figure ? <span className="reveal-breakdown-points">{figure}</span> : null}
      {share !== null ? (
        <span aria-hidden="true" className="reveal-breakdown-bar">
          <span data-breakdown-fill="" style={{ width: `${Math.round(share * 100)}%` }} />
        </span>
      ) : null}
    </li>
  );
}
