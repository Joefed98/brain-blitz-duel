/**
 * Roofbound, the lava sprint (flipRev 19, 1 Jan 2027; docs/arcade-standard/flip.md "flipRev 19").
 *  1. Rooms deal it at every level from its own proved deal, with its best run and its 90 second clock; the pin still deals flipRev 18.
 *  2. EVERY dealt cave, both ways round, scores exactly 200, unflagged, through the server's grade, from its stored proved run.
 *  3. The sim: whole numbers only, the same run twice is the same sprint, and today's sprints as recorded (so a later change to flipRev 19
 *     is caught).
 *  4. Caves are dealt: no two the same, every kind of stretch in an order of its own, never the same twice running, and at every metre of every
 *     dealt cave at least one surface is clear or has only a low bar to slide under.
 *  5. The finger: anywhere on the screen gives the surface drawn there, on every screen the app has; the Captain stands on the surface touched.
 *  6. The skills: the late leap pays more the later it is; a full charge outlives ordinary leaps and a stumble and goes on the first leap at
 *     cracked rock; the slide goes under a bar.
 *  7. Speed climbs while he runs clean; a stumble takes it, a little longer each time, and then leaves him alone for a while.
 *  8. Warnings: every danger glows more than a second and a quarter before he can reach it, at the fastest the best runs ever go.
 *  9. The score: 150 for getting out and up to 50 for time; short of it, below 150 by the way run.
 * 10. The art: what is drawn stands where the sim has it, within 2 px.
 *
 *   bun scripts/flip-race-check.ts [--part=1/4]
 */
import { createHash } from "node:crypto";
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import { FLIP_REV_RACE, FR_INPUT_KIND, FR_MS, FR_RUN, FR_RUN_TICKS, frCheckpoint, frClone, frCoursePoints, frInit, frLateOf, frScore, frStep, type FrState } from "../src/lib/arcade/flipRace";
import { FR_BAR, FR_CRACKED, FR_CRYSTAL, FR_LEVEL_NAMES, FR_LEVELS, FR_M, FR_PARTS, FR_SPIKES, frAhead, frCourse, frDanger, frGround, type FrLevel } from "../src/lib/arcade/flipRaceCourse";
import { frLaneAt, frPoint, FR_DUST, frWay, FR_WARN } from "../src/lib/arcade/flipRaceView";
import { frRowsOf } from "../src/lib/arcade/flipRace.renderer";
import { generateFlip, pinFlipPreRace } from "../src/lib/duel/arcade.server";
import { FLIP_V19_DEAL, flipDealV19 } from "../src/lib/duel/flipDealV19.server";
import { gradeAnswer } from "../src/lib/duel/gradeAnswer.server";
import { FLIP_RACE_TIME_MS, type FlipPuzzleData } from "../src/lib/duel/types";
import { bestRun, bestRuns } from "./flip-race/best";
import { raceAnswer } from "./flip-race/log";

const [part, parts] = (process.argv.find((a) => a.startsWith("--part="))?.slice(7) ?? "1/1").split("/").map(Number) as [number, number];
const first = part === 1;
let checks = 0;
const failures: string[] = [];
const ok = (cond: boolean, label: string): void => {
  checks++;
  if (!cond) failures.push(label);
};
const ev = (t: number, a: number, b: 0 | 1 = 1): ArcadeInputEvent => ({ t, k: FR_INPUT_KIND, a, b, c: 0, d: 0 });
const puzzle = (level: FrLevel, seed: number, best: number): FlipPuzzleData => ({ type: "flip", seed, flipRev: FLIP_REV_RACE, best, timeLimitMs: FLIP_RACE_TIME_MS, ...(level === "normal" ? {} : { level }) });
/** Runs on so many ticks with nobody touching. */
const on = (s: FrState, ticks: number): FrState => {
  for (let i = 0; i < ticks; i++) frStep(s, null);
  return s;
};

