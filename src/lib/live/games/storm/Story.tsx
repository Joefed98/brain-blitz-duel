/**
 * The whole match on its own clock: each player's three storms as bars (this player's above, the rival's below), filled for as long as
 * they lasted, with the gold they took, the hits, and the lightning that crossed between them.
 */
import { STORM_RUN_TICKS, STORM_THREE_TICKS } from "@/lib/arcade/storm";
import type { StormMatch } from "./match";

const INK = { you: "var(--jz-live-you)", them: "var(--jz-live-them)", lost: "var(--jz-live-lost)", gold: "var(--jz-gold)", white: "var(--jz-white)" };

export function Story({ match: { marks, states }, width, height, pad, now, inks = [INK.you, INK.them] }: { match: Pick<StormMatch, "marks" | "states">; width: number; height: number; pad: number; now?: number; inks?: readonly [string, string] }) {
  const x = (tick: number) => pad + (tick / STORM_RUN_TICKS) * (width - 2 * pad);
  const mid = height / 2;
  const bar = Math.min(12, height / 7);
  const off = Math.min(height / 2 - bar * 2.2, height * 0.24);
  const last = states[states.length - 1]!.seats;
  return (
    <svg className="rll-story" viewBox={`0 0 ${width} ${height}`} role="img" aria-label="The three storms, and what each player sent">
      {[0, 1].map((seat) => {
        const mine = seat === 0;
        const y = mid + (mine ? -off : off);
        const ink = inks[seat]!;
        return (
          <g key={seat}>
            {[0, 1, 2].map((storm) => {
              const [from, to] = [x(storm * STORM_THREE_TICKS) + 1.5, x((storm + 1) * STORM_THREE_TICKS) - 1.5];
              const lived = last[seat]!.run.lived?.[storm] ?? 0;
              return (
                <g key={storm}>
                  <rect x={from} y={y - bar / 2} width={to - from} height={bar} rx={3} fill={INK.lost} opacity={0.22} />
                  <rect x={from} y={y - bar / 2} width={((to - from) * lived) / STORM_THREE_TICKS} height={bar} rx={3} fill={ink} opacity={0.5} />
                </g>
              );
            })}
            {marks.filter((m) => m.mine === mine).map((m, i) => {
              if (m.kind === "gold") return <circle key={i} cx={x(m.tick)} cy={y} r={bar * 0.24} fill={INK.gold} />;
              // What lands is drawn from the middle, where the other's side begins.
              if (m.kind === "landed") return <line key={i} x1={x(m.tick)} x2={x(m.tick)} y1={mid} y2={y + (mine ? 1 : -1) * (bar / 2 + 2)} stroke={inks[1 - seat]} strokeWidth={1.5 + m.n} strokeLinecap="round" />;
              if (m.kind !== "hit" && m.kind !== "struck") return null;
              const r = bar * 0.42;
              return <path key={i} d={`M${x(m.tick) - r} ${y - r}l${2 * r} ${2 * r}m0 ${-2 * r}l${-2 * r} ${2 * r}`} stroke={m.kind === "hit" ? INK.white : inks[1 - seat]} strokeWidth={2.4} strokeLinecap="round" fill="none" />;
            })}
          </g>
        );
      })}
      {now === undefined ? null : <line data-playhead="" x1={x(now)} x2={x(now)} y1={1.5} y2={height - 1.5} stroke={INK.white} strokeWidth={3} strokeLinecap="round" />}
    </svg>
  );
}
