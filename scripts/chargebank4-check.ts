/**
 * Charge & Bank, bankRev 4 (1 Jan 2027; docs/arcade-standard/chargebank.md): the beat and the catch. The older stamps have their
 * own checks (chargebank-check, chargebank2-check, chargebank4-legacy-check).
 *
 *  1. the sim's source (no randomness, clock or decimals) and its step (pure, repeatable);
 *  2. the deal: the same for everyone, surges at different times on every seed, never three alike, the last one real;
 *  3. the rules: a beat met, missed and left; the multiplier; the catch and its three ways of failing; a bank; the buzzer;
 *  4. a press that reaches the sim late is judged at the moment the finger landed;
 *  5. the score: one line to 200, nothing without a deposit;
 *  6. the levels: three made-up players over 40 deals each, in the bands Joe asked for on Normal; the catch a real gamble;
 *     nothing lazy pays;
 *  7. every dealt seed at every level replays to exactly 200 on the server's path from its stored winning log;
 *  8. logs from made-up players, and broken or tampered ones, through the server's replay;
 *  9. the phone's hand: on uneven frames the answer given with the tap is the one the server's replay comes to;
 * 10. rooms deal it, the stage reads it, and the reveal's minute matches the replay.
 *
 *   bun scripts/chargebank4-check.ts
 */
import { readFileSync } from "node:fs";
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import { CB_INPUT_BANK, CB_INPUT_CHARGE, CB_RUN_TICKS } from "../src/lib/arcade/chargebank";
import { BANK_REV_DEALT } from "../src/lib/arcade/chargebank2";
import {
  BANK_REV_CATCH, CB4_BACK_MOST, CB4_CAUGHT, CB4_EARLY, CB4_GOOD, CB4_IDLE, CB4_LEVELS, CB4_PERFECT, CB4_RUN_U, CB4_SLACK, CB4_TARGET_TYPICAL, CB4_TUNE, CB4_UNIT, CB4_WIPE_EARLY, CB4_WIPE_LATE, CB4_WIPE_NONE,
  cb4CatchU, cb4Checkpoint, cb4Deal, cb4DeadU, cb4Dial, cb4Init, cb4MultOf, cb4Press, cb4Running, cb4Schedule, cb4Settle, cb4Steady, cb4Step, cb4U, cb4Window, CHARGEBANK_STD_SPEC_V4, chargebank4Score, type Cb4State,
} from "../src/lib/arcade/chargebank4";
import { Cb4Hand } from "../src/lib/arcade/chargebank4Hand";
import { chargebankDealOf, replayChargebankRun } from "../src/lib/duel/chargebank";
import { CHARGEBANK4_DEALS } from "../src/lib/duel/chargebank4Deal.server";
import { chargebankTimeline } from "../src/lib/duel/chargebankTimeline";
import { generatePuzzle } from "../src/lib/duel/generate.server";
import { withSeededRandom } from "../src/lib/duel/random";
import { LEVELS, type Level } from "../src/lib/levels/levels";
import { CHARGEBANK4_WITNESS } from "./chargebank4-deal";
import { at, LAZY, mean, phoneRun4, playLazy, playThumb, STRENGTHS, STYLES, THUMBS, tuningSeeds, USUAL, type Strength } from "./chargebank4-lib";
import { readFeelWitness, unpackEvents } from "./feel-deal-lib";

console.error = () => {};
console.warn = () => {};
let checks = 0;
const failures: string[] = [];
function ok(cond: boolean, label: string): void {
  checks++;
  if (!cond) failures.push(label);
}
const SEED = CHARGEBANK4_DEALS.normal[0]!;

