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

/**
 * The page's `cut` entries, split. "past screen" / "arena" entries are real (something drawn past the screen's sides or
 * bottom). "text" entries are frame-probe's overflow test on the header and goal text: the score label's is a collapsed
 * 1 px slot (never drawn), so it is dropped; the goal text's fires on a pixel or two with nothing visibly clipped in the
 * frames looked at, so it is reported apart and never counted as cut off.
 */
export function splitCut(cut: string[]): { real: string[]; textOverflow: string[] } {
  return {
    real: cut.filter((c) => !c.startsWith("text ")),
    textOverflow: cut.filter((c) => c.startsWith("text ") && !c.includes(".game-frame-score-label")),
  };
}

/**
 * Games whose board is not a grid or a set of tiles, where the cell measure (a DOM heuristic: the largest group of six or
 * more same-sized squarish elements) lands on wires, jugs, dials, number buttons or scattered shapes. Their cell size is
 * not reported and never flagged.
 */
export const NOT_A_GRID = new Set([
  "balance", "target", "equation", "reaction", "numhunt", "maze", "bomb", "chain", "measure", "checkout", "numline",
  "tower", "safe", "whack", "tendrop", "clayshoot", "tubes", "countup", "minesweeper", "unblock",
]);

/** The smallest cell of a grid or tile board, else null. */
export function gridCell(game: string, f: { cell: number | null }): number | null {
  return NOT_A_GRID.has(game) ? null : f.cell;
}

export const FLAG_RULES = { boardHeightMin: 0.55, cellMin: 32, cellDropMax: 0.25, emptyMax: 120 } as const;

export function allFlags(rows: Record<string, PuzzleRow>): Record<string, string[]> {
  const out: Record<string, string[]> = {};
  for (const [key, r] of Object.entries(rows)) {
    const flags: string[] = [];
    if (!r.ok) flags.push("capture failed");
    else {
      const f = r.figures;
      if (f.boardHShare != null && f.boardHShare < FLAG_RULES.boardHeightMin) flags.push(`board ${Math.round(f.boardHShare * 100)}% of height`);
      const cellNow = gridCell(key.split("|")[0]!, f);
      if (cellNow != null && cellNow < FLAG_RULES.cellMin) flags.push(`cell ${Math.round(cellNow)}px`);
      if (f.emptyAbove != null && f.emptyAbove > FLAG_RULES.emptyMax) flags.push(`${f.emptyAbove}px empty above`);
      if (f.emptyBelow != null && f.emptyBelow > FLAG_RULES.emptyMax) flags.push(`${f.emptyBelow}px empty below`);
      if (f.scrolls.length) flags.push(`scrolls: ${f.scrolls[0]}`);
      const cut = splitCut(f.cut);
      if (cut.real.length) flags.push(`cut: ${cut.real[0]}`);
      if (cut.textOverflow.length) flags.push("goal text overflows its box (not visibly clipped)");
      if (!r.levelSeen) flags.push("level not confirmed");
      const [game, level, size] = key.split("|") as [string, string, string];
      if (level !== "normal") {
        const base = rows[`${game}|normal|${size}`];
        const was = base?.ok ? gridCell(game, base.figures) : null;
        if (was && cellNow) {
          const drop = 1 - cellNow / was;
          if (drop > FLAG_RULES.cellDropMax) flags.push(`cell ${Math.round(drop * 100)}% smaller than Normal`);
        }
      }
    }
    out[key] = flags;
  }
  return out;
}
