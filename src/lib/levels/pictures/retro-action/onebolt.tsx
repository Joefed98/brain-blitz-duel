/**
 * One Bolt's lever picture (27 Dec 2026; docs/arcade-standard/onebolt.md "Levels"): the level's last hall in small, drawn from
 * its own settings (oneboltLevels.ts, the table the sim reads): the robots on one line, a ring round each dome (half of it
 * heavy where it is steel, an arrow where the steel turns) and the posts. Colours only through design tokens.
 */
import { ONEBOLT3_LEVELS } from "@/lib/arcade/oneboltLevels";
import type { Level } from "@/lib/levels/levels";

export interface OneboltPictureProps {
  level: Level;
  size: "l" | "s";
}

export function OneboltPicture({ level, size }: OneboltPictureProps) {
  const lv = ONEBOLT3_LEVELS[level];
  const n = lv.halls[lv.halls.length - 1]!;
  const W = 180;
  const H = size === "l" ? 112 : 80;
  const at = Array.from({ length: n }, (_, i) => [16 + (i * (W - 32)) / (n - 1), H / 2 + Math.sin(i * 1.9) * (H / 2 - 18)] as const);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" height="100%" preserveAspectRatio="xMidYMid meet" aria-hidden="true" data-onebolt-picture={level} data-robots={n} data-domes={lv.domes}>
      <rect x={1.5} y={1.5} width={W - 3} height={H - 3} rx={4} fill="var(--jz-surface-2)" stroke="var(--jz-cyan)" strokeWidth={1.5} opacity={0.9} />
      <polyline points={at.map((p) => p.map((v) => v.toFixed(1)).join(",")).join(" ")} fill="none" stroke="var(--jz-gold)" strokeWidth={2} strokeLinejoin="round" />
      {Array.from({ length: lv.posts }, (_, i) => (
        <circle key={`p${i}`} cx={30 + i * 38} cy={i % 2 ? 11 : H - 11} r={4} fill="none" stroke="var(--jz-bronze)" strokeWidth={2.5} />
      ))}
      {at.map(([x, y], i) => {
        const dome = i % Math.max(1, Math.floor(n / lv.domes)) === 1 && Math.floor(i / Math.max(1, Math.floor(n / lv.domes))) < lv.domes;
        return (
          <g key={i}>
            <circle cx={x} cy={y} r={3.6} fill="var(--jz-cyan)" />
            {dome ? <circle cx={x} cy={y} r={7.5} fill="none" stroke="var(--jz-white)" strokeWidth={1.3} /> : null}
            {dome && lv.steel ? <path d={`M${x} ${y - 7.5}A7.5 7.5 0 0 1 ${x} ${y + 7.5}`} fill="none" stroke="var(--jz-bronze)" strokeWidth={3.4} /> : null}
          </g>
        );
      })}
    </svg>
  );
}

/** The lever in a few words, from the same settings. */
export function oneboltWords(level: Level): string {
  const lv = ONEBOLT3_LEVELS[level];
  const n = lv.halls.reduce((a, b) => a + b, 0);
  return `${n} robots, ${lv.halls.length} halls${lv.steel ? (lv.steelTurn ? ", turning steel" : ", half-steel domes") : ""}`;
}
