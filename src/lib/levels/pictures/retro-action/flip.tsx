/**
 * Roofbound's lever picture (flipRev 16, the cave of forty gates, 22 Dec 2026; docs/arcade-standard/flip.md "flipRev 16").
 * Drawn from the level's own settings (GAME_LEVELS.flip, the display copy of flipCave.ts CAVE_LEVELS); Normal is mirrored
 * here, so the Games page never loads the sim. The cave's four walls as four lanes: rows of spikes as long as the level's,
 * the clear walls between them (two on Easy), more changes of wall as the level goes up, and the gold landing's length.
 * Colours through the design tokens only.
 */
import { gameLevelSettings } from "@/lib/levels/gameLevels";
import type { Level } from "@/lib/levels/levels";

/** The props of the lever-picture slot (declared here: P2's slot isn't on main yet). */
export interface FlipPictureProps {
  level: Level;
  size: "l" | "s";
}

interface FlipLook {
  row: number;
  twoClear: number;
  changes: number;
  beds: number;
  crumbling: number;
  gold: number;
}

/** Normal (flipCave.ts CAVE_LEVELS.normal). */
export const FLIP_NORMAL: FlipLook = { row: 12, twoClear: 20, changes: 8, beds: 4, crumbling: 4, gold: 34 };

const settingsAt = (level: Level): FlipLook => (level === "normal" ? null : gameLevelSettings<FlipLook>("flip", level)) ?? FLIP_NORMAL;

export function FlipPicture({ level, size }: FlipPictureProps) {
  const lv = settingsAt(level);
  const W = 180;
  const H = size === "l" ? 112 : 80;
  const lane = (H - 12) / 4;
  // One row for every four changes of wall, on top of three plain gates.
  const rows = 3 + Math.round(lv.changes / 6);
  const step = (W - 60) / rows;
  const long = Math.min(step - 3, lv.row * 0.7);
  const parts = [];
  for (let w = 0; w < 4; w++) parts.push(<rect key={`lane-${w}`} x={4} y={6 + w * lane + 1} width={W - 8} height={lane - 2} rx={3} fill="var(--jz-surface-3)" />);
  let open = 1;
  for (let i = 0; i < rows; i++) {
    open = (open + 1 + (i % 2)) % 4;
    for (let w = 0; w < 4; w++) {
      if (w === open || (lv.twoClear >= 50 && w === (open + 1) % 4)) continue;
      parts.push(<rect key={`row-${i}-${w}`} x={34 + i * step} y={6 + w * lane + 2} width={long} height={lane - 4} rx={2} fill="var(--jz-red)" data-flip-row={i} />);
    }
  }
  const gold = lv.gold * 0.5;
  parts.push(<rect key="gold" x={W - 8 - gold} y={6 + 2 * lane + 2} width={gold} height={lane - 4} rx={2} fill="var(--jz-gold)" data-flip-gold="" />);
  parts.push(<circle key="runner" cx={18} cy={6 + 1.5 * lane} r={lane * 0.32} fill="var(--jz-cyan)" />);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" height="100%" preserveAspectRatio="xMidYMid meet" aria-hidden="true" data-flip-picture={level}>
      {parts}
    </svg>
  );
}

/** The lever in a few words, from the same settings. */
export function flipWords(level: Level): string {
  const lv = settingsAt(level);
  const clear = lv.twoClear >= 50 ? "Two clear walls at each row" : lv.twoClear > 0 ? "One or two clear walls at each row" : "One clear wall at each row";
  return `${clear}, ${lv.changes} quick changes`;
}
