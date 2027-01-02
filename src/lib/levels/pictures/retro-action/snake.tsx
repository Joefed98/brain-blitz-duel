/**
 * Meteor's lever pictures (snakeRev 19, 31 Dec 2026; the levers are the rocks, the wormhole pairs and how fast the tail
 * grows): drawn from the level's own settings (METEOR_RUSH_LEVELS in src/lib/arcade/meteorRushTuning.ts, the table the sim
 * reads), never hand-placed: the field's shape (19 × 34 squares, wrapping edges), the rock groups already down at the start
 * (spread over the field by a fixed golden-angle walk, one dot a group), the groups still to come as faint rings, each
 * wormhole pair as two rings of one colour, a speed lane, and a comet whose tail is as long as four stars make it.
 */
import { METEOR_RUSH_LEVELS, RUSH_START_LEN } from "@/lib/arcade/meteorRushTuning";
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
  const lv = METEOR_RUSH_LEVELS[level];
  const H = size === "l" ? 112 : 80;
  const cell = (H - 8) / ROWS;
  const W = COLS * cell;
  const x0 = 4;
  const y0 = 4;
  const R = Math.max(1.4, cell * 0.55);
  const all = lv.rockMax;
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
  // The tail after four stars: up from below the head, then across the field and back, eleven squares a row.
  const tail = RUSH_START_LEN + 4 * lv.growth;
  const turns = [[0, -4], [0, 2], [5, 2], [5, 5], [-6, 5], [-6, 8]] as const;
  let left = tail;
  const seen = [`${cx},${cy - 4 * cell}`];
  for (let k = 1; k < turns.length && left > 0; k++) {
    const [ax, ay] = turns[k - 1]!;
    const [bx, by] = turns[k]!;
    const go = Math.min(1, left / (Math.abs(bx - ax) + Math.abs(by - ay)));
    seen.push(`${cx + (ax + (bx - ax) * go) * cell},${cy + (ay + (by - ay) * go) * cell}`);
    left -= Math.abs(bx - ax) + Math.abs(by - ay);
  }
  const path = seen.join(" ");
  return (
    <svg viewBox={`0 0 ${W + 8} ${H}`} width="100%" height="100%" preserveAspectRatio="xMidYMid meet" aria-hidden="true" data-snake-picture={level}>
      <rect x={x0} y={y0} width={W} height={H - 8} rx={2} fill="var(--jz-well)" stroke="var(--jz-line)" strokeWidth={1} strokeDasharray="3 2" />
      <rect x={x0} y={y0 + cell * 9} width={W} height={cell} fill="var(--jz-rarity-epic)" opacity={0.35} />
      {rocks}
      {mouths}
      <polyline points={path} fill="none" stroke="var(--jz-cyan)" strokeWidth={cell * 0.9} strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={cx} cy={cy - cell * 7} r={cell * 0.8} fill="var(--jz-gold)" />
      <circle cx={cx} cy={cy - cell * 4} r={cell * 0.85} fill="var(--jz-white)" />
    </svg>
  );
}

/** The lever in a few words, from the same settings. */
export function snakeWords(level: Level): string {
  const { growth, rocksAtStart } = METEOR_RUSH_LEVELS[level];
  return `${rocksAtStart} rock groups, tail +${growth} a star`;
}
