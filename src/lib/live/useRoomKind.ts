import { useEffect, useState } from "react";

import type { RoomKind } from "./stakes";

/**
 * The room's kind for the stakes line (roomKindFn), asked once per room and game while `enabled`. Undefined until it
 * answers; null when it can't say (then the line is not drawn). Under browser automation nothing is asked unless a page
 * sets `window.__DUELZ_ROOM_KIND__` (checks stand in with it; ignored in a production build).
 */
export function useRoomKind(roomId: string | null, gameKey: string, enabled: boolean): RoomKind | null | undefined {
  const [kind, setKind] = useState<{ key: string; value: RoomKind | null } | null>(null);
  const key = `${roomId ?? ""}:${gameKey}`;
  useEffect(() => {
    if (!enabled || !roomId || kind?.key === key) return;
    let cancelled = false;
    const done = (value: RoomKind | null) => {
      if (!cancelled) setKind({ key, value });
    };
    const stand = typeof window !== "undefined" ? (window as unknown as { __DUELZ_ROOM_KIND__?: RoomKind | null }).__DUELZ_ROOM_KIND__ : undefined;
    if (stand !== undefined && !import.meta.env.PROD) {
      done(stand);
      return;
    }
    if (typeof navigator !== "undefined" && navigator.webdriver) {
      done(null);
      return;
    }
    void import("./roomFormat.functions")
      .then(({ roomKindFn }) => roomKindFn({ data: { roomId } }))
      .then((value) => done(value ?? null))
      .catch(() => done(null));
    return () => {
      cancelled = true;
    };
  }, [enabled, roomId, key, kind?.key]);
  return kind?.key === key ? kind.value : undefined;
}