/* 1. The source, and the step. */
{
  for (const file of ["chargebank4.ts", "chargebankLevels.ts"]) {
    const src = readFileSync(new URL(`../src/lib/arcade/${file}`, import.meta.url), "utf8").replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, "");
    for (const bad of ["Math.random", "Math.sin", "Math.cos", "Math.sqrt", "Math.pow", "Math.exp", "Math.log", "Date", "performance", "toLocaleString", "toFixed"]) ok(!src.includes(bad), `source (${file}): no ${bad}`);
    ok(!/\d\.\d/.test(src.replace(/"[^"]*"|`[^`]*`/g, "")), `source (${file}): no decimal literals`);
  }
  const log = new Map(playThumb(SEED, "normal", THUMBS.good, USUAL.good).events.map((e) => [e.t, e]));
  const run = () => {
    let s = cb4Init(SEED);
    let pure = true;
    let whole = true;
    const sums: number[] = [];
    while (!s.ended) {
      const before = JSON.stringify(s);
      const next = cb4Step(s, log.get(s.tick + 1) ?? null);
      if (next === s || JSON.stringify(s) !== before) pure = false;
      s = next;
      for (const v of Object.values(s)) if (typeof v === "number" && !Number.isInteger(v)) whole = false;
      sums.push(cb4Checkpoint(s).checksum);
    }
    return { sums: sums.join(), pure, whole };
  };
  const a = run();
  ok(a.sums === run().sums, "determinism: the same seed and log give the same checksums every tick");
  ok(a.pure, "purity: the step returns a new state and never changes its input");
  ok(a.whole, "whole numbers: every figure in the state is an integer on every tick");
}

/* 2. The deal. */
{
  for (const level of LEVELS) {
    const lv = CB4_LEVELS[level];
    let formed = true;
    let alike = 0;
    const firsts = new Set<number>();
    const meets = new Set<string>();
    for (const seed of CHARGEBANK4_DEALS[level]) {
      const cycles = cb4Schedule(seed, lv);
      if (JSON.stringify(cycles) !== JSON.stringify(cb4Deal(seed, level).cycles)) formed = false;
      const reals = cycles.filter((c) => c.surge);
      if (cycles.length < lv.warnings[0] || cycles.length > lv.warnings[1] || reals.length < lv.real[0] || reals.length > lv.real[1]) formed = false;
      let from = 0;
      cycles.forEach((c, i) => {
        const gap = c.lights[1]! - c.lights[0]!;
        const run = c.end - c.lights[2]!;
        if (c.start !== from || c.lights[2]! - c.lights[1]! !== gap || gap < lv.gap[0] || gap > lv.gap[1]) formed = false;
        if (c.surge ? run < lv.run[0] || run > lv.run[1] : run !== 0) formed = false;
        if (i > 1 && c.surge === cycles[i - 1]!.surge && c.surge === cycles[i - 2]!.surge) alike++;
        from = c.end;
      });
      const last = cycles[cycles.length - 1]!;
      if (!last.surge || last.end < CB4_TUNE.lastMeet[0] || last.end > CB4_TUNE.lastMeet[1]) formed = false;
      firsts.add(reals[0]!.end);
      meets.add(reals.map((c) => c.end).join());
    }
    ok(formed, `deal (${level}): every warning runs three even lights, a real one its bolts; the counts are the level's and the last is real, near the buzzer`);
    ok(alike === 0, `deal (${level}): never three warnings alike in a row`);
    ok(meets.size === CHARGEBANK4_DEALS[level].length && firsts.size > 90, `deal (${level}): no two deals share their timing (${firsts.size} different first surges in ${CHARGEBANK4_DEALS[level].length})`);
  }
  const mid = at(CHARGEBANK4_DEALS.normal.map((x) => cb4Deal(x, "normal").target));
  ok(Math.abs(mid - CB4_TARGET_TYPICAL) <= CB4_TARGET_TYPICAL / 15, `deal: the help's Normal figure is about the deals' middle target (${mid})`);
}

/* 3. The rules. */
/** A run's state, moved on press by press on the sim's own rules. */
const from = (s: Cb4State, ...presses: [u: number, k: number][]): Cb4State => {
  const c = { ...s };
  for (const [u, k] of presses) cb4Press(c, k, u);
  return c;
};
const on = (s: Cb4State, off = 0): Cb4State => from(s, [s.beatU + off, CB_INPUT_CHARGE]);
{
  const start = from(cb4Init(SEED), [cb4U(500), CB_INPUT_CHARGE]);
  ok(start.say === CB4_PERFECT && start.beatU - cb4U(500) <= cb4U(CB4_LEVELS.normal.beat[0]) && start.beatU - cb4U(500) >= cb4U(CB4_LEVELS.normal.beat[0] - CB4_TUNE.glide), "rules: the first tap starts the beat, about a slow beat ahead");
  ok(cb4Dial(on(start)) - cb4Dial(start) === CB4_TUNE.gainPerfect && on(start).say === CB4_PERFECT, "rules: a tap on the beat charges");
  const edge = cb4Window(start);
  ok([-edge, edge].every((d) => on(start, d).say === CB4_GOOD && cb4Dial(on(start, d)) - cb4Dial(start) === CB4_TUNE.gainGood), "rules: a tap inside the window charges a little less");
  ok(CB4_TUNE.gainGood < CB4_TUNE.gainPerfect && cb4DeadU(start) < edge, "rules: perfect is the narrower window and the better pay");
  let s = start;
  const gaps: number[] = [];
  const mults: number[] = [cb4MultOf(s.notch)];
  for (let i = 0; i < 14 && s.beatU >= 0 && s.charge < 50_000; i++) {
    const was = s.beatU;
    s = on(s);
    mults.push(cb4MultOf(s.notch));
    if (s.beatU >= 0) gaps.push(s.beatU - was);
  }
  const top = mults.indexOf(CB4_TUNE.top);
  ok(top === CB4_TUNE.notches * (CB4_TUNE.top - 1) - 1 && mults.every((m, i) => i === 0 || m >= mults[i - 1]!), `rules: two good beats climb a step, to ×${CB4_TUNE.top}`);
  ok(gaps.every((g, i) => i === 0 || g <= gaps[i - 1]!) && gaps[gaps.length - 1]! < gaps[0]! * 0.7, "rules: the beat quickens with the multiplier, a little at a time");
  const high = s;
  const early = from(high, [high.beatU - cb4Window(high) - 20, CB_INPUT_CHARGE]);
  ok(early.say === CB4_EARLY && early.notch === high.notch - CB4_TUNE.notches && early.charge === high.charge, "rules: a tap off the beat costs one step and nothing off the dial");
  const left = { ...high };
  cb4Settle(left, high.beatU + high.leanU + cb4Window(high) + 2);
  ok(left.notch === high.notch - CB4_TUNE.notches && left.charge === high.charge && left.beatU > high.beatU, "rules: a beat left alone costs the same one step, and the beat goes on");
  const late = from(left, [left.atU + 20, CB_INPUT_CHARGE]);
  ok(late.notch === left.notch && late.charge === left.charge, "rules: a tap just after a beat that has gone is not charged for it twice");
  const banked = from(high, [high.atU + 10, CB_INPUT_BANK]);
  ok(banked.banked === cb4Dial(high) && banked.charge === 0 && banked.notch === 0 && banked.deposits === 1, "rules: a bank secures all of the dial, no part of it, and goes back to ×1");
  ok(from(banked, [banked.atU + 5, CB_INPUT_BANK]).deposits === 1, "rules: a bank with nothing on the dial does nothing");
  // The catch.
  const ci = cb4Init(SEED).cycles.findIndex((c) => c.surge);
  const c = cb4Init(SEED).cycles[ci]!;
  const meet = c.end * CB4_UNIT;
  let t = cb4Init(SEED);
  while (t.tick * CB4_UNIT < c.lights[2]! * CB4_UNIT + cb4U(CB4_TUNE.lastBeat)) {
    const e = cb4Steady(t);
    t = cb4Step(t, e?.k === CB_INPUT_BANK ? null : e);
  }
  ok(t.charge > 0 && cb4Running(t, t.tick * CB4_UNIT + 1) !== null && t.beatU < 0, "catch: after a real third light the beat holds its breath while the bolts run");
  const grabAt = (off: number) => from(t, [meet + t.leanU + off, CB_INPUT_CHARGE]);
  const most = cb4CatchU(t);
  const was = cb4Dial(t);
  ok([-most, 0, most].every((d) => grabAt(d).say === CB4_CAUGHT && cb4Dial(grabAt(d)) === Math.min(CB4_TUNE.most, was * 2) && grabAt(d).notch === t.notch), "catch: a press as the bolts meet doubles the dial and keeps the multiplier");
  const soon = grabAt(-most - 1);
  const slow = grabAt(most + 1);
  ok(soon.say === CB4_WIPE_EARLY && soon.charge === 0 && soon.notch === 0 && soon.banked === t.banked, "catch: a hair too soon loses the whole dial");
  ok(slow.say === CB4_WIPE_NONE && slow.charge === 0 && slow.notch === 0, "catch: a hair too late loses the whole dial");
  const none = { ...t };
  cb4Settle(none, meet + most + t.leanU + 2);
  ok(none.say === CB4_WIPE_NONE && none.charge === 0 && none.wipes === 1, "catch: so does no press at all");
  ok(CB4_WIPE_LATE !== CB4_WIPE_EARLY && from(t, [meet - cb4U(CB4_TUNE.reach) - 30, CB_INPUT_CHARGE]).say === CB4_IDLE, "catch: a stray tap as the beat stops, before the gate is live, costs nothing");
  const lateBank = from(t, [meet - 20, CB_INPUT_BANK]);
  ok(lateBank.banked === Math.trunc((was * (100 + CB4_TUNE.latePct)) / 100) && lateBank.clutches === 1 && lateBank.wipes === 0, "catch: a bank while the bolts run secures the dial and a twentieth more");
  const through = { ...lateBank };
  cb4Settle(through, meet + 200);
  ok(through.wipes === 0 && through.surges === 1, "catch: the surge then takes nothing from an empty dial");
  // A false alarm.
  const f = cb4Init(SEED).cycles.find((x) => !x.surge)!;
  let q = cb4Init(SEED);
  while (q.tick < f.end - 1) q = cb4Step(q, cb4Steady(q));
  const before = { charge: q.charge, notch: q.notch, wipes: q.wipes };
  while (q.tick < f.end + 2) q = cb4Step(q, null);
  ok(q.charge >= before.charge && q.notch >= before.notch && q.wipes === before.wipes, "rules: a false alarm takes nothing");
  // The buzzer.
  let z = cb4Init(SEED);
  while (!z.ended) {
    const e = cb4Steady(z);
    z = cb4Step(z, e?.k === CB_INPUT_BANK && z.tick > 3300 ? null : e);
  }
  ok(z.charge === 0 && z.tick === CB_RUN_TICKS, "rules: what is on the dial at the buzzer is lost");
}

/* 4. A press that reaches the sim late. */
{
  for (const level of LEVELS) {
    let same = true;
    const seed = CHARGEBANK4_DEALS[level][4]!;
    const run = playThumb(seed, level, THUMBS.good, USUAL.good).events;
    for (const wait of [0, 1, 2]) {
      const late: ArcadeInputEvent[] = [];
      // (As late as the two ticks, the press after it and the buzzer allow.)
      for (const e of [...run].reverse()) {
        const w = Math.min(wait, Math.trunc((CB4_BACK_MOST - e.a) / CB4_UNIT), (late[0]?.t ?? CB_RUN_TICKS + 1) - 1 - e.t);
        late.unshift({ ...e, t: e.t + w, a: e.a + w * CB4_UNIT });
      }
      const s = phoneRun4(seed, level, late).live;
      if (late.length !== run.length || s.banked !== phoneRun4(seed, level, run).live.banked || s.says !== phoneRun4(seed, level, run).live.says) same = false;
    }
    ok(same, `late (${level}): a whole run handed over one and two ticks late comes to the same`);
  }
  ok(CB4_SLACK === 2 * CB4_UNIT, "late: two ticks are allowed for a busy frame");
}

/* 5. The score. */
{
  ok(CHARGEBANK_STD_SPEC_V4.parts.reduce((t, p) => t + p.max, 0) === 200, "score: the parts sum to exactly 200");
  const s = { ...cb4Init(SEED), deposits: 1 };
  ok(chargebank4Score({ ...s, banked: s.target }) === 200 && chargebank4Score({ ...s, banked: s.target * 3 }) === 200 && chargebank4Score({ ...s, banked: s.target - 1 }) === 199, "score: a straight line to 200 at the deal's own target");
  ok(chargebank4Score(cb4Init(SEED)) === 0 && chargebank4Score({ ...s, banked: 1 }) === 1, "score: nothing without a deposit, something for any");
}

/* 6. The levels. */
{
  const seeds = tuningSeeds(40);
  const scores = (level: Level, who: Strength, style = USUAL[who], hits?: number) => seeds.map((x) => playThumb(x, level, THUMBS[who], style, hits === undefined ? {} : { hits }).score);
  const mids = Object.fromEntries(LEVELS.map((level) => [level, STRENGTHS.map((who) => at(scores(level, who)))])) as Record<Level, number[]>;
  const [b, g, m] = mids.normal as [number, number, number];
  ok(b >= 60 && b <= 100, `levels: on Normal a beginner lands between 60 and 100 (${b})`);
  ok(g >= 130 && g <= 165, `levels: a good player between 130 and 165 (${g})`);
  ok(m >= 185, `levels: a master between 185 and 200 (${m})`);
  for (const level of LEVELS) ok(mids[level][0]! + 25 <= mids[level][1]! && mids[level][1]! + 25 <= mids[level][2]!, `levels (${level}): the three are well apart (${mids[level].join(", ")})`);
  for (const i of [0, 1]) ok(mids.easy[i]! >= mids.normal[i]! && mids.normal[i]! >= mids.hard[i]! && mids.hard[i]! >= mids.expert[i]!, `levels: each is harder than the last for a ${STRENGTHS[i]} (${LEVELS.map((l) => mids[l][i]).join(", ")})`);
  for (const level of LEVELS) {
    const late = mean(scores(level, "good", STYLES["banks late"]!));
    const gamble = (hits: number) => mean(scores(level, "good", STYLES["catches, then banks"]!, hits));
    ok(gamble(0.65) > late, `catch (${level}): landing 65 in 100 beats the safe late bank (${gamble(0.65).toFixed(0)} against ${late.toFixed(0)})`);
    ok(gamble(0.5) < late, `catch (${level}): landing 50 in 100 does not (${gamble(0.5).toFixed(0)})`);
    for (const [name, next] of Object.entries(LAZY)) {
      const mid = at(seeds.map((x) => playLazy(x, level, next).score));
      ok(mid * 2 < mids[level][1]!, `lazy (${level}): ${name} comes to less than half of what a good player makes (${mid} against ${mids[level][1]})`);
    }
  }
}

/* 7. Every deal. */
{
  const witness = readFeelWitness(CHARGEBANK4_WITNESS);
  for (const level of LEVELS) {
    const list = CHARGEBANK4_DEALS[level];
    ok(list.length === 120 && new Set(list).size === 120, `deals (${level}): 120 different seeds`);
    ok(JSON.stringify(witness[level].map((w) => w.seed)) === JSON.stringify(list), `deals (${level}): a winning log is kept for each`);
    const short = witness[level].filter((w) => {
      const { result, score } = phoneRun4(w.seed, level, unpackEvents(w.log));
      return result.flagged || result.desyncTick !== null || result.score !== 200 || score !== 200;
    });
    ok(short.length === 0, `deals (${level}): all 120 replay to exactly 200 on the server's path (${short.length} short)`);
  }
}

/* 8. Other logs. */
{
  let agree = true;
  for (const level of LEVELS) for (const x of CHARGEBANK4_DEALS[level].slice(5, 8)) for (const who of STRENGTHS) {
    const { result, score } = phoneRun4(x, level, playThumb(x, level, THUMBS[who], USUAL[who]).events);
    if (result.flagged || result.score !== score || result.desyncTick !== null) agree = false;
  }
  ok(agree, "replay: made-up players' logs, encoded as the phone does, replay to the live score unflagged");
  const good = phoneRun4(SEED, "normal", playThumb(SEED, "normal", THUMBS.good, USUAL.good).events);
  const again = (raw: string, x = SEED) => replayChargebankRun(x, raw, "normal", undefined, BANK_REV_CATCH);
  const lie = good.raw.replace(/^(\d+)\|\d+\|/, "$1|199|");
  ok(lie !== good.raw && again(lie).flagged && again(lie).score === good.score, "replay: a wrong claimed score is flagged; the server keeps its own");
  ok(again(good.raw, SEED + 1).flagged, "replay: another seed's run is flagged");
  let safe = true;
  for (const raw of ["", `${SEED}|0|garbage|x|y`, `${SEED}|1|5:1:0:0:0:0,3:1:0:0:0:0,99999:2:0:0:0:0|3600|`, `${SEED}|1|10:9:0:0:0:0,20:1:900:7:7:7|3600|`, `${SEED}|1|10:1:-90:0:0:0|3600|`]) {
    const r = again(raw);
    if (!r.flagged || !Number.isInteger(r.score) || r.score < 0 || r.score > 200) safe = false;
  }
  ok(safe, "replay: broken logs are repaired or flagged, never crash");
}

/* 9. The phone's hand. */
{
  let told = 0;
  let wrong = 0;
  let agree = true;
  let lag = 0;
  for (const level of LEVELS) for (const x of CHARGEBANK4_DEALS[level].slice(0, 4)) {
    // A good player's taps in real time, on frames of 7 to 45 ms; the events reach the page just before the frame after them.
    const taps = playThumb(x, level, THUMBS.good, USUAL.good).events.map((e) => ({ ms: ((e.t * CB4_UNIT - e.a) * 1000) / (CB4_UNIT * 60), k: e.k }));
    const hand = new Cb4Hand();
    const events: ArcadeInputEvent[] = [];
    const answers = new Map<number, string>();
    const said = (s: Cb4State) => `${s.say}:${s.sayGain}:${s.sayErr}:${s.charge}:${s.notch}:${s.banked}`;
    let s = cb4Init(x, level);
    let now = 0;
    let rest = 0;
    let n = 0;
    let rng = x >>> 0;
    while (!s.ended) {
      rng = (Math.imul(rng, 1664525) + 1013904223) >>> 0;
      const frame = n % 40 === 39 ? 45 : 7 + (rng >>> 8) % 20;
      now += frame;
      hand.see(s);
      while (taps.length && taps[0]!.ms <= now) {
        const p = taps.shift()!;
        const peek = hand.press(p.k, p.ms);
        if (peek) answers.set(peek.says, said(peek));
      }
      rest += frame;
      const ticks = Math.floor(rest / (1000 / 60));
      rest -= (ticks * 1000) / 60;
      for (let i = 0; i < ticks && !s.ended; i++) {
        const e = hand.next(s, now - rest - ((ticks - 1 - i) * 1000) / 60);
        const ev = e ? { t: s.tick + 1, d: 0, ...e } : null;
        if (ev) events.push(ev);
        const was = s.says;
        s = cb4Step(s, ev);
        const want = answers.get(s.says);
        if (want !== undefined && s.says !== was && !s.ended) {
          told++;
          if (want !== said(s)) wrong++;
          answers.delete(s.says);
        }
      }
      if (!s.ended) lag = Math.max(lag, now - (s.tick * 1000) / 60);
      n++;
    }
    const { result, score } = phoneRun4(x, level, events);
    if (result.flagged || result.score !== score || score !== chargebank4Score(s)) agree = false;
  }
  ok(told > 500 && wrong === 0, `hand: every answer given with the tap is the one the run comes to (${told} taps, ${wrong} different)`);
  ok(agree, "hand: the log it writes replays on the server's path to the same score");
  ok(lag <= 17 + 1e-6, `hand: the run never falls behind the clock (${lag.toFixed(1)} ms at most)`);
  const idle = new Cb4Hand();
  ok(idle.press(CB_INPUT_CHARGE, 0) === null, "hand: a press with no run on is nothing");
  const over = { ...cb4Init(SEED), ended: 1 };
  idle.see(over);
  ok(idle.press(CB_INPUT_CHARGE, 0) === null && CB4_RUN_U === CB_RUN_TICKS * CB4_UNIT, "hand: nor is one after the buzzer");
}

/* 10. Rooms, the stage and the reveal. */
{
  ok(BANK_REV_DEALT === BANK_REV_CATCH, "rooms: new rounds are dealt on bankRev 4");
  for (const level of LEVELS) {
    const deal = (room: number) => withSeededRandom(room, () => generatePuzzle("chargebank", level === "normal" ? {} : { level })) as unknown as { seed: number; bankRev: number; level?: string };
    const p = deal(31);
    ok(p.bankRev === 4 && CHARGEBANK4_DEALS[level].includes(p.seed) && JSON.stringify(deal(31)) === JSON.stringify(p), `rooms (${level}): a proved seed on bankRev 4, the same for everyone`);
    const read = chargebankDealOf(p as never);
    ok(read?.seed === p.seed && read.bankRev === 4, `rooms (${level}): the stage reads the stored puzzle`);
    let fine = true;
    for (const who of STRENGTHS) {
      const x = CHARGEBANK4_DEALS[level][9]!;
      const run = phoneRun4(x, level, playThumb(x, level, THUMBS[who], USUAL[who]).events);
      const v = chargebankTimeline(x, run.raw, level, BANK_REV_CATCH);
      if (v.rev !== 4 || v.banked !== run.live.banked || v.deposits.length !== run.live.deposits || v.wipes.length !== run.live.wipes || v.catches?.length !== run.live.catches || v.tries !== run.live.tries || v.score !== run.score || v.bankFull !== run.live.target) fine = false;
    }
    ok(fine, `reveal (${level}): the minute it draws matches the replay`);
  }
}

if (failures.length) {
  for (const f of failures) console.log(`  - ${f}`);
  console.log(`FAIL chargebank4-check: ${failures.length} of ${checks} checks failed`);
  process.exit(1);
}
console.log(`PASS chargebank4-check: ${checks} checks`);
