/**
 * Touchdown's lever picture (Dec 2026; docs/arcade-standard/touchdown.md "Levels"): the pad each level lands on. Drawn
 * from the level's own row of TOUCHDOWN2_LEVELS_PLAIN (proved equal to the sim's table by touchdown2-check): the pad's
 * width to scale across the 390 px world, on open ground (Easy), a hill (Normal), between two rock stacks (Hard) or on a
 * tower (Expert), and one cyan streak a step of wind. Colours only through the design tokens.
 */
import { TOUCHDOWN2_LEVELS_PLAIN, TOUCHDOWN2_NORMAL_PLAIN } from "@/lib/levels/touchdownLevels.data";
import type { Level } from "@/lib/levels/levels";

export interface TouchdownPictureProps {
  level: Level;
  size: "l" | "s";
}

const settingsAt = (level: Level) => (level === "normal" ? TOUCHDOWN2_NORMAL_PLAIN : TOUCHDOWN2_LEVELS_PLAIN[level]);

export function TouchdownPicture({ level, size }: TouchdownPictureProps) {
  const s = settingsAt(level);
  const W = 180;
  const H = size === "l" ? 112 : 80;
  const k = W / 390;
  const padW = s.padCols * 12 * k;
  const floor = H - 8;
  const padY = s.terrain === 4 ? floor - H * 0.18 : s.terrain === 6 ? floor - H * 0.36 : floor - 4;
  const x0 = (W - padW) / 2;
  const parts = [<rect key="ground" x={0} y={floor} width={W} height={8} fill="var(--jz-well)" stroke="var(--jz-motif-retro)" strokeWidth={1} />];
  const rock = (key: string, x: number, y: number, w: number) => <rect key={key} x={x} y={y} width={w} height={floor - y} fill="var(--jz-well)" stroke="var(--jz-motif-retro)" strokeWidth={1} />;
  if (s.terrain === 4) parts.push(rock("hill", x0 - 10, padY, padW + 20));
  if (s.terrain === 5) parts.push(rock("s1", x0 - 26, H * 0.45, 11), rock("s2", x0 + padW + 17, H * 0.5, 11));
  if (s.terrain === 6) parts.push(rock("tower", x0, padY, padW), rock("s1", W * 0.12, H * 0.42, 11));
  parts.push(<rect key="pad" x={x0} y={padY - 3} width={padW} height={3} fill="var(--jz-gold)" />);
  const streaks = Math.round(s.windMax / 300);
  for (let i = 0; i < streaks; i++) parts.push(<line key={`w${i}`} x1={14 + i * 22} y1={12 + (i % 2) * 8} x2={28 + i * 22} y2={12 + (i % 2) * 8} stroke="var(--jz-cyan)" strokeWidth={1.4} strokeLinecap="round" />);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" height="100%" preserveAspectRatio="xMidYMid meet" aria-hidden="true" data-touchdown-picture={level} data-pads={s.pads}>
      {parts}
    </svg>
  );
}

/** The lever in a few words: the pad's width, the wind and the fuel a pad puts back. */
export function touchdownWords(level: Level): string {
  const s = settingsAt(level);
  const wind = s.windMax === 0 ? "no wind" : s.gustMin > 0 ? "strong gusts" : s.windMax > 600 ? "wind" : "light wind";
  return `${Math.round((s.padCols * 12 * 100) / 390)}% wide pads, ${wind}, ${s.refillPct}% fuel back`;
}