/* 1. Rooms. */
if (first)
  for (const level of FR_LEVEL_NAMES) {
    const ask = level === "normal" ? undefined : level,
      p = generateFlip(ask),
      list = FLIP_V19_DEAL[level];
    ok(
      p.flipRev === FLIP_REV_RACE && list.some(([s, b]) => s === (p.seed & ~1) && b === p.best) && p.timeLimitMs === 93_000,
      `rooms: ${level} deals flipRev 19 from its proved deal, with its best run and its 90 second clock (and 3 s of slack)`,
    );
    pinFlipPreRace(true);
    const before = generateFlip(ask);
    pinFlipPreRace(false);
    ok(before.flipRev === 18 && before.best === undefined && before.timeLimitMs === undefined, `rooms: ${level} with flipPreRace pinned deals flipRev 18 as before`);
    ok(list.length === 120 && new Set(list.map(([s]) => s)).size === 120 && list.every(([s]) => (s & 1) === 0), `deal: ${level} has 120 different caves (${list.length})`);
    const dealt = new Set(Array.from({ length: 240 }, (_, i) => flipDealV19(level, i).seed));
    ok(dealt.size === 240, `deal: ${level}'s 120 caves are each dealt either way round (${dealt.size})`);
    ok(list.every(([, b]) => FR_RUN_TICKS - b >= 720), `deal: ${level}'s best runs are all home with 12 s or more to spare (slowest ${(Math.max(...list.map(([, b]) => b)) / 60).toFixed(1)} s)`);
    ok(bestRuns(level).length === list.length && bestRuns(level).every((r, i) => r.seed === list[i]![0] && r.best === list[i]![1]), `deal: ${level} has a stored proved run for every cave`);
  }

/* 2. 200 on every dealt cave, both ways round, through the server's grade; and every number whole on the way. */
let whole = true,
  quick = 0,
  seen = 0;
for (const level of FR_LEVEL_NAMES) {
  let good = 0,
    n = 0;
  const bad: string[] = [];
  for (const [i, { seed: of, best }] of bestRuns(level).entries()) {
    if (i % parts !== part - 1) continue;
    for (const seed of [of, of | 1]) {
      n++;
      const events = bestRun(level, seed),
        r = gradeAnswer(puzzle(level, seed, best), raceAnswer(seed, level, best, events), 0) as { score: number; isCorrect: boolean; extra?: Record<string, unknown> };
      if (r.score === 200 && r.isCorrect && r.extra?.["flagged"] === false && r.extra["finished"] === true) good++;
      else bad.push(`${seed}: ${r.score}`);
    }
    if (i % 8 !== part - 1) continue;
    seen++;
    const s = frInit(of, level, best),
      events = bestRun(level, of);
    let k = 0;
    while (!s.done && s.tick < FR_RUN_TICKS) {
      frStep(s, events[k]?.t === s.tick + 1 ? events[k++]! : null);
      whole &&= Object.values(s).flat().every((v) => typeof v === "string" || Number.isSafeInteger(v));
    }
    quick = Math.max(quick, s.top);
  }
  ok(good === n, `200: ${level}: ${good} of ${n} dealt caves (this part, both ways round) score exactly 200, unflagged, through the server's grade${bad.length ? ` (not: ${bad.slice(0, 4).join(", ")})` : ""}`);
}
ok(seen > 0 && whole, "sim: every number in the state is whole, every tick of the sampled runs");

/* 4. The caves. */
for (const level of FR_LEVEL_NAMES) {
  const orders = new Set<string>(),
    shapes = new Set<string>();
  let kinds = true,
    twice = true,
    vaults = true,
    clear = true;
  for (const [i, [seed]] of FLIP_V19_DEAL[level].entries()) {
    if (i % parts !== part - 1) continue;
    const c = frCourse(seed, level),
      names = c.parts.map((p) => p.kind).filter((k) => k !== "home");
    orders.add(names.join());
    shapes.add(JSON.stringify(c.spans.map((s) => [s.lane, s.z0, s.kind])));
    kinds &&= FR_PARTS.every((k) => names.includes(k));
    twice &&= names.every((k, j) => k !== names[j - 1]);
    vaults &&= names.filter((k) => k === "vault").length >= 3;
    for (let z = 0; z < c.len; z += FR_M) if (![0, 1, 2, 3, 4, 5].some((lane) => (frDanger(seed, level, lane, z)?.kind ?? FR_BAR) === FR_BAR)) clear = false;
  }
  const n = FLIP_V19_DEAL[level].filter((_, i) => i % parts === part - 1).length;
  ok(orders.size > n * 0.9 && shapes.size === n, `caves: ${level}: ${shapes.size} of ${n} different, in ${orders.size} different orders of stretches`);
  ok(kinds && twice && vaults, `caves: ${level}: every kind of stretch is in every cave, the crystal and its rock three times or more, and never the same twice running`);
  ok(clear, `caves: ${level}: at every metre of every dealt cave at least one surface is clear or has only a low bar`);
}

