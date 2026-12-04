/**
 * The weekly rank card (stage 8 PR 6): "Top 500 this week", the rank and rating ("#412 · 1,642"), the rating line, the
 * player card and the tier's emblem as the art that fills the card's lower half (laid out as the room card is). Without
 * the emblem's render, the rank stands large in its place.
 */
import { CARD_W, type CardAssets, type Ctx, type SharePlayer, drawArt, drawBigNumber, drawBrag, drawFrame, drawHeadline, drawPlayerCard, drawSub, fmt } from "./frame";

export interface WeeklyCard {
  kind: "weekly";
  brag: string;
  player: SharePlayer | null;
  rank: number;
  rating: number;
  /** The rating tier's id (its emblem). */
  tier: string | null;
  /** "Joulz Rating · up 86 this week". */
  ratingLine: string;
  foot: string;
}

export function drawWeeklyCard(c: Ctx, card: WeeklyCard, assets: CardAssets = {}): void {
  drawFrame(c, card.foot);
  drawBrag(c, card.brag, 196);
  drawHeadline(c, 256, `#${fmt(card.rank)} · ${fmt(card.rating)}`, null, 96);
  drawSub(c, card.ratingLine, 370);
  drawPlayerCard(c, card.player, 450);
  // The emblem fills the space under the card down to the foot. Its render carries clear space round the shield, so it
  // is drawn larger, centred in that space and clipped above the foot (the clear edge only is cut).
  const img = assets.emblem;
  if (img) {
    const iw = (img as { width?: number }).width || 200;
    const ih = (img as { height?: number }).height || 230;
    const w = 820;
    const h = (w * ih) / iw;
    c.save();
    c.beginPath();
    c.rect(60, 620, CARD_W - 120, 600);
    c.clip();
    drawArt(c, img, CARD_W / 2 - w / 2, 920 - h / 2, w);
    c.restore();
  } else drawBigNumber(c, `#${fmt(card.rank)}`, CARD_W / 2, 760, 260, undefined, "center");
}
