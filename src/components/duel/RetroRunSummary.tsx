/**
 * A Retro game's run summary on its answer reveal (the Retro overhaul, stage 2, 15 Nov 2026; display only): the key
 * numbers that explain the score in plain words, one row under the play itself (RunScene, 30 Dec 2026). Tempo, whose track is
 * empty when the song ends, keeps the timeline of its notes, coloured by their judgement.
 *
 * Worked out on the phone from the stored run (retroSummary.ts replays it exactly as the server does), loaded and run
 * after the reveal's first paint, in a box whose height is reserved from the start, so nothing moves when it arrives.
 * The score shown above stays the stored one.
 */
import { memo, useEffect, useMemo, useState } from "react";

import { FitText } from "@/components/app/FitText";
import type { PuzzleData } from "@/lib/duel/types";
import type { RetroSummary } from "@/lib/replay/retroSummary";
import { hasRetroSummary } from "@/lib/replay/retroSummaryTypes";

const KIND_WORD = { good: "good", gold: "gold", miss: "miss" } as const;

function Timeline({ summary }: { summary: RetroSummary }) {
  const label = useMemo(() => {
    const parts = (Object.keys(summary.legend) as (keyof typeof KIND_WORD)[]).map(
      (k) => `${summary.marks.filter((m) => m.kind === k).length} ${summary.legend[k]}`,
    );
    return `The run along the clock: ${parts.join(", ")}`;
  }, [summary]);
  return (
    <div className="retro-summary-timeline-wrap">
      <div data-retro-summary-timeline="" role="img" aria-label={label} className="retro-summary-timeline">
        {summary.endedAt < 0.999 ? (
          <span className="retro-summary-unplayed" style={{ left: `${summary.endedAt * 100}%` }} />
        ) : null}
        {summary.notes?.map((n, i) => (
          <span key={`n${i}`} data-note={n.kind} className="retro-summary-note" style={{ left: `${n.at * 100}%` }} />
        ))}
        {summary.marks.map((m, i) => (
          <span key={i} data-mark={m.kind} className="retro-summary-mark" style={{ left: `${m.at * 100}%` }} />
        ))}
      </div>
      <div className="retro-summary-legend" aria-hidden="true">
        {summary.notes ? (
          <>
            <span><i data-note="perfect" />Perfect</span>
            <span><i data-note="good" />Good</span>
            <span><i data-note="miss" />Missed</span>
          </>
        ) : null}
        {(Object.keys(summary.legend) as (keyof typeof KIND_WORD)[]).map((k) => (
          <span key={k}>
            <i data-mark={k} />
            {summary.legend[k]}
          </span>
        ))}
      </div>
    </div>
  );
}

export const RetroRunSummary = memo(function RetroRunSummary({ puzzle, answer }: { puzzle: PuzzleData; answer: string | null }) {
  const [summary, setSummary] = useState<RetroSummary | null | undefined>(undefined);
  const eligible = hasRetroSummary(puzzle.type) && !!answer;
  useEffect(() => {
    if (!eligible) return;
    let live = true;
    // After the reveal's first paint: a long run (Spacewalk's) takes a few hundred milliseconds to replay.
    const id = window.setTimeout(() => {
      void import("@/lib/replay/retroSummary").then(({ retroRunSummary }) => {
        if (live) setSummary(retroRunSummary(puzzle, answer));
      });
    }, 120);
    return () => {
      live = false;
      window.clearTimeout(id);
    };
  }, [eligible, puzzle, answer]);
  if (!eligible || summary === null) return null;
  return (
    <section
      data-retro-summary={summary ? puzzle.type : "pending"}
      aria-label="Your run"
      className="retro-summary retro-summary-with-picture"
    >
      <div className="retro-summary-top">
        <dl className="retro-summary-stats">
          {(summary?.stats ?? Array.from({ length: 3 }, () => ({ label: "", value: "", comparison: undefined }))).map((s, i) => (
            <div key={i} className="retro-summary-stat">
              <dt>
                <FitText className="block">{s.label}</FitText>
              </dt>
              <dd className="tabular-nums">{s.comparison ?? s.value}</dd>
            </div>
          ))}
        </dl>
      </div>
      {puzzle.type !== "beat" ? null : summary ? <Timeline summary={summary} /> : <div className="retro-summary-timeline-wrap" />}
    </section>
  );
});
