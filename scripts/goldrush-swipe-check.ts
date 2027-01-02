/**
 * Gold Rush's flicks (23 Dec 2026; src/lib/arcade/goldrushSwipe.ts; docs/arcade-standard/goldrush.md "The controls").
 * Input mapping only. No browser. Fails unless:
 *
 *  1. a finger's move is a flick once it has gone GR2_FLICK_PX, the way it went furthest; a flick is one direction, lifting
 *     lets go, a flick seen only as it lifts still counts, and with two thumbs the newest counts;
 *  2. in the real sim a flick lifted within 150 ms moves one tile (in a tunnel and in every layer), a held one keeps
 *     going, and a hold ends where the digger is blocked (rock, bedrock, the edge) and nowhere else;
 *  3. every dealt cave of goldrushRev 4 (and 3, dealt before it) reaches exactly 200 through the server's replay and grader, six seconds to spare,
 *     at a swipe's pace: directions at least 150 ms apart, the finger lifted before every new flick; and fingers making
 *     those flicks send that very log;
 *  4. it is mapping only: the sim, the replay and the grader never read it, it sends only inputs the pad already sends, and
 *     the round's stamp is goldrushRev 4; the four-way pad is off unless chosen, and the choice is kept on the device.
 *
 *   bun scripts/goldrush-swipe-check.ts
 */
import { readFileSync } from "node:fs";
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import {
  goldrush2Init, goldrush2LayerTop, goldrush2Step, GOLDRUSH3_RULES, GOLDRUSH_REV_DEEP, GOLDRUSH_REV_SIZE, GR2_BED, GR2_COLS as W, GR2_DOWN, GR2_EMPTY, GR2_INPUT, GR2_LEFT, GR2_RELEASE, GR2_RIGHT, GR2_ROCK,
  GR2_SOIL, GR2_UP, type Goldrush2State,
} from "../src/lib/arcade/goldrush2";
import { GR2_FLICK_PX, GOLDRUSH_PAD_KEY, goldrushFlick, goldrushHoldBlocked, goldrushPadOn, GoldrushSwipe, setGoldrushPad } from "../src/lib/arcade/goldrushSwipe";
import { generateGoldrush } from "../src/lib/duel/goldrush.server";
import { withDealOptions } from "../src/lib/duel/dealEra";
import { GOLDRUSH3_DEALS } from "../src/lib/duel/goldrushDealV3.server";
import { GOLDRUSH4_DEALS } from "../src/lib/duel/goldrushDealV4.server";
import { gradeSubmission } from "../src/lib/duel/grade";
import { LEVELS } from "../src/lib/levels/levels";
import { goldrush2OracleRun, GR2_ORACLE_BY, GR2_SWIPE_GAP, GR2_SWIPE_LIFT } from "./goldrush2-oracle";

let checks = 0;
const failures: string[] = [];
function ok(cond: boolean, label: string): void {
  checks++;
  if (!cond) failures.push(label);
}
const same = (a: readonly number[], b: readonly number[]): boolean => JSON.stringify(a) === JSON.stringify(b);
const DIRS = [[GR2_UP, 0, -1], [GR2_RIGHT, 1, 0], [GR2_DOWN, 0, 1], [GR2_LEFT, -1, 0]] as const;

/* 1. The gesture. */
for (const [dir, x, y] of DIRS) {
  const P = GR2_FLICK_PX;
  ok(goldrushFlick(x * P, y * P) === dir && goldrushFlick(x * P + y * (P - 6), y * P + x * (P - 6)) === dir, `direction ${dir}: a flick of ${P} px, straight or leaning`);
  ok(goldrushFlick(x * (P - 1), y * (P - 1)) === 0, `direction ${dir}: a shorter move is no flick`);
  const f = new GoldrushSwipe();
  f.down(1, 200, 300);
  ok(same(f.move(1, 200 + x * 5, 300 + y * 5), []) && f.held() === 0, `direction ${dir}: nothing is sent before it is a flick`);
  ok(same(f.move(1, 200 + x * P, 300 + y * P), [dir]) && f.held() === dir, `direction ${dir}: the flick sends its direction once`);
  ok(same(f.move(1, 200 - x * 200 + y * 90, 300 - y * 200 + x * 90), []) && f.held() === dir, `direction ${dir}: a finger that wanders while it holds never turns the digger`);
  ok(same(f.up(1, 0, 0), [GR2_RELEASE]) && f.held() === 0, `direction ${dir}: lifting lets go`);
  f.down(2, 50, 700);
  ok(same(f.up(2, 50 + x * 40, 700 + y * 40), [dir, GR2_RELEASE]), `direction ${dir}: a flick seen only as it lifts still counts`);
}
{
  ok(goldrushFlick(30, 30) === 0 && goldrushFlick(-30, 30) === 0, "an exact diagonal waits for a clearer move");
  const f = new GoldrushSwipe();
  f.down(1, 100, 100);
  ok(same(f.up(1, 104, 103), []), "a tap sends nothing");
  ok(same(f.move(9, 0, 0), []) && same(f.up(9, 90, 0), []), "a finger that never went down on the mine sends nothing");
  f.down(1, 100, 100);
  f.move(1, 100, 140);
  f.down(2, 300, 100);
  ok(same(f.move(2, 340, 100), [GR2_RIGHT]) && f.held() === GR2_RIGHT, "with two thumbs the newest flick counts");
  ok(same(f.up(1, 100, 140), []) && f.held() === GR2_RIGHT && same(f.up(2, 340, 100), [GR2_RELEASE]), "lifting the older thumb changes nothing");
  f.down(3, 10, 10);
  f.move(3, 60, 10);
  ok(same(f.stop(), [GR2_RELEASE]) && f.held() === 0 && same(f.move(3, 120, 10), []) && same(f.up(3, 120, 10), []), "a blocked hold lets go once, and that finger sends nothing more");
  f.down(4, 10, 10);
  f.move(4, 60, 10);
  ok(same(f.cancel(4), [GR2_RELEASE]), "a cancelled touch lets go");
}

