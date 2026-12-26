/**
 * The Daily Arcade's card and share text, and the Daily Puzzle's picture (25 Dec 2026, dailyPicture.ts).
 *
 * The Daily card and its share text (stage 8 PR 6): "Day 12 streak", "Daily Puzzle · 730", the day's line, and the
 * grid: one row a game (its category's diamond, then five squares, one per 40 points in the row's category colour: full,
 * a darker shade of it for half, navy none). Spoiler-free: no names, answers or boards, on the card or in the text.
 */
import { CARD_W, type CardAssets, type Ctx, drawBrag, drawFrame, drawHeadline, drawSub, fmt, gameColour, halfShade, LINE, roundRect, SURFACE } from "./frame";
import { type DailyPicture, drawPuzzlePicture } from "./dailyPicture";

export interface DailyCard {
  kind: "daily";
  brag: string;
  /** "Daily Puzzle". */
  title: string;
  total: number;
  /** "Sunday 30 November · top 13 %". */
  dayLine: string;
  /** One row a game, in order. */
  rows: { type: string; score: number }[];
  foot: string;
  /** The Daily Puzzle's picture (Joe's pick A, 25 Dec 2026), drawn in place of the lines above. */
  picture?: DailyPicture;
}

/** A square per 40 points: 2 full (all 40), 1 half (20 or more of them), 0 none. */
export function dailySquares(score: number): (0 | 1 | 2)[] {
  return [0, 1, 2, 3, 4].map((i) => (score >= (i + 1) * 40 ? 2 : score >= i * 40 + 20 ? 1 : 0));
}

const EMOJI = ["⬛", "🟧", "🟨"] as const;

/** The grid as text: a row of squares a game (gold full, orange half, black none), the way Wordle's render in every chat app. */
export function dailyGridText(rows: readonly { score: number }[]): string {
  return rows.map((r) => dailySquares(r.score).map((q) => EMOJI[q]).join("")).join("\n");
}

export function drawDailyCard(c: Ctx, card: DailyCard, _assets: CardAssets = {}): void {
  if (card.picture) return drawPuzzlePicture(c, card.total, card.picture);
  drawFrame(c, card.foot);
  drawBrag(c, card.brag, 196);
  drawHeadline(c, 256, `${card.title} · ${fmt(card.total)}`, null, 96);
  drawSub(c, card.dayLine, 370);
  const rows = card.rows.slice(0, 7);
  const sq = rows.length > 6 ? 84 : 96;
  const gap = 18;
  const rowW = 22 + 30 + 5 * sq + 4 * gap;
  const x0 = CARD_W / 2 - rowW / 2;
  rows.forEach((row, r) => {
    const y = 470 + r * (sq + gap);
    c.save();
    c.translate(x0 + 11, y + sq / 2);
    c.rotate(Math.PI / 4);
    c.fillStyle = gameColour(row.type);
    c.fillRect(-11, -11, 22, 22);
    c.restore();
    // The row's squares in its category's colour (Joe, 4 Dec 2026): full for points, a darker shade of it for the part
    // square (at least 3:1 against the card), empty squares unchanged.
    const colour = gameColour(row.type);
    const half = halfShade(colour);
    dailySquares(row.score).forEach((q, i) => {
      const x = x0 + 52 + i * (sq + gap);
      roundRect(c, x, y, sq, sq, 14);
      c.fillStyle = q === 2 ? colour : q === 1 ? half : SURFACE;
      c.fill();
      if (q === 0) {
        roundRect(c, x + 2, y + 2, sq - 4, sq - 4, 12);
        c.strokeStyle = LINE;
        c.lineWidth = 3;
        c.stroke();
      }
    });
  });
}
