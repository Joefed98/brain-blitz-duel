/**
 * Hundred Metres (Dec 2026, sprintRev 1): the deal, the input log, the race replay, the scoring standard's grade and the
 * screens.
 *
 *  1. The deal: 240 seeds at each level deal deterministically, keep their rules (hurdle count, places inside the
 *     level's wobble, each past the one before's take-off window, the level's numbers copied into the race).
 *  2. The log is read the way tapLog.ts reads one: repaired and counted, never trusted.
 *  3. The race: a steady rhythm beats mashing; the same thumb twice, a step far off the rhythm and mashing stumble; a
 *     stumble's moment ignores steps; a swipe in the take-off window clears a hurdle, anywhere else is mistimed, and a
 *     hurdle reached without one is knocked; inputs before GO count for nothing; the phone's live walk agrees with the
 *     server's walk at every moment.
 *  3b. The dip at the line: a swipe down within the last 3 m takes up to 0.5 s off the race time (all of it within
 *     1 m, falling evenly to 0 at 3 m); a dip earlier than that, or a second dip, earns nothing and costs speed like a
 *     stumble (not counted as one); the dip counts only through the race time; mashing one pad still scores 0.
 *  4. The grade: a perfect run is 200 on every seed at every level; nothing scores 0; random tapping and mashing stay
 *     unfinished; the parts add up; a finish is 150–200 and anything short of the line 0–130; a stumble or a knocked
 *     hurdle never raises a score; inputs after the server's receipt are dropped.
 *  5. The screens (happy-dom, on a stand-in clock): the pads log steps, a swipe becomes a jump, keys work, the log is
 *     submitted once at the line, the reveal and the intro example draw.
 *
 *   bun scripts/sprint-check.ts
 */
import { generateSprint } from "../src/lib/duel/sprint.server";
import {
  SPRINT_AIR_MS,
  SPRINT_DIP_BEST_MM,
  SPRINT_DIP_MAX_MS,
  SPRINT_DIP_ZONE_MM,
  SPRINT_DISTANCE_MM,
  SPRINT_FIRST_HURDLE_MM,
  SPRINT_GO_MS,
  SPRINT_HURDLE_GAP_MM,
  SPRINT_LOG_MAX,
  SPRINT_STUMBLE_MS,
  SPRINT_TIME_MS,
  SPRINT_VMAX,
  decodeSprintLog,
  encodeSprintLog,
  isSprintPuzzle,
  replaySprint,
  sprintDealProblems,
  sprintDipSaving,
  sprintStepTarget,
  type SprintInput,
  type SprintPuzzleData,
} from "../src/lib/duel/sprint";
import { SPRINT_LEVELS, SPRINT_PACE2_EASY, SPRINT_PACE2_EXPERT_TIME_MS, SPRINT_LEVEL_NAMES } from "../src/lib/duel/sprintLevels";
import { gradeSprintAnswer, gradeSprintLog } from "../src/lib/duel/standard/sprint.server";
import { SPRINT_CLEAN_MAX, SPRINT_CLEAN_PER_SLIP, SPRINT_HURDLES_MAX, SPRINT_SPEED_MAX, sprintSpeedPoints } from "../src/lib/duel/standard/sprintRules";
import { SPRINT_KIT_LEVELS, sprintKitInputs, sprintKitLog } from "./sprint-kits";

const failures: string[] = [];
let assertions = 0;
const ok = (cond: boolean, label: string) => {
  assertions++;
  if (!cond) {
    failures.push(label);
    console.log(`FAIL ${label}`);
  }
};
const lv = (name: string) => (name === "normal" ? null : (name as "easy" | "hard" | "expert"));

/* 1. The deal. */
const SEEDS = Array.from({ length: 240 }, (_, i) => 1 + i * 104729);
for (const name of SPRINT_LEVEL_NAMES) {
  const level = name === "easy" ? SPRINT_PACE2_EASY : SPRINT_LEVELS[name];
  const clock = name === "expert" ? SPRINT_PACE2_EXPERT_TIME_MS : SPRINT_TIME_MS;
  const base = Array.from({ length: 10 }, (_, k) => SPRINT_FIRST_HURDLE_MM + k * SPRINT_HURDLE_GAP_MM).filter((_, k) => level.hurdles >= 10 || k % 2 === 0);
  for (const seed of SEEDS) {
    const p = generateSprint(seed, lv(name));
    ok(JSON.stringify(p) === JSON.stringify(generateSprint(seed, lv(name))), `${name} seed ${seed}: deals the same race twice`);
    ok(isSprintPuzzle(p) && p.sprintRev === 1 && (name === "normal" ? p.level === undefined : p.level === name), `${name} seed ${seed}: a sprintRev 1 race stamped with its level (none at Normal)`);
    ok(sprintDealProblems(p).length === 0, `${name} seed ${seed}: the race keeps its rules (${sprintDealProblems(p).join("; ")})`);
    ok(p.hurdles.length === level.hurdles, `${name} seed ${seed}: ${level.hurdles} hurdles`);
    ok(p.hurdles.every((h, k) => Math.abs(h - base[k]!) <= level.hurdleJitterMm || h > base[k]!), `${name} seed ${seed}: each hurdle within its wobble of its standard place (or moved on for room)`);
    ok(p.zoneFarMm === level.zoneFarMm && p.zoneNearMm === level.zoneNearMm && p.rhythmTolPct === level.rhythmTolPct && p.speedFullMs === level.speedFullMs && p.speedZeroMs === level.speedZeroMs, `${name} seed ${seed}: the level's numbers are copied into the race`);
    ok(p.goMs === SPRINT_GO_MS && (p.timeLimitMs ?? 0) === clock, `${name} seed ${seed}: GO at ${SPRINT_GO_MS} ms on a ${clock} ms clock`);
  }
}
ok(JSON.stringify(generateSprint(1, null).hurdles) !== JSON.stringify(generateSprint(2, null).hurdles), "another seed moves the hurdles");
ok(JSON.stringify(generateSprint(1, "easy").hurdles) === JSON.stringify(generateSprint(2, "easy").hurdles), "Easy's hurdles stand at the standard places (no wobble)");

