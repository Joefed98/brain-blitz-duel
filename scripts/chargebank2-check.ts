/**
 * Charge & Bank, bankRev 2 (22 Dec 2026; docs/gameplay/games/chargebank.md, docs/arcade-standard/chargebank.md). bankRev 1's
 * own check (chargebank-check) still runs beside it.
 *
 *  1. bankRev 1 rounds replay and score exactly as before (runs frozen from the code before this change);
 *  2. the sim's source: no Math.random, no float maths, no clock, no decimal literals; the step is pure and repeatable;
 *  3. the deal: the same for everyone, every warning three even lights and a window, the opening one real and one false,
 *     the last warning real and on the buzzer's tick, a hold long enough for ×6, readable pulses clear of the surge pauses;
 *  4. the rules: pulses (on, near, miss, first press only), the leak, a bank, the lock, a clutch bank, the impact tick,
 *     a wipe, a false alarm that changes nothing, the buzzer, a bank before a charge on the same tick;
 *  5. one scoring measure, 0 without a deposit;
 *  6. reading the warnings beats banking at every third light, neither pad can be hammered, one lost deposit is not the end;
 *  7. every dealt seed at every level proved at 200 by the steady player through the server replay, and the file rebuilt;
 *  8. bot and tampered logs through the server's replay;
 *  9. the picture: a real and a false warning are drawn alike but for the chevrons (the BANK button gives nothing away),
 *     the chevrons are there from the first light, Easy names them in words;
 * 10. the reveal's timeline matches the replay.
 *
 *   bun scripts/chargebank2-check.ts
 */
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import {
  CB_CMAX, CB_INPUT_BANK, CB_INPUT_CHARGE, CB_LIGHTS, CB_RUN_TICKS, CB_SEAL_TICKS, CB_SURGE_TICKS, cbPhase, cbValue, type CbState,
} from "../src/lib/arcade/chargebank";
import {
  BANK_REV_BEAT, BANK_REV_DEALT, BANK_REV_PULSE, CB2_LEVELS, CB2_TARGET_TYPICAL, CB2_TUNE, cb2Checkpoint, cb2Deal, cb2Init, cb2LongestHold, cb2Press, cb2Step, chargebankGameOf, type Cb2State,
} from "../src/lib/arcade/chargebank2";
import { BANK_REV_CATCH } from "../src/lib/arcade/chargebank4";
import { chargebankDealOf, replayChargebankRun } from "../src/lib/duel/chargebank";
import { chargebankTimeline } from "../src/lib/duel/chargebankTimeline";
import { CHARGEBANK2_DEALS, generateChargebank2 } from "../src/lib/duel/chargebank2Deal.server";
import { LEVELS, type Level } from "../src/lib/levels/levels";
import { ALL_LEVELS } from "./arcade-skill-bands/human";
import { ev, hashSeed } from "./chargebank-lib";
import { bot2Run, largestDeposit, phoneRun2, readsButMisses, steadyRun, STRATEGIES } from "./chargebank2-lib";
import { rev1Failures } from "./joulz-rev1-lib";

console.error = () => {};
console.warn = () => {};
let checks = 0;
const failures: string[] = [];
function ok(cond: boolean, label: string): void {
  checks++;
  if (!cond) failures.push(label);
}

/* 1. bankRev 1, as it was. */
{
  const { runs, failures: bad } = rev1Failures("chargebank", (run) => replayChargebankRun(run.seed, run.raw, run.level));
  ok(runs === 16, `bankRev 1: 16 frozen runs (got ${runs})`);
  for (const b of bad) failures.push(b);
  ok(bad.length === 0, "bankRev 1: every frozen run replays to the same score, parts and final state");
}

