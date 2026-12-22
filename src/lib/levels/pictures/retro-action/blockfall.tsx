/**
 * Blockzone's lever picture (blockfallRev 6, 22 Dec 2026; docs/arcade-standard/blockfall.md "blockfallRev 6"): how fast the
 * pieces fall and the board they fall on. Drawn from the level's own row of BLOCKFALL6_LEVELS
 * (src/lib/arcade/retroLevels.ts, the table the sim reads): the well, a piece at its top and the drop it makes in its
 * first second at the level's starting gravity (a row every 72, 48, 29 or 17 ticks), the three previews beside it, and the
 * starting blocks Hard and Expert put in it (an example at the level's height). Colours only through the design tokens.
 */
import { BLOCKFALL6_LEVELS } from "@/lib/arcade/retroLevels";
import type { Level } from "@/lib/levels/levels";

/** The lever picture's props (P2's slot, src/lib/levels/leverPicture.tsx, declares the same shape). */
export interface BlockfallPictureProps {
  level: Level;
  size: "l" | "s";
}

/** Normal's ticks a row at the start (blockfall.ts BF_ZONE_GRAVITY[0]); the well 10 × 20. */
const NORMAL_TICKS_A_ROW = 48;
const ROWS = 20;
const COLS = 10;
/** An example starting board, as shares of the level's highest column. */
const START_SHAPE = [0.5, 0.25, 1, 0.75, 0, 0.5, 0.25, 0, 0.75, 0.5];

/** The level's starting ticks a row, previews and highest starting column. */
function settingsAt(level: Level): { ticks: number; previews: number; start: number } {
  const lv = BLOCKFALL6_LEVELS[level];
  return { ticks: Math.max(1, Math.round((NORMAL_TICKS_A_ROW * lv.gravityPct) / 100)), previews: lv.previews, start: lv.startMax };
}

export function BlockfallPicture({ level, size }: BlockfallPictureProps) {
  const s = settingsAt(level);
  const W = 180;
  const H = size === "l" ? 112 : 80;
  const pad = 6;
  const cell = (H - pad * 2) / ROWS;
  const wellW = cell * COLS;
  const wellX = (W - wellW) / 2 - 18;
  // The rows the piece falls in its first second (60 ticks), up to the well's floor.
  const rows = Math.min(ROWS - 3 - s.start, 60 / s.ticks);
  const pieceCol = 4;
  const top = pad + cell;
  const parts = [];
  parts.push(<rect key="well" x={wellX} y={pad} width={wellW} height={ROWS * cell} fill="var(--jz-well)" stroke="var(--jz-cyan)" strokeWidth={1} rx={1} />);
  START_SHAPE.forEach((share, x) => {
    const h = Math.round(share * s.start);
    if (h > 0) parts.push(<rect key={`start-${x}`} x={wellX + x * cell} y={pad + (ROWS - h) * cell} width={cell - 0.5} height={h * cell} fill="var(--jz-surface)" stroke="var(--jz-cyan)" strokeWidth={0.5} />);
  });
  // The piece (a tee) at the top, and where it is a second later, faint, with the drop between.
  const tee = (y: number, key: string, opacity: number) =>
    [[0, 1], [1, 1], [2, 1], [1, 0]].map(([dx, dy]) => (
      <rect key={`${key}-${dx}-${dy}`} x={wellX + (pieceCol + dx!) * cell} y={y + dy! * cell} width={cell - 0.5} height={cell - 0.5} fill="var(--jz-player-4)" opacity={opacity} />
    ));
  parts.push(...tee(top, "now", 1));
  parts.push(...tee(top + rows * cell, "later", 0.35));
  parts.push(<line key="drop" x1={wellX + (pieceCol + 1.5) * cell} y1={top + 2 * cell} x2={wellX + (pieceCol + 1.5) * cell} y2={top + rows * cell} stroke="var(--jz-gold)" strokeWidth={1.5} strokeDasharray="2 2" />);
  // The previews, a column of small boxes right of the well.
  for (let i = 0; i < s.previews; i++) {
    parts.push(<rect key={`next-${i}`} x={wellX + wellW + 8} y={pad + i * 15} width={22} height={12} rx={2} fill="var(--jz-surface)" stroke="var(--jz-cyan)" strokeWidth={1} />);
  }
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" height="100%" preserveAspectRatio="xMidYMid meet" aria-hidden="true" data-blockfall-picture={level} data-ticks-a-row={s.ticks} data-previews={s.previews}>
      {parts}
    </svg>
  );
}

/** The lever in a few words, from the same settings: how long the first piece takes to fall the well. */
export function blockfallWords(level: Level): string {
  const s = settingsAt(level);
  const secs = (ROWS * s.ticks) / 60;
  const shown = Number.isInteger(secs) ? `${secs}` : secs.toFixed(1);
  return `Falls in ${shown} s, ${s.start ? `blocks up to ${s.start} high` : "starts empty"}`;
}
