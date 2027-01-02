/**
 * A race as a screen sees it (docs/live/races.md): the shared field on this screen's own clock, tick by tick, with every rival at
 * the same moment as the player. A phone plays at the server's now: its own presses count at once, and a rival is played on from
 * their last known presses, which the server passes on as they come. When the truth about one differs from what was drawn, the
 * difference is let out over a few frames (`RaceLook.ease`) and never jumps. A TV runs a little behind, where all is known.
 *
 * No React and no canvas. Floats are fine: it only looks, and the sim it looks at is the shared one.
 */
import { TICKS_PER_SECOND, type ArcadeInputEvent } from "@/lib/arcade/engine";
import type { LiveDrive } from "@/components/puzzles/liveDrive";
import type { CrowdPhone } from "../../crowd/phone";
import { racePlaces, type RaceField, type RaceLane, type RaceTrack } from "./field";
import type { RaceLook } from "./looks";

/** A screen this many ticks out of step goes straight there; nearer, its clock leans that way. */
const JUMP = 10;
const LEAN = 0.05;
/** The most ticks a slow phone plays in one frame. Further behind, it skips to now: a race waits for nobody. */
const MOST = 14;
/** How much of a correction is left after each tick: half is gone in a tenth of a second. */
const LET_OUT = 0.89;
/** How far back the order and the gaps are written again when news comes. */
const REWRITE = 90;

/** Where the race comes from: a phone's line to the live server, a TV's, or a stored record (tape.ts). */
export type RaceSource = Pick<CrowdPhone<RaceField>, "phase" | "playing" | "seat" | "time" | "input"> & { readonly settled: RaceField | null; frames(now: number): readonly RaceField[] };

/** A rival's last few seconds, kept this often (ticks), this many of them. */
const PAST_EVERY = 4;
const PAST_MOST = 45;

export interface RaceRival {
  seat: number;
  lane: RaceLane;
  /** The solo state of their run, where it is to be drawn. */
  run: Record<string, unknown> & { tick: number };
}

export class RaceDrive implements LiveDrive {
  tick = 0;
  turn = 0;
  field: RaceField | null = null;
  private readonly reached: (Float64Array | null)[] = [];
  /** Each lane's run every `PAST_EVERY` ticks, by its place in the line. */
  private readonly been: (RaceLane["run"] | undefined)[][] = [];
  private readonly off = new Map<number, Record<string, number>>();
  private news: RaceField | null = null;
  private was: RaceField | null = null;
  private wasPlaying = false;
  private at = 0;
  private lastFrame: number | null = null;
  private stageAt = -Infinity;
  /** Frames since the stage last asked for its ticks. */
  private unasked = 3;
  /** The largest correction let out, by key: what a check holds to a limit. */
  readonly worst: Record<string, number> = {};
  /** Ticks skipped because this screen couldn't keep up. */
  skipped = 0;

  constructor(
    readonly phone: RaceSource,
    readonly track: RaceTrack,
    readonly look: RaceLook,
    /** The seat whose run the stage shows: this player's own, or one being watched. */
    public seat: number,
    /** `behind`: ticks behind the server's now (a TV). `exact`: the source's clock is this screen's own (a replay). */
    private readonly how: { behind?: number; exact?: boolean } = {},
    private readonly clock: () => number = Date.now,
  ) {}

  /** The player has the controls of the run being shown. */
  get mine(): boolean {
    return !this.how.behind && this.phone.seat === this.seat && this.phone.playing;
  }

  state(): { tick: number } {
    const lane = this.field?.lanes[this.seat];
    return lane ? this.track.full(lane.run) : this.track.start;
  }

  /** The moment a tick is being played, on this screen's clock. */
  private when(tick: number): number {
    const now = this.clock();
    return now + ((tick - 0.5 - this.phone.time(now)) * 1000) / TICKS_PER_SECOND;
  }

  /**
   * The stage isn't playing (it is loading, or its run is over): the race goes on without it. Once a frame. A phone whose frames are
   * long is not that: as long as the stage asks, every tick is its own, or its player's presses would be lost with them.
   */
  keepUp(time: number): void {
    if (++this.unasked < 3 || time - this.stageAt < 50) return;
    for (let n = this.pace(time); n > 0; n--) this.step(null);
  }

  ticks(time: number): number {
    this.stageAt = time;
    this.unasked = 0;
    return this.pace(time);
  }

  private pace(time: number): number {
    const { phone } = this;
    const dt = this.lastFrame === null ? 0 : Math.max(0, time - this.lastFrame);
    this.lastFrame = time;
    if (!phone.settled) return 0;
    const now = phone.time(this.clock()) - (this.how.behind ?? 0);
    this.at += (dt * TICKS_PER_SECOND) / 1000;
    this.at = this.how.exact || Math.abs(now - this.at) > JUMP ? now : this.at + (now - this.at) * LEAN;
    // A race ends on the server a moment before its last ticks are heard of: what has been drawn, a finish above all, stays.
    const end = phone.phase === "done" ? Math.max(phone.settled.tick, this.tick) : Infinity;
    const target = Math.min(end, Math.max(0, Math.ceil(this.at)));
    // The race went back (the server restarted), or this screen has only just come.
    if (!this.field || target < this.tick - JUMP) {
      this.tick = target;
      this.advance(target);
      return 0;
    }
    if (target - this.tick > MOST) {
      this.skipped += target - 1 - this.tick;
      this.advance(target - 1);
    }
    return Math.max(0, target - this.tick);
  }

