/**
 * Past Lives' lever picture (27 Dec 2026; docs/arcade-standard/pastlives.md "Levels"): the deck with one ghost on it, drawn from
 * the level's own settings (pastlivesLevels.ts, the table the sim reads): a bar for each wall, a dot for every ten ticks a ghost
 * shows of its next steps, a turn-back arrow where ghosts run back, and a cell for each life along the foot. Colours only
 * through design tokens.
 */
import { PAST_LEVELS_V3 } from "@/lib/arcade/pastlivesLevels";
import type { Level } from "@/lib/levels/levels";

export interface PastLivesPictureProps {
  level: Level;
  size: "l" | "s";
}

const WALLS = [[22, 0.62, 34, 5], [118, 0.2, 5, 0.34], [138, 0.72, 30, 5], [62, 0.16, 5, 0.26]] as const;

export function PastLivesPicture({ level, size }: PastLivesPictureProps) {
  const lv = PAST_LEVELS_V3[level];
  const W = 180;
  const H = size === "l" ? 112 : 80;
  const floor = H - 16;
  const dots = Math.round(lv.look / 10);
  const lives = lv.lives.length;
  const y = floor * 0.52;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" height="100%" preserveAspectRatio="xMidYMid meet" aria-hidden="true" data-pastlives-picture={level} data-lives={lives} data-look={lv.look} data-back={lv.back}>
      <rect x={6} y={4} width={W - 12} height={floor - 6} rx={4} fill="var(--jz-surface-2)" />
      {WALLS.slice(0, lv.walls).map(([x, at, w, h], i) => (
        <rect key={i} x={x} y={4 + at * (floor - 12)} width={w} height={h < 1 ? h * floor : h} rx={2} fill="var(--jz-text-2)" />
      ))}
      <path d={`M34 ${y + 14}C52 ${y - 22} 66 ${y + 12} 84 ${y}`} fill="none" stroke="var(--jz-cyan)" strokeWidth={2.4} strokeLinecap="round" opacity={0.7} />
      <circle cx={84} cy={y} r={5} fill="var(--jz-cyan)" />
      {Array.from({ length: dots }, (_, i) => (
        <circle key={i} cx={96 + i * 9} cy={y - 2 - i * 1.6} r={1.8} fill="var(--jz-cyan)" />
      ))}
      {lv.back ? <path d={`M98 ${y - 5}H112A6 6 0 0 1 112 ${y + 7}H100M104 ${y + 3}L99.6 ${y + 7}L104 ${y + 11}`} fill="none" stroke="var(--jz-gold)" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" /> : null}
      {Array.from({ length: lives }, (_, i) => (
        <circle key={i} cx={W / 2 + (i - (lives - 1) / 2) * 12} cy={H - 7} r={3.2} fill="var(--jz-gold)" />
      ))}
    </svg>
  );
}

/** The lever in a few words, from the same settings. */
export function pastLivesWords(level: Level): string {
  const lv = PAST_LEVELS_V3[level];
  const ghosts = lv.back ? "ghosts run back" : lv.look >= 60 ? "long trails ahead" : lv.look > 0 ? "short trails ahead" : "trails only as they cross";
  return `${lv.lives.length} lives, ${lv.walls} walls, ${ghosts}`;
}
