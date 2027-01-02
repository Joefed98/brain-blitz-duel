/**
 * Bonk's agreed gameplay changes (22 Dec 2026, whackRev 8; docs/gameplay/games/whack.md).
 *
 *  1. whackRev 0 to 7 deal and grade exactly as main did (fixtures/whack-rev7-legacy.json).
 *  2. Every level's deal is 200 through gradeAnswer at a person's pace (WHACK_PACE: a third of a second to react, a
 *     fifth between taps).
 *  3. The schedule: the level's lawn, switches and hedgehogs; gophers up across a switch from Normal, none on Easy;
 *     every target on for at least 0.6 s; the same for everyone whatever they tap.
 *  4. Taps just before, at and after a switch; an early tap costs 3 once and the gopher stays; a repeated tap is nothing.
 *  5. Points: 180 + 20 less the costs; a missed target never helps; no streak, diamond or Overcharge.
 *  6. The warning, the help and the results text.
 *
 *   bun scripts/whack-agreed-check.ts
 */
import { createHash } from "node:crypto";
import legacy from "./fixtures/whack-rev7-legacy.json";
import { generatePuzzle } from "../src/lib/duel/generate.server";
import { gradeAnswer } from "../src/lib/duel/gradeAnswer.server";
import { withSeededRandom } from "../src/lib/duel/random";
import { pinSpeedPreAgreed } from "../src/lib/duel/speedGameplay";
import { PUZZLE_INSTRUCTIONS } from "../src/lib/duel/instructions";
import { encodeWhackRun } from "../src/lib/duel/whack";
import { WHACK_PACE, WHACK_PROVED_SEED, whackRoute } from "../src/lib/duel/whackDeal.server";
import { BONK_PACE_LEVELS } from "../src/lib/levels/speedLevels";
import {
  whackAgreedScore, whackCheckpoint, whackGameFor, whackHolesOf, whackRule, whackWarning,
  WHACK_AGREED, WHACK_BOMB, WHACK_CHECKPOINT_INTERVAL, WHACK_INPUT_TAP, WHACK_RUN_TICKS, WHACK_STATUS_HIT, WHACK_STATUS_UP, WHACK_STATUS_WRONG, type WhackState,
} from "../src/lib/arcade/whack";
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import type { WhackPuzzleData } from "../src/lib/duel/types";

type Lv = "easy" | "normal" | "hard" | "expert";
let passed = 0;
let failed = 0;
const ok = (cond: boolean, label: string) => {
  if (cond) passed++;
  else if (++failed <= 30) console.log(`  FAIL ${label}`);
};
const digest = (v: unknown) => createHash("sha256").update(JSON.stringify(v, (k, x) => (k === "replayMs" ? undefined : x))).digest("hex").slice(0, 16);
const deal = (seed: number, level: Lv) => withSeededRandom(seed, () => generatePuzzle("whack", { bankSeed: seed, ...(level === "normal" ? {} : { level }) } as never)) as unknown as WhackPuzzleData;
const tapAt = (t: number, hole: number): ArcadeInputEvent => ({ t, k: WHACK_INPUT_TAP, a: hole, b: 0, c: 0, d: 0 });

/** Plays a deal through the server's grade: `pick` names the burrow to tap on the next tick, or -1. */
function play(p: WhackPuzzleData, pick: (s: WhackState) => number, each?: (s: WhackState) => void) {
  const game = whackGameFor(p.whackRev, p.bonkLevel);
  let s = game.init(p.seed);
  const events: ArcadeInputEvent[] = [];
  const checkpoints: ReturnType<typeof whackCheckpoint>[] = [];
  while (!game.isOver(s)) {
    const hole = pick(s);
    const input = hole >= 0 ? tapAt(s.tick + 1, hole) : null;
    if (input) events.push(input);
    s = game.step(s, input);
    each?.(s);
    if (s.tick % WHACK_CHECKPOINT_INTERVAL === 0) checkpoints.push(whackCheckpoint(s));
  }
  const g = gradeAnswer(p as never, encodeWhackRun({ seed: p.seed, claimedScore: game.score(s), events, endTick: s.tick, checkpoints }), 0, undefined, 0);
  return { s, g };
}
const follow = (taps: readonly ArcadeInputEvent[], skip: (n: number) => boolean = () => false) => {
  const at = new Map(taps.filter((_, n) => !skip(n)).map((e) => [e.t, e.a]));
  return (s: WhackState) => at.get(s.tick + 1) ?? -1;
};

