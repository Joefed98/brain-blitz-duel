/** What the watching pages say and ask for (RoomWatch.tsx, FriendWatch.tsx). Pure. */
import type { LookAnswer } from "./feed";

/** Everyone still playing where that is a few, so changing player is instant; else the one on the screen. */
export function seatsToLookAt(players: readonly { slot: number; finished: boolean }[], mySlot: number | null, seat: number): number[] {
  const open = players.filter((p) => p.slot !== mySlot && !p.finished).map((p) => p.slot);
  return open.length <= 3 ? open : open.filter((slot) => slot === seat);
}

/** Said over the picture when the server stops showing it. Null: nothing is wrong, or it will right itself. */
export function noteFor(answer: LookAnswer): string | null {
  switch (answer) {
    case "off":
    case "closed":
      return "This room can’t be watched";
    case "friends":
      return "Only friends of a player can watch";
    case "dark":
      return "The last game is hidden until it ends";
    case "playing":
      return "Finish your own game first";
    default:
      return null;
  }
}

/** Under white words at their smallest: 4.5 to 1 and a little over. */
const READS = 4.7;
/** The dark a player's colour is laid over, as in watch.css: `--jz-look-deep` under a lit chip, `--jz-look-lit` under the header. */
const GROUND = { chip: [18, 32, 68], head: [27, 39, 80] } as const;
const SIGNED = { chip: 74, head: 46 } as const;
/** How much of a player's colour goes there, in hundredths: as signed, or less where the colour is so light that the words would be lost. */
export function colourShare(hex: string, on: keyof typeof GROUND): number {
  const colour = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const light = (share: number) =>
    colour
      .map((c, i) => (c * share + GROUND[on][i]! * (100 - share)) / 25_500)
      .map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
      .reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i]!, 0);
  let share: number = SIGNED[on];
  while (share > 0 && 1.05 / (light(share) + 0.05) < READS) share--;
  return share;
}
