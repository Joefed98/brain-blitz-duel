/**
 * Stampede's lever picture (stampedeRev 1, 27 Dec 2026; docs/arcade-standard/stampede.md "Levels"): the gates before each of
 * the three walls, and how tall each wall stands. Drawn from the level's own row of STAMPEDE_LEVELS, the table the sim
 * reads. Colours only through the design tokens.
 */
import { STAMPEDE_LEVELS } from "@/lib/arcade/stampedeLevels";
import type { Level } from "@/lib/levels/levels";

export function StampedePicture({ level, size }: { level: Level; size: "l" | "s" }) {
  const L = STAMPEDE_LEVELS[level];
  const W = 180;
  const H = size === "l" ? 112 : 80;
  const base = H - 10;
  const third = (W - 12) / 3;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" height="100%" aria-hidden="true">
      <rect x={6} y={base} width={W - 12} height={2} fill="var(--jz-text-3)" />
      {L.gates.map((gates, i) => {
        const x = 6 + i * third;
        const tall = 14 + (L.wall[i]! / 55) * (H - 34);
        const step = (third - 16) / gates;
        return (
          <g key={i}>
            {Array.from({ length: gates }, (_, k) => (
              <g key={k}>
                <rect x={x + 2 + k * step} y={base - 12} width={step / 2 - 0.5} height={12} fill="var(--jz-cyan)" />
                <rect x={x + 2 + k * step + step / 2} y={base - 12} width={step / 2 - 1} height={12} fill="var(--jz-text-3)" />
              </g>
            ))}
            <rect x={x + third - 12} y={base - tall} width={9} height={tall} rx={1} fill="var(--jz-gold)" />
          </g>
        );
      })}
    </svg>
  );
}

export function stampedeWords(level: Level): string {
  const L = STAMPEDE_LEVELS[level];
  const help = L.help === 2 ? "you see what each split makes" : L.near ? `${L.near} in 100 have a trap right behind` : "you see how many go each way";
  return `${L.gates.reduce((a, g) => a + g, 0)} gates, ${help}`;
}
