/**
 * Where the shared pieces of a play screen sit (the December 2026 looks build; docs/build-dec-2026/README.md "Shared
 * placement"). Display only: nothing here reaches a sim, a deal or a score. The React pieces are
 * components/frame/Placement.tsx.
 */
import { hudInWorld, noteHud } from "@/lib/arcade/hudPlacement";

export interface LivesSlotOptions {
  /** World units to one CSS px on this screen (the view's width over the canvas's): 1 for a DOM layer. */
  unit?: number;
  /** One life's size and the gap to the next, CSS px. */
  size?: number;
  gap?: number;
}

/** A life's distance from the play area's left and top edges, CSS px. */
export const LIVES_INSET = 12;

/**
 * Where life `i` (0 first) is drawn: top left, straight under the header, in a row running right. Returns its centre and
 * its size in the caller's units. Lives that are an object in the game's world (High Rise's crane lamps, Outpost's
 * hearts) stay on that object and do not use it.
 */
export function livesSlot(
  i: number,
  { unit = 1, size = 18, gap = 6 }: LivesSlotOptions = {},
): { x: number; y: number; size: number } {
  return {
    x: (LIVES_INSET + size / 2 + i * (size + gap)) * unit,
    y: (LIVES_INSET + size / 2) * unit,
    size: size * unit,
  };
}

/**
 * Tells a computer's side panel how many lives are left, and says whether to draw them on the canvas (false while the panel
 * lists them). Call it once a frame where the lives are drawn: `if (livesOnCanvas(state.lives)) ...`.
 */
export function livesOnCanvas(left: number): boolean {
  noteHud({ label: "Lives", value: String(left) });
  return hudInWorld();
}

/**
 * The largest board of square cells that fits, never past `maxCell`: an Easy board stays its own size on the game's
 * background instead of stretching to the screen. Whole px, so no line of cells is a px wider than the next. `gap` is
 * between cells, `width` and `height` are the board's own.
 */
export function squareBoard(
  cols: number,
  rows: number,
  room: { width: number; height: number },
  maxCell: number,
  gap = 0,
): { cell: number; width: number; height: number } {
  const cell = Math.max(
    1,
    Math.min(
      maxCell,
      Math.floor((room.width - gap * (cols - 1)) / cols),
      Math.floor((room.height - gap * (rows - 1)) / rows),
    ),
  );
  return { cell, width: cell * cols + gap * (cols - 1), height: cell * rows + gap * (rows - 1) };
}

/**
 * What the Word games' colours mean. Swapword keeps gold and Lookout its own colours. `face` and `ink` are CSS colours
 * (components/frame/placement.css); `tone` is the same meaning on the shared tile art (`data-wa-tone`), where it has one.
 */
export const WORD_MEANING = {
  /** Mint: solved, or correct and in place. */
  solved: { face: "var(--word-solved)", ink: "var(--word-ink)", tone: "teal" },
  /** Cyan: selected, being used now. */
  selected: { face: "var(--word-selected)", ink: "var(--word-ink)", tone: null },
  /** Coral: in the word, wrong place. */
  misplaced: { face: "var(--word-misplaced)", ink: "var(--word-ink)", tone: "red" },
} as const;