/* 2. The flick in the sim. */
{
  const ev = (t: number, a: number): ArcadeInputEvent => ({ t, k: GR2_INPUT, a, b: 0, c: 0, d: 0 });
  const base = goldrush2Init(11, "normal", GOLDRUSH_REV_DEEP);
  const scene = (y: number, fill: number, over: Record<number, number> = {}): Goldrush2State => {
    const grid = base.grid.map((_, i) => (i < W ? GR2_EMPTY : i >= base.grid.length - W ? GR2_BED : fill));
    grid[y * W + 2] = GR2_EMPTY;
    for (const [c, v] of Object.entries(over)) grid[Number(c)] = v;
    return { ...base, grid, loose: [], at: y * W + 2, from: y * W + 2 };
  };
  /** Flicks right at once, lifts after `lift` ticks, and gives the tile it stands on 200 ticks on. */
  const flick = (s0: Goldrush2State, lift: number): number => {
    let s = s0;
    for (let t = 1; t <= 200; t++) s = goldrush2Step(s, t === 1 ? ev(1, GR2_RIGHT) : t === 1 + lift ? ev(t, GR2_RELEASE) : null);
    return (s.at % W) - 2;
  };
  for (let lift = 1; lift <= 9; lift++) {
    ok(flick(scene(20, GR2_EMPTY), lift) === 1, `a flick lifted after ${lift} ticks drives one tile of a tunnel`);
    for (let b = 0; b < 4; b++) ok(flick(scene(goldrush2LayerTop(b, base.rows) + 1, GR2_SOIL), lift) === 1, `layer ${b + 1}: a flick lifted after ${lift} ticks digs one tile`);
  }
  for (let b = 0; b < 4; b++) ok(flick(scene(goldrush2LayerTop(b, base.rows) + 1, GR2_SOIL), GOLDRUSH3_RULES.digTicks[b]! + 1) === 2, `layer ${b + 1}: held on past the tile, it goes on digging`);
  ok(flick(scene(20, GR2_EMPTY), 199) === W - 3, "held down, it goes on to the edge");

  /** Holds a direction through the mapping as the stage does, and gives the tick it let go, or 0. */
  const hold = (s0: Goldrush2State, dir: number): { let: number; s: Goldrush2State } => {
    let s = goldrush2Step(s0, ev(1, dir));
    for (let t = 2; t <= 400; t++) {
      if (goldrushHoldBlocked(s, dir)) return { let: t, s };
      s = goldrush2Step(s, null);
    }
    return { let: 0, s };
  };
  const y = 30;
  const at = y * W + 2;
  for (const [what, cell] of [["rock", GR2_ROCK], ["bedrock", GR2_BED]] as const) {
    const r = hold(scene(y, GR2_SOIL, { [at + 3]: cell }), GR2_RIGHT);
    ok(r.let > 0 && r.s.at === at + 2 && r.s.busy <= r.s.tick, `a hold ends against ${what}, on the tile beside it`);
  }
  ok(hold(scene(y, GR2_SOIL), GR2_LEFT).s.at === y * W && hold(scene(y, GR2_SOIL), GR2_LEFT).let > 0, "a hold ends at the cave's edge");
  const busy = goldrush2Step(scene(y, GR2_SOIL, { [at + 2]: GR2_ROCK }), ev(1, GR2_RIGHT));
  ok(!goldrushHoldBlocked(busy, GR2_RIGHT) && !goldrushHoldBlocked(busy, GR2_LEFT), "not while the tile is still being dug, nor for a direction that isn't held");
}

