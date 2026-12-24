/**
 * The puzzle frame (redesign foundation, 14 Dec 2026; Joe's six signed-off puzzle galleries, PRs 716–721): the shared
 * frame every active puzzle's live round uses on a phone, built once in GameLayout so the six category sessions only
 * fill it. Presentation only: no game's rules, pieces, sizes, deals or scores change, and nothing here is stamped.
 *
 * 1. **The board in the middle.** The board (with whatever the stage draws above it, before its controls) is centred
 *    between the top of the play space (under the figure slot when it shows, else under the goal line) and the first
 *    control below it, or the play space's foot when the game has none. It is moved with the CSS `translate` property
 *    only, so every board keeps exactly today's size (answer-board-size-check, frame-probe --compare) and the controls
 *    keep their place in thumb reach. A bigger board (a harder level) grows up and down round the same centre.
 * 2. **One big figure.** One slot, FIGURE_SLOT_H tall, at the top of the play space: the game's main live figure
 *    (useFrameFigure), or by default the figures the board already shows (its goal progress and the status pills above
 *    it), which are then hidden where they were, so a number is never on screen twice. It shows only where the board
 *    leaves room for it (FIGURE_SLOT_H + 2 × FIGURE_GAP), always in the same place and size.
 * 3. **The finish on the board.** useBoardFinish lets a stage play its own in-world WIN (a solve) and LOSS (the
 *    buzzer) moment; without one the frame plays its default on the board's own box (the board lights / dims with a red
 *    edge). It plays before the shared tally and the reveal, and the reveal waits for it where the round allows.
 */

/** The figure slot's height (px): a 13 px label, the 38 px figure line and an 18 px working line. */
export const FIGURE_SLOT_H = 72;
/** The height (px) of the strip a game's count stands in (components/frame/Placement.tsx; placement.css uses the same). */
export const PLAY_COUNT_H = 36;
/** The least gap (px) kept between the slot, the board and the controls. */
export const FIGURE_GAP = 8;
/** The tray's padding round a board (GameFrame useBoardTray's TRAY_PAD): what is centred is the tray, not bare pieces. */
export const BOARD_TRAY_PAD = 10;

/** How long the default in-world finishes run before the shared tally and the reveal (ms). */
export const BOARD_WIN_MS = 900;
export const BOARD_LOSS_MS = 800;
/** Under reduced motion: one short fade to the finished state. */
export const BOARD_FINISH_REDUCED_MS = 240;

export type BoardFinishKind = "win" | "loss";

/** What a stage's own finish is told when it plays. */
export interface BoardFinishContext {
  kind: BoardFinishKind;
  /** The player asked for reduced motion: play the calm version (end in the finished state, no movement). */
  reduced: boolean;
  /** The board's box on screen (the tray's), for a finish drawn in a layer of its own. */
  board: { left: number; top: number; width: number; height: number } | null;
  /**
   * The round's score as the server graded and stored it (the verdict's), when the finish plays from the verdict;
   * absent at the buzzer, which plays before any verdict. A stage never works a score out itself (rules 7).
   */
  score?: number;
}

/**
 * A stage's own in-world finishes. Each returns how long it runs (ms, for the reveal to wait); `undefined` means the
 * default length. A kind left out plays the frame's default. `replacesTally`: this game's finish also stands in for
 * the shared "At the buzzer" / "Final tally" overlay (it is not drawn after it).
 */
export interface BoardFinishHandlers {
  win?: (ctx: BoardFinishContext) => number | void;
  loss?: (ctx: BoardFinishContext) => number | void;
  replacesTally?: boolean;
  /**
   * The game can end in a loss before the clock does (Codebreaker's last row checked without the code): its loss also
   * plays when that round's wrong verdict lands, not only at the buzzer.
   */
  lossOnVerdict?: boolean;
}

/** Where the centred group may sit, and the decision the frame takes. Pure, so the check can prove it without a page. */
export interface CentreInput {
  /** The play space's top (the game region's top) and the first control's top (or the region's foot). */
  regionTop: number;
  bottomLimit: number;
  /** The group's box at rest (before any shift): its drawn top and its foot. */
  groupTop: number;
  groupBottom: number;
  /** The round has a figure to show (the game's own, or the board's figures above it). */
  hasFigure: boolean;
}

export interface CentrePlan {
  /** The figure slot shows (there is room for it above the board). */
  slot: boolean;
  /** How far the group moves (px, whole pixels; negative is up). */
  shift: number;
}

export function planCentre({ regionTop, bottomLimit, groupTop, groupBottom, hasFigure }: CentreInput): CentrePlan {
  const height = groupBottom - groupTop;
  const space = bottomLimit - regionTop;
  if (!(height > 0) || !(space > 0)) return { slot: false, shift: 0 };
  const slot = hasFigure && space - height >= FIGURE_SLOT_H + 2 * FIGURE_GAP;
  const top = regionTop + (slot ? FIGURE_SLOT_H : 0);
  const room = bottomLimit - top;
  // A group taller than its space (a board that fills the height) stays where its stage put it.
  if (height >= room) return { slot, shift: 0 };
  const wanted = top + (room - height) / 2;
  // Never past the space's own edges: not over the slot or the goal line, never nearer the controls than it started.
  const lo = Math.ceil(top - groupTop);
  const hi = Math.floor(bottomLimit - groupBottom);
  if (lo > hi) return { slot, shift: 0 };
  return { slot, shift: Math.min(Math.max(Math.round(wanted - groupTop), lo), hi) };
}

// ------------------------------------------------------------------ the finishes' registry
// One live puzzle stage at a time: the frame's GameLayout publishes the stage's handlers here, and the non-React
// finish paths (the buzzer in finishMoment, the verdict in useSignature) play them.

let registered: { type: string; handlers: BoardFinishHandlers } | null = null;

export function setBoardFinishHandlers(type: string, handlers: BoardFinishHandlers | null): void {
  registered = handlers ? { type, handlers } : registered?.type === type ? null : registered;
}

export function boardFinishHandlers(type: string): BoardFinishHandlers | null {
  return registered && registered.type === type ? registered.handlers : null;
}

/** True when this game's own loss also plays on a wrong verdict (BoardFinishHandlers.lossOnVerdict). */
export function boardFinishLossOnVerdict(type: string): boolean {
  return Boolean(boardFinishHandlers(type)?.lossOnVerdict && boardFinishHandlers(type)?.loss);
}

/** True when this game's own finish stands in for the shared tally overlay. */
export function boardFinishReplacesTally(type: string): boolean {
  return Boolean(boardFinishHandlers(type)?.replacesTally);
}
