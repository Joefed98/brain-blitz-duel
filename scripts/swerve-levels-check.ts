/**
 * Swerve on levels that really differ (swerveRev 8, 2 Jan 2027; docs/arcade-standard/swerve.md "swerveRev 8").
 *  1. Each level is a longer course than the one before, with thinner gaps, sharper bends, rock closer along the way and round it and
 *     ridges no lower, and the ship is never slower on a harder level.
 *  2. Nothing else of the race changed: the ship flies to swerveRev 7's numbers and the gap, the lines and the thinned rock are drawn.
 *  3. Everything swerve-race-check asks of a race, asked of swerveRev 8 (its rooms, 200 on all 480 dealt courses, its feel and its skills).
 *
 *   bun scripts/swerve-levels-check.ts [--part=1/4]
 */
import { svrFly, svrInit } from "../src/lib/arcade/swerveRace";
import { svrCourse, svrLevels, SVR_LEVEL_NAMES } from "../src/lib/arcade/swerveRaceCourse";
import { svrSight } from "../src/lib/arcade/swerveRace.sight";
import { SWERVE_V8_DEAL } from "../src/lib/duel/swerveDealV8.server";

const [part, parts] = (process.argv.find((a) => a.startsWith("--part="))?.slice(7) ?? "1/1").split("/").map(Number) as [number, number];
let checks = 0;
const failures: string[] = [];
const ok = (cond: boolean, label: string): void => {
  checks++;
  if (!cond) failures.push(label);
};
if (part === 1) {
  const L = SVR_LEVEL_NAMES.map((l) => svrLevels(8)[l]),
    middle = SVR_LEVEL_NAMES.map((l) => {
      const all = SWERVE_V8_DEAL[l].map(([seed]) => svrCourse(seed, l, 8).len / 256).sort((a, b) => a - b);
      return Math.round(all[all.length >> 1]!);
    });
  for (let i = 1; i < L.length; i++) {
    const a = L[i - 1]!,
      b = L[i]!,
      name = `${SVR_LEVEL_NAMES[i - 1]} to ${SVR_LEVEL_NAMES[i]}`;
    ok(middle[i]! >= middle[i - 1]! + 250, `levels: ${name}: the middle course is at least 250 m longer (${middle[i - 1]} to ${middle[i]} m)`);
    ok(b.slot < a.slot && b.sharp > a.sharp && b.gap < a.gap && b.clear < a.clear && b.ridge >= a.ridge, `levels: ${name}: thinner gaps, sharper bends, more rock along the way and closer round it, ridges no lower`);
    ok(b.base > a.base, `levels: ${name}: the engine's own speed is a little higher, never lower (${a.base} to ${b.base} m/s)`);
  }
  ok(JSON.stringify(svrFly(8)) === JSON.stringify(svrFly(7)), "the ship flies to swerveRev 7's numbers");
  const s = svrInit(SWERVE_V8_DEAL.normal[0]![0], "normal", SWERVE_V8_DEAL.normal[0]![1], 8);
  ok(!!svrSight(s) && s.svr === 8, "the race is read as on swerveRev 7");
}
if (failures.length) {
  for (const f of failures.slice(0, 40)) console.log(`  - ${f}`);
  console.log(`FAIL swerve-levels-check: ${failures.length} of ${checks} checks failed`);
  process.exit(1);
}
console.log(`PASS swerve-levels-check: ${checks} checks (part ${part} of ${parts})`);

/* 3. The race itself, by the same lines as swerveRev 6 and 7. */
process.argv.push("--rev=8");
await import("./swerve-race-check");
