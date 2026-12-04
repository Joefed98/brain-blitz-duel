/**
 * The share-card family (stage 8 PR 6): six cards, each the bragging line first (brag.ts), the player card, the result
 * as the one big thing, a challenge and the link, drawn through one frame (frame.ts) with the one wordmark.
 *
 *  - challenge: the default for a result ("I scored 194 on Gemstone. Can you beat me?");
 *  - room: a room's result (place and total, the podium, the round games);
 *  - back: after playing a challenge ("199 to 194 on Gemstone. Your turn, Sam.");
 *  - weekly: a weekly rank (rated play);
 *  - daily: the Daily grid, spoiler-free;
 *  - series: a friendly best of 3 won (PR 10 wires it).
 */
import { APP_NAME } from "@/lib/brand";

import { drawBackCard, type BackCard } from "./back";
import { drawChallengeCard, type ChallengeCard } from "./challenge";
import { drawDailyCard, type DailyCard } from "./daily";
import { CARD_H, CARD_W, type CardAssets, type Ctx, loadCardFonts } from "./frame";
import { drawRoomCard, type RoomCard } from "./room";
import { drawSeriesCard, type SeriesCard } from "./series";
import { drawWeeklyCard, type WeeklyCard } from "./weekly";

export type ShareCard = ChallengeCard | RoomCard | BackCard | WeeklyCard | DailyCard | SeriesCard;
export type ShareCardKind = ShareCard["kind"];
export const SHARE_CARD_KINDS: readonly ShareCardKind[] = ["challenge", "room", "back", "weekly", "daily", "series"];

export type { BackCard, ChallengeCard, DailyCard, RoomCard, SeriesCard, WeeklyCard };
export { CARD_H, CARD_W, type CardAssets };

/** Draws any card on a 1080 × 1350 context. */
export function drawShareCard(c: Ctx, card: ShareCard, assets: CardAssets = {}): void {
  c.save();
  switch (card.kind) {
    case "challenge":
      drawChallengeCard(c, card, assets);
      break;
    case "room":
      drawRoomCard(c, card, assets);
      break;
    case "back":
      drawBackCard(c, card, assets);
      break;
    case "weekly":
      drawWeeklyCard(c, card, assets);
      break;
    case "daily":
      drawDailyCard(c, card, assets);
      break;
    case "series":
      drawSeriesCard(c, card, assets);
      break;
  }
  c.restore();
}

/** The game ids a card draws tiles for. */
export function cardGames(card: ShareCard): string[] {
  return card.kind === "challenge" || card.kind === "room" ? card.games : card.kind === "back" ? (card.games ?? []) : [];
}

/** Draws the card on the phone (fonts and art loaded first) and encodes it as a PNG file; null when it can't be. */
export async function shareCardFile(card: ShareCard, name: string): Promise<File | null> {
  if (typeof document === "undefined") return null;
  await loadCardFonts();
  const { loadCardArt } = await import("./art");
  const assets = await loadCardArt(card);
  const canvas = document.createElement("canvas");
  canvas.width = CARD_W;
  canvas.height = CARD_H;
  const c = canvas.getContext("2d");
  if (!c) return null;
  drawShareCard(c, card, assets);
  const blob = await new Promise<Blob | null>((resolve) => {
    try {
      canvas.toBlob((b) => resolve(b), "image/png");
    } catch {
      resolve(null);
    }
  });
  if (!blob) return null;
  return new File([blob], `${APP_NAME.toLowerCase()}-${card.kind}-${name}.png`, { type: "image/png" });
}
