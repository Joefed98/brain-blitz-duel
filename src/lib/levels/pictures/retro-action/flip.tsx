/**
 * Roofbound's lever picture (flipRev 19, 1 Jan 2027; docs/arcade-standard/flip.md "flipRev 19").
 * Drawn from the level's own settings (GAME_LEVELS.flip, the sprint's FR_LEVELS); Normal is mirrored here. The cave seen as it is
 * run, down the tunnel: its six surfaces, the ones a row shuts at the level, rows closer together as the level goes up, and the
 * way out at the end. Colours through the design tokens only.
 */
import { FR_LEVELS, type FrTune } from "@/lib/arcade/flipRaceLevels";
import { gameLevelSettings } from "@/lib/levels/gameLevels";
import type { Level } from "@/lib/levels/levels";

/** The props of the lever-picture slot (declared here: P2's slot isn't on main yet). */
export interface FlipPictureProps {
  level: Level;
  size: "l" | "s";
}

/** Normal: the sprint's own table. */
export const FLIP_NORMAL: FrTune = FR_LEVELS.normal;

const settingsAt = (level: Level): FrTune => (level === "normal" ? null : gameLevelSettings<FrTune>("flip", level)) ?? FLIP_NORMAL;
/** The tunnel's corners, from the floor on the left round to the floor on the right (surface i lies between corner i and i + 1). */
const CORNERS = [[0, 1], [-0.95, 0.62], [-0.95, -0.62], [0, -1], [0.95, -0.62], [0.95, 0.62]] as const;
/** Which surfaces each row shuts first: never the same one left open twice running. */
const SHUT = [[1, 4, 3, 0], [2, 5, 0, 3], [0, 3, 4, 1]] as const;

export function FlipPicture({ level, size }: FlipPictureProps) {
  const lv = settingsAt(level);
  const W = 180;
  const H = size === "l" ? 112 : 80;
  const at = (i: number, r: number) => `${(W / 2 + CORNERS[i % 6]![0] * r * H * 0.78).toFixed(1)} ${(H / 2 + CORNERS[i % 6]![1] * r * H * 0.48).toFixed(1)}`;
  const face = (i: number, far: number, near: number) => `M${at(i, far)}L${at(i + 1, far)}L${at(i + 1, near)}L${at(i, near)}Z`;
  const parts = [];
  for (let i = 0; i < 6; i++) parts.push(<path key={`face-${i}`} d={face(i, 0.14, 1)} fill={i % 2 ? "var(--jz-surface-3)" : "var(--jz-surface-2)"} stroke="var(--jz-bg)" strokeWidth={1} />);
  // The rows: nearer one another as the level's gap shrinks.
  let r = 0.9;
  for (let row = 0; row < 3; row++) {
    for (const i of SHUT[row]!.slice(0, lv.shut)) parts.push(<path key={`row-${row}-${i}`} d={face(i, r * 0.86, r)} fill="var(--jz-red)" data-flip-row={row} />);
    r *= 1 - 0.0036 * lv.gap;
  }
  parts.push(<path key="out" d={`M${[0, 1, 2, 3, 4, 5].map((i) => at(i, 0.14)).join("L")}Z`} fill="var(--jz-cyan)" />);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" height="100%" preserveAspectRatio="xMidYMid meet" aria-hidden="true" data-flip-picture={level}>
      {parts}
    </svg>
  );
}

const SURFACES = ["", "One surface", "Two surfaces", "Three surfaces", "Four surfaces"] as const;
/** The lever in a few words, from the same settings. */
export function flipWords(level: Level): string {
  const lv = settingsAt(level);
  return `${SURFACES[lv.shut]} of six shut at a row, ${lv.length.toLocaleString("en-GB")} m of cave`;
}
