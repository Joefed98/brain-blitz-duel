/**
 * The weekly rank card (stage 8 PR 6): "Top 500 this week", the rank and rating ("#412 · 1,642"), the rating line, the
 * player card and the tier's emblem.
 */
import { CARD_W, type CardAssets, type Ctx, type SharePlayer, drawArt, drawBrag, drawFrame, drawHeadline, drawPlayerCard, drawSub, fmt } from "./frame";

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
  drawArt(c, assets.emblem, CARD_W / 2 - 160, 660, 320);
}
