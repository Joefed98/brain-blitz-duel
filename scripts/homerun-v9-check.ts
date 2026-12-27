/**
 * Home Run homerunRev 9 (23 Dec 2026, Joe: the swipe is the swing; docs/gameplay/games/homerun.md,
 * docs/arcade-standard/homerun.md "homerunRev 9"):
 *
 *  1. every dealt seed at every level reaches exactly 200 through the server's replay with smooth swipes alone and with
 *     full swipes alone, inside the 117 s clock, no swing sooner than 0.4 s after the release;
 *  2. a smooth swipe is homerunRev 8's Contact and a full one its Power, result for result; between them a faster swipe
 *     never has a wider window or a shorter perfect hit;
 *  3. the bat starts on the swipe's own tick and meets the plate 6 ticks later; the direction and speed are read once,
 *     before it gets there; a swipe before the pitch is no swing; a pitch left alone logs nothing;
 *  4. the phone's reading of a finger (homerunSwipe.ts): a rest or a slow drift is no swing, the speed and the direction
 *     come out right at 60 and 120 touches a second, whatever the wait before the flick;
 *  5. strikes, walks and an untouched run as before; the replay and tampering; the grader stores 200;
 *  6. with the pin `arcadePreB` (rooms deal homerunRev 10 since 26 Dec 2026), homerunRev 9 is dealt with its words; the pin `homerunPreSwipe` deals homerunRev 8 with its own; no intro demo
 *     plays until one is recorded on homerunRev 9; the stage has no stroke buttons on homerunRev 9.
 *
 *   bun scripts/homerun-v9-check.ts
 */
import { readFileSync } from "node:fs";
import { homerunGameFor, HOMERUN_REV_8, HOMERUN_REV_9 } from "../src/lib/arcade/homerun";
import {
  homerunInningsPlan, hr5Contact, hr9Strength, hrPlayLevel, HR5_BALL, HR5_HOMER, HR5_MODE_CONTACT, HR5_MODE_POWER, HR5_RUN_TICKS, HR5_STRIKE_CALLED, HR5_SWING_EARLY, HR5_WHIFF,
  HR9_INPUT_START, HR9_INPUT_SWING, HR9_TRIAL, HR_LEVELS, HR_LEVEL_SETTINGS,
} from "../src/lib/arcade/homerunInnings";
import { hrSwipeAim, hrSwipeDown, hrSwipeMove, hrSwipeSpeed } from "../src/lib/arcade/homerunSwipe";
import { setDealPin } from "../src/lib/duel/dealEra";
import { gradeAnswer } from "../src/lib/duel/generate.server";
import { decodeHomerunRun, encodeHomerunRun, replayHomerunRun } from "../src/lib/duel/homerun";
import { HOMERUN_DEAL_V8 } from "../src/lib/duel/homerunDealV8.server";
import { PUZZLE_INSTRUCTIONS } from "../src/lib/duel/instructions";
import { generateHomerun } from "../src/lib/duel/sports.server";
import { sportsDemoPlays } from "../src/lib/duel/sportsDemoRules";
import { HR_STYLES, HUMAN_REACT } from "./homerun-v8-oracle";
import { oracleRunV9, playLogV9, rawV9, storedScoreV9, swipeEvents } from "./homerun-v9-oracle";

let checks = 0;
const failures: string[] = [];
function check(ok: boolean, label: string) {
  checks++;
  if (!ok) {
    failures.push(label);
    if (failures.length <= 20) console.log(`  ✗ ${label}`);
  }
}

