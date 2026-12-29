/**
 * Pull!'s agreed gameplay changes (22 Dec 2026, clayRev 14; docs/gameplay/games/clayshoot.md).
 *
 *  1. clayRev none to 13 deal and grade exactly as main did (fixtures/clayshoot-rev13-legacy.json).
 *  2. Every level's deal is 200 through gradeAnswer at a person's pace (CLAY_AGREED: a third of a second to react, a fifth
 *     between shots, 0.6 s to reload), whichever clay of each pair is shot first; the birds fly in the same replay.
 *  3. The schedule: the level's clays mixed, no lull past six seconds, every clay in the sky for its whole full window;
 *     the windows are the deal's and never move.
 *  4. The gun: a reload with two shells, or during a reload, is nothing; a shot during a reload is nothing; a pull on an
 *     empty gun costs. A clay in front of a bird takes the shot; a bird is counted once.
 *  5. Points: 150 for the share hit, 30 for the mean reaction, 20 for accuracy; an untouched run is 0; no gold, streak,
 *     pair bonus or Overcharge.
 *  6. Reloading after every single doesn't dominate: on Easy and Normal, where singles fly, it loses to reading the sign.
 *  7. The sign, the help and the results text.
 *
 *   bun scripts/clayshoot-agreed-check.ts
 */
import { createHash } from "node:crypto";
import legacy from "./fixtures/clayshoot-rev13-legacy.json";
import { generatePuzzle } from "../src/lib/duel/generate.server";
import { gradeAnswer } from "../src/lib/duel/gradeAnswer.server";
import { withSeededRandom } from "../src/lib/duel/random";
import { pinSpeedPreAgreed } from "../src/lib/duel/speedGameplay";
import { PUZZLE_INSTRUCTIONS } from "../src/lib/duel/instructions";
import { encodeClayRun } from "../src/lib/duel/clayShoot";
import { clayRoute, CLAY_PROVED_SEED } from "../src/lib/duel/clayDeal.server";
import { PULL_AGREED_LEVELS } from "../src/lib/levels/speedLevels";
import { nextSign } from "../src/puzzles/clayShoot";
import {
  clayAgreedCredit, clayAgreedScore, clayBarrelOf, clayCheckpoint, clayGameFor, clayNextGroup, clayOffShots, clayTallFlight, clayWorldH,
  CLAY_AGREED, CLAY_AGREED_NORMAL, CLAY_BIRD_FLYING, CLAY_CHECKPOINT_INTERVAL, CLAY_FLYING, CLAY_HIT, CLAY_INPUT_RELOAD, CLAY_INPUT_SHOT, CLAY_RELOAD_TICKS, CLAY_RUN_TICKS, type ClayState,
} from "../src/lib/arcade/clayShoot";
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import type { ClayShootPuzzleData } from "../src/lib/duel/types";

type Lv = "easy" | "normal" | "hard" | "expert";
const LEVELS = ["easy", "normal", "hard", "expert"] as const;
let passed = 0;
let failed = 0;
const ok = (cond: boolean, label: string) => {
  if (cond) passed++;
  else if (++failed <= 30) console.log(`  FAIL ${label}`);
};
const digest = (v: unknown) => createHash("sha256").update(JSON.stringify(v, (k, x) => (k === "replayMs" ? undefined : x))).digest("hex").slice(0, 16);
const deal = (seed: number, level: Lv) => withSeededRandom(seed, () => generatePuzzle("clayshoot", { bankSeed: seed, ...(level === "normal" ? {} : { level }) } as never)) as unknown as ClayShootPuzzleData;
const shot = (t: number, x: number, y: number): ArcadeInputEvent => ({ t, k: CLAY_INPUT_SHOT, a: Math.round(x), b: Math.round(y), c: 0, d: 0 });
const reload = (t: number): ArcadeInputEvent => ({ t, k: CLAY_INPUT_RELOAD, a: 0, b: 0, c: 0, d: 0 });

