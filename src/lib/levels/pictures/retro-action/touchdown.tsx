/**
 * Touchdown's lever picture (Dec 2026; docs/arcade-standard/touchdown.md "Levels"): the pad each level lands on. Drawn
 * from the level's own row of TOUCHDOWN_LEVELS_PLAIN (proved equal to the sim's table by touchdown-check): the pad's
 * width to scale across the 390 px world, raised on a ledge (Hard) or on a rail between two spires (Expert), and one
 * cyan streak a step of wind. Colours only through the design tokens.
 */
import { TOUCHDOWN_LEVELS_PLAIN, TOUCHDOWN_NORMAL_PLAIN } from "@/lib/levels/touchdownLevels.data";
import type { Level } from "@/lib/levels/levels";

export interface TouchdownPictureProps {
  level: Level;
  size: "l" | "s";
}

const settingsAt = (level: Level) => (level === "normal" ? TOUCHDOWN_NORMAL_PLAIN : TOUCHDOWN_LEVELS_PLAIN[level]);

export function TouchdownPicture({ level, size }: TouchdownPictureProps) {
  const s = settingsAt(level);
  const W = 180;
  const H = size === "l" ? 112 : 80;
  const k = W / 390;
  const padW = (s.deckPx || s.padCols * 12) * k;
  const floor = H - 8;
  const padY = s.terrain === 0 ? floor - 4 : s.terrain === 1 ? floor - H * 0.22 : floor - H * 0.36;
  const x0 = (W - padW) / 2;
  const parts = [<rect key="ground" x={0} y={floor} width={W} height={8} fill="var(--jz-well)" stroke="var(--jz-motif-retro)" strokeWidth={1} />];
  if (s.terrain === 1) parts.push(<rect key="ledge" x={x0 - 6} y={padY} width={padW + 30} height={floor - padY} fill="var(--jz-well)" stroke="var(--jz-motif-retro)" strokeWidth={1} />);
  if (s.terrain === 2) {
    parts.push(<rect key="s1" x={W * 0.18} y={H * 0.3} width={6} height={floor - H * 0.3} fill="var(--jz-well)" stroke="var(--jz-motif-retro)" strokeWidth={1} />);
    parts.push(<rect key="s2" x={W * 0.79} y={H * 0.33} width={6} height={floor - H * 0.33} fill="var(--jz-well)" stroke="var(--jz-motif-retro)" strokeWidth={1} />);
    parts.push(<line key="rail" x1={W * 0.18 + 6} y1={padY + 4} x2={W * 0.79} y2={padY + 4} stroke="var(--jz-text-3)" strokeWidth={1} strokeDasharray="3 2" />);
  }
  parts.push(<rect key="pad" x={x0} y={padY - 3} width={padW} height={3} fill="var(--jz-gold)" />);
  const streaks = Math.round(s.windMax / 300);
  for (let i = 0; i < streaks; i++) parts.push(<line key={`w${i}`} x1={14 + i * 22} y1={12 + (i % 2) * 8} x2={28 + i * 22} y2={12 + (i % 2) * 8} stroke="var(--jz-cyan)" strokeWidth={1.4} strokeLinecap="round" />);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" height="100%" preserveAspectRatio="xMidYMid meet" aria-hidden="true" data-touchdown-picture={level} data-pads={s.pads}>
      {parts}
    </svg>
  );
}

/** The lever in a few words: the pads, the pad's width and the wind. */
export function touchdownWords(level: Level): string {
  const s = settingsAt(level);
  const wind = s.windMax === 0 ? "no wind" : s.gustMin > 0 ? "wind and gusts" : "light wind";
  return `${s.pads} pads, ${Math.round(((s.deckPx || s.padCols * 12) * 100) / 390)}% wide, ${wind}`;
}
