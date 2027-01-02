/**
 * Charge & Bank's hand on the phone, bankRev 4 (1 Jan 2027; docs/arcade-standard/chargebank.md "No lag"): from a finger landing
 * to the press the sim records, and what the player is shown and told in between. The sim stays the judge: nothing here is
 * ever sent, and a run played back from its log alone comes out the same.
 *
 * A press is placed on the sim's own time line the moment it lands (the pointer event's own time, so a slow frame never
 * makes it late), and waits for the tick that covers it. Meanwhile `ahead` is the state as that press will leave it: the
 * same rules, run early on a copy. The picture draws it and the sound plays from it, so the answer comes with the tap, not
 * a frame or two after it, and it is the answer the log will replay to.
 */
import { CB4_BACK_MOST, CB4_RUN_U, CB4_UNIT, cb4Press, type Cb4State } from "./chargebank4";

/** Units in a millisecond. */
const PER_MS = (CB4_UNIT * 60) / 1000;
/** About how long a drawn frame takes to reach the eye: the picture is drawn this far ahead, so it meets the sound. */
const SCREEN_MS = 12;
/** The furthest the picture runs past the last tick (a stalled frame holds still rather than guess). */
const AHEAD_MOST = 3 * CB4_UNIT;

interface Waiting {
  u: number;
  k: number;
}

export class Cb4Hand {
  private waiting: Waiting[] = [];
  /** The last tick handed over, and when it ended (performance.now()'s clock). */
  private tick = -1;
  private at = 0;
  /** The run as last stepped. */
  private state: Cb4State | null = null;
  private memo: { of: Cb4State; n: number; s: Cb4State } | null = null;

  /** Milliseconds from now until the run reaches `u`, by the clock the presses are placed on (null before the first tick). */
  msTo(s: Cb4State, u: number, now: number): number | null {
    return s.tick === this.tick ? (u - s.tick * CB4_UNIT) / PER_MS - (now - this.at) : null;
  }

  /** Every frame, with the run as it stands (null: no run). */
  see(s: Cb4State | null): void {
    this.state = s;
  }

  /** A finger landed at `when`. The state as the press leaves it, or null when no run is on. */
  press(k: number, when: number): Cb4State | null {
    const s = this.state;
    if (!s || s.ended) return null;
    const now = s.tick * CB4_UNIT;
    const n = this.waiting.length;
    // One press a tick: this one goes with the nth from now, and may have landed only so long before that tick's end.
    const first = Math.max(0, now + (n + 1) * CB4_UNIT - CB4_BACK_MOST, this.waiting[n - 1]?.u ?? 0);
    const u = s.tick === this.tick ? now + Math.round((when - this.at) * PER_MS) : now + 1;
    if (Math.max(first, u) > CB4_RUN_U) return null;
    this.waiting.push({ u: Math.max(first, u), k });
    return this.ahead(s);
  }

  /** The press for the tick about to run (which ends at `endsAt`), or null. */
  next(s: Cb4State, endsAt: number): { k: number; a: number; b: number; c: number } | null {
    // A run that jumped (the intro demo's cut) starts with an empty hand.
    if (this.tick >= 0 && s.tick !== this.tick) this.waiting = [];
    this.tick = s.tick + 1;
    this.at = endsAt;
    const end = this.tick * CB4_UNIT;
    const p = this.waiting[0];
    if (!p || p.u > end) return null;
    this.waiting.shift();
    return { k: p.k, a: Math.min(CB4_BACK_MOST, end - p.u), b: 0, c: 0 };
  }

  /** The state with every waiting press already answered (the state itself when none waits). */
  ahead(s: Cb4State): Cb4State {
    if (!this.waiting.length || s.ended) return s;
    if (this.memo && this.memo.of === s && this.memo.n === this.waiting.length) return this.memo.s;
    const copy: Cb4State = { ...s };
    for (const p of this.waiting) cb4Press(copy, p.k, p.u);
    this.memo = { of: s, n: this.waiting.length, s: copy };
    return copy;
  }

  /** The time the picture shows: between ticks as well as on them. */
  seenU(s: Cb4State, now: number): number {
    const u = s.tick * CB4_UNIT;
    if (s.ended || s.tick !== this.tick) return u;
    return u + Math.max(0, Math.min(AHEAD_MOST, (now - this.at + SCREEN_MS) * PER_MS));
  }
}

/** The hand of the run on the board, and its seed (the stage's; null for a replay, a still or the TV). */
let playing: { hand: Cb4Hand; seed: number } | null = null;
export function holdCb4(hand: Cb4Hand, seed: number): () => void {
  const mine = { hand, seed: seed | 0 };
  playing = mine;
  return () => {
    if (playing === mine) playing = null;
  };
}

/** A frame's own time (so nothing drawn jitters by how long the frame took to get here), or the clock's where the page has no timeline on it. */
export function cb4FrameNow(): number {
  if (typeof performance === "undefined") return 0;
  const now = performance.now();
  const frame = typeof document !== "undefined" ? document.timeline?.currentTime : null;
  return typeof frame === "number" && Math.abs(now - frame) < 100 ? frame : now;
}

/** What to draw for a state: the run in hand as it is this instant, anything else exactly as it stands. */
export function cb4Seen(s: Cb4State): { s: Cb4State; u: number } {
  const p = playing;
  if (!p || p.seed !== s.seed) return { s, u: s.tick * CB4_UNIT };
  return { s: p.hand.ahead(s), u: p.hand.seenU(s, cb4FrameNow()) };
}
