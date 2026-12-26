/**
 * Orbit on the arcade scoring standard (orbitRev 13, 29 Oct 2026; orbitRev 14, the fuel meter, 1 Nov 2026;
 * docs/arcade-standard/orbit.md).
 * Changed with Joe's approval, 15 Nov 2026 (routine consequence of the Action overhaul): rooms deal orbitRev 15 (grace,
 * orbitRev 14's parts and courses; a slip respawns at the last planet caught, after a 3 s hold), so the entry runs
 * on orbitRev 15; a single release that runs dry now respawns instead of ending the run.
 * Changed with Joe's approval, 15 Nov 2026 (routine consequence of the Action overhaul): rooms deal orbitRev 16 (bigger
 * planets, orbitRev 15's play and parts on the same courses), so the entry runs on orbitRev 16.
 * Changed with Joe's approval, 23 Nov 2026 (routine consequence of D5's orbitRev 17, the lost flight): the entry runs on
 * orbitRev 17, `before` 16.
 *
 * Rooms deal orbitRev 14: the fuel bank's zigzag courses (src/lib/duel/orbitFuelBank.server.ts,
 * scripts/orbit-fuel-bank.ts), scored on orbitRev 13's parts.
 * perfect(): the fuel bank's witness tap logs (scripts/orbit-fuel-lib.ts, the oracle) replayed through the server on
 * orbitRev 14: every bank course's witness takes every mote, slingshot and field (and 2 or 3 black holes) and at least 21 perfect orbits and
 * reaches the sun with half the run or more left (the bank keeps only such courses), so it scores 200; the first 40 are
 * replayed here (orbit-fuel-check replays every one). One built state (the sun with every feature taken, quickly) is
 * scored by the sim as well.
 * played(): SET CHECKPOINT only (one input, no flight), and a single release into empty space that runs dry.
 * idle(): no input at all.
 */
import type { ArcadeInputEvent } from "../../src/lib/arcade/engine";
import { orbitCheckpoint, ORBIT_INPUT_CHECKPOINT, ORBIT_INPUT_TAP, ORBIT_REV_LOST, ORBIT_REV_OC, ORBIT_REV_CHASE } from "../../src/lib/arcade/orbit"; // Changed with Joe's approval, 23 Nov 2026 (D5's orbitRev 17); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps): ORBIT_REV_OC for ORBIT_REV_BIG // Changed with Joe's approval, 19 Dec 2026 (routine consequence of the Action build's orbitRev 19)
import { orbitRev3Game, orbitStartForPuzzle, ORBIT_STD_V19, type OrbitRev3State } from "../../src/lib/arcade/orbitRev3"; // Changed with Joe's approval, 23 Nov 2026 (D5's orbitRev 17): initLostFrom; 27 Nov 2026: ORBIT_STD_V17 for ORBIT_STD; Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps): orbitStartForPuzzle and ORBIT_STD_V18 // Changed with Joe's approval, 19 Dec 2026 (routine consequence of the Action build's orbitRev 19)
import { encodeOrbitRun, replayOrbitRun } from "../../src/lib/duel/orbit";
import { ORBIT_FUEL_BANK, type OrbitFuelBankEntry } from "../../src/lib/duel/orbitFuelBank.server";
import type { StdEntry, StdRun } from "../arcade-standard/entry";

const ev = (t: number, k: number): ArcadeInputEvent => ({ t, k, a: 0, b: 0, c: 0, d: 0 });
// Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps): orbitRev 18 is orbitRev 17's start with the Overcharge window from the course's seed, as the server's replay builds it.
const startOf = (e: OrbitFuelBankEntry) => orbitStartForPuzzle({ orbitRev: ORBIT_REV_CHASE, planets: e.planets, holes: e.holes, extras: e.extras, seed: e.seed })!(); // Changed with Joe's approval, 23 Nov 2026 (D5's orbitRev 17) // Changed with Joe's approval, 19 Dec 2026 (routine consequence of the Action build's orbitRev 19)

