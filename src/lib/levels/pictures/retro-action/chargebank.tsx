/**
 * Charge & Bank's lever picture (Joulz, 18 Dec 2026; bankRev 4's figures from 1 Jan 2027; docs/arcade-standard/chargebank.md
 * "Levels"), drawn from the level's own settings (chargebankLevels.ts, the table the sim reads): the beat at its quickest
 * over three seconds, each beat as wide as the room round it, and over them the bolts' meeting with the catch's own width,
 * to a larger scale. Colours only through design tokens.
 */
import { CB4_LEVELS } from "@/lib/arcade/chargebankLevels";
import type { Level } from "@/lib/levels/levels";

export interface ChargebankPictureProps {
  level: Level;
  size: "l" | "s";
}

/** The beats' stretch of time, and the catch's (ms). */
const BEATS = 2_600;
const CATCH = 420;

export function ChargebankPicture({ level, size }: ChargebankPictureProps) {
  const lv = CB4_LEVELS[level];
  const W = 180;
  const H = size === "l" ? 112 : 80;
  const x0 = 12;
  const span = W - 24;
  const beat = lv.beat[1];
  const room = (beat * lv.share[1]) / 1000;
  const px = (ms: number) => (span * ms) / BEATS;
  const mid = x0 + span / 2;
  const half = (span * lv.catchMs) / CATCH;
  const y = Math.round(H * 0.34);
  const foot = H - 20;
  const beats = Array.from({ length: Math.floor((BEATS - room) / beat) }, (_, i) => room + i * beat);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" height="100%" preserveAspectRatio="xMidYMid meet" aria-hidden="true" data-chargebank-picture={level} data-beat={beat} data-catch={lv.catchMs}>
      <rect x={x0} y={y - 1} width={span} height={2} fill="var(--jz-surface-2)" />
      <rect x={mid - half} y={y - 9} width={half * 2} height={18} rx={4} fill="var(--jz-gold)" opacity={0.75} />
      {[-1, 1].map((side) => (
        <g key={side}>
          <rect x={side < 0 ? x0 : mid + half + 5} y={y - 2.5} width={span / 2 - half - 5} height={5} rx={2.5} fill="var(--jz-red)" />
          <circle cx={mid + side * (half + 8)} cy={y} r={6} fill="var(--jz-red)" />
        </g>
      ))}
      <rect x={x0} y={foot - 5} width={span} height={10} rx={5} fill="var(--jz-surface-2)" />
      {beats.map((t) => (
        <g key={t}>
          <rect x={x0 + px(t - room)} y={foot - 5} width={px(room * 2)} height={10} rx={5} fill="var(--jz-gold)" opacity={0.35} />
          <rect x={x0 + px(t) - 1.5} y={foot - 8} width={3} height={16} rx={1.5} fill="var(--jz-gold)" />
        </g>
      ))}
    </svg>
  );
}

/** The lever in a few words, from the same settings. */
export function chargebankWords(level: Level): string {
  const lv = CB4_LEVELS[level];
  return `a beat of ${(lv.beat[0] / 1000).toFixed(2)} s down to ${(lv.beat[1] / 1000).toFixed(2)} s, ${lv.warnings[0]} or more warnings`;
}
