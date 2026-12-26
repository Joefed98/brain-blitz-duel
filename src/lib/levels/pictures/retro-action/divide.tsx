/**
 * The Divide's lever picture (Joulz, 19 Dec 2026; docs/arcade-standard/divide.md "Levels"): a little field from the
 * level's own settings (divideLevels.ts, the table the sim reads): your land filled gold up to the level's target, the
 * open ground dark, and the sparks as orange dots (loops ringed by their route, bouncers with a bounce line, the edge
 * patrol as a dot on your land's edge). Colours only through design tokens.
 */
import { DIVIDE_LEVELS_V2 } from "@/lib/arcade/divideLevels";
import type { Level } from "@/lib/levels/levels";

export interface DividePictureProps {
  level: Level;
  size: "l" | "s";
}

export function DividePicture({ level, size }: DividePictureProps) {
  const lv = DIVIDE_LEVELS_V2[level];
  const W = 180;
  const H = size === "l" ? 112 : 80;
  const x0 = 8;
  const y0 = 6;
  const w = W - 16;
  const h = H - 12;
  const landH = Math.round((h * lv.target) / 100);
  const sparks = lv.loops + lv.bouncers;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" height="100%" preserveAspectRatio="xMidYMid meet" aria-hidden="true" data-divide-picture={level} data-sparks={sparks} data-target={lv.target}>
      <rect x={x0} y={y0} width={w} height={h} rx={3} fill="var(--jz-surface-2)" />
      <rect x={x0} y={y0 + h - landH} width={w} height={landH} rx={3} fill="var(--jz-gold)" opacity={0.6} />
      <rect x={x0} y={y0} width={w} height={h} rx={3} fill="none" stroke="var(--jz-gold)" strokeWidth={2} />
      {Array.from({ length: lv.loops }, (_, i) => {
        const cx = x0 + w * (0.28 + i * 0.42);
        const cy = y0 + (h - landH) * 0.5;
        return (
          <g key={`l${i}`}>
            <rect x={cx - 14} y={cy - 7} width={28} height={14} rx={2} fill="none" stroke="var(--jz-bronze)" strokeWidth={1} opacity={0.7} />
            <circle cx={cx + 14} cy={cy - 7} r={3.5} fill="var(--jz-bronze)" />
          </g>
        );
      })}
      {Array.from({ length: lv.bouncers }, (_, i) => {
        const cx = x0 + w * (0.2 + i * 0.3);
        const cy = y0 + (h - landH) * (0.3 + (i % 2) * 0.4);
        return (
          <g key={`b${i}`}>
            <path d={`M${cx - 10} ${cy + 6}L${cx} ${cy}L${cx + 8} ${cy + 5}`} fill="none" stroke="var(--jz-bronze)" strokeWidth={1} opacity={0.7} />
            <circle cx={cx} cy={cy} r={3.5} fill="var(--jz-bronze)" />
          </g>
        );
      })}
      {lv.patrolSpeed > 0 ? <circle cx={x0 + w - 4} cy={y0 + h - landH + 4} r={3.5} fill="var(--jz-red)" /> : null}
    </svg>
  );
}

/** The lever in a few words, from the same settings. */
export function divideWords(level: Level): string {
  const lv = DIVIDE_LEVELS_V2[level];
  const sparks = lv.loops + lv.bouncers;
  return `${sparks} spark${sparks === 1 ? "" : "s"}, ${lv.target}% target${lv.patrolSpeed ? ", edge patrol" : ""}`;
}
