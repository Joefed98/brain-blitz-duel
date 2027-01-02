/**
 * High Rise's lever picture (skylineRev 16, 1 Jan 2027; docs/arcade-standard/skyline.md "skylineRev 16"): the levers are the
 * first roof's width and how soon and how hard the wind blows. Drawn from the level's own settings (GAME_LEVELS.skyline, the
 * display copy of the sim's THROW_RULES): a short tower with one floor hung over its edge, the next floor on the crane's
 * cable over the other side, and the wind as streaks, more and longer the harder it gets. Normal is mirrored here so the
 * Games page never loads the sim (skyline-throw-check). Colours through the design tokens only.
 */
import { gameLevelSettings } from "@/lib/levels/gameLevels";
import type { Level } from "@/lib/levels/levels";

/** The props of the lever-picture slot (declared here: P2's slot isn't on main yet). */
export interface SkylinePictureProps {
  level: Level;
  size: "l" | "s";
}

interface SkylineLook {
  roof: number;
  holdMost: number;
  gustFrom: number;
  gustHigh: number;
}
/** skylineRev 16's Normal (skylineThrow.ts throwLevelShown). */
export const SKYLINE_PICTURE_NORMAL: SkylineLook = { roof: 200, holdMost: 234, gustFrom: 11, gustHigh: 80 };
const WORLD_W = 390;

/** The level's settings that show (Normal's when the table has none). */
const settingsAt = (level: Level): SkylineLook => gameLevelSettings<SkylineLook>("skyline", level) ?? SKYLINE_PICTURE_NORMAL;

export function SkylinePicture({ level, size }: SkylinePictureProps) {
  const lv = settingsAt(level);
  const W = 180;
  const H = size === "l" ? 112 : 80;
  const pad = 8;
  const span = W - pad * 2;
  const px = span / WORLD_W;
  const roofW = lv.roof * px;
  const floorW = 150 * px;
  const h = size === "l" ? 12 : 9;
  const ground = H - 6;
  const left = pad + (span - roofW) / 2;
  const y = (n: number) => ground - (n + 1) * (h + 1);
  // The wind: a streak for every 25 of its push high up, each as long as it.
  const streaks = Math.round(lv.gustHigh / 25);
  const over = 16;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" height="100%" preserveAspectRatio="xMidYMid meet" aria-hidden="true" data-skyline-picture={level}>
      <rect x={pad} y={ground} width={span} height={2} fill="var(--jz-text-3)" />
      {[0, 1].map((n) => (
        <rect key={n} x={left} y={y(n)} width={roofW} height={h} rx={1} fill={`var(${n % 2 ? "--jz-cyan" : "--jz-navy"})`} stroke="var(--jz-line)" strokeWidth={1} />
      ))}
      <rect x={left} y={y(2)} width={roofW - floorW + over} height={h} fill="none" stroke="var(--jz-text-3)" strokeWidth={1} />
      <rect x={left + roofW - floorW + over} y={y(2)} width={floorW} height={h} rx={1} fill="var(--jz-navy)" stroke="var(--jz-line)" strokeWidth={1} />
      <path d={`M ${W / 2 - 20} 2 L ${left - over + floorW / 2} ${y(3) - 8}`} stroke="var(--jz-text-3)" strokeWidth={1} />
      <rect data-skyline-next="" x={left - over} y={y(3) - 8} width={floorW} height={h} rx={1} fill="var(--jz-gold)" />
      <g data-skyline-wind={streaks} stroke="var(--jz-text-2)" strokeWidth={1.5} strokeLinecap="round">
        {Array.from({ length: streaks }, (_, n) => (
          <line key={n} x1={W - pad - lv.gustHigh / 4 - (n % 2) * 6} x2={W - pad - (n % 2) * 6} y1={8 + n * (size === "l" ? 8 : 6)} y2={8 + n * (size === "l" ? 8 : 6)} />
        ))}
      </g>
    </svg>
  );
}

/** The lever in a few words, from the same settings. */
export function skylineWords(level: Level): string {
  const lv = settingsAt(level);
  const wind = `wind from floor ${lv.gustFrom}`;
  if (level === "normal") return `${lv.roof} px roof, ${wind}`;
  return lv.roof > SKYLINE_PICTURE_NORMAL.roof ? `${lv.roof} px roof, ${wind}` : `less time to balance, ${wind}`;
}
