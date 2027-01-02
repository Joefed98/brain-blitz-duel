/**
 * The watcher's side (src/lib/live/look): keeps asking the server for these seats, which checks the watcher may look and tells the
 * players' phones, and listens on their topics. Seats come and go as the watcher switches; one still wanted is never dropped.
 * The opener, the clock and the asking are injected, so watching-check drives it with no network.
 */
import type { PuzzleData } from "@/lib/duel/types";
import type { ChannelLike, ChannelOpener, LiveClock } from "../liveChannel";
import { lookTopic } from "../topics";
import { LookSeat } from "./seat";
import { LOOK_ASK_MS, LOOK_EVENT } from "./wire";

export type LookAnswer = "ok" | "closed" | "friends" | "playing" | "wait" | "dark" | "off" | "busy";

export interface LookFeedInput {
  roomId: string;
  round: number;
  puzzle: PuzzleData;
  arcade: boolean;
}

export interface LookFeedDeps {
  opener: ChannelOpener;
  clock: LiveClock;
  ask(seats: number[], fresh: boolean): Promise<LookAnswer>;
  /** Something changed that the page draws (not for every packet of a picture). */
  onChange(): void;
}

/** With nothing heard for this long, the whole of it is asked for again. */
const QUIET_MS = 3_000;

export class LookFeed {
  readonly seats = new Map<number, LookSeat>();
  /** The server's last word. */
  answer: LookAnswer = "ok";
  private channels = new Map<number, ChannelLike>();
  private timer: unknown = null;
  private stopped = false;
  private wanted: number[] = [];
  /** The server has said yes once: the topics open only after that, for the seats it was asked about. */
  letIn = false;

  constructor(
    private readonly input: LookFeedInput,
    private readonly deps: LookFeedDeps,
  ) {}

  /** The seats to look at now. */
  want(seats: readonly number[]): void {
    const next = [...new Set(seats)].sort((a, b) => a - b);
    if (this.stopped || next.join() === this.wanted.join()) return;
    this.wanted = next;
    for (const [seat, channel] of this.channels) {
      if (next.includes(seat)) continue;
      this.deps.opener.close(channel);
      this.channels.delete(seat);
      this.seats.delete(seat);
    }
    void this.asking(false);
  }

  private open(seats: readonly number[]): void {
    for (const seat of seats) {
      if (this.channels.has(seat) || !this.wanted.includes(seat)) continue;
      const topic = lookTopic(this.input.roomId, this.input.round, false, seat);
      if (!topic) continue;
      const watched = new LookSeat(seat, this.input.puzzle, this.input.arcade, `look-${this.input.roomId}-${this.input.round}-${seat}`);
      this.seats.set(seat, watched);
      const channel = this.deps.opener.open(topic, { private: true, self: false });
      this.channels.set(seat, channel);
      channel
        .on("broadcast", { event: LOOK_EVENT }, ({ payload }) => {
          const had = watched.heard;
          const rev = watched.rev;
          if (this.seats.get(seat) === watched && watched.hear(payload, this.deps.clock.now()) && (had !== watched.heard || rev !== watched.rev || watched.ended)) this.deps.onChange();
        })
        .subscribe((status) => {
          if (status === "SUBSCRIBED" && this.seats.get(seat) === watched) void this.asking(true);
        });
    }
  }

  private async asking(fresh: boolean): Promise<void> {
    if (this.timer !== null) this.deps.clock.clearTimeout(this.timer);
    this.timer = null;
    if (this.stopped || !this.wanted.length) return;
    const asked = this.wanted;
    const answer = await this.deps.ask(asked, fresh).catch((): LookAnswer => "busy");
    if (this.stopped) return;
    if (answer !== this.answer) {
      this.answer = answer;
      this.deps.onChange();
    }
    if (answer === "ok") {
      const first = !this.letIn;
      this.letIn = true;
      if (first) this.deps.onChange();
      this.open(asked);
    }
    if (this.timer !== null) this.deps.clock.clearTimeout(this.timer);
    const quiet = [...this.seats.values()].some((s) => !s.ended && this.deps.clock.now() - s.heardAt > QUIET_MS);
    this.timer = this.deps.clock.setTimeout(() => void this.asking([...this.seats.values()].some((s) => !s.ended && this.deps.clock.now() - s.heardAt > QUIET_MS)), quiet ? LOOK_ASK_MS / 2 : LOOK_ASK_MS);
  }

  stop(): void {
    this.stopped = true;
    if (this.timer !== null) this.deps.clock.clearTimeout(this.timer);
    for (const channel of this.channels.values()) this.deps.opener.close(channel);
    this.channels.clear();
  }
}
