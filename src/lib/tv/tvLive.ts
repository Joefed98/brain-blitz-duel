/**
 * The TV's live scores (the TV as the show, 5 Dec 2026, Joe: "During play, live scores only, and only where the room
 * already shows them"). While the server's view names the round's live topic (tv.server.ts `tvLiveRound`: an arcade round
 * whose game publishes its live score, its puzzle phase, never the final round, never a rated or tournament room), the
 * TV joins the room's live channel read-only (public.room_topic_allowed's TV branch, 20261205110000_room_tv_live.sql) and
 * shows each player still playing their latest live score. It never sends, never joins a watch or Follow topic, and
 * shows nothing once a player has finished (their stored score opens at the results, the room's rule). Display only:
 * nothing here reaches a sim, a grade or a stored score.
 *
 * The opener and the clock are injected, so tv-check drives it with no network.
 */
import { STALE_MS } from "@/lib/live/budget";
import { createLiveChannel, type ChannelOpener, type LiveChannel, type LiveClock } from "@/lib/live/liveChannel";
import { decodePacket, newerThan, type LivePacket, type PacketContext } from "@/lib/live/packet";
import type { TvView } from "./tv";

/** How often the TV's shown scores are refreshed, ms (the race strip's tick). */
export const TV_LIVE_TICK_MS = 250;

/** The scores to show: each seat heard within STALE_MS that is still playing, slot → live score. Pure. */
export function tvLiveScores(
  heard: ReadonlyMap<string, { packet: LivePacket; at: number }>,
  playing: ReadonlySet<number>,
  nowMs: number,
): Record<number, number> {
  const out: Record<number, number> = {};
  for (const [key, got] of heard) {
    const slot = Number(key);
    if (!playing.has(slot) || got.packet.sc === undefined || nowMs - got.at >= STALE_MS) continue;
    out[slot] = got.packet.sc;
  }
  return out;
}

/** The points each of those seats is holding at risk, where its game sends them (Charge & Bank): slot → points. Pure. */
export function tvLiveRisks(
  heard: ReadonlyMap<string, { packet: LivePacket; at: number }>,
  playing: ReadonlySet<number>,
  nowMs: number,
): Record<number, number> {
  const out: Record<number, number> = {};
  for (const [key, got] of heard) {
    const slot = Number(key);
    if (!playing.has(slot) || got.packet.rk === undefined || nowMs - got.at >= STALE_MS) continue;
    out[slot] = got.packet.rk;
  }
  return out;
}

/** Starts the read-only feed for one round; returns the stop. `publish` gets every tick's scores (none after the stop). */
export function startTvLive(
  live: NonNullable<TvView["live"]>,
  seats: readonly number[],
  playing: () => ReadonlySet<number>,
  deps: { opener: ChannelOpener; clock: LiveClock; publish(scores: Record<number, number>): void; publishRisks?(risks: Record<number, number>): void },
): () => void {
  const heard = new Map<string, { packet: LivePacket; at: number }>();
  const ctx: PacketContext = {
    seats: new Set(seats.map(String)),
    // The TV has no seat: every seat's packet is someone else's.
    mySeat: "",
    roundStartMs: live.startMs,
    roundEndMs: live.endMs,
    scoreMax: live.scoreMax,
  };
  let channel: LiveChannel | null = createLiveChannel({
    topic: live.topic,
    event: "live",
    hz: 1,
    scoreMax: live.scoreMax,
    opener: deps.opener,
    clock: deps.clock,
    onMessage: (raw) => {
      const packet = decodePacket(raw, ctx);
      if (!packet || !newerThan(heard.get(packet.k)?.packet, packet)) return;
      heard.set(packet.k, { packet, at: deps.clock.now() });
    },
  });
  let stopped = false;
  let timer: unknown = null;
  const tick = () => {
    timer = null;
    if (stopped) return;
    deps.publish(tvLiveScores(heard, playing(), deps.clock.now()));
    deps.publishRisks?.(tvLiveRisks(heard, playing(), deps.clock.now()));
    timer = deps.clock.setTimeout(tick, TV_LIVE_TICK_MS);
  };
  tick();
  return () => {
    if (stopped) return;
    stopped = true;
    if (timer !== null) deps.clock.clearTimeout(timer);
    channel?.stop();
    channel = null;
    heard.clear();
    deps.publish({});
    deps.publishRisks?.({});
  };
}