/* 2. The log. */
{
  const d = decodeSprintLog("run1:L500,R400,X7,J-5,L999999,R700,", 25_000);
  ok(d.inputs.map((i) => `${i.k}${i.t}`).join() === "L500,R500,R700" && d.diag.clamped === 1 && d.diag.dropped === 3, `the log is repaired and every repair counted (${JSON.stringify(d)})`);
  ok(decodeSprintLog("log1:1,2,3", 25_000).inputs.length === 0 && decodeSprintLog("", 25_000).inputs.length === 0, "an answer that is no run log reads as no inputs");
  const many = `run1:${Array.from({ length: SPRINT_LOG_MAX + 20 }, (_, i) => `L${i}`).join(",")}`;
  const dm = decodeSprintLog(many, 25_000);
  ok(dm.inputs.length === SPRINT_LOG_MAX && dm.diag.dropped === 20, "inputs beyond the cap are dropped and counted");
  const ins: SprintInput[] = [{ k: "L", t: 3100 }, { k: "J", t: 3500 }, { k: "D", t: 13_900 }];
  ok(JSON.stringify(decodeSprintLog(encodeSprintLog(ins), 25_000).inputs) === JSON.stringify(ins), "a log encodes and decodes to itself");
}

/* 3. The race. */
const flat: SprintPuzzleData = { ...generateSprint(5, null), hurdles: [] };
const steady = (gap: number, from = SPRINT_GO_MS + 200, until = SPRINT_TIME_MS) => {
  const out: SprintInput[] = [];
  let side: "L" | "R" = "L";
  for (let t = from; t < until; t += gap) {
    out.push({ k: side, t });
    side = side === "L" ? "R" : "L";
  }
  return out;
};
{
  const time = (gap: number) => replaySprint(flat, steady(gap)).raceMs ?? Number.POSITIVE_INFINITY;
  ok(time(150) < time(100) && time(150) < time(220), `a steady 150 ms beat (${time(150)} ms) beats mashing at 100 ms (${time(100)}) and plodding at 220 ms (${time(220)})`);
  ok(replaySprint(flat, steady(60)).raceMs === null, "mashing at 60 ms never reaches the line");
  ok(sprintStepTarget(150) === SPRINT_VMAX && sprintStepTarget(80) === 0 && sprintStepTarget(105) < SPRINT_VMAX && sprintStepTarget(300) < SPRINT_VMAX, "a step aims at top speed only in the steady band");
  const same = replaySprint(flat, [{ k: "L", t: 3200 }, { k: "R", t: 3350 }, { k: "R", t: 3500 }]);
  ok(same.stumbles === 1 && same.outcomes[2] === "stumble", "the same thumb twice is a stumble");
  const offBeat = replaySprint({ ...flat, rhythmTolPct: 40 }, [{ k: "L", t: 3200 }, { k: "R", t: 3350 }, { k: "L", t: 3500 }, { k: "R", t: 3560 + 10 }]);
  ok(offBeat.stumbles === 1, "a step far quicker than the rhythm is a stumble");
  const withinTol = replaySprint({ ...flat, rhythmTolPct: 40 }, [{ k: "L", t: 3200 }, { k: "R", t: 3350 }, { k: "L", t: 3500 }, { k: "R", t: 3660 }]);
  ok(withinTol.stumbles === 0, "a step a little off the rhythm is fine");
  const down = replaySprint(flat, [{ k: "L", t: 3200 }, { k: "L", t: 3350 }, { k: "R", t: 3350 + SPRINT_STUMBLE_MS - 10 }, { k: "R", t: 3350 + SPRINT_STUMBLE_MS + 10 }]);
  ok(down.outcomes[2] === "down" && down.outcomes[3] === "step", "steps while finding their feet count for nothing; the next one is a fresh start");
  const early = replaySprint(flat, [{ k: "L", t: 1000 }, { k: "R", t: 2000 }, { k: "J", t: 2500 }]);
  ok(early.early === 3 && early.distanceMm === 0, "inputs before GO count for nothing");
  const stall = replaySprint(flat, steady(150, 3200, 5000));
  ok(stall.end.v < 2_000 && stall.distanceMm < SPRINT_DISTANCE_MM, "with no steps the runner slows");
  const after = replaySprint(flat, steady(150));
  ok(after.raceMs !== null && replaySprint(flat, [...steady(150), { k: "J", t: 24_000 }]).raceMs === after.raceMs, "inputs past the line change nothing");
  // The live walk agrees with the server's at every moment.
  const p = generateSprint(9, null);
  const ins = sprintKitInputs(p, "good", 9);
  const full = replaySprint(p, ins);
  let agree = true;
  for (let t = SPRINT_GO_MS; t <= SPRINT_TIME_MS; t += 370) {
    const live = replaySprint(p, ins, t);
    const prefix = replaySprint(p, ins.filter((i) => i.t <= t), t);
    if (live.distanceMm !== prefix.distanceMm || live.stumbles !== prefix.stumbles) agree = false;
    if (full.raceMs === null || full.raceMs + SPRINT_GO_MS > t) if (live.raceMs !== null) agree = false;
  }
  ok(agree && replaySprint(p, ins, SPRINT_TIME_MS).raceMs === full.raceMs, "the phone's walk to any moment is the server's walk of the inputs so far");
}
{
  // Hurdles: one at 30 m on an otherwise flat race.
  const p: SprintPuzzleData = { ...flat, hurdles: [30_000] };
  const run = steady(150);
  const posAt = (t: number) => replaySprint(p, run, t).distanceMm;
  let inWindow = -1;
  let tooEarly = -1;
  for (let t = SPRINT_GO_MS; t < 12_000; t += 10) {
    const pos = posAt(t);
    if (tooEarly < 0 && pos >= 30_000 - p.zoneFarMm - 800) tooEarly = t;
    if (inWindow < 0 && pos >= 30_000 - (p.zoneFarMm + p.zoneNearMm) / 2) inWindow = t;
  }
  const withJump = (t: number) => [...run.filter((i) => i.t < t || i.t >= t + SPRINT_AIR_MS), { k: "J" as const, t }].sort((a, b) => a.t - b.t);
  const clean = replaySprint(p, withJump(inWindow));
  ok(clean.cleared === 1 && clean.knocks === 0 && clean.mistimed === 0, "a swipe in the take-off window clears the hurdle");
  const early = replaySprint(p, withJump(tooEarly));
  ok(early.mistimed === 1 && early.knocks === 1 && early.cleared === 0, "a swipe before the window is mistimed and the hurdle is knocked");
  const none = replaySprint(p, run);
  ok(none.knocks === 1 && none.cleared === 0 && none.hurdles[0] === false, "no swipe knocks the hurdle");
  ok((clean.raceMs ?? 1e9) < (none.raceMs ?? 1e9) && (clean.raceMs ?? 1e9) < (early.raceMs ?? 1e9), "clearing it is faster than knocking it");
  const air = replaySprint(p, withJump(inWindow).concat([{ k: "L", t: inWindow + 50 }]).sort((a, b) => a.t - b.t));
  ok(air.outcomes.includes("air"), "a step in the air counts for nothing");
}

