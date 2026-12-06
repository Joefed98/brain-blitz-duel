/**
 * A course game's stage publishes its player's ghost position (stage 3 PR 4; liveGhost.ts) four times a second while the room's
 * live feed asks for it. Read only: it calls the game's own reading (courseGhosts.ts) on the state the stage already holds,
 * never writes to the sim, and does nothing unless the feed has asked (`liveGhostWanted`) or the page is hidden.
 */
import { useEffect, useRef } from "react";

import { liveGhostWanted, publishLiveGhost, type GhostReading } from "./liveGhost";

/** How often the position is read (the channel sends it at the room's own rate). */
export const GHOST_READ_MS = 250;

export function useLiveGhostPublisher(read: (() => GhostReading | null) | null): void {
  const readRef = useRef(read);
  readRef.current = read;
  const on = read !== null;
  useEffect(() => {
    if (!on) return;
    const tick = () => {
      if (!liveGhostWanted() || (typeof document !== "undefined" && document.hidden)) return;
      try {
        publishLiveGhost(readRef.current?.() ?? null);
      } catch {
        /* not ready: nothing published */
      }
    };
    tick();
    const id = setInterval(tick, GHOST_READ_MS);
    return () => clearInterval(id);
  }, [on]);
}