/* 2. The source, and the step. */
{
  for (const file of ["chargebank2.ts", "chargebankLevels.ts"]) {
    const src = readFileSync(new URL(`../src/lib/arcade/${file}`, import.meta.url), "utf8").replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, "");
    for (const bad of ["Math.random", "Math.sin", "Math.cos", "Math.sqrt", "Math.pow", "Math.exp", "Math.log", "Date", "performance", "toLocaleString", "toFixed"]) {
      ok(!src.includes(bad), `source (${file}): no ${bad}`);
    }
    ok(!/\d\.\d/.test(src.replace(/"[^"]*"|`[^`]*`/g, "")), `source (${file}): no decimal literals`);
  }
  const log = steadyRun(4242, "normal").events;
  const at = new Map(log.map((e) => [e.t, e]));
  const run = () => {
    let s = cb2Init(4242);
    const sums = [];
    let pure = true;
    while (!s.ended) {
      const before = s.tick % 37 === 0 ? JSON.stringify(s) : null;
      const next = cb2Step(s, at.get(s.tick + 1) ?? null);
      if (next === s || (before !== null && JSON.stringify(s) !== before)) pure = false;
      s = next;
      sums.push(cb2Checkpoint(s).checksum);
    }
    return { sums: sums.join(), pure };
  };
  const a = run();
  ok(a.sums === run().sums, "determinism: the same seed and log give the same checksums every tick");
  ok(a.pure, "purity: the step returns a new state and never changes its input");
}

/* 3. The deal. */
{
  let formed = true;
  let opening = true;
  let buzzer = true;
  let clear = true;
  let spaced = true;
  let alike = 0;
  let total = 0;
  for (let n = 0; n < 200; n++) {
    for (const level of LEVELS) {
      const lv = CB2_LEVELS[level];
      const { cycles, pulses } = cb2Deal(hashSeed(n), level);
      total++;
      let from = 0;
      for (const c of cycles) {
        const [l1, l2, l3] = c.lights as [number, number, number];
        const window = c.end - l3;
        if (c.start !== from || c.lights.length !== CB_LIGHTS || l2 - l1 !== l3 - l2 || l1 - from < lv.calmLeastLast) formed = false;
        if (window > lv.window0 || window < lv.window1) formed = false;
        from = c.surge ? c.end + CB_SURGE_TICKS : c.end;
      }
      const open = cycles.filter((c) => c.end <= CB2_TUNE.openEnd);
      if (open.length !== lv.openWarnings || open.filter((c) => c.surge).length !== 1) opening = false;
      const last = cycles[cycles.length - 1]!;
      if (!last.surge || last.end !== CB_RUN_TICKS || cycles.filter((c) => c.lights[0]! >= CB2_TUNE.middleEnd).length !== lv.lastWarnings) buzzer = false;
      let row = 1;
      for (let i = 1; i < cycles.length; i++) {
        row = cycles[i]!.surge === cycles[i - 1]!.surge ? row + 1 : 1;
        if (row > CB2_TUNE.alikeMost) {
          alike++;
          break;
        }
      }
      for (let i = 0; i < pulses.length; i++) {
        const p = pulses[i]!;
        if (p.hit <= p.from || p.hit >= CB_RUN_TICKS || cycles.some((c) => c.surge && p.hit >= c.end && p.hit < c.end + CB_SURGE_TICKS)) clear = false;
        if (i > 0 && p.hit - pulses[i - 1]!.hit <= 2 * lv.nearTicks - 1) spaced = false;
      }
    }
  }
  ok(formed, "deal: every warning runs three evenly spaced lights and the level's window, real or false, with a calm before it");
  ok(opening, "deal: the first 15 seconds hold one real surge and one false alarm");
  ok(buzzer, "deal: the last 15 seconds hold the level's warnings, the last of them real and hitting on the buzzer's tick");
  ok(alike === 0 && total === 800, `deal: never more than two warnings alike in a row (${alike} of ${total} deals)`);
  ok(clear, "deal: no pulse meets the mark in a surge's pause or after the buzzer");
  ok(spaced, "deal: two pulses' scoring windows never overlap");
  for (const level of LEVELS) {
    const seed = CHARGEBANK2_DEALS[level][3]!;
    const view = (events: readonly ArcadeInputEvent[]) => {
      const at = new Map(events.map((e) => [e.t, e]));
      let s = cb2Init(seed, level);
      const out: string[] = [];
      while (!s.ended) {
        s = cb2Step(s, at.get(s.tick + 1) ?? null);
        const p = cbPhase(s.cycles, s.ci, s.tick);
        out.push(`${s.ci}${p.lit}${p.surge}${p.clutch}${s.pi}${s.surges}${s.target}`);
      }
      return out.join();
    };
    const idle = view([]);
    ok(idle === view(steadyRun(seed, level).events) && idle === view(bot2Run(seed, level, "weak").events), `deal (${level}): a good player, a weak one and an idle one meet the same pulses, warnings and target`);
  }
  ok(LEVELS.every((l) => CHARGEBANK2_DEALS[l].every((s) => cb2LongestHold(cb2Deal(s, l).cycles) >= CB2_TUNE.longHold)), "deal: every dealt seed has a hold long enough for ×6");
}

/* 4. The rules. */
const seed = CHARGEBANK2_DEALS.normal[0]!;
const lv = CB2_LEVELS.normal;
function stepTo(s0: Cb2State, t: number, input?: (tick: number, s: Cb2State) => ArcadeInputEvent | null): Cb2State {
  let s = s0;
  while (s.tick < t && !s.ended) s = cb2Step(s, input ? input(s.tick + 1, s) : null);
  return s;
}
const beat = (tick: number, s: Cb2State) => (s.pulses.some((p) => p.hit === tick) ? ev(tick, CB_INPUT_CHARGE) : null);
{
  const s0 = cb2Init(seed);
  const hit = s0.pulses[0]!.hit;
  const press = (t: number) => cb2Step(stepTo(s0, t - 1), ev(t, CB_INPUT_CHARGE));
  const { gainOn, gainNear } = CB2_TUNE;
  ok(gainNear > 0 && gainNear < gainOn, "rules: slightly early or late earns less than on the mark");
  ok([-lv.onTicks, 0, lv.onTicks].every((d) => press(hit + d).charge === gainOn - lv.leak && press(hit + d).on === 1), "rules: a press on the mark earns the full pulse, either side of it alike");
  ok([-lv.nearTicks, -lv.onTicks - 1, lv.onTicks + 1, lv.nearTicks].every((d) => press(hit + d).charge === gainNear - lv.leak && press(hit + d).near === 1), "rules: a slightly early or late press earns the smaller pulse");
  const early = press(hit - lv.nearTicks - 1);
  ok(early.charge === 0 && early.missed === 1, "rules: a press too far from the mark earns nothing");
  const again = cb2Step(stepTo(early, hit - 1), ev(hit, CB_INPUT_CHARGE));
  ok(again.charge === 0 && again.on === 0 && again.deadTaps === 1, "rules: only the first press of a pulse counts, so a second one on the mark cannot mend a miss");
  const next = cb2Step(stepTo(early, s0.pulses[1]!.hit - 1), ev(s0.pulses[1]!.hit, CB_INPUT_CHARGE));
  ok(next.charge === gainOn - lv.leak, "rules: the next pulse is open again");
  ok(press(hit).lastGain === gainOn && press(hit).lastPressTick === hit, "rules: what the press earned is there to show at once");
  // Banks, the lock and a clutch.
  const real = s0.cycles.find((c) => c.surge)!;
  const fake = s0.cycles.find((c) => !c.surge)!;
  const calm = stepTo(s0, s0.cycles[0]!.lights[0]! - 10, beat);
  const plain = cb2Step(calm, ev(calm.tick + 1, CB_INPUT_BANK));
  ok(calm.charge > 0 && plain.banked === cbValue(calm.charge, calm.held, CB2_TUNE.multTicks) && plain.clutches === 0 && plain.charge === 0 && plain.held === 0, "rules: a bank secures the value shown and resets the meter and the multiplier");
  ok(plain.sealUntil === plain.tick + CB_SEAL_TICKS && CB_SEAL_TICKS === 30, "rules: a deposit locks CHARGE for half a second");
  const lockedPulse = plain.pulses.find((p) => p.hit > plain.tick && p.hit < plain.sealUntil);
  ok(!lockedPulse || cb2Step(stepTo(plain, lockedPulse.hit - 1), ev(lockedPulse.hit, CB_INPUT_CHARGE)).charge === 0, "rules: a press on the locked pad does nothing");
  const empty = cb2Step(stepTo(plain, plain.tick + 3), ev(plain.tick + 4, CB_INPUT_BANK));
  ok(empty.deposits === 1 && empty.banked === plain.banked && empty.sealUntil === plain.sealUntil, "rules: a bank with nothing held has no effect");
  const third = real.lights[CB_LIGHTS - 1]!;
  const bankAt = (t: number) => {
    const s = stepTo(s0, t - 1, beat);
    return { before: s, after: cb2Step(s, ev(t, CB_INPUT_BANK)) };
  };
  const b2 = bankAt(third - 1);
  ok(b2.after.clutches === b2.before.clutches && b2.after.lastBankValue === cbValue(b2.before.charge, b2.before.held, CB2_TUNE.multTicks), "rules: a bank before the third light pays its ordinary value");
  for (const t of [third, real.end - 1]) {
    const b = bankAt(t);
    ok(b.after.clutches === b.before.clutches + 1 && b.after.lastBankValue === Math.floor((cbValue(b.before.charge, b.before.held, CB2_TUNE.multTicks) * 5) / 4), `rules: a bank ${t === third ? "on the third light" : "on the tick before the surge"} is a clutch bank, 25 % extra`);
  }
  const late = bankAt(real.end);
  ok(late.after.deposits === late.before.deposits && late.after.wipes === late.before.wipes + 1 && late.after.banked === late.before.banked && late.after.charge === 0 && late.after.held === 0, "rules: a bank on the impact tick is too late: the surge wipes what is held, and only that");
  const paused = cb2Step(stepTo(late.after, real.end + 4), ev(real.end + 5, CB_INPUT_CHARGE));
  ok(paused.charge === 0 && paused.deadTaps === late.after.deadTaps + 1, "rules: CHARGE is dead through the surge's brief pause");
  // A false alarm: the meter and multiplier carry through; a bank after its third light is ordinary.
  const fakeThird = fake.lights[CB_LIGHTS - 1]!;
  const held = stepTo(s0, fake.end - 1, beat);
  const through = stepTo(held, fake.end + 1, beat);
  ok(held.charge > 0 && through.charge >= held.charge - 2 * lv.leak && through.held === held.held + 2 && through.wipes === held.wipes && through.surges === held.surges, "rules: a false alarm leaves the meter and the multiplier alone");
  const fb = bankAt(fakeThird + 2);
  ok(fb.after.clutches === fb.before.clutches && fb.after.lastBankValue === cbValue(fb.before.charge, fb.before.held, CB2_TUNE.multTicks), "rules: a bank after a false alarm's third light is an ordinary deposit, no bonus");
  // The leak alone.
  const idle = stepTo(calm, calm.tick + 60);
  ok(calm.charge - idle.charge === 60 * lv.leak && idle.charge > calm.charge / 2 && idle.held > calm.held, "rules: the leak is gentle: a second without tapping keeps most of the charge and the multiplier");
  ok(stepTo(s0, 3300, beat).charge <= CB_CMAX, "rules: the meter stops at full");
  // The buzzer.
  const noBank = stepTo(s0, CB_RUN_TICKS, beat);
  ok(noBank.ended === 1 && noBank.lostEnd > 0 && noBank.banked === 0 && noBank.charge === 0, "rules: anything held at the buzzer is lost");
  const lastTick = stepTo(s0, CB_RUN_TICKS, (t, s) => (t === CB_RUN_TICKS - 1 ? ev(t, CB_INPUT_BANK) : beat(t, s)));
  const onBuzzer = stepTo(s0, CB_RUN_TICKS, (t, s) => (t === CB_RUN_TICKS ? ev(t, CB_INPUT_BANK) : beat(t, s)));
  ok(lastTick.deposits === 1 && lastTick.lastBankClutch === 1 && lastTick.lostEnd === 0, "rules: the last tick before the buzzer still takes a clutch bank");
  ok(onBuzzer.deposits === 0 && onBuzzer.lostEnd > 0, "rules: a bank on the buzzer's own tick is too late");
  const early1 = stepTo(s0, CB_RUN_TICKS, (t, s) => (t === s0.cycles[0]!.lights[0]! - 9 ? ev(t, CB_INPUT_BANK) : beat(t, s)));
  ok(early1.banked === plain.banked && early1.lostEnd > 0, "rules: losing the final hold costs nothing already secured");
  // One event a tick.
  ok(cb2Press(true, true, 500) === CB_INPUT_BANK && cb2Press(true, true, 0) === CB_INPUT_CHARGE && cb2Press(false, true, 500) === CB_INPUT_CHARGE && cb2Press(true, false, 0) === CB_INPUT_BANK && cb2Press(false, false, 9) === null,
    "rules: a bank with something to bank goes before a charge on the same tick");
  // Both warnings show the same window.
  const p1 = cbPhase(s0.cycles, s0.cycles.indexOf(real), third);
  const p2 = cbPhase(s0.cycles, s0.cycles.indexOf(fake), fakeThird);
  ok(p1.lit === CB_LIGHTS && p2.lit === CB_LIGHTS && p1.clutch && !p2.clutch, "rules: both kinds reach the third light; only a real surge's window pays the bonus");
}

/* 5. The score. */
{
  const game = chargebankGameOf("normal", BANK_REV_PULSE);
  const s = { ...cb2Init(seed), acted: 1, ended: 1, deposits: 1 };
  ok(game.score({ ...s, banked: s.target } as CbState) === 200 && game.score({ ...s, banked: s.target - 1 } as CbState) === 199 && game.score({ ...s, banked: Math.floor(s.target / 2) } as CbState) <= 100, "score: a straight line to 200 at the deal's own target, rounded down");
  ok(phoneRun2(seed, "normal", STRATEGIES.neverBanks!(seed, "normal")).result.score === 0, "score: no points without a deposit");
  const targets = CHARGEBANK2_DEALS.normal.map((x) => cb2Deal(x, "normal").target).sort((a, b) => a - b);
  ok(Math.abs(targets[150]! - CB2_TARGET_TYPICAL) <= CB2_TARGET_TYPICAL / 20, `score: the help's Normal figure is the deals' middle target (${targets[150]})`);
}

/* 6. The strategies. */
{
  const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
  for (const level of LEVELS) {
    const seeds = CHARGEBANK2_DEALS[level].slice(0, 24);
    const banked = (k: string) => seeds.map((x) => phoneRun2(x, level, STRATEGIES[k]!(x, level)).result.banked);
    const reads = banked("reads");
    for (const k of ["everyThird", "everyFirst", "atTop", "bankSpam", "chargeSpam"]) {
      const other = banked(k);
      ok(other.every((v, i) => v < reads[i]!) && mean(other) * 3 < mean(reads) * 2, `strategy (${level}): reading the warnings beats ${k} on every seed, by at least half again on average (${Math.round(mean(reads))} against ${Math.round(mean(other))})`);
    }
    const lost = seeds.map((x) => phoneRun2(x, level, readsButMisses(x, level, largestDeposit(x, level))).result.score);
    ok(mean(lost) >= 150, `strategy (${level}): losing even the largest deposit leaves a route back (${Math.round(mean(lost))} points on average)`);
  }
}

/* 7. Every deal. */
{
  ok(BANK_REV_DEALT === BANK_REV_CATCH && BANK_REV_BEAT === 3, "deal: new rounds are dealt on bankRev 4, after bankRev 3");
  for (const level of LEVELS) {
    const list = CHARGEBANK2_DEALS[level];
    ok(list.length === 300 && new Set(list).size === list.length, `deal (${level}): 300 distinct seeds`);
    const bad = list.filter((x) => {
      const r = steadyRun(x, level).result;
      return r.flagged || r.score !== 200;
    });
    ok(bad.length === 0, `deal (${level}): all 300 proved at 200 by the steady player through the server replay (${bad.length} short)`);
    const p = generateChargebank2(12_345, level);
    ok(p.bankRev === 2 && list.includes(p.seed) && (level === "normal" ? !("level" in p) : p.level === level) && JSON.stringify(chargebankDealOf(p)) === JSON.stringify(p), `deal (${level}): the stored puzzle, and the stage reads it`);
  }
  ok(chargebankDealOf({ type: "chargebank", seed: 5, bankRev: 1 })?.bankRev === 1 && chargebankDealOf({ type: "chargebank", seed: 5, bankRev: 5 }) === null, "deal: bankRev 1 rounds still open, an unknown stamp does not");
  let same = false;
  try {
    execFileSync("bun", ["scripts/chargebank2-deal.ts", "--check"], { stdio: "pipe" });
    same = true;
  } catch {
    same = false;
  }
  ok(same, "deal: the file is what scripts/chargebank2-deal.ts builds, byte for byte");
}

/* 8. Bots and tampered logs. */
{
  let agree = true;
  for (const level of LEVELS) for (const x of [10_001, 10_002]) for (const skill of ALL_LEVELS) {
    const r = bot2Run(x, level, skill);
    if (r.result.flagged || r.result.score !== r.liveScore || r.result.desyncTick !== null) agree = false;
  }
  ok(agree, "replay: bot logs, encoded as the phone does, replay to the live score unflagged");
  const good = steadyRun(seed, "normal");
  const again = (raw: string, x = seed) => replayChargebankRun(x, raw, "normal", undefined, BANK_REV_PULSE);
  const lie = good.raw.replace(/^(\d+)\|200\|/, "$1|150|");
  ok(lie !== good.raw && again(lie).flagged && again(lie).score === 200, "replay: a wrong claimed score is flagged; the server keeps its own");
  ok(again(good.raw, seed + 1).flagged, "replay: another seed's run is flagged");
  let safe = true;
  for (const raw of ["", `${seed}|0|garbage|x|y`, `${seed}|1|5:1:0:0:0:0,3:1:0:0:0:0,99999:2:0:0:0:0|3600|`, `${seed}|1|10:9:0:0:0:0,20:1:7:7:7:7|3600|`]) {
    const r = again(raw);
    if (!r.flagged || r.score < 0 || r.score > 200) safe = false;
  }
  ok(safe, "replay: broken logs are repaired or flagged, never crash");
}

/* 9. The picture. */
{
  const { drawChargebankWorld } = await import("../src/lib/arcade/chargebank.renderer");
  /** A canvas that writes down every call and colour. */
  const record = (s: Cb2State): string[] => {
    const calls: string[] = [];
    const ctx = new Proxy({} as Record<string, unknown>, {
      get(target, key: string) {
        if (key in target) return target[key];
        if (key === "measureText") return (t: string) => ({ width: t.length * 8 });
        if (key === "getTransform") return () => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 });
        if (/Gradient$/.test(key)) return (...a: number[]) => ({ addColorStop: (p: number, c: string) => calls.push(`stop ${p} ${c}`), at: a });
        return (...a: unknown[]) => {
          calls.push(`${key} ${a.map((x) => (typeof x === "number" ? x.toFixed(2) : typeof x === "string" ? x : "")).join(" ")}`);
        };
      },
      set(target, key: string, value) {
        target[key] = value;
        calls.push(`${key}=${typeof value === "object" ? "" : String(value)}`);
        return true;
      },
    });
    drawChargebankWorld(ctx as unknown as CanvasRenderingContext2D, s);
    return calls;
  };
  const twin = (s: Cb2State, surge: boolean): Cb2State => ({ ...s, cycles: s.cycles.map((c, i) => (i === s.ci ? { ...c, surge } : c)) });
  let alike = true;
  let cued = true;
  for (const n of [0, 1, 2]) {
    for (const offset of [2, 12]) {
      const s = stepTo(cb2Init(seed), cb2Init(seed).cycles[0]!.lights[n]! + offset, beat);
      const a = record(twin(s, true));
      const b = record(twin(s, false));
      const diff = a.map((x, i) => (x === b[i] ? null : x)).filter((x): x is string => x !== null);
      if (a.length !== b.length || diff.some((x) => !/^(moveTo|lineTo|strokeStyle)/.test(x))) alike = false;
      if (diff.filter((x) => /^(moveTo|lineTo)/.test(x)).length < 12) cued = false;
      if ([...a, ...b].some((x) => /REAL SURGE|FALSE ALARM|BANK NOW/.test(x))) alike = false;
    }
  }
  ok(alike, "picture: a real and a false warning are drawn alike but for the chevrons, so the BANK button and the lamps give nothing away");
  ok(cued, "picture: the chevrons are there, pointing the other way, from the first light to the last");
  const easy0 = cb2Init(CHARGEBANK2_DEALS.easy[0]!, "easy");
  const e = stepTo(easy0, easy0.cycles[0]!.lights[0]! + 3, beat);
  ok(record(twin(e, true)).some((x) => x.includes("REAL SURGE")) && record(twin(e, false)).some((x) => x.includes("FALSE ALARM")), "picture: Easy names both warnings in words");
  const missed = record(cb2Step(cb2Init(seed), ev(1, CB_INPUT_CHARGE)));
  const hitAt = cb2Init(seed).pulses[0]!.hit;
  const met = record(cb2Step(stepTo(cb2Init(seed), hitAt - 1), ev(hitAt, CB_INPUT_CHARGE)));
  ok(missed.some((x) => x.includes("MISS")) && met.some((x) => x.includes(`+${CB2_TUNE.gainOn}`)), "picture: what a press earned shows at once");
}

/* 10. The reveal. */
{
  let fine = true;
  for (const level of LEVELS as readonly Level[]) {
    const x = CHARGEBANK2_DEALS[level][1]!;
    for (const run of [steadyRun(x, level), bot2Run(x, level, "weak")]) {
      const t = chargebankTimeline(x, run.raw, level, BANK_REV_PULSE);
      const r = run.result;
      if (t.rev !== 2 || t.banked !== r.banked || t.deposits.length !== r.deposits || t.wipes.length !== r.wipes || t.score !== r.score || t.bankFull !== (r.state as Cb2State).target || t.warnings.length !== r.state.cycles.length) fine = false;
    }
  }
  ok(fine, "reveal: the timeline matches the replay at every level, against the run's own target");
}

if (failures.length) {
  for (const f of failures) console.log(`  - ${f}`);
  console.log(`FAIL chargebank2-check: ${failures.length} of ${checks} checks failed`);
  process.exit(1);
}
console.log(`PASS chargebank2-check: ${checks} checks`);
