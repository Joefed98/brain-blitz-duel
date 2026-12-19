/**
 * Charge & Bank's lever picture (Joulz, 18 Dec 2026; docs/arcade-standard/chargebank.md "Levels"): one warning at the
 * start of the run, drawn from the level's own settings (chargebankLevels.ts, the table the sim reads): the three red
 * lights spaced by the level's light interval, then the gold clutch window before the surge, and under them the CHARGE
 * meter's leak over a second. Colours only through design tokens.
 */
import { CB_LEVELS } from "@/lib/arcade/chargebankLevels";
import type { Level } from "@/lib/levels/levels";

export interface ChargebankPictureProps {
  level: Level;
  size: "l" | "s";
}

/** The slowest light interval and clutch window of any level (Easy's at the start), for the scale. */
const SPAN = 3 * 60 + 26;

export function ChargebankPicture({ level, size }: ChargebankPictureProps) {
  const lv = CB_LEVELS[level];
  const W = 180;
  const H = size === "l" ? 112 : 80;
  const x0 = 12;
  const span = W - 24;
  const px = (ticks: number) => x0 + (span * ticks) / SPAN;
  const y = Math.round(H * 0.36);
  const lights = [lv.pip0, lv.pip0 * 2, lv.pip0 * 3];
  const surge = lv.pip0 * 3 + lv.hold0;
  const leak = Math.round(((W - 24) * lv.leak0 * 60) / 1200);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" height="100%" preserveAspectRatio="xMidYMid meet" aria-hidden="true" data-chargebank-picture={level} data-pip={lv.pip0} data-hold={lv.hold0}>
      <rect x={x0} y={y - 1} width={span} height={2} fill="var(--jz-surface-2)" />
      <rect x={px(lights[2]!)} y={y - 7} width={Math.max(3, px(surge) - px(lights[2]!))} height={14} rx={3} fill="var(--jz-gold)" opacity={0.75} />
      {lights.map((t, i) => (
        <circle key={i} cx={px(t)} cy={y} r={6} fill="var(--jz-red)" />
      ))}
      <rect x={px(surge) - 1.5} y={y - 12} width={3} height={24} rx={1.5} fill="var(--jz-text)" />
      <rect x={x0} y={H - 22} width={span} height={10} rx={5} fill="var(--jz-surface-2)" />
      <rect x={x0} y={H - 22} width={Math.max(6, span - leak)} height={10} rx={5} fill="var(--jz-gold)" />
    </svg>
  );
}

/** The lever in a few words, from the same settings. */
export function chargebankWords(level: Level): string {
  const lv = CB_LEVELS[level];
  return `lights every ${(lv.pip0 / 60).toFixed(1)} s, clutch window ${Math.round((lv.hold0 * 1000) / 60)} ms`;
}
