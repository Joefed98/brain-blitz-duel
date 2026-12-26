/**
 * The staged intro demo's feed for the arcade stages (24 Dec 2026, display only). The intro mounts a game's real play
 * screen (src/components/duel/StagedDemo.tsx) and plays a recorded run into it: while a feed is on, the sim takes its
 * inputs from that run by sim tick and from nowhere else (engine.ts `holdInputsTo`), so the demo's run is the recorded one
 * on every phone however its frames fall. The thumb's touches still reach the stage, for what it draws under a finger (an
 * aim line, a pressed button), but never its input log.
 *
 * `cut` jumps the stage to a state the demo's player stepped the same sim to: a demo is cut together from parts of a run.
 * Off (null) everywhere but a mounted intro demo; a live round never sees one, and nothing here is read by a sim.
 */
import { holdInputsTo, type ArcadeInputEvent } from "./engine";

interface Feed {
  events: ReadonlyMap<number, ArcadeInputEvent>;
  taps: ReadonlySet<number>;
  cut: { state: unknown } | null;
  /** The last sim tick the stage asked an input for. */
  tick: number;
}

let feed: Feed | null = null;

/** Starts (or replaces) the feed at a cut: `state` is the sim state the stage carries on from. */
export function startDemoFeed(run: { events: ReadonlyMap<number, ArcadeInputEvent>; taps: ReadonlySet<number> }, state: unknown, tick: number): void {
  feed = { ...run, cut: { state }, tick };
  holdInputsTo({ event: (event) => run.events.get(event.t) === event, tap: (t) => run.taps.has(t) });
}

export function stopDemoFeed(): void {
  if (!feed) return;
  feed = null;
  holdInputsTo(null);
}

export const demoFeedOn = (): boolean => feed !== null;

/** The sim tick the demo has reached (the last one the stage asked an input for), or null with no feed. */
export const demoFeedTick = (): number | null => (feed && !feed.cut ? feed.tick : null);

/** How long a sim stands on one tick before it counts as over (a hit-stop is far shorter). */
export const DEMO_STILL_MS = 400;

/** Once per cut: the state to carry on from (the stage then starts an empty log). Null at every other tick. */
export function demoCut(): { state: unknown } | null {
  if (!feed?.cut) return null;
  const cut = feed.cut;
  feed.cut = null;
  cuts += 1;
  return cut;
}

let cuts = 0;
/** How many cuts have been made: the effects layer starts its memory afresh at each, so nothing the cut skips fires as if it had just happened. */
export const demoCuts = (): number => cuts;

const seenAt = new WeakMap<object, number>();
/**
 * Whether a cut was made since a renderer's kept memory was first asked about: it starts afresh then, as it does when the
 * tick goes back. Never true in a live round.
 */
export function cutSince(memory: object): boolean {
  const at = seenAt.get(memory);
  if (at === undefined) seenAt.set(memory, cuts);
  return at !== undefined && at !== cuts;
}

/** The recorded run's event on tick `t`; undefined with no feed on. */
export function demoEventAt(t: number): ArcadeInputEvent | null | undefined {
  if (!feed) return undefined;
  feed.tick = t;
  return feed.events.get(t) ?? null;
}

/** Whether the recorded run taps on tick `t`; undefined with no feed on. */
export function demoTapAt(t: number): boolean | undefined {
  if (!feed) return undefined;
  feed.tick = t;
  return feed.taps.has(t);
}
