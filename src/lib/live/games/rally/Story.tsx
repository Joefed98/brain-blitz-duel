/** Every point of a match on its own clock: this player's above the line, the rival's below, each with the score it made. */
import { TICKS_PER_SECOND } from "@/lib/arcade/engine";
import type { RallyMatch } from "./match";
import { RALLY_LIVE_TUNING } from "./tuning";

const NEAR = 21;

export function Story({ match: { points, end }, width, height, pad, now, label = "Every point of the match over time" }: { match: Pick<RallyMatch, "points" | "end">; width: number; height: number; pad: number; now?: number; label?: string }) {
  const full = Math.max(RALLY_LIVE_TUNING.seconds * TICKS_PER_SECOND, end);
  const x = (tick: number) => pad + (tick / full) * (width - 2 * pad);
  const mid = height / 2;
  // Points close together step up and down, where there is room for it.
  const highs: boolean[] = [];
  points.forEach((p, i) => {
    const last = points[i - 1];
    highs.push(height > 90 && !!last && last.mine === p.mine && x(p.tick) - x(last.tick) < NEAR && !highs[i - 1]);
  });
  return (
    <svg className="rll-story" viewBox={`0 0 ${width} ${height}`} role="img" aria-label={label}>
      <line x1={pad} x2={x(end)} y1={mid} y2={mid} stroke="var(--jz-live-lost)" strokeWidth={2} strokeLinecap="round" />
      <line x1={x(end)} x2={width - pad} y1={mid} y2={mid} stroke="var(--jz-live-lost)" strokeWidth={1} strokeDasharray="3 5" opacity={0.5} />
      {points.map((p, i) => {
        const at = mid + (p.mine ? -1 : 1) * (highs[i] ? 44 : Math.min(24, mid - 10));
        const ink = p.mine ? "var(--jz-live-you)" : "var(--jz-live-them)";
        return (
          <g key={p.tick}>
            <line x1={x(p.tick)} x2={x(p.tick)} y1={mid} y2={at + (p.mine ? 8 : -8)} stroke={ink} strokeWidth={2} />
            <circle cx={x(p.tick)} cy={at} r={9.5} fill={ink} />
            <text x={x(p.tick)} y={at + 4} fontSize={11} fontWeight={900} textAnchor="middle" fill="var(--jz-live-dark)">{p.score[p.mine ? 0 : 1]}</text>
          </g>
        );
      })}
      {now === undefined ? null : <line data-playhead="" x1={x(now)} x2={x(now)} y1={1.5} y2={height - 1.5} stroke="var(--jz-white)" strokeWidth={3} strokeLinecap="round" />}
    </svg>
  );
}
