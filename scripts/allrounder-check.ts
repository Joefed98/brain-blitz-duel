/**
 * All-Rounder (rounderRev 1, Sports, 2 Jan 2027; docs/arcade-standard/allrounder.md).
 *
 *  1. Every dealt seed of every level scores exactly 200 through the phone's encode and the server replay, from its proving log
 *     (scripts/fixtures/allrounder-deal-witness.json.gz), unflagged, 40 in each event.
 *  2. Determinism: the same log gives the same state, a step never changes the state it is given, every number is whole.
 *  3. Nothing else scores: an empty answer, half a log, another deal's log, a changed log, an unknown stamp.
 *  4. No meeting is cut off: played as slowly as it can be, it ends before the buzzer, on 1,500 seeds a level.
 *  5. The five controls: tapping as fast as a thumb can, never letting go and never touching earn next to nothing, and each event's
 *     gesture is worth next to nothing in the other four.
 *  6. Normal's computer players over 120 deals, six hands a deal: beginner 60 to 100, good 130 to 165, master 185 to 200; and the levels get harder.
 *  7. No two deals are alike, the vault is always last, and the wind, bars, order and run-ups all vary.
 *  8. The standard: five parts of 40, a point for each step of a mark.
 *
 * The picture's own rule (drawn within 2 px of what the sim reads) is scripts/allrounder-3d-check.ts.
 */
import {
  AR_CHECKPOINT_INTERVAL, AR_DO, AR_DOWN, AR_EVENT_MAX, AR_EVENTS, AR_H, AR_HAMMER, AR_HIGH, AR_LAG, AR_LJ_ZONE, AR_LONG, AR_MOVE, AR_PH, AR_PV_LATE, AR_PV_OVER, AR_RUN_TICKS, AR_SPRINT, AR_UP, AR_VAULT, AR_W, arEvent, arEventPoints, arPoints,
  ROUNDER_LEVELS, ROUNDER_REV, ROUNDER_STD_SPEC, rounderDeal, rounderGameFor, rounderInit, rounderScore, rounderStdParts, rounderStep, type ArState,
} from "../src/lib/arcade/allrounder";
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import { replayRounderRun, rounderDealOf, encodeRounderRun, decodeRounderRun } from "../src/lib/duel/allrounder";
import { generateAllrounder } from "../src/lib/duel/allrounder.server";
import { ALLROUNDER_DEALS, allrounderDealSeed } from "../src/lib/duel/allrounderDeal.server";
import { isDealt, isPlayable, isRanked } from "../src/lib/duel/catalogue";
import { gradeAnswer } from "../src/lib/duel/generate.server";
import { generatePuzzle } from "../src/lib/duel/generate.server";
import { ALLROUNDER_TIME_MS } from "../src/lib/duel/types";
import { LEVELS, type Level } from "../src/lib/levels/levels";
import { GESTURES } from "./allrounder-gestures";
import { throughServer } from "./allrounder-lib";
import { holder, idle, masher, meet, player, type Player, type Skill } from "./allrounder-players";
import { FEEL_DEAL_SIZE, readFeelWitness, unpackEvents } from "./feel-deal-lib";

// The tampered logs below desync on purpose; the replay says so on console.error.
console.error = () => {};

let checks = 0;
const failures: string[] = [];
const ok = (cond: boolean, label: string) => {
  checks++;
  if (!cond) failures.push(label);
};
const median = (xs: number[]) => [...xs].sort((a, b) => a - b)[Math.trunc(xs.length / 2)]!;
const whole = (v: unknown): boolean => (typeof v === "number" ? Number.isInteger(v) : Array.isArray(v) ? v.every(whole) : v && typeof v === "object" ? Object.values(v).every(whole) : true);
/** The state without its settings table, which the sim only reads (and shares). */
const shape = (s: ArState) => JSON.stringify({ ...s, lv: 0 });

ok(isPlayable("allrounder") && !isDealt("allrounder") && !isRanked("allrounder"), "All-Rounder is in Practice, and not dealt in rooms, the Daily, tournaments or Ranked yet");
ok(ALLROUNDER_TIME_MS >= (AR_RUN_TICKS * 1000) / 60, "the round clock holds the whole meeting");