  step(input: ArcadeInputEvent | null): { tick: number } {
    const t = this.tick + 1;
    if (input && this.mine) this.phone.input(input.k, [input.a, input.b, input.c, input.d], this.when(t));
    this.advance(t);
    return this.state();
  }

  private advance(tick: number): void {
    const { phone, track } = this;
    const frames = phone.frames(this.when(tick));
    if (!frames.length) return;
    const first = frames[0]!.tick;
    const get = (t: number): RaceField => frames[Math.min(frames.length - 1, Math.max(0, t - first))]!;
    if (phone.settled !== this.news) {
      // News. A race that began again for this phone, or a player let back in, has to hear what is held.
      if (this.news && !frames.includes(this.news)) this.turn++;
      this.news = phone.settled;
      const drawn = this.was && get(this.was.tick);
      if (drawn && drawn !== this.was && drawn.tick === this.was!.tick) this.correct(this.was!, drawn);
      for (let t = Math.max(first, tick - REWRITE); t < tick; t++) this.write(get(t));
    }
    if (phone.playing && !this.wasPlaying) this.turn++;
    this.wasPlaying = phone.playing;
    for (const off of this.off.values()) for (const key in off) off[key] = Math.abs(off[key]!) < 1 ? 0 : off[key]! * LET_OUT;
    for (let t = Math.max(first, this.tick + 1); t < tick; t++) this.write(get(t));
    this.was = this.field = get(tick);
    this.write(this.field);
    this.tick = tick;
  }

  /** What was drawn of each rival at a moment, against what is now known of it. */
  private correct(drawn: RaceField, known: RaceField): void {
    const { ease, within } = this.look;
    for (const [seat, lane] of known.lanes.entries()) {
      const old = drawn.lanes[seat];
      if (!lane || !old || lane === old || seat === this.seat) continue;
      const [a, b] = [old.run, lane.run] as unknown as [Record<string, number>, Record<string, number>];
      const off = this.off.get(seat) ?? {};
      for (const key in ease) {
        const error = (a[key] ?? 0) - (b[key] ?? 0);
        const next = (off[key] ?? 0) + error;
        this.worst[key] = Math.max(this.worst[key] ?? 0, Math.abs(error));
        off[key] = Math.abs(next) > ease[key]! || (within && a[within] !== b[within]) ? 0 : next;
      }
      this.off.set(seat, off);
    }
  }

  /** A moment nobody will be shown, for the gaps (a replay's, as its record is read). */
  write(s: RaceField): void {
    for (const [seat, lane] of s.lanes.entries()) {
      if (!lane) continue;
      const line = (this.reached[seat] ??= new Float64Array(this.track.solo.runTicks + 2).fill(-Infinity));
      line[s.tick] = this.track.reach(lane);
      if (s.tick % PAST_EVERY === 0) (this.been[seat] ??= [])[s.tick / PAST_EVERY] = lane.run;
    }
  }

  /** Everybody else's run as it is to be drawn now. */
  rivals(): RaceRival[] {
    if (!this.field) return [];
    return this.field.lanes.flatMap((lane, seat) => {
      if (!lane || seat === this.seat) return [];
      const full = this.track.full(lane.run) as RaceRival["run"];
      const off = this.off.get(seat);
      if (!off || !Object.values(off).some(Boolean)) return [{ seat, lane, run: full }];
      const run = { ...full };
      for (const key in off) run[key] = Math.round((full[key] as number) + off[key]!);
      return [{ seat, lane, run }];
    });
  }

  /** Where a seat has just been, oldest first, up to where it is drawn now. */
  past(rival: RaceRival): object[] {
    const to = Math.floor(this.tick / PAST_EVERY);
    const runs: object[] = [];
    for (let k = Math.max(0, to - PAST_MOST); k <= to; k++) {
      const run = this.been[rival.seat]?.[k];
      if (run && run.tick <= rival.run.tick) runs.push(run);
    }
    runs.push(rival.run);
    return runs;
  }

  /** Each seat's place now, 0 for an empty one; level shares it. */
  places(): number[] {
    return this.field ? racePlaces(this.track, this.field.lanes) : [];
  }

  /**
   * How long ago `ahead` was where `behind` is now, in ticks: the gap on the course, as a race is told. Null for two who were
   * never apart (`ahead` isn't ahead), or too far back to say.
   */
  gap(ahead: number, behind: number): number | null {
    const [a, b] = [this.field?.lanes[ahead], this.field?.lanes[behind]];
    if (!a || !b) return null;
    if (a.home && b.home) return ((b.home - a.home) * TICKS_PER_SECOND) / 1000;
    const line = this.reached[ahead];
    if (!line) return null;
    const mark = this.track.reach(b);
    let t = this.tick;
    if (!(line[t]! >= mark)) return null;
    while (t > 0 && line[t - 1]! >= mark) t--;
    const [low, high] = [t > 0 ? line[t - 1]! : mark, line[t]!];
    const share = high > low && Number.isFinite(low) ? (mark - low) / (high - low) : 1;
    return Math.max(0, this.tick - (t - 1 + share));
  }

  /** How far along the course a seat is, 0 to 1. */
  share(seat: number): number {
    const lane = this.field?.lanes[seat];
    return lane ? (lane.home ? 1 : Math.min(1, Math.max(0, this.track.course.far(this.track.full(lane.run)) / this.track.course.length))) : 0;
  }

  /** What is settled of a seat: a finish told from it is never taken back. */
  known(seat: number): RaceLane | null {
    return this.phone.settled?.lanes[seat] ?? null;
  }
}