/* 3b. The dip at the line. */
{
  ok(
    sprintDipSaving(0) === SPRINT_DIP_MAX_MS && sprintDipSaving(SPRINT_DIP_BEST_MM) === SPRINT_DIP_MAX_MS && sprintDipSaving(2_000) === 250 && sprintDipSaving(2_500) === 125 && sprintDipSaving(SPRINT_DIP_ZONE_MM) === 0 && sprintDipSaving(SPRINT_DIP_ZONE_MM + 1) === 0,
    `the timing curve: 500 ms within 1 m, falling evenly to 0 at 3 m (${[0, 1000, 1500, 2000, 2500, 3000].map(sprintDipSaving).join(", ")})`,
  );
  let falls = true;
  for (let mm = 0; mm < 4_000; mm += 50) if (sprintDipSaving(mm + 50) > sprintDipSaving(mm)) falls = false;
  ok(falls, "a dip further from the line never saves more");
  const run = steady(150);
  const base = replaySprint(flat, run);
  // The round-clock moment the runner is `remaining` mm from the line.
  const at = (remaining: number) => {
    for (let t = SPRINT_GO_MS; t < SPRINT_TIME_MS; t += 10) if (replaySprint(flat, run, t).distanceMm >= SPRINT_DISTANCE_MM - remaining) return t;
    return -1;
  };
  const withDips = (...ts: number[]) => [...run, ...ts.map((t) => ({ k: "D" as const, t }))].sort((a, b) => a.t - b.t);
  ok(base.raceMs !== null && base.dip === null && base.badDips === 0, "a race with no dip has none");
  for (const aim of [300, 900, 1_500, 2_000, 2_700]) {
    const r = replaySprint(flat, withDips(at(aim)));
    ok(
      r.dip !== null && Math.abs(r.dip.atMm - aim) <= 200 && r.dip.savedMs === sprintDipSaving(r.dip.atMm) && r.raceMs === base.raceMs! - r.dip.savedMs && r.badDips === 0 && r.stumbles === 0 && r.distanceMm === base.distanceMm,
      `a dip ${aim} mm out takes ${r.dip?.savedMs} ms off the time (${base.raceMs} → ${r.raceMs}), and nothing else`,
    );
  }
  const best = replaySprint(flat, withDips(at(500)));
  ok(best.dip?.savedMs === SPRINT_DIP_MAX_MS, "a dip in the last metre takes the whole 0.5 s");
  const early = replaySprint(flat, withDips(at(5_000)));
  ok(early.dip === null && early.badDips === 1 && early.stumbles === 0 && early.outcomes.includes("badDip"), "a dip 5 m out is a bad dip: no saving, not a stumble");
  ok((early.raceMs ?? 1e9) > base.raceMs! + 100, `a dip too early costs speed (${base.raceMs} → ${early.raceMs} ms)`);
  const stumbleRun = replaySprint(flat, [...run.filter((i) => i.t !== at(5_000) + 150), { k: run.find((i) => i.t >= at(5_000))!.k, t: at(5_000) }].sort((a, b) => a.t - b.t));
  ok(stumbleRun.stumbles >= 1 && Math.abs((early.raceMs ?? 0) - (stumbleRun.raceMs ?? 0)) < 400, `it costs about what a stumble there costs (${early.raceMs} vs ${stumbleRun.raceMs} ms)`);
  const twice = replaySprint(flat, withDips(at(2_000), at(500)));
  ok(twice.dip !== null && Math.abs(twice.dip.atMm - 2_000) <= 200 && twice.badDips === 1, "only the first dip counts: a second earns nothing and is a bad dip");
  ok((twice.raceMs ?? 1e9) > replaySprint(flat, withDips(at(2_000))).raceMs!, "and the second dip costs speed");
  const earlyThenLate = replaySprint(flat, withDips(at(5_000), at(500)));
  ok(earlyThenLate.dip === null && earlyThenLate.badDips === 2, "a dip too early uses up the race's dip: one later earns nothing");
  const past = replaySprint(flat, [...run, { k: "D" as const, t: SPRINT_GO_MS + base.raceMs! + 200 }].sort((a, b) => a.t - b.t));
  ok(past.raceMs === base.raceMs && past.dip === null && past.badDips === 0, "a dip past the line changes nothing");
  // In the air or finding their feet, a dip does nothing (and doesn't use up the dip).
  const hp: SprintPuzzleData = { ...flat, hurdles: [98_000], zoneFarMm: 2_500, zoneNearMm: 500 };
  const tJ = (() => {
    for (let t = SPRINT_GO_MS; t < SPRINT_TIME_MS; t += 10) if (replaySprint(hp, run, t).distanceMm >= 96_400) return t;
    return -1;
  })();
  const air = replaySprint(hp, [...run.filter((i) => i.t < tJ || i.t >= tJ + SPRINT_AIR_MS), { k: "J" as const, t: tJ }, { k: "D" as const, t: tJ + 100 }].sort((a, b) => a.t - b.t));
  ok(air.cleared === 1 && air.outcomes.includes("air") && air.dip === null && air.badDips === 0, "a dip in the air does nothing");
  // The dip counts only through the race time: same parts but speed, never a new part.
  const fp = generateSprint(777, null);
  const ins = sprintKitInputs(fp, "perfect", 777);
  const noDip = ins.filter((i) => i.k !== "D");
  const gD = gradeSprintLog(fp, encodeSprintLog(ins));
  const gN = gradeSprintLog(fp, encodeSprintLog(noDip));
  ok(gD.replay.dip !== null && gD.replay.dip.savedMs === SPRINT_DIP_MAX_MS, `the perfect kit dips in the last metre (${JSON.stringify(gD.replay.dip)})`);
  ok(gD.finished && gN.finished && gD.replay.raceMs === gN.replay.raceMs! - SPRINT_DIP_MAX_MS && gD.parts.efficiency === gN.parts.efficiency && JSON.stringify(Object.keys(gD.parts)) === JSON.stringify(Object.keys(gN.parts)), "a good dip changes only the race time, and with it the speed part");
  ok(gD.score >= gN.score, `so it never lowers the score (${gN.score} → ${gD.score})`);
  const xD = gradeSprintAnswer(fp, encodeSprintLog(ins)).extra ?? {};
  ok(xD["dipSavedMs"] === SPRINT_DIP_MAX_MS && typeof xD["dipAtMm"] === "number" && xD["badDips"] === 0, "the stored breakdown carries the dip");
  // Mashing one pad, dips and all, still scores 0.
  for (const name of SPRINT_LEVEL_NAMES) {
    const mp = generateSprint(4_001, lv(name));
    const mash: SprintInput[] = [];
    for (let t = SPRINT_GO_MS; t < SPRINT_TIME_MS - 100; t += 50) mash.push({ k: "L", t });
    for (let t = SPRINT_GO_MS + 2_000; t < SPRINT_TIME_MS; t += 2_000) mash.push({ k: "D", t: t + 5 });
    mash.sort((a, b) => a.t - b.t);
    ok(gradeSprintLog(mp, encodeSprintLog(mash)).score === 0, `${name}: mashing one pad, with dips, still scores 0`);
  }
}

