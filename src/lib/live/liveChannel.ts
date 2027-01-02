/**
 * One live channel (stage 3 PR 1, 30 Nov 2026; docs/live/README.md): a private Realtime broadcast channel on one of the
 * live topics (topics.ts), sending at the room's budget (budget.ts) and handing every received payload to the caller,
 * who decodes it (packet.ts). Nothing in a round waits for it: a dropped channel is rejoined in the background, and the
 * caller is told "paused" after PAUSED_AFTER_MS so the strip can say so.
 *
 *  - Sends are coalesced: the latest values win, a moment (`m`) or a Follow note (`f`) is kept until it has gone out, and
 *    at most one message leaves per interval of the current rate. Nothing is sent while the page is hidden.
 *  - An "error" answer to a send is read as Supabase's rate limit: the rate halves (RateGovernor) and recovers later.
 *  - The channel is always private (`private: true`); the database decides who may join and send
 *    (public.room_topic_allowed).
 *
 * The opener and the clock are injected, so checks drive it with no network and no real time. Nothing here is mounted
 * yet: PR 2 onwards use it.
 */
import { PAUSED_AFTER_MS, RateGovernor, resubscribeDelay } from "./budget";
import { encodePacket, type LivePacket } from "./packet";

export interface ChannelLike {
  on(type: "broadcast", filter: { event: string }, cb: (message: { payload?: unknown }) => void): ChannelLike;
  subscribe(cb?: (status: string) => void): unknown;
  send(message: { type: "broadcast"; event: string; payload: unknown }): Promise<unknown>;
}

export interface ChannelOpener {
  /** Opens a private broadcast channel on `topic` (not yet subscribed). */
  open(topic: string, options: { private: true; self: false }): ChannelLike;
  close(channel: ChannelLike): void;
}

export interface LiveClock {
  now(): number;
  setTimeout(fn: () => void, ms: number): unknown;
  clearTimeout(handle: unknown): void;
}

export type LiveStatus = "connecting" | "live" | "paused" | "stopped";

export interface LiveChannelOptions {
  topic: string;
  /** The broadcast event name on the topic. */
  event: string;
  /** Sends a second at full rate (liveHz for the room, or FOLLOW_HZ). */
  hz: number;
  /** The round's game's maximum score (liveScoreMax): the score is clamped to it before it goes out. */
  scoreMax: number;
  opener: ChannelOpener;
  clock?: LiveClock;
  /** Puts the newest of what moves fast (a ranked race's places) into a packet as it leaves. */
  fill?(packet: LivePacket): LivePacket;
  onMessage(payload: unknown): void;
  onStatus?(status: LiveStatus): void;
  /** True while the page is hidden: nothing is sent. */
  hidden?(): boolean;
}

export interface LiveChannel {
  /** Queues this phone's packet (coalesced; see above). */
  send(packet: LivePacket): void;
  /** Sends one raw payload at once (Follow's catch-up), outside the coalescing; still never while hidden. */
  sendNow(payload: unknown): void;
  setRate(hz: number): void;
  readonly status: LiveStatus;
  readonly rateHz: number;
  stop(): void;
}

const realClock: LiveClock = {
  now: () => Date.now(),
  setTimeout: (fn, ms) => setTimeout(fn, ms),
  clearTimeout: (h) => clearTimeout(h as ReturnType<typeof setTimeout>),
};

const isError = (answer: unknown) => answer === "error";

