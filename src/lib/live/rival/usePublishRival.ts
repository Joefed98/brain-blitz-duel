/** A ranked race's stage gives its player's place ten times a second while the room asks (own.ts); nothing otherwise. */
import { useEffect, useRef } from "react";

import { ownRunWanted, publishOwnPlace } from "./own";
import { RIVAL_SAMPLE_MS, type RivalRead } from "./rules";

export function usePublishRival(read: RivalRead | undefined, state: { readonly current: unknown }, on: boolean): void {
  const readRef = useRef(read);
  readRef.current = read;
  const live = on && !!read;
  useEffect(() => {
    if (!live) return;
    const tick = () => {
      if (!ownRunWanted()) return;
      try {
        publishOwnPlace(readRef.current?.(state.current) ?? null, (state.current as { tick?: number } | null)?.tick ?? 0);
      } catch {
        /* not ready: nothing published */
      }
    };
    const id = setInterval(tick, RIVAL_SAMPLE_MS);
    return () => clearInterval(id);
  }, [live, state]);
}
