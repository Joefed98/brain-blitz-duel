/**
 * arcade-standard-check's entry for `orbit` (orbitRev 21, the race to the sun with the bigger craft, Action; docs/arcade-standard/orbit.md
 * "orbitRev 20"). Perfect runs are the bank's proved ones (orbit-craft-deal.ts) through the server's grade on dealt courses at every
 * level; the core is the furthest point on a straight line and speed falls from 50 at the level's target to 0 at the buzzer.
 * The older stamps' entry (orbitRev 19) is proved beside it (scripts/arcade-standard-archive/orbit.ts, release-standard.ts).
 */
import { ORBIT_REV_CRAFT, ORBIT_TOTAL } from "../../src/lib/arcade/orbit";
import { OR, ORBIT_RACE_LEVELS, ORBIT_RACE_LEVELS_LIST, ORBIT_RACE_OF, ORBIT_CRAFT_STD_SPEC, type OrbitRaceState } from "../../src/lib/arcade/orbitRace";
import { orbitRev3Game, orbitStartForPuzzle } from "../../src/lib/arcade/orbitRev3";
import { revealStdParts } from "../../src/lib/arcade/revealStdParts";
import { ORBIT_CRAFT_EXTRAS } from "../../src/lib/duel/orbitCraftBank.server";
import type { ActionLevel } from "../action-gameplay-lib";
import { craftRow, orbitCraftProof, orbitCraftPuzzle, orbitCraftWitness } from "../orbit-craft-deal";
import { tapAt } from "../orbit-race-oracle";
import type { StdEntry } from "./entry";

const deal = (level: ActionLevel, n = 0) => orbitCraftPuzzle(craftRow(n, level, ORBIT_CRAFT_EXTRAS[level][n]!), level);
const start = (level: ActionLevel, n = 0) => orbitStartForPuzzle(deal(level, n))!() as OrbitRaceState;
const parts = (s: OrbitRaceState) => revealStdParts("orbit", s)!;
const rec = (s: OrbitRaceState) => Object.fromEntries(parts(s).map((p) => [p.key, p.points]));
const maxes = (s: OrbitRaceState) => Object.fromEntries(parts(s).map((p) => [p.key, p.max]));
/** Normal's race with so many sixteenths of a planet flown, or the sun at a tick. */
const at = (units: number, tick: number = OR.runTicks): OrbitRaceState =>
  ({ ...start("normal"), acted: 1, tick, ended: 1, endedTick: tick, finished: units >= ORBIT_RACE_OF ? 1 : 0, best: Math.min(ORBIT_TOTAL, units >> 4), reach: units >= ORBIT_RACE_OF ? 0 : units & 15 }) as OrbitRaceState;
const target = ORBIT_RACE_LEVELS.normal.target;

export const entry: StdEntry = {
  type: "orbit",
  field: "orbitRev",
  rev: ORBIT_REV_CRAFT,
  before: 20,
  parts: ORBIT_CRAFT_STD_SPEC.parts,
  spec: ORBIT_CRAFT_STD_SPEC,
  liveSpec: true,
  perfect: () =>
    ORBIT_RACE_LEVELS_LIST.flatMap((level) =>
      [0, 1].map((n) => {
        const r = orbitCraftProof(deal(level, n), orbitCraftWitness()[level][n]!.map(tapAt));
        return { label: `${level} course ${n}'s planned run through the server's grade`, score: r.flagged ? -1 : r.score, parts: rec(r.state), partMaxes: maxes(r.state) };
      }),
    ),
  played: () => [{ label: "a launch that got nowhere", score: orbitRev3Game.score(at(0)), want: 1 }],
  idle: () => [{ label: "a rocket nobody launched", score: orbitCraftProof(deal("normal"), []).score }],
  help: { terms: ["towards the sun", "sooner"] },
  core: { fullAt: ORBIT_RACE_OF, at: (v: number) => at(v), parts: (s: OrbitRaceState) => parts(s) },
  extra(ok) {
    ok(rec(at(ORBIT_RACE_OF, target)).pace === 50 && rec(at(ORBIT_RACE_OF, target + 1)).pace! <= 50 && rec(at(ORBIT_RACE_OF, OR.runTicks)).pace === 0, "orbit: speed is 50 at the level's target and 0 at the buzzer");
    ok(orbitRev3Game.score(at(ORBIT_RACE_OF)) === 150 && orbitRev3Game.score(at(ORBIT_RACE_OF - 1)) === 149, "orbit: the sun is worth at least 150, anything short of it at most 149");
    // orbitRev 19 (its stored rounds) keeps its own parts.
    const { race: _race, ...rest } = start("normal");
    const old = revealStdParts("orbit", { ...rest, lost: 1, noCp: 1, dust: [], acted: 1 });
    ok(old?.map((p) => `${p.key} ${p.max}`).join() === "core 130,speed 20,dust 15,slings 12,fields 12,perfect 11", "orbit: a state without the race scores on orbitRev 19's parts");
  },
};
