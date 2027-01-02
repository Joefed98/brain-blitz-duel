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
