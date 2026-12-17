/**
 * speed-redesign-ladder-check (14 Dec 2026, Joe's request): Flash's tapRev 9 (the Speed redesign) measured the way
 * d3-speed-ladder-check measured tapRev 8, which now pins the deals before it.
 *
 *   1. The stamps: rooms deal Flash tapRev 9 at every level; with speedPreRedesign pinned, tapRev 8.
 *   2. Joe's ladder test (100 deals a level, d3-ladder-lib.ts, the same players): the figures reported, and asserted
 *      exactly where d3 asserts them: the average player steps down clearly Easy > Normal > Hard > Expert, the elite
 *      reaches 200 less often at each step, and on at least a fifth of Expert boards.
 *   3. 200 is reachable at the human limits: a person tapping every gold exactly 250 ms after it shows and no trap
 *      scores 200 on every one of 100 boards a level.
 *
 *   bun scripts/speed-redesign-ladder-check.ts
 */
import { setDealPin } from "../src/lib/duel/dealEra";
import { ALL_LEVELS, measure } from "./d3-ladder-lib";
import { tapProofScore } from "./d3-speed-oracles";
import { dealAt } from "./level-tune";

let passes = 0;
const failures: string[] = [];
const ok = (cond: unknown, label: string) => {
  if (cond) passes++;
  else {
    failures.push(label);
    console.log(`  FAIL ${label}`);
  }
};
const section = (s: string) => console.log(`\n${s}`);
const tapRev = (p: unknown) => (p as { tapRev?: number }).tapRev;

section("1. The stamps");
for (const level of ALL_LEVELS) {
  for (const n of [0, 7]) {
    ok(tapRev(dealAt("reaction", level, n)) === 9, `reaction ${level} ${n}: deals tapRev 9 (${tapRev(dealAt("reaction", level, n))})`);
    const was = setDealPin("speedPreRedesign", true);
    try {
      ok(tapRev(dealAt("reaction", level, n)) === 8, `reaction ${level} ${n}: with speedPreRedesign pinned, tapRev 8 (${tapRev(dealAt("reaction", level, n))})`);
    } finally {
      setDealPin("speedPreRedesign", was);
    }
  }
}

section("2. Joe's ladder test (100 deals a level)");
{
  const avg = ALL_LEVELS.map((level) => measure("reaction", level, "average", 100));
  const elite = ALL_LEVELS.map((level) => measure("reaction", level, "elite", 100));
  console.log(`  reaction: average ${avg.map((r) => r.average).join(" > ")}; elite at 200 ${elite.map((r) => `${Math.round(r.at200 * 100)} %`).join(" > ")} (elite averages ${elite.map((r) => r.average).join(", ")})`);
  for (let i = 1; i < 4; i++) {
    const [a, b] = [avg[i - 1]!.average, avg[i]!.average];
    ok(a - b >= 5 || b <= 0.8 * a, `reaction: the average player steps down from ${ALL_LEVELS[i - 1]} (${a}) to ${ALL_LEVELS[i]} (${b})`);
    ok(elite[i]!.at200 < elite[i - 1]!.at200, `reaction: the elite reaches 200 less often on ${ALL_LEVELS[i]} (${Math.round(elite[i]!.at200 * 100)} %) than ${ALL_LEVELS[i - 1]} (${Math.round(elite[i - 1]!.at200 * 100)} %)`);
  }
  ok(elite[3]!.at200 >= 0.2, `reaction: the elite reaches 200 on at least a fifth of Expert boards (${Math.round(elite[3]!.at200 * 100)} %)`);
}

section("3. 200 is reachable at the human limits");
for (const level of ALL_LEVELS) {
  let at = 0;
  for (let n = 0; n < 100; n++) if (tapProofScore(dealAt("reaction", level, n)) >= 200) at++;
  ok(at === 100, `reaction ${level}: a person exactly at the limits scores 200 on ${at} of 100 boards`);
}

if (failures.length) {
  console.log(`\nFAIL speed-redesign-ladder-check: ${failures.length} of ${passes + failures.length} checks failed`);
  process.exit(1);
}
console.log(`\nspeed-redesign-ladder-check: ${passes} checks passed`);
