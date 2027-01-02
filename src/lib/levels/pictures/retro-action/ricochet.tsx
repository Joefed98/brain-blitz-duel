/**
 * Moon Climb's lever picture (ricoRev 12, the 90 second race, 2 Jan 2027; the lever-picture slot, src/lib/levels/leverPicture.tsx):
 * the tower to the summit. Drawn from the level's own settings (GAME_LEVELS.ricochet, the display copy of moonRace.ts
 * MOON_TALL_LEVELS); Normal is mirrored here, so the Games page never loads the sim. Two temple walls to the level's own
 * summit line, the blades by their gap, the ice, and a lantern or a pair of them.
 */
import { gameLevelSettings } from "@/lib/levels/gameLevels";
import type { Level } from "@/lib/levels/levels";

/** The picture's props (P2's LeverPictureProps). */
export interface RicochetPictureProps {
  level: Level;
  size: "l" | "s";
}

interface MoonSettings {
  summitM: number;
  bladeGapPx: number;
  ice: number;
  lanterns: number;
}
/** Normal (moonRace.ts MOON_TALL_LEVELS.normal). */
export const RICOCHET_NORMAL: MoonSettings = { summitM: 525, bladeGapPx: 405, ice: 0.33, lanterns: 1 };
/** Every level is drawn against the tallest tower. */
const TALLEST_M = 550;

function settingsAt(level: Level): MoonSettings {
  return (level === "normal" ? null : gameLevelSettings<MoonSettings>("ricochet", level)) ?? RICOCHET_NORMAL;
}

export function RicochetPicture({ level, size }: RicochetPictureProps) {
  const lv = settingsAt(level);
  const W = 180;
  const H = size === "l" ? 112 : 80;
  const pad = 6;
  const wallW = size === "l" ? 12 : 10;
  const blade = size === "l" ? 22 : 18;
  const rows = ((H - pad * 2) * lv.summitM) / TALLEST_M;
  const top = H - pad - rows;
  const blades = Math.round(2100 / lv.bladeGapPx);
  const parts = [];
  for (const [w, x] of [[0, pad], [1, W - pad - wallW]] as const) {
    parts.push(<rect key={`wall-${w}`} x={x} y={top} width={wallW} height={rows} rx={2} fill="var(--jz-surface-3)" />);
    const patch = (rows * lv.ice) / 2;
    for (let k = 0; k < 2; k++) parts.push(<rect key={`ice-${w}-${k}`} x={x} y={top + rows * (0.12 + k * 0.5 + w * 0.08)} width={wallW} height={patch} rx={2} fill="var(--jz-cyan)" opacity={0.55} />);
  }
  // The blades, up one wall and then the other, pointing into the shaft.
  for (let k = 0; k < blades; k++) {
    const x0 = k % 2 === 0 ? W - pad - wallW - blade : pad + wallW;
    parts.push(<rect key={`blade-${k}`} x={x0} y={top + ((k + 0.7) * rows) / (blades + 0.4) - 1.5} width={blade} height={3} rx={1.5} fill="var(--jz-text)" />);
  }
  for (let k = 0; k < lv.lanterns; k++) parts.push(<circle key={`sky-${k}`} cx={W / 2 + (k ? -12 : 12)} cy={top + rows * (0.62 - k * 0.3)} r={size === "l" ? 5 : 4} fill="var(--jz-gold)" />);
  // The summit.
  parts.push(<rect key="summit" x={pad} y={top - 1} width={W - pad * 2} height={2.5} fill="var(--jz-gold)" data-ricochet-summit="" />);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" height="100%" preserveAspectRatio="xMidYMid meet" aria-hidden="true" data-ricochet-picture={level}>
      {parts}
    </svg>
  );
}

/** The lever in a few words, from the same settings. */
export function ricochetWords(level: Level): string {
  const lv = settingsAt(level);
  const say: Record<Level, string> = { easy: "few blades", normal: "blades on both walls", hard: "more blades, more ice", expert: "blades everywhere, more ice" };
  return `${lv.summitM} m, ${say[level]}`;
}
