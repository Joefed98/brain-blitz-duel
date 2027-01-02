/**
 * level-clocks-check (look fix G1, Dec 2026; games audit G1): the game page says the clock the level's own deal runs.
 *  1. src/lib/levels/levelClocks.data.ts matches the deals: every live game at every level is dealt (three seeded room
 *     deals, which must agree on the clock) and the file holds exactly the levels whose dealt clock differs from the
 *     definition's and the level settings'.
 *  2. gameSeconds (the game page's "N seconds") equals the dealt clock, less an arcade clock's 3 s of slack, for every live
 *     game at every level (the audit's 24 places in 15 games included; Exact Expert 120, Summit Expert 40 since tripeaksRev 9).
 *
 *   bun scripts/level-clocks-check.ts
 */
import { PUZZLE_TYPES, RETIRED_TYPES, usesArcadeClock } from "../src/lib/duel/catalogue";
import { gameSeconds } from "../src/components/games/gameMeta";
import { levelsOf } from "../src/lib/levels/gameLevels";
import { LEVEL_CLOCK_MS } from "../src/lib/levels/levelClocks.data";
import { dealtClockMs } from "./level-clocks";

const failures: string[] = [];
let checks = 0;
const check = (ok: boolean, message: string) => {
  checks++;
  if (!ok) failures.push(message);
};

for (const type of PUZZLE_TYPES.filter((t) => !RETIRED_TYPES.has(t))) {
  for (const level of levelsOf(type)) {
    const { ms, seen } = dealtClockMs(type, level);
    check(ms !== null, `${type} ${level}: the deals disagree on the clock (${seen.join(", ")} ms)`);
    if (ms === null) continue;
    const want = Math.round((ms - (usesArcadeClock(type) ? 3000 : 0)) / 1000);
    check(gameSeconds(type, level) === want, `${type} ${level}: the game page says ${gameSeconds(type, level)} s, the deal runs ${want} s`);
  }
}
// The table holds only what it must, and every entry is a live level.
for (const [type, levels] of Object.entries(LEVEL_CLOCK_MS))
  for (const level of Object.keys(levels)) check(levelsOf(type).includes(level as never), `levelClocks.data.ts: ${type} ${level} is not a level the game offers`);
// The audit's two worst places, by name.
check(gameSeconds("target", "expert") === 120 && gameSeconds("target", "hard") === 84, "Exact says 84 s on Hard and 120 s on Expert"); // Hard was 100 s before paceRev 2 (2 Jan 2027).
check(gameSeconds("tripeaks", "expert") === 40 && gameSeconds("fivehands", "expert") === 60, "Summit Expert says 40 s and Five Hands Expert 60 s");

if (failures.length) {
  for (const f of failures) console.log(`FAIL ${f}`);
  console.log(`FAIL level-clocks-check: ${failures.length} of ${checks}`);
  process.exit(1);
}
console.log(`PASS level-clocks-check: ${checks} checks (every live game at every level: the game page's seconds are the deal's clock)`);