/* 4. The grade. */
const med = (xs: number[]) => [...xs].sort((a, b) => a - b)[xs.length >> 1]!;
const figures: Record<string, Record<string, number[]>> = {};
for (const name of SPRINT_LEVEL_NAMES) {
  figures[name] = {};
  for (const kit of SPRINT_KIT_LEVELS) figures[name]![kit] = [];
  for (const seed of SEEDS.slice(0, 40)) {
    const p = generateSprint(seed, lv(name));
    for (const kit of SPRINT_KIT_LEVELS) {
      const g = gradeSprintLog(p, sprintKitLog(p, kit, seed));
      figures[name]![kit]!.push(g.score);
      const sum = g.parts.kind === "finish" ? g.parts.base + g.parts.speed + g.parts.efficiency : g.parts.base;
      ok(sum === g.score, `${name} seed ${seed} ${kit}: the parts add up to the score`);
      ok(g.finished ? g.score >= 150 && g.score <= 200 : g.score <= 130, `${name} seed ${seed} ${kit}: ${g.score} is ${g.finished ? "a finish (150–200)" : "short of the line (0–130)"}`);
      ok(g.finished === (g.replay.raceMs !== null), `${name} seed ${seed} ${kit}: a finish exactly when the line is crossed`);
    }
  }
  ok(figures[name]!["perfect"]!.every((s) => s === 200), `${name}: a perfect run scores 200 on every seed (${[...new Set(figures[name]!["perfect"]!)].join(",")})`);
  ok(figures[name]!["nothing"]!.every((s) => s === 0), `${name}: no input scores 0`);
  ok(figures[name]!["spam"]!.every((s) => s < 150) && figures[name]!["random"]!.every((s) => s < 150), `${name}: mashing and random tapping never reach the line`);
  ok(med(figures[name]!["spam"]!) < med(figures[name]!["weak"]!) && med(figures[name]!["weak"]!) <= med(figures[name]!["good"]!) && med(figures[name]!["good"]!) <= med(figures[name]!["perfect"]!), `${name}: better kit players score more (medians rise with skill)`);
}
// A stumble or a knocked hurdle never raises a score: against the clean run on the race, and step by step on a flat track
// (with hurdles, a stumble moves the runner's timing against jumps already planned, so stumbles are compared with the
// clean run only).
for (const seed of SEEDS.slice(0, 30)) {
  const p = generateSprint(seed, null);
  const ins = sprintKitInputs(p, "perfect", seed);
  const base = gradeSprintLog(p, encodeSprintLog(ins)).score;
  const steps = ins.filter((i) => i.k !== "J");
  const flatP: SprintPuzzleData = { ...p, hurdles: [] };
  // The flat track's run: a steady 150 ms beat from GO, so every stumble added is the only change.
  const flatSteps = steady(150, SPRINT_GO_MS + 200, SPRINT_TIME_MS);
  const flatBase = gradeSprintLog(flatP, encodeSprintLog(flatSteps)).score;
  let prevFlat = flatBase;
  for (let n = 1; n <= 4; n++) {
    // Repeat a thumb n times at evenly spread steps.
    const twice = steps.filter((_, i) => i > 4 && i % Math.max(2, Math.floor(steps.length / (n + 1))) === 0).slice(0, n);
    const extra = twice.map((i) => ({ k: i.k, t: i.t + 70 }));
    const s = gradeSprintLog(p, encodeSprintLog([...ins, ...extra].sort((a, b) => a.t - b.t))).score;
    ok(s <= base, `seed ${seed}: ${n} extra same-thumb tap(s) never beat the clean run (${base} → ${s})`);
    const flatExtra = flatSteps.filter((_, i) => i > 4 && i % Math.max(2, Math.floor(60 / (n + 1))) === 0).slice(0, n).map((i) => ({ k: i.k, t: i.t + 70 }));
    const f = gradeSprintLog(flatP, encodeSprintLog([...flatSteps, ...flatExtra].sort((a, b) => a.t - b.t))).score;
    ok(f <= prevFlat, `seed ${seed}: on a flat track each extra stumble never raises the score (${prevFlat} → ${f})`);
    prevFlat = f;
  }
  const noJumps = gradeSprintLog(p, encodeSprintLog(ins.filter((i) => i.k !== "J")));
  ok(noJumps.score < base && noJumps.replay.knocks >= 1 && noJumps.replay.cleared === 0, `seed ${seed}: knocking every hurdle costs (${base} → ${noJumps.score})`);
}
// Short of the line the credit counts distance covered in rhythm (Joe, 13 Dec 2026), not raw distance.
{
  // A steady beat stopped at 6 s: every metre run in rhythm counts.
  const r = replaySprint(flat, steady(150, SPRINT_GO_MS + 200, 6_000));
  ok(r.raceMs === null && r.rhythmMm > 0 && r.rhythmMm <= r.distanceMm && r.rhythmMm * 100 >= r.distanceMm * 90, `a steady runner's distance is nearly all in rhythm (${r.rhythmMm} of ${r.distanceMm} mm)`);
  ok(gradeSprintLog(flat, encodeSprintLog(steady(150, SPRINT_GO_MS + 200, 6_000))).score === Math.round((130 * r.rhythmMm) / SPRINT_DISTANCE_MM), "the unfinished credit is 130 × the share of 100 m covered in rhythm");
  // One pad mashed never lands a step in rhythm.
  const oneThumb: SprintInput[] = [];
  for (let t = SPRINT_GO_MS; t < SPRINT_TIME_MS; t += 70) oneThumb.push({ k: "L", t });
  const mash = replaySprint(flat, oneThumb);
  ok(mash.rhythmMm === 0 && gradeSprintLog(flat, encodeSprintLog(oneThumb)).score === 0, `mashing one pad counts no distance in rhythm (ran ${mash.distanceMm} mm)`);
  // A fresh start's stretch counts only once a step lands in rhythm: two steps alone (the second unjudged) count nothing.
  const two = replaySprint(flat, [{ k: "L", t: 3200 }, { k: "R", t: 3350 }]);
  ok(two.distanceMm > 0 && two.rhythmMm === 0, "a stretch with no step in rhythm counts nothing");
  const three = replaySprint(flat, [{ k: "L", t: 3200 }, { k: "R", t: 3350 }, { k: "L", t: 3500 }], 3510);
  ok(three.rhythmMm === three.distanceMm, "the first step in rhythm counts the stretch before it");
  // Random tapping and mashing against honest runners, on 40 seeds a level.
  for (const name of SPRINT_LEVEL_NAMES) {
    const rand: number[] = [];
    const spam: number[] = [];
    let honestKept = 0;
    let honestN = 0;
    for (const seed of SEEDS.slice(0, 40)) {
      const p = generateSprint(seed, lv(name));
      rand.push(replaySprint(p, sprintKitInputs(p, "random", seed)).rhythmMm);
      spam.push(replaySprint(p, sprintKitInputs(p, "spam", seed)).rhythmMm);
      for (const kit of ["weak", "average", "good"] as const) {
        const h = replaySprint(p, sprintKitInputs(p, kit, seed));
        if (h.raceMs !== null) continue;
        honestN++;
        honestKept += h.rhythmMm / Math.max(1, h.distanceMm);
      }
    }
    ok(med(rand) < 25_000, `${name}: random tapping covers little in rhythm (median ${med(rand)} mm)`);
    ok(Math.max(...spam) < 2_000, `${name}: mashing covers next to nothing in rhythm (at most ${Math.max(...spam)} mm)`);
    ok(honestN === 0 || honestKept / honestN >= 0.6, `${name}: honest runners short of the line keep most of their distance in rhythm (${honestN ? Math.round((100 * honestKept) / honestN) : "-"} % on average)`);
  }
}
ok(sprintSpeedPoints(11_000, 11_500, 20_000) === SPRINT_SPEED_MAX && sprintSpeedPoints(20_000, 11_500, 20_000) === 0 && Math.abs(sprintSpeedPoints(15_750, 11_500, 20_000) - SPRINT_SPEED_MAX / 2) < 1e-9, "the speed line: full at the level's time, none at its zero, half halfway");
ok(SPRINT_HURDLES_MAX + SPRINT_CLEAN_MAX + SPRINT_SPEED_MAX === 50 && SPRINT_CLEAN_PER_SLIP > 0, "speed and the bonuses share the standard's 50");
{
  const p = generateSprint(31337, null);
  const log = sprintKitLog(p, "great", 31337);
  const g = gradeSprintAnswer(p, log);
  ok(g.answer === log && g.extra?.["standard"] === 1 && (g.extra?.["parts"] as { kind?: string } | undefined)?.kind !== undefined, "gradeSprintAnswer returns the Graded shape with the standard's parts");
  const late = gradeSprintAnswer(p, sprintKitLog(p, "perfect", 31337), SPRINT_TIME_MS - 8_000);
  const full = gradeSprintAnswer(p, sprintKitLog(p, "perfect", 31337));
  ok(late.score < full.score && !late.isCorrect, "inputs after the server's receipt time are dropped (an answer received at 8 s keeps only what was tapped by then)");
  let threw = false;
  try {
    gradeSprintAnswer({ type: "fences" }, "");
  } catch {
    threw = true;
  }
  ok(threw, "another puzzle's data is refused");
  ok(gradeSprintLog(p, "run1:").score === 0, "an empty log scores 0");
  const clean = gradeSprintLog(p, sprintKitLog(p, "perfect", 1));
  ok(clean.parts.kind === "finish" && clean.parts.efficiency === SPRINT_HURDLES_MAX + SPRINT_CLEAN_MAX, "a perfect race takes the whole bonus");
}

