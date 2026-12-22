/**
 * Hundred Metres' agreed gameplay changes (22 Dec 2026, sprintRev 2; docs/gameplay/games/sprint.md).
 *
 *  1. sprintRev 1 (the era pinned) deals and grades exactly as main did (fixtures/sprint-rev1-legacy.json).
 *  2. Every different race the room seeds deal, at every level, reaches 200 through gradeAnswer: at a steady 170 ms a
 *     step (under six taps a second, no mashing) and at the kit's 140 ms, with a dip near the line.
 *  3. A knocked hurdle costs its share and its time, never the clean-run points, and the next step may be either thumb.
 *  4. The clean-run points: 3 a stumble or mistimed dip; a mistimed jump alone takes none.
 *  5. A legal dip counts once and changes the verified time; a second dip or one before the zone lurches.
 *  6. Short of the line: 130 by the distance run; nothing without steps; one thumb alone or a mash gets nowhere near the line.
 *
 *   bun scripts/sprint-agreed-check.ts
 */
import { createHash } from "node:crypto";
import legacy from "./fixtures/sprint-rev1-legacy.json";
import { SPRINT_KIT_LEVELS, sprintKitInputs, sprintKitLog } from "./sprint-kits";
import { generatePuzzle } from "../src/lib/duel/generate.server";
import { gradeAnswer } from "../src/lib/duel/gradeAnswer.server";
import { pinSpeedPreAgreed } from "../src/lib/duel/speedGameplay";
import { SPRINT_AIR_MS, SPRINT_DIP_ZONE_MM, SPRINT_DISTANCE_MM, encodeSprintLog, replaySprint, type SprintInput, type SprintPuzzleData } from "../src/lib/duel/sprint";
import { SPRINT_LEVEL_NAMES, type SprintLevelName } from "../src/lib/duel/sprintLevels";

let passed = 0;
let failed = 0;
const ok = (cond: boolean, label: string) => {
  if (cond) passed++;
  else if (++failed <= 30) console.log(`  FAIL ${label}`);
};
const digest = (v: unknown) => createHash("sha256").update(JSON.stringify(v)).digest("hex").slice(0, 16);
const deal = (seed: number, level: SprintLevelName) => generatePuzzle("sprint", { bankSeed: seed, ...(level === "normal" ? {} : { level }) } as never) as unknown as SprintPuzzleData;
const grade = (p: SprintPuzzleData, log: readonly SprintInput[] | string) => gradeAnswer(p as never, typeof log === "string" ? log : encodeSprintLog(log), 0, undefined, 0);
const clean = (p: SprintPuzzleData, log: readonly SprintInput[]) => replaySprint(p, log);

pinSpeedPreAgreed(true);
(legacy.rows as [SprintLevelName, number, string, string][]).forEach(([level, seed, dealt, graded], n) => {
  const p = deal(seed, level);
  ok(digest(p) === dealt, `${level} ${seed}: sprintRev 1 deals as before`);
  ok(digest(SPRINT_KIT_LEVELS.map((k) => grade(p, sprintKitLog(p, k, n % 12)))) === graded, `${level} ${seed}: sprintRev 1 grades as before`);
});
pinSpeedPreAgreed(false);

/** A steady runner: a step every `gap` ms, a jump at the middle of each take-off strip, a dip `dipAt` mm out. */
function steady(p: SprintPuzzleData, gap: number, o: { dips?: number[]; skip?: number; after?: "same" } = {}): SprintInput[] {
  const log: SprintInput[] = [];
  let side: "L" | "R" = "L";
  let t = p.goMs + 200;
  const dips = [...(o.dips ?? [500])];
  let wasKnocked = 0;
  while (t < p.timeLimitMs! - 50) {
    const r = replaySprint(p, log, t);
    if (r.raceMs !== null) break;
    if (o.after === "same" && r.knocks > wasKnocked) {
      wasKnocked = r.knocks;
      side = side === "L" ? "R" : "L"; // the same thumb as the step before the impact
    }
    const until = (mm: number) => (r.end.v > 0 ? Math.round(((mm - r.end.pos) * 1000) / r.end.v) : 99_999);
    const next = r.hurdles.findIndex((h) => h === null);
    const jumpIn = next >= 0 && next !== o.skip ? until(p.hurdles[next]! - (p.zoneFarMm + p.zoneNearMm) / 2) : 99_999;
    const dipIn = dips.length ? until(SPRINT_DISTANCE_MM - dips[0]!) : 99_999;
    if (jumpIn <= gap) {
      const at = t + Math.max(1, jumpIn);
      log.push({ k: "J", t: at });
      t = at + SPRINT_AIR_MS + 10;
      continue;
    }
    log.push({ k: side, t });
    side = side === "L" ? "R" : "L";
    if (dipIn <= gap) {
      log.push({ k: "D", t: t + Math.max(1, dipIn) });
      dips.shift();
    }
    t += gap;
  }
  return log;
}

