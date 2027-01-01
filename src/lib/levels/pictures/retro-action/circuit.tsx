/**
 * Circuit Duel's lever picture (Joulz, 18 Dec 2026; docs/arcade-standard/circuit.md "Levels"): drawn from the level's own
 * settings (circuitLevels.ts, the table the sim reads): a row of tiles in the level's mix (straights, corners, crosses,
 * out of ten), the pulse's starting speed as the gold run along it, and the sparks you start with (three on every level since circuitRev 3). Colours only through
 * design tokens.
 */
import { CIRCUIT_LEVELS_V3 } from "@/lib/arcade/circuitLevels";
import type { Level } from "@/lib/levels/levels";

export interface CircuitPictureProps {
  level: Level;
  size: "l" | "s";
}

/** The fastest start of any level (Expert's 1.05 tiles a second), for the run's scale. */
const FASTEST = 1_050;

export function CircuitPicture({ level, size }: CircuitPictureProps) {
  const lv = CIRCUIT_LEVELS_V3[level];
  const W = 180;
  const H = size === "l" ? 112 : 80;
  const n = 10;
  const t = (W - 20) / n;
  const y = Math.round(H * 0.3);
  const crosses = Math.round((lv.cross * n) / 100);
  const straights = Math.round((lv.straight * n) / 100);
  const kinds = Array.from({ length: n }, (_, i) => (i < crosses ? "x" : i < crosses + straights ? "s" : "c"));
  // Spread the crosses evenly through the row.
  const order = kinds.map((_, i) => kinds[(i * 7) % n]!);
  const run = Math.round(((W - 20) * lv.speedStart) / FASTEST);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" height="100%" preserveAspectRatio="xMidYMid meet" aria-hidden="true" data-circuit-picture={level} data-crosses={crosses} data-sparks={lv.sparks}>
      {order.map((k, i) => {
        const x = 10 + i * t;
        const cx = x + t / 2;
        const cy = y + t / 2;
        return (
          <g key={i}>
            <rect x={x + 1} y={y + 1} width={t - 2} height={t - 2} rx={2} fill="var(--jz-surface-2)" />
            {k !== "c" ? <rect x={x + 1} y={cy - 1.5} width={t - 2} height={3} fill="var(--jz-text-3)" /> : null}
            {k === "x" ? <rect x={cx - 1.5} y={y + 1} width={3} height={t - 2} fill="var(--jz-text-3)" /> : null}
            {k === "c" ? <path d={`M${x + 1} ${cy} H${cx} V${y + 1}`} fill="none" stroke="var(--jz-text-3)" strokeWidth={3} /> : null}
          </g>
        );
      })}
      <rect x={10} y={y + t + 8} width={W - 20} height={4} rx={2} fill="var(--jz-surface-2)" />
      <rect x={10} y={y + t + 8} width={run} height={4} rx={2} fill="var(--jz-gold)" />
      {Array.from({ length: lv.sparks }, (_, i) => (
        <circle key={i} cx={W / 2 - ((lv.sparks - 1) * 14) / 2 + i * 14} cy={H - 10} r={4.5} fill="var(--jz-gold)" />
      ))}
    </svg>
  );
}

/** The lever in a few words, from the same settings. */
export function circuitWords(level: Level): string {
  const lv = CIRCUIT_LEVELS_V3[level];
  return `${(lv.speedStart / 1000).toFixed(2).replace(/0$/, "")} tiles a second at the start, ${lv.dead} dead square${lv.dead === 1 ? "" : "s"}`;
}