// 1. The proved deal, in both styles.
for (const level of HR_LEVELS) for (const style of HR_STYLES) {
  let at200 = 0, latest = 0, late = 0, homers = 0, most = 0;
  for (const seed of HOMERUN_DEAL_V8[level]) {
    const { events, state } = oracleRunV9(seed, level, style);
    if (storedScoreV9(seed, events, level) === 200) at200++;
    const inn = state.inn!;
    latest = Math.max(latest, inn.endAt);
    most = Math.max(most, events.length);
    if (inn.outs >= 3 || inn.hits.some((h) => h.st >= 0 && h.st - h.rel < HUMAN_REACT)) late++;
    homers += inn.hits.filter((h) => h.out === HR5_HOMER).length;
  }
  const n = HOMERUN_DEAL_V8[level].length;
  const swipe = style === "power" ? "full" : "smooth";
  check(at200 === n && n >= 100, `${level}, ${swipe} swipes: every dealt seed at 200 through the server replay (${at200} of ${n})`);
  check(latest < HR5_RUN_TICKS && late === 0, `${level}, ${swipe} swipes: inside the clock and three outs, no swing within ${HUMAN_REACT} ticks of a release (${late} off)`);
  check(style === "power" || homers === 0, `${level}: smooth swipes alone need no home run`);
  console.log(`  - ${level}, ${swipe} swipes: ${at200} of ${n} dealt seeds at 200, the slowest done by ${(latest / 60).toFixed(0)} s of 117, at most ${most} inputs`);
}

// 2. The strength.
{
  let same = 0, off = 0, wider = 0, shorter = 0;
  for (const level of HR_LEVELS) {
    const eight = hrPlayLevel(level, HOMERUN_REV_8), nine = hrPlayLevel(level, HOMERUN_REV_9);
    const { v9: _nine, ...rules } = HR_LEVEL_SETTINGS[nine];
    check(JSON.stringify(rules) === JSON.stringify(HR_LEVEL_SETTINGS[eight]), `${level}: homerunRev 8's pitches, fielders and windows`);
    for (const seed of HOMERUN_DEAL_V8[level].slice(0, 6)) {
      const a = homerunInningsPlan(seed, eight), b = homerunInningsPlan(seed, nine);
      check(JSON.stringify(a) === JSON.stringify(b), `${level} seed ${seed}: the same pitches and shifts`);
      for (let i = 0; i < 12; i++) for (let dt = -10; dt <= 10; dt++) for (const aim of [-520, -300, -120, 0, 90, 260, 430]) {
        const st = 1000 + a.pitches[i]!.flight - 6 + dt;
        for (const [mode, sp] of [[HR5_MODE_CONTACT, 0], [HR5_MODE_POWER, 1000]] as const) {
          const old = hr5Contact(a, eight, i, 1000, st, aim, mode, i);
          const { sp: _sp, ...now } = hr5Contact(b, nine, i, 1000, st, aim, HR5_MODE_CONTACT, i, sp);
          if (JSON.stringify(old) === JSON.stringify(now)) same++;
          else off++;
        }
        let missed = false, feet = 0;
        for (let sp = 0; sp <= 1000; sp += 125) {
          const h = hr5Contact(b, nine, i, 1000, st, aim, 0, i, sp);
          if (missed && h.out !== HR5_WHIFF) wider++;
          missed ||= h.out === HR5_WHIFF;
          if (dt === 0 && h.feet && a.pitches[i]!.zone) {
            if (h.feet < feet) shorter++;
            feet = h.feet;
          }
        }
      }
    }
  }
  check(off === 0, `strength: a smooth swipe is Contact and a full one Power, result for result (${same} the same, ${off} not)`);
  check(wider === 0 && shorter === 0, `strength: a faster swipe never has a wider window (${wider}) or a shorter perfect hit (${shorter})`);
  check(hr9Strength(0) === 0 && hr9Strength(HR9_TRIAL.smooth) === 0 && hr9Strength(HR9_TRIAL.full) === 1000 && hr9Strength(6000) === 1000 && hr9Strength((HR9_TRIAL.smooth + HR9_TRIAL.full) / 2) === 500, "strength: straight from the smooth speed to the full one");
}

