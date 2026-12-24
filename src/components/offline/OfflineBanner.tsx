import { useEffect, useState } from "react";

import { Icon } from "@/design/components";
import { useOfflineVersion } from "@/lib/offline/events";
import { useOnline } from "@/lib/offline/online";
import { packCounts } from "@/lib/offline/packs";

/** Whether any Practice game is saved on this phone: null until its store has been read (only ever with no connection). */
function useAnySaved(): boolean | null {
  const online = useOnline();
  const version = useOfflineVersion();
  const [saved, setSaved] = useState<boolean | null>(null);
  useEffect(() => {
    if (online) return;
    let live = true;
    void packCounts().then(
      (counts) => {
        if (live) setSaved(Object.values(counts).some((n) => (n ?? 0) > 0));
      },
      () => undefined,
    );
    return () => {
      live = false;
    };
  }, [online, version]);
  return saved;
}

/**
 * The slim offline banner (offline practice, 31 Oct 2026): in the markup of every page screen, shown by CSS
 * only while <html data-offline> is set (polish-layout/offline.css), so it never pops in from a script or
 * moves the page when it isn't needed. Never on a game screen. It promises Practice only when a game is saved on this
 * phone (24 Dec 2026).
 */
export function OfflineBanner() {
  const saved = useAnySaved();
  return (
    <div data-offline-banner role="status" className="of-banner">
      <Icon name="offline" size={18} className="-m-px shrink-0" />
      <span>{saved === null ? "You’re offline." : saved ? "You’re offline. Practice still works." : "You’re offline. No games saved yet."}</span>
    </div>
  );
}
