/**
 * You's brain profile (stage 10 PR 10.6; docs/stage10-tab-pages/README.md, Joe's change 6): the radar first, then the
 * compare bars, both in each family's colour (Joe's colour exception, recorded in DESIGN.md by PR 10.10). Each family's
 * score is the mean of the player's best Normal scores over its games they have played (two at least), against the UK
 * median from the server's hourly snapshot (shown only with 20 or more players behind it). You and the median differ by
 * shape (filled shape against dashed line; bar against tick), never by colour alone. Bars sort by score, best first.
 * Nothing until the server's progress answers, or while no family has a score (Get started covers a new player).
 */
import { useMemo } from "react";

import { homeShelves } from "@/components/games/gameMeta";
import { SectionHeader } from "@/design/components";
import type { PracticeProgressView } from "@/lib/practice/progress";
import { usePracticeProgress } from "@/lib/practice/useProgress";
import { BRAIN_MAX, BRAIN_MEDIAN_MIN_PLAYERS, BRAIN_MIN_GAMES, brainRowText, brainRows, hasBrainProfile, sortForBars, type BrainRow } from "@/lib/you/brainProfile";
import { useBrainMedians } from "@/lib/you/useBrainMedians";

import { BrainRadar } from "./BrainRadar";

export function BrainProfile() {
  const progress = usePracticeProgress();
  const medians = useBrainMedians();
  if (!progress) return null;
  return <BrainProfileView progress={progress} medians={medians} />;
}

/** The section itself, from the server's progress and the medians that may show (brain-profile-check draws it). */
export function BrainProfileView({ progress, medians }: { progress: PracticeProgressView; medians: Record<string, number> }) {
  const rows = useMemo(() => brainRows(homeShelves(), progress, medians), [progress, medians]);
  if (!hasBrainProfile(rows)) return null;
  const withMedian = rows.some((row) => row.median !== null);
  return (
    <section aria-label="Brain profile" className="pf-section yu-brain" data-brain-profile>
      <SectionHeader title="Brain profile" right={withMedian ? <span className="yu-brain-cap">You and the UK median</span> : undefined} />
      <div className="jz-panel yu-brain-panel">
        <div className="yu-brain-radar">
          <BrainRadar rows={rows} />
          <p className="yu-brain-key" data-wrap-ok>
            {withMedian ? "Shape: you. Dashed: the UK median." : `Shape: you. The UK median shows once ${BRAIN_MEDIAN_MIN_PLAYERS} players have played a family.`}
          </p>
        </div>
        <BrainBars rows={sortForBars(rows)} />
      </div>
    </section>
  );
}

function BrainBars({ rows }: { rows: readonly BrainRow[] }) {
  return (
    <ul className="yu-brain-bars" aria-label="Your score by family">
      {rows.map((row) => (
        <li
          key={row.id}
          className="yu-brain-row"
          data-cat={row.id}
          data-brain-row={row.id}
          data-brain-score={row.score ?? undefined}
          data-brain-median={row.median ?? undefined}
          aria-label={brainRowText(row)}
        >
          <span className="yu-brain-label" aria-hidden>
            <i className="yu-brain-diamond" />
            {row.label}
          </span>
          {row.score === null ? (
            <span className="yu-brain-empty" aria-hidden>
              Play {BRAIN_MIN_GAMES} to show
            </span>
          ) : (
            <>
              <span className="yu-brain-track" aria-hidden>
                <i className="yu-brain-fill" style={{ width: `${(100 * row.score) / BRAIN_MAX}%` }} />
                {row.median === null ? null : <span className="yu-brain-tick" style={{ left: `${(100 * row.median) / BRAIN_MAX}%` }} />}
              </span>
              <b className="yu-brain-value" aria-hidden>
                {row.score}
              </b>
            </>
          )}
        </li>
      ))}
    </ul>
  );
}