const SEEDS = process.env["CHECKS_FULL"] === "1" ? 3_000 : 400;
for (const level of SPRINT_LEVEL_NAMES) {
  const races = new Map<string, SprintPuzzleData>();
  for (let s = 0; s < SEEDS; s++) {
    const p = deal(50_000 + s * 7919, level);
    races.set(p.hurdles.join(), p);
  }
  let full = 0;
  let slowest = 0;
  let steps = 0;
  for (const [key, p] of races) {
    ok(p.sprintRev === 2 && (p.level ?? "normal") === level, `${level}: a sprintRev 2 race at its level`);
    const log = steady(p, 170);
    const a = grade(p, log);
    const b = grade(p, encodeSprintLog(sprintKitInputs(p, "perfect", 1)));
    if (a.score === 200 && b.score === 200) full++;
    else ok(false, `${level} ${key}: ${a.score} at 170 ms (${a.extra?.["raceMs"]} ms), ${b.score} at 140 ms`);
    slowest = Math.max(slowest, Number(a.extra?.["raceMs"]));
    steps = Math.max(steps, log.length);
  }
  ok(full === races.size, `${level}: every race reaches 200`);
  console.log(`  ${level}: ${full} of ${races.size} different races (${SEEDS} seeds) reach 200 at a steady 170 ms a step (slowest ${(slowest / 1000).toFixed(2)} s, at most ${steps} inputs)`);

  const p = [...races.values()][0]!;
  const n = p.hurdles.length;
  // 3. The knock.
  for (const skip of [0, Math.floor(n / 2), n - 1]) {
    const log = steady(p, 160, { skip, after: "same" });
    const r = clean(p, log);
    const g = grade(p, log);
    ok(r.knocks === 1 && r.stumbles === 0 && r.cleared === n - 1, `${level}: hurdle ${skip + 1} knocked, then the same thumb again: no stumble (${r.stumbles})`);
    ok(g.isCorrect && g.score < 200 && g.errors === 0, `${level}: hurdle ${skip + 1} knocked is a finish under 200 with no slip (${g.score})`);
  }
  // 4 and 5. Dips.
  const time = (dips: number[]) => {
    const log = steady(p, 160, { dips });
    return { r: clean(p, log), g: grade(p, log) };
  };
  const none = time([]);
  const near = time([500]);
  const far = time([2_000]);
  const early = time([SPRINT_DIP_ZONE_MM + 6_000]);
  const twice = time([2_400, 1_500]);
  ok(near.r.raceMs === none.r.raceMs! - 500 && near.r.dip?.savedMs === 500, `${level}: a dip in the last metre takes 0.5 s off the verified time`);
  ok(far.r.raceMs! < none.r.raceMs! && far.r.raceMs! > near.r.raceMs!, `${level}: a dip two metres out takes less`);
  ok(early.r.badDips === 1 && early.r.dip === null && early.r.raceMs! > none.r.raceMs!, `${level}: a dip before the zone lurches and costs time`);
  ok(early.g.errors === early.r.stumbles + 1 && early.g.score <= 197, `${level}: and 3 of the clean-run points (${early.g.score})`);
  ok(twice.r.badDips === 1 && twice.r.dip !== null && twice.r.raceMs! > far.r.raceMs!, `${level}: a second dip lurches; the first still counts once`);
  // A mistimed jump on open ground costs time only.
  const flat: SprintPuzzleData = { ...p, hurdles: [90_000] };
  const jumpy = steady(flat, 160);
  const cut = jumpy.findIndex((i) => i.t > flat.goMs + 3_000);
  const withJump = [...jumpy.slice(0, cut), { k: "J" as const, t: jumpy[cut]!.t }];
  const ran = replaySprint(flat, withJump, jumpy[cut]!.t + 400);
  ok(ran.mistimed === 1 && ran.stumbles === 0, `${level}: a jump on open ground is mistimed, not a stumble`);
  // 6. Short of the line.
  ok(grade(p, "run1:").score === 0, `${level}: no input scores 0`);
  const part = steady(p, 160).filter((i) => i.t < p.goMs + 5_000);
  const g = grade(p, part);
  const d = clean(p, part).distanceMm;
  ok(!g.isCorrect && g.score === Math.round((130 * d) / 100_000), `${level}: five seconds' running is 130 × ${(d / 1000).toFixed(1)} m (${g.score})`);
  const oneThumb: SprintInput[] = Array.from({ length: 900 }, (_, i) => ({ k: "L", t: p.goMs + 100 + i * 24 }));
  const mash: SprintInput[] = Array.from({ length: 900 }, (_, i) => ({ k: i % 2 ? "L" : "R", t: p.goMs + 100 + i * 24 }));
  const one = grade(p, oneThumb);
  const both = grade(p, mash);
  ok(!one.isCorrect && !both.isCorrect && one.score < 130 / 2 && both.score < 130 / 2, `${level}: one thumb drummed ${one.score}, both mashed ${both.score}: no finish, under half the credit`);
  console.log(`  ${level}: one thumb drummed ${one.score}, both thumbs mashed ${both.score}, no input 0`);
}
console.log(`${failed ? "FAIL" : "PASS"}: sprint-agreed-check ${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
