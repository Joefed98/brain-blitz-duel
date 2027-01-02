/**
 * orbit-paced-check: Orbit on orbitRev 22, the longer race (2 Jan 2027; docs/arcade-standard/orbit.md "orbitRev 22"). What it does not
 * change is orbitRev 20 and 21, whose own checks (orbit-race-check, orbit-craft-check) still hold them.
 *
 *  1. Rooms deal rev 22 on orbitRev 21's own courses; with arcadePreDifficulty pinned, rev 21 as before; the score's parts are the same.
 *  2. Every course reaches exactly 200 through the server's grade on its stored run (eight a level; all with --full).
 *  3. The rules: no launch before the engine has lit, a lost flight goes back to the furthest planet and costs 0.4 s, a flight covers
 *     the ground it used to and takes longer, and each harder level is no kinder.
 *     A tap in the last moments of the hold after a slip goes as the hold ends; an earlier one is lost; drumming leaves no sooner.
 *  4. The dots ahead of the rocket end where a launch would, and show only while it can launch.
 *  5. orbitRev 21's state carries none of it and plays as it did.
 *
 *   bun scripts/orbit-paced-check.ts [--full]
 */
import { ORBIT_REV_CRAFT, ORBIT_REV_PACED } from "../src/lib/arcade/orbit";
import { OR, OR22, ORBIT_CRAFT_STD_SPEC, ORBIT_KEEP_TICKS, ORBIT_PACED_LEVELS, ORBIT_PACED_STD_SPEC, ORBIT_RACE_LEVELS, ORBIT_RACE_LEVELS_LIST, raceLit, raceNumbers, raceStep, raceVel, type OrbitRaceState } from "../src/lib/arcade/orbitRace";
import { orbitStartForPuzzle } from "../src/lib/arcade/orbitRev3";
import { generateOrbit } from "../src/lib/duel/arcade.server";
import { withDealOptions } from "../src/lib/duel/dealEra";
import { PUZZLE_INSTRUCTIONS } from "../src/lib/duel/instructions";
import { orbitCraftCourseForSeed } from "../src/lib/duel/orbitCraftBank.server";
import { ACTION_LEVELS } from "./action-gameplay-lib";
import { orbitCraftPuzzle } from "./orbit-craft-deal";
import { orbitPacedCount, orbitPacedGood, orbitPacedProof, orbitPacedPuzzle, orbitPacedWitness } from "./orbit-paced-deal";
import { raceOptions, tapAt } from "./orbit-race-oracle";

const FULL = process.argv.includes("--full") || process.env["CHECKS_FULL"] === "1";
let bad = 0;
const ok = (good: boolean, text: string) => {
  console.log(`${good ? "PASS" : "FAIL"} ${text}`);
  if (!good) bad++;
};
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
const startOf = (p: Parameters<typeof orbitStartForPuzzle>[0]) => orbitStartForPuzzle(p)!() as OrbitRaceState;

/* 1. */
for (const level of ACTION_LEVELS) {
  const lv = level === "normal" ? undefined : level;
  const p = generateOrbit(lv), row = orbitCraftCourseForSeed(p.seed, level);
  ok(p.orbitRev === ORBIT_REV_PACED && same([p.planets, p.holes, p.extras], [row.p, row.h, row.x]), `1: rooms deal orbitRev 22 on ${level}'s own course for the seed`);
  const q = withDealOptions({ pins: ["arcadePreDifficulty"] }, () => generateOrbit(lv));
  const old = orbitCraftCourseForSeed(q.seed, level);
  ok(q.orbitRev === ORBIT_REV_CRAFT && same([q.planets, q.holes, q.extras], [old.p, old.h, old.x]), `1: with arcadePreDifficulty pinned ${level} is orbitRev 21 as before`);
}
ok(same({ ...ORBIT_PACED_STD_SPEC, rev: 0 }, { ...ORBIT_CRAFT_STD_SPEC, rev: 0 }) && ORBIT_PACED_STD_SPEC.rev === 22, "1: the score's parts are orbitRev 21's under its own stamp");
ok(/dots/i.test(JSON.stringify(PUZZLE_INSTRUCTIONS.orbit)), "1: the help says what the dots ahead of the rocket are");

/* 2. */
const witness = orbitPacedWitness();
for (const level of ACTION_LEVELS) {
  const n = orbitPacedCount(level), step = FULL ? 1 : Math.floor(n / 8);
  let good = 0, tried = 0;
  for (let i = 0; i < n; i += step) {
    tried++;
    const g = orbitPacedProof(level, i, witness[level][i]!);
    good += Number(orbitPacedGood(g) && g.state.endedTick <= ORBIT_PACED_LEVELS[level].target);
  }
  ok(good === tried && witness[level].length === n, `2: ${level}: ${good} of ${tried} courses reach 200 through the server's grade, no crash, no miss`);
}

