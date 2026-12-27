import { supabase } from "@/integrations/supabase/client";

const NAME_KEY = "duelz_display_name";

/**
 * Every device gets a real auth identity through anonymous sign-in, kept in
 * the normal Supabase auth storage so a refresh keeps the same `auth.uid()`.
 *
 * When email / Google sign-in is added later, the same anonymous user can be
 * upgraded in place with `supabase.auth.linkIdentity()` or
 * `supabase.auth.updateUser({ email, password })` — the user id, and therefore
 * every `duel_players.user_id` row, stays the same.
 */
let pending: Promise<string> | null = null;

export async function ensureSession(): Promise<string> {
  let { data, error } = await supabase.auth.getSession();
  // A sign-in that couldn't be refreshed (no signal) is still this phone's: no new guest over it. One the server ended
  // is removed by the first read, so the second answers "nobody" with no error (26 Dec 2026).
  if (error) ({ data, error } = await supabase.auth.getSession());
  if (error) throw new Error("Couldn’t get started on this device. Try again.");
  const existing = data.session?.user?.id;
  if (existing) return existing;

  pending ??= (async () => {
    // The guest this phone was before it signed in to an account (lib/account/keptGuest.ts), if it was one: never a new
    // guest in their place, unless the server has ended their sign-in.
    const { resumeKeptGuest } = await import("@/lib/account/keptGuest");
    const resumed = await resumeKeptGuest((tokens) => supabase.auth.setSession(tokens));
    if (resumed) return resumed;
    // Safety (10 Nov 2026, docs/moderation.md): with Turnstile on, Supabase Auth's captcha protection checks this
    // token before it makes the guest. Off (no site key): no token, exactly as before.
    const { getTurnstileToken, turnstileEnabled } = await import("@/lib/safety/turnstile");
    const captchaToken = turnstileEnabled() ? await getTurnstileToken("guest") : null;
    const { data: signedIn, error } = captchaToken
      ? await supabase.auth.signInAnonymously({ options: { captchaToken } })
      : await supabase.auth.signInAnonymously();
    if (error || !signedIn.user) {
      throw new Error("Couldn’t get started on this device. Try again.");
    }
    return signedIn.user.id;
    // Shared only while it is being made: after a sign-out the next call makes a new guest, never answers the last id.
  })().finally(() => (pending = null));

  return pending;
}

/**
 * The signal is back: the next read of the sign-in renews it for real (27 Dec 2026). auth-js answers a renewal that failed with
 * no signal from memory for 60 s (its `lastRefreshFailure`), signal or not, so waiting rounds weren't sent. The field is
 * auth-js's own and has no public way in; if a later version drops it, this does nothing and install.ts's later tries remain.
 */
export function forgetFailedRenewal(): void {
  const auth = supabase.auth as unknown as { lastRefreshFailure?: unknown };
  if (auth.lastRefreshFailure) auth.lastRefreshFailure = null;
}

export async function currentUserId(): Promise<string | null> {
  const { data } = await supabase.auth.getSession();
  return data.session?.user?.id ?? null;
}

export function getStoredName(): string {
  if (typeof window === "undefined") return "";
  return window.localStorage.getItem(NAME_KEY) ?? "";
}

export function setStoredName(name: string): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(NAME_KEY, name);
}
