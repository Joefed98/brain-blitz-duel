/**
 * When to show what has arrived (src/lib/live/look): as soon as it can be and still run smoothly. The game is played behind the newest
 * news by just the longest it has lately had to wait for more, so on a good line that is a fifth of a second and on a poor one it
 * grows by itself; changes of mind are eased in, never jumped. Pure: fed arrival times and ticks, asked where the picture should be.
 */
const MS_PER_TICK = 1000 / 60;
/** The arrivals it judges by. */
const KEPT = 14;
const SPARE_MS = 40;
const LEAST_MS = 120;
const MOST_MS = 2_500;
/** Behind by more than this, it catches up at once rather than by running fast. */
const LEAP_MS = 1_500;

export class PlayClock {
  /** How long each tick waited for the next news: arrival of the next, less the moment the tick stood for. */
  private waits: number[] = [];
  private last: { tick: number; at: number } | null = null;
  private place: number | null = null;
  private seen = 0;

  /** News up to `tick` arrived at `at`. News that says nothing new (a paused game) is not news. */
  hear(tick: number, at: number): void {
    if (this.last && tick <= this.last.tick) return;
    if (this.last) {
      this.waits.push(at - this.last.tick * MS_PER_TICK);
      if (this.waits.length > KEPT) this.waits.shift();
    }
    this.last = { tick, at };
  }

  /** How far behind the newest news the picture should run, ms. */
  get behindMs(): number {
    if (!this.last) return 0;
    const newest = this.last.at - this.last.tick * MS_PER_TICK;
    const longest = this.waits.length ? Math.max(...this.waits) : newest + 250;
    return Math.min(MOST_MS, Math.max(LEAST_MS, longest - newest + SPARE_MS));
  }

  /** The tick to show at `now`: never past the newest heard, never backwards. */
  at(now: number): number {
    if (!this.last) return 0;
    const goal = this.last.tick * MS_PER_TICK + (now - this.last.at) - this.behindMs;
    const passed = Math.max(0, now - this.seen);
    this.seen = now;
    if (this.place === null || goal - this.place > LEAP_MS) this.place = goal;
    else {
      // A little faster or slower than life until it is where it should be.
      const off = goal - (this.place + passed);
      this.place += passed * (1 + Math.max(-0.08, Math.min(0.12, off / 1_000)));
    }
    this.place = Math.max(0, Math.min(this.place, this.last.tick * MS_PER_TICK));
    return Math.floor(this.place / MS_PER_TICK);
  }
}
