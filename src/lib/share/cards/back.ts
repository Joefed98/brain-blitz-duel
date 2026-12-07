/**
 * The card after playing a challenge (stage 8 PR 6): "Beat Sam by 5", "199 to 194 on Gemstone." and, in gold, "Your turn,
 * Sam.", the player card, then the two scores as the big thing, each on its own panel (yours ringed in gold), and the
 * challenge's games, laid out as the room card is so the result fills the card.
 */
import { type CardAssets, type Ctx, type SharePlayer, drawBrag, drawFrame, drawHeadline, drawPlayerCard, drawTileRow, fitFont, fmt, GOLD, LINE, roundRect, SURFACE, TEXT, TEXT_2, TEXT_3, WIDTH, LEFT } from "./frame";

export interface BackCard {
  kind: "back";
  brag: string;
  player: SharePlayer | null;
  /** Who was beaten (the challenger). */
  them: string;
  mine: number;
  theirs: number;
  /** "on Gemstone" / "in a 6-round challenge". */
  on: string;
  /** The challenge's games (their tiles under the scores). */
  games?: string[];
  foot: string;
}

function scorePanel(c: Ctx, x: number, top: number, w: number, h: number, name: string, score: number, mine: boolean): void {
  c.save();
  roundRect(c, x, top, w, h, 28);
  c.fillStyle = SURFACE;
  c.fill();
  c.strokeStyle = mine ? GOLD : LINE;
  c.lineWidth = mine ? 6 : 3;
  c.stroke();
  c.textAlign = "center";
  c.textBaseline = "top";
  c.fillStyle = mine ? GOLD : TEXT_2;
  c.fillText(fitFont(c, name, w - 60, 800, 38, 26), x + w / 2, top + 36);
  c.fillStyle = mine ? TEXT : TEXT_3;
  c.fillText(fitFont(c, fmt(score), w - 40, 800, 200, 110), x + w / 2, top + 110);
  c.restore();
}

export function drawBackCard(c: Ctx, card: BackCard, assets: CardAssets = {}): void {
  drawFrame(c, card.foot);
  drawBrag(c, card.brag, 196);
  drawHeadline(c, 256, `${fmt(card.mine)} to ${fmt(card.theirs)} ${card.on}.`, `Your turn, ${card.them}.`, 84);
  drawPlayerCard(c, card.player, 450);
  const gap = 40;
  const w = (WIDTH - gap) / 2;
  // The scores fill the card down to the games' row (or to the foot without one), as the room card's podium does.
  const games = card.games?.length ? card.games : null;
  const h = games ? 370 : 520;
  scorePanel(c, LEFT, 650, w, h, card.player?.name ?? "You", card.mine, true);
  scorePanel(c, LEFT + w + gap, 650, w, h, card.them, card.theirs, false);
  if (games) drawTileRow(c, games, 1060, assets.icons, 130);
}
