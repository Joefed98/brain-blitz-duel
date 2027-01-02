/**
 * The live pictures (docs/live/tv-show.md "Live pictures"): whose game stands beside the stacks, and how a run that comes a
 * second at a time is played smoothly. Pure.
 */
import type { RunSoFar } from "@/lib/live/show/picsFeed";

/** A picture stays at least this long, and changes by a cut. */
export const PICTURE_MS = 5_000;
/** A run this far behind the newest the room has seen is no longer "now", and one that hasn't moved for this long is stuck. */
export const LATE_TICKS = 8 * 60;
export const STUCK_MS = 3_500;
/** Before this there is nothing to see in a run. */
const OPEN_TICKS = 90;

/** How many stand there: two beside up to eight stacks, one beside more, and one on a screen that is slow. */
export const pictureCount = (players: number, slow: boolean): number => (players <= 8 && !slow ? 2 : 1);

export interface Wanting {
  /** Everybody still playing, in the order the stacks stand in. */
  playing: readonly number[];
  players: number;
  runs: ReadonlyMap<number, RunSoFar>;
  now: number;
  /** What everyone has, as the stacks stand, and who climbed last. */
  totals: ReadonlyMap<number, number>;
  climber: number | null;
}

/** Whose run can be shown now. */
export function showable({ playing, runs, now }: Pick<Wanting, "playing" | "runs" | "now">): number[] {
  const newest = Math.max(0, ...playing.map((slot) => runs.get(slot)?.tk ?? 0));
  return playing.filter((slot) => {
    const run = runs.get(slot);
    return !!run && run.tk >= OPEN_TICKS && newest - run.tk <= LATE_TICKS && now - run.heardAt < STUCK_MS;
  });
}

/** Best first: two players are always both; then whoever is climbing, and whoever is closest to somebody; among many, the climber or the leader. */
export function wanted({ playing, players, totals, climber }: Wanting): number[] {
  const of = (slot: number) => totals.get(slot) ?? 0;
  if (players <= 2) return [...playing];
  const order = [...playing].sort((a, b) => of(b) - of(a));
  const first = climber !== null && playing.includes(climber) ? [climber] : [];
  if (players > 8) return [...new Set([...first, ...order])];
  // Whoever is close: the nearest two in points, the higher up the better.
  let pair: number[] = [];
  let gap = Infinity;
  for (let i = 1; i < order.length; i++) {
    const between = of(order[i - 1]!) - of(order[i]!);
    if (between < gap) [gap, pair] = [between, [order[i]!, order[i - 1]!]];
  }
  return [...new Set([...first, ...pair, ...order])];
}

/** With fewer pictures than there were, the stacks wait this long before they take the room. */
const ROOM_MS = 4_000;

/**
 * Keeps the pictures on for their time; whoever finishes, falls behind or goes quiet is cut from at once. A picture takes a
 * moment to be made and to be played on to where its player is, so the next ones are made out of sight (`coming`) and come on
 * when they are `ready`: a change is a cut, and no frame ever stands empty.
 */
export class PictureDesk {
  private on: { slot: number; since: number }[] = [];
  private held = { count: 0, at: -Infinity };

  /** `shown`: whose pictures are up, from the right; `places`: how many the stacks leave room for. */
  see(w: Wanting, most: number, ready: ReadonlySet<number>): { shown: number[]; coming: number[]; places: number } {
    const can = new Set(showable(w));
    const want = wanted(w).filter((slot) => can.has(slot));
    const next = this.on.filter((p) => can.has(p.slot)).slice(0, most);
    const rest = want.filter((slot) => !next.some((p) => p.slot === slot));
    const best = want.slice(0, most);
    // For the empty places, the best there are; with none empty, only somebody who should be there instead.
    const coming = next.length < most ? rest.slice(0, most - next.length) : rest.filter((slot) => best.includes(slot)).slice(0, 1);
    for (const slot of [...coming]) {
      if (!ready.has(slot)) continue;
      const at = next.length < most ? next.length : next.findIndex((p) => w.now - p.since >= PICTURE_MS && !best.includes(p.slot));
      if (at < 0) continue;
      next[at] = { slot, since: w.now };
      coming.splice(coming.indexOf(slot), 1);
    }
    this.on = next;
    if (next.length >= this.held.count || w.now - this.held.at > ROOM_MS) this.held = { count: next.length, at: w.now };
    return { shown: next.map((p) => p.slot), coming, places: Math.min(most, this.held.count) };
  }
  clear(): void {
    this.on = [];
    this.held = { count: 0, at: -Infinity };
  }
}

/** Where they stand (signed): from the right, and shorter under the last ten seconds' number. */
export function pictureBox(players: number, fromRight: number, last: boolean): { x: number; y: number; w: number; h: number } {
  const [w, xs] = players > 8 ? [344, [1524]] : players > 4 ? [334, [1534, 1180]] : [388, [1480, 1072]];
  return { x: xs[fromRight]!, w, ...(last ? { y: 458, h: 428 } : { y: 148, h: 738 }) };
}

/** Played this far behind what has come, so that the next piece is here before it is needed. */
const BEHIND_TICKS = 80;
/** Where the picture should stand after `dt` ms, from `at`, with the run let go as far as `tk`: at its own pace, a shade faster or slower to stay just behind. */
export function playOn(at: number, tk: number, dt: number): number {
  const behind = tk - at;
  // Far behind (the TV has just come, or a course has just let go of a stretch): there at once.
  if (behind > 6 * 60) return tk - BEHIND_TICKS;
  const pace = behind > BEHIND_TICKS * 2 ? 1.3 : behind < BEHIND_TICKS / 2 ? 0.75 : 1;
  return Math.min(tk, at + (dt * 60 * pace) / 1000);
}
