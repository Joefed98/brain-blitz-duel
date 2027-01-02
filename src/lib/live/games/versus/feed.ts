/** The line from the match (or its replay) to the board: one loop reads the game, every board hears each look once. */
import { useEffect, useRef, useState } from "react";
import type { Feed, Look } from "./spec";

export class LookFeed<S> implements Feed<S> {
  look: Look<S> | null = null;
  private readonly listeners = new Set<(look: Look<S>) => void>();
  on(listen: (look: Look<S>) => void): () => void {
    this.listeners.add(listen);
    if (this.look) listen(this.look);
    return () => void this.listeners.delete(listen);
  }
  give(look: Look<S>): void {
    this.look = look;
    for (const listen of this.listeners) listen(look);
  }
}

/** What a board of ordinary elements shows: read from each look, and set only when it has changed. */
export function useLook<S, T>(feed: Feed<S>, read: (look: Look<S>) => T): T | null {
  const reading = useRef(read);
  reading.current = read;
  const [shown, setShown] = useState<T | null>(() => (feed.look ? read(feed.look) : null));
  useEffect(() => {
    let last = "";
    return feed.on((look) => {
      const next = reading.current(look);
      const key = JSON.stringify(next);
      if (key === last) return;
      last = key;
      setShown(next);
    });
  }, [feed]);
  return shown;
}