/** Plays a deal through the server's grade: `pick` gives the input for the next tick, or null. */
function play(p: ClayShootPuzzleData, pick: (s: ClayState) => ArcadeInputEvent | null) {
  const game = clayGameFor(p.clayRev, p.pullLevel);
  let s = game.init(p.seed);
  const events: ArcadeInputEvent[] = [];
  const checkpoints: ReturnType<typeof clayCheckpoint>[] = [];
  while (!game.isOver(s)) {
    const input = pick(s);
    if (input) events.push(input);
    s = game.step(s, input);
    if (s.tick % CLAY_CHECKPOINT_INTERVAL === 0) checkpoints.push(clayCheckpoint(s));
  }
  const g = gradeAnswer(p as never, encodeClayRun({ seed: p.seed, claimedScore: game.score(s), events, endTick: s.tick, checkpoints }, p.clayRev), 0, undefined, 0);
  return { s, g };
}
const follow = (inputs: readonly ArcadeInputEvent[]) => {
  const at = new Map(inputs.map((e) => [e.t, e]));
  return (s: ClayState) => at.get(s.tick + 1) ?? null;
};

/* 1. The older stamps, on the recorder's own bot. */
function legacyBot(run: number) {
  return (s: ClayState): ArcadeInputEvent | null => {
    const t = s.tick + 1;
    const gun = clayBarrelOf(s);
    if (gun && gun.sh === 0 && gun.rl < 0 && run !== 4) return reload(t);
    if (t % (9 + run * 5)) return null;
    const i = s.status.indexOf(CLAY_FLYING);
    const b = run % 3 === 2 ? (s.birdStatus ?? []).indexOf(CLAY_BIRD_FLYING) : -1;
    const x = b >= 0 ? s.birdX![b]! / 256 : i >= 0 ? s.x[i]! / 256 + run * 3 : 180;
    const y = b >= 0 ? s.birdY![b]! / 256 : i >= 0 ? s.y[i]! / 256 : 200;
    return shot(t, Math.max(0, Math.min(360, Math.round(x))), Math.max(0, Math.min(clayWorldH(s), Math.round(y))));
  };
}
const legacyGrades = (p: ClayShootPuzzleData) => digest(Array.from({ length: 6 }, (_, run) => play(p, legacyBot(run)).g));
pinSpeedPreAgreed(true);
for (const [level, seed, dealt, graded] of legacy.rows as [Lv, number, string, string][]) {
  const p = deal(seed, level);
  ok(digest(p) === dealt, `${level} ${seed}: clayRev 13 deals as before`);
  ok(legacyGrades(p) === graded, `${level} ${seed}: clayRev 13 grades as before`);
}
const helpBefore = JSON.stringify(PUZZLE_INSTRUCTIONS.clayshoot);
pinSpeedPreAgreed(false);
for (const [rev, seed, graded] of legacy.old as [number, number, string][]) ok(legacyGrades({ type: "clayshoot", seed, ...(rev > 1 ? { clayRev: rev } : {}) }) === graded, `clayRev ${rev} ${seed} grades as before`);

