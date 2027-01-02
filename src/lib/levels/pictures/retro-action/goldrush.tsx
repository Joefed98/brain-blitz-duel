/**
 * Gold Rush's lever picture (goldrushRev 4, 2 Jan 2027; docs/arcade-standard/goldrush.md "goldrushRev 4"): the cave each
 * level digs. Drawn from the level's own row of GOLDRUSH4_LEVELS_PLAIN (proved equal to the sim's table by
 * arcade-standard-check): the cave as deep as its rows (a row is squat, so the deepest fits), a line where each layer of
 * ground starts, its open routes, its rocks, its walled gems and the TNT at the start.
 * Colours only through the design tokens.
 */
import { GOLDRUSH4_LEVELS_PLAIN, GOLDRUSH4_NORMAL_PLAIN } from "@/lib/levels/goldrushLevels.data";
import type { Level } from "@/lib/levels/levels";

export interface GoldrushPictureProps {
  level: Level;
  size: "l" | "s";
}

const COLS = 13;
const settingsAt = (level: Level) => (level === "normal" ? GOLDRUSH4_NORMAL_PLAIN : GOLDRUSH4_LEVELS_PLAIN[level]);

/** A fixed scatter (no randomness): the k-th thing in a cave of `rows` rows. */
const spot = (k: number, rows: number, salt: number): [number, number] => {
  const i = (k * 7919 + salt * 104729) % (COLS * (rows - 3));
  return [i % COLS, 2 + Math.floor(i / COLS)];
};

export function GoldrushPicture({ level, size }: GoldrushPictureProps) {
  const s = settingsAt(level);
  const W = 180;
  const H = size === "l" ? 112 : 80;
  const pad = 6;
  // The deepest cave (Expert's 100 rows) fills the height; the rest to the same scale. A cell is wider than it is tall.
  const cell = 6;
  const row = (H - pad * 2) / GOLDRUSH4_LEVELS_PLAIN.expert.rows;
  const tall = Math.max(1.6, row);
  const x0 = (W - COLS * cell) / 2;
  const parts = [<rect key="cave" x={x0} y={pad} width={COLS * cell} height={s.rows * row} rx={1} fill="var(--jz-well)" stroke="var(--jz-cyan)" strokeWidth={1} />];
  for (let b = 1; b < 4; b++) {
    parts.push(<rect key={`l${b}`} x={x0} y={pad + ((s.rows * b) / 4) * row} width={COLS * cell} height={0.8} fill="var(--jz-cyan)" opacity={0.6} />);
  }
  for (let k = 0; k < s.routes; k++) {
    parts.push(<rect key={`o${k}`} x={x0 + ((k * 5 + 6) % COLS) * cell} y={pad} width={cell} height={(s.rows / 4) * row} fill="var(--jz-text-3)" opacity={0.35} />);
  }
  for (let k = 0; k < s.rocks; k++) {
    const [c, r] = spot(k, s.rows, 1);
    parts.push(<rect key={`r${k}`} x={x0 + c * cell} y={pad + r * row} width={cell - 1} height={tall} fill="var(--jz-text-3)" />);
  }
  for (let k = 0; k < s.vaults; k++) {
    const y = pad + (s.rows / 2 + (k * (s.rows / 2 - 4)) / Math.max(1, s.vaults)) * row;
    parts.push(<rect key={`v${k}`} x={x0 + ((k * 4) % (COLS - 4)) * cell} y={y} width={3 * cell} height={5} fill="var(--jz-gold)" stroke="var(--jz-text-3)" strokeWidth={k < s.thick ? 1.6 : 0.8} />);
  }
  for (let k = 0; k < s.tnt; k++) parts.push(<rect key={`t${k}`} x={x0 + COLS * cell + 8} y={pad + k * 9} width={6} height={6} rx={1} fill="var(--jz-player-4)" />);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" height="100%" preserveAspectRatio="xMidYMid meet" aria-hidden="true" data-goldrush-picture={level} data-rows={s.rows} data-tnt={s.tnt}>
      {parts}
    </svg>
  );
}

/** The lever in a few words: the depth, the rock and the TNT. */
export function goldrushWords(level: Level): string {
  const s = settingsAt(level);
  return `${s.rows} rows deep, ${s.rocks + s.hung} rocks, ${s.tnt} TNT`;
}
