/**
 * The phone's account state (10 Nov 2026, the sign-up screens; docs/accounts/README.md "Sign-up screens"): whether
 * this device is a guest, part-way through sign-up, or signed in, with the account's public look. A signed-in device
 * keeps a small copy (`duelz-account:v1`: username, colour, player number, founding; never an email, a date of birth
 * or a country) so screens can show the username from their first paint; the server's answer replaces it.
 *
 * Everything that decides goes through the backend (account.functions.ts, auth.ts); nothing here checks a rule.
 */
import { useEffect, useState, useSyncExternalStore } from "react";

import { setStoredName } from "@/lib/duel/session";

import { bringBackPlayer, dropEveryPlayer, putAwayPlayer } from "./devicePerson";
import { dropKeptGuest, keptGuest, settleKeptGuest } from "./keptGuest";
import type { AccountStatus, AccountView } from "./account.server";
import type { SaveProgressFrom, SaveProgressMethod, SaveProgressPrompt } from "./saveProgress";
import { checkOverride } from "@/lib/checkOverride";

export const ACCOUNT_CACHE_KEY = "duelz-account:v1";

export interface AccountCard {
  username: string;
  colour: number;
  playerNumber: number;
  founding: boolean;
}

export type PhoneAccount =
  | { kind: "unknown" }
  | { kind: "guest"; userId: string | null }
  | { kind: "incomplete"; userId: string; email: string | null }
  | (AccountView & { email: string | null });

function store(): Storage | null {
  try {
    return typeof window !== "undefined" ? window.localStorage : null;
  } catch {
    return null;
  }
}

/** The device's copy of its account's card, or null for a guest. */
export function cachedAccount(): AccountCard | null {
  try {
    const raw = store()?.getItem(ACCOUNT_CACHE_KEY);
    if (!raw) return null;
    const p = JSON.parse(raw) as Partial<AccountCard>;
    if (typeof p.username !== "string" || !p.username) return null;
    return {
      username: p.username,
      colour: Number.isInteger(p.colour) ? (p.colour as number) : 0,
      playerNumber: Number.isInteger(p.playerNumber) ? (p.playerNumber as number) : 0,
      founding: p.founding === true,
    };
  } catch {
    return null;
  }
}

function writeCache(card: AccountCard | null): void {
  try {
    if (card) store()?.setItem(ACCOUNT_CACHE_KEY, JSON.stringify(card));
    else store()?.removeItem(ACCOUNT_CACHE_KEY);
  } catch {
    /* storage blocked */
  }
}

const initial: PhoneAccount = { kind: "unknown" };
let current: PhoneAccount = initial;
let loading: Promise<PhoneAccount> | null = null;
/** Goes up at each sign-out: an answer asked for before it is never shown after it. */
let signOuts = 0;
const listeners = new Set<(a: PhoneAccount) => void>();

function publish(next: PhoneAccount): PhoneAccount {
  current = next;
  if (next.kind === "account") {
    // The guest this phone was, if it has just signed in over one: their records first, then this player's own.
    settleKeptGuest(next.userId);
    bringBackPlayer(next.userId);
    writeCache({ username: next.username, colour: next.colour, playerNumber: next.playerNumber, founding: next.founding });
    // Name boxes show the username (the server stores it whatever is typed: playerName.server.ts).
    setStoredName(next.username);
  } else if (next.kind !== "unknown") {
    if (next.kind === "incomplete") settleKeptGuest(next.userId);
    else if (next.userId && keptGuest()?.id === next.userId) dropKeptGuest();
    writeCache(null);
  }
  for (const fn of listeners) fn(next);
  return next;
}

async function client() {
  const { supabase } = await import("@/integrations/supabase/client");
  return supabase;
}

/** Reads the device's account state now (a guest's is answered by its session alone, with no server call). */
export function refreshAccount(): Promise<PhoneAccount> {
  listenForSignOuts();
  const asked = signOuts;
  /** A signed-in phone whose answer didn't come: never shown as a guest's; asked again when a screen opens or signal returns. */
  const unanswered = (): PhoneAccount => {
    loading = null;
    return current;
  };
  const reading = (async (): Promise<PhoneAccount> => {
    try {
      const supabase = await client();
      const signedIn = () => cachedAccount() !== null;
      if (window.navigator?.onLine === false && signedIn()) return unanswered();
      const { data, error } = await supabase.auth.getSession();
      if (asked !== signOuts) return current;
      if (error && signedIn()) return unanswered();
      const user = data.session?.user ?? null;
      if (!user || user.is_anonymous !== false) return publish({ kind: "guest", userId: user?.id ?? null });
      const { accountStatusFn } = await import("./account.functions");
      const status = (await accountStatusFn()) as AccountStatus | { ok: false; message: string };
      if (asked !== signOuts) return current;
      const email = user.email ?? null;
      if ("ok" in status) return unanswered();
      if (status.kind === "account") return publish({ ...status, email });
      if (status.kind === "incomplete") return publish({ kind: "incomplete", userId: user.id, email });
      return publish({ kind: "guest", userId: user.id });
    } catch {
      if (asked !== signOuts) return current;
      if (cachedAccount()) return unanswered();
      return current.kind === "unknown" ? publish({ kind: "guest", userId: null }) : current;
    }
  })();
  loading = reading;
  return reading;
}

export function accountNow(): PhoneAccount {
  return current;
}

/** Sets the state from an answer the screens already hold (sign-up completed, a username changed). */
export function setAccount(view: AccountView, email: string | null): void {
  publish({ ...view, email });
}

/** What the screens say when a kept account couldn't be kept: the deletion still stands. */
export const NOT_KEPT = "That didn’t work, so your account is still set to be deleted. Try again.";

