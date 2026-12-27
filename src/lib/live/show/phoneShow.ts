/**
 * Where the phone's screens meet the show channel: small enough to load with every room, and it does nothing until the
 * heartbeat says a TV is showing the room (never, while the channel is off). phoneLine.ts holds the line itself.
 */
import type { PhoneShow, RoomSeen } from "./phoneLine";
import type { ShowMoment } from "./protocol";

/** Asks the server for this phone's ticket (show.functions.ts, showTicketFn). Handed in by the heartbeat (duel/api.ts), so the game frame, which
 * only says how far a puzzle has got, never leads to the server's code (economy-neutral-check). */
type AskTicket = Parameters<typeof import("./phoneLine").startPhoneShow>[1];

let room: string | null = null;
let show: PhoneShow | null = null;
let seen: RoomSeen | null = null;
let tv: { on: boolean; sound: boolean } | null = null;
const listeners = new Set<() => void>();

/** Whether a TV is showing the room now; null when nobody knows, so the phone shows everything itself. */
export const readRoomTv = (): { on: boolean; sound: boolean } | null => tv;
export const onRoomTv = (fn: () => void): (() => void) => {
  listeners.add(fn);
  return () => listeners.delete(fn);
};

/** From the heartbeat: a TV has asked for this room lately. Opens the line once; it stays until the phone leaves the room. */
export async function showWantedFor(roomId: string, ticketAsker: () => Promise<AskTicket>): Promise<void> {
  if (room === roomId) return;
  leaveShow();
  room = roomId;
  try {
    const [{ startPhoneShow }, { openBrowserLine }, ask] = await Promise.all([import("./phoneLine"), import("./browserLine"), ticketAsker()]);
    if (room !== roomId) return;
    show = startPhoneShow(openBrowserLine, ask, (now) => {
      tv = now;
      for (const fn of listeners) fn();
    });
    if (seen) show.moved(seen);
  } catch {
    // The chunk didn't load: the next heartbeat tries again.
    if (room === roomId) room = null;
  }
}

/** The player has come back to this screen (usePhoneShow.ts). */
export const showAgain = (): void => show?.again();

export function leaveShow(): void {
  show?.stop();
  show = null;
  room = null;
  tv = null;
  seen = null;
}

/** The line's own word on the TV's sound is quicker than the heartbeat's, which is only used while the line knows of no TV. */
export const showKnowsTv = (): boolean => tv?.on === true;
export const showMoved = (next: RoomSeen): void => {
  seen = next;
  show?.moved(next);
};
export const showLive = (score: number, risk: number | null): void => show?.live(score, risk);
export const showMoment = (mo: ShowMoment): void => show?.moment(mo);
/** How far through a puzzle, 0 to 1 (the goal line's own progress, GameFrame.tsx). */
export const showFar = (share: number): void => show?.far(share);
export const showReaction = (receipt: string | undefined): void => {
  if (receipt) show?.react(receipt);
};
