/**
 * Hit Me's lever picture (27 Dec 2026; docs/arcade-standard/hitme.md "Levels"): the four lanes with a share of the level's
 * ships coming down them, drawn from its own settings (hitmeLevels.ts, the table the sim reads): one, two or three bars for the
 * hits each takes, a ring for a shield, a dotted path for one that changes lane, and the cards you can see. Tokens only.
 */
import { HITME_LEVELS_V3 } from "@/lib/arcade/hitmeLevels";
import type { Level } from "@/lib/levels/levels";

export interface HitmePictureProps {
  level: Level;
  size: "l" | "s";
}

export function HitmePicture({ level, size }: HitmePictureProps) {
  const lv = HITME_LEVELS_V3[level];
  const W = 180;
  const H = size === "l" ? 112 : 80;
  const n = Math.round(lv.ships / 4);
  const two = Math.round((n * lv.two) / 100);
  const three = Math.round((n * lv.three) / 100);
  const shields = Math.round((n * lv.shield) / 100);
  const swings = Math.round((n * lv.swing) / 100);
  const foot = H - 22;
  const lane = W / 4;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" height="100%" preserveAspectRatio="xMidYMid meet" aria-hidden="true" data-hitme-picture={level} data-ships={lv.ships}>
      <rect x={0} y={0} width={W} height={H} rx={4} fill="var(--jz-surface-2)" />
      {[1, 2, 3].map((l) => (
        <line key={l} x1={l * lane} x2={l * lane} y1={3} y2={foot} stroke="var(--jz-cyan)" strokeWidth={1} opacity={0.35} />
      ))}
      {Array.from({ length: n }, (_, i) => {
        const x = ((i * 5) % 4) * lane + lane / 2;
        const y = 9 + (i * (foot - 18)) / n;
        const hp = i < three ? 3 : i < three + two ? 2 : 1;
        const swing = i >= n - swings;
        const to = x + (x < W / 2 ? lane : -lane);
        return (
          <g key={i}>
            {swing ? <path d={`M${x} ${y}L${to} ${y + 13}`} stroke="var(--jz-white)" strokeWidth={1.4} strokeDasharray="1.5 3" strokeLinecap="round" /> : null}
            <path d={`M${x - 5 - hp * 1.5} ${y - 3}H${x + 5 + hp * 1.5}L${x} ${y + 4 + hp}z`} fill="var(--jz-red)" opacity={0.45 + hp * 0.18} />
            {i % 3 === 1 && i / 3 < shields ? <circle cx={x} cy={y} r={11} fill="none" stroke="var(--jz-gold)" strokeWidth={1.8} /> : null}
          </g>
        );
      })}
      {Array.from({ length: 1 + lv.ahead }, (_, i) => (
        <rect key={i} x={W / 2 - 7 + i * 17} y={foot + 3 + (i ? 3 : 0)} width={i ? 10 : 13} height={i ? 13 : 17} rx={2} fill="var(--jz-white)" opacity={i ? 0.65 : 1} />
      ))}
    </svg>
  );
}

/** The lever in a few words, from the same settings. */
export function hitmeWords(level: Level): string {
  const lv = HITME_LEVELS_V3[level];
  return `${lv.ships} ships${lv.shield ? ", gold shields" : ""}${lv.swing ? ", lane changers" : ""}`;
}
