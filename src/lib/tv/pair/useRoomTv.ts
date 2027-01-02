/**
 * Whether this room's TV is on, for its phones (pair.ts), asked only in a room that has Connect a TV. Slowly: every half minute while there
 * is none, every 15 s while one is on, and every few seconds while it is lost or the Connect page is open.
 */
import { useCallback, useEffect, useRef, useState } from "react";

import { NO_ROOM_TV, type RoomTvStatus } from "./pair";

const EVERY_MS = { none: 30_000, on: 15_000, lost: 5_000 } as const;
const OPEN_MS = 2_000;
/** "The TV lost the room" stands in a round's header for this long, then the header is the game's again. */
export const TV_NOTE_MS = 12_000;

export function useRoomTv(roomId: string | undefined, on: boolean, pageOpen: boolean): { status: RoomTvStatus; known: boolean; ask: () => void } {
  const [state, setState] = useState<{ status: RoomTvStatus; known: boolean }>({ status: NO_ROOM_TV, known: false });
  const askRef = useRef<() => void>(() => undefined);
  useEffect(() => {
    if (!on || !roomId) {
      setState({ status: NO_ROOM_TV, known: false });
      return;
    }
    let live = true;
    let asking = false;
    let timer: ReturnType<typeof setTimeout> | null = null;
    const ask = async () => {
      if (asking) return;
      asking = true;
      if (timer) clearTimeout(timer);
      let wait: number = EVERY_MS.none;
      try {
        if (!document.hidden) {
          const { roomTvStatusFn } = await import("./pair.functions");
          const status = (await roomTvStatusFn({ data: { roomId } })) ?? NO_ROOM_TV;
          if (!live) return;
          setState((was) => (was.known && was.status.tv === status.tv && was.status.mine === status.mine ? was : { status, known: true }));
          wait = EVERY_MS[status.tv];
        }
      } catch {
        /* no answer: what it was stands */
      } finally {
        asking = false;
      }
      if (live) timer = setTimeout(() => void ask(), pageOpen ? OPEN_MS : wait);
    };
    askRef.current = () => void ask();
    void ask();
    return () => {
      live = false;
      if (timer) clearTimeout(timer);
    };
  }, [roomId, on, pageOpen]);
  return { ...state, ask: useCallback(() => askRef.current(), []) };
}

/** True for a moment after the room's TV is lost, for the round's header. */
export function useTvLostNote(tv: RoomTvStatus["tv"]): boolean {
  const [note, setNote] = useState(false);
  useEffect(() => {
    if (tv !== "lost") {
      setNote(false);
      return;
    }
    setNote(true);
    const t = setTimeout(() => setNote(false), TV_NOTE_MS);
    return () => clearTimeout(t);
  }, [tv]);
  return note;
}
