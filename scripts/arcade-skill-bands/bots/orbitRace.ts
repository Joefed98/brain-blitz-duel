/**
 * Orbit's player on orbitRev 20 (the race to the sun). At each catch they take a moment to see the new orbit, then watch the
 * launch points come round. The forks of the real sim (orbit-race-oracle.ts) stand in for what a player learns to see: where
 * a launch now would go. Better players see more of it (the pass that skips a planet, a black hole, a deep catch, how much
 * charge a longer flight needs) and wait only while it pays; weaker ones go for the next planet when they feel charged.
 * The press lands with their own timing error, a lapse makes it later, and a mistake is a launch at the wrong moment.
 */
import type { ArcadeInputEvent } from "../../../src/lib/arcade/engine";
import { OR, type OrbitRaceState } from "../../../src/lib/arcade/orbitRace";
import { OP, raceOptions, tapAt, type RaceOption } from "../../orbit-race-oracle";
import type { SkillBot } from "../bot";
import type { SkillLevel } from "../human";

/** A steady orbit is read like a beat: this many times the level's timing spread. */
const LAUNCH_READ = 1;
/** Ticks either side a player wants round their moment. */
const ROOM: Record<SkillLevel, number> = { weak: 2, average: 2, good: 2, great: 2, near: 2, elite: 2, perfect: 2 };
/** How many ticks of waiting a tick more room is worth to them. */
const SAFE: Record<SkillLevel, number> = { weak: 14, average: 12, good: 8, great: 4, near: 3, elite: 2, perfect: 2 };
/** Chance of seeing a launch further than the next planet, or a black hole. */
const FAR: Record<SkillLevel, number> = { weak: 0.05, average: 0.2, good: 0.45, great: 0.65, near: 0.85, elite: 0.95, perfect: 1 };
/** Extra ticks spent waiting for more charge than the moment needs. */
const DAWDLE: Record<SkillLevel, number> = { weak: 70, average: 45, good: 25, great: 12, near: 5, elite: 2, perfect: 0 };
/** What a planet of progress is worth in ticks when the longer launches are weighed. */
const PLANET = 60;

export const orbitRaceBot: SkillBot = ({ game, seed, human }) => {
  let s = game.init(seed) as OrbitRaceState;
  const events: ArcadeInputEvent[] = [];
  let press = -1;
  let planned = false;
  while (!s.ended) {
    if (s.flying === 0 && !(s.hold ?? 0) && !(s.warp ?? 0) && !planned) {
      planned = true;
      const from = s.tick + Math.max(OP.react, Math.round(human.reactionMs() / (1000 / 60)) >> 1) + (DAWDLE[human.level] ? human.int(0, DAWDLE[human.level]) : 0);
      const sees = human.chance(FAR[human.level]);
      const pick = (look: number, room: number): RaceOption | null => {
        let best: RaceOption | null = null, cost = Number.POSITIVE_INFINITY;
        for (const o of raceOptions(s, look)) {
          if (o.t < from || o.room < room || (o.flight.hit !== "planet" && o.flight.hit !== "hole") || o.flight.to <= s.cur) continue;
          if (!sees && o.flight.to > s.cur + 1) continue;
          const land = o.t + o.flight.ticks + (o.flight.hit === "hole" ? OR.warp : 0);
          const c = land - s.tick - PLANET * (o.flight.to - s.cur) + (sees ? Math.trunc(o.flight.depth / 16) : 0) - SAFE[human.level] * Math.min(6, o.room);
          if (c < cost) [best, cost] = [o, c];
        }
        return best;
      };
      const o = pick(OP.look, ROOM[human.level]) ?? pick(OP.wait, ROOM[human.level]) ?? pick(OP.look, 0);
      const late = human.chance(human.p.lapse) ? human.int(4, 12) : 0;
      const wrong = human.chance(human.p.mistake) ? human.int(-14, 14) : 0;
      press = o ? Math.max(s.tick + 1, o.t + human.timingTicks(LAUNCH_READ) + late + wrong) : s.tick + 60;
    }
    let e: ArcadeInputEvent | null = null;
    if (press >= 0 && s.tick + 1 >= press) {
      e = tapAt(s.tick + 1);
      events.push(e);
      press = -1;
    }
    const was = s;
    s = game.step(s, e) as OrbitRaceState;
    if (s.flying === 0 && (was.flying > 0 || s.race.lostAt !== was.race.lostAt || s.captured !== was.captured)) planned = false;
  }
  return { events };
};