/* 1 to 3 */
const witness = readFeelWitness("scripts/fixtures/allrounder-deal-witness.json.gz");
for (const level of LEVELS) {
  const list = ALLROUNDER_DEALS[level];
  ok(list.length === FEEL_DEAL_SIZE && new Set(list).size === FEEL_DEAL_SIZE, `${level}: ${FEEL_DEAL_SIZE} different seeds`);
  ok(JSON.stringify(witness[level].map((w) => w.seed)) === JSON.stringify(list), `${level}: the witness holds the dealt seeds, in order`);
  ok(list.includes(allrounderDealSeed(123456789, level)) && generateAllrounder(77, level).seed === allrounderDealSeed(77, level), `${level}: a room deals a proved seed, the same for everyone`);
  let proved = 0;
  let latest = 0;
  witness[level].forEach((w, i) => {
    const run = throughServer(w.seed, level, unpackEvents(w.log));
    const good = !run.result.flagged && run.result.score === 200 && run.result.finished && run.result.full === AR_EVENTS;
    ok(good, `${level} seed ${w.seed}: 200 through the server replay (got ${run.result.score}${run.result.flagged ? ", flagged" : ""})`);
    if (good) proved++;
    latest = Math.max(latest, run.result.state.tick);
    if (i % 40) return;
    const again = replayRounderRun(w.seed, run.raw, level);
    ok(shape(again.state) === shape(run.result.state) && again.score === 200, `${level} seed ${w.seed}: the same log replays to the same state`);
    ok(whole(run.result.state), `${level} seed ${w.seed}: whole numbers only`);
    const log = decodeRounderRun(run.raw);
    ok(encodeRounderRun({ ...log, endTick: log.endTick ?? 0, checkpoints: log.checkpoints ?? [] }) === run.raw, `${level}: the log survives a round trip`);
    const half = encodeRounderRun({ ...log, events: log.events.slice(0, Math.trunc(log.events.length / 2)) });
    ok(replayRounderRun(w.seed, half, level).score < 200, `${level} seed ${w.seed}: half a log never scores 200`);
    ok(replayRounderRun(list[i + 1]!, run.raw, level).score < 200, `${level} seed ${w.seed}: on another deal its log never scores 200`);
    const claimed = replayRounderRun(w.seed, encodeRounderRun({ ...log, events: [], claimedScore: 200 }), level);
    ok(claimed.score === 0, `${level} seed ${w.seed}: a claimed 200 with no inputs scores 0`);
    const turned = replayRounderRun(w.seed, encodeRounderRun({ ...log, events: log.events.map((e) => ({ ...e, a: AR_W - e.a, b: AR_H - e.b })) }), level);
    ok(turned.score < 200 && turned.flagged && turned.desyncTick !== null, `${level} seed ${w.seed}: the same touches moved across the glass are caught and score less`);
  });
  console.log(`  ${level}: ${proved} of ${list.length} dealt seeds proved to 200, the longest ${(latest / 60).toFixed(1)} s`);
}
for (const level of LEVELS) {
  const dealt = generatePuzzle("allrounder", { bankSeed: 99, level } as never) as { type: string; seed: number; rounderRev: number; level?: Level };
  ok(dealt.type === "allrounder" && dealt.rounderRev === ROUNDER_REV && (dealt.level ?? "normal") === level && ALLROUNDER_DEALS[level].includes(dealt.seed), `${level}: the generator deals rounderRev ${ROUNDER_REV} on a proved seed`);
}
{
  const w = witness.normal[0]!;
  const raw = throughServer(w.seed, "normal", unpackEvents(w.log)).raw;
  const puzzle = { type: "allrounder", seed: w.seed, rounderRev: 1 } as const;
  const graded = gradeAnswer(puzzle as never, raw, 0) as { score: number; correct?: boolean; isCorrect?: boolean };
  ok(graded.score === 200, `the server grades a proved run at 200 (got ${graded.score})`);
  ok(gradeAnswer(puzzle as never, "", 0).score === 0, "an empty answer scores 0");
  ok(rounderDealOf(puzzle) !== null, "a stored puzzle is read");
  for (const bad of [{ ...puzzle, rounderRev: 2 }, { ...puzzle, seed: 1.5 }, { ...puzzle, level: "silly" }, { ...puzzle, type: "sprint" }, null]) ok(rounderDealOf(bad) === null, `refused: ${JSON.stringify(bad)}`);
}

