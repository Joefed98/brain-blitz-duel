/**
 * Hover's lever picture (D5, 23 Nov 2026; the lever-picture slot of the polish plan's section 6.1, Breaker's picture the
 * worked example): the height of the barriers' openings. Drawn from the level's own settings, HOVER_RACE_LEVELS (the table
 * hoverRev 16's sim reads): two barriers whose openings are the level's in the 671 px flight, an arrow for the motion they
 * ask for, and the saucer ringed once a shield it starts with.
 */
import { HOVER_RACE_LEVELS } from "@/lib/arcade/retroLevels";
import type { Level } from "@/lib/levels/levels";

/** The props the lever-picture slot passes (declared here: P2's slot is not on this branch yet). */
export interface HoverPictureProps {
  level: Level;
  size: "l" | "s";
}

/** hoverRace.ts: the flight's height (HR_FLOOR 671 px). */
const FLIGHT_H = 671;

export function HoverPicture({ level, size }: HoverPictureProps) {
  const lv = HOVER_RACE_LEVELS[level];
  const W = 180;
  const H = size === "l" ? 112 : 80;
  const pad = 6;
  const scale = (H - pad * 2) / FLIGHT_H;
  // The opening at 1.6× the flight's scale, so a level's step reads at the row's small size too; capped inside the column.
  const gap = Math.min(H - pad * 4, lv.gap * scale * 1.6);
  const colW = size === "l" ? 16 : 12;
  const xs = [W * 0.48, W * 0.8];
  const centres = [H * 0.44, H * 0.56];
  const disc = size === "l" ? 6 : 5;
  const discX = W * 0.2;
  const discY = H * 0.5;
  const bars = xs.map((x, i) => {
    const c = centres[i]!;
    const top = c - gap / 2;
    const bottom = c + gap / 2;
    const d = i === 0 ? -1 : 1;
    return (
      <g key={i}>
        <rect x={x - colW / 2} y={pad} width={colW} height={Math.max(0, top - pad)} rx={2} fill="var(--jz-cyan)" />
        <rect x={x - colW / 2} y={bottom} width={colW} height={Math.max(0, H - pad - bottom)} rx={2} fill="var(--jz-cyan)" />
        <path d={`M ${x - 4} ${c - d * 2.5} l 4 ${d * 5} l 4 ${-d * 5}`} stroke="var(--jz-text)" strokeWidth={1.5} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      </g>
    );
  });
  const rings = Array.from({ length: lv.shields }, (_, k) => (
    <circle key={k} cx={discX} cy={discY} r={disc + 3 + k * 3} fill="none" stroke="var(--jz-cyan)" strokeWidth={1.25} opacity={1 - k * 0.25} />
  ));
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" height="100%" preserveAspectRatio="xMidYMid meet" aria-hidden="true" data-hover-picture={level}>
      {bars}
      {rings}
      <circle cx={discX} cy={discY} r={disc} fill="var(--jz-gold)" />
    </svg>
  );
}

/** The lever in a few words, from the same settings. */
export function hoverWords(level: Level): string {
  const lv = HOVER_RACE_LEVELS[level];
  const base = HOVER_RACE_LEVELS.normal.gap;
  const gaps = lv.gap > base ? "Wider openings" : lv.gap < base ? "Narrower openings" : "Normal openings";
  return `${gaps}, ${lv.shields === 0 ? "no shield" : lv.shields === 1 ? "one shield" : `${lv.shields} shields`}`;
}
