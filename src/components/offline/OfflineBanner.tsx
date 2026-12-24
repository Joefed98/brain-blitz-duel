import { Icon } from "@/design/components";

import { useAnySaved } from "./useAnySaved";

/**
 * The slim offline banner (offline practice, 31 Oct 2026): in the markup of every page screen, shown by CSS
 * only while <html data-offline> is set (polish-layout/offline.css), so it never pops in from a script or
 * moves the page when it isn't needed. Never on a game screen. It promises Practice only when a game is saved on this
 * phone (24 Dec 2026): until the phone's store has been read (`data-known`) its words keep their place unseen.
 */
export function OfflineBanner() {
  const saved = useAnySaved();
  return (
    <div data-offline-banner role="status" className="of-banner" {...(saved === "unread" ? {} : { "data-known": "" })}>
      <Icon name="offline" size={18} className="-m-px shrink-0" />
      <span>{saved === null ? "You’re offline." : saved ? "You’re offline. Practice still works." : "You’re offline. No games saved yet."}</span>
    </div>
  );
}
