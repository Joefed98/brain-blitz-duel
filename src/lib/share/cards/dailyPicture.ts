/**
 * The Daily Puzzle's shared picture (Joe's pick A, 25 Dec 2026; docs/design/daily-card-search/README.md): the total and a
 * row a category of five squares, each worth 40, filled in proportion to the score.
 */
import { WORDMARK_TEXT } from "@/components/brand/wordmark";
import { type DailyCategory, squareFills } from "@/lib/share/dailySquares";

import { CARD_H, CARD_W, categoryColour, FONT, fmt, roundRect, TEXT, wideFont } from "./frame";

export interface DailyPicture {
  /** "Daily Puzzle, 25 Dec". */
  head: string;
  /** One row a category, in the categories' own order: its name and its stored score. */
  rows: { category: DailyCategory; name: string; score: number | null }[];
  /** "Can you beat 836?". */
  dare: string;
  /** "joulz.uk/daily". */
  link: string;
}

/** The signed picture is laid out at 360 x 450; the file is three times that. */
const K = 3;
const GOLD_TOTAL = "#F2C14E";
const QUIET = "#D5DCF5";

/** `a` mixed `t` of the way over `b` (both #rrggbb), as the page's color-mix draws it. */
function mix(a: string, b: string, t: number): string {
  const ch = (h: string, i: number) => parseInt(h.slice(1 + i * 2, 3 + i * 2), 16);
  return `rgb(${[0, 1, 2].map((i) => Math.round(ch(a, i) * t + ch(b, i) * (1 - t))).join(",")})`;
}

/**
 * The picture a player shares: JOULZ and the day, the total, "40 per square", six rows of five squares, the dare and the
 * link. Nothing else: no game's name, answer, streak, place or player.
 */
export function drawPuzzlePicture(c: CanvasRenderingContext2D, total: number, p: DailyPicture): void {
  const W = CARD_W / K;
  const H = CARD_H / K;
  c.save();
  c.scale(K, K);
  const base = c.createLinearGradient(0, 0, 0, H);
  base.addColorStop(0, "#26345F");
  base.addColorStop(1, "#151D3A");
  c.fillStyle = base;
  c.fillRect(0, 0, W, H);
  // The light from the top: an ellipse 120 % wide and 70 % tall.
  c.save();
  c.translate(W / 2, 0);
  c.scale((1.2 * W) / (0.7 * H), 1);
  const sheen = c.createRadialGradient(0, 0, 0, 0, 0, 0.7 * H);
  sheen.addColorStop(0, "rgba(58,75,120,1)");
  sheen.addColorStop(0.7, "rgba(58,75,120,0)");
  c.fillStyle = sheen;
  c.fillRect(-W, 0, 2 * W, H);
  c.restore();

  c.textBaseline = "alphabetic";
  c.textAlign = "left";
  c.fillStyle = TEXT;
  c.font = wideFont(19);
  c.letterSpacing = "1px";
  c.fillText(WORDMARK_TEXT, 24, 38);
  c.letterSpacing = "0px";
  c.textAlign = "right";
  c.fillStyle = QUIET;
  c.font = `700 13px ${FONT}`;
  c.fillText(p.head, W - 24, 36);

  c.textAlign = "center";
  c.fillStyle = GOLD_TOTAL;
  c.font = wideFont(64);
  c.fillText(fmt(total), W / 2, 105);

  c.textAlign = "right";
  c.fillStyle = QUIET;
  c.font = `700 13px ${FONT}`;
  c.fillText("40 per square", W - 24, 135);

  const sq = 38.4;
  const h = 36;
  const gap = 5;
  const x0 = W - 24 - (5 * sq + 4 * gap);
  p.rows.forEach((row, r) => {
    const y = 146 + r * 43;
    const colour = categoryColour(row.category);
    c.textAlign = "left";
    c.textBaseline = "middle";
    c.fillStyle = mix(colour, "#FFFFFF", 0.72);
    c.font = `800 16px ${FONT}`;
    c.fillText(row.name, 24, y + h / 2 + 0.5);
    squareFills(row.score).forEach((fill, k) => {
      const x = x0 + k * (sq + gap);
      c.save();
      roundRect(c, x, y, sq, h, 7);
      c.fillStyle = mix(colour, "#121B3A", 0.13);
      c.fill();
      c.clip();
      c.strokeStyle = mix(colour, "#2B3B6B", 0.34);
      c.lineWidth = 3;
      c.stroke();
      if (fill > 0) {
        const w = sq * fill;
        const face = c.createLinearGradient(x, y, x + w * 0.5, y + h);
        face.addColorStop(0, mix(colour, "#FFFFFF", 0.78));
        face.addColorStop(0.45, colour);
        face.addColorStop(1, mix(colour, "#0B1230", 0.78));
        c.fillStyle = face;
        c.fillRect(x, y, w, h);
      }
      c.restore();
    });
  });

  c.textBaseline = "alphabetic";
  c.textAlign = "left";
  c.fillStyle = TEXT;
  c.font = `800 16px ${FONT}`;
  c.fillText(p.dare, 24, 425);
  c.textAlign = "right";
  c.fillStyle = QUIET;
  c.font = `700 14px ${FONT}`;
  c.fillText(p.link, W - 24, 425);
  c.restore();
}