const A = CLAY_AGREED;
const PLAN = { ...PULL_AGREED_LEVELS, normal: CLAY_AGREED_NORMAL };
const SEEDS = process.env["CHECKS_FULL"] === "1" ? 300 : 60;
const until = (p: ClayShootPuzzleData, t: number, from?: ClayState) => {
  const game = clayGameFor(p.clayRev, p.pullLevel);
  let s = from ?? game.init(p.seed);
  while (s.tick < t) s = game.step(s, null);
  return s;
};
let inFront = 0;
let birdShots = 0;
for (const level of LEVELS) {
  const plan = PLAN[level];
  let full = 0, eagerLoss = 0, eagerWins = 0, quickSingles = 0, mixed = 0;
  for (let n = 0; n < SEEDS; n++) {
    const seed = 83_000 + n * 7919;
    const p = deal(seed, level);
    const name = `${level} ${seed}`;
    const lv = p.pullLevel ?? null;
    const game = clayGameFor(p.clayRev, lv);
    const s0 = game.init(p.seed);
    ok(JSON.stringify(lv) === (level === "normal" ? "null" : JSON.stringify(PULL_AGREED_LEVELS[level])), `${name}: the level's own clays are stored`);
    const { launch, side, launchY, vx, vy, kind, full: win } = s0.schedule;
    const groups = s0.ag!.groups;
    ok(p.clayRev === 15 && !s0.dp && !s0.oc && !s0.sb && kind.every((k) => k === 0), `${name}: clayRev 15, no gold, streak or Overcharge`);
    const sizes = groups.map((g) => g.length);
    const count = (size: number) => sizes.filter((x) => x === size).length;
    ok(launch.length === plan.clays && count(1) === plan.singles && count(2) === plan.groups.filter((x) => x === 2).length && count(3) === plan.groups.filter((x) => x === 3).length, `${name}: ${plan.clays} clays in the level's groups`);
    if (sizes.join() !== [...sizes].sort((a, b) => a - b).join()) mixed++;
    const gaps = groups.slice(1).map((g, k) => launch[g[0]!]! - launch[groups[k]!.at(-1)!]!);
    ok(gaps.every((x) => x >= A.quickGap[0] && x <= A.longestGap) && CLAY_RUN_TICKS - launch.at(-1)! >= A.lastSpare, `${name}: no lull past ${A.longestGap / 60} s, and the last clay has time to fly`);
    quickSingles += gaps.filter((x) => x <= A.quickGap[1]).length;
    ok(launch.every((t, i) => {
      const f = clayTallFlight(side[i]!, launchY[i]!, vx[i]!, vy[i]!, s0.body);
      return f.from >= 0 && f.from <= 12 && t + f.to >= win![i]!;
    }), `${name}: every clay is in the sky for its whole full window`);
    ok(groups.every((g) => g.length < 2 || win![g[0]!] === win![g[1]!]), `${name}: both clays of a pair share one window`);
    ok(groups.every((g) => g.length < 3 || launch[g[2]!]! - launch[g[1]!]! >= A.reactTicks + A.moveTicks + CLAY_RELOAD_TICKS - A.reactTicks), `${name}: a triple's third clay leaves time to reload`);
    if (level === "hard") ok(groups.every((g) => side[g[0]!] !== side[g[1]!] && Math.abs(launchY[g[0]!]! - launchY[g[1]!]!) >= PULL_AGREED_LEVELS.hard.fly.heightGap), `${name}: every pair crosses at different heights`);

    // The proof, both orders, through the server.
    const route = clayRoute(p.seed, lv);
    const shots = route.inputs.filter((e) => e.k === CLAY_INPUT_SHOT);
    ok(shots.every((e, k) => !k || e.t - shots[k - 1]!.t >= A.moveTicks), `${name}: the proof keeps a person's pace`);
    const best = play(p, follow(route.inputs));
    const other = play(p, follow(clayRoute(p.seed, lv, true).inputs));
    if (best.g.score === 200 && other.g.score === 200) full++;
    else ok(false, `${name}: the proof scores ${best.g.score} and ${other.g.score}`);
    ok((best.g.extra as { flagged: boolean }).flagged === false, `${name}: the server replay agrees with the phone`);
    ok(JSON.stringify(best.s.schedule) === JSON.stringify(s0.schedule), `${name}: no window moved`);
    const idle = play(p, () => null);
    ok(idle.g.score === 0 && idle.s.missed === plan.clays, `${name}: an untouched run is 0, every clay gone by the end`);
    const eager = clayRoute(p.seed, lv, false, true).score;
    if (eager < best.g.score) eagerLoss++;
    if (eager > best.g.score) eagerWins++;

    // Shooting fewer clays never helps.
    let prev = 201;
    for (const share of [0, 1, 2, 4]) {
      const some = route.inputs.filter((e, k) => e.k !== CLAY_INPUT_SHOT || k % 8 >= share);
      const g = play(p, follow(some)).g.score;
      ok(g <= prev, `${name}: leaving ${share} shots in 8 scores ${g}, no more than ${prev}`);
      prev = g;
    }

    if (n >= 12) continue;
    // The gun.
    const start = until(p, 5);
    ok(clayBarrelOf(game.step(start, reload(6)))!.rl === -1, `${name}: a reload with two shells does nothing`);
    const one = game.step(start, shot(6, 180, 5));
    ok(clayBarrelOf(one)!.sh === 1 && clayOffShots(one) === 1, `${name}: a shot at the empty sky is one wasted shot`);
    const loading = game.step(one, reload(7));
    ok(clayBarrelOf(loading)!.rl === 7 + CLAY_RELOAD_TICKS, `${name}: a reload starts with one shell left`);
    const twice = game.step(game.step(loading, reload(8)), shot(9, 180, 5));
    ok(clayBarrelOf(twice)!.rl === 7 + CLAY_RELOAD_TICKS && clayOffShots(twice) === 1 && twice.shots === 1, `${name}: a reload or a shot during a reload does nothing and costs nothing`);
    ok(clayBarrelOf(until(p, 7 + CLAY_RELOAD_TICKS, twice))!.sh === 2, `${name}: both shells ${CLAY_RELOAD_TICKS / 60} s later`);
    const dry = game.step(game.step(one, shot(7, 180, 5)), shot(8, 180, 5));
    ok(clayBarrelOf(dry)!.dry === 1 && clayOffShots(dry) === 3, `${name}: a pull on an empty gun is wasted too`);

    // The windows, on the first clay: full at its last tick, one less after, nothing at the fade's end.
    const c0 = groups[0]![0]!;
    const hitAt = (t: number) => {
      const s = until(p, t - 1);
      if (s.status[c0] !== CLAY_FLYING) return null;
      const after = until(p, t);
      const x = after.x[c0]! / 256, y = after.y[c0]! / 256;
      // Only where the clay is still in the sky and no other clay is as near.
      if (x < 0 || x > 360 || y < 0 || y > 680 || after.status.some((st, i) => i !== c0 && st === CLAY_FLYING && Math.hypot(after.x[i]! / 256 - x, after.y[i]! / 256 - y) < 32)) return null;
      return game.step(s, shot(t, after.x[c0]! / 256, after.y[c0]! / 256));
    };
    for (const [t, credit] of [[win![c0]!, A.fadeTicks], [win![c0]! + 1, A.fadeTicks - 1], [win![c0]! + A.fadeTicks, 0]] as const) {
      const s = hitAt(t);
      if (s) ok(s.hits === 1 && s.ag!.quick === credit, `${name}: a hit ${t - win![c0]!} ticks past the full window earns ${credit}`);
    }

    // The birds: a clay in front takes the shot, else the bird is counted once and never also as wasted.
    let s = s0;
    let tried = 0;
    while (!game.isOver(s) && tried < 3) {
      const ahead = game.step(s, null);
      const bird = ahead.birdStatus!.findIndex((st, i) => st === CLAY_BIRD_FLYING && ahead.birdX![i]! > 0 && ahead.birdX![i]! < 360 * 256 && ahead.birdY![i]! > 0 && ahead.birdY![i]! < 680 * 256);
      if (bird >= 0 && s.tick % 7 === 0) {
        const bx = ahead.birdX![bird]! / 256, by = ahead.birdY![bird]! / 256;
        const near = ahead.status.some((st, i) => st === CLAY_FLYING && Math.hypot(ahead.x[i]! / 256 - Math.round(bx), ahead.y[i]! / 256 - Math.round(by)) <= s0.body!.r);
        const after = game.step(s, shot(s.tick + 1, bx, by));
        if (near) {
          inFront++;
          tried++;
          ok(after.hits === 1 && after.birdHits === 0 && clayOffShots(after) === 0, `${name}: a clay in front of a bird takes the shot`);
        } else if (birdShots < 200) {
          birdShots++;
          ok(after.hits === 0 && after.birdHits === 1 && clayOffShots(after) === 0, `${name}: a bird is counted once, never as a wasted shot too`);
        }
      }
      s = ahead;
    }

    // The sign names the next group whole, before any of it flies.
    const sign = clayNextGroup(until(p, launch[groups[1]![0]!]! - 1))!;
    ok(sign.size === groups[1]!.length && sign.sides.join() === groups[1]!.map((i) => side[i]).join(), `${name}: the sign shows the next group's size and sides`);
    ok(/^Next [123]: (left|right)(, (left|right)){0,2}$/.test(nextSign(s0)) && nextSign(best.s) === "No more clays", `${name}: the sign reads "${nextSign(s0)}"`);
  }
  ok(full === SEEDS, `${level}: 200 on ${full} of ${SEEDS} deals`);
  ok(mixed > SEEDS * 0.9 || level === "hard", `${level}: groups are mixed (${mixed})`);
  if (plan.singles) ok(quickSingles > 0 && eagerWins === 0 && eagerLoss > 0, `${level}: reloading after every single never beats reading the sign (loses ${eagerLoss}, wins ${eagerWins})`);
  ok(play({ type: "clayshoot", clayRev: 15, seed: CLAY_PROVED_SEED[level], ...(level === "normal" ? {} : { pullLevel: structuredClone(PULL_AGREED_LEVELS[level]) }) }, follow(clayRoute(CLAY_PROVED_SEED[level], level === "normal" ? null : PULL_AGREED_LEVELS[level]).inputs)).g.score === 200, `${level}: the kept seed is 200`);
  console.log(`  ${level}: ${full} of ${SEEDS} deals reach 200; reloading after every single loses points on ${eagerLoss}`);
}
ok(inFront > 5 && birdShots > 50, `birds met: ${inFront} behind a clay, ${birdShots} alone`);

