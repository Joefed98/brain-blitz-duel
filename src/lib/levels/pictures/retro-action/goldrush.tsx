/**
 * Gold Rush's lever picture (Dec 2026; docs/arcade-standard/goldrush.md "Levels"): the cave each level digs. Drawn from
 * the level's own row of GOLDRUSH_LEVELS_PLAIN (src/lib/levels/gameLevels.ts, proved equal to the sim's table by
 * goldrush-check): the cave's outline to scale (columns × rows), its rocks as grey cells, its beetles as pink dots and the
 * gems' gold. Colours only through the design tokens.
 */
import { GOLDRUSH_LEVELS_PLAIN, GOLDRUSH_NORMAL_PLAIN } from "@/lib/levels/goldrushLevels.data";
import type { Level } from "@/lib/levels/levels";

export interface GoldrushPictureProps {
  level: Level;
  size: "l" | "s";
}

const settingsAt = (level: Level) => (level === "normal" ? GOLDRUSH_NORMAL_PLAIN : GOLDRUSH_LEVELS_PLAIN[level]);

/** A fixed scatter (no randomness): the k-th of n things in a cols × rows cave. */
const spot = (k: number, n: number, cols: number, rows: number, salt: number): [number, number] => {
  const i = (k * 7919 + salt * 104729) % (cols * (rows - 2));
  return [i % cols, 1 + Math.floor(i / cols)];
};

export function GoldrushPicture({ level, size }: GoldrushPictureProps) {
  const s = settingsAt(level);
  const W = 180;
  const H = size === "l" ? 112 : 80;
  const pad = 6;
  // The deepest cave (Expert's 26 rows) fills the height; the rest to the same scale.
  const cell = (H - pad * 2) / 26;
  const cw = s.cols * cell;
  const ch = s.rows * cell;
  const x0 = (W - cw) / 2;
  const parts = [<rect key="cave" x={x0} y={pad} width={cw} height={ch} rx={1} fill="var(--jz-well)" stroke="var(--jz-cyan)" strokeWidth={1} />];
  for (let k = 0; k < s.rocks; k++) {
    const [c, r] = spot(k, s.rocks, s.cols, s.rows, 1);
    parts.push(<rect key={`r${k}`} x={x0 + c * cell} y={pad + r * cell} width={cell - 0.4} height={cell - 0.4} fill="var(--jz-text-3)" />);
  }
  for (let k = 0; k < s.gems; k++) {
    const [c, r] = spot(k, s.gems, s.cols, s.rows, 5);
    parts.push(<rect key={`g${k}`} x={x0 + c * cell} y={pad + r * cell} width={cell - 0.4} height={cell - 0.4} fill="var(--jz-gold)" />);
  }
  for (let k = 0; k < s.beetles; k++) {
    const [, r] = spot(k, s.beetles, s.cols, s.rows, 9);
    parts.push(<circle key={`b${k}`} cx={x0 + cw + 8} cy={pad + r * cell} r={2.4} fill="var(--jz-player-4)" />);
  }
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" height="100%" preserveAspectRatio="xMidYMid meet" aria-hidden="true" data-goldrush-picture={level} data-rows={s.rows} data-beetles={s.beetles}>
      {parts}
    </svg>
  );
}

/** The lever in a few words: the cave's depth, its rocks and beetles. */
export function goldrushWords(level: Level): string {
  const s = settingsAt(level);
  return `${s.cols} × ${s.rows} cave, ${s.rocks} rocks, ${s.beetles ? `${s.beetles} beetle${s.beetles === 1 ? "" : "s"}` : "no beetles"}`;
}