/* 2. A step never changes the state it is given. */
for (const level of LEVELS) {
  const game = rounderGameFor(level);
  const hand = player("good", 5);
  let s = game.init(4242);
  let clean = true;
  while (!game.isOver(s)) {
    const before = shape(s);
    const next = rounderStep(s, hand(s));
    if (shape(s) !== before) clean = false;
    s = next;
  }
  ok(clean, `${level}: a step never changes the state it is given`);
  ok(shape(game.step(s, null)) === shape(s), `${level}: nothing moves once the meeting is over`);
}

/* 4. The slowest meetings. */
const at = (k: number, y: number) => ({ k, a: 195, b: y }) as ArcadeInputEvent;
const steady = player("perfect", 1);
/** Every wait taken to its end: no sprint, the latest take-off, the longest throw, the latest plant and the latest spring. */
const slowest: Player = (s) => {
  const ev = arEvent(s);
  if (s.ph !== AR_PH.play) return s.d ? at(AR_UP, 500) : null;
  if (ev === AR_SPRINT || ev === AR_HIGH) return null;
  if (ev === AR_LONG) {
    const t = s.deal.runs[s.no]! + AR_LJ_ZONE + 2;
    return s.act !== AR_DO.run ? null : !s.d ? (s.k + 1 >= t - 52 && s.k + 1 < t ? at(AR_DOWN, 500) : null) : s.k + 1 >= t ? at(AR_UP, 500) : null;
  }
  if (ev === AR_HAMMER) return steady(s);
  if (s.act === AR_DO.run) return !s.d ? at(AR_DOWN, 400) : s.k + 1 >= s.box + AR_LAG + AR_PV_LATE ? at(AR_MOVE, 450) : null;
  return s.act === AR_DO.bend && s.ak + 1 >= s.deal.stiff + AR_PV_OVER + AR_LAG ? at(AR_UP, 500) : null;
};
for (const level of LEVELS) {
  let worst = 0;
  let cut = 0;
  for (let i = 0; i < 1500; i++) {
    for (const who of [idle, slowest]) {
      const { s } = meet(i * 104_729 + 17, level, who);
      worst = Math.max(worst, s.tick);
      if (s.ended !== 1) cut++;
    }
  }
  ok(cut === 0 && worst < AR_RUN_TICKS, `${level}: no meeting reaches the buzzer (${cut} cut, the longest ${worst} of ${AR_RUN_TICKS} ticks)`);
  console.log(`  ${level}: the slowest of 3,000 meetings is ${(worst / 60).toFixed(1)} s`);
}

/* 5. No blind hand does well. */
for (const level of LEVELS) {
  const list = ALLROUNDER_DEALS[level];
  ok(list.every((seed) => meet(seed, level, idle).score === 0), `${level}: never touching the screen scores 0`);
  for (const [name, hand] of [["tapping as fast as a thumb can", masher], ["never letting go", holder]] as const) {
    const top = Math.max(...list.map((seed) => meet(seed, level, hand).score));
    ok(top <= 3, `${level}: ${name} scores 3 at the most (got ${top})`);
  }
  for (const g of GESTURES) {
    const pts = list.map((seed) => meet(seed, level, g.hand).s.pts);
    for (let ev = 0; ev < AR_EVENTS; ev++) {
      if (ev === g.ev) continue;
      const got = pts.map((p) => p[ev]!);
      const label = ROUNDER_STD_SPEC.parts[ev]!.label;
      ok(Math.max(...got) < AR_EVENT_MAX && median(got) <= 2, `${level}: ${g.name} is no way through the ${label} (median ${median(got)}, best ${Math.max(...got)})`);
    }
  }
}