/** Plays an input log on the sim as the phone does (checkpoints every 300 ticks) and grades it through the server's replay. */
export function orbitFuelServerScore(e: OrbitFuelBankEntry, events: ArcadeInputEvent[]): { score: number; flagged: boolean; state: OrbitRev3State } {
  const at = new Map(events.map((x) => [x.t, x]));
  let s = startOf(e);
  const checkpoints: unknown[] = [];
  while (!s.ended && s.tick < orbitRev3Game.runTicks) {
    s = orbitRev3Game.step(s, at.get(s.tick + 1) ?? null);
    if (s.tick % 300 === 0) checkpoints.push(orbitCheckpoint(s as never));
  }
  const raw = encodeOrbitRun({ seed: e.seed, claimedScore: orbitRev3Game.score(s), events, inputs: [], taps: [], endTick: s.tick, checkpoints } as never);
  const r = replayOrbitRun(e.seed, raw, ORBIT_REV_CHASE, e.planets, e.holes, e.extras); // Changed with Joe's approval, 23 Nov 2026 (D5's orbitRev 17); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps) // Changed with Joe's approval, 19 Dec 2026 (routine consequence of the Action build's orbitRev 19)
  return { score: r.flagged ? -1 : r.score, flagged: Boolean(r.flagged), state: r.state as OrbitRev3State };
}

export const entry: StdEntry = {
  type: "orbit",
  field: "orbitRev",
  rev: ORBIT_REV_CHASE, // Changed with Joe's approval, 23 Nov 2026 (D5's orbitRev 17); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps) // Changed with Joe's approval, 19 Dec 2026 (routine consequence of the Action build's orbitRev 19)
  before: ORBIT_REV_OC, // Changed with Joe's approval, 23 Nov 2026 (D5's orbitRev 17); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps) // Changed with Joe's approval, 19 Dec 2026 (routine consequence of the Action build's orbitRev 19)
  // Changed with Joe's approval, 27 Nov 2026 (routine consequence of D5's orbitRev 17): its own lines, ORBIT_STD_V17.
  // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps): orbitRev 18's spec, ORBIT_STD_V17's parts with its own stamp.
  parts: ORBIT_STD_V19.parts, // Changed with Joe's approval, 19 Dec 2026 (routine consequence of the Action build's orbitRev 19)
  spec: ORBIT_STD_V19, // Changed with Joe's approval, 19 Dec 2026 (routine consequence of the Action build's orbitRev 19)
  perfect: () => {
    const runs: StdRun[] = [];
    for (const e of ORBIT_FUEL_BANK.slice(0, 40)) {
      const r = orbitFuelServerScore(e, e.taps.map((t) => ev(t, ORBIT_INPUT_TAP)));
      runs.push({ label: `witness of fuel-bank course ${e.seed} (server replay)`, score: r.score });
    }
    // Built: the sun reached with 50 s left, every mote, slingshot and field taken and 21 perfect orbits.
    const s0 = startOf(ORBIT_FUEL_BANK[0]!);
    const built = { ...s0, finished: 1, ended: 1, endedTick: 2400, best: 40, dustGot: 2 ** 30 - 1, slung: 15, threaded: 7, perfect: 21, acted: 1 } as OrbitRev3State;
    runs.push({ label: "built: the sun with 50 s left and every feature", score: orbitRev3Game.score(built) });
    return runs;
  },
  played: () => {
    const e = ORBIT_FUEL_BANK[0]!;
    const runs: StdRun[] = [{ label: "SET CHECKPOINT only, then no release", score: orbitFuelServerScore(e, [ev(5, ORBIT_INPUT_CHECKPOINT)]).score }];
    // A single release that flies no sixteenth toward planet 1 and slips (dry or a crash; on orbitRev 15 it respawns and
    // sits out the clock): the first such delay.
    for (let d = 1; d < 400; d++) {
      const r = orbitFuelServerScore(e, [ev(d, ORBIT_INPUT_TAP)]);
      if (r.state.best === 0 && (r.state.reach ?? 0) === 0 && (r.state.autoRespawns ?? 0) === 1) {
        runs.push({ label: `one release at tick ${d} that slips at once`, score: r.score });
        break;
      }
    }
    return runs;
  },
  idle: () => [{ label: "no input (server replay)", score: orbitFuelServerScore(ORBIT_FUEL_BANK[0]!, []).score }],
  help: { terms: ["Planets", "130", "34 s left"] }, // Changed with Joe's approval, 27 Nov 2026 (D5's orbitRev 17: its help states the speed line)
};