/* 1. The older stamps, on the recorder's own bot. */
function legacyBot(run: number) {
  return (s: WhackState) => {
    const t = s.tick + 1;
    if (t % (13 + run * 4)) return -1;
    if (run === 5) return (t * 7) % whackHolesOf(s);
    for (let i = 0; i < s.next; i++) if (s.status[i] === WHACK_STATUS_UP && (run % 3 === 2 || s.schedule.kind[i] === whackRule(s.schedule.flips, s.schedule.at[i]!))) return s.schedule.hole[i]!;
    if (s.dp) for (let d = 0; d < s.dp.at.length; d++) if (s.dp.status[d] === WHACK_STATUS_UP) return s.dp.hole[d]!;
    return -1;
  };
}
const legacyGrades = (p: WhackPuzzleData) => digest(Array.from({ length: 6 }, (_, run) => play(p, legacyBot(run)).g));
pinSpeedPreAgreed(true);
for (const [level, seed, dealt, graded] of legacy.rows as [Lv, number, string, string][]) {
  const p = deal(seed, level);
  ok(digest(p) === dealt, `${level} ${seed}: whackRev 7 deals as before`);
  ok(legacyGrades(p) === graded, `${level} ${seed}: whackRev 7 grades as before`);
}
pinSpeedPreAgreed(false);
for (const [rev, seed, graded] of legacy.old as [number, number, string][]) ok(legacyGrades({ type: "whack", seed, ...(rev ? { whackRev: rev } : {}) }) === graded, `whackRev ${rev} ${seed} grades as before`);