/*
 * 4c. The rooms' deal path (the second half): generatePuzzle deals the race a room stores, from the room seed salted by type,
 * and gradeAnswer (the server's one grader: grade.ts's case, then the scoring standard's game) replays a perfect run's
 * log to 200 at every level. Easy has no wobble, so it deals one race only: that race is checked outright. The other
 * levels deal from a 31-bit seed: 3,000 room seeds a level, then every corner of the wobble box (every hurdle at its
 * least, its most, alternating, and each hurdle alone at either end) built by hand and kept to the deal's rules.
 */
{
  const { generatePuzzle } = await import("../src/lib/duel/generate.server");
  // sprintRev 1's own check: rooms before sprintRev 2 (sprint-agreed-check).
  (await import("../src/lib/duel/speedGameplay")).pinSpeedPreAgreed(true);
  const { gradeAnswer } = await import("../src/lib/duel/gradeAnswer.server");
  const { sprintDealProblems } = await import("../src/lib/duel/sprint");
  const serverScore = (p: SprintPuzzleData, log: string) => gradeAnswer(p as never, log, SPRINT_TIME_MS);
  const ROOM_SEEDS = 3_000;
  for (const name of SPRINT_LEVEL_NAMES) {
    const level = name === "easy" ? SPRINT_PACE2_EASY : SPRINT_LEVELS[name];
    const races = new Map<string, SprintPuzzleData>();
    let short: string | null = null;
    let checked = 0;
    for (let s = 0; s < ROOM_SEEDS; s++) {
      const p = generatePuzzle("sprint", { level: name === "normal" ? undefined : name, bankSeed: 50_000 + s * 7_919 }) as SprintPuzzleData;
      if (s === 0) ok(p.type === "sprint" && p.sprintRev === 1 && (p.level ?? "normal") === name, `${name}: generatePuzzle stamps the race (sprintRev 1, its level)`);
      const key = p.hurdles.join(",");
      if (races.has(key)) continue;
      races.set(key, p);
      const g = serverScore(p, sprintKitLog(p, "perfect", s));
      checked++;
      if (g.score !== 200 && !short) short = `bank seed ${50_000 + s * 7_919}: ${g.score} (hurdles ${key})`;
    }
    ok(short === null, `${name}: a perfect run on each of the ${checked} different races ${ROOM_SEEDS} room seeds dealt scores 200 through gradeAnswer${short ? `; first short ${short}` : ""}`);
    if (name === "easy") ok(races.size === 1 && level.hurdleJitterMm === 0, `easy: no wobble, so every room is dealt the same one race (${races.size} seen), and it is proved above`);
    if (level.hurdleJitterMm > 0) {
      const base = generateSprint(1, lv(name));
      const places = Array.from({ length: 10 }, (_, k) => SPRINT_FIRST_HURDLE_MM + k * SPRINT_HURDLE_GAP_MM);
      const j = level.hurdleJitterMm;
      const layouts: [string, number[]][] = [
        ["every hurdle at its least", places.map(() => -j)],
        ["every hurdle at its most", places.map(() => j)],
        ["alternating least and most", places.map((_, k) => (k % 2 ? j : -j))],
        ["alternating most and least", places.map((_, k) => (k % 2 ? -j : j))],
        ["bunched to the middle", places.map((_, k) => (k < 5 ? j : -j))],
        ["spread to the ends", places.map((_, k) => (k < 5 ? -j : j))],
      ];
      for (let k = 0; k < 10; k++) for (const end of [-j, j]) layouts.push([`hurdle ${k + 1} alone at ${end > 0 ? "its most" : "its least"}`, places.map((_, i) => (i === k ? end : 0))]);
      let bad: string | null = null;
      for (const [label, wob] of layouts) {
        const p: SprintPuzzleData = { ...base, hurdles: places.map((h, k) => h + wob[k]!) };
        const problems = sprintDealProblems(p);
        if (problems.length) {
          bad ??= `${label}: breaks the deal's rules (${problems.join("; ")})`;
          continue;
        }
        const g = serverScore(p, sprintKitLog(p, "perfect", 7));
        if (g.score !== 200) bad ??= `${label}: ${g.score}`;
      }
      ok(bad === null, `${name}: a perfect run scores 200 through gradeAnswer on every corner of the ±${j} mm wobble box (${layouts.length} layouts)${bad ? `; ${bad}` : ""}`);
    }
  }
  // The server's own grade agrees with the shared grade on every kit, and stores what the reveal draws.
  const p = generatePuzzle("sprint", { bankSeed: 4242 }) as SprintPuzzleData;
  for (const kit of SPRINT_KIT_LEVELS) {
    const log = sprintKitLog(p, kit, 11);
    const g = serverScore(p, log);
    const own = gradeSprintLog(p, log);
    const x = g.extra ?? {};
    ok(g.score === own.score && g.isCorrect === own.finished, `${kit}: gradeAnswer scores the log as the shared grade does (${g.score})`);
    const trail = x["trail"] as [number, number, number][] | undefined;
    const legs = x["legs"] as (string | null)[] | undefined;
    const green = (trail ?? []).reduce((t, [a, b, good]) => t + (good ? b - a : 0), 0);
    ok(Array.isArray(trail) && Math.abs(green - own.replay.rhythmMm) <= 10 * 10, `${kit}: the stored trail's green adds up to the distance run in rhythm (${green} of ${own.replay.rhythmMm} mm)`);
    ok(Array.isArray(legs) && legs.length === 10 && legs.every((l, i) => (own.replay.splits[i] === null ? l === null : ["rhythm", "off", "stumble", "dip"].includes(l as string))), `${kit}: each 10 m's run is stored (${(legs ?? []).map((l) => (l ? l[0] : "-")).join("")})`);
    ok(Array.isArray(x["slipsMm"]) && (x["slipsMm"] as number[]).length === own.replay.stumbles + own.replay.mistimed + own.replay.badDips, `${kit}: every slip's place is stored`);
  }
}

