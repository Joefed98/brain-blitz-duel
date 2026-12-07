/**
 * The room TV's guest sign-in, best effort (8 Dec 2026). The TV reads the room with only its code (tvViewFn, tvCardsFn and
 * tvReplayFn run with or without a sign-in, optionalAuth.ts), so a TV browser that can't make a guest (an older smart-TV
 * browser can't run Turnstile, so Supabase refuses the anonymous sign-in, or its token never comes) still shows the room.
 * A TV that can sign in does, as it always did: its polls then carry its token, which makes it the room's watcher, the
 * one whose live scores the database allows. Never throws, never blocks the view for more than `waitMs` (once), and tries
 * again after TV_SIGN_IN_RETRY_MS where it failed.
 */
import { ensureSession } from "@/lib/duel/session";
import { TV_SIGN_IN_RETRY_MS } from "./tv";

export interface TvSession {
  /** Waits at most `waitMs` for the sign-in the TV has under way (starting one if none); true when it is signed in. */
  settle(waitMs: number): Promise<boolean>;
  /** Starts the sign-in again if the last try failed long enough ago; never waits. */
  retryIfDue(): void;
}

export function createTvSession(deps: { signIn?: () => Promise<unknown>; now?: () => number; sleep?: (ms: number) => Promise<void> } = {}): TvSession {
  const signIn = deps.signIn ?? ensureSession;
  const now = deps.now ?? Date.now;
  const sleep = deps.sleep ?? ((ms) => new Promise<void>((resolve) => setTimeout(resolve, ms)));
  let attempt: Promise<boolean> | null = null;
  let failedAt: number | null = null;
  const start = (): Promise<boolean> => {
    failedAt = null;
    attempt = Promise.resolve()
      .then(() => signIn())
      .then(
        () => true,
        () => {
          failedAt = now();
          return false;
        },
      );
    return attempt;
  };
  return {
    settle(waitMs) {
      const under = attempt ?? start();
      return Promise.race([under, sleep(waitMs).then(() => false)]);
    },
    retryIfDue() {
      if (failedAt !== null && now() - failedAt >= TV_SIGN_IN_RETRY_MS) start();
    },
  };
}
