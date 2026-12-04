/**
 * The friendly best of 3 card (stage 8 PR 6; PR 10 wires it): "Won the best of 3", "2–1 against Sam", the player card,
 * the gold trophy and a pip per game (gold for a game won).
 */
import { CARD_W, type CardAssets, type Ctx, type SharePlayer, drawArt, drawBrag, drawFrame, drawHeadline, drawPlayerCard, GOLD, roundRect, TEXT_3 } from "./frame";

export interface SeriesCard {
  kind: "series";
  brag: string;
  player: SharePlayer | null;
  them: string;
  /** Each game in order: true for a game the sharer won. */
  games: boolean[];
  foot: string;
}

export function drawSeriesCard(c: Ctx, card: SeriesCard, assets: CardAssets = {}): void {
  const won = card.games.filter(Boolean).length;
  drawFrame(c, card.foot);
  drawBrag(c, card.brag, 196);
  drawHeadline(c, 256, `${won}–${card.games.length - won} against ${card.them}`, null, 96);
  drawPlayerCard(c, card.player, 400);
  drawArt(c, assets.trophy, CARD_W / 2 - 115, 600, 230);
  const w = 140;
  const gap = 24;
  const total = card.games.length * w + (card.games.length - 1) * gap;
  card.games.forEach((win, i) => {
    roundRect(c, CARD_W / 2 - total / 2 + i * (w + gap), 960, w, 20, 10);
    c.fillStyle = win ? GOLD : TEXT_3;
    c.fill();
  });
}
