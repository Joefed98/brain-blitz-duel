/**
 * The Divide's lever picture (divideRev 3, 1 Jan 2027; docs/arcade-standard/divide.md "Levels"): a little board from the
 * level's own settings (divide3Levels.ts, the table the sim reads): your land along the bottom, a loop of wire, the solid
 * blocks, the red sparks that bounce and the violet ones that hunt. Colours only through design tokens.
 */
import { DIVIDE_LEVELS_V3 } from "@/lib/arcade/divide3Levels";
import type { Level } from "@/lib/levels/levels";

export interface DividePictureProps {
  level: Level;
  size: "l" | "s";
}

/** Where the blocks and the sparks stand, as shares of the open board (a level shows the first of them it deals). */
const BLOCKS: readonly (readonly [number, number, number, number])[] = [[0.2, 0.22, 20, 8], [0.72, 0.5, 10, 14], [0.47, 0.1, 16, 8], [0.06, 0.62, 10, 10], [0.9, 0.12, 10, 10]];
const RED: readonly (readonly [number, number])[] = [[0.1, 0.34], [0.62, 0.22], [0.86, 0.72], [0.36, 0.56], [0.8, 0.14], [0.04, 0.1]];
const VIOLET: readonly (readonly [number, number])[] = [[0.6, 0.66], [0.3, 0.1], [0.94, 0.44], [0.44, 0.36]];

export function DividePicture({ level, size }: DividePictureProps) {
  const lv = DIVIDE_LEVELS_V3[level];
  const W = 180;
  const H = size === "l" ? 112 : 80;
  const x0 = 8;
  const y0 = 6;
  const w = W - 16;
  const h = H - 12;
  const land = Math.round(h * 0.22);
  const open = h - land;
  const at = (fx: number, fy: number): [number, number] => [x0 + 6 + (w - 12) * fx, y0 + 5 + (open - 10) * fy];
  const spark = (p: readonly [number, number], i: number, colour: string) => {
    const [x, y] = at(p[0], p[1]);
    const side = i % 2 ? -1 : 1;
    return (
      <g key={`${colour}${i}`}>
        <path d={`M${x} ${y}l${side * 9} ${i % 3 === 0 ? 6 : -6}`} stroke={colour} strokeWidth={1} opacity={0.6} />
        <circle cx={x} cy={y} r={3.2} fill={colour} />
      </g>
    );
  };
  const wire = `M${x0 + w * 0.5} ${y0 + open}V${y0 + open * 0.42}H${x0 + w * 0.7}`;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" height="100%" preserveAspectRatio="xMidYMid meet" aria-hidden="true" data-divide-picture={level} data-sparks={lv.bouncers + lv.hunters} data-blocks={lv.blocks} data-target={lv.target}>
      <rect x={x0} y={y0} width={w} height={h} rx={3} fill="var(--jz-surface-2)" />
      <rect x={x0} y={y0 + open} width={w} height={land} rx={3} fill="var(--jz-cyan)" opacity={0.4} />
      <rect x={x0} y={y0} width={w} height={h} rx={3} fill="none" stroke="var(--jz-cyan)" strokeWidth={2} />
      {BLOCKS.slice(0, lv.blocks).map(([fx, fy, bw, bh]) => {
        const [x, y] = at(fx, fy);
        return <rect key={`${fx}`} x={x - bw / 2} y={y - bh / 2} width={bw} height={bh} rx={1.5} fill="var(--jz-surface-3)" stroke="var(--jz-silver)" strokeWidth={1} />;
      })}
      <path d={wire} fill="none" stroke="var(--jz-cyan)" strokeWidth={2} strokeLinejoin="round" />
      {RED.slice(0, lv.bouncers).map((p, i) => spark(p, i, "var(--jz-red)"))}
      {VIOLET.slice(0, lv.hunters).map((p, i) => spark(p, i, "var(--jz-card-acc-violet)"))}
    </svg>
  );
}

/** The lever in a few words, from the same settings. */
export function divideWords(level: Level): string {
  const lv = DIVIDE_LEVELS_V3[level];
  return `${lv.bouncers + lv.hunters} sparks, ${lv.hunters} that hunt${lv.hunters === 1 ? "s" : ""} your wire, ${lv.blocks} blocks`;
}
