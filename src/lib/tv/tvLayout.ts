/**
 * The room TV's layout (the look pass, 5 Dec 2026; TvScreen.tsx): pure numbers, so tv-check can prove the rules
 * without a browser.
 *
 * The TV is drawn on one fixed 1920 × 1080 stage, scaled whole to the window (letterboxed on the backdrop), so a
 * 1280 × 720 screen shows exactly the same picture smaller. On that stage a header strip holds the game, the round,
 * the moment's title, the clock and the room code; under it one board fills the rest: the players as stage 6's card
 * bands (the same 56 px band rooms use), laid out at their own size and scaled up as far as the board allows, so a
 * band's name (16 px on the TV) reads at about 28 px or more with 16 players and larger with fewer.
 */
import { miniWidthFor } from "@/design/identity/card/rules";
import { scenePlan } from "@/lib/fx/showTimings";

export const TV_STAGE_W = 1920;
export const TV_STAGE_H = 1080;
/** The header strip's height on the stage. */
export const TV_HEAD_H = 176;
/** The board's margins under the header. */
export const TV_PAD_X = 56;
export const TV_PAD_TOP = 22;
export const TV_PAD_BOTTOM = 34;
/** The gap between the board's two columns, stage px. */
export const TV_COL_GAP = 56;

/** A row on the board before scaling: stage 6's band height and the gap between rows, px. */
export const TV_ROW_H = 56;
export const TV_ROW_GAP = 4;
/** The band name's own size on the TV, px (16; rooms draw 15). */
export const TV_NAME_PX = 16;
/** The narrowest a band may be drawn, px before scaling (its avatar, a 10-character name and the tier emblem). */
export const TV_BAND_MIN_W = 230;
/** The board never scales a band past this (two players would otherwise fill the screen with two bands). */
export const TV_MAX_SCALE = 3;
/** Up to this many players a board is one column (it fills the screen's height); more take two. */
export const TV_ONE_COL_UPTO = 8;
/** A one-column board is no wider than this on the stage. */
export const TV_ONE_COL_MAX_W = 1320;

export type TvBoardKind = "lobby" | "live" | "scores" | "standings";

/** What sits beside the band in a row, px before scaling: place, status, score and their gaps. */
export const TV_ROW_EXTRAS: Record<TvBoardKind, number> = {
  lobby: 0,
  live: 132,
  scores: 44 + 96 + 20,
  standings: 44 + 96 + 20,
};

/** A race's final time beside the score, with its gap (`.tv-mark`). */
export const TV_MARK_W = 124 + 10;

export interface TvBoardLayout {
  cols: 1 | 2;
  rows: number;
  /** The scale the board is drawn at. */
  scale: number;
  /** One column's width on the stage, px, and before scaling. */
  colW: number;
  nativeColW: number;
  /** The board's height on the stage, px. */
  height: number;
}

/** The board's room on the stage under the header. */
export const TV_BOARD_W = TV_STAGE_W - 2 * TV_PAD_X;
export const TV_BOARD_H = TV_STAGE_H - TV_HEAD_H - TV_PAD_TOP - TV_PAD_BOTTOM;

/** How a board of `count` players is laid out: one tall column up to eight, else two, scaled to fill without scrolling. */
export function tvBoardLayout(count: number, kind: TvBoardKind, boardW: number = TV_BOARD_W, rowExtra = 0): TvBoardLayout {
  const n = Math.max(1, Math.min(16, Math.floor(count) || 1));
  const cols: 1 | 2 = n <= TV_ONE_COL_UPTO ? 1 : 2;
  const rows = Math.ceil(n / cols);
  const colW = cols === 1 ? Math.min(boardW, TV_ONE_COL_MAX_W) : (boardW - TV_COL_GAP) / 2;
  const nativeH = rows * TV_ROW_H + (rows - 1) * TV_ROW_GAP;
  const minRowW = TV_BAND_MIN_W + TV_ROW_EXTRAS[kind] + rowExtra;
  const scale = Math.min(TV_MAX_SCALE, TV_BOARD_H / nativeH, colW / minRowW);
  return { cols, rows, scale, colW, nativeColW: colW / scale, height: nativeH * scale };
}

