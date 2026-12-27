/**
 * The Reactor, reactorRev 2 (22 Dec 2026; docs/gameplay/games/reactor.md, docs/arcade-standard/reactor.md): Peak Demand.
 * reactor-check still proves reactorRev 1's deals and the layout both stamps share; reactor3-check proves the live stamp.
 *
 *  1. reactorRev 1 rounds replay and score exactly as before (runs frozen from the code before this change), and its
 *     arcade-standard entry still holds;
 *  2. the schedule: three ten-second periods, each announced five seconds before, the last from 50 s to the buzzer, the
 *     same for every seed and level;
 *  3. production, tick by tick: nothing out of band, ordinary in band, double only in a period with power in the gold stripe
 *     and every active system in its range; an alarm alone never stops it; putting a system right brings it back;
 *  4. alarms: one due while another is up waits and gets its full time; a wrong tap restarts it and loses the clean award;
 *     running out knocks the gauge;
 *  5. the backup: its sweep and window, and what a trip costs in a period;
 *  6. the last tick: it still produces, and heat at the top on it is a meltdown that keeps the points earned;
 *  7. dealt seeds proved at 200 through the server replay by a player with two thumbs, whose limits are measured here from
 *     the input log alone (a sample a level; every seed with CHECKS_FULL=1 or --full; --part=k/n for a share);
 *  8. no input, one input, a tampered log; what the player is told.
 *
 *   bun scripts/reactor2-check.ts [--full] [--part=1/4]
 */
import { readFileSync } from "node:fs";
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import {
  RC_CENTRE, RC_GEN, RC_HEAT, RC_INPUT_HOLD, RC_INPUT_TAP, RC_KEY_START, RC_LEVELS_V2, RC_POWER, RC_PRESS, RC_REV_PEAK, RC_RUN_TICKS, RC_STD_SPEC_V2, RC_TANK, RC_TUNE_V2, RC_TURB,
  rcAllSafe, rcBit, rcDeal, rcInit, rcPeak, rcStep, reactorScore, reactorStdParts, type RcState,
} from "../src/lib/arcade/reactor";
import { rcPeakWords, reactorArtGame } from "../src/lib/arcade/reactor.renderer";
import { generateReactor } from "../src/lib/duel/arcade.server";
import { replayReactorRun } from "../src/lib/duel/reactor";
import { setDealPin } from "../src/lib/duel/dealEra";
import { REACTOR_DEALS_V2 } from "../src/lib/duel/reactor2Deal.server";
import { GAME_LEVELS } from "../src/lib/levels/gameLevels";
import { LEVELS, type Level } from "../src/lib/levels/levels";
import { entryV1 } from "./arcade-standard/reactor";
import { rev1Failures } from "./joulz-rev1-lib";
import { ACTION_GAP, ALARM_READ, HIDDEN_GAP, proofOf, reactorRaw2, STEP_GAP } from "./reactor2-lib";

const FULL = process.env["CHECKS_FULL"] === "1" || process.argv.includes("--full");
const [PART, PARTS] = (process.argv.find((a) => a.startsWith("--part="))?.slice(7) ?? "1/1").split("/").map(Number) as [number, number];
let checks = 0;
const failures: string[] = [];
function ok(cond: boolean, label: string): void {
  checks++;
  if (!cond) failures.push(label);
}
const K = RC_TUNE_V2;
const ev = (t: number, k: number, a: number): ArcadeInputEvent => ({ t, k, a, b: 0, c: 0, d: 0 });

/* 1. reactorRev 1, as it was. */
{
  const { runs, failures: bad } = rev1Failures("reactor", (run) => replayReactorRun(run.seed, run.raw, 1, run.level));
  ok(runs >= 16, `reactorRev 1: at least 16 frozen runs (got ${runs})`);
  for (const b of bad) failures.push(b);
  ok(bad.length === 0, "reactorRev 1: every frozen run replays to the same score, parts and final state");
  const e = entryV1;
  ok(e.parts.reduce((a, p) => a + p.max, 0) === 200 && e.parts[0]!.key === "core" && e.rev === 1, "reactorRev 1's entry: parts sum to 200, the core first");
  for (const r of await e.perfect()) ok(r.score === 200 && e.parts.every((p) => r.parts![p.key] === p.max), `reactorRev 1's entry: ${r.label} scores 200, every part full`);
  for (const r of await e.played!()) ok(r.want === undefined ? r.score > 0 : r.score === r.want, `reactorRev 1's entry: ${r.label} scores as a played run`);
  for (const r of await e.idle!()) ok(r.score === 0, `reactorRev 1's entry: ${r.label} scores 0`);
  const { fullAt, at, parts } = e.core!;
  let line = true;
  for (let v = 0; v < fullAt; v += 7) if (parts(at(v))![0]!.points !== Math.floor((100 * v) / fullAt)) line = false;
  ok(line && parts(at(fullAt))![0]!.points === 100, "reactorRev 1's entry: Output is a straight line to its target");
  await e.extra!(ok);
}