export function createLiveChannel(opts: LiveChannelOptions): LiveChannel {
  const clock = opts.clock ?? realClock;
  const governor = new RateGovernor(opts.hz);
  const hidden = opts.hidden ?? (() => typeof document !== "undefined" && document.hidden);
  let channel: ChannelLike | null = null;
  let status: LiveStatus = "connecting";
  let attempt = 0;
  let pending: LivePacket | null = null;
  let lastSentAt = -Infinity;
  let flushTimer: unknown = null;
  let pausedTimer: unknown = null;
  let rejoinTimer: unknown = null;
  let stopped = false;

  const setStatus = (next: LiveStatus) => {
    if (status === next) return;
    status = next;
    opts.onStatus?.(next);
  };

  const deliver = (payload: unknown) => {
    if (!channel || hidden()) return;
    void channel
      .send({ type: "broadcast", event: opts.event, payload })
      .then((answer) => {
        if (isError(answer)) governor.limited(clock.now());
      })
      .catch(() => governor.limited(clock.now()));
  };

  const flush = () => {
    flushTimer = null;
    if (stopped || !pending) return;
    // Not joined: the packet waits, and joining sends it. Hidden: look again an interval later (never a busy loop).
    if (status !== "live") return;
    if (hidden()) {
      flushTimer = clock.setTimeout(flush, governor.intervalMs);
      return;
    }
    governor.tick(clock.now());
    deliver(encodePacket(opts.fill ? opts.fill(pending) : pending, opts.scoreMax));
    pending = null;
    lastSentAt = clock.now();
  };

  function schedule() {
    if (flushTimer !== null || stopped || !pending) return;
    const wait = Math.max(0, lastSentAt + governor.intervalMs - clock.now());
    flushTimer = clock.setTimeout(flush, wait);
  }

  const down = () => {
    if (stopped) return;
    if (pausedTimer === null && status !== "paused") {
      pausedTimer = clock.setTimeout(() => {
        pausedTimer = null;
        if (!stopped && status !== "live") setStatus("paused");
      }, PAUSED_AFTER_MS);
    }
    if (rejoinTimer !== null) return;
    rejoinTimer = clock.setTimeout(() => {
      rejoinTimer = null;
      join();
    }, resubscribeDelay(attempt));
    attempt += 1;
  };

  function join() {
    if (stopped) return;
    if (channel) {
      try {
        opts.opener.close(channel);
      } catch {
        /* display only */
      }
    }
    try {
      const ch = opts.opener.open(opts.topic, { private: true, self: false });
      channel = ch;
      ch.on("broadcast", { event: opts.event }, (message) => {
        if (!stopped) opts.onMessage(message?.payload);
      });
      ch.subscribe((s) => {
        if (stopped || channel !== ch) return;
        if (s === "SUBSCRIBED") {
          attempt = 0;
          if (pausedTimer !== null) clock.clearTimeout(pausedTimer);
          pausedTimer = null;
          setStatus("live");
          schedule();
        } else if (s === "CHANNEL_ERROR" || s === "TIMED_OUT" || s === "CLOSED") {
          if (status === "live") setStatus("connecting");
          down();
        }
      });
    } catch {
      channel = null;
      down();
    }
  }

  join();

  return {
    send(packet) {
      if (stopped) return;
      // The latest values win; a moment or a Follow note still waiting rides along until it has gone out.
      const next: LivePacket = { ...packet };
      const m = packet.m ?? pending?.m;
      const f = packet.f ?? pending?.f;
      if (m !== undefined) next.m = m;
      if (f !== undefined) next.f = f;
      pending = next;
      schedule();
    },
    sendNow(payload) {
      if (stopped || status !== "live") return;
      deliver(payload);
    },
    setRate(hz) {
      governor.setBase(hz);
    },
    get status() {
      return status;
    },
    get rateHz() {
      return governor.rate;
    },
    stop() {
      if (stopped) return;
      stopped = true;
      for (const t of [flushTimer, pausedTimer, rejoinTimer]) if (t !== null) clock.clearTimeout(t);
      flushTimer = pausedTimer = rejoinTimer = null;
      pending = null;
      if (channel) {
        try {
          opts.opener.close(channel);
        } catch {
          /* display only */
        }
      }
      channel = null;
      setStatus("stopped");
    },
  };
}

/** The app's opener: Supabase's own client, loaded on first use (so nothing here pulls it into a check). */
export async function supabaseOpener(): Promise<ChannelOpener> {
  const { supabase } = await import("@/integrations/supabase/client");
  return {
    // Always private and never echoed back, whatever the caller asks (the types allow nothing else either).
    open: (topic) => supabase.channel(topic, { config: { broadcast: { self: false }, private: true } }) as unknown as ChannelLike,
    close: (channel) => {
      void supabase.removeChannel(channel as unknown as Parameters<typeof supabase.removeChannel>[0]);
    },
  };
}
