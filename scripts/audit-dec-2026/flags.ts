/**
 * Game screenshot audit, Dec 2026: the flags Joe asked for, in one place (the sheets and the report both read them).
 *   board under 55 % of the screen's height; smallest cell under 32 px; a cell size that drops more than 25 % from
 *   Normal to a harder level; more than 120 px of empty vertical space above or below the board; anything scrolling or
 *   cut off.
 */
import type { Figures } from "./puzzle-capture";

export type PuzzleRow =
  | { name: string; category: string; level: string; size: string; ok: true; figures: Figures; levelSeen: boolean; pageErrors?: string[] }
  | { name: string; category: string; level: string; size: string; ok: false; error: string };

export const FLAG_RULES = { boardHeightMin: 0.55, cellMin: 32, cellDropMax: 0.25, emptyMax: 120 } as const;

export function allFlags(rows: Record<string, PuzzleRow>): Record<string, string[]> {
  const out: Record<string, string[]> = {};
  for (const [key, r] of Object.entries(rows)) {
    const flags: string[] = [];
    if (!r.ok) flags.push("capture failed");
    else {
      const f = r.figures;
      if (f.boardHShare != null && f.boardHShare < FLAG_RULES.boardHeightMin) flags.push(`board ${Math.round(f.boardHShare * 100)}% of height`);
      if (f.cell != null && f.cell < FLAG_RULES.cellMin) flags.push(`cell ${Math.round(f.cell)}px`);
      if (f.emptyAbove != null && f.emptyAbove > FLAG_RULES.emptyMax) flags.push(`${f.emptyAbove}px empty above`);
      if (f.emptyBelow != null && f.emptyBelow > FLAG_RULES.emptyMax) flags.push(`${f.emptyBelow}px empty below`);
      if (f.scrolls.length) flags.push(`scrolls: ${f.scrolls[0]}`);
      if (f.cut.length) flags.push(`cut: ${f.cut[0]}`);
      if (!r.levelSeen) flags.push("level not confirmed");
      const [game, level, size] = key.split("|") as [string, string, string];
      if (level !== "normal") {
        const base = rows[`${game}|normal|${size}`];
        if (base?.ok && base.figures.cell && f.cell) {
          const drop = 1 - f.cell / base.figures.cell;
          if (drop > FLAG_RULES.cellDropMax) flags.push(`cell ${Math.round(drop * 100)}% smaller than Normal`);
        }
      }
    }
    out[key] = flags;
  }
  return out;
}
