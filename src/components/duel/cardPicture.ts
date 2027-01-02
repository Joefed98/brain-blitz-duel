import { revealGroup } from "./revealGroup";
import { CARDS_REVEAL_TYPES } from "./cardPictureTypes";
export { CARDS_REVEAL_TYPES };

const picture = revealGroup(() => import("./CardsRevealPicture"));
export const CardsRevealPicture = picture.part("CardsRevealPicture");

export function warmCardsPicture(type: string) {
  if (CARDS_REVEAL_TYPES.has(type)) void picture.load().catch(() => undefined);
}