/* 2. The schedule. */
{
  // The bet (26 Dec 2026) deals reactorRev 3 now: this check proves the deal before it, with its era pinned.
  ok(setDealPin("reactorPreBet", true) === false && RC_REV_PEAK === 2, "deal: with reactorPreBet pinned, new rounds are dealt on reactorRev 2");
  ok(K.peaks.length === 3 && K.peakTicks === 600 && K.peakWarn === 300, "schedule: three periods of ten seconds, each announced five seconds before");
  ok(K.peaks[2] === 3000 && K.peaks[2]! + K.peakTicks === RC_RUN_TICKS, "schedule: the last runs from 50 s to the buzzer, announced at 45 s");
  ok(K.peaks.every((p, i) => p - K.peakWarn >= (i ? K.peaks[i - 1]! + K.peakTicks : 0)), "schedule: no warning starts before the last period is over");
  let on = 0;
  let warn = 0;
  for (let tick = 0; tick <= RC_RUN_TICKS; tick++) {
    const p = rcPeak({ rev: 2, tick });
    if (p?.on) on++;
    else if (p) warn++;
  }
  ok(on === 1800 && warn === 900, `schedule: 30 s of Peak Demand and 15 s of warnings in a run (got ${on / 60} and ${warn / 60})`);
  ok(Array.from({ length: RC_RUN_TICKS + 1 }, (_, tick) => rcPeak({ rev: 1, tick })).every((p) => p === null), "schedule: a reactorRev 1 round has none");
}

/** A run at tick `t` − 1 with every system where it should be, no drift and nothing due; `over` changes it. */
function steady(level: Level, t: number, over: Partial<RcState> = {}): RcState {
  const s = rcInit(REACTOR_DEALS_V2[level][0]!, level, { drift: [], alarms: [], demand: [], trips: [], tries: 0 }, RC_REV_PEAK);
  const hi = RC_CENTRE[RC_POWER] + RC_LEVELS_V2[level].span / 2;
  const v = [...s.v];
  v[RC_POWER] = hi - K.od / 2;
  return { ...s, tick: t - 1, acted: 1, v, ...over };
}
const made = (s: RcState) => rcStep(s, null).out - s.out;
const withV = (s: RcState, gi: number, x: number): RcState => ({ ...s, v: s.v.map((q, i) => (i === gi ? x : q)) });

/* 3. Production. */
for (const level of LEVELS) {
  const { sys, span, window } = RC_LEVELS_V2[level];
  const at = (t: number) => made(steady(level, t));
  ok(rcAllSafe(rcStep(steady(level, 1000), null)), `${level}: the steady state has every system in range`);
  ok(at(300) === 1 && at(700) === 1, `${level}: the gold stripe pays the ordinary rate outside Peak Demand, its warning included`);
  ok(at(900) === 1 && at(901) === 2 && at(1500) === 2 && at(1501) === 1, `${level}: a period doubles exactly its own ten seconds`);
  ok(at(1920) === 1 && at(1921) === 2 && at(3000) === 1 && at(3001) === 2 && at(3600) === 2, `${level}: so do the other two, the last to the buzzer's own tick`);
  const mid = steady(level, 1000);
  const lo = RC_CENTRE[RC_POWER] - span / 2;
  const hi = RC_CENTRE[RC_POWER] + span / 2;
  ok(made(withV(mid, RC_POWER, hi - K.od - 100)) === 1, `${level}: in band under the stripe pays the ordinary rate`);
  ok(made(withV(mid, RC_POWER, lo - 200)) === 0 && made(withV(mid, RC_POWER, hi + 200)) === 0, `${level}: power out of its band makes nothing, above it or below`);
  const outs: [number, number][] = [
    [RC_HEAT, RC_CENTRE[RC_HEAT] + span / 2 + 100], [RC_HEAT, RC_CENTRE[RC_HEAT] - span / 2 - 100],
    [RC_PRESS, RC_CENTRE[RC_PRESS] + span / 2 + 100], [RC_PRESS, RC_CENTRE[RC_PRESS] - span / 2 - 100],
    [RC_TURB, mid.demand + window / 2 + 200], [RC_TURB, mid.demand - window / 2 - 100], [RC_TANK, K.low - 100],
  ];
  for (const [gi, x] of outs.filter(([g]) => g < sys)) {
    ok(made(withV(mid, gi, x)) === 1, `${level}: system ${gi} out of its range (${x}) puts output back to the ordinary rate`);
  }
  if (sys > RC_GEN) ok(made({ ...mid, gen: 0 }) === 1, `${level}: so does a backup that is down`);
  // Out for a second, then back: double again for the rest of the period.
  let s = withV(steady(level, 1000), RC_HEAT, RC_CENTRE[RC_HEAT] + span / 2 + 100);
  s = rcStep(s, null);
  const back = withV({ ...s, tick: 1100 }, RC_HEAT, RC_CENTRE[RC_HEAT]);
  ok(made(back) === 2 && back.out === 1, `${level}: put right, output doubles again, and what was made is kept`);
  const alarm = { at: 1, gauge: RC_HEAT, steps: Array.from({ length: RC_LEVELS_V2[level].steps }, (_, i) => i) };
  ok(made({ ...mid, deal: { ...mid.deal, alarms: [alarm] }, alarm: 0, nextAlarm: 1, left: 200, outcome: [0] }) === 2, `${level}: an alarm alone doesn't stop the double`);
}

