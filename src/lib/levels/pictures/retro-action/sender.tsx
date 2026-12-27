/**
 * Return to Sender's lever picture (27 Dec 2026; docs/arcade-standard/sender.md "Levels"): the well with a missile swinging round
 * it under the level's biggest wave, drawn from its own settings (senderLevels.ts, the table the sim reads): a hull for each
 * ship, ringed where only its own missile can hurt it, the hold as the arc round the well, and the leaving line where the level
 * shows one. Colours only through design tokens.
 */
import { SENDER_LEVELS } from "@/lib/arcade/senderLevels";
import type { Level } from "@/lib/levels/levels";

export interface SenderPictureProps {
  level: Level;
  size: "l" | "s";
}

/** The longest hold of any level (Easy's), for the arc's scale. */
const LONGEST = SENDER_LEVELS.easy.hold;

export function SenderPicture({ level, size }: SenderPictureProps) {
  const lv = SENDER_LEVELS[level];
  const wave = lv.waves[lv.waves.length - 2]!;
  const W = 180;
  const H = size === "l" ? 112 : 80;
  const cx = 78;
  const cy = H * 0.64;
  const r = size === "l" ? 27 : 20;
  const turn = Math.min(0.999, lv.hold / LONGEST) * 2 * Math.PI;
  const at = (a: number, d: number): [number, number] => [cx + Math.sin(a) * d, cy - Math.cos(a) * d];
  const [ex, ey] = at(turn, r);
  const [mx, my] = at(1.15, r * 0.68);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" height="100%" preserveAspectRatio="xMidYMid meet" aria-hidden="true" data-sender-picture={level} data-ships={wave.length} data-hold={lv.hold}>
      {wave.map((kind, i) => {
        const x = (W * (2 * i + 1)) / (2 * wave.length);
        const w = kind === "gun" ? 20 : 27;
        return (
          <g key={i}>
            <path d={`M${x - w / 2} 12L${x - w / 3} 6H${x + w / 3}L${x + w / 2} 12L${x + w / 4} 17H${x - w / 4}Z`} fill="var(--jz-text-2)" />
            {lv.other[kind] === 0 ? <path d={`M${x - w / 2 - 3} 12L${x - w / 3 - 2} 3H${x + w / 3 + 2}L${x + w / 2 + 3} 12L${x + w / 4 + 2} 20H${x - w / 4 - 2}Z`} fill="none" stroke="var(--jz-gold)" strokeWidth={1.4} /> : null}
          </g>
        );
      })}
      <circle cx={cx} cy={cy} r={r} fill="var(--jz-surface-2)" />
      <path d={`M${cx} ${cy - r}A${r} ${r} 0 ${turn > Math.PI ? 1 : 0} 1 ${ex} ${ey}`} fill="none" stroke="var(--jz-gold)" strokeWidth={2.6} strokeLinecap="round" />
      <circle cx={cx} cy={cy} r={3.4} fill="var(--jz-gold)" />
      {lv.line ? <path d={`M${mx} ${my}L${mx + 40} ${my - 52}`} stroke="var(--jz-cyan)" strokeWidth={1.6} strokeDasharray="3 4" strokeLinecap="round" /> : null}
      <circle cx={mx} cy={my} r={4.4} fill="var(--jz-cyan)" />
    </svg>
  );
}

/** The lever in a few words, from the same settings. */
export function senderWords(level: Level): string {
  const lv = SENDER_LEVELS[level];
  const ships = lv.waves.reduce((n, w) => n + w.length, 0);
  const armour = lv.other.gun === 0 ? "every ship armoured" : lv.other.twin === 0 ? "big ships armoured" : lv.line ? "aim line" : "no aim line";
  return `${ships} ships, ${armour}, ${(lv.hold / 60).toFixed(1)} s hold`;
}
