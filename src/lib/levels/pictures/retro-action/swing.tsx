/**
 * Grappler's lever picture (swingRev 24, the race through the forest, 2 Jan 2027; before it the chase of swingRev 21 to 23): how far apart
 * the vines hang, how tight the gate is, and where the pterodactyl takes off and how fast it flies, drawn from the level's own settings
 * (the sim's table, src/lib/arcade/grapplerLevels.ts, through the registry).
 */
import { GR_LEVELS, type GrLevelSettings } from "@/lib/arcade/grapplerLevels";
import { gameLevelSettings } from "@/lib/levels/gameLevels";
import type { Level } from "@/lib/levels/levels";

/** The slot's props (P2's LeverPictureProps, declared here until the slot lands on main). */
export interface SwingPictureProps {
  level: Level;
  size: "l" | "s";
}
export const swingLeverAt = (level: Level): GrLevelSettings => gameLevelSettings<GrLevelSettings>("swing", level) ?? GR_LEVELS.normal;

export function SwingPicture({ level, size }: SwingPictureProps) {
  const c = swingLeverAt(level);
  const W = 180, H = size === "l" ? 112 : 80, pad = 8, top = pad + 2, ground = H - pad - 6, tall = ground - top;
  // The gap between the vines, drawn a little wider than it grows so the eye sees it.
  const span = 22 + (c.gap - 92) * 0.7, count = Math.floor((W - pad * 2 - 6) / span) + 1;
  const rope = tall * 0.34, hero = { x: pad + 4 + span * 2, y: top + rope };
  const gateX = pad + 4 + span * 4.5, open = (c.gate[0] - 80) * (tall / 90), mid = top + tall * 0.5;
  const birdX = pad + (W - pad * 2) * (c.birdFrom / 100), birdY = top + tall * 0.8, arrow = 10 + (c.bird - 1370) * 0.11;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" height="100%" preserveAspectRatio="xMidYMid meet" aria-hidden="true" data-swing-picture={level}>
      <rect x={pad} y={top - 3} width={W - pad * 2} height={3} rx={1.5} fill="var(--jz-win)" opacity={0.7} />
      <rect x={birdX} y={top} width={W - pad - birdX} height={tall} fill="var(--jz-red)" opacity={0.14} />
      {Array.from({ length: count }, (_, i) => (
        <g key={i}>
          <line x1={pad + 4 + i * span} y1={top} x2={pad + 4 + i * span} y2={top + (i === 2 ? rope : rope * 0.5)} stroke="var(--jz-win)" strokeWidth={1.5} opacity={0.85} />
          <circle cx={pad + 4 + i * span} cy={top + 1} r={2.5} fill="var(--jz-gold)" />
        </g>
      ))}
      <g data-swing-gate={Math.round(open)}>
        <rect x={gateX - 3} y={top} width={6} height={mid - open / 2 - top} rx={2} fill="var(--jz-text-3)" />
        <rect x={gateX - 3} y={mid + open / 2} width={6} height={ground - mid - open / 2} rx={2} fill="var(--jz-text-3)" />
      </g>
      <circle cx={hero.x} cy={hero.y} r={5} fill="var(--jz-gold)" />
      <g data-swing-pterodactyl={c.birdFrom}>
        <path d={`M ${birdX - 9} ${birdY - 4} L ${birdX} ${birdY + 2} L ${birdX + 9} ${birdY - 4} L ${birdX} ${birdY - 1} Z`} fill="var(--jz-red)" />
        <line x1={birdX + 11} y1={birdY} x2={birdX + 11 + arrow} y2={birdY} stroke="var(--jz-red)" strokeWidth={2} />
        <path d={`M ${birdX + 11 + arrow} ${birdY - 3} L ${birdX + 15 + arrow} ${birdY} L ${birdX + 11 + arrow} ${birdY + 3} Z`} fill="var(--jz-red)" />
      </g>
      <rect x={pad} y={ground} width={W - pad * 2} height={3} rx={1.5} fill="var(--jz-text-3)" opacity={0.5} />
    </svg>
  );
}

/** The lever in a few words, from the same settings. */
export function swingWords(level: Level): string {
  const c = swingLeverAt(level), n = GR_LEVELS.normal;
  const gaps = c.gap < n.gap ? "Shorter gaps" : c.gap === n.gap ? "Steady gaps" : c.gap > GR_LEVELS.hard.gap ? "The longest gaps" : "Longer gaps";
  const gates = c.gate[0] > n.gate[0] ? "wider gates" : c.gate[0] === n.gate[0] ? "fair gates" : c.gate[0] < GR_LEVELS.hard.gate[0] ? "the tightest gates" : "tighter gates";
  return `${gaps}, ${gates}, a pterodactyl ${c.birdFrom} % in`;
}
