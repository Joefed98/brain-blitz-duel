/** Every shot of a match on its own clock: this player's above the line, the rival's below. Big dots are pots, small ones misses, a cross a foul. */
import { TICKS_PER_SECOND } from "@/lib/arcade/engine";
import { ROW_INKS } from "./marks.renderer";
import type { CueBallMatch } from "./match";
import { CUE_BALL_LIVE_TUNING } from "./tuning";

const CROSSED = ["scratch", "wrong-ball", "no-ball", "their-ball", "timeout", "weak-break"];

export function Story({ match: { beats, end }, width, height, pad, now }: { match: Pick<CueBallMatch, "beats" | "end">; width: number; height: number; pad: number; now?: number }) {
  const full = Math.max(CUE_BALL_LIVE_TUNING.seconds * TICKS_PER_SECOND, end);
  const x = (tick: number) => pad + (tick / full) * (width - 2 * pad);
  const mid = height / 2;
  return (
    <svg className="rll-story" viewBox={`0 0 ${width} ${height}`} role="img" aria-label="Every shot of the match over time">
      <line x1={pad} x2={x(end)} y1={mid} y2={mid} stroke="var(--jz-live-lost)" strokeWidth={2} strokeLinecap="round" />
      <line x1={x(end)} x2={width - pad} y1={mid} y2={mid} stroke="var(--jz-live-lost)" strokeWidth={1} strokeDasharray="3 5" opacity={0.5} />
      {beats.map(({ tick, mine, what }) => {
        const [cx, cy] = [x(tick), mid + (mine ? -15 : 15)];
        const ink = mine ? "var(--jz-live-you)" : "var(--jz-live-them)";
        if (what === "pot") return <circle key={tick} data-beat="pot" cx={cx} cy={cy} r={6.5} fill={ink} />;
        if (what === "black-won" || what === "black-lost") return <circle key={tick} data-beat="black" cx={cx} cy={cy} r={9} fill={ROW_INKS.black} stroke={ink} strokeWidth={2.5} />;
        if (CROSSED.includes(what)) return <path key={tick} data-beat="foul" d={`M${cx - 4.5} ${cy - 4.5}l9 9m0 -9l-9 9`} fill="none" stroke={ink} strokeWidth={2.6} strokeLinecap="round" />;
        return <circle key={tick} data-beat="miss" cx={cx} cy={cy} r={2.6} fill={ink} opacity={0.7} />;
      })}
      {now === undefined ? null : <line data-playhead="" x1={x(now)} x2={x(now)} y1={1.5} y2={height - 1.5} stroke="var(--jz-white)" strokeWidth={3} strokeLinecap="round" />}
    </svg>
  );
}
