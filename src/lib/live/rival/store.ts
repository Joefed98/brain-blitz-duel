/**
 * Where the opponent's run comes from in a ranked race: one source, set by the room (useRivalGhost.ts) and read by the renderers
 * (through courseGhosts.renderer.ts) and the gap line (useRaceGap.ts). A source is anything that can say where they are now and
 * what is known of their run, so a live match's server could stand in for the room's channel with no change to either reader.
 */
import { RIVAL_DELAY_MS, type RivalRules, type RivalSample } from "./rules";
import { furthestAt } from "@/lib/rated/raceGap";
import { LiveRival, viewAt, type RivalView } from "./track";

export interface RivalSource {
  /** Where to draw them at `now` (ms since the round's puzzle phase began), or null for no ghost. Asked once a frame. */
  view(now: number): RivalView | null;
  /** What is known of their run, for the gap. */
  samples(now: number): readonly RivalSample[];
}

interface Race {
  source: RivalSource;
  /** Ms since the round's puzzle phase began. */
  clock: () => number;
  mine: () => readonly RivalSample[];
  /** From here on nothing of the opponent shows (the hidden last fifth). */
  quietFrom: number;
}
let race: Race | null = null;

export function setRivalRace(next: Race | null): void {
  race = next;
}
/** The race on now and its moment, or null: none, or its hidden finish. */
export function rivalRaceNow(): { source: RivalSource; now: number; mine: readonly RivalSample[] } | null {
  if (!race) return null;
  const now = race.clock();
  return now < 0 || now >= race.quietFrom ? null : { source: race.source, now, mine: race.mine() };
}

/** Not heard from for this long, a live rival's ghost goes. */
const LOST_MS = 2_500;

/** A rival on the room's live channel: `hear` takes each batch as it comes. */
export function liveSource(rules: RivalRules, clock: () => number): RivalSource & { hear(batch: readonly RivalSample[]): void } {
  const rival = new LiveRival(rules, RIVAL_DELAY_MS);
  const lost = (now: number) => now - (rival.samples[rival.samples.length - 1]?.[0] ?? -Infinity) > LOST_MS;
  return {
    hear: (batch) => rival.hear(batch, clock()),
    view: (now) => (lost(now) ? null : rival.view(now)),
    // Gone quiet, they still hold the times they set as far as they were seen to go; past that there is nothing to say.
    samples: (now) => (lost(now) && (furthestAt(rival.samples, now) ?? 0) <= (furthestAt(race?.mine() ?? [], now) ?? 0) ? [] : rival.samples),
  };
}

/**
 * A recorded run, known from before the round as far as its hidden last fifth. Its clock is the run's own, so it is played on
 * this phone's run clock (`offset`, own.ts): a page that was slow to start does not race from behind.
 */
export function recordedSource(rules: RivalRules, run: readonly RivalSample[], offset: () => number): RivalSource {
  let shifted: { by: number; list: readonly RivalSample[] } | null = null;
  return {
    // Over (finished, or out): it stands there a moment and goes.
    view: (now) => (now - offset() > (run[run.length - 1]?.[0] ?? 0) + 1_000 ? null : viewAt(run, now - offset(), rules)),
    samples: () => {
      const by = Math.round(offset());
      if (!shifted || Math.abs(shifted.by - by) > 20) shifted = { by, list: run.map(([ms, a, b, c, along]) => [ms + by, a, b, c, along] as const) };
      return shifted.list;
    },
  };
}
