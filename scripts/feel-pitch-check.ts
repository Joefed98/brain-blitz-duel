/**
 * The game-feel kit, PR C5 (lane C, 29 Nov 2026): the streak pitch, through the existing sound API only (no new sound,
 * slot or file). The five pilots' streak sounds rise as their streak builds:
 *
 *  1. Breaker (the one change): the brick break climbs a semitone a brick of the no-touch chain, up to an octave, so it
 *     follows the same combo as the milestone callouts; a round without the chain keeps the quick-volley rise exactly.
 *  2. The four already there, unchanged: High Rise's perfect drop (a semitone a drop in a row, to the seventh), Summit's
 *     run card (a semitone a card), Gemstone's match chime (climbing with the cascade, in its stage) and Ascend's combo
 *     (the kit's combo sound a step higher each time).
 *
 *   bun scripts/feel-pitch-check.ts
 */
import { readFileSync } from "node:fs";

const failures: string[] = [];
let passes = 0;
const check = (ok: boolean, msg: string) => (ok ? passes++ : failures.push(msg));

const S = await import("../src/lib/fx/gameSounds");
const K = await import("../src/lib/fx/kit");
const semis = (rate: number) => Math.round(12 * Math.log2(rate));

/* 1. Breaker */
check([1, 2, 3, 8, 13, 30].map((c) => semis(S.breakerBreakRate(c, 0))).join() === "0,1,2,7,12,12", "Breaker: a semitone a brick of the chain, up to an octave");
check(S.breakerBreakRate(0, 0) === 1, "Breaker: a chain of 0 (a paddle touch) back to the plain pitch");
check([0, 1, 5, 12, 20].map((v) => S.breakerBreakRate(undefined, v)).join() === [0, 1, 5, 12, 20].map((v) => Math.pow(2, Math.min(v, 12) / 12)).join(), "Breaker without the chain (before brkRev 9): the quick-volley rise exactly as before");
const sounds = readFileSync(new URL("../src/lib/fx/gameSounds.ts", import.meta.url), "utf8");
check(/effectCue\("breaker\.brickBreak", 40, breakerBreakRate\(state\.chain, volley\)\)/.test(sounds), "Breaker's brick break plays at that rate (the existing cue)");

/* 2. the others, unchanged */
check(semis(S.skylinePerfectRate(1)) === 0 && semis(S.skylinePerfectRate(8)) === 7, "High Rise: the perfect drop rises with the streak (unchanged)");
check(/sfx\("tripeaks\.run", "place", 0\.8, 2 \*\* \(Math\.min\(12, Math\.max\(0, state\.run - 1\)\) \/ 12\)/.test(sounds), "Summit: the run card rises a semitone a card (unchanged)");
const matchup = readFileSync(new URL("../src/puzzles/matchup.tsx", import.meta.url), "utf8");
check(/The match chime climbs with the cascade/.test(matchup), "Gemstone: the match chime climbs with the cascade (unchanged, in its stage)");
check((K.GAME_FX.combo.sound?.rateStep ?? 0) > 0 && K.planGameFx("combo", { count: 3 }).sound!.rate > K.planGameFx("combo", { count: 1 }).sound!.rate, "Ascend: the kit's combo sound a step higher each time (unchanged)");

if (failures.length) {
  console.log(`feel-pitch-check: FAIL (${failures.length} of ${failures.length + passes})`);
  for (const f of failures) console.log(`  FAIL ${f}`);
  process.exit(1);
}
console.log(`feel-pitch-check: PASS (${passes} checks)`);
