/**
 * Roofbound's lava sprint (flipRev 19): the example cave's proved best run, made with real touches, every one on the tick it was proved on. The clips are
 * the run's own moments that teach the game, each found by running the log through the sim first: a leap, a leap left late, the ring filling on crystal,
 * the dash through cracked rock and the slide under a bar.
 */
import { FR_LATE, FR_SMASH, FR_UNDER, frClone, frInit, frStep, type FrState } from "../../../src/lib/arcade/flipRace";
import { frLevelOf } from "../../../src/lib/arcade/flipRaceLevels";
import { frPoint, frWay } from "../../../src/lib/arcade/flipRaceView";
import { bestRun } from "../../flip-race/best";
import type { Driver, Play, Pt } from "../lib";

type Kind = "leap" | "late" | "ring" | "smash" | "slide";
interface Beat {
  kind: Kind;
  from: number;
  to: number;
}
const SAY: Record<Kind, [say: string, place: number, ok: (now: FrState, was: FrState) => boolean]> = {
  leap: ["Tap a surface to leap to it", 1, (s, was) => s.leaps > was.leaps],
  late: ["Leave late for a kick of speed", 2, (s, was) => s.lates > was.lates],
  ring: ["Run on crystal to fill the ring", 3, (s, was) => s.charge > was.charge],
  smash: ["Ring full: tap cracked rock to smash it", 4, (s, was) => s.smashes > was.smashes],
  slide: ["Hold his own surface to slide", 5, (s, was) => s.under !== was.under],
};

/** The best place for each moment, none of them overlapping, in the order they come. */
function beats(seed: number, level: unknown, events: ReturnType<typeof bestRun>): Beat[] {
  const s = frInit(seed, frLevelOf(level)),
    out: Beat[] = [];
  let k = 0,
    was = frClone(s),
    rise = 0;
  const all: Beat[] = [];
  while (!s.done && s.tick < 5400) {
    frStep(s, events[k]?.t === s.tick + 1 ? events[k++]! : null);
    const put = (kind: Kind, before: number, after: number): void => void (s.tick > before + 30 && all.push({ kind, from: s.tick - before, to: s.tick + after }));
    if (s.cue & FR_SMASH) put("smash", 120, 90);
    else if (s.cue & FR_LATE) put("late", 100, 90);
    if (s.leaps > was.leaps && !s.dash) put("leap", 50, 125);
    if (s.cue & FR_UNDER) put("slide", 100, 62);
    rise = s.charge > was.charge ? rise + 1 : 0;
    if (rise === 150) put("ring", 150, 40);
    was = frClone(s);
  }
  // The calmest of each (the fewest touches, so each one is seen, and none in the first half second), the rarest first, then whatever still has room.
  const rests = (b: Beat): boolean => !events.some((e) => e.b && e.t >= b.from && e.t < b.from + 30);
  const taps = (b: Beat): number => events.filter((e) => e.b && e.t >= b.from && e.t <= b.to).length;
  all.sort((a, b) => taps(a) - taps(b) || a.from - b.from);
  for (const kind of ["smash", "slide", "ring", "late", "leap"] as const) {
    const fits = all.find((b) => b.kind === kind && b.to < s.tick - 300 && rests(b) && out.every((o) => b.to < o.from - 2 || b.from > o.to + 2));
    if (!fits) throw new Error(`no room for a ${kind} on this cave`);
    out.push(fits);
  }
  return out.sort((a, b) => a.from - b.from);
}

export default (async (d: Driver) => {
  const { seed, level } = d.puzzle as { seed: number; level?: string },
    events = bestRun(frLevelOf(level), seed),
    box = (await d.page.locator("[data-game-region] [data-flip-cave]").boundingBox())!,
    way = frWay(box);
  // The thumb comes down on the near half of a surface, clear of the Captain on his own.
  const at = (lane: number): Pt => {
    const p = frPoint(way, lane, 1.5, lane % 3 === 1 ? 0.35 : 0.3);
    return [box.x + Math.max(26, Math.min(box.width - 26, p.x)), box.y + Math.max(30, Math.min(box.height - 30, p.y))];
  };
  const hands = new Map<number, () => Promise<void>>(events.map((e) => [e.t, () => (e.b ? d.press(at(e.a)) : d.release())]));
  // A long step of the page's clock can run a tick over, and the run is proved to the tick: single steps before every touch.
  for (const t of [...hands.keys()]) for (let k = 1; k <= 6; k++) if (t > k && !hands.has(t - k)) hands.set(t - k, async () => undefined);
  // One tick at a time: the page draws a frame every 16 ms, so a step of a whole tick can hold two of them, or none.
  const long = d.step.bind(d);
  d.step = async (n = 1) => {
    if (n !== 1) return long(n);
    const was = await d.tick();
    for (let i = 0; i < 12 && (await d.tick()) === was; i++) await d.page.clock.runFor(4);
  };
  for (const { kind, from, to } of beats(seed, level, events)) {
    await d.follow(hands, from);
    const was = await d.state<FrState>(),
      [say, place, ok] = SAY[kind];
    await d.clip(say, () => d.follow(hands, to), { place });
    const now = await d.state<FrState>();
    d.log(`${kind}: ticks ${was.tick} to ${now.tick}, hits ${now.hits}`);
    if (now.hits || !ok(now, was)) throw new Error(`"${say}" does not show it (hits ${now.hits})`);
  }
}) satisfies Play;