/** The lobby's QR panel beside the board (5 Dec 2026): the code's side and the panel's width with its gap, stage px. */
export const TV_QR_PX = 420;
export const TV_QR_PANEL_W = TV_QR_PX + 72;
/** The lobby's board: the stage's board less the QR panel. */
export const TV_LOBBY_BOARD_W = TV_BOARD_W - TV_QR_PANEL_W;

/**
 * The round's results with the round winner's replay beside them (5 Dec 2026): the replay panel's width and its moment
 * area's height, stage px, and the board's width beside it. Up to TV_REPLAY_UPTO players (one column of scores); a bigger
 * room's scores need the whole board.
 */
export const TV_REPLAY_W = 780;
export const TV_REPLAY_PX = 750;
export const TV_REPLAY_UPTO = 8;
export const TV_SCORES_BESIDE_REPLAY_W = TV_BOARD_W - TV_REPLAY_W - TV_COL_GAP;

/** The band name's size on the stage at a board's scale, px (before any shrinking a long name needs). */
export function tvNamePx(layout: Pick<TvBoardLayout, "scale">): number {
  return TV_NAME_PX * layout.scale;
}

/**
 * The podium (Joe, 5 Dec 2026: the winner's full card, large and centred, the others' cards round it at a TV's size):
 * the winner as stage 6's full card TV_WINNER_CARD_W wide, 2nd and 3rd as mini cards TV_PODIUM_SIDE_H tall either side,
 * TV_PODIUM_GAP apart, each over a plinth with its medal and total. Laid out on the stage at its own size (scale 1).
 */
/** The plinths' heights under the cards: the medal and the total (the winner's: its name over them), px. */
export const TV_PODIUM_BLOCK_H: Record<1 | 2 | 3, number> = { 1: 150, 2: 132, 3: 132 };
/**
 * The winner's full card as tall as the stage holds over its plinth (the whole card drawn at the TV's scale: every line
 * inside it grows with it, --jzcard-u), the board less the 20 px gap, the plinth and the podium's 8 px foot.
 */
export const TV_WINNER_CARD_H = TV_BOARD_H - 20 - TV_PODIUM_BLOCK_H[1] - 8;
export const TV_WINNER_CARD_W = Math.floor((TV_WINNER_CARD_H * 320) / 480);
export const TV_PODIUM_SIDE_H = 180;
export const TV_PODIUM_GAP = 96;
export const TV_PODIUM_NATIVE_W = TV_WINNER_CARD_W + 2 * miniWidthFor(TV_PODIUM_SIDE_H) + 2 * TV_PODIUM_GAP;
/** The tallest place: the winner's card, the gap, its plinth. */
export const TV_PODIUM_NATIVE_H = TV_WINNER_CARD_H + 20 + TV_PODIUM_BLOCK_H[1] + 8;
export const TV_PODIUM_SCALE = Math.min(1, TV_BOARD_W / TV_PODIUM_NATIVE_W, TV_BOARD_H / TV_PODIUM_NATIVE_H);

/** The whole stage's scale in a window of `w` × `h` CSS px (the same picture on any screen). */
export function tvStageScale(w: number, h: number): number {
  if (!(w > 0) || !(h > 0)) return 1;
  return Math.min(w / TV_STAGE_W, h / TV_STAGE_H);
}

/**
 * When each podium place lands, ms into the winner reveal (the show, 5 Dec 2026: on stage 8's own scene for the room's
 * size, scenePlan, so the TV's names land with the phones' beats): 3rd as the third step comes, the runner-up as the
 * count stops, the winner after the held silence, with the crash.
 */
export function tvPodiumLandMs(players: number, close: boolean): Record<1 | 2 | 3, number> {
  const plan = scenePlan(players, close);
  return { 3: plan.third, 2: plan.secondStop, 1: plan.winnerName };
}

/** The podium's landing order (names last, stage 8's rule): 3rd, then 2nd, then 1st, ms after the moment opens (three players). */
export const TV_PODIUM_LAND_MS: Record<1 | 2 | 3, number> = tvPodiumLandMs(3, false);

/** A score counting up on the TV (round scores and standings), ms. */
export const TV_COUNT_MS = 1_200;