/* 4. Alarms. */
{
  const steps = [0, 1, 2, 3, 4];
  const two: RcState = { ...steady("hard", 101), outcome: [0, 0] };
  two.deal = { ...two.deal, alarms: [{ at: 101, gauge: RC_HEAT, steps }, { at: 101, gauge: RC_PRESS, steps }] };
  let s = rcStep(two, null);
  ok(s.alarm === 0 && s.nextAlarm === 1, "alarms: two due on one tick, the first shows and the second waits");
  for (let i = 0; i < 100; i++) s = rcStep(s, null);
  for (const a of steps) s = rcStep(s, ev(s.tick + 1, RC_INPUT_TAP, a));
  ok(s.outcome.join() === "1,0" && s.alarm === 1 && s.left >= RC_LEVELS_V2.hard.alarmTicks - 1, "alarms: cleared in order it counts clean, and the next one starts with its full time");
  s = rcStep(s, ev(s.tick + 1, RC_INPUT_TAP, 0));
  s = rcStep(s, ev(s.tick + 1, RC_INPUT_TAP, 3));
  ok(s.done === 0 && s.clean === 0 && s.alarm === 1, "alarms: a wrong tap starts the sequence again");
  const before = s;
  for (const a of steps) s = rcStep(s, ev(s.tick + 1, RC_INPUT_TAP, a));
  ok(s.outcome.join() === "1,2" && s.alarm === -1, "alarms: finishing it still ends the emergency, without the clean award");
  ok(reactorStdParts({ ...s, deal: s.deal })!.find((p) => p.key === "emerg")!.points === Math.floor(25 / 7), "alarms: one clean alarm of Hard's seven is a seventh of 25");
  const last = { ...before, left: 1 };
  const missed = rcStep(last, null);
  ok(missed.outcome[1] === 3 && missed.v[RC_PRESS]! >= before.v[RC_PRESS]! + K.kick, "alarms: out of time, the gauge is knocked further");
  let done = { ...before };
  for (const a of steps.slice(0, 4)) done = rcStep(done, ev(done.tick + 1, RC_INPUT_TAP, a));
  ok(rcStep({ ...done, left: 1 }, ev(done.tick + 1, RC_INPUT_TAP, 4)).outcome[1] === 2, "alarms: the last step on the last tick is in time");
  for (const [level, n, len, secs] of [["easy", 3, 3, 8], ["normal", 5, 4, 7], ["hard", 7, 5, 6.5], ["expert", 9, 6, 6.5]] as const) {
    const d = rcDeal(REACTOR_DEALS_V2[level][1]!, level, RC_REV_PEAK);
    ok(d.alarms.length === n && d.alarms.every((a) => a.steps.length === len && new Set(a.steps).size === len) && RC_LEVELS_V2[level].alarmTicks === secs * 60, `alarms (${level}): ${n} alarms of ${len} steps in ${secs} s`);
    ok(d.demand.length === { easy: 0, normal: 3, hard: 4, expert: 5 }[level] && d.trips.length === (level === "expert" ? 2 : 0), `deal (${level}): the turbine's changes and the backup's trips`);
  }
}