const LAWN: Record<Lv, [number, number]> = { easy: [3, 3], normal: [3, 4], hard: [4, 5], expert: [5, 6] };
const FLIPS: Record<Lv, [number, number]> = { easy: [2, 2], normal: [3, 5], hard: [5, 7], expert: [7, 9] };
const A = WHACK_AGREED;
const SEEDS = process.env["CHECKS_FULL"] === "1" ? 300 : 60;
for (const level of ["easy", "normal", "hard", "expert"] as Lv[]) {
  let full = 0, pops = 0, hogs = 0, across = 0, late = 0, together = 0, fewest = 1e9;
  const seeds = new Set<number>();
  for (let i = 0; i < SEEDS; i++) {
    const seed = 71_000 + i * 7919;
    const p = deal(seed, level);
    const name = `${level} ${seed}`;
    seeds.add(p.seed);
    const game = whackGameFor(p.whackRev, p.bonkLevel);
    const s0 = game.init(p.seed);
    const { at, hole, kind, life, from, to, flips, total } = s0.schedule;
    const end = at.map((t, k) => t + life[k]!);
    ok(p.whackRev === 8 && s0.cols === LAWN[level][0] && s0.rows === LAWN[level][1] && !s0.dp && !s0.oc, `${name}: whackRev 8 on its lawn, no diamonds, no Overcharge`);
    ok(flips.length >= FLIPS[level][0] && flips.length <= FLIPS[level][1] && flips.every((f, k) => f - (flips[k - 1] ?? 0) >= 300) && flips.at(-1)! <= WHACK_RUN_TICKS - 300, `${name}: ${flips.length} switches, 5 s apart or more`);
    // The eligible ticks, worked out here from the banner alone.
    ok(at.every((t, k) => {
      const on: number[] = [];
      for (let q = t; q < Math.min(end[k]!, WHACK_RUN_TICKS); q++) if (kind[k] === whackRule(flips, q)) on.push(q);
      return on.length ? from![k] === on[0] && to![k] === on.at(-1)! + 1 && on.length === to![k]! - from![k]! : from![k] === 0 && to![k] === 0;
    }), `${name}: a target can be hit exactly while the banner shows its hat`);
    ok(from!.every((f, k) => !to![k] || to![k]! - f >= A.minWindowTicks), `${name}: every target can be hit for ${A.minWindowTicks / 60} s or more`);
    ok(at.every((t, k) => at.every((u, j) => j <= k || hole[j] !== hole[k] || u >= end[k]! + A.restTicks)), `${name}: a burrow rests before it is used again`);
    const crossing = at.filter((t, k) => flips.some((f) => t < f && end[k]! > f)).length;
    across += crossing;
    late += from!.filter((f, k) => f > at[k]!).length;
    pops += at.length;
    hogs += kind.filter((k) => k === WHACK_BOMB).length;
    fewest = Math.min(fewest, total);
    for (let q = 0; q < WHACK_RUN_TICKS; q += 10) if (from!.filter((f, k) => to![k]! > q && f <= q).length > 1) together++;

    const route = whackRoute(p.seed, p.bonkLevel ?? null);
    ok(route.taps.every((e, k) => !k || e.t - route.taps[k - 1]!.t >= WHACK_PACE.moveTicks), `${name}: the proof keeps a person's pace`);
    const best = play(p, follow(route.taps));
    if (best.g.score === 200) full++;
    else ok(false, `${name}: the proof scores ${best.g.score}`);
    ok((best.g.extra as { flagged: boolean }).flagged === false, `${name}: the server replay agrees with the phone`);
    const idle = play(p, () => -1);
    ok(idle.g.score === 0 && JSON.stringify(idle.s.schedule) === JSON.stringify(best.s.schedule), `${name}: an untouched run is 0 on the same schedule`);

    // Skipping targets, the hard ones or any, never helps.
    let prev = 201;
    for (const share of [0, 1, 2, 3, 4]) {
      const g = play(p, follow(route.taps, (n) => n % 8 < share)).g.score;
      ok(g <= prev, `${name}: skipping ${share} targets in 8 scores ${g}, no more than ${prev}`);
      prev = g;
    }
    const slowest = play(p, follow(route.taps, (n) => { const e = route.taps[n]!; return from!.some((f, k) => hole[k] === e.a && e.t >= f && e.t < to![k]! && e.t - f > A.quickFullTicks); }));
    ok(slowest.g.score <= 200 && whackAgreedScore(slowest.s).quick <= whackAgreedScore(best.s).quick, `${name}: leaving the slow targets doesn't raise the quick part`);

    // Around a switch, on the first gopher of each kind that is up across one.
    const until = (t: number) => { let s = s0; while (s.tick < t) s = game.step(s, null); return s; };
    const next = at.findIndex((t, k) => from![k]! > t && flips.includes(from![k]!));
    if (next >= 0) {
      const f = from![next]!;
      const early = game.step(until(f - 2), tapAt(f - 1, hole[next]!));
      ok(early.wrong === 1 && early.hits === 0 && early.status[next] === WHACK_STATUS_UP, `${name}: a tap one tick before the switch costs a wrong hat and leaves the gopher`);
      const again = game.step(early, tapAt(f, hole[next]!));
      ok(again.hits === 1 && again.wrong === 1 && again.status[next] === WHACK_STATUS_HIT, `${name}: and it can still be hit once its colour is on`);
      const atSwitch = game.step(until(f - 1), tapAt(f, hole[next]!));
      ok(atSwitch.hits === 1 && atSwitch.wrong === 0 && atSwitch.ag!.quick === 8, `${name}: a tap on the switch's tick is a hit, its clock starting then`);
      const slow = game.step(until(f + A.quickZeroTicks - 2), tapAt(f + A.quickZeroTicks - 1, hole[next]!));
      ok(slow.hits === 1 && slow.ag!.quick === 0, `${name}: 0.6 s after the switch is a hit with nothing for quickness`);
      if (at[next]! < f - 6) {
        const twice = game.step(game.step(until(f - 4), tapAt(f - 3, hole[next]!)), tapAt(f - 2, hole[next]!));
        ok(twice.wrong === 1, `${name}: a second early tap at once is the same tap`);
      }
    }
    const old = at.findIndex((t, k) => to![k]! > 0 && to![k]! < end[k]! && flips.includes(to![k]!));
    if (old >= 0) {
      const f = to![old]!;
      ok(game.step(until(f - 2), tapAt(f - 1, hole[old]!)).hits === 1, `${name}: the old colour is a hit up to the switch`);
      const after = game.step(until(f - 1), tapAt(f, hole[old]!));
      ok(after.wrong === 1 && after.hits === 0 && after.status[old] === WHACK_STATUS_WRONG, `${name}: and a wrong hat from the switch on`);
    }
    // One mistake of each kind, on a perfect run, at its price; then a double tap.
    const n0 = route.taps[0]!;
    const hog = kind.indexOf(WHACK_BOMB);
    const never = kind.findIndex((k, q) => k !== WHACK_BOMB && !to![q]);
    const spare = [...Array(s0.cols! * s0.rows!).keys()].find((h) => h !== hole[0])!;
    const taps = new Map(route.taps.map((e) => [e.t, e.a]));
    const add = (t: number, h: number) => {
      while (taps.has(t)) t++;
      const m = new Map(taps).set(t, h);
      return play(p, (s) => m.get(s.tick + 1) ?? -1);
    };
    const quickLess = add(3, spare);
    ok(quickLess.s.empty === 1 && quickLess.g.score === 197, `${name}: an empty burrow costs 3 (${quickLess.g.score})`);
    if (hog >= 0) { const r = add(at[hog]! + 5, hole[hog]!); if (r.s.bombs === 1) ok(r.g.score === 195, `${name}: a hedgehog costs 5 (${r.g.score})`); }
    if (never >= 0) { const r = add(at[never]! + 5, hole[never]!); if (r.s.wrong === 1) ok(r.g.score === 197, `${name}: a wrong hat costs 3 (${r.g.score})`); }
    ok(add(n0.t + 1, n0.a).g.score === 200, `${name}: a double tap costs nothing`);
    ok(best.s.schedule.total > 0 && [...Array(9).keys()].every((h) => whackAgreedScore({ ...best.s, hits: 0, ag: { ...best.s.ag!, quick: 0, best: h, streak: h } }).score === 0), `${name}: a streak is worth no points`);
    const mash = play(p, (s) => (s.tick % 6 === 0 ? (s.tick / 6) % (s0.cols! * s0.rows!) : -1));
    ok(mash.g.score === 0, `${name}: tapping every burrow in turn scores ${mash.g.score}`);
    // The warning: only in the last two seconds before each switch.
    ok(flips.every((f) => whackWarning({ ...s0, tick: f - 1 }) === f && whackWarning({ ...s0, tick: f - A.warnTicks }) === f && whackWarning({ ...s0, tick: f - A.warnTicks - 1 }) === -1 && whackWarning({ ...s0, tick: f }) === -1), `${name}: each switch is announced for ${A.warnTicks / 60} s`);
  }
  ok(full === SEEDS, `${level}: every deal reaches 200`);
  ok(level === "easy" ? across === 0 : across / SEEDS >= 3 && late / SEEDS >= 2, `${level}: ${(across / SEEDS).toFixed(1)} gophers a run up across a switch`);
  const pct = level === "normal" ? 10 : BONK_PACE_LEVELS[level].hedgehogPct;
  ok(Math.abs((100 * hogs) / pops - pct) < 3, `${level}: ${((100 * hogs) / pops).toFixed(0)} % hedgehogs (${pct} %)`);
  ok(level !== "normal" || fewest >= 60, `normal: Combo king's 60 can be reached on every deal (${fewest} at least)`);
  ok(level !== "expert" || together / SEEDS >= 30, `expert: two targets at once for much of the run (${together / SEEDS} of 360 looks)`);
  ok(whackRoute(WHACK_PROVED_SEED[level], level === "normal" ? null : (BONK_PACE_LEVELS[level] as never)).score === 200, `${level}: the last-resort seed is proved`);
  console.log(`  ${level}: ${full} of ${SEEDS} deals reach 200 (${seeds.size} different; ${(across / SEEDS).toFixed(1)} gophers up across a switch, ${(late / SEEDS).toFixed(1)} of them to wait for; ${fewest} targets at least)`);
}

const help = JSON.stringify(PUZZLE_INSTRUCTIONS.whack);
ok(!/overcharge|diamond|combo/i.test(help) && /Next shows the hat to come and the seconds left/.test(help) && /pointed cone/.test(help), "the help drops Overcharge, diamonds and the combo, and names the countdown and the two hats");
console.log(`${failed ? "FAIL" : "PASS"}: whack-agreed-check ${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
