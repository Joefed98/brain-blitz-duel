/**
 * The watched phone's side (src/lib/live/look): it sits on its own watching topic saying nothing until the server says somebody is
 * looking, then sends what its screen is made of until nobody has asked for a while. It only reads: the stage's log, the board's
 * inputs, the score already on the screen. No timer runs and nothing is read while nobody looks. Never in a dark round, where the
 * topic doesn't exist. The opener, the clock and the readers are injected, so watching-check drives it with no network.
 */
import { createLiveChannel, type ChannelOpener, type LiveClock } from "../liveChannel";
import { followChunks } from "../follow/wire";
import type { FollowLog } from "../follow/log";
import { lookTopic } from "../topics";
import { decodeAsk, LOOK_BOARD_MAX, LOOK_EVENT, LOOK_WHOLE_MS, lookEveryMs, type LookPacket } from "./wire";

export interface LookStreamInput {
  roomId: string;
  round: number;
  /** This phone's seat. */
  seat: number;
  /** An arcade game sends its log, a puzzle its board. */
  arcade: boolean;
}

export interface LookStreamDeps {
  opener: ChannelOpener;
  clock: LiveClock;
  serverNow(): number;
  readLog(): FollowLog | null;
  readBoard(): Record<string, string>;
  readScore(): number | null;
  readFar(): number | null;
}

export function startLookStream(input: LookStreamInput, deps: LookStreamDeps): () => void {
  const topic = lookTopic(input.roomId, input.round, false, input.seat);
  if (!topic) return () => undefined;
  const { clock } = deps;
  const k = String(input.seat);
  let until = -Infinity;
  let every = lookEveryMs(1);
  let timer: unknown = null;
  let wholeAt = -Infinity;
  // An arcade log: how much had gone at the last send and the one before, so one lost packet is made up by the next.
  let sent = [0, 0];
  // A board: its last three revisions, oldest first, so a send says what changed since the one before last for the same reason,
  // a value that changed and changed back with it.
  let boards: [Record<string, string>, Record<string, string>, Record<string, string>] = [{}, {}, {}];
  let rev = 0;

  const channel = createLiveChannel({
    topic,
    event: LOOK_EVENT,
    hz: 5,
    scoreMax: 0,
    opener: deps.opener,
    clock,
    onMessage: (raw) => {
      const ask = decodeAsk(raw);
      if (!ask) return;
      until = Math.max(until, clock.now() + ask.ms);
      every = lookEveryMs(ask.n);
      if (ask.fresh) wholeAt = -Infinity;
      if (timer === null || ask.fresh) send();
    },
  });

  const packets = (end: boolean): LookPacket[] => {
    const now = clock.now();
    const whole = now - wholeAt >= LOOK_WHOLE_MS[input.arcade ? "arcade" : "puzzle"];
    const head: LookPacket = { k };
    const score = deps.readScore();
    if (input.arcade && score !== null) head.sc = Math.max(0, Math.round(score));
    const far = deps.readFar();
    if (far !== null) head.far = Math.round(Math.min(1, Math.max(0, far)) * 1_000);
    if (end) head.end = 1;
    if (input.arcade) {
      const log = deps.readLog();
      if (!log) return end ? [head] : [];
      if (whole) wholeAt = now;
      const chunks = followChunks(k, log, whole ? 0 : sent[0]!, deps.serverNow(), end);
      sent = [sent[1]!, log.taps !== undefined ? log.taps.length : (log.events?.length ?? 0)];
      return chunks.map((a) => ({ ...head, a }));
    }
    const next = deps.readBoard();
    const changed = Object.keys(next).some((name) => next[name] !== boards[2][name]);
    if (!whole && !changed && !end) return [];
    if (changed) {
      rev++;
      boards = [boards[1], boards[2], next];
    }
    const all = whole || end || rev <= 2;
    if (all) wholeAt = now;
    const v = all ? next : Object.fromEntries(Object.entries(next).filter(([name, text]) => text !== boards[0][name] || text !== boards[1][name]));
    if (Object.entries(v).reduce((sum, [name, text]) => sum + name.length + text.length, 0) > LOOK_BOARD_MAX) return end ? [head] : [];
    return [{ ...head, b: { r: rev, f: all ? 0 : rev - 2, v } }];
  };

  function send(): void {
    if (timer !== null) clock.clearTimeout(timer);
    timer = null;
    if (clock.now() >= until) return;
    if (channel.status === "live") for (const packet of packets(false)) channel.sendNow(packet);
    timer = clock.setTimeout(send, every);
  }

  return () => {
    if (timer !== null) clock.clearTimeout(timer);
    // The last of it, so the watcher sees how it ended.
    if (clock.now() < until && channel.status === "live") for (const packet of packets(true)) channel.sendNow(packet);
    until = -Infinity;
    timer = null;
    channel.stop();
  };
}