/* 5. The backup. */
{
  ok(K.sweep === 96 && K.winHi - K.winLo + 1 === 13, "backup: a 1.6 s sweep with a window of 13 ticks");
  const letGo = (after: number) => {
    let s: RcState = { ...steady("expert", 1000), gen: 0 };
    s = rcStep(s, ev(s.tick + 1, RC_INPUT_HOLD, rcBit(RC_KEY_START)));
    while (s.sweep < after) s = rcStep(s, null);
    return rcStep(s, ev(s.tick + 1, RC_INPUT_HOLD, 0));
  };
  ok(letGo(K.winLo).gen === 1 && letGo(K.winHi).gen === 1, "backup: let go on either edge of the window, it runs again");
  ok(letGo(K.winLo - 1).gen === 0 && letGo(K.winHi + 1).gen === 0 && letGo(K.winHi + 1).sweep === 0, "backup: a tick outside it, another try is needed");
  const back = letGo(K.winLo + 6);
  ok(back.out - steady("expert", 1000).out > 0 && back.od === 1, "backup: down in Peak Demand output is ordinary, and it doubles again from the tick the backup runs");
}

/* 6. The last tick. */
{
  for (const level of LEVELS) {
    const s = rcStep(steady(level, RC_RUN_TICKS, { out: 4798 }), null);
    ok(s.ended === 1 && s.out === 4800 && reactorStdParts(s)![0]!.points === 100, `${level}: the buzzer's own tick still makes electricity, doubled`);
    const melt = rcStep(withV(steady(level, RC_RUN_TICKS, { out: 4798, inBand: [2880, 2880, 2880, 2880, 2880, 2880] }), RC_HEAT, 9_999), null);
    ok(melt.ended === 2 && melt.out === 4799 && reactorStdParts(melt)!.map((p) => p.points).join() === "99,60,0,0", `${level}: heat at the top on the last tick is a meltdown; the points earned stay and the 15 go`);
  }
}

/* 7. The deal, played with two thumbs. */
{
  const proofs = JSON.parse(readFileSync(new URL("./fixtures/reactor2-proofs.json", import.meta.url), "utf8")) as Record<Level, [number, number[]][]>;
  const bits = (m: number) => m.toString(2).replace(/0/g, "").length;
  for (const level of LEVELS) {
    const seeds = REACTOR_DEALS_V2[level];
    ok(seeds.length === 120 && new Set(seeds).size === 120 && proofs[level].map((p) => p[0]).join() === seeds.join(), `deal (${level}): 120 different seeds, each with its proof`);
    const picked = proofs[level].filter((_, i) => FULL || i % 6 === 0).filter((_, i) => i % PARTS === PART - 1);
    const short: number[] = [];
    let hands = true;
    let fastest = 999;
    let read = true;
    for (const [seed, pc] of picked) {
      const p = proofOf(seed, level, pc);
      if (p.result.flagged || p.result.score !== 200) short.push(seed);
      // The limits, from the log: never more than two fingers on the glass, a tap only with one of them free.
      let mask = 0;
      let last = -99;
      let s = rcInit(seed, level, undefined, RC_REV_PEAK);
      let shown = -1;
      let lastTap = -99;
      let i = 0;
      while (!s.ended) {
        const e = p.events[i]?.t === s.tick + 1 ? p.events[i++]! : null;
        if (e) {
          fastest = Math.min(fastest, e.t - last);
          last = e.t;
          if (e.k === RC_INPUT_HOLD) {
            // One thumb moves at a time.
            if (bits(e.a) > 2 || bits(e.a ^ mask) !== 1) hands = false;
            mask = e.a;
          } else {
            if (bits(mask) > 1) hands = false;
            if (e.t - shown < ALARM_READ || (s.done > 0 && e.t - lastTap < (RC_LEVELS_V2[level].hidden ? HIDDEN_GAP : STEP_GAP))) read = false;
            lastTap = e.t;
          }
        }
        const was = s.alarm;
        s = rcStep(s, e);
        if (s.alarm >= 0 && s.alarm !== was) shown = s.tick;
      }
    }
    ok(short.length === 0 && picked.length > 0, `deal (${level}): ${picked.length} seeds proved at 200 through the server replay (short: ${short.join(", ")})`);
    ok(hands, `deal (${level}): two thumbs at most, one moving at a time, and steps tapped only by a free one`);
    ok(fastest >= ACTION_GAP && read, `deal (${level}): actions at least ${ACTION_GAP} ticks apart (${fastest}), alarms read before they are answered`);
    const g = generateReactor(level);
    ok(g.reactorRev === 2 && seeds.includes(g.seed), `deal (${level}): rooms deal a proved seed on reactorRev 2`);
    const card = GAME_LEVELS.reactor?.levels[level as "easy"]?.settings as Record<string, number> | undefined;
    const r = RC_LEVELS_V2[level];
    if (card) ok(card["systems"] === r.sys && card["span"] === r.span && card["alarms"] === r.alarms && card["steps"] === r.steps && card["window"] === r.window && card["trips"] === r.trips && card["pull"] === r.pull, `levels (${level}): the card shows the sim's own figures`);
  }
}

