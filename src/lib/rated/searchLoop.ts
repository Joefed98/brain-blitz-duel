/**
 * One ranked search, asked about once a second until it ends (27 Dec 2026). It always ends: a match, nobody free after
 * SEARCH_LIMIT_MS, a connection lost for SEARCH_LOST_MS, a search the server has closed, or Cancel (null). Whatever ends it
 * leaves the server's queue. The server makes the match; this only asks (w3Binding.ts hands it the server's own calls).
 */
import type { Refused, SearchProgress } from "./backend";
import { RECORDED_AFTER_MS, SEARCH_LIMIT_MS, SEARCH_LOST_MS } from "./matchmaking";

/** A match on offer, waiting for both players (docs/rated/accept.md). */
export interface OfferedMatch<M> {
  state: "offer";
  match: M;
  endsAtMs: number;
  iAccepted: boolean;
  theyAccepted: boolean;
}
type Answer<M> = OfferedMatch<M> | { state: "idle" } | { state: "found"; match: M } | { state: "searching"; waitedMs: number; band: number; recorded?: "none" | undefined };

export interface SearchPort<M> {
  /** The server's answer; "busy" when it asked to be left alone a moment. Throws when it couldn't be reached. */
  poll: () => Promise<Answer<M> | "busy">;
  leave: () => Promise<unknown>;
  sleep: (ms: number) => Promise<void>;
  now: () => number;
  /** A match on offer as it stands at each answer, and null the moment it is over and the search goes on. */
  offer?: (offer: OfferedMatch<M> | null) => void;
}

const NOBODY: Refused = { ok: false, nobody: true, message: "Nobody your level is searching at the moment." };
const MISSED: Refused = { ok: false, missed: true, message: "You didn’t accept in time, so the search has stopped. You can search again in a minute or so." };
const STOPPED: Refused = { ok: false, message: "The search stopped. Try again." };
const LOST: Refused = { ok: false, message: "We lost the connection, so the search stopped. Try again when you’re back online." };

/** The longest a new search waits for the one before it to have left the queue (a phone with no signal). */
export const LEAVING_MS = 4_000;
let leaving: Promise<unknown> = Promise.resolve();

/**
 * One search at a time from this phone (2 Jan 2027, the fault hunt). A search that is cancelled leaves the server's queue a
 * moment later, and a player has one place in it: a second search begun in that moment lost its place to the first one's
 * goodbye ("The search stopped") or met it still there ("Couldn't find a match"). `run` joins once the last has gone.
 */
export function afterLastSearch<T>(run: () => Promise<T>, signal: AbortSignal): Promise<T | null> {
  const before = leaving;
  const mine = (async () => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    await Promise.race([before, new Promise((r) => (timer = setTimeout(r, LEAVING_MS)))]);
    clearTimeout(timer);
    return signal.aborted ? null : run();
  })();
  leaving = mine.catch(() => undefined);
  return mine;
}

export async function searchUntilOver<M>(port: SearchPort<M>, progress: (p: SearchProgress) => void, signal: AbortSignal): Promise<{ match: M } | Refused | null> {
  let heardAt = port.now();
  let last: SearchProgress | null = null;
  let left = false;
  let offered: OfferedMatch<M> | null = null;
  while (!signal.aborted) {
    const answer = await port.poll().catch(() => null);
    if (signal.aborted) break;
    if (answer === null) {
      const silentMs = port.now() - heardAt;
      if (silentMs >= SEARCH_LOST_MS) {
        await port.leave().catch(() => null);
        return LOST;
      }
      if (last && silentMs >= 2_000) progress({ ...last, elapsedMs: last.elapsedMs + silentMs, reconnecting: true });
    } else {
      heardAt = port.now();
      if (answer !== "busy") {
        if (answer.state === "found") return { match: answer.match };
        if (answer.state === "offer") {
          offered = answer;
          port.offer?.(answer);
          await port.sleep(1_000);
          continue;
        }
        if (answer.state === "idle") return left ? NOBODY : offered && !offered.iAccepted ? MISSED : STOPPED;
        if (offered) port.offer?.(null);
        offered = null;
        last = { elapsedMs: answer.waitedMs, range: answer.band, recordedAfterMs: RECORDED_AFTER_MS, noRecorded: answer.recorded === "none" };
        progress(last);
        if (answer.waitedMs >= SEARCH_LIMIT_MS) {
          // Leaving never takes a player out of a match just made for them, so the server is asked once more: idle means
          // nobody came, found means someone did at the last moment.
          left = await port.leave().then(
            () => true,
            () => left,
          );
        }
      }
    }
    await port.sleep(1_000);
  }
  await port.leave().catch(() => null);
  return null;
}