/* 6. The computer players, on the dealt seeds. */
/** Different hands of one skill on every deal. */
const HANDS_A_DEAL = 6;
const table = {} as Record<Level, Record<Skill, number>>;
for (const level of LEVELS) {
  table[level] = {} as Record<Skill, number>;
  for (const skill of ["beginner", "good", "master"] as const) {
    const runs = ALLROUNDER_DEALS[level].flatMap((seed, i) => Array.from({ length: HANDS_A_DEAL }, (_, n) => meet(seed, level, player(skill, seed + i + n * 977))));
    table[level][skill] = median(runs.map((r) => r.score));
    const each = Array.from({ length: AR_EVENTS }, (_, ev) => median(runs.map((r) => r.s.pts[ev]!)));
    console.log(`  ${level} ${skill}: median ${table[level][skill]} (${Math.min(...runs.map((r) => r.score))} to ${Math.max(...runs.map((r) => r.score))}), by event ${each.join(" / ")}`);
    if (level === "normal") ok(each.every((v) => v > 0), `Normal ${skill}: every event is worth something`);
  }
}
for (const [skill, lo, hi] of [["beginner", 60, 100], ["good", 130, 165], ["master", 185, 200]] as const)
  ok(table.normal[skill] >= lo && table.normal[skill] <= hi, `Normal: a ${skill} scores ${lo} to ${hi} (median ${table.normal[skill]})`);
for (const skill of ["beginner", "good"] as const)
  ok(table.easy[skill] > table.normal[skill] && table.normal[skill] > table.hard[skill] && table.hard[skill] > table.expert[skill], `a ${skill} finds each level harder (${LEVELS.map((l) => table[l][skill]).join(", ")})`);
for (const level of LEVELS) ok(table[level].beginner < table[level].good && table[level].good < table[level].master, `${level}: skill tells`);

/* 7. The deals. */
for (const level of LEVELS) {
  const deals = ALLROUNDER_DEALS[level].map((seed) => rounderDeal(seed, level));
  ok(deals.every((d) => d.order[AR_EVENTS - 1] === AR_VAULT && [...d.order].sort().join() === "0,1,2,3,4"), `${level}: each event once, the vault last`);
  ok(new Set(deals.map((d) => JSON.stringify(d))).size === deals.length, `${level}: no two deals alike`);
  ok(new Set(deals.map((d) => [d.order, d.wind, d.bar0, d.vBar0, d.dir].join())).size >= deals.length * 0.95, `${level}: no two meetings read alike (order, wind, bars, the way round)`);
  const many = (name: string, of: (d: (typeof deals)[number]) => unknown, n: number) => {
    const got = new Set(deals.map((d) => JSON.stringify(of(d)))).size;
    ok(got >= n, `${level}: ${name} varies (${got} of at least ${n})`);
  };
  many("the order", (d) => d.order, 18);
  many("the wind", (d) => d.wind, 10);
  many("the sprint's beat", (d) => d.gaps, 60);
  many("the long jump's gold", (d) => d.golds, 110);
  many("the high jump's bend and first bar", (d) => [d.side, d.tight, d.bar0], 80);
  many("the hammer's gold", (d) => [d.dir, d.gold], 100);
  many("the vault's run-ups and pole", (d) => [d.vRuns, d.stiff], 110);
  many("the vault's bars", (d) => [d.vBar0, d.vUp], 20);
  ok(Math.max(...deals.map((d) => Math.abs(d.wind))) <= ROUNDER_LEVELS[level].wind, `${level}: the wind stays inside the level's`);
}

/* 8. The standard. */
ok(ROUNDER_STD_SPEC.parts.length === AR_EVENTS && ROUNDER_STD_SPEC.parts.every((p) => p.max === 40), "five parts of 40: 200");
for (const level of LEVELS) {
  for (const seed of ALLROUNDER_DEALS[level].slice(0, 10)) {
    const { s, score } = meet(seed, level, player("good", seed));
    const parts = rounderStdParts(s)!;
    ok(parts.every((p, ev) => p.points === arEventPoints(s, ev) && p.points === arPoints(ev, s.best[ev]!)) && parts.reduce((a, p) => a + p.points, 0) === score, `${level} seed ${seed}: the score is the five events' points`);
  }
}
ok(rounderScore({ ...rounderInit(1), acted: 1 }) === 1 && rounderScore(rounderInit(1)) === 0, "a touch is worth 1, none 0");
ok(AR_CHECKPOINT_INTERVAL > 0 && AR_W === 390 && AR_H === 640, "the world is 390 by 640");

if (failures.length) {
  console.log(`\nFAIL: ${failures.length} of ${checks}`);
  for (const f of failures.slice(0, 40)) console.log(`  - ${f}`);
  process.exit(1);
}
console.log(`\nallrounder-check: ${checks} assertions passed`);
