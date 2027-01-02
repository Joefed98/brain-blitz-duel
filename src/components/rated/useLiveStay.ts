/**
 * A ranked player who missed the start of a live game lost it, and has twenty seconds to come back or the match goes too
 * (docs/rated/live-ranked.md). With the room in sight again their page says they are here, and again until it is heard.
 */
import { useEffect } from "react";

const AGAIN_MS = 1_500;

/** `roomId`: the room to stay in; null when there is nothing to say. */
export function useLiveStay(roomId: string | null): void {
  useEffect(() => {
    if (!roomId) return;
    let timer = 0;
    let over = false;
    const say = async (): Promise<void> => {
      if (document.visibilityState !== "visible") return again();
      const { ratedStayFn } = await import("@/lib/rated/rated.functions");
      // An answer, either way, is the end of it: only a call that never got through is made again.
      await ratedStayFn({ data: { roomId } }).then(() => (over = true), again);
    };
    const again = (): void => {
      if (!over) timer = window.setTimeout(() => void say().catch(again), AGAIN_MS);
    };
    void say().catch(again);
    return () => {
      over = true;
      clearTimeout(timer);
    };
  }, [roomId]);
}