/** "Keep my account": the server cancels the deletion. The account as it is now, or null when it couldn't be cancelled. */
export async function keepAccount(): Promise<AccountView | null> {
  try {
    const { cancelAccountDeletionFn } = await import("./account.functions");
    const res = (await cancelAccountDeletionFn()) as AccountView | { ok: false; message: string };
    if ("ok" in res) return null;
    setAccount(res, "email" in current ? current.email : null);
    return res;
  } catch {
    return null;
  }
}

function subscribeAccount(notify: () => void) {
  listeners.add(notify);
  if (current.kind === "unknown") void (loading ?? refreshAccount());
  return () => {
    listeners.delete(notify);
  };
}

/** A parent can finish reading the guest before a child hydrates. That
 * child must first match the server's pending card, even on a fast reply. */
export function useAccount(): PhoneAccount {
  return useSyncExternalStore(subscribeAccount, accountNow, () => initial);
}

/**
 * The username a signed-in device plays under (shown in name boxes instead of a typed name), or null for a guest.
 * Read from the device's copy after mount, then from the server's answer.
 */
export function useAccountName(): string | null {
  const account = useAccount();
  const [cached, setCached] = useState<string | null>(null);
  useEffect(() => {
    setCached(cachedAccount()?.username ?? null);
  }, []);
  if (account.kind === "account") return account.username;
  if (account.kind === "unknown") return cached;
  return null;
}

/** The mark the other tabs see when this phone signs out (its time, nothing else). */
export const SIGNED_OUT_KEY = "duelz-signed-out:v1";
let listening = false;
function listenForSignOuts(): void {
  if (listening || typeof window === "undefined" || typeof window.addEventListener !== "function") return;
  listening = true;
  // Another tab signed out: this one starts again, so nothing of that player stays on its screen.
  window.addEventListener("storage", (e) => {
    if (e.key === SIGNED_OUT_KEY && e.newValue) window.location.reload();
  });
  window.addEventListener("online", () => {
    if (current.kind === "unknown") void refreshAccount();
  });
}

/** Whose session this phone has stored (read without the network), or null. */
async function savedUserId(): Promise<string | null> {
  try {
    const key = ((await client()).auth as unknown as { storageKey?: string }).storageKey;
    const id = (JSON.parse((key && store()?.getItem(key)) || "{}") as { user?: { id?: unknown } }).user?.id;
    return typeof id === "string" ? id : null;
  } catch {
    return null;
  }
}

/** `work`, given up on after a while: signing out never waits on a server that doesn't answer. */
const within = (work: Promise<unknown>, ms: number) => Promise.race([work, new Promise((done) => setTimeout(done, ms))]);
const BEST_EFFORT_MS = 4000;

/**
 * Signs this device out (26 Dec 2026): notifications and the event first (best effort), then the session. Only once
 * that is gone from the phone are the player's records put away (devicePerson.ts), the other tabs told and a guest
 * shown: the one this phone was before it signed in (keptGuest.ts), else a new one. False when the session couldn't be
 * removed: the phone is still signed in, and shows it.
 */
export async function signOutAccount(toGuest = true): Promise<boolean> {
  const player = (current.kind !== "unknown" ? current.userId : null) ?? (await savedUserId());
  // Phone notifications (B2): this device's subscription goes first, while the session can still remove it.
  try {
    const { forgetPushOnSignOut } = await import("@/lib/push/pushDevice");
    await within(forgetPushOnSignOut(), BEST_EFFORT_MS);
  } catch {
    /* best effort */
  }
  try {
    const { noteSignOutFn } = await import("./account.functions");
    await within(noteSignOutFn(), BEST_EFFORT_MS);
  } catch {
    /* best effort */
  }
  const { signOutDevice } = await import("./auth");
  const { ok } = await signOutDevice();
  if (!ok) return false;
  signOuts++;
  putAwayPlayer(player);
  // The guest this phone was before that sign-in: their records and name now, their sign-in at the next ensureSession.
  const guest = toGuest ? keptGuest() : null;
  if (guest) {
    bringBackPlayer(guest.id);
    if (guest.name) setStoredName(guest.name);
  } else dropKeptGuest();
  try {
    store()?.setItem(SIGNED_OUT_KEY, String(Date.now()));
  } catch {
    /* storage blocked: the other tabs learn of it from Supabase */
  }
  loading = null;
  publish({ kind: "guest", userId: null });
  return true;
}

/**
 * Settings' "Clear this phone" (26 Dec 2026): signs out, then drops every player's records and the rounds played offline
 * that were still waiting to be sent. The phone's own settings and the age refusal stay. False: nothing was cleared.
 */
export async function clearThisPhone(): Promise<boolean> {
  if (!(await signOutAccount(false))) return false;
  dropEveryPlayer();
  const { emptyOfflineStores } = await import("@/lib/offline/db");
  await emptyOfflineStores();
  return true;
}

/** Checks only: this page as if just opened. */
export function resetAccountForChecks(): void {
  current = { kind: "unknown" };
  loading = null;
}

/* ------------------------------------------------------------------ save-your-progress events */

/** Records one of the prompt's three events in the background (never under automation unless a check allows it). */
export function recordSaveProgress(
  event: "save_progress_shown" | "save_progress_tapped" | "save_progress_dismissed",
  props: { prompt: SaveProgressPrompt; from?: SaveProgressFrom; method?: SaveProgressMethod },
): void {
  if (typeof window === "undefined") return;
  if (navigator.webdriver && !checkOverride("__DUELZ_ALLOW_ANALYTICS__")) return;
  void (async () => {
    try {
      const { recordSaveProgressFn } = await import("./saveProgress.functions");
      await recordSaveProgressFn({ data: { event, ...props } });
    } catch {
      /* fire and forget */
    }
  })();
}