/* 3. 200 at a swipe's pace, on every dealt cave. */
for (const [rev, deals] of [[GOLDRUSH_REV_SIZE, GOLDRUSH4_DEALS], [GOLDRUSH_REV_DEEP, GOLDRUSH3_DEALS]] as const) for (const level of LEVELS) {
  const list = deals[level];
  let proved = 0;
  let last = 0;
  let closest = Infinity;
  for (const [i, seed] of list.entries()) {
    const o = goldrush2OracleRun(seed, level, rev, "swipe");
    const r = o.result;
    const tag = `goldrushRev ${rev} ${level} deal seed ${seed}`;
    const g = gradeSubmission(withDealOptions({ pins: rev === GOLDRUSH_REV_DEEP ? ["arcadePreDifficulty"] : [] }, () => generateGoldrush(i, level)), o.raw, 3_000);
    const banks = r.score === 200 && !r.flagged && r.complete && r.state.tick <= GR2_ORACLE_BY;
    ok(banks, `${tag}: ${r.score} through the server replay at tick ${r.state.tick}`);
    ok(g.score === 200 && g.isCorrect === true && (g.extra as { flagged?: boolean }).flagged === false, `${tag}: the server's grader gives ${g.score}`);
    let pressed = -99;
    let lifted = -98;
    let paced = true;
    const finger = new GoldrushSwipe();
    const sent: number[] = [];
    for (const [k, e] of o.events.entries()) {
      paced &&= k === 0 || e.t > o.events[k - 1]!.t;
      const d = DIRS.find(([a]) => a === e.a);
      if (d) {
        closest = Math.min(closest, e.t - pressed);
        paced &&= e.t - pressed >= GR2_SWIPE_GAP && lifted > pressed && e.t - lifted >= GR2_SWIPE_LIFT;
        pressed = e.t;
        finger.down(k, 195, 400);
        sent.push(...finger.move(k, 195 + d[1] * GR2_FLICK_PX, 400 + d[2] * GR2_FLICK_PX));
      } else if (e.a === GR2_RELEASE) {
        lifted = e.t;
        for (let id = 0; id < k; id++) sent.push(...finger.up(id, 195, 400));
      } else sent.push(e.a);
    }
    ok(paced, `${tag}: every direction at least 150 ms after the last, the finger lifted between`);
    ok(same(sent, o.events.map((e) => e.a)), `${tag}: fingers flicking send that very log`);
    last = Math.max(last, r.state.tick);
    if (banks && g.score === 200 && paced) proved += 1;
  }
  ok(proved === list.length && list.length === 120, `goldrushRev ${rev} ${level}: ${proved} of ${list.length} proved`);
  console.log(`  goldrushRev ${rev} ${level}: ${proved} of ${list.length} dealt caves reach 200 at a swipe's pace through the server replay, the slowest at ${(last / 60).toFixed(1)} s, directions at least ${Math.round((closest * 1000) / 60)} ms apart`);
}

/* 4. Mapping only, and the pad's choice. */
{
  const src = (f: string): string => readFileSync(`src/${f}`, "utf8");
  for (const f of ["lib/arcade/goldrush2.ts", "lib/duel/goldrush2.ts", "lib/duel/goldrush.ts", "lib/duel/goldrush.server.ts", "lib/duel/grade.ts"]) ok(!/goldrushSwipe|goldrush-pad/i.test(src(f)), `${f} never reads the controls`);
  ok(generateGoldrush(3, "normal").goldrushRev === 4 && /"goldrush": "goldrushRev=4 /.test(src("lib/duel/practiceStamps.data.ts")), "the round's stamp is goldrushRev 4, the controls no part of it");
  ok(goldrushPadOn() === false, "the four-way pad is off unless chosen");
  const store = new Map<string, string>();
  (globalThis as unknown as { window: unknown }).window = { localStorage: { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v) } };
  setGoldrushPad(true);
  ok(goldrushPadOn() && store.get(GOLDRUSH_PAD_KEY) === "1", "turned on, it is kept on the device");
  setGoldrushPad(false);
  ok(!goldrushPadOn() && store.get(GOLDRUSH_PAD_KEY) === "0", "and off again");
  const settings = src("components/settings/SettingsPage.tsx");
  ok(settings.includes('data="goldrush-pad"') && settings.includes("on={goldrushPad}"), "Settings has the pad's switch");
}

if (failures.length) {
  console.error(`FAIL goldrush-swipe-check: ${failures.length} of ${checks} checks`);
  for (const f of failures.slice(0, 60)) console.error(`  ${f}`);
  process.exit(1);
}
console.log(`PASS goldrush-swipe-check: ${checks} checks`);