// 3. The input, tick by tick.
{
  const level = "normal", seed = HOMERUN_DEAL_V8.normal[0]!;
  const game = homerunGameFor(HOMERUN_REV_9, level);
  const first = homerunInningsPlan(seed, hrPlayLevel(level, HOMERUN_REV_9)).pitches[0]!;
  const rel = game.init(seed).inn!.release, meet = rel + first.flight;
  const ev = (t: number, k: number, a: number, b = 0) => ({ t, k, a, b, c: 0, d: 0 });
  const seen = (events: ReturnType<typeof ev>[]) => {
    const states: { t: number; st: number; aim: number; sp: number; rd: number }[] = [];
    const s = playLogV9(seed, events, level, (x) => void (x.tick < rel + 120 && states.push({ t: x.tick, st: x.inn!.st, aim: x.inn!.aim, sp: x.inn!.sp!, rd: x.inn!.rd! })));
    return { at: (t: number) => states[t - 1]!, hit: s.inn!.hits[0]! };
  };
  const st = meet - 6;
  const a = seen([ev(st, HR9_INPUT_START, 120), ev(st + 3, HR9_INPUT_SWING, 150, HR9_TRIAL.full), ev(st + 4, HR9_INPUT_SWING, -300, 0)]);
  check(a.at(st - 1).st === -1 && a.at(st).st === st && a.at(st).aim === 120, "input: the bat starts on the swipe's own tick, towards its first direction");
  check(a.at(st + 3).aim === 150 && a.at(st + 3).sp === 1000 && a.at(st + 3).rd === 1, "input: the direction and speed are read on their tick");
  check(a.hit.at === meet && a.hit.dt === 0 && a.hit.aim === 150 && a.hit.sp === 1000, "input: the bat meets the plate 6 ticks after the swipe starts; a second reading changes nothing");
  const b = seen([ev(st, HR9_INPUT_START, 120)]);
  check(b.hit.dt === 0 && b.hit.aim === 120 && b.hit.sp === 0, "input: a swipe never read is a smooth swing the way it started");
  const c = seen([ev(st + 3, HR9_INPUT_SWING, 0, 2000)]);
  check(c.hit.st === -1, "input: a reading without a start is no swing");
  const d = seen([ev(rel - HR5_SWING_EARLY - 1, HR9_INPUT_START, 0), ev(rel - HR5_SWING_EARLY + 2, HR9_INPUT_SWING, 0, 2000)]);
  check(d.hit.st === -1, "input: a swipe before the pitch is on its way is no swing");
  const late = seen([ev(st - 8, HR9_INPUT_START, 0), ev(st - 8 + 6, HR9_INPUT_SWING, 0, 2000)]);
  check(late.hit.sp === 0, "input: nothing read once the bat has reached the plate counts");
  const none = seen([]);
  check(none.hit.st === -1 && none.hit.out === (first.zone ? HR5_STRIKE_CALLED : HR5_BALL) && storedScoreV9(seed, [], level) === 0, "input: a pitch left alone is a take, and an untouched run is 0");
}

// 4. The finger.
{
  let speedOff = 0, aimOff = 0, starts = 0, runs = 0, slow = 0;
  for (const hz of [60, 120]) for (const speed of [500, 900, 1500, 2300, 3500]) for (const deg of [-60, -25, 0, 25, 60]) for (const wait of [0, 40, 700]) {
    runs++;
    const a = (deg * Math.PI) / 180;
    const s = hrSwipeDown(200, 500, 0);
    let startT = -1;
    for (let k = 1; k < 60; k++) {
      const t = wait + (k * 1000) / hz;
      const r = (speed * k) / hz;
      if (hrSwipeMove(s, 200 - Math.sin(a) * r, 500 - Math.cos(a) * r, t, 18)) startT = t;
      if (startT >= 0 && t >= startT + 50) break;
    }
    if (startT >= 0) starts++;
    // From the finger's first movement to the bat: no more than the 18 px take, plus two touches.
    if (startT - wait > (18 / speed) * 1000 + 2000 / hz + 1) slow++;
    if (Math.abs(hrSwipeSpeed(s) - speed) > speed * 0.06) speedOff++;
    if (Math.abs(hrSwipeAim(s) - deg * 10) > 5) aimOff++;
  }
  check(starts === runs && slow === 0, `finger: every flick starts the bat once it has moved 18 px (${starts} of ${runs}, ${slow} slow)`);
  check(speedOff === 0 && aimOff === 0, `finger: its speed and direction are read right at 60 and 120 touches a second (${speedOff}, ${aimOff} off)`);
  const rest = hrSwipeDown(100, 100, 0);
  let swung = false;
  for (let t = 16; t < 4000; t += 16) swung ||= hrSwipeMove(rest, 100 + Math.sin(t / 90) * 4, 100 - t * 0.03, t, 18);
  check(!swung, "finger: a finger drifting while it waits for the pitch does not swing");
  const flick = hrSwipeMove(rest, 95, 100 - 4000 * 0.03 - 12, 4010, 18) || hrSwipeMove(rest, 92, 100 - 4000 * 0.03 - 40, 4026, 18);
  check(flick, "finger: and its flick then does");
  const tap = hrSwipeDown(5, 5, 0);
  check(!hrSwipeMove(tap, 9, 8, 30, 18), "finger: a tap is no swing");
}

