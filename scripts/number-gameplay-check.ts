/**
 * number-gameplay-check: the Number games' agreed gameplay (src/lib/duel/numberGameplay.ts, 22 Dec 2026; the pages in
 * docs/gameplay/games/).
 *
 *   1. Legacy: every puzzle dealt on main before the change (scripts/fixtures/number-gameplay-legacy.json.gz, recorded on
 *      73e2e2bc2 by scripts/number-gameplay-record.ts) grades every recorded answer exactly as it did there (score,
 *      verdict and stored facts), and with `preNumberDec22` pinned the deal is that very puzzle again.
 *   2. Each game's new stamp (scripts/number-gameplay/<game>.ts): its deal's rules on every seed, its scoring worked by
 *      hand, and 200 reached on every deal through the server's grade at a pace a person can play.
 *
 *   bun scripts/number-gameplay-check.ts [games…] [--part=k/n]     (CHECKS_FULL=1 for more deals)
 */
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";

import { gradeAnswer } from "../src/lib/duel/generate.server";
import { setDealPin, withDealOptions } from "../src/lib/duel/dealEra";
import { roundFinishOnce } from "../src/lib/duel/numberGameplay";
import type { PuzzleData, PuzzleType } from "../src/lib/duel/types";
import type { Level } from "../src/lib/levels/levels";
import { dealAt } from "./level-tune";
import { balanceSection } from "./number-gameplay/balance";
import { checkoutSection } from "./number-gameplay/checkout";
import { eq, ok, tally } from "./number-gameplay/lib";
import { numlineSection } from "./number-gameplay/numline";
import { kakuroSection } from "./number-gameplay/kakuro";
import { numpyramidSection } from "./number-gameplay/numpyramid";
import { targetSection } from "./number-gameplay/target";

// The level pace (2 Jan 2027) has its own check (level-pace-check); this one keeps reading the deals it was written for.
setDealPin("preLevelPace", true);

const SECTIONS: Readonly<Record<string, () => void | Promise<void>>> = {
  // Ballpark and Integer Pyramid stay on the stamps of 22 Dec 2026 here: ballparkRev 3 and depthRev 5 are puzzles-a-check's.
  numline: () => withDealOptions({ pins: ["prePuzzlesA"] }, numlineSection),
  target: targetSection,
  kakuro: kakuroSection,
  checkout: checkoutSection,
  balance: balanceSection,
  numpyramid: () => withDealOptions({ pins: ["prePuzzlesA"] }, numpyramidSection),
};
const only = process.argv.slice(2).filter((a) => !a.startsWith("--"));
/** --part=k/n: every n-th game from the k-th (CI's shards; the shared parts run in the first). */
const [part, of] = (process.argv.find((a) => a.startsWith("--part="))?.slice(7) ?? "1/1").split("/").map(Number) as [number, number];
const want = (type: string) => (only.length === 0 ? Object.keys(SECTIONS).indexOf(type) % of === part - 1 : only.includes(type));

type Rec = { type: PuzzleType; level: Level; n: number; puzzle: PuzzleData; grades: { answer: string; ms: number; score: number; isCorrect: boolean; extra: unknown }[] };
const fixture = JSON.parse(gunzipSync(readFileSync("scripts/fixtures/number-gameplay-legacy.json.gz")).toString()) as Rec[];
let grades = 0;
for (const rec of fixture) {
  if (!want(rec.type)) continue;
  const same = rec.grades.filter((g) => {
    const now = gradeAnswer(rec.puzzle, g.answer, g.ms);
    return now.score === g.score && now.isCorrect === g.isCorrect && JSON.stringify(now.extra ?? null) === JSON.stringify(g.extra);
  }).length;
  grades += same;
  ok(same === rec.grades.length, `legacy ${rec.type} ${rec.level} ${rec.n}: ${same} of ${rec.grades.length} grades as on main`);
  const pinned = withDealOptions({ pins: ["preNumberDec22"] }, () => dealAt(rec.type, rec.level, rec.n));
  ok(JSON.stringify(pinned) === JSON.stringify(rec.puzzle), `legacy ${rec.type} ${rec.level} ${rec.n}: the pinned deal is main's puzzle`);
}
ok(new Set(fixture.map((r) => r.type)).size === 6 && fixture.length === 6 * 4 * 6, "the fixture holds the six games, six deals a level");
console.log(`legacy: ${grades} grades as on main`);

// Rounding once: the parts add up to the total, and only a round that met every condition shows 200.
eq(roundFinishOnce({ speed: 29.4, bonus: 19.4 }, false), { base: 150, speed: 30, bonus: 19 }, "rounding once: 198.8 is 199, shared out");
eq(roundFinishOnce({ speed: 30, bonus: 19.8 }, false), { base: 150, speed: 30, bonus: 19 }, "rounding once: 199.8 without every condition is 199");
eq(roundFinishOnce({ speed: 30, bonus: 20 }, true), { base: 150, speed: 30, bonus: 20 }, "rounding once: every condition met is 200");

for (const [type, section] of Object.entries(SECTIONS)) if (want(type)) await section();

console.log(`\n${tally.fail ? "FAIL" : "PASS"} number-gameplay-check: ${tally.pass} passed, ${tally.fail} failed`);
process.exit(tally.fail ? 1 : 0);
