import { useEffect, useState } from "react";

import { useOfflineVersion } from "@/lib/offline/events";
import { useOnline } from "@/lib/offline/online";
import { packCounts } from "@/lib/offline/packs";

/**
 * Whether any Practice game is saved on this phone, so a message with no connection never promises one that can't start
 * (24 Dec 2026). Read only with no connection: "unread" before that and until the store answers, null if it can't be read.
 */
export function useAnySaved(): boolean | null | "unread" {
  const online = useOnline();
  const version = useOfflineVersion();
  const [saved, setSaved] = useState<boolean | null | "unread">("unread");
  useEffect(() => {
    if (online) return;
    let live = true;
    void packCounts().then(
      (counts) => {
        if (live) setSaved(Object.values(counts).some((n) => (n ?? 0) > 0));
      },
      () => {
        if (live) setSaved(null);
      },
    );
    return () => {
      live = false;
    };
  }, [online, version]);
  return online ? "unread" : saved;
}
