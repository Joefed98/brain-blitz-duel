/**
 * The event feed on the phone (docs/event-feed.md): one answer in memory, shared by Home's line, Compete's panel and the
 * page. Asked for only once the page has painted and the phone is idle, so it is never part of a first load; asked again
 * when one of them opens, or the app comes back, more than FEED_FRESH_MS after the last answer. No timer polls.
 *
 * A guest is asked for only if the device already has a session: the feed never makes one. The device stores only whether
 * the last answer had a line (playCards.ts `feed`), never a name.
 */
import { useEffect, useState } from "react";

import { onPageVisibility } from "@/lib/battery";
import { readPlayCards, writePlayCards } from "@/lib/playCards";

import type { Feed } from "./feed";

export const FEED_FRESH_MS = 120_000;
/** The longest the first ask waits for an idle moment. */
const IDLE_WAIT_MS = 2000;

export interface FeedState {
  /** False until the first answer (or that there is none) is known. */
  settled: boolean;
  feed: Feed | null;
}

let held: { account: string; feed: Feed | null; at: number } | null = null;
let asking: { account: string; promise: Promise<Feed | null> } | null = null;

/** The device's session's user, if it has one. */
async function sessionUser(): Promise<string | null> {
  const { supabase } = await import("@/integrations/supabase/client");
  const { data } = await supabase.auth.getSession();
  return data.session?.user.id ?? null;
}

function ask(account: string): Promise<Feed | null> {
  if (asking?.account === account) return asking.promise;
  const promise = (async (): Promise<Feed | null> => {
    const before = held?.account === account ? held.feed : null;
    try {
      if (account === GUEST && !(await sessionUser())) return null;
      const { eventFeedFn } = await import("./feed.functions");
      const answer = await eventFeedFn();
      if (!answer || "busy" in answer) return before;
      held = { account, feed: answer.feed, at: Date.now() };
      const has = !!answer.feed?.rows.length;
      if (readPlayCards().feed !== has) writePlayCards({ feed: has });
      return answer.feed;
    } catch {
      return before;
    }
  })().finally(() => {
    if (asking?.promise === promise) asking = null;
  });
  asking = { account, promise };
  return promise;
}

const GUEST = "guest";

/** Runs once the page has painted and the phone is idle; answers a way to cancel. */
function whenIdle(run: () => void): () => void {
  if (typeof window.requestIdleCallback === "function") {
    const id = window.requestIdleCallback(run, { timeout: IDLE_WAIT_MS });
    return () => window.cancelIdleCallback(id);
  }
  const id = window.setTimeout(run, 600);
  return () => window.clearTimeout(id);
}

/** The feed for this account (`accountId`), a guest's (`null`), and nothing yet while the account is unknown (`undefined`). */
export function useFeed(accountId: string | null | undefined): FeedState {
  const account = accountId === undefined ? null : (accountId ?? GUEST);
  const known = account !== null && held?.account === account ? held : null;
  const [state, setState] = useState<FeedState>({ settled: !!known, feed: known?.feed ?? null });
  useEffect(() => {
    if (account === null) return;
    let live = true;
    const mine = held?.account === account ? held : null;
    setState({ settled: !!mine, feed: mine?.feed ?? null });
    let cancel = () => {};
    const refresh = () => {
      if (held?.account === account && Date.now() - held.at < FEED_FRESH_MS) return;
      cancel();
      cancel = whenIdle(() => {
        void ask(account).then((feed) => {
          if (live) setState({ settled: true, feed });
        });
      });
    };
    refresh();
    const stop = onPageVisibility((hidden) => {
      if (!hidden) refresh();
    });
    return () => {
      live = false;
      cancel();
      stop();
    };
  }, [account]);
  return state;
}
