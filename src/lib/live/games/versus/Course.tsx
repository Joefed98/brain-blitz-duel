/** Both scores over the whole match, this player's in cyan and the rival's in orange, with a dot for each moment worth seeing again. */
import { TICKS_PER_SECOND } from "@/lib/arcade/engine";
import type { VersusMatch } from "./spec";

export function Course({ match: { course, moments, end }, seconds, width, height, pad, now }: { match: Pick<VersusMatch<unknown>, "course" | "moments" | "end">; seconds: number; width: number; height: number; pad: number; now?: number }) {
  const full = Math.max(seconds * TICKS_PER_SECOND, end);
  const top = Math.max(1, ...course.flatMap((c) => c.points));
  const x = (tick: number) => pad + (tick / full) * (width - 2 * pad);
  const y = (points: number) => height - 7 - (Math.max(0, points) / top) * (height - 16);
  const path = (seat: 0 | 1) => `${course.map((c, i) => `${i ? `H${x(c.tick).toFixed(1)}V` : `M${x(c.tick).toFixed(1)} `}${y(c.points[seat]).toFixed(1)}`).join("")}H${x(end).toFixed(1)}`;
  const at = (tick: number, seat: 0 | 1) => y(course.filter((c) => c.tick <= tick).at(-1)!.points[seat]);
  return (
    <svg className="rll-story" viewBox={`0 0 ${width} ${height}`} role="img" aria-label="Both scores over the match">
      <line x1={pad} x2={width - pad} y1={height - 4} y2={height - 4} stroke="var(--jz-live-lost)" strokeWidth={1} opacity={0.5} />
      {([1, 0] as const).map((seat) => (
        <path key={seat} d={path(seat)} fill="none" stroke={seat ? "var(--jz-live-them)" : "var(--jz-live-you)"} strokeWidth={2.6} strokeLinejoin="round" strokeLinecap="round" />
      ))}
      {moments.filter((m) => m.stop).map((m, i) => (
        <circle key={`${m.tick}:${i}`} cx={x(m.tick)} cy={at(m.tick, m.mine ? 0 : 1)} r={3.6} fill={m.mine ? "var(--jz-live-you)" : "var(--jz-live-them)"} stroke="var(--jz-live-dark)" strokeWidth={1.2} />
      ))}
      {now === undefined ? null : <line data-playhead="" x1={x(now)} x2={x(now)} y1={1.5} y2={height - 1.5} stroke="var(--jz-white)" strokeWidth={3} strokeLinecap="round" />}
    </svg>
  );
}
