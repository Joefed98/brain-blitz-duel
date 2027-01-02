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

// Keep every timestamp but group the strokes by judgement. Tempo can
// otherwise make the reveal measure hundreds of positioned spans.
const ink = {
  ok: "var(--jz-text-3)", good: "var(--jz-cyan)", perfect: "var(--jz-gold)",
  gold: "var(--jz-gold)", miss: "var(--jz-red)",
} as const;

function ticks(items: readonly { at: number; kind: string }[], kind: keyof typeof ink, inset: number): string {
  let d = "";
  for (const item of items) if (item.kind === kind) d += `M${item.at * 1000} ${inset}V${14 - inset}`;
  return d;
}

function Timeline({ summary }: { summary: RetroSummary }) {
  const notes = summary.notes;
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
        <svg width="100%" height="14" viewBox="0 0 1000 14" preserveAspectRatio="none" aria-hidden="true" style={{ display: "block", position: "relative" }}>
          {notes && (["ok", "good", "perfect", "miss"] as const).map((kind) => (
            <path key={`note-${kind}`} d={ticks(notes, kind, 0)} stroke={ink[kind]} strokeWidth={2} strokeOpacity={0.85} vectorEffect="non-scaling-stroke" />
          ))}
          {(["good", "gold", "miss"] as const).map((kind) => (
            <path key={kind} d={ticks(summary.marks, kind, kind === "good" ? 2 : kind === "gold" ? 1 : 0)} stroke={ink[kind]} strokeWidth={kind === "good" ? 3 : 4} vectorEffect="non-scaling-stroke" />
          ))}
        </svg>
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
