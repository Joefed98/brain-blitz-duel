/**
 * Breaker's lever pictures (P2, 22 Nov 2026: the worked example for the lever-picture slot, src/lib/levels/leverPicture.tsx).
 * Drawn from the level's own settings (BREAKER16_LEVELS in src/lib/arcade/retroLevels.ts, the table brkRev 16's sim reads):
 * the wall's rows, its open lanes, how many of its bricks take more than one hit, and the paddle's width as a share of the
 * world's. The nine columns (BRK_V9_COLS) and the 420 px world (BRK_V9_W) are mirrored so the Games page never loads the sim.
 */
import { BREAKER16_LEVELS } from "@/lib/arcade/retroLevels";
import type { Level } from "@/lib/levels/levels";

import type { LeverPictureProps, LeverPictures } from "../leverPicture";

const COLS = 9;
const WORLD_W = 420;

/** A row's colour: the arcade's rainbow wall, from the player palette's tokens. */
const ROW_COLOURS = ["--jz-player-2", "--jz-player-1", "--jz-player-0", "--jz-player-8", "--jz-player-7", "--jz-player-6", "--jz-player-4", "--jz-player-3", "--jz-player-2"];

function BreakerPicture({ level, size }: LeverPictureProps) {
  const lv = BREAKER16_LEVELS[level];
  const W = 180;
  const H = size === "l" ? 112 : 80;
  const pad = 8;
  const gap = 2;
  const brickW = (W - pad * 2 - gap * (COLS - 1)) / COLS;
  const brickH = size === "l" ? 6 : 5;
  const paddleW = ((W - pad * 2) * lv.paddle) / WORLD_W;
  const bricks = [];
  // The tough bricks, spread evenly over the wall; the open lanes, one from each side.
  const tough = lv.reinforced + lv.heavy + lv.gold;
  const cells = COLS * lv.rows;
  const open = [2, 6].slice(0, lv.lanes);
  for (let row = 0; row < lv.rows; row++) {
    for (let col = 0; col < COLS; col++) {
      if (open.includes(col) && row >= lv.rows / 2) continue;
      const cell = row * COLS + ((col + row * 4) % COLS);
      const hard = Math.trunc(((cell + 1) * tough) / cells) > Math.trunc((cell * tough) / cells);
      bricks.push(
        <rect
          key={`${row}-${col}`}
          x={pad + col * (brickW + gap)}
          y={pad + row * (brickH + gap)}
          width={brickW}
          height={brickH}
          rx={1}
          fill={`var(${ROW_COLOURS[row % ROW_COLOURS.length]})`}
          stroke={hard ? "var(--jz-text)" : undefined}
          strokeWidth={hard ? 1 : undefined}
        />,
      );
    }
  }
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" height="100%" preserveAspectRatio="xMidYMid meet" aria-hidden="true" data-breaker-picture={level}>
      {bricks}
      <rect x={(W - paddleW) / 2} y={H - 10} width={paddleW} height={4} rx={2} fill="var(--jz-gold)" />
    </svg>
  );
}

/** The lever in a few words, from the same settings. */
function breakerWords(level: Level): string {
  const lv = BREAKER16_LEVELS[level];
  return `${lv.rows} rows, ${lv.lives} lives, ${lv.slideRows || "none"} sliding`;
}

export const LEVER_PICTURES: LeverPictures = {
  breaker: { Picture: BreakerPicture, words: breakerWords },
};