// 5. The replay and the grader.
{
  const seed = HOMERUN_DEAL_V8.normal[3]!;
  const { events } = oracleRunV9(seed, "normal", "contact");
  const raw = rawV9(seed, events, "normal");
  const d = decodeHomerunRun(raw);
  check(replayHomerunRun(seed, encodeHomerunRun({ ...d, claimedScore: 90 }), HOMERUN_REV_9).flagged, "replay: a changed claim is flagged");
  const faster = d.events.map((e) => (e.k === HR9_INPUT_SWING ? { ...e, b: 2400 } : e));
  check(replayHomerunRun(seed, encodeHomerunRun({ ...d, events: faster }), HOMERUN_REV_9).flagged, "replay: a swipe made faster afterwards is flagged");
  for (const level of HR_LEVELS) {
    const s = HOMERUN_DEAL_V8[level][5]!;
    const puzzle = { type: "homerun", seed: s, homerunRev: HOMERUN_REV_9, ...(level === "normal" ? {} : { level }) } as Parameters<typeof gradeAnswer>[0];
    for (const style of HR_STYLES) check(gradeAnswer(puzzle, rawV9(s, oracleRunV9(s, level, style).events, level), 0).score === 200, `grade: 200 stored for a perfect ${level} run (${style})`);
  }
  // A mix of strengths, seeded: the same log is the same run.
  const mixed = swipeEvents(homerunInningsPlan(seed, "normal9").pitches.slice(0, 3).map((p, i) => ({ t: 300 + i * 260 + p.flight - 6, aim: i * 90 - 90, speed: 800 + i * 500 })));
  check(rawV9(seed, mixed, "normal") === rawV9(seed, mixed, "normal") && storedScoreV9(seed, mixed, "normal") >= 0, "replay: the same swipes, the same run");
}

// 6. Rooms, words, the demo and the stage.
{
  const words = () => JSON.stringify(PUZZLE_INSTRUCTIONS.homerun);
  // Rooms deal homerunRev 10 since 26 Dec 2026 (arcade-b-check); this check keeps proving homerunRev 9 under its era pin.
  const preB = setDealPin("arcadePreB", true);
  for (const level of HR_LEVELS) {
    const p = generateHomerun(level);
    check(p.homerunRev === HOMERUN_REV_9 && HOMERUN_DEAL_V8[level].includes(p.seed), `rooms deal homerunRev 9 at ${level} from the proved deal`);
  }
  check(/swipe is the swing/i.test(words()) && /faster/i.test(words()) && !/Contact|Power/.test(words()), "words: the help says how the swipe swings, with no stroke to pick");
  check(!sportsDemoPlays("homerun", { type: "homerun", seed: 1, homerunRev: HOMERUN_REV_8 }) , "demo: homerunRev 8's intro demo does not play for homerunRev 9");
  const was = setDealPin("homerunPreSwipe", true);
  check(generateHomerun("hard").homerunRev === HOMERUN_REV_8 && /Contact or Power/.test(words()), "pin homerunPreSwipe: homerunRev 8 with its own words");
  setDealPin("homerunPreSwipe", was);
  setDealPin("arcadePreB", preB);
  const stage = readFileSync("src/puzzles/homerun.tsx", "utf8");
  check(/footer=\{[^{}]*v9 \? undefined : v7 \? swingRow7/.test(stage) && /discreteTick=\{v9 \? readSwipe : noSwipe\}/.test(stage), "stage: no stroke buttons on homerunRev 9, and every swipe is read");
}

console.log(
  failures.length
    ? `FAIL homerun-v9-check: ${failures.length} of ${checks} checks failed`
    : `PASS homerun-v9-check: ${checks} checks — every dealt seed at 200 through the server replay with smooth swipes alone and with full swipes alone, at every level`,
);
if (failures.length) process.exit(1);
