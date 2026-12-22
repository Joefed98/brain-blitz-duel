/**
 * Gold Rush's lever picture (goldrushRev 2, 22 Dec 2026; docs/arcade-standard/goldrush.md "goldrushRev 2"): the cave each
 * level digs. Drawn from the level's own row of GOLDRUSH2_LEVELS_PLAIN (proved equal to the sim's table by
 * goldrush2-check): the cave's outline to scale, its open routes, its rocks, its walled gems and the TNT at the start.
 * Colours only through the design tokens.
 */
import { GOLDRUSH2_LEVELS_PLAIN, GOLDRUSH2_NORMAL_PLAIN } from "@/lib/levels/goldrushLevels.data";
import type { Level } from "@/lib/levels/levels";

export interface GoldrushPictureProps {
  level: Level;
  size: "l" | "s";
}

const COLS = 13;
const settingsAt = (level: Level) => (level === "normal" ? GOLDRUSH2_NORMAL_PLAIN : GOLDRUSH2_LEVELS_PLAIN[level]);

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
  // The deepest cave (Expert's 34 rows) fills the height; the rest to the same scale.
  const cell = (H - pad * 2) / 34;
  const x0 = (W - COLS * cell) / 2;
  const parts = [<rect key="cave" x={x0} y={pad} width={COLS * cell} height={s.rows * cell} rx={1} fill="var(--jz-well)" stroke="var(--jz-cyan)" strokeWidth={1} />];
  for (let k = 0; k < s.routes; k++) {
    parts.push(<rect key={`o${k}`} x={x0 + ((k * 5 + 6) % COLS) * cell} y={pad} width={cell} height={(s.rows / 2) * cell} fill="var(--jz-text-3)" opacity={0.35} />);
  }
  for (let k = 0; k < s.rocks; k++) {
    const [c, r] = spot(k, s.rows, 1);
    parts.push(<rect key={`r${k}`} x={x0 + c * cell} y={pad + r * cell} width={cell - 0.4} height={cell - 0.4} fill="var(--jz-text-3)" />);
  }
  for (let k = 0; k < s.vaults; k++) {
    const y = pad + (s.rows / 2 + (k * (s.rows / 2 - 4)) / Math.max(1, s.vaults)) * cell;
    parts.push(<rect key={`v${k}`} x={x0 + ((k * 4) % (COLS - 4)) * cell} y={y} width={4 * cell} height={2 * cell} fill="var(--jz-gold)" stroke="var(--jz-text-3)" strokeWidth={k < s.thick ? 1.6 : 0.8} />);
  }
  for (let k = 0; k < s.tnt; k++) parts.push(<rect key={`t${k}`} x={x0 + COLS * cell + 8} y={pad + k * 9} width={6} height={6} rx={1} fill="var(--jz-player-4)" />);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" height="100%" preserveAspectRatio="xMidYMid meet" aria-hidden="true" data-goldrush-picture={level} data-rows={s.rows} data-tnt={s.tnt}>
      {parts}
    </svg>
  );
}

/** The lever in a few words: the open routes, the rock and the TNT. */
export function goldrushWords(level: Level): string {
  const s = settingsAt(level);
  return `${s.rocks + s.hung} rocks, ${s.routes} open ${s.routes === 1 ? "route" : "routes"}, ${s.tnt} TNT`;
}
