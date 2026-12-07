import { createClient } from "@supabase/supabase-js";
import { createMiddleware } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";

/**
 * Optional sign-in for the room TV's reads (tvViewFn, tvCardsFn, tvReplayFn). The TV never plays and sends only its code,
 * and a TV's browser may not be able to make the guest that requireSupabaseAuth needs (an older smart-TV browser can't run
 * Turnstile, so Supabase refuses the anonymous sign-in): the TV code is the secret, and the per-network and per-code limits
 * stop guessing. So these calls run with or without a bearer token:
 *  - a valid token: `userId` is the signed-in device, exactly as requireSupabaseAuth gives it (the watcher whose own live
 *    topic read the TV's branch of room_topic_allowed allows; the per-device limit);
 *  - none, or one that doesn't check out (an expired token never fails a TV): `userId` is undefined.
 * Nothing a caller sends names a user: the id comes only from a verified token. tvCodeFn, the phone in the lobby, keeps
 * requireSupabaseAuth.
 */
export const optionalSupabaseAuth = createMiddleware({ type: "function" }).server(async ({ next }) => {
  return next({ context: { userId: await verifiedUserId() } });
});

async function verifiedUserId(): Promise<string | undefined> {
  const header = getRequest()?.headers?.get("authorization");
  if (!header || !header.startsWith("Bearer ")) return undefined;
  const token = header.slice("Bearer ".length);
  if (token.split(".").length !== 3) return undefined;
  const url = process.env["SUPABASE_URL"];
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"];
  if (!url || !key) return undefined;
  try {
    // The same client and the same getClaims check as requireSupabaseAuth (the key goes in the apikey header; a new-style
    // opaque key is never sent as a bearer).
    const opaque = key.startsWith("sb_publishable_") || key.startsWith("sb_secret_");
    const client = createClient(url, key, {
      global: {
        fetch: (input, init) => {
          const headers = new Headers(typeof Request !== "undefined" && input instanceof Request ? input.headers : undefined);
          if (init?.headers) new Headers(init.headers).forEach((value, name) => headers.set(name, value));
          if (opaque && headers.get("Authorization") === `Bearer ${key}`) headers.delete("Authorization");
          headers.set("apikey", key);
          return fetch(input, { ...init, headers });
        },
      },
      auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
    });
    const { data, error } = await client.auth.getClaims(token);
    const sub = data?.claims?.sub;
    return !error && typeof sub === "string" && sub ? sub : undefined;
  } catch {
    return undefined;
  }
}
