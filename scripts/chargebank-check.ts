/**
 * Charge & Bank (bankRev 1, Dec 2026, first half; docs/arcade-standard/chargebank.md):
 *
 *  1. the sim's source: no Math.random, no float maths (Math.sin / cos / atan2 / sqrt / pow), no Date or performance;
 *  2. determinism: the same seed and log give the same states and checksums, run twice; the step never changes its
 *     input state;
 *  3. the same deal for everyone: the surge schedule comes from the seed and level alone (two different players' logs
 *     meet the same lights, fizzles and surges at the same ticks), differs between seeds, and is well formed;
 *  4. the rules on built states: a tap's charge, the 6-tick tap gap, the leak, the multiplier's climb to ×6, a bank
 *     (value, seal, a refused bank with nothing held), a clutch bank only after the third light of a true warning, a
 *     surge wiping what is held (the pad dead through it), unbanked charge lost at the buzzer;
 *  5. the scoring parts: maximums sum to 200, a straight core, the feature amounts, played ≥ 1, idle 0 (and the
 *     arcade-standard entry's own assertions, parts 1, 3, 4, the core line and its extras, as arcade-standard-check
 *     will run them once the entry moves up a level);
 *  6. bot and oracle logs encoded as the phone encodes them and replayed through replayChargebankRun score exactly
 *     what the live sim scored, unflagged; a tampered log (claimed score, out-of-range ticks, unknown kinds, junk) is
 *     repaired or flagged and never crashes;
 *  7. every level's deal: distinct seeds, every one proved at 200 through the server replay (a sample by default,
 *     CHECKS_FULL=1 all 1,200 and the file rebuilt byte for byte), and generateChargebank's stored puzzles;
 *  8. the levels: plain data, distinct, ordered Easy → Expert;
 *  9. two thumbs: the pads are separate overlay elements (happy-dom render of ChargebankPads): a CHARGE finger held
 *     down and a BANK press both record, and the other way round; the zones sit exactly over the drawn rectangles;
 * 10. the reveal's timeline (the stored run replayed on the phone): deposits step up to the replay's banked total,
 *     its clutches, wipes and deposits under pressure match the replay's counts, the warnings are the dealt schedule.
 *
 *   bun scripts/chargebank-check.ts [--full]
 */
import { readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { STD_MAX, stdSpecMax } from "../src/lib/arcade/arcadeStandard";
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import {
  BANK_REV, CB_CLUTCH_NUM, CB_CLUTCH_DEN, CB_CMAX, CB_INPUT_BANK, CB_INPUT_CHARGE, CB_LEVELS, CB_LIGHTS, CB_MULT_MAX, CB_MULT_MIN, CB_RUN_TICKS, CB_SEAL_TICKS,
  CB_SURGE_TICKS, CB_TAP_GAP, CB_TAP_HI, CB_TAP_LO, CHARGEBANK_STD_SPEC, cbCheckpoint, cbClutchChances, cbCycleAt, cbInit, cbLeak, cbMult, cbPhase, cbSchedule,
  cbStep, cbTapGain, cbValue, chargebankGame, chargebankGameFor, chargebankStdParts, type CbState,
} from "../src/lib/arcade/chargebank";
import { CHARGEBANK_TIME_MS, chargebankDealOf, decodeChargebankRun, encodeChargebankRun, replayChargebankRun } from "../src/lib/duel/chargebank";
import { CHARGEBANK_DEALS, generateChargebank } from "../src/lib/duel/chargebankDeal.server";
import { LEVELS, type Level } from "../src/lib/levels/levels";
import { ALL_LEVELS } from "./arcade-skill-bands/human";
import { chargebankBotRun } from "./chargebank-bots";
import { chargebankOracleRun } from "./chargebank-oracle";
import { ev, phoneRun } from "./chargebank-lib";
// 22 Dec 2026: bankRev 1's entry kept its assertions as entryV1; bankRev 2 has its own check, chargebank2-check.
import { entryV1 as entry } from "./arcade-standard/chargebank";

console.error = () => {};
console.warn = () => {};
const FULL = process.env["CHECKS_FULL"] === "1" || process.argv.includes("--full");
let checks = 0;
const failures: string[] = [];
function ok(cond: boolean, label: string): void {
  checks++;
  if (!cond) failures.push(label);
}

/** Plays a log on the sim alone, returning every state. */
function play(seed: number, level: Level, events: readonly ArcadeInputEvent[]): CbState[] {
  const game = chargebankGameFor(level);
  const at = new Map(events.map((e) => [e.t, e]));
  let s = game.init(seed);
  const out = [s];
  while (!game.isOver(s)) {
    s = game.step(s, at.get(s.tick + 1) ?? null);
    out.push(s);
  }
  return out;
}

/** A state stepped with no input up to tick `t` (the schedule's own ticks are then easy to reach). */
function stepTo(s0: CbState, t: number, input?: (tick: number, s: CbState) => ArcadeInputEvent | null): CbState {
  let s = s0;
  while (s.tick < t && !s.ended) s = cbStep(s, input ? input(s.tick + 1, s) : null);
  return s;
}
const hammer = (tick: number) => (tick % CB_TAP_GAP === 0 ? ev(tick, CB_INPUT_CHARGE) : null);

/* 1. The sim's source. */
{
  const src = readFileSync(new URL("../src/lib/arcade/chargebank.ts", import.meta.url), "utf8").replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, "");
  for (const bad of ["Math.random", "Math.sin", "Math.cos", "Math.tan", "Math.atan", "Math.sqrt", "Math.pow", "Math.exp", "Math.log", "Date", "performance", "toLocaleString", "toFixed"]) {
    ok(!src.includes(bad), `source: the sim uses no ${bad}`);
  }
  ok(!/\d\.\d/.test(src.replace(/"[^"]*"|`[^`]*`/g, "")), "source: no decimal literals in the sim");
}

/* 2. Determinism, and the step is pure. */
{
  const log = chargebankOracleRun(4242).events;
  const a = play(4242, "normal", log);
  const b = play(4242, "normal", log);
  ok(a.length === b.length && a.every((s, i) => cbCheckpoint(s).checksum === cbCheckpoint(b[i]!).checksum), "determinism: the same seed and log give the same checksums every tick");
  ok(JSON.stringify(a[a.length - 1]) === JSON.stringify(b[b.length - 1]), "determinism: the same final state");
  let pure = true;
  let s = cbInit(77);
  for (let t = 1; t <= 1200; t++) {
    const before = JSON.stringify(s);
    const e = t % 97 === 0 ? ev(t, CB_INPUT_BANK) : t % 5 === 0 ? ev(t, CB_INPUT_CHARGE) : null;
    const next = cbStep(s, e);
    if (JSON.stringify(s) !== before || next === s) pure = false;
    s = next;
  }
  ok(pure, "purity: the step returns a new state and never changes its input");
  ok(Object.isFrozen(s.cycles) || s.cycles === cbInit(77).cycles || JSON.stringify(s.cycles) === JSON.stringify(cbInit(77).cycles), "purity: the schedule is the one dealt at init");
}

/* 3. The same deal for everyone. */
{
  for (const level of LEVELS) {
    const seed = CHARGEBANK_DEALS[level][3]!;
    const oracle = play(seed, level, chargebankOracleRun(seed, level).events);
    const idle = play(seed, level, []);
    const bot = play(seed, level, chargebankBotRun(seed, level, "weak").events);
    const view = (s: CbState) => {
      const p = cbPhase(s.cycles, s.ci, Math.max(1, s.tick));
      return `${s.ci}:${p.lit}:${p.surge ? 1 : 0}:${p.clutch ? 1 : 0}:${s.surges}`;
    };
    let same = true;
    const n = Math.min(oracle.length, idle.length, bot.length);
    for (let i = 1; i < n; i++) if (view(oracle[i]!) !== view(idle[i]!) || view(oracle[i]!) !== view(bot[i]!)) same = false;
    ok(same && n === CB_RUN_TICKS + 1, `deal (${level}): an oracle, a weak player and an idle run meet the same lights and surges at the same ticks`);
    ok(JSON.stringify(cbInit(seed, level).cycles) === JSON.stringify(cbSchedule(seed, CB_LEVELS[level])), `deal (${level}): init's schedule is cbSchedule(seed, level)`);
  }
  ok(JSON.stringify(cbSchedule(1, CB_LEVELS.normal)) !== JSON.stringify(cbSchedule(2, CB_LEVELS.normal)), "deal: different seeds deal different schedules");
  let formed = true;
  let fizzles = 0;
  let surges = 0;
  let early = 0;
  for (let seed = 1; seed <= 200; seed++) {
    for (const level of LEVELS) {
      const lv = CB_LEVELS[level];
      const cycles = cbSchedule(seed, lv);
      let prevNext = 0;
      for (const c of cycles) {
        const pip = c.lights.length > 1 ? c.lights[1]! - c.lights[0]! : null;
        const evenPips = c.lights.every((l, i) => i === 0 || l - c.lights[i - 1]! === pip);
        const next = c.surge ? c.end + CB_SURGE_TICKS : c.end;
        if (c.start !== prevNext || c.lights[0]! <= c.start || !evenPips || c.end <= c.lights[c.lights.length - 1]!) formed = false;
        if (c.surge !== (c.lights.length === CB_LIGHTS)) formed = false;
        if (!c.surge) {
          fizzles++;
          if (c.lights[0]! < lv.feintFrom) early++;
          if (pip !== null && c.end - c.lights[c.lights.length - 1]! !== pip) formed = false;
        } else surges++;
        if (c.lights[0]! >= CB_RUN_TICKS) formed = false;
        prevNext = next;
      }
    }
  }
  ok(formed, "deal: every warning starts when the last ends, lights evenly spaced after its calm, three lights exactly when it surges, nothing first lit after the buzzer");
  ok(early === 0 && fizzles > 0 && surges > fizzles, `deal: fizzles only from the level's feintFrom (${fizzles} fizzles, ${surges} surges over 800 schedules)`);
}

/* 4. The rules. */
{
  const s0 = cbInit(9);
  // A tap's charge, and the gap.
  let s = cbStep(s0, ev(1, CB_INPUT_CHARGE));
  ok(s.charge === CB_TAP_HI - cbLeak(s.lv, 1) && s.taps === 1 && s.acted === 1, "rules: the first tap adds CB_TAP_HI (less a tick's leak)");
  const s2 = cbStep(s, ev(2, CB_INPUT_CHARGE));
  ok(s2.taps === 1 && s2.deadTaps === 1 && s2.charge === s.charge - cbLeak(s.lv, 2), "rules: a tap within 6 ticks of the last counted one adds nothing");
  const s7 = stepTo(s, 6);
  const s7b = cbStep(s7, ev(7, CB_INPUT_CHARGE));
  ok(s7b.taps === 2 && s7b.charge === s7.charge + cbTapGain(s7.charge) - cbLeak(s.lv, 7), "rules: a tap 6 ticks on counts again");
  ok(cbTapGain(0) === CB_TAP_HI && cbTapGain(CB_CMAX) === CB_TAP_LO && cbTapGain(CB_CMAX / 2) === (CB_TAP_HI + CB_TAP_LO) / 2, "rules: a tap's charge falls on a straight line from 500 to 100");
  // The leak.
  const leaked = stepTo(s, 400);
  ok(leaked.charge === 0 && leaked.held === 0, "rules: left alone the charge leaks to nothing and the hold resets");
  ok(cbLeak(s.lv, 0) === s.lv.leak0 && cbLeak(s.lv, CB_RUN_TICKS) === s.lv.leak1, "rules: the leak runs from leak0 to leak1 over the run");
  // The multiplier.
  ok(cbMult(0, 600) === CB_MULT_MIN && cbMult(600, 600) === CB_MULT_MAX && cbMult(5000, 600) === CB_MULT_MAX && cbMult(300, 600) === 225, "rules: the multiplier ×1 → ×6 with the square of the time held (×2.25 halfway)");
  ok(cbValue(CB_CMAX, 600, 600) === 6000 && cbValue(5000, 0, 600) === 500, "rules: value = charge × multiplier ÷ 1,000");
  // A bank, the seal, and a refused bank.
  const firstLight = s0.cycles[0]!.lights[0]!;
  const held = stepTo(s0, firstLight - 30, hammer);
  ok(held.charge > 0 && held.held > 0, "rules: hammering holds charge");
  const want = cbValue(held.charge, held.held, held.lv.multTicks);
  const banked = cbStep(held, ev(held.tick + 1, CB_INPUT_BANK));
  ok(banked.banked === want && banked.deposits === 1 && banked.biggest === want && banked.charge === 0 && banked.clutches === 0, "rules: BANK moves the value to the safe meter, not a clutch in a calm");
  ok(banked.sealUntil === banked.tick + CB_SEAL_TICKS, "rules: BANK seals the pad for 30 ticks");
  const sealedTap = cbStep(stepTo(banked, banked.tick + 10), ev(banked.tick + 11, CB_INPUT_CHARGE));
  ok(sealedTap.charge === 0 && sealedTap.deadTaps === 1, "rules: a tap on the sealed pad does nothing");
  const empty = cbStep(stepTo(banked, banked.tick + 40), ev(banked.tick + 41, CB_INPUT_BANK));
  ok(empty.deposits === 1 && empty.banked === banked.banked, "rules: BANK with nothing held does nothing");
  // Clutch: find a true warning and a fizzle.
  let seed = 1;
  let st = cbInit(seed);
  while (!st.cycles.some((c) => c.surge) || !st.cycles.some((c) => !c.surge)) st = cbInit(++seed);
  const tru = st.cycles.find((c) => c.surge)!;
  const l3 = tru.lights[2]!;
  const before3 = stepTo(st, l3 - 2, hammer);
  const early = cbStep(before3, ev(l3 - 1, CB_INPUT_BANK));
  ok(early.clutches === 0 && early.deposits === before3.deposits + 1, "rules: a bank before the third light is a plain bank");
  ok(early.pressured === before3.pressured + 1, "rules: a bank under a lit light (two lights here) is a deposit under pressure");
  const at3 = stepTo(st, l3 - 1, hammer);
  const v3 = cbValue(at3.charge, at3.held, at3.lv.multTicks);
  const clutch = cbStep(at3, ev(l3, CB_INPUT_BANK));
  ok(clutch.pressured === at3.pressured + 1, "rules: a clutch bank is a deposit under pressure too");
  ok(clutch.clutches === at3.clutches + 1 && clutch.banked - at3.banked === Math.floor((v3 * CB_CLUTCH_NUM) / CB_CLUTCH_DEN), "rules: a bank on the third light's tick is a clutch bank, +25 %");
  const last = stepTo(st, tru.end - 2, hammer);
  const lastClutch = cbStep(last, ev(tru.end - 1, CB_INPUT_BANK));
  ok(lastClutch.clutches === last.clutches + 1, "rules: a bank on the tick before the surge is still a clutch bank");
  const late = stepTo(st, tru.end - 1, hammer);
  const tooLate = cbStep(late, ev(tru.end, CB_INPUT_BANK));
  ok(tooLate.deposits === late.deposits && tooLate.wipes === late.wipes + 1 && tooLate.charge === 0 && tooLate.lostWiped > late.lostWiped, "rules: a bank on the surge's own tick is too late: the surge wipes the charge");
  ok(tooLate.surges === late.surges + 1, "rules: a surge is counted when it hits");
  const inSurge = cbStep(stepTo(tooLate, tru.end + 5), ev(tru.end + 6, CB_INPUT_CHARGE));
  ok(inSurge.charge === 0 && inSurge.deadTaps > tooLate.deadTaps, "rules: the pad is dead through a surge");
  const afterSurge = cbStep(stepTo(tooLate, tru.end + CB_SURGE_TICKS), ev(tru.end + CB_SURGE_TICKS + 1, CB_INPUT_CHARGE));
  ok(afterSurge.charge > 0, "rules: the pad is live again once the surge has passed");
  const emptySurge = stepTo(st, tru.end);
  ok(emptySurge.wipes === 0 && emptySurge.surges >= 1, "rules: a surge on an empty meter wipes nothing");
  const fz = st.cycles.find((c) => !c.surge)!;
  const fzHold = stepTo(st, fz.lights[fz.lights.length - 1]!, hammer);
  const fzBank = cbStep(fzHold, ev(fzHold.tick + 1, CB_INPUT_BANK));
  ok(fzBank.pressured === fzHold.pressured + 1 && fzBank.deposits === fzHold.deposits + 1, "rules: a bank under a fizzling warning's lit light is a deposit under pressure");
  const calmAt = tru.lights[0]! - 2;
  const calmHold = stepTo(st, calmAt - 1, hammer);
  const calmBank = cbStep(calmHold, ev(calmAt, CB_INPUT_BANK));
  ok(calmHold.charge > 0 && calmBank.deposits === calmHold.deposits + 1 && calmBank.pressured === calmHold.pressured, "rules: a bank in a calm (no light lit) is not under pressure");
  ok(fzBank.clutches === fzHold.clutches && cbPhase(st.cycles, cbCycleAt(st.cycles, 0, fz.end), fz.end).fizzledAgo === 0, "rules: a fizzling warning gives no clutch, and its fizzle shows at its end");
  // The buzzer.
  const endRun = stepTo(cbInit(9), CB_RUN_TICKS, (t) => (t > CB_RUN_TICKS - 120 && t % CB_TAP_GAP === 0 ? ev(t, CB_INPUT_CHARGE) : null));
  ok(endRun.ended === 1 && endRun.charge === 0 && endRun.lostEnd > 0 && endRun.banked === 0, "rules: charge unbanked at the buzzer is lost");
  const endBank = stepTo(cbInit(9), CB_RUN_TICKS, (t) => (t === CB_RUN_TICKS ? ev(t, CB_INPUT_BANK) : t > CB_RUN_TICKS - 120 && t % CB_TAP_GAP === 0 ? ev(t, CB_INPUT_CHARGE) : null));
  ok(endBank.banked > 0 && endBank.lostEnd === 0, "rules: a bank on the buzzer's tick counts");
  ok(chargebankGame.runTicks === CB_RUN_TICKS && CHARGEBANK_TIME_MS === 63_000, "rules: a 60 s run on a 63 s clock");
  const r = chargebankGame.inputRanges!;
  ok(r.length === 2 && r.some((x) => x.k === CB_INPUT_CHARGE) && r.some((x) => x.k === CB_INPUT_BANK), "rules: two input kinds, CHARGE and BANK, no payload");
  ok(cbClutchChances(st.cycles) === st.cycles.filter((c) => c.surge && c.lights[2]! <= CB_RUN_TICKS).length && st.chances === cbClutchChances(st.cycles), "rules: the clutch chances are the run's surges whose third light comes by the buzzer");
}

/* 5. The scoring parts, and the arcade-standard entry's own assertions. */
{
  ok(stdSpecMax(CHARGEBANK_STD_SPEC) === STD_MAX && CHARGEBANK_STD_SPEC.parts[0]!.key === "core", "parts: the spec's maximums sum to 200, the core first");
  ok(CHARGEBANK_STD_SPEC.field === "bankRev" && CHARGEBANK_STD_SPEC.rev === BANK_REV && BANK_REV === 1, "parts: the spec is bankRev 1");
  // Entry part 1.
  const e = entry;
  ok(stdSpecMax(e.parts) === STD_MAX, "entry: the parts' maximums sum to 200");
  ok(e.parts.every((p) => Number.isInteger(p.max) && p.max > 0) && new Set(e.parts.map((p) => p.key)).size === e.parts.length, "entry: positive whole maximums, unique keys");
  ok(e.parts.every((p) => p.of !== undefined && p.of > 0), "entry: every part has a positive item count");
  ok(e.spec?.field === e.field && e.spec.rev === e.rev, "entry: the spec's field and revision are the entry's");
  // Entry part 3: perfect runs.
  const perfect = await e.perfect();
  ok(perfect.length >= 8, "entry: perfect runs on every level");
  for (const run of perfect) {
    ok(run.score === STD_MAX, `entry: perfect run (${run.label}) scores 200 (got ${run.score})`);
    ok(JSON.stringify(Object.keys(run.parts ?? {})) === JSON.stringify(e.parts.map((p) => p.key)), `entry: perfect run (${run.label})'s parts are the spec's, in order`);
    for (const p of e.parts) ok(run.parts?.[p.key] === p.max && run.partMaxes?.[p.key] === p.max, `entry: perfect run (${run.label})'s ${p.key} is its maximum ${p.max}`);
  }
  // Entry part 4: played and idle.
  for (const run of (await e.played?.()) ?? []) ok(run.want !== undefined ? run.score === run.want : run.score >= 1, `entry: ${run.label} scores ${run.want ?? "at least 1"} (got ${run.score})`);
  for (const run of (await e.idle?.()) ?? []) ok(run.score === 0, `entry: ${run.label} scores 0 (got ${run.score})`);
  // Entry part 6: the core's straight line.
  const core = e.core!;
  const coreMax = e.parts[0]!.max;
  let line = true;
  for (let v = 0; v <= core.fullAt + 3; v += v < 50 || v > core.fullAt - 50 ? 1 : 37) {
    const parts = core.parts(core.at(v))!;
    const c = parts.find((p) => p.key === "core")!;
    if (c.points !== Math.floor((coreMax * Math.min(v, core.fullAt)) / core.fullAt)) line = false;
    if (parts.filter((p) => p.key !== "core").reduce((a, p) => a + p.points, 0) !== 0) line = false;
  }
  ok(line, `entry: the core is a straight line to ${coreMax} at ${core.fullAt}, no feature points on the way`);
  // Entry extras.
  await e.extra?.(ok);
  // A few more.
  const st = { ...cbInit(5), acted: 1, ended: 1 };
  ok(chargebankGame.score(cbInit(5)) === 0, "parts: no input scores 0");
  ok(chargebankGame.score({ ...st, deadTaps: 1 }) === 1, "parts: a run that only pressed dead taps scores 1");
  ok(chargebankStdParts({ ...st, banked: 10 ** 7, clutches: 99, chances: 9, biggest: 10 ** 6, pressured: 99, wipes: 0 }).every((p) => p.points === p.max), "parts: every part is held to its maximum");
}

/* 6. Bots and the oracle through the server's replay; tampered logs. */
{
  const seeds = FULL ? [10_001, 10_002, 10_003, 10_004, 10_005, 10_006] : [10_001, 10_002];
  let agree = true;
  let count = 0;
  for (const level of LEVELS) {
    for (const seed of seeds) {
      for (const skill of ALL_LEVELS) {
        const run = chargebankBotRun(seed, level, skill);
        count++;
        const decoded = decodeChargebankRun(run.raw);
        if (run.result.flagged || run.result.score !== run.liveScore || run.result.desyncTick !== null || decoded.events.length !== run.events.length) agree = false;
      }
      const o = chargebankOracleRun(seed, level);
      count++;
      if (o.result.flagged || o.result.score !== o.liveScore) agree = false;
    }
  }
  ok(agree, `replay: ${count} bot and oracle logs, encoded as the phone does, replay to the live score unflagged`);
  const seed = CHARGEBANK_DEALS.normal[0]!;
  const good = chargebankOracleRun(seed);
  ok(encodeChargebankRun(decodeChargebankRun(good.raw)) === good.raw, "replay: decode then encode gives the same answer");
  const lie = good.raw.replace(/^(\d+)\|200\|/, "$1|150|");
  ok(lie !== good.raw && replayChargebankRun(seed, lie).flagged && replayChargebankRun(seed, lie).score === 200, "replay: a wrong claimed score is flagged, the replay keeps its own");
  const wrongSeed = replayChargebankRun(seed + 1, good.raw);
  ok(wrongSeed.flagged, "replay: a run replayed on another seed is flagged");
  const tamper = [
    `${seed}|1|5:1:0:0:0:0,3:1:0:0:0:0,99999:2:0:0:0:0|3600|`,
    `${seed}|1|10:9:0:0:0:0,20:1:7:7:7:7|3600|`,
    `${seed}|0|garbage|x|y`,
    "",
    `${seed}|1|${Array.from({ length: 7000 }, (_, i) => `${i + 1}:1:0:0:0:0`).join(",")}|3600|`,
  ];
  let safe = true;
  for (const raw of tamper) {
    try {
      const r = replayChargebankRun(seed, raw);
      if (!(r.flagged && r.score >= 0 && r.score <= STD_MAX)) safe = false;
    } catch {
      safe = false;
    }
  }
  ok(safe, "replay: tampered logs (out of order, beyond the run, unknown kinds, payloads, junk, empty, over the cap) are repaired or flagged, never crash");
  const mash = phoneRun(seed, "normal", Array.from({ length: 3600 }, (_, i) => ev(i + 1, CB_INPUT_CHARGE)));
  ok(!mash.result.flagged && mash.live.taps <= Math.ceil(CB_RUN_TICKS / CB_TAP_GAP) && mash.live.deadTaps > mash.live.taps, `replay: a tap every tick counts at most one in six (${mash.live.taps} counted, ${mash.live.deadTaps} wasted)`);
}

/* 7. The deals. */
{
  for (const level of LEVELS) {
    const list = CHARGEBANK_DEALS[level];
    ok(list.length === 300 && new Set(list).size === list.length && list.every((s) => Number.isInteger(s) && s > 0), `deal (${level}): 300 distinct positive seeds`);
    const picks = FULL ? list.map((_, i) => i) : [0, 1, 2, 77, 150, 151, 222, list.length - 1];
    let proved = true;
    for (const i of picks) {
      const r = chargebankOracleRun(list[i]!, level).result;
      if (r.flagged || r.score !== STD_MAX) proved = false;
    }
    ok(proved, `deal (${level}): ${picks.length} seed(s) proved at 200 through the server replay`);
    const p = generateChargebank(12_345, level);
    ok(p.type === "chargebank" && p.bankRev === 1 && list.includes(p.seed) && (level === "normal" ? !("level" in p) : p.level === level), `deal (${level}): generateChargebank stores a deal seed, bankRev 1, the level only off Normal`);
    ok(chargebankDealOf(p) !== null && JSON.stringify(chargebankDealOf(p)) === JSON.stringify(p), `deal (${level}): the stage's guard reads the stored puzzle`);
  }
  if (FULL) {
    let same = false;
    try {
      execFileSync("bun", ["scripts/chargebank-deal.ts", "--check"], { stdio: "pipe" });
      same = true;
    } catch {
      same = false;
    }
    ok(same, "deal: the file is what scripts/chargebank-deal.ts builds, byte for byte");
  }
}

/* 8. The levels. */
{
  const L = LEVELS.map((l) => CB_LEVELS[l]);
  const rising = (f: (x: (typeof L)[number]) => number) => L.every((x, i) => i === 0 || f(x) >= f(L[i - 1]!));
  const falling = (f: (x: (typeof L)[number]) => number) => L.every((x, i) => i === 0 || f(x) <= f(L[i - 1]!));
  ok(new Set(L.map((x) => JSON.stringify(x))).size === 4, "levels: four distinct rule sets");
  ok(rising((x) => x.leak0) && rising((x) => x.leak1) && L[3]!.leak0 > L[0]!.leak0, "levels: the leak rises Easy → Expert");
  ok(falling((x) => x.pip0) && falling((x) => x.pip1) && falling((x) => x.hold0) && falling((x) => x.hold1), "levels: lights come faster and the clutch window shrinks Easy → Expert");
  ok(falling((x) => x.feintFrom) && rising((x) => x.feintPct0) && rising((x) => x.feintPct1), "levels: fizzles come earlier and more often Easy → Expert");
  ok(L.every((x) => x.pip1 > x.hold1 && x.hold1 >= 8 && x.calmFirst[0] >= 120), "levels: every level keeps a readable rhythm (lights apart, a clutch window of at least 8 ticks)");
  ok(LEVELS.every((l) => cbInit(1, l).level === l && cbInit(1, l).lv === CB_LEVELS[l]) && cbInit(1).level === "normal", "levels: init carries the level's rules (Normal by default)");
  ok(JSON.stringify(cbInit(1, "easy").cycles) !== JSON.stringify(cbInit(1, "expert").cycles), "levels: a level deals its own schedule");
  ok(rising((x) => x.pressureFull) && L.every((x) => Number.isInteger(x.pressureFull) && x.pressureFull > 0), "levels: Banked under pressure's full count is a fixed whole number, never lower a level up");
}

/* 9. Two thumbs: each pad is its own element with its own pointerdown (happy-dom). */
{
  const { Window } = await import("happy-dom");
  const win = new Window({ url: "https://joulz.uk/practice" });
  for (const key of ["window", "document", "navigator", "HTMLElement", "Element", "Node", "Event", "PointerEvent", "MouseEvent"] as const) {
    Object.defineProperty(globalThis, key, { configurable: true, writable: true, value: (win as unknown as Record<string, unknown>)[key] });
  }
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  const { createElement, act } = await import("react");
  const { createRoot } = await import("react-dom/client");
  const { ChargebankPads } = await import("../src/components/puzzles/ChargebankPads");
  const { CB_TOUCH_ZONES, CB_PAD_RECT, CB_BANK_RECT, CB_WORLD_W, CB_WORLD_H } = await import("../src/lib/arcade/chargebank.renderer");
  const host = win.document.createElement("div");
  win.document.body.appendChild(host);
  const presses: string[] = [];
  const root = createRoot(host as unknown as Element);
  await act(async () => root.render(createElement(ChargebankPads, { locked: false, onPress: (p: string) => presses.push(p) })));
  const pad = host.querySelector('[data-chargebank-pad="charge"]')!;
  const zone = host.querySelector('[data-chargebank-pad="charge-zone"]')!;
  const bank = host.querySelector('[data-chargebank-pad="bank"]')!;
  ok(Boolean(pad && zone && bank) && pad !== bank, "two thumbs: CHARGE pad, CHARGE zone and BANK are separate elements");
  const down = (el: Element, id: number) => el.dispatchEvent(new win.PointerEvent("pointerdown", { pointerId: id, bubbles: true, cancelable: true, isPrimary: id === 1 }) as unknown as Event);
  await act(async () => {
    down(pad, 1); // a CHARGE thumb goes down and stays down (no pointerup)
    down(bank, 2); // BANK pressed with the other thumb while it is held
    down(pad, 3); // and CHARGE again while BANK is still held
    down(zone, 4); // the meters' zone charges too
  });
  ok(JSON.stringify(presses) === JSON.stringify(["charge", "bank", "charge", "charge"]), `two thumbs: a held CHARGE and a BANK press both record, and back (got ${presses.join(",")})`);
  await act(async () => root.render(createElement(ChargebankPads, { locked: true, onPress: (p: string) => presses.push(p) })));
  const before = presses.length;
  await act(async () => {
    down(host.querySelector('[data-chargebank-pad="bank"]')!, 5);
  });
  ok(presses.length === before, "two thumbs: a locked stage records no press");
  const pct = (v: number, of: number) => `${(v / of) * 100}%`;
  const style = (el: Element) => (el as unknown as { style: Record<string, string> }).style;
  const placed = (el: Element, r: { x: number; y: number; w: number; h: number }) =>
    style(el).left === pct(r.x, CB_WORLD_W) && style(el).top === pct(r.y, CB_WORLD_H) && style(el).width === pct(r.w, CB_WORLD_W) && style(el).height === pct(r.h, CB_WORLD_H);
  ok(placed(host.querySelector('[data-chargebank-pad="charge"]')!, CB_PAD_RECT) && placed(host.querySelector('[data-chargebank-pad="bank"]')!, CB_BANK_RECT),
    "two thumbs: the CHARGE pad and BANK button sit exactly over their drawn rectangles");
  ok(CB_TOUCH_ZONES.every((z) => z.rect.y + z.rect.h <= CB_WORLD_H && z.rect.x + z.rect.w <= CB_WORLD_W), "two thumbs: every zone is inside the world");
  await act(async () => root.unmount());
  await win.happyDOM.close();
}

/* 10. The reveal's timeline. */
{
  const { chargebankTimeline } = await import("../src/lib/duel/chargebankTimeline");
  let fine = true;
  for (const level of LEVELS) {
    for (const [name, run] of [["oracle", chargebankOracleRun(CHARGEBANK_DEALS[level][0]!, level)], ["weak bot", chargebankBotRun(10_011, level, "weak")]] as const) {
      const seed = name === "oracle" ? CHARGEBANK_DEALS[level][0]! : 10_011;
      const t = chargebankTimeline(seed, run.raw, level);
      const r = run.result;
      const steps = t.deposits.every((d, i) => d.total === (i ? t.deposits[i - 1]!.total : 0) + d.value);
      if (!steps || t.banked !== r.banked || t.deposits.length !== r.deposits || t.deposits.filter((d) => d.clutch).length !== r.clutches
        || t.deposits.filter((d) => d.pressured).length !== r.pressured || t.wipes.length !== r.wipes || t.score !== r.score
        || t.warnings.length !== cbInit(seed, level).cycles.filter((c) => c.lights[0]! <= CB_RUN_TICKS).length) {
        fine = false;
        failures.push(`timeline ${level} ${name}`);
      }
    }
  }
  ok(fine, "reveal: the timeline's deposits, clutches, pressure deposits, wipes and warnings match the replay at every level");
  const empty = chargebankTimeline(5, "");
  ok(empty.banked === 0 && empty.deposits.length === 0 && empty.score === 0, "reveal: an empty log draws an untouched minute");
}

if (failures.length) {
  for (const f of failures) console.log(`  - ${f}`);
  console.log(`FAIL chargebank-check: ${failures.length} of ${checks} checks failed`);
  process.exit(1);
}
console.log(`PASS chargebank-check: ${checks} checks (${FULL ? "full" : "quick"} depth)`);
