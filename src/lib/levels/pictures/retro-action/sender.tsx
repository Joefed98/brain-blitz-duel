/**
 * Return to Sender's lever picture (senderRev 3, 1 Jan 2027; docs/arcade-standard/sender.md "Levels"): the well holding a volley under the
 * level's biggest wave, drawn from its own settings (senderVolleyLevels.ts, the table the sim reads): a hull for each ship with its drift
 * under it, plates where the level has steel, the hold as the arc round the well, and the front missile's line as long as the level
 * draws it, gold where the level says so. Colours only through design tokens.
 */
import { VOLLEY_LEVELS, volleyShips } from "@/lib/arcade/senderVolleyLevels";
import type { Level } from "@/lib/levels/levels";

export interface SenderPictureProps {
  level: Level;
  size: "l" | "s";
}

/** The longest hold of any level (Easy's), for the arc's scale. */
const LONGEST = VOLLEY_LEVELS.easy.hold;

export function SenderPicture({ level, size }: SenderPictureProps) {
  const lv = VOLLEY_LEVELS[level];
  const wave = Math.max(...lv.waves);
  const W = 180;
  const H = size === "l" ? 112 : 80;
  const cx = 78;
  const cy = H * 0.66;
  const r = size === "l" ? 27 : 20;
  const turn = Math.min(0.999, lv.hold / LONGEST) * 2 * Math.PI;
  const at = (a: number, d: number): [number, number] => [cx + Math.sin(a) * d, cy - Math.cos(a) * d];
  const [ex, ey] = at(turn, r);
  const [mx, my] = at(1.15, r * 0.8);
  const waiting = [at(3.4, r * 0.55), at(4.9, r * 0.4)];
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" height="100%" preserveAspectRatio="xMidYMid meet" aria-hidden="true" data-sender-picture={level} data-ships={wave} data-hold={lv.hold}>
      {Array.from({ length: wave }, (_, i) => {
        const x = (W * (2 * i + 1)) / (2 * wave);
        const steel = lv.armour && i % 2 === 1;
        const w = steel ? 27 : 20;
        const drift = lv.sway * 0.24;
        return (
          <g key={i}>
            <path d={`M${x - w / 2} 12L${x - w / 3} 6H${x + w / 3}L${x + w / 2} 12L${x + w / 4} 17H${x - w / 4}Z`} fill="var(--jz-text-2)" />
            {steel ? <path d={`M${x - w / 2 - 1} 16Q${x} 25 ${x + w / 2 + 1} 16`} fill="none" stroke="var(--jz-text)" strokeWidth={2} strokeLinecap="round" /> : null}
            <path d={`M${x - drift} 26H${x + drift}`} stroke="var(--jz-text-2)" strokeWidth={1.6} strokeLinecap="round" opacity={0.6} />
          </g>
        );
      })}
      <circle cx={cx} cy={cy} r={r} fill="var(--jz-surface-2)" />
      <path d={`M${cx} ${cy - r}A${r} ${r} 0 ${turn > Math.PI ? 1 : 0} 1 ${ex} ${ey}`} fill="none" stroke="var(--jz-gold)" strokeWidth={2.6} strokeLinecap="round" />
      <circle cx={cx} cy={cy} r={3.4} fill="var(--jz-cyan)" />
      {waiting.map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r={3} fill="var(--jz-text-2)" />
      ))}
      <path d={`M${mx} ${my}L${mx + lv.line * 0.3} ${my - lv.line * 0.38}`} stroke={lv.gold ? "var(--jz-gold)" : "var(--jz-cyan)"} strokeWidth={2} strokeLinecap="round" />
      <circle cx={mx} cy={my} r={4.4} fill="var(--jz-cyan)" />
    </svg>
  );
}

/** The lever in a few words, from the same settings. */
export function senderWords(level: Level): string {
  const lv = VOLLEY_LEVELS[level];
  return `${volleyShips(lv)} ships, ${lv.armour ? "some in steel" : "no steel"}, ${lv.gold ? "line turns gold" : "you judge the line"}`;
}