/* 8. No input, one input, a tampered log; what the player is told. */
{
  const seed = REACTOR_DEALS_V2.normal[5]!;
  const run = (events: ArcadeInputEvent[]) => replayReactorRun(seed, reactorRaw2(seed, "normal", events), RC_REV_PEAK, "normal");
  ok(run([]).score === 0, "score: no input scores 0");
  ok(run([ev(3, RC_INPUT_HOLD, 1), ev(4, RC_INPUT_HOLD, 0)]).score >= 1, "score: a played run scores at least 1");
  const fresh = rcInit(seed, "normal", undefined, RC_REV_PEAK);
  ok(reactorScore({ ...fresh, acted: 1, ended: 2 }) === 1, "score: a played run that earned nothing scores 1");
  ok(RC_STD_SPEC_V2.parts.map((p) => p.max).join() === "100,60,25,15", "score: 100 + 60 + 25 + 15 = 200");
  const best = proofOf(seed, "normal", (JSON.parse(readFileSync(new URL("./fixtures/reactor2-proofs.json", import.meta.url), "utf8")) as Record<string, [number, number[]][]>)["normal"]![5]![1]);
  const lie = best.raw.replace("|200|", "|150|");
  const again = replayReactorRun(seed, lie, RC_REV_PEAK, "normal");
  ok(lie !== best.raw && again.flagged && again.score === 200, "replay: a wrong claimed score is flagged; the server keeps its own");

  const words = (s: RcState) => { const m = rcPeakWords(s); return m ? `${m.head} | ${m.note}` : ""; };
  const now = (level: Level, t: number) => ({ ...steady(level, t + 1), tick: t });
  ok(words(now("normal", 500)) === "" && words(now("normal", 601)) .startsWith("Peak Demand in 5 s |") && words(now("normal", 890)) .startsWith("Peak Demand in 1 s |"), "words: announced from five seconds before");
  ok(words(now("normal", 901)) === "Peak Demand 10 s | Output ×2", "words: doubling, with the seconds left");
  ok(words(withV(now("normal", 1000), RC_TURB, 1000)).endsWith("Turbine out of range") && words(withV(now("normal", 1000), RC_POWER, 6000)).endsWith("Power to the gold"), "words: what is stopping the double");
  ok(words({ ...now("expert", 1000), gen: 0, v: [...now("expert", 1000).v.slice(0, 5), 0] }).endsWith("Backup down"), "words: a backup that is down");
  const { createCanvas, Path2D } = await import("@napi-rs/canvas");
  Object.assign(globalThis, { Path2D });
  const drawn = (s: RcState) => {
    const seen: string[] = [];
    const ctx = createCanvas(375, 600).getContext("2d");
    const fill = ctx.fillText.bind(ctx);
    ctx.fillText = ((t: string, x: number, y: number) => {
      seen.push(t);
      fill(t, x, y);
    }) as typeof ctx.fillText;
    reactorArtGame.draw(ctx as unknown as CanvasRenderingContext2D, s, { width: 375, height: 600 });
    return seen;
  };
  ok(drawn(now("hard", 700)).some((t) => /^Peak in \d\.\d s$/.test(t)) && /(^| )Output \d+% ×2( |$)/.test(drawn(now("hard", 1000)).join(" ")), "picture: Peak in n.n s, then Output nn% ×2");
  ok(!drawn(now("hard", 300)).includes("×2") && !drawn(now("hard", 700)).includes("×2") && drawn(now("hard", 1000)).includes("×2"), "picture: ×2 shows only while output doubles");
  ok(drawn({ ...now("hard", 300), rev: 1 }).includes("×2"), "picture: a reactorRev 1 round keeps it throughout");
}

if (failures.length) {
  for (const f of failures.slice(0, 40)) console.log(`  - ${f}`);
  console.log(`FAIL reactor2-check: ${failures.length} of ${checks} checks failed`);
  process.exit(1);
}
console.log(`PASS reactor2-check: ${checks} checks${FULL ? " (every dealt seed)" : ""}`);
