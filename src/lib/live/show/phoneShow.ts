/**
 * Where the phone's screens meet the show channel: small enough to load with every room, and it does nothing until the
 * heartbeat says a TV is showing the room (never, while the channel is off). phoneLine.ts holds the line itself.
 */
import { readFollowLog } from "../follow/log";
import { onFar } from "./far";
import type { PhoneShow, RoomSeen } from "./phoneLine";
import type { ShowMoment } from "./protocol";

/** Asks the server for this phone's ticket (show.functions.ts, showTicketFn). Handed in by the heartbeat (duel/api.ts), so code that
 * only reports to the TV never leads to the server's (economy-neutral-check). */
type AskTicket = Parameters<typeof import("./phoneLine").startPhoneShow>[1];

let room: string | null = null;
let show: PhoneShow | null = null;
let seen: RoomSeen | null = null;
let tv: { on: boolean; sound: boolean } | null = null;
const listeners = new Set<() => void>();
const tell = (): void => {
  for (const fn of listeners) fn();
};
/** The room's TV has the game show (docs/live/tv-show.md), as the heartbeat last said; and since when the line has said that none is on. */
let staged = false;
let offSince: number | null = null;
/** A TV whose page is opened again is back within this: the phones don't change their screens for it. */
const TV_BACK_MS = 5_000;

/** Whether a TV is showing the room now; null when nobody knows, so the phone shows everything itself. */
export const readRoomTv = (): { on: boolean; sound: boolean } | null => tv;
export const onRoomTv = (fn: () => void): (() => void) => {
  listeners.add(fn);
  return () => listeners.delete(fn);
};

/**
 * Whether the game show is on a TV in this room now, its sound on or off. The heartbeat says it is there; while the line is up
 * the line knows sooner when it has gone. Always false in a room without the show, whose phones are as they always were.
 */
export const readShowTv = (): boolean => staged && (tv?.on !== false || (offSince !== null && Date.now() - offSince < TV_BACK_MS));
export function showTvSays(on: boolean): void {
  if (staged === on) return;
  staged = on;
  tell();
}

/** From the heartbeat: a TV has asked for this room lately. Opens the line once; it stays until the phone leaves the room. */
export async function showWantedFor(roomId: string, ticketAsker: () => Promise<AskTicket>): Promise<void> {
  if (room === roomId) return;
  leaveShow();
  room = roomId;
  try {
    const [{ startPhoneShow }, { openBrowserLine }, ask] = await Promise.all([import("./phoneLine"), import("./browserLine"), ticketAsker()]);
    if (room !== roomId) return;
    show = startPhoneShow(openBrowserLine, ask, (now) => {
      if (now?.on !== false) offSince = null;
      else if (offSince === null) {
        offSince = Date.now();
        setTimeout(tell, TV_BACK_MS + 50);
      }
      tv = now;
      tell();
    });
    onFar((share) => show?.far(share));
    if (seen) show.moved(seen);
  } catch {
    // The chunk didn't load: the next heartbeat tries again.
    if (room === roomId) room = null;
  }
}

/** The run being played on this phone, for the TV's live pictures: nothing where the room's TV isn't the show. */
export function showRun(puzzle: { type: string }): void {
  const log = show && readShowTv() ? readFollowLog() : null;
  if (log) show?.run(puzzle, log);
}

/** The player has come back to this screen (usePhoneShow.ts). */
export const showAgain = (): void => show?.again();

export function leaveShow(): void {
  show?.stop();
  onFar(null);
  show = null;
  room = null;
  tv = null;
  seen = null;
  staged = false;
  offSince = null;
  tell();
}

/** The line's own word on the TV's sound is quicker than the heartbeat's, which is only used while the line knows of no TV. */
export const showKnowsTv = (): boolean => tv?.on === true;
export const showMoved = (next: RoomSeen): void => {
  seen = next;
  show?.moved(next);
};
export const showLive = (score: number, risk: number | null): void => show?.live(score, risk);
export const showMoment = (mo: ShowMoment): void => show?.moment(mo);
export const showReaction = (receipt: string | undefined): void => {
  if (receipt) show?.react(receipt);
};
