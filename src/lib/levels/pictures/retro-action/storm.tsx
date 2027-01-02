/**
 * The Storm's lever picture (Joulz, 18 Dec 2026; docs/arcade-standard/storm.md "Levels"): the arena's six column lanes
 * as a lane pattern strikes at the storm's height, drawn from the level's own settings (stormLevels.ts, the table the
 * sim reads): the lanes lit gold and the safe one or two outlined, the warning's length as the fuse filling along the
 * top, and the hits you can take in each of the three storms as bolts under it. Colours only through design tokens.
 */
import { STORM_LEVELS, STORM_THREE_V4 } from "@/lib/arcade/stormLevels";
import type { Level } from "@/lib/levels/levels";

export interface StormPictureProps {
  level: Level;
  size: "l" | "s";
}

/** A storm's full strength: one safe lane at a time from the level's `oneAt`. */
const FULL = 1000;
/** The longest warning of any level (Easy's at STORM 1), for the fuse's scale. */
const LONGEST_WARN = 84;

export function StormPicture({ level, size }: StormPictureProps) {
  const lv = STORM_LEVELS[level];
  const { hits, oneAt } = STORM_THREE_V4[level];
  const W = 180;
  const H = size === "l" ? 112 : 80;
  const top = 12;
  const bottom = H - 16;
  const laneW = (W - 12) / 6;
  const safe = oneAt <= FULL ? [3] : [2, 3];
  const fuse = Math.round(((W - 12) * lv.lanesWarn[1]) / LONGEST_WARN);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" height="100%" preserveAspectRatio="xMidYMid meet" aria-hidden="true" data-storm-picture={level} data-hits={hits} data-safe={safe.length}>
      <rect x={6} y={top} width={W - 12} height={bottom - top} rx={3} fill="var(--jz-surface-2)" />
      {Array.from({ length: 6 }, (_, i) =>
        safe.includes(i) ? (
          <rect key={i} x={6 + i * laneW + 1.5} y={top + 1.5} width={laneW - 3} height={bottom - top - 3} rx={2} fill="none" stroke="var(--jz-cyan)" strokeWidth={1.5} />
        ) : (
          <rect key={i} x={6 + i * laneW + 1} y={top + 1} width={laneW - 2} height={bottom - top - 2} rx={2} fill="var(--jz-gold)" opacity={0.55} />
        ),
      )}
      <rect x={6} y={4} width={W - 12} height={3} rx={1.5} fill="var(--jz-surface-2)" />
      <rect x={6} y={4} width={fuse} height={3} rx={1.5} fill="var(--jz-gold)" />
      {Array.from({ length: hits }, (_, i) => {
        const x = W / 2 - ((hits - 1) * 12) / 2 + i * 12;
        const y = H - 13;
        return <polygon key={i} points={`${x + 1},${y} ${x - 3},${y + 6} ${x},${y + 6} ${x - 2},${y + 11} ${x + 4},${y + 4} ${x + 1},${y + 4} ${x + 3},${y}`} fill="var(--jz-gold)" />;
      })}
    </svg>
  );
}

/** The lever in a few words, from the same settings. */
export function stormWords(level: Level): string {
  const { hits } = STORM_THREE_V4[level];
  return `${hits} hit${hits === 1 ? "" : "s"} a storm, ${(STORM_LEVELS[level].lanesWarn[1] / 60).toFixed(1)} s warnings`;
}
