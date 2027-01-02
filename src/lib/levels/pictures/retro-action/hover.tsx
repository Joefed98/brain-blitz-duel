/**
 * Hover's lever picture (D5, 23 Nov 2026; the lever-picture slot of the polish plan's section 6.1, Breaker's picture the
 * worked example): how much room there is to fly. Drawn from the level's own settings, HOVER_SKIM_LEVELS_V18 (the table hoverRev
 * 18's sim reads): a gate with the level's opening and a tunnel with the level's height, each at the flight's scale, what stands
 * in the tunnel, and the saucer coming in off a skip.
 */
import { HOVER_SKIM_LEVELS_V18 } from "@/lib/arcade/retroLevels";
import type { Level } from "@/lib/levels/levels";

/** The props the lever-picture slot passes (declared here: P2's slot is not on this branch yet). */
export interface HoverPictureProps {
  level: Level;
  size: "l" | "s";
}

/** hoverSkimCourse.ts: the flight's height (HK_HIGH px). */
const FLIGHT_H = 930;

export function HoverPicture({ level, size }: HoverPictureProps) {
  const lv = HOVER_SKIM_LEVELS_V18[level];
  const W = 180;
  const H = size === "l" ? 112 : 80;
  const pad = 6;
  // The openings at 2.4× the flight's scale, so a level's step reads at the row's small size too; capped inside the picture.
  const scale = ((H - pad * 2) / FLIGHT_H) * 2.4;
  const mid = H * 0.5;
  const wall = (x: number, w: number, open: number, key: string) => {
    const gap = Math.min(H - pad * 4, open * scale);
    const top = mid - gap / 2;
    const bottom = mid + gap / 2;
    return (
      <g key={key}>
        <rect x={x} y={pad} width={w} height={Math.max(0, top - pad)} rx={2} fill="var(--jz-cyan)" />
        <rect x={x} y={bottom} width={w} height={Math.max(0, H - pad - bottom)} rx={2} fill="var(--jz-cyan)" />
      </g>
    );
  };
  const disc = size === "l" ? 6 : 5;
  const floor = H - pad;
  const tunnel = Math.min(H - pad * 4, lv.tunnel * scale);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" height="100%" preserveAspectRatio="xMidYMid meet" aria-hidden="true" data-hover-picture={level}>
      {wall(76, size === "l" ? 14 : 11, lv.open, "gate")}
      {wall(116, 56, lv.tunnel, "tunnel")}
      {Array.from({ length: lv.blocks }, (_, i) => (
        <rect key={i} x={124 + i * 15} y={mid + tunnel / 2 - 5} width={6} height={5} fill="var(--jz-text)" />
      ))}
      <rect x={6} y={floor - 3} width={54} height={3} rx={1.5} fill="var(--jz-cyan)" />
      <path d={`M 10 ${mid} Q 18 ${mid + 4} 26 ${floor - 4} Q 36 ${mid - 8} 52 ${mid}`} stroke="var(--jz-text)" strokeWidth={1.5} strokeDasharray="2 4" fill="none" strokeLinecap="round" />
      <circle cx={54} cy={mid} r={disc} fill="var(--jz-gold)" />
    </svg>
  );
}

/** The lever in a few words, from the same settings. */
export function hoverWords(level: Level): string {
  const lv = HOVER_SKIM_LEVELS_V18[level];
  const n = HOVER_SKIM_LEVELS_V18.normal;
  const gates = lv.open > n.open ? "Wider gates and tunnels" : lv.open < n.open ? "Narrower gates and tunnels" : "Normal gates and tunnels";
  return `${gates}, ${lv.base > n.base ? "a longer, quicker race" : lv.base < n.base ? "a shorter, slower race" : "normal pace"}`;
}
