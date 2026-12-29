/**
 * Iron Wall's lever picture (bastionRev 8, 22 Dec 2026; docs/arcade-standard/bastion.md "bastionRev 8"): River Valley's
 * roads winding in to the wall and the level's last wave on them, from the level's own settings (GAME_LEVELS.bastion,
 * the display copy of the sim's VALLEY_LEVELS that bastion-valley-check mirrors); the heavies are drawn bigger. Normal's
 * are mirrored here so the Games page never loads the sim. Colours only through design tokens.
 */
import { gameLevelSettings } from "@/lib/levels/gameLevels";
import type { Level } from "@/lib/levels/levels";

/** The lever picture slot's props (P2's LeverPictureProps, declared here until that slot is on main). */
export interface BastionPictureProps {
  level: Level;
  size: "l" | "s";
}

interface BastionLevelView {
  roads: number;
  tanks: number;
  lastWave: number;
  heavies: number;
}

/** bastionRev 8's Normal (bastionValley.ts VALLEY_LEVELS.normal). */
const NORMAL: BastionLevelView = { roads: 3, tanks: 21, lastWave: 6, heavies: 2 };
/** The roads in the order the levels bring them in, as points across (0–1) and down (0 the horizon, 1 the wall). */
const ROADS: readonly (readonly (readonly [number, number])[])[] = [
  [[0.36, 0], [0.42, 0.22], [0.42, 0.42], [0.62, 0.62], [0.55, 1]],
  [[0.12, 0], [0.24, 0.25], [0.2, 0.5], [0.3, 0.72], [0.28, 1]],
  [[0.42, 0.1], [0.72, 0.24], [0.76, 0.44], [0.7, 0.7], [0.72, 1]],
  [[0.95, 0.05], [0.9, 0.3], [0.64, 0.5], [0.44, 0.72], [0.42, 1]],
];

/** The level's settings, Normal's when the registry has none. */
export function bastionLevelView(level: Level): BastionLevelView {
  if (level === "normal") return NORMAL;
  const s = gameLevelSettings<Partial<BastionLevelView>>("bastion", level);
  return { roads: s?.roads ?? NORMAL.roads, tanks: s?.tanks ?? NORMAL.tanks, lastWave: s?.lastWave ?? NORMAL.lastWave, heavies: s?.heavies ?? NORMAL.heavies };
}

export function BastionPicture({ level, size }: BastionPictureProps) {
  const lv = bastionLevelView(level);
  const W = 180;
  const H = size === "l" ? 112 : 80;
  const top = 10;
  const bottom = H - 6;
  const roads = ROADS.slice(0, lv.roads);
  const point = ([x, t]: readonly [number, number]) => ({ x: 10 + (W - 20) * x, y: top + (bottom - top) * t });
  /** A place `t` of the way down a road. */
  const along = (road: readonly (readonly [number, number])[], t: number) => {
    const i = Math.max(1, road.findIndex((p) => p[1] >= t));
    const [a, b] = [road[i - 1]!, road[i]!];
    return point([a[0] + ((b[0] - a[0]) * (t - a[1])) / (b[1] - a[1]), t]);
  };
  const heavies = Math.min(lv.heavies, 2);
  const tanks = Array.from({ length: lv.lastWave }, (_, i) => {
    const road = i % roads.length;
    const t = 0.9 - (Math.floor(i / roads.length) * 0.62) / Math.ceil(lv.lastWave / roads.length) - 0.06 * road;
    return { ...along(roads[road]!, t), s: 0.4 + 0.6 * t, heavy: i < heavies };
  });
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" height="100%" preserveAspectRatio="xMidYMid meet" aria-hidden="true" data-bastion-picture={level} data-roads={lv.roads} data-tanks={lv.lastWave}>
      {roads.map((road, i) => (
        <polyline key={i} points={road.map((p) => `${point(p).x},${point(p).y}`).join(" ")} fill="none" stroke="var(--jz-surface-2)" strokeWidth={13} strokeLinejoin="round" />
      ))}
      {tanks.map((tank, i) => {
        const w = (tank.heavy ? 24 : 17) * tank.s;
        const h = (tank.heavy ? 13 : 9) * tank.s;
        return <rect key={i} x={tank.x - w / 2} y={tank.y - h} width={w} height={h} rx={1.5} fill={tank.heavy ? "var(--jz-red)" : "var(--jz-gold)"} />;
      })}
      <rect x={10} y={bottom} width={W - 20} height={3} fill="var(--jz-text-2)" />
    </svg>
  );
}

/** The lever in a few words, from the same settings. */
export function bastionWords(level: Level): string {
  const lv = bastionLevelView(level);
  return `${lv.tanks} tanks on ${lv.roads} roads`;
}
