/**
 * Which of two copies of the room row a phone keeps (the room playthrough, 24 Dec 2026, docs/audit-dec24/room-playthrough.md).
 *
 * A phone learns of the room two ways: realtime pushes the row as it changes, and `load` reads it (after a Continue, on
 * reconnecting, back from the background). A read takes several requests to land, so a row pushed meanwhile is newer than
 * the one it carries, and putting the read's row up sent the phone back to the screen before until the room next moved.
 *
 * Each copy takes a ticket when it sets out (a pushed row as it arrives) and may be put up only if nothing with a later
 * ticket already has been.
 */
export interface RoomReadOrder {
  /** A copy sets out. The answer says, once, whether it may still be put up. */
  begin(): () => boolean;
}

export function roomReadOrder(): RoomReadOrder {
  let given = 0;
  let shown = 0;
  return {
    begin() {
      const ticket = ++given;
      return () => {
        if (ticket < shown) return false;
        shown = ticket;
        return true;
      };
    },
  };
}