/* 3. */
for (const [i, level] of ORBIT_RACE_LEVELS_LIST.entries()) {
  const o = OR22[i]!, cfg = ORBIT_PACED_LEVELS[level];
  ok(o.slow * o.flight >= OR.slow * OR.flight && o.slow < OR.slow && o.fast < OR.fast && o.slow < o.fast && o.sector === 1, `3: ${level}: a launch with no charge reaches as far as it did, and takes longer`);
  ok(same({ ...cfg, fill: 0, light: 0, target: 0 }, { ...ORBIT_RACE_LEVELS[level], fill: 0, light: 0, target: 0 }) && cfg.target < OR.runTicks - 900, `3: ${level}: the course's own settings are untouched, and 200 is home with 15 s or more to spare`);
  let s = startOf(orbitPacedPuzzle(level, 3));
  const first = s;
  let early = 0;
  while (!raceLit(s.race)) {
    early += Number(raceStep(s, tapAt(s.tick + 1)).flying > 0);
    s = raceStep(s, null);
  }
  ok(early === 0 && s.tick > first.tick && s.tick - first.tick < 75 && raceStep(s, tapAt(s.tick + 1)).flying > 0, `3: ${level}: no launch in the ${s.tick - first.tick} ticks before the engine lights, and one from then on`);
  // Seven planets on, then out into space: back to the furthest planet.
  const taps = witness[level][3]!;
  for (const t of taps) {
    while (s.tick + 1 < t) s = raceStep(s, null);
    if (s.cur >= 7) break;
    s = raceStep(s, tapAt(t));
    while (s.flying > 0 || (s.warp ?? 0) > 0) s = raceStep(s, null);
  }
  const at = s.cur, lost = raceOptions(s, 600).find((x) => x.flight.hit === "miss" && x.room > 1);
  if (!lost) ok(false, `3: ${level}: a launch into space from planet ${at}`);
  else {
    while (s.tick + 1 < lost.t) s = raceStep(s, null);
    s = raceStep(s, tapAt(lost.t));
    while (s.flying > 0) s = raceStep(s, null);
    ok(at % 5 !== 0 && s.cur === at && s.hold === 24 && raceLit(s.race), `3: ${level}: a lost flight from planet ${at} goes back to it for 24 ticks, the engine still warm`);
    // The tap at the end of the hold.
    const held = (when: (hold: number) => boolean, ticks = 26) => {
      let q = s;
      for (let i = 0; i < ticks && !q.flying; i++) q = raceStep(q, when(q.hold ?? 0) ? tapAt(q.tick + 1) : null);
      return q;
    };
    const first = s.tick + 25;
    const starts = Array.from({ length: 24 }, (_, i) => held((h) => h === i + 1)).map((q) => (q.flying ? q.releaseTick : 0));
    ok(starts.every((t, i) => t === (i < ORBIT_KEEP_TICKS ? first : 0)), `3: ${level}: a tap in the hold's last ${ORBIT_KEEP_TICKS} ticks launches on the first tick after it, an earlier one is lost`);
    ok(held(() => true).releaseTick === first && same({ ...held(() => true).race, kept: 0 }, { ...held((h) => h === 0).race, kept: 0 }), `3: ${level}: drumming through the hold leaves no sooner, and no stronger, than a tap on the tick after it`);
  }
}
ok(ORBIT_RACE_LEVELS_LIST.every((_, i) => i === 0 || OR22[i]!.slow <= OR22[i - 1]!.slow), "3: no harder level flies quicker");

/* 4. */
{
  let s = startOf(orbitPacedPuzzle("normal", 0));
  while (!raceLit(s.race)) s = raceStep(s, null);
  const reach = (q: OrbitRaceState) => { const v = raceVel(q.race.here, q.angle, q.race.charge, raceNumbers(q.race)); return Math.hypot(v.vx, v.vy) * raceNumbers(q.race).flight; };
  const a = reach(s);
  for (let i = 0; i < 90; i++) s = raceStep(s, null);
  ok(reach(s) > a * 1.1, "4: circling longer carries the launch further");
}

/* 5. */
{
  const p = orbitCraftPuzzle(orbitCraftCourseForSeed(0, "normal"), "normal"), s = startOf(p);
  const slip = { ...s, hold: 3 } as OrbitRaceState;
  ok(!("kept" in raceStep(slip, tapAt(slip.tick + 1)).race), "5: orbitRev 21 loses a tap in the hold, as it did");
  ok(!("paced" in s.race) && raceNumbers(s.race) === OR && raceLit(s.race) && raceStep(s, tapAt(s.tick + 1)).flying > 0, "5: orbitRev 21 keeps its own numbers, and launches from its first tick");
}
console.log(bad ? `FAIL: ${bad}` : "orbit-paced-check: all good");
process.exit(bad ? 1 : 0);
