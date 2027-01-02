/** Every stone of a match on its own clock: this player's above the line, the rival's below, with the points each end came to. */
import { USUAL_TICKS, type CurlMatch } from "./match";

export function Story({ match: { throws, points, end }, width, height, pad, now }: { match: Pick<CurlMatch, "throws" | "points" | "end">; width: number; height: number; pad: number; now?: number }) {
  const full = Math.max(USUAL_TICKS, end);
  const x = (tick: number) => pad + (tick / full) * (width - 2 * pad);
  const mid = height / 2;
  const ink = (mine: boolean) => (mine ? "var(--jz-live-you)" : "var(--jz-live-them)");
  return (
    <svg className="rll-story" viewBox={`0 0 ${width} ${height}`} role="img" aria-label="Every stone of the match over time">
      <line x1={pad} x2={x(end)} y1={mid} y2={mid} stroke="var(--jz-live-lost)" strokeWidth={2} strokeLinecap="round" />
      <line x1={x(end)} x2={width - pad} y1={mid} y2={mid} stroke="var(--jz-live-lost)" strokeWidth={1} strokeDasharray="3 5" opacity={0.5} />
      {throws.filter((t) => t.what !== "first").map((t) => (
        <circle key={`${t.from}`} cx={x(t.to)} cy={mid + (t.mine ? -14 : 14)} r={3.4} fill={t.lost ? "none" : ink(t.mine)} stroke={ink(t.mine)} strokeWidth={t.lost ? 1.4 : 0} opacity={0.75} />
      ))}
      {points.map((p) => {
        const at = mid + (p.mine ? -1 : 1) * Math.min(34, mid - 10);
        return (
          <g key={p.tick}>
            <line x1={x(p.tick)} x2={x(p.tick)} y1={mid} y2={at + (p.mine ? 8 : -8)} stroke={ink(p.mine)} strokeWidth={2} />
            <circle cx={x(p.tick)} cy={at} r={9.5} fill={ink(p.mine)} />
            <text x={x(p.tick)} y={at + 4} fontSize={11} fontWeight={900} textAnchor="middle" fill="var(--jz-live-dark)">{p.n}</text>
          </g>
        );
      })}
      {now === undefined ? null : <line data-playhead="" x1={x(now)} x2={x(now)} y1={1.5} y2={height - 1.5} stroke="var(--jz-white)" strokeWidth={3} strokeLinecap="round" />}
    </svg>
  );
}
