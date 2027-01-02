/**
 * The guide's own clock for an arcade game's loop (display only). A guide stops the picture at the moment a step is about,
 * slows it, or runs it forward to the next one. While a guide is up, the stage's loop (lib/battery.ts arenaFrame) is given
 * this clock's time and, only for the length of that one call, reads it from performance.now and Date.now as well; nothing
 * else on the page is touched, so the room's own countdown runs on. Off everywhere but a mounted guide.
 */
import { MAX_CATCH_UP_TICKS, TICKS_PER_SECOND } from "@/lib/arcade/engine";
import { setArenaClock } from "@/lib/battery";

/** A frame is never stretched past this: a slow one (a model loading) must not run the picture on unseen. */
const LONGEST_FRAME_MS = 100;

/** Nor does one frame carry the loop further than it takes in one go (engine.ts MAX_CATCH_UP_TICKS, a tick spared): what is over would be played out later, past the moment the picture is to stop at. */
export const FRAME_STEP_MS = ((MAX_CATCH_UP_TICKS - 1) * 1000) / TICKS_PER_SECOND;

export class GuideClock {
  rate = 1;
  /** How long this phone's frames are taking (ms). */
  frameMs = 16;
  /** The time the loop is at; never past `cap`, however late a frame comes. */
  at = performance.now();
  cap = Infinity;
  /** Called straight after the loop has drawn: a WebGL canvas can only be copied in the frame that drew it. */
  drawn: (() => void) | null = null;
  private last = -1;

  open(): () => void {
    setArenaClock((loop, time) => {
      if (time !== this.last) {
        if (this.last >= 0) {
          this.frameMs += (Math.min(250, time - this.last) - this.frameMs) / 8;
          this.at = Math.max(this.at, Math.min(this.cap, this.at + Math.min(FRAME_STEP_MS, Math.min(LONGEST_FRAME_MS, time - this.last) * this.rate)));
        }
        this.last = time;
      }
      this.run(() => loop(this.at));
      const drawn = this.drawn;
      this.drawn = null;
      drawn?.();
    });
    return () => setArenaClock(null);
  }

  /** Runs `fn` with this clock as the page's. */
  run<T>(fn: () => T): T {
    const now = performance.now;
    const day = Date.now;
    const offset = day() - now.call(performance);
    const at = this.at;
    performance.now = () => at;
    Date.now = () => Math.round(offset + at);
    try {
      return fn();
    } finally {
      performance.now = now;
      Date.now = day;
    }
  }
}