if (first) {
  /* 3. The same run twice, and today's sprints as recorded. */
  const digest = (level: FrLevel, seed: number, best: number): string => {
    const s = frInit(seed, level, best),
      events = bestRun(level, seed),
      out: number[] = [];
    let k = 0;
    while (!s.done && s.tick < FR_RUN_TICKS) {
      frStep(s, events[k]?.t === s.tick + 1 ? events[k++]! : null);
      if (s.tick % 10 === 0 || s.done) out.push(frCheckpoint(s).checksum);
    }
    return createHash("sha256").update(JSON.stringify([out, frScore(s), frCourse(seed, level).spans])).digest("hex").slice(0, 16);
  };
  const RECORDED: Readonly<Record<FrLevel, string>> = { easy: "69915e33735fc615", normal: "731a3520e252df97", hard: "3463d3524dbfd0ab", expert: "878fa6667ca2679f" };
  for (const level of FR_LEVEL_NAMES) {
    const [seed, best] = FLIP_V19_DEAL[level][7]!,
      now = digest(level, seed | 1, best);
    ok(now === digest(level, seed | 1, best), `sim: ${level}: the same run twice is the same sprint`);
    ok(now === RECORDED[level], `sim: ${level}: flipRev 19 runs as it was recorded (${now}, recorded ${RECORDED[level]})`);
  }

  /* 5. The finger. */
  const SIZES = [[320, 470], [375, 560], [390, 729], [430, 800], [768, 940], [1280, 700], [1366, 620]] as const;
  for (const [width, height] of SIZES) {
    const size = { width, height },
      w = frWay(size);
    let inside = true;
    // Every point of the screen: on the inner side of its own surface's edges as seen from the middle.
    for (let x = 1; x < width; x += 7)
      for (let y = 1; y < height; y += 7) {
        const lane = frLaneAt(size, x, y),
          [a, b] = [w.corners[lane]!, w.corners[(lane + 1) % 6]!],
          px = (x - w.cx) / w.k,
          py = (y - w.cy) / w.k,
          turn = (p: readonly number[], q: readonly number[]): number => p[0]! * q[1]! - p[1]! * q[0]!;
        const way = Math.sign(turn(a, b)),
          slack = 1e-6 * Math.hypot(...a) * Math.hypot(px, py) + 1e-6;
        if (way * turn(a, [px, py]) < -slack || way * turn([px, py], b) < -slack) inside = false;
      }
    ok(inside, `finger: ${width}×${height}: every point of the screen gives the surface drawn there`);
    let his = true;
    for (let lane = 0; lane < 6; lane++)
      for (const z of [-2, 0, 4, 15, 40])
        for (const across of [-0.9, 0, 0.9]) {
          const p = frPoint(w, lane, z, across);
          if (p.x > 0 && p.y > 0 && p.x < width && p.y < height && frLaneAt(size, p.x, p.y) !== lane) his = false;
        }
    ok(his, `finger: ${width}×${height}: what is drawn on a surface is touched as that surface, near and far`);
  }
  let lands = true;
  for (let lane = 0; lane < 6; lane++) {
    const s = frInit(2039765270, "normal");
    frStep(s, ev(1, lane));
    frStep(s, ev(2, lane, 0));
    on(s, 30);
    if (s.lane !== lane || s.to !== -1) lands = false;
  }
  ok(lands, "finger: from the gun a tap on any of the six surfaces lands him on that one");

  /* 6. The skills. */
  const pays = Array.from({ length: 24 }, (_, left) => frLateOf(left));
  ok(pays.every((v, i) => i === 0 || v <= pays[i - 1]!) && pays[0] === 1000 && pays[FR_RUN.lateBest] === 1000 && pays[FR_RUN.late]! > 0 && pays[FR_RUN.late + 1] === 0, `skill: the later the leap the bigger the kick, and none before ${FR_RUN.late} ticks (${pays.join(" ")})`);
  {
    // A wall of cracked rock on a dealt cave, with room before it; he is set on its own surface's neighbour a little way short.
    let tried = 0,
      kept = true,
      dashed = true,
      held = true,
      spent = true,
      onFoot = true,
      barred = true,
      under = 0;
    for (const [seed] of FLIP_V19_DEAL.normal) {
      const c = frCourse(seed, "normal");
      for (const rock of c.spans) {
        const lane = (rock.lane + 1) % 6,
          z = rock.z0 - 14 * FR_M;
        if (rock.kind === FR_BAR && under < 60 && !frAhead(seed, "normal", rock.lane, rock.z0 - 12 * FR_M, 11 * FR_M)) {
          const go = (slide: boolean): FrState => {
            const s: FrState = { ...frInit(seed, "normal"), lane: rock.lane, z: rock.z0 - 6 * FR_M, v: 20 * FR_MS };
            frStep(s, slide ? ev(1, rock.lane) : null);
            return on(s, 24);
          };
          if (go(true).hits || go(true).under !== rock.id || !go(false).hits) barred = false;
          under++;
        }
        if (rock.kind !== FR_CRACKED || z < 0 || frAhead(seed, "normal", lane, z, 60 * FR_M) || frAhead(seed, "normal", rock.lane, z, 13 * FR_M)) continue;
        tried++;
        const full: FrState = { ...frInit(seed, "normal"), lane, z, v: 20 * FR_MS, charge: FR_RUN.charge };
        // At a clear surface: an ordinary leap, and the charge is still there.
        const other = [1, 2, 3, 4].map((d) => (rock.lane + 1 + d) % 6).find((l) => l !== rock.lane && !frAhead(seed, "normal", l, z, 60 * FR_M));
        if (other !== undefined) {
          const s = frClone(full);
          frStep(s, ev(1, other));
          on(s, 28);
          if (s.charge !== FR_RUN.charge || s.dashes || s.hits) kept = false;
        }
        // At the rock: a dash, the rock broken, the speed held, the charge spent.
        const d = frClone(full);
        frStep(d, ev(1, rock.lane));
        frStep(d, ev(2, rock.lane, 0));
        for (let i = 0; i < 70 && !d.smashes; i++) frStep(d, null);
        if (d.dashes !== 1 || d.smashes !== 1 || d.hits) dashed = false;
        if (!(d.burn > FR_RUN.burn - 3) || d.v < 28 * FR_MS) held = false;
        if (d.charge > 2000) spent = false;
        // With no charge it is a wall.
        const no = { ...frClone(full), charge: 0 };
        frStep(no, ev(1, rock.lane));
        frStep(no, ev(2, rock.lane, 0));
        on(no, 90);
        if (!no.hits || no.smashes) onFoot = false;
      }
    }
    ok(tried >= 8 && kept, `skill: a full charge is kept through an ordinary leap (${tried} walls of cracked rock tried)`);
    ok(dashed, "skill: with a full charge a leap at cracked rock is a dash that breaks it");
    ok(held && spent, "skill: the smash pays its speed and holds it, and spends the charge");
    ok(onFoot, "skill: with no charge cracked rock is a wall");
    ok(under >= 20 && barred, `skill: a slide goes under a low bar and standing up runs into it (${under} bars)`);
  }

  /* 7. Speed, and the stumble. */
  {
    const seed = FLIP_V19_DEAL.normal[3]![0];
    const runs = (["rock", "crystal"] as const).map((g) => {
      const c = frCourse(seed, "normal");
      // The longest clear stretch of that ground.
      let best = { lane: 0, z: 0, len: 0 };
      for (let lane = 0; lane < 6; lane++)
        for (let z = 40 * FR_M, from = z; z < c.len; z += FR_M) {
          const q = frGround(seed, "normal", lane, z);
          if (frDanger(seed, "normal", lane, z) || (g === "rock" ? q !== null : q?.kind !== FR_CRYSTAL)) from = z + FR_M;
          else if (z - from > best.len) best = { lane, z: from, len: z - from };
        }
      const s: FrState = { ...frInit(seed, "normal"), lane: best.lane, z: best.z, v: 10 * FR_MS },
        speeds: number[] = [];
      while (s.z < best.z + best.len - 2 * FR_M && speeds.length < 300) {
        frStep(s, null);
        speeds.push(s.v);
      }
      return speeds;
    });
    ok(runs.every((v) => v.length > 40 && v.every((x, i) => i === 0 || x >= v[i - 1]!)), "speed: on clear rock and on crystal he only ever gets faster");
    ok(Math.max(...runs[1]!) > Math.max(...runs[0]!), "speed: crystal carries him faster than rock");
    const s = frInit(seed, "normal"),
      falls: number[] = [];
    let again = true,
      from = 0;
    while (s.tick < FR_RUN_TICKS && !s.done) {
      const was = s.hits,
        before = s.safe;
      frStep(s, s.tick === 0 ? ev(1, s.lane) : s.tick === 1 ? ev(2, s.lane, 0) : null);
      if (s.hits > was) {
        if (before > 1) again = false;
        falls.push(s.hold);
        from = s.v;
        if (from > 4 * FR_MS) again = false;
      }
    }
    ok(falls.length > 6 && falls[0] === FR_RUN.hold && falls.every((h, i) => h === Math.min(FR_RUN.holdMost, FR_RUN.hold + i * FR_RUN.holdMore)), `stumble: half a second, then 0.15 s more each time up to 1.5 s (${falls.slice(0, 9).join(" ")} ticks)`);
    ok(again, "stumble: it takes his speed, and nothing touches him again until he has been left alone a while");
    ok(!s.done && frScore(s) > 20 && frScore(s) < 149, `stumble: a run that hits everything is never out, and still scores by how far (${frScore(s)})`);
  }

  /* 9. The score. */
  {
    const [seed, best] = FLIP_V19_DEAL.hard[0]!,
      len = frCourse(seed, "hard").len,
      at = (over: Partial<FrState>): FrState => ({ ...frInit(seed, "hard", best), acted: 1, tick: FR_RUN_TICKS, ...over });
    ok(frScore(at({ z: len, done: best })) === 200 && frScore(at({ z: len, done: FR_RUN_TICKS })) === 150, "score: 200 at the best run, 150 on the last tick");
    ok(frScore(at({ z: len })) === 149 && frScore(at({ z: Math.floor(len / 2) })) === 74, "score: short of the way out it is the share of the way, 149 at most");
    ok(Array.from({ length: 60 }, (_, i) => frCoursePoints(at({ z: Math.floor((len * i) / 60) }))).every((v, i, a) => i === 0 || v >= a[i - 1]!), "score: further is never worth less");
    ok(frScore(frInit(seed, "hard", best)) === 0, "score: a run nobody ran scores nothing");
  }
  ok(FR_LEVEL_NAMES.every((l, i, a) => i === 0 || (FR_LEVELS[l].length > FR_LEVELS[a[i - 1]!].length && FR_LEVELS[l].bright > FR_LEVELS[a[i - 1]!].bright && FR_LEVELS[l].gap < FR_LEVELS[a[i - 1]!].gap && FR_LEVELS[l].shut >= FR_LEVELS[a[i - 1]!].shut)), "levels: each is longer, faster and tighter than the one before");

  /* 10. The art. */
  const size = { width: 390, height: 729 },
    w = frWay(size);
  let off = 0;
  for (const [seed] of FLIP_V19_DEAL.expert.slice(0, 10))
    for (const s of frCourse(seed, "expert").spans) {
      if (s.kind < FR_SPIKES || s.kind === FR_BAR || s.kind === FR_CRACKED) continue;
      const rows = frRowsOf(s),
        px = (a: number, b: number): number => Math.hypot(frPoint(w, s.lane, a).x - frPoint(w, s.lane, b).x, frPoint(w, s.lane, a).y - frPoint(w, s.lane, b).y);
      // The first and the last row, seen from two metres short of each: where he runs into it.
      off = Math.max(off, px(2, 2 + rows[0]! - s.z0 / FR_M), px(2, 2 + rows.at(-1)! - s.z1 / FR_M));
    }
  ok(off <= 2, `art: a bed of teeth begins and ends where the sim has it, within 2 px (${off.toFixed(2)})`);
}
/* 8. Warnings. */
ok((Math.min(FR_WARN, FR_DUST) * 65536) / ((quick * 60) / 256) >= 1.25, `warnings: the glow begins ${FR_WARN} m off and a boulder's dust ${FR_DUST} m off: ${((Math.min(FR_WARN, FR_DUST) * 65536) / ((quick * 60) / 256)).toFixed(2)} s at the fastest the best runs ever go (${(quick / FR_MS).toFixed(0)} m/s)`);

if (failures.length) {
  console.error(`flip-race-check: FAIL (${failures.length} of ${checks})`);
  for (const f of failures) console.error(`  ✗ ${f}`);
  process.exit(1);
}
console.log(`flip-race-check: PASS (${checks} checks${parts > 1 ? `, part ${part}/${parts}` : ""})`);
