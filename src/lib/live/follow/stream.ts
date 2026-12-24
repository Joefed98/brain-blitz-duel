/**
 * The followed phone's side of Follow (stage 3 PR 8): while at least one finished player follows this phone (the race feed's
 * watchers, follow/state.ts), its input log goes out on its own Follow topic (room-follow-<room id>:<round>:<seat>): the
 * whole log when a new watcher arrives (and every FOLLOW_RESEND_MS, so a missed chunk is made up), then what is new every
 * FOLLOW_BATCH_MS. Nothing is sent while nobody watches, in the room's last round (no Follow topic exists), from the hidden
 * finish on (a rated or tournament game's last 20 %), or while the page is hidden (the channel's own rule). Display only:
 * the log read is the stage's own (follow/log.ts), never changed; the server grades the log the phone submits, as always.
 *
 * The opener, the clock and the log are injected, so follow-check drives it with no network.
 */
import { FOLLOW_BATCH_MS, FOLLOW_HZ } from "../budget";
import { liveDark } from "../finalRound";
import { createLiveChannel, type ChannelOpener, type LiveChannel, type LiveClock } from "../liveChannel";
import { followTopic } from "../topics";
import type { FollowLog } from "./log";
import { followChunks, FOLLOW_RESEND_MS } from "./wire";

export interface FollowStreamInput {
  roomId: string;
  round: number;
  roundCount: number;
  /** This phone's seat (player slot). */
  seat: number;
  /** A rated or tournament game's hidden final 20 % starts here (server ms); null in an ordinary room. */
  quietFromMs: number | null;
  /** Whether nobody may look on in this round (../lastRound.ts); left out: the last round. */
  dark?: boolean;
}

export interface FollowStreamDeps {
  opener: ChannelOpener | null;
  clock: LiveClock;
  serverNow(): number;
  readLog(): FollowLog | null;
  /** The seats following this phone now. */
  watchers(): readonly string[];
}

/** The event name Follow chunks travel under. */
export const FOLLOW_EVENT = "follow";

/** Starts the stream for one round. Returns the stop. */
export function startFollowStream(input: FollowStreamInput, deps: FollowStreamDeps): () => void {
  const topic = (input.dark ?? liveDark(input.round, input.roundCount)) ? null : followTopic(input.roomId, input.round, false, input.seat);
  let channel: LiveChannel | null = null;
  let sent = 0;
  let lastFull = -Infinity;
  let known = new Set<string>();
  let stopped = false;
  let timer: unknown = null;
  const seat = String(input.seat);
  const close = () => {
    channel?.stop();
    channel = null;
    known = new Set();
    sent = 0;
  };
  const batch = () => {
    timer = null;
    if (stopped) return;
    const quiet = input.quietFromMs !== null && deps.serverNow() >= input.quietFromMs;
    const watchers = deps.watchers();
    if (!topic || !deps.opener || quiet || watchers.length === 0) {
      close();
    } else {
      if (!channel)
        channel = createLiveChannel({ topic, event: FOLLOW_EVENT, hz: FOLLOW_HZ, scoreMax: 0, opener: deps.opener, clock: deps.clock, onMessage: () => {} });
      const log = deps.readLog();
      const now = deps.clock.now();
      const fresh = watchers.some((w) => !known.has(w));
      known = new Set(watchers);
      if (log && channel.status === "live") {
        const from = fresh || now - lastFull >= FOLLOW_RESEND_MS ? 0 : sent;
        if (from === 0) lastFull = now;
        for (const chunk of followChunks(seat, log, from, deps.serverNow())) channel.sendNow(chunk);
        sent = log.taps !== undefined ? log.taps.length : (log.events?.length ?? 0);
      } else if (fresh) {
        // Not joined yet: the next batch starts from the beginning.
        known = new Set();
      }
    }
    timer = deps.clock.setTimeout(batch, FOLLOW_BATCH_MS);
  };
  batch();
  return () => {
    if (stopped) return;
    stopped = true;
    if (timer !== null) deps.clock.clearTimeout(timer);
    close();
  };
}
