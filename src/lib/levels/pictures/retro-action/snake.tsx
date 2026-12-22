/**
 * Meteor's lever pictures (snakeRev 18, 22 Dec 2026; the levers are the wormhole pairs and the rocks): drawn from the
 * level's own settings (SNAKE_LOOP_LEVELS in src/lib/arcade/snakeLoopsTuning.ts, the table the sim reads), never
 * hand-placed: the field's shape (19 × 34 squares, wrapping edges), the rocks already down at the start (spread over the
 * field by a fixed golden-angle walk, one dot a rock), the rocks still to come as faint rings, each wormhole pair as two
 * rings of one colour, and a comet looped round its star.
 */
import { SNAKE_LOOP_LEVELS } from "@/lib/arcade/snakeLoopsTuning";
import type { Level } from "@/lib/levels/levels";

/** The picture slot's props (P2's LeverPictureProps, declared here until that slot is on main). */
interface LeverPictureProps {
  level: Level;
  size: "l" | "s";
}

const COLS = 19;
const ROWS = 34;
const PAIRS = ["var(--jz-win)", "var(--jz-rarity-epic)", "var(--jz-heat)"] as const;

/** The k-th of n points spread over the field (a golden-angle walk from the centre; the same for every render). */
function spread(k: number, n: number, w: number, h: number): { x: number; y: number } {
  const a = k * 2.399963229728653;
  const r = Math.sqrt((k + 0.5) / Math.max(1, n));
  return { x: w / 2 + Math.cos(a) * r * (w / 2 - 4), y: h / 2 + Math.sin(a) * r * (h / 2 - 4) };
}

export function SnakePicture({ level, size }: LeverPictureProps) {
  const lv = SNAKE_LOOP_LEVELS[level];
  const H = size === "l" ? 112 : 80;
  const cell = (H - 8) / ROWS;
  const W = COLS * cell;
  const x0 = 4;
  const y0 = 4;
  const R = Math.max(1.4, cell * 0.55);
  const all = lv.rockMax + lv.shower;
  const rocks = [];
  for (let k = 0; k < all; k++) {
    const p = spread(k, Math.max(all, 8), W, H - 8);
    const down = k < lv.rocksAtStart;
    rocks.push(<circle key={`r${k}`} cx={x0 + p.x} cy={y0 + p.y} r={R} fill={down ? "var(--jz-text-2)" : "none"} stroke={down ? "none" : "var(--jz-text-3)"} strokeWidth={0.8} />);
  }
  const mouths = [];
  for (let k = 0; k < lv.warps; k++) {
    const x = x0 + (W * (k + 1)) / (lv.warps + 1);
    for (const y of [y0 + cell * (4 + 3 * k), y0 + H - 8 - cell * (4 + 3 * k)])
      mouths.push(<circle key={`w${k}-${y}`} cx={x} cy={y} r={R * 1.5} fill="var(--jz-well)" stroke={PAIRS[k % PAIRS.length]} strokeWidth={1.2} />);
  }
  const cx = x0 + W / 2;
  const cy = y0 + (H - 8) / 2;
  return (
    <svg viewBox={`0 0 ${W + 8} ${H}`} width="100%" height="100%" preserveAspectRatio="xMidYMid meet" aria-hidden="true" data-snake-picture={level}>
      <rect x={x0} y={y0} width={W} height={H - 8} rx={2} fill="var(--jz-well)" stroke="var(--jz-line)" strokeWidth={1} strokeDasharray="3 2" />
      {rocks}
      {mouths}
      <rect x={cx - cell * 2} y={cy - cell * 2} width={cell * 4} height={cell * 4} rx={cell} fill="none" stroke="var(--jz-cyan)" strokeWidth={cell * 0.9} />
      <circle cx={cx} cy={cy} r={cell * 0.7} fill="var(--jz-gold)" />
      <circle cx={cx - cell * 2} cy={cy + cell * 2} r={cell * 0.8} fill="var(--jz-white)" />
    </svg>
  );
}

/** The lever in a few words, from the same settings. */
export function snakeWords(level: Level): string {
  const { warps, rocksAtStart } = SNAKE_LOOP_LEVELS[level];
  if (warps === 0) return "No wormholes, few rocks";
  if (rocksAtStart === 0) return "One pair of wormholes";
  return `${warps === 2 ? "Two" : "Three"} pairs, ${rocksAtStart} rocks down`;
}
