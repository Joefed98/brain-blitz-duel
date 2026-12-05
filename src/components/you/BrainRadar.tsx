/**
 * A profile's radar (stage 10 PR 10.6; the gallery's "Brain profile: both, in family colours"): one point a family
 * round the circle in the families' own order (the six puzzle categories, or the five arcade groups), the player's
 * filled shape with a faint gold outline, each point a dot in its family's colour, and the UK median dashed (a closed
 * line when every family has one, else a dashed mark on each spoke that has one).
 *
 * The shape runs through the scored families only (Joe, 5 Dec 2026: a family not yet scored mustn't pull it to the
 * centre, which reads as "bad at it"); a family still to show keeps its spoke and label, faint, with no point. One
 * scored family is a dot, two a line. One labelled picture for screen readers (the bars beside it are the readable list).
 */
import { useMemo } from "react";

import { BRAIN_MAX, type BrainRow } from "@/lib/you/brainProfile";

const C = 150;
const R = 112;
const RINGS = [50, 100, 150, 200];

function point(i: number, n: number, value: number): [number, number] {
  const a = -Math.PI / 2 + (2 * Math.PI * i) / n;
  const r = (R * Math.max(0, Math.min(BRAIN_MAX, value))) / BRAIN_MAX;
  return [C + r * Math.cos(a), C + r * Math.sin(a)];
}
const pts = (list: [number, number][]) => list.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
const short = (label: string) => label.replace(" & Board", "");

export function BrainRadar({ rows, title }: { rows: readonly BrainRow[]; title: string }) {
  const n = rows.length;
  const shape = useMemo(() => {
    const scored = rows.flatMap((row, i) => (row.score === null ? [] : [{ id: row.id, at: point(i, n, row.score) }]));
    const allMedians = rows.every((row) => row.median !== null);
    const median = allMedians ? pts(rows.map((row, i) => point(i, n, row.median!))) : null;
    const marks = allMedians
      ? []
      : rows.flatMap((row, i) => {
          if (row.median === null) return [];
          const a = -Math.PI / 2 + (2 * Math.PI * i) / n;
          const [x, y] = point(i, n, row.median);
          const dx = 7 * -Math.sin(a);
          const dy = 7 * Math.cos(a);
          return [{ id: row.id, x1: x - dx, y1: y - dy, x2: x + dx, y2: y + dy }];
        });
    return { scored, you: scored.length >= 2 ? pts(scored.map((s) => s.at)) : null, median, marks };
  }, [rows, n]);
  const label = `${title}: your score in each family${rows.some((r) => r.median !== null) ? " against the UK median" : ""}`;
  return (
    <svg viewBox="-58 -14 416 328" className="yu-radar" role="img" aria-label={label} data-brain-radar>
      {RINGS.map((ring) => (
        <polygon key={ring} className="yu-radar-grid" points={pts(rows.map((_, i) => point(i, n, ring)))} />
      ))}
      {rows.map((row, i) => {
        const [x, y] = point(i, n, BRAIN_MAX);
        return <line key={row.id} className="yu-radar-grid" data-off={row.score === null ? "" : undefined} x1={C} y1={C} x2={x} y2={y} />;
      })}
      {shape.median ? <polygon className="yu-radar-median" points={shape.median} data-brain-median-line /> : null}
      {shape.marks.map((m) => (
        <line key={m.id} className="yu-radar-median" x1={m.x1} y1={m.y1} x2={m.x2} y2={m.y2} data-brain-median-mark={m.id} />
      ))}
      {shape.you ? <polygon className="yu-radar-you" points={shape.you} data-brain-shape={shape.scored.length} /> : null}
      {shape.scored.map((s) => (
        <circle key={s.id} className="yu-radar-dot" data-cat={s.id} cx={s.at[0]} cy={s.at[1]} r={5.5} data-brain-dot={s.id} />
      ))}
      {rows.map((row, i) => {
        const [x, y] = point(i, n, 232);
        const anchor = Math.abs(x - C) < 20 ? "middle" : x > C ? "start" : "end";
        return (
          <text key={row.id} className="yu-radar-label" data-off={row.score === null ? "" : undefined} x={x} y={y + 5} textAnchor={anchor} data-brain-label={row.id}>
            <tspan className="yu-radar-diamond" data-cat={row.id}>
              ◆
            </tspan>{" "}
            {short(row.label)}
          </text>
        );
      })}
    </svg>
  );
}
