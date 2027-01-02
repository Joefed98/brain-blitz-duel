/** Orbit (orbitRev 21): planet to planet to the sun. Its course is dealt from a bank, so the ticket carries the whole of it (orbitDeal.ts). */
import { ORBIT_REV_CRAFT } from "@/lib/arcade/orbit";
import { OR, ORBIT_RACE_OF, raceUnits, type OrbitRaceState } from "@/lib/arcade/orbitRace";
import { orbitRev3Game, orbitStartForPuzzle, type OrbitRev3State } from "@/lib/arcade/orbitRev3";
import type { RaceSolo } from "../solo";
import { packOrbit, unpackOrbit } from "./orbitDeal";

/** One sixteenth of a planet; within it, whoever has wound up the longer is the nearer to going. */
const UNIT = 1_000;

export const orbitLive: RaceSolo<OrbitRaceState> = {
  id: "orbitlive",
  rev: 1,
  type: "orbit",
  runTicks: OR.runTicks,
  go: 0,
  inputRanges: orbitRev3Game.inputRanges!,
  late: "latest",
  deal: (p) => {
    if (p.type !== "orbit" || p.orbitRev !== ORBIT_REV_CRAFT || !p.planets || !p.holes || !p.extras) return null;
    const deal = packOrbit({ planets: p.planets, holes: p.holes, extras: p.extras });
    return deal && { seed: p.seed, deal };
  },
  course: (seed, level, deal) => {
    const start = orbitStartForPuzzle({ orbitRev: ORBIT_REV_CRAFT, ...unpackOrbit(deal), level, seed })!() as OrbitRaceState;
    return {
      init: () => start,
      step: (s, input) => orbitRev3Game.step(s as OrbitRev3State, input) as OrbitRaceState,
      over: (s) => orbitRev3Game.isOver(s as OrbitRev3State),
      home: (s) => s.finished > 0,
      length: ORBIT_RACE_OF * UNIT,
      far: (s) => raceUnits(s) * UNIT + (s.flying ? UNIT - 1 : Math.trunc((s.race.charge * (UNIT - 2)) / OR.full)),
      pace: () => UNIT,
      letGo: () => null,
      shared: ["planets", "holes", "moons", "fields", "dust"],
    };
  },
};
