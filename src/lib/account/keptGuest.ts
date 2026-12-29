/**
 * The guest a phone was playing as when it signed in to an account that already exists (27 Dec 2026; docs/accounts/README.md
 * "The guest left behind"). Nothing moves between players: the guest's rows stay on the guest's id. What used to be lost was
 * the way back, since a guest is only the sign-in on the phone and signing in replaced it. So that sign-in is kept here,
 * with the guest's nickname and (devicePerson.ts, under their id) what the phone had recorded for them, and signing out makes
 * the phone that guest again instead of a new one.
 *
 * Kept only on this phone, beside the sign-in Supabase itself keeps there. "Clear this phone" drops it.
 */
import { setAsidePlayer } from "./devicePerson";

export const KEPT_GUEST_KEY = "duelz-kept-guest:v1";
const NAME_KEY = "duelz_display_name";
const SESSION_KEY_RE = /^sb-.+-auth-token$/;

export interface KeptGuest {
  id: string;
  access: string;
  refresh: string;
  name: string | null;
  /** The guest's records have been put away for the account now signed in. */
  away: boolean;
}

function store(): Storage | null {
  try {
    return typeof window === "undefined" ? null : window.localStorage;
  } catch {
    return null;
  }
}

/** The guest signed in on this phone now, read from the phone alone; null for an account or nobody. */
export function guestSignedIn(): KeptGuest | null {
  const local = store();
  if (!local) return null;
  try {
    for (let i = 0; i < local.length; i++) {
      const key = local.key(i);
      if (!key || !SESSION_KEY_RE.test(key)) continue;
      const s = JSON.parse(local.getItem(key) ?? "null") as { access_token?: unknown; refresh_token?: unknown; user?: { id?: unknown; is_anonymous?: unknown } } | null;
      if (!s || s.user?.is_anonymous !== true || typeof s.user.id !== "string") continue;
      if (typeof s.access_token !== "string" || typeof s.refresh_token !== "string") continue;
      return { id: s.user.id, access: s.access_token, refresh: s.refresh_token, name: local.getItem(NAME_KEY), away: false };
    }
  } catch {
    /* unreadable: nobody to keep */
  }
  return null;
}

export function keptGuest(): KeptGuest | null {
  try {
    const k = JSON.parse(store()?.getItem(KEPT_GUEST_KEY) ?? "null") as Partial<KeptGuest> | null;
    if (!k || typeof k.id !== "string" || typeof k.access !== "string" || typeof k.refresh !== "string") return null;
    return { id: k.id, access: k.access, refresh: k.refresh, name: typeof k.name === "string" ? k.name : null, away: k.away === true };
  } catch {
    return null;
  }
}

/** Keeps this guest for later (the caller read them before the sign-in replaced them). */
export function keepGuest(guest: KeptGuest | null): void {
  if (!guest) return;
  try {
    store()?.setItem(KEPT_GUEST_KEY, JSON.stringify(guest));
  } catch {
    /* no room: the sign-in still works, as before this was kept */
  }
}

export function dropKeptGuest(): void {
  try {
    store()?.removeItem(KEPT_GUEST_KEY);
  } catch {
    /* storage blocked: nothing was kept */
  }
}

/** The player a sign-in link is for (its token's own id), or null when the address carries no sign-in. */
function linkPlayer(hash: string): string | null {
  const token = new URLSearchParams(hash.replace(/^#/, "")).get("access_token");
  if (!token) return null;
  try {
    const body = token.split(".")[1]!.replace(/-/g, "+").replace(/_/g, "/");
    const sub = (JSON.parse(atob(body)) as { sub?: unknown }).sub;
    return typeof sub === "string" ? sub : null;
  } catch {
    return null;
  }
}

/**
 * The email's link opened on this phone: Supabase reads the sign-in from the address the moment its client is made, so the
 * guest is kept before that (the root, first thing). A link that confirms this guest's own new account keeps nobody.
 */
export function keepGuestForLink(hash: string): void {
  if (!hash.includes("access_token=")) return;
  const who = linkPlayer(hash);
  const guest = guestSignedIn();
  if (who && guest && guest.id !== who) keepGuest(guest);
}

/** Someone is shown as signed in: a kept guest's records go away under their id; one who became this account, or never left, is forgotten. */
export function settleKeptGuest(playerNow: string | null): void {
  const kept = keptGuest();
  if (!kept || !playerNow) return;
  if (kept.id === playerNow) return dropKeptGuest();
  if (kept.away) return;
  setAsidePlayer(kept.id);
  keepGuest({ ...kept, away: true });
}

/**
 * Signs the kept guest back in (nobody is signed in on the phone). Their id; null when there is none, or the server has ended
 * their sign-in, and then they are dropped. Throws when it couldn't be asked: they are kept for the next try.
 */
export async function resumeKeptGuest(
  signIn: (tokens: { access_token: string; refresh_token: string }) => Promise<{ data: { user: { id: string } | null }; error: { status?: number | undefined; name?: string } | null }>,
): Promise<string | null> {
  const kept = keptGuest();
  if (!kept) return null;
  const { data, error } = await signIn({ access_token: kept.access, refresh_token: kept.refresh });
  if (error) {
    const refused = typeof error.status === "number" && error.status >= 400 && error.status < 500 && error.status !== 429;
    if (!refused) throw new Error("Couldn’t get started on this device. Try again.");
    dropKeptGuest();
    return null;
  }
  dropKeptGuest();
  return data.user?.id ?? null;
}
