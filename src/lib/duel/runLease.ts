/**
 * One tab plays a round (journeys fixes, Dec 2026, B16). The Daily opened in a second tab used to open the same live
 * round there too, with no word, and a tab left idle could send its empty time-out over the real run (the server keeps
 * one answer). A tab that is playing a round writes a short "lease" for it in the phone's own storage and renews it every
 * couple of seconds; another tab that finds a fresh lease for the same round does not start it, and says where it is
 * open, with a button to play it here instead (which takes the lease; the first tab then stops). A lease nobody
 * renews (that tab was closed, or put to sleep) runs out on its own. Storage blocked: no lease, nothing changes.
 */
export const LEASE_KEY_PREFIX = "duelz-run-lease:v1:";
/** How often the playing tab renews its lease. */
export const LEASE_BEAT_MS = 2_000;
/** A lease nobody has renewed for this long is gone (a hidden tab's timers can run slow, so this is generous). */
export const LEASE_FRESH_MS = 20_000;

export interface Lease {
  /** The tab that holds it. */
  tab: string;
  /** When it last renewed (the phone's clock). */
  at: number;
}

/**
 * This tab's own name: kept for the tab's life (session storage), so a reload is still the same tab and never finds its
 * own old lease held "elsewhere"; a name of this page load alone where session storage is blocked.
 */
export const TAB_ID = ((): string => {
  const fresh = `t${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36)}`;
  try {
    if (typeof window === "undefined") return fresh;
    const kept = window.sessionStorage.getItem("duelz-tab-id:v1");
    if (kept) return kept;
    window.sessionStorage.setItem("duelz-tab-id:v1", fresh);
  } catch {
    // Blocked storage: this page load's own name.
  }
  return fresh;
})();

const keyFor = (roomId: string) => `${LEASE_KEY_PREFIX}${roomId}`;

function storage(): Storage | null {
  try {
    return typeof window === "undefined" ? null : window.localStorage;
  } catch {
    return null;
  }
}

export function readLease(roomId: string): Lease | null {
  try {
    const raw = storage()?.getItem(keyFor(roomId));
    if (!raw) return null;
    const value = JSON.parse(raw) as Partial<Lease> | null;
    return value && typeof value.tab === "string" && typeof value.at === "number" ? { tab: value.tab, at: value.at } : null;
  } catch {
    return null;
  }
}

/** Another tab holds a fresh lease on this round. */
export function heldElsewhere(roomId: string, tab: string = TAB_ID, now: number = Date.now()): boolean {
  const lease = readLease(roomId);
  return !!lease && lease.tab !== tab && now - lease.at < LEASE_FRESH_MS;
}

/** Takes (or renews) the lease for `tab`. */
export function claimLease(roomId: string, tab: string = TAB_ID, now: number = Date.now()): void {
  try {
    storage()?.setItem(keyFor(roomId), JSON.stringify({ tab, at: now } satisfies Lease));
  } catch {
    // Blocked or full storage: no lease, so nothing is ever held back.
  }
}

/** Lets go of the lease, if this tab holds it. */
export function releaseLease(roomId: string, tab: string = TAB_ID): void {
  try {
    if (readLease(roomId)?.tab === tab) storage()?.removeItem(keyFor(roomId));
  } catch {
    // Nothing to do.
  }
}
