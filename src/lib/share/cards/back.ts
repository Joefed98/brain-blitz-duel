/**
 * The card after playing a challenge (stage 8 PR 6): "Beat Sam by 5", "199 to 194 on Gemstone." and, in gold, "Your turn,
 * Sam.", the player card, then the two scores side by side (yours white, theirs quiet).
 */
import { CARD_W, type CardAssets, type Ctx, type SharePlayer, drawBigNumber, drawBrag, drawFrame, drawHeadline, drawPlayerCard, fmt, TEXT_3 } from "./frame";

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
  foot: string;
}

export function drawBackCard(c: Ctx, card: BackCard, _assets: CardAssets = {}): void {
  drawFrame(c, card.foot);
  drawBrag(c, card.brag, 196);
  drawHeadline(c, 260, `${fmt(card.mine)} to ${fmt(card.theirs)} ${card.on}.`, `Your turn, ${card.them}.`, 84);
  drawPlayerCard(c, card.player, 560);
  drawBigNumber(c, fmt(card.mine), CARD_W * 0.3, 790, 170, undefined, "center");
  c.save();
  c.fillStyle = TEXT_3;
  c.fillRect(CARD_W / 2 - 20, 870, 40, 8);
  c.restore();
  drawBigNumber(c, fmt(card.theirs), CARD_W * 0.7, 790, 170, TEXT_3, "center");
}
