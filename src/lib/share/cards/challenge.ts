/**
 * The challenge card (stage 8 PR 6): the default for a result. The bragging line, "I scored 194 on Gemstone." and, in
 * gold, "Can you beat me?", the player card, the game's tile and the score as the one big thing. A challenge of several
 * rounds shows the round games' tiles and the total instead of one game.
 */
import { CARD_W, type CardAssets, type Ctx, type SharePlayer, drawBigNumber, drawBrag, drawFrame, drawHeadline, drawPlayerCard, drawTile, drawTileRow, fitFont, fmt, LEFT, TEXT_2, WIDTH } from "./frame";

export interface ChallengeCard {
  kind: "challenge";
  brag: string;
  player: SharePlayer | null;
  /** The game's display name, or null for a challenge of several rounds. */
  gameName: string | null;
  /** The game ids (one, or the rounds in order). */
  games: string[];
  score: number;
  /** The line under the score ("out of 200 · 90 seconds", "6 rounds"). */
  detail: string;
  /** The foot: the challenge line and the link ("Tap to play · joulz.uk/c/7KQ2MX"). */
  foot: string;
}

export function challengeHeadline(card: Pick<ChallengeCard, "gameName" | "games" | "score">): string {
  return card.gameName ? `I scored ${fmt(card.score)} on ${card.gameName}.` : `I scored ${fmt(card.score)} in a ${card.games.length}-round challenge.`;
}

export function drawChallengeCard(c: Ctx, card: ChallengeCard, assets: CardAssets = {}): void {
  drawFrame(c, card.foot);
  drawBrag(c, card.brag, 196);
  drawHeadline(c, 260, challengeHeadline(card), "Can you beat me?", 84);
  drawPlayerCard(c, card.player, 560);
  if (card.gameName && card.games[0]) {
    drawTile(c, LEFT, 760, 300, card.games[0], assets.icons?.get(card.games[0]));
    drawBigNumber(c, fmt(card.score), LEFT + 340, 780, 180);
    c.save();
    c.fillStyle = TEXT_2;
    c.textBaseline = "top";
    c.fillText(fitFont(c, card.detail, WIDTH - 340, 700, 34, 24), LEFT + 340, 980);
    c.restore();
  } else {
    drawTileRow(c, card.games, 760, assets.icons, 110);
    drawBigNumber(c, fmt(card.score), CARD_W / 2, 900, 150, undefined, "center");
    c.save();
    c.fillStyle = TEXT_2;
    c.textAlign = "center";
    c.textBaseline = "top";
    c.fillText(fitFont(c, card.detail, WIDTH, 700, 34, 24), CARD_W / 2, 1070);
    c.restore();
  }
}