/* 5. The points, worked out here. */
const made = (n: number, hits: number, quick: number, off: number, birds: number) =>
  clayAgreedScore({ status: new Array(n).fill(0).map((_, i) => (i < hits ? CLAY_HIT : 3)), hits, shots: hits + birds + off, birdHits: birds, ag: { groups: [], quick }, sh: 2, rl: -1, dry: 0 } as unknown as ClayState);
for (const n of [20, 25, 30, 36]) for (let hits = 0; hits <= n; hits++) for (const q of [0, 0.37, 1]) for (const [off, birds] of [[0, 0], [1, 0], [0, 1], [2, 1], [9, 4]] as const) {
  const quick = Math.floor(hits * A.fadeTicks * q);
  const d = made(n, hits, quick, off, birds);
  const want = hits ? Math.floor((150 * hits) / n + (30 * quick) / (n * A.fadeTicks) + 0.5 + 1e-9) + Math.max(0, 20 - 4 * off - 8 * birds) : 0;
  ok(d.score === want && d.hits + d.quick + d.accuracy === d.score && d.quick >= 0 && d.score <= 200, `${hits} of ${n}, credit ${quick}, ${off} wasted, ${birds} birds: ${d.score}, want ${want}`);
}
ok(clayAgreedCredit(100, 100) === 24 && clayAgreedCredit(112, 100) === 12 && clayAgreedCredit(124, 100) === 0 && clayAgreedCredit(10, 100) === 24, "the credit falls evenly over 0.4 s");

/* 7. The words. */
const help = JSON.stringify(PUZZLE_INSTRUCTIONS.clayshoot);
ok(/Overcharge/.test(helpBefore) && !/Overcharge|streak|[Gg]old|[Dd]ouble/.test(help), "the help leaves out Overcharge, streaks, gold clays and doubles");
const p = deal(4242, "normal");
const half = play(p, (s) => legacyBot(1)(s));
const lines = JSON.stringify((half.g.extra as { reveal?: unknown }).reveal);
ok(/accuracy/.test(lines) && !/Overcharge|streak|Gold/.test(lines), `the results name the three parts (${lines})`);

console.log(failed ? `FAIL clayshoot-agreed: ${failed} of ${passed + failed} checks failed` : `PASS clayshoot-agreed: ${passed} checks`);
process.exit(failed ? 1 : 0);