/* 5. The screens (happy-dom, on a stand-in clock). */
{
  const { setClockSourcesForCheck } = await import("../src/lib/duel/clock");
  let now = 7_000_000;
  setClockSourcesForCheck({ deviceNow: () => now });
  const { mount, settle, act, React, dom } = await import("./new-games-dom");
  const { SprintStage, SprintReveal, SprintIntroExample, sprintPuzzleParts, sprintStarterText } = await import("../src/puzzles/sprint");
  const p = generateSprint(4242, null);
  const start = now;
  ok(sprintStarterText(p, 0) === "On your marks" && sprintStarterText(p, SPRINT_GO_MS - 100) === "Set" && sprintStarterText(p, SPRINT_GO_MS + 100) === "GO!" && sprintStarterText(p, SPRINT_GO_MS + 2_000) === null, "the starter calls On your marks, Set, GO!");
  const drafts: string[] = [];
  const submitted: string[] = [];
  now = start + SPRINT_GO_MS + 200;
  const m = await mount(React.createElement(SprintStage, { puzzle: p as never, phaseStartedAt: start, now, locked: false, onSubmit: (a: string) => submitted.push(a), onDraftAnswer: (a: string) => drafts.push(a) }));
  await settle(40);
  const pad = (side: "L" | "R") => m.container.querySelector(`[data-sprint-pad="${side}"]`)!;
  const PE = (globalThis as unknown as { PointerEvent: typeof PointerEvent }).PointerEvent;
  const fire = async (el: Element, type: string, y: number, id = 1) => {
    await act(async () => {
      el.dispatchEvent(new PE(type, { bubbles: true, clientY: y, pointerId: id }));
    });
  };
  await fire(pad("L"), "pointerdown", 500);
  await fire(pad("L"), "pointerup", 500);
  now += 150;
  await fire(pad("R"), "pointerdown", 500, 2);
  await fire(pad("R"), "pointerup", 500, 2);
  ok(drafts[drafts.length - 1] === `run1:L${SPRINT_GO_MS + 200},R${SPRINT_GO_MS + 350}`, `pad presses are logged on the round clock (${drafts[drafts.length - 1]})`);
  now += 150;
  await fire(pad("L"), "pointerdown", 500, 3);
  now += 60;
  await fire(pad("L"), "pointermove", 460, 3);
  await fire(pad("L"), "pointerup", 460, 3);
  ok(drafts[drafts.length - 1] === `run1:L${SPRINT_GO_MS + 200},R${SPRINT_GO_MS + 350},J${SPRINT_GO_MS + 560}`, `a press that moves up becomes a jump (${drafts[drafts.length - 1]})`);
  now += 400;
  await act(async () => {
    dom.dispatchEvent(new (dom as unknown as { KeyboardEvent: typeof KeyboardEvent }).KeyboardEvent("keydown", { key: "f" }) as never);
  });
  ok((drafts[drafts.length - 1] ?? "").endsWith(`L${SPRINT_GO_MS + 960}`), "F steps with the left thumb on a keyboard");
  now += 150;
  await fire(pad("R"), "pointerdown", 500, 4);
  now += 40;
  await fire(pad("R"), "pointermove", 540, 4);
  await fire(pad("R"), "pointerup", 540, 4);
  ok((drafts[drafts.length - 1] ?? "").endsWith(`L${SPRINT_GO_MS + 960},D${SPRINT_GO_MS + 1150}`), `a press that moves down becomes a dip (${drafts[drafts.length - 1]})`);
  now += 200;
  await act(async () => {
    dom.dispatchEvent(new (dom as unknown as { KeyboardEvent: typeof KeyboardEvent }).KeyboardEvent("keydown", { key: "ArrowDown" }) as never);
  });
  ok((drafts[drafts.length - 1] ?? "").endsWith(`D${SPRINT_GO_MS + 1350}`), "the down arrow dips on a keyboard");
  ok(m.container.querySelector("[data-sprint-track]") !== null && m.container.querySelectorAll("[data-sprint-hurdle]").length >= 1, "the track draws the runner and the hurdles ahead");
  ok(submitted.length === 0, "nothing is submitted while the race is on");
  now = start + SPRINT_TIME_MS + 50;
  await settle(80);
  ok(submitted.length === 1 && submitted[0] === drafts[drafts.length - 1], "at the buzzer the log is submitted once");
  await settle(60);
  ok(submitted.length === 1, "and not again");
  await m.unmount();
  // Locked: presses do nothing.
  const lockedDrafts: string[] = [];
  now = start + SPRINT_GO_MS + 500;
  const ml = await mount(React.createElement(SprintStage, { puzzle: p as never, phaseStartedAt: start, now, locked: true, onSubmit: () => undefined, onDraftAnswer: (a: string) => lockedDrafts.push(a) }));
  await settle(30);
  await act(async () => {
    ml.container.querySelector('[data-sprint-pad="L"]')!.dispatchEvent(new PE("pointerdown", { bubbles: true, clientY: 1, pointerId: 9 }));
  });
  ok(lockedDrafts.every((d) => d === "run1:"), "a locked stage logs nothing");
  await ml.unmount();
  const other = await mount(React.createElement(SprintStage, { puzzle: { type: "fences" } as never, phaseStartedAt: start, now, locked: false, onSubmit: () => undefined }));
  ok(other.container.innerHTML === "", "another puzzle's data draws nothing");
  await other.unmount();
  // The reveal, from the server's stored figures and from the answer alone.
  const log = sprintKitLog(p, "great", 4242);
  const graded = gradeSprintAnswer(p, log);
  let r = await mount(React.createElement(SprintReveal, { puzzle: p as never, myAnswer: log, myCorrect: graded.isCorrect, myReactionAvgMs: null, timeLimitMs: SPRINT_TIME_MS, myExtra: graded.extra }));
  ok(/of 10/.test(r.container.textContent ?? "") && (r.container.textContent ?? "").includes("Top speed"), "the reveal shows the hurdles cleared of 10 and the top speed");
  ok(graded.isCorrect && (r.container.textContent ?? "").includes("Dip"), `a finished race's reveal lists the dip (${(r.container.textContent ?? "").match(/Dip[^A-Z]*/)?.[0]})`);
  ok(r.container.querySelectorAll("[data-speed-reveal-bars] *").length > 0 || (r.container.textContent ?? "").includes("Each 10 metres"), "the reveal shows the splits");
  await r.unmount();
  r = await mount(React.createElement(SprintReveal, { puzzle: p as never, myAnswer: log, myCorrect: true, myReactionAvgMs: null, timeLimitMs: SPRINT_TIME_MS }));
  ok(/of 10/.test(r.container.textContent ?? ""), "the reveal works from the answer alone");
  await r.unmount();
  r = await mount(React.createElement(SprintIntroExample));
  ok(r.container.querySelectorAll("[data-sprint-hurdle]").length === 2 && r.container.querySelector(".sprint-window") !== null, "the intro example shows a runner, two hurdles and a take-off window");
  await r.unmount();
  ok(sprintPuzzleParts.timeLimitMs === SPRINT_TIME_MS && sprintPuzzleParts.instructions.how.length >= 2, "the parts a definition needs are there");
  ok(sprintPuzzleParts.instructions.how.some((h) => `${h.action} ${h.detail}` === "Swipe down at the line to dip.") && sprintPuzzleParts.instructions.how.length <= 4, "the intro's HOW says to swipe down at the line to dip (four lines at most)");
  setClockSourcesForCheck({ deviceNow: () => Date.now() });
}

console.log("figures (median score, 40 seeds a level):");
for (const name of SPRINT_LEVEL_NAMES) console.log(`  ${name.padEnd(7)} ${SPRINT_KIT_LEVELS.map((k) => `${k} ${med(figures[name]![k]!)}`).join(" · ")}`);
if (failures.length) {
  console.log(`\nFAIL sprint-check: ${failures.length} failure(s)`);
  process.exit(1);
}
console.log(`sprint-check: all passed (${assertions} assertions)`);
process.exit(0);
