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
  slide: ["Hold his own surface to slide", 5, (s, was) => s.unders > was.unders],
};

/** The first good place for each moment, none of them overlapping, in the order they come. */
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
    if (s.cue & FR_SMASH) put("smash", 110, 80);
    else if (s.cue & FR_LATE) put("late", 90, 70);
    else if (s.leaps > was.leaps && !s.dash) put("leap", 70, 80);
    if (s.cue & FR_UNDER) put("slide", 70, 70);
    rise = s.charge > was.charge ? rise + 1 : 0;
    if (rise === 130) put("ring", 130, 30);
    was = frClone(s);
  }
  // The rarest first, then whatever still has room.
  for (const kind of ["smash", "slide", "ring", "late", "leap"] as const) {
    const fits = all.find((b) => b.kind === kind && out.every((o) => b.to < o.from - 2 || b.from > o.to + 2));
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
