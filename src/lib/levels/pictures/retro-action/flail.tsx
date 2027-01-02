/**
 * Flail's lever picture (Dec 2026; docs/arcade-standard/flail.md "Levels"): the ball on its chain and the kinds of ship the
 * level sends, one of each, from the level's own row of FLAIL_THROW_PLAIN (proved equal to the sim's table by flail-throw-check).
 * Colours only through the design tokens.
 */
import type { ReactNode } from "react";

import type { Level } from "@/lib/levels/levels";
import { FLAIL_THROW_NORMAL_PLAIN, FLAIL_THROW_PLAIN } from "@/lib/levels/spaceLevels.data";

const settingsAt = (level: Level) => (level === "normal" ? FLAIL_THROW_NORMAL_PLAIN : FLAIL_THROW_PLAIN[level]);
const INK = "var(--jz-motif-retro)";

export function FlailPicture({ level, size }: { level: Level; size: "l" | "s" }) {
  const s = settingsAt(level);
  const W = 180;
  const H = size === "l" ? 112 : 80;
  const y = H / 2;
  const line = { fill: "var(--jz-well)", stroke: INK, strokeWidth: 1.4 } as const;
  const ships: ReactNode[] = [<path key="drone" d={`M-8 ${7}L0 ${-9}L8 ${7}Z`} {...line} />];
  if (s.armour) ships.push(<g key="armour"><circle r={10} {...line} /><circle r={5.5} fill="none" stroke={INK} strokeWidth={1.4} /></g>);
  if (s.chargers) ships.push(<path key="charger" d="M-4 -9L8 0L-4 9L0 0Z M-10 -5H-6M-10 5H-6" {...line} />);
  if (s.mines) ships.push(<g key="mine"><path d="M0 -12V12M-12 0H12M-8.5 -8.5L8.5 8.5M-8.5 8.5L8.5 -8.5" stroke={INK} strokeWidth={1.4} strokeLinecap="round" /><circle r={7.5} {...line} /><circle r={2.5} fill="var(--jz-cyan)" /></g>);
  const from = 74;
  const gap = Math.min(30, (W - 8 - from) / ships.length);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" height="100%" preserveAspectRatio="xMidYMid meet" aria-hidden="true" data-flail-picture={level}>
      <path d={`M16 ${y + 18}Q30 ${y + 16} 40 ${y - 2}`} fill="none" stroke="var(--jz-text-2)" strokeWidth={2} strokeDasharray="3 2.4" />
      <path d={`M10 ${y + 24}L22 ${y + 18}L12 ${y + 12}Z`} fill="var(--jz-cyan)" />
      <g transform={`translate(45 ${y - 10})`}>
        <path d="M0 -15L4 -8L12 -11L9 -3L16 0L9 3L12 11L4 8L0 15L-4 8L-12 11L-9 3L-16 0L-9 -3L-12 -11L-4 -8Z" fill="var(--jz-gold)" />
        <circle r={6} fill="var(--jz-well)" />
      </g>
      {ships.map((ship, i) => (
        <g key={i} transform={`translate(${from + gap * (i + 0.5)} ${y})`}>{ship}</g>
      ))}
    </svg>
  );
}

/** The lever in a few words: what the level adds to the waves. */
export function flailWords(level: Level): string {
  const s = settingsAt(level);
  return s.chargers ? "Chargers, mines, little help aiming" : s.mines ? "Mines and more armour, quicker" : s.turn ? "Waves that turn, and armour" : "Slow waves, more help aiming";
}
