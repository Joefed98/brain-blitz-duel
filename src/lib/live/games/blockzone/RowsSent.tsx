/** Every row sent in a match, on its own clock: this player's above the line, the rival's below, a square for each row. */
import { TICKS_PER_SECOND } from "@/lib/arcade/engine";
import { BLOCKZONE_TRADE } from "./trade";
import type { TradeMatch } from "./tradeMatch";

/** The most one clear can send: four rows, and one for a streak. */
const MOST = 5;

export function RowsSent({ match: { events, end }, width, height, pad, now }: { match: Pick<TradeMatch, "events" | "end">; width: number; height: number; pad: number; now?: number }) {
  const full = Math.max(BLOCKZONE_TRADE.seconds * TICKS_PER_SECOND, end);
  const x = (tick: number) => pad + (tick / full) * (width - 2 * pad);
  const mid = height / 2;
  const unit = (mid - 5) / MOST;
  const wide = Math.max(4, width * 0.018);
  return (
    <svg className="rll-story" viewBox={`0 0 ${width} ${height}`} role="img" aria-label="The rows each player sent, over time">
      <line x1={pad} x2={x(end)} y1={mid} y2={mid} stroke="var(--jz-live-lost)" strokeWidth={2} strokeLinecap="round" />
      <line x1={x(end)} x2={width - pad} y1={mid} y2={mid} stroke="var(--jz-live-lost)" strokeWidth={1} strokeDasharray="3 5" opacity={0.5} />
      {events.flatMap((e) =>
        Array.from({ length: e.sent }, (_, i) => (
          <rect key={`${e.tick}-${e.mine ? 0 : 1}-${i}`} x={x(e.tick) - wide / 2} y={e.mine ? mid - 2 - (i + 1) * unit : mid + 2 + i * unit} width={wide} height={unit - 1.2} rx={1} fill={e.mine ? "var(--jz-live-you)" : "var(--jz-live-them)"} />
        )),
      )}
      {now === undefined ? null : <line data-playhead="" x1={x(now)} x2={x(now)} y1={1.5} y2={height - 1.5} stroke="var(--jz-white)" strokeWidth={3} strokeLinecap="round" />}
    </svg>
  );
}
