/**
 * Grappler, the race through the forest (swingRev 24, 2 Jan 2027; docs/arcade-standard/swing.md "swingRev 24").
 *  1. Rooms deal it at every level from its own proved deal, with its best run; the pin still deals swingRev 23.
 *  2. EVERY dealt course scores exactly 200, unflagged, through the server's grade, from its stored proved run.
 *  3. The sim: whole numbers only, the same run twice is the same race, and today's races as recorded (so a later change to swingRev 24
 *     is caught).
 *  4. Courses are dealt: no two the same, three heights and every kind of hold on each.
 *  5. How it feels: he never jumps from one place to another, the camera never jerks, and he is in the picture from start to flag.
 *  6. The skills: a pull at the bottom is speed and at the top is not; the wheel's gold is long enough to see, and a lift anywhere in it
 *     throws him on; a kick is best at once; a leap is best at the edge; the ground is safe and far too slow to win on.
 *  7. The river: all his speed gone and a hold that grows; the pterodactyl never reaches the ground.
 *  8. The score: 150 for the flag and up to 50 for time; short of it, below 150 by the way covered.
 *  9. The art: banks, branches, trunks, gates and rings are drawn where the sim has them, within 2 px.
 * 10. The thumb: a small drift is not a pull, a catch starts from no pull, a full drag is a full pull, near the screen's foot too.
 * 11. Three strengths of player on dealt courses: a master well home and scoring 185 or more as a rule, a good player home about on the
 *     clock, a beginner most of the way.
 *
 *   bun scripts/grappler-race-check.ts [--part=1/4]
 */
import { createHash } from "node:crypto";
import { grCourse, GR_LOW, GR_MID, GR_SLIDE, GR_TOP, GR_UP, GR_WHEEL, type GrCourse } from "../src/lib/arcade/grapplerCourse";
import { GR_LEVEL_NAMES, type GrLevel } from "../src/lib/arcade/grapplerLevels";
import {
  GR_AIR, GR_HELD, GR_MOVE as M, GR_PLANT, GR_PULL, GR_RAD, GR_ROPE, GR_RUN, GR_RUN_TICKS, grAlong, grCheckpoint, grClone, grCoursePoints, grGold, grInit, grRingX, grScore, grStep, grTarget, SWING_REV_FOREST, type GrState,
} from "../src/lib/arcade/grapplerRace";
import { GR_TALL, grFrame, grMemory, grScene, grX, grY } from "../src/lib/arcade/grapplerRace.renderer";
import { GR_INTRO_SEED } from "../src/lib/arcade/grapplerRaceIntro";
import { generateSwing, pinSwingPreForest } from "../src/lib/duel/arcade.server";
import { gradeAnswer } from "../src/lib/duel/gradeAnswer.server";
import { SWING24_DEAL, swingDeal24 } from "../src/lib/duel/swingDeal24.server";
import type { SwingPuzzleData } from "../src/lib/duel/types";
import { grControls } from "../src/puzzles/grapplerRace";
import { drawRecorder } from "./draw-recorder";
import { runAnswer, unpackRun } from "./grappler/log";
import { play, thinker, thumb, type Who } from "./grappler/players";
import { proofs } from "./grappler/proofs";

const [part, parts] = (process.argv.find((a) => a.startsWith("--part="))?.slice(7) ?? "1/1").split("/").map(Number) as [number, number];
const first = part === 1, U = 256;
let checks = 0;
const failures: string[] = [];
const ok = (cond: boolean, label: string): void => {
  checks++;
  if (!cond) failures.push(label);
  if (process.argv.includes("--say")) console.log(cond ? "ok  " : "FAIL", label);
};
const puzzle = (level: GrLevel, seed: number, best: number): SwingPuzzleData => ({ type: "swing", seed, swingRev: SWING_REV_FOREST, best, ...(level === "normal" ? {} : { level }) });

/* 1. Rooms. */
if (first) {
  for (const level of GR_LEVEL_NAMES) {
    const ask = level === "normal" ? undefined : level, p = generateSwing(ask), list = SWING24_DEAL[level];
    ok(p.swingRev === SWING_REV_FOREST && list.some(([s, b]) => s === p.seed && b === p.best), `rooms: ${level} deals swingRev 24 from its proved deal, with its best run`);
    pinSwingPreForest(true);
    const old = generateSwing(ask);
    pinSwingPreForest(false);
    ok(old.swingRev === 23 && old.best === undefined, `rooms: ${level} with swingPreForest pinned deals swingRev 23 as before`);
    ok(list.length === 120 && new Set(list.map(([s]) => s)).size === 120, `deal: ${level} has 120 different courses (${list.length})`);
    ok(JSON.stringify(swingDeal24(level, 4321)) === JSON.stringify(swingDeal24(level, 4321)), `deal: ${level}'s course is the room seed's`);
    const b = list.map(([, v]) => v);
    ok(Math.min(...b) >= 57 * 60 && Math.max(...b) <= 73 * 60, `deal: ${level}'s best runs take 57 to 73 s, what a very good player can match (${(Math.min(...b) / 60).toFixed(1)} to ${(Math.max(...b) / 60).toFixed(1)} s)`);
    ok(proofs(level).length === list.length && proofs(level).every((q, i) => q.seed === list[i]![0] && q.best === list[i]![1]), `deal: ${level} has a stored proved run for every course`);
  }
  ok(GR_INTRO_SEED === SWING24_DEAL.normal[0]![0], "intro: the still's course is the first of Normal's deal");
}

/* 2. 200 on every dealt course, through the server's grade; and 5, how each of those runs moves. */
const most = { step: 0, scrape: 0, cam: 0, camV: 0, hard: 0, ticks: 0 }, shown = { x0: 1, x1: 0 };
let whole = true, seen = 0;
for (const level of GR_LEVEL_NAMES) {
  let good = 0, n = 0;
  const bad: string[] = [];
  for (const [i, p] of proofs(level).entries()) {
    if (i % parts !== part - 1) continue;
    n++;
    const events = unpackRun(p.run), sample = i % 12 === part - 1;
    let was: GrState | null = null;
    const raw = runAnswer(p.seed, level, p.best, events, (s) => {
      if (!sample) return;
      if (s.tick % 7 === 0) whole &&= Object.values(s).every((v) => typeof v === "string" || Number.isSafeInteger(v));
      if (was && s.falls === was.falls) {
        // Pushed clear of brambles he met in the air, he is moved a little beyond his own speed.
        const step = Math.hypot(s.x - was.x, s.y - was.y) / U, met = was.mode === GR_AIR && grCourse(s.seed, s.level).solids.some((b) => Math.abs(s.x - Math.max(b.x0, Math.min(b.x1, s.x))) < 60 * U && Math.abs(s.y - Math.max(b.y0, Math.min(b.y1, s.y))) < 60 * U);
        if (met) most.scrape = Math.max(most.scrape, step);
        else most.step = Math.max(most.step, step);
        most.cam = Math.max(most.cam, Math.abs(s.camX - was.camX) / U);
        most.camV = Math.max(most.camV, Math.abs(s.camV - was.camV) / U);
        most.ticks++;
        if (Math.abs(s.camV - was.camV) > 3.3 * U) most.hard++;
      }
      const at = (s.x - s.camX) / M.view;
      shown.x0 = Math.min(shown.x0, at);
      shown.x1 = Math.max(shown.x1, at);
      was = grClone(s);
    });
    if (sample) seen++;
    const r = gradeAnswer(puzzle(level, p.seed, p.best), raw, 0) as { score: number; isCorrect: boolean; extra?: Record<string, unknown> };
    if (r.score === 200 && r.isCorrect && r.extra?.["flagged"] === false && r.extra["finishTick"] === p.best) good++;
    else bad.push(`${p.seed}: ${r.score}`);
  }
  ok(good === n, `200: ${level}: ${good} of ${n} dealt courses (this part) score exactly 200, unflagged, through the server's grade${bad.length ? ` (not: ${bad.slice(0, 4).join(", ")})` : ""}`);
}
ok(seen > 0 && whole, "sim: every number in the state is whole through the sampled runs");
ok(most.step < 55 && most.scrape < 70, `feel: he never jumps from one place to another: a catch, a throw, a kick and a landing all go on from where he is (${most.step.toFixed(1)} units in a tick at most, ${most.scrape.toFixed(1)} where he scrapes past brambles; the wheel's biggest throw is ${M.fling[3]! / U})`);
ok(most.camV <= M.brake / U && most.hard < most.ticks * 0.005, `feel: the camera never jumps: its speed changes by 3.3 units a tick (1.6 px on a phone) or less, and by ${most.camV.toFixed(2)} at most in the ${most.hard} of ${most.ticks} ticks where he is stopped dead at full speed`);
ok(shown.x0 > 0.01 && shown.x1 < 0.8, `feel: he is always in the picture (${Math.round(shown.x0 * 100)} to ${Math.round(shown.x1 * 100)}% across)`);

/** The recorder, with the one thing more the kept pictures ask it. */
const recorder = (): ReturnType<typeof drawRecorder> => {
  const r = drawRecorder();
  return { ...r, ctx: new Proxy(r.ctx, { get: (o, k) => (k === "getTransform" ? () => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 }) : k === "ellipse" ? (x: number, y: number, rad: number) => r.ctx.arc(x, y, rad, 0, 7) : Reflect.get(o, k)) }) };
};
/** Plays on with a fixed thumb for `n` ticks. */
const hold = (s: GrState, n: number, down: boolean, pull = 0): GrState => {
  for (let i = 0; i < n; i++) thumb(s, down, pull);
  return s;
};
/** Hanging from a ring of a dealt course at an angle (radians) and a speed along the swing (units a tick). */
const hung = (c: GrCourse, level: GrLevel, ring: number, th: number, v: number, len = 300): GrState => {
  const q = c.rings[ring]!, s = grInit(c.seed, level);
  Object.assign(s, { mode: GR_ROPE, ring, ax: q.x, ay: q.y, len: len * U, base: len * U, clear: 9000 * U, th: Math.round(th * GR_RAD), om: Math.round((v * U * GR_RAD) / (len * U)), down: 1, want: 1, count: 1, acted: 1, on: -1, tick: 300 });
  s.x = q.x + Math.round(Math.sin(th) * len * U);
  s.y = q.y + Math.round(Math.cos(th) * len * U);
  s.camX = s.x - M.behind;
  return s;
};

if (first) {
  /* 3. The same run twice, and today's races as recorded. */
  const digest = (level: GrLevel): string => {
    const [seed, best] = SWING24_DEAL[level][7]!, out: number[] = [];
    let end = 0;
    runAnswer(seed, level, best, unpackRun(proofs(level)[7]!.run), (s) => {
      if (s.tick % 10 === 0 || s.done) out.push(grCheckpoint(s).checksum);
      end = grScore(s);
    });
    return createHash("sha256").update(JSON.stringify([out, end])).digest("hex").slice(0, 16);
  };
  const RECORDED: Readonly<Record<GrLevel, string>> = { easy: "38e44a213979b4db", normal: "c06a4ed2d7c1a902", hard: "99b4c77ece152e00", expert: "cef760dbc28075c8" };
  for (const level of GR_LEVEL_NAMES) {
    const a = digest(level);
    ok(a === digest(level), `sim: ${level}: the same run twice is the same race`);
    ok(a === RECORDED[level], `sim: ${level}: the race plays and scores as recorded on 2 Jan 2027 (${a})`);
  }

  /* 4. The courses. */
  for (const level of GR_LEVEL_NAMES) {
    const all = SWING24_DEAL[level].map(([seed]) => grCourse(seed, level));
    const open = new Set(all.map((c) => c.rings.slice(0, 6).map((q) => `${q.x >> 12},${q.y >> 12}`).join(" "))), whole2 = new Set(all.map((c) => c.rings.map((q) => `${q.kind}${q.tier}`).join("")));
    ok(open.size >= 118 && whole2.size === all.length, `courses: ${level}: no two courses run the same way, and they open in ${open.size} different ways of 120`);
    const n = (f: (c: GrCourse) => number): number => Math.min(...all.map(f));
    const tier = (t: number) => n((c) => c.rings.filter((q) => q.tier === t).length);
    ok(tier(GR_TOP) >= 10 && tier(GR_MID) >= 20 && tier(GR_LOW) >= 20 && tier(GR_UP) >= 1, `courses: ${level}: every course has all three heights to swing at, and a way up (at least ${tier(GR_TOP)} high, ${tier(GR_MID)} middle, ${tier(GR_LOW)} low, ${tier(GR_UP)} on the way up)`);
    const kinds = [n((c) => c.rings.filter((q) => q.kind === GR_WHEEL).length), n((c) => c.rings.filter((q) => q.kind === GR_SLIDE).length), n((c) => c.trunks.length), n((c) => c.solids.filter((b) => b.kind === "hang").length), n((c) => c.plats.filter((p) => !p.floor).length), n((c) => c.plats.filter((p) => p.floor).length - 1)];
    ok(kinds.every((v) => v >= 3), `courses: ${level}: every course has wheels, moving vines, trunks to kick, gates, branches and river gaps (at least ${kinds.join(", ")})`);
  }

  /* 6. The skills. */
  const level = "normal" as const, c = grCourse(SWING24_DEAL.normal[0]![0], level), vine = c.rings.findIndex((q) => q.tier === GR_MID && q.kind === 0 && q.x > 4000 * U), wheel = c.rings.findIndex((q) => q.kind === GR_WHEEL);
  // The rope comes in over some ticks, so a pull is started a little before the place it is for.
  const speed = (from: number, pull: number): number => {
    const a = hung(c, level, vine, from, 12), b = grClone(a);
    hold(a, 12, true, pull);
    hold(b, 12, true, 0);
    return (Math.abs(grAlong(a)) - Math.abs(grAlong(b))) / U;
  };
  ok(speed(-0.22, GR_PULL) > 2.2 && speed(0.95, GR_PULL) < 0.4 * speed(-0.22, GR_PULL), `skills: a full pull through the bottom of the swing is worth ${speed(-0.22, GR_PULL).toFixed(1)} units a tick, far up it ${speed(0.95, GR_PULL).toFixed(1)}`);
  {
    // Round and round the wheel, holding: the gold's length each time over, and what a lift anywhere in it does.
    const s = hung(c, level, wheel, -0.9, 11), gold = [0, 0, 0, 0], throws: string[] = [];
    let all = 0, on = 0, pull = 0;
    for (let i = 0; i < 900 && s.mode === GR_ROPE; i++) {
      if (s.th > -0.45 * GR_RAD) pull = GR_PULL;
      thumb(s, true, pull);
      if (!grGold(s)) continue;
      gold[s.turns]!++;
      const turns = s.turns, q = grClone(s);
      all++;
      for (let k = 0; k < 60 && q.mode === GR_ROPE; k++) thumb(q, false);
      if (q.flings === 1 && q.flung === turns && q.vx > 0.7 * M.fling[turns]! && q.vy < 0) on++;
      else throws.push(`${turns}:${(s.th / GR_RAD).toFixed(2)}`);
    }
    ok(s.overs === 4 && s.mode !== GR_ROPE && s.vx < 8 * U, `skills: three times over the top, and then he is out of rope (${s.overs - 1})`);
    ok(gold[1]! >= 26 && gold[2]! >= 18 && gold[3]! >= 12, `skills: the gold lasts ${gold.slice(1).map((g) => (g / 60).toFixed(2)).join(", ")} s: long enough to see, hear and answer`);
    ok(on === all && all > 50, `skills: a lift on any of the gold's ${all} ticks throws him on and up, further each turn${throws.length ? ` (not at ${throws.slice(0, 4).join(" ")})` : ""}`);
    ok(M.fling[1]! < M.fling[2]! && M.fling[2]! < M.fling[3]! && M.fling[1]! > M.fast, "skills: every turn throws him further, and even one is faster than any vine");
  }
  const kicked = (wait: number): GrState => {
    const q = c.trunks[0]!, s = grInit(c.seed, level);
    Object.assign(s, { mode: GR_PLANT, trunk: q.i, x: q.x - M.bark, y: Math.round((q.y0 + q.y1) / 2), plant: 0, edge: 12 * U, acted: 1, on: -1, tick: 300 });
    hold(s, wait, false);
    thumb(s, true);
    return s;
  };
  ok(kicked(1).kicks === 1 && kicked(1).vy < kicked(13).vy - U && kicked(1).vx > kicked(13).vx, `skills: a kick at once goes higher and faster than a late one (${(-kicked(1).vy / U).toFixed(1)} up against ${(-kicked(13).vy / U).toFixed(1)})`);
  {
    const p = c.plats.find((q) => !q.floor && q.i > 0)!, jump = (gap: number): GrState => {
      const s = grInit(c.seed, level);
      Object.assign(s, { mode: GR_RUN, on: p.i, x: p.x1 - gap * U, y: p.y - M.foot, vx: 7 * U, acted: 1, tick: 300 });
      thumb(s, true);
      return s;
    };
    ok(jump(12).leaps === 1 && jump(12).vx > jump(150).vx + U && jump(12).vy < jump(150).vy, "skills: a leap at the very edge goes further than one from the middle");
  }
  /** Runs the ground, hopping whatever is in the way: no vine, no kick, no branch. */
  const walker = (lv: GrLevel, seed: number): GrState => {
    const d = grCourse(seed, lv);
    return play(seed, lv, (s) => {
      if (s.mode !== GR_RUN) return { down: false, pull: 0 };
      const p = d.plats[s.on]!;
      let gap = p.x1 - s.x;
      for (const b of d.solids) if (b.kind === "log" && b.x0 > s.x && b.y1 === p.y) gap = Math.min(gap, b.x0 - s.x - 60 * U);
      return { down: !s.down && gap < 40 * U, pull: 0 };
    });
  };
  const ground = GR_LEVEL_NAMES.flatMap((lv) => SWING24_DEAL[lv].slice(0, 3).map(([seed]) => walker(lv, seed)));
  ok(ground.every((s) => !s.done) && ground.some((s) => s.lands > 5), `skills: the ground alone never gets there: ${Math.round(Math.max(...ground.map((s) => (100 * s.far) / grCourse(s.seed, s.level).finish)))}% of the way at most in 90 s`);

  /* 7. The river and the pterodactyl. */
  const holds: number[] = [];
  {
    const s = grInit(c.seed, level), gap = c.plats.filter((p) => p.floor).sort((a, b) => a.x0 - b.x0);
    for (let i = 0; i < 7; i++) {
      const at = Math.round((gap[1]!.x1 + gap[2]!.x0) / 2);
      Object.assign(s, { mode: GR_AIR, x: at, y: 1140 * U, vx: 9 * U, vy: 9 * U, wait: 0, on: -1, ring: -1, bird: 0 });
      for (let k = 0; k < 30 && s.mode === GR_AIR; k++) grStep(s, null);
      ok(s.mode === GR_HELD && s.vx === 0 && s.vy === 0 && s.x > at, `the river: his speed is gone at once and he climbs out on the far side (fall ${i + 1})`);
      holds.push(s.wait);
    }
  }
  ok(holds.every((h, i) => Math.abs(h - Math.min(90, 30 + 15 * i)) <= 1), `the river: held for half a second, a quarter more each time, never over a second and a half (${holds.map((h) => (h / 60).toFixed(2)).join(", ")} s)`);
  {
    const p = c.plats.filter((q) => q.floor).sort((a, b) => b.x1 - b.x0 - (a.x1 - a.x0))[0]!, s = grInit(c.seed, level);
    Object.assign(s, { mode: GR_RUN, on: p.i, x: p.x0 + 90 * U, y: p.y - M.foot, acted: 1, tick: 300, bird: 1, bx: p.x0 - 200 * U, by: 500 * U });
    for (let k = 0; k < 500 && s.mode === GR_RUN && s.x < p.x1 - 60 * U; k++) grStep(s, null);
    ok(s.birds === 0 && s.falls === 0, "the ground: nothing can catch him there");
  }

  /* 8. The score. */
  const [seed, best] = SWING24_DEAL.normal[0]!, len = grCourse(seed, "normal").finish, end = (over: Partial<GrState>): GrState => ({ ...grInit(seed, "normal", best), acted: 1, tick: GR_RUN_TICKS, ...over });
  ok(grScore(end({ far: len, done: best })) === 200 && grScore(end({ far: len, done: best - 200 })) === 200 && grScore(end({ far: len, done: GR_RUN_TICKS })) === 150, "score: the best run's time or faster is 200, the last moment 150");
  ok([0, 1, 25, 50, 75, 99, 100].every((q) => Math.abs(grCoursePoints(end({ far: Math.floor((len * q) / 100) })) - 1.49 * q) <= 1 && grScore(end({ far: Math.floor((len * q) / 100) })) < 150), "score: short of the flag it is the way covered, below 150 whatever happens");
  ok(grScore(grInit(seed, "normal", best)) === 0, "score: a race nobody touched is nothing");

  /* 9. The art. */
  const px = 2, drawn = { bank: 0, branch: 0, trunk: 0, gate: 0, ring: 0 };
  let worst = 0;
  const by2: Record<string, number> = {};
  const off = (want: number, got: number): number => Math.abs(want - got);
  for (const size of [{ width: 375, height: 615 }, { width: 390, height: 792 }])
    for (let i = 0; i < 60; i++) {
      const s = { ...grInit(seed, "normal", best), tick: 60 + i * 50, x: (900 + i * 740) * U, y: 500 * U, mode: GR_AIR };
      s.camX = s.x - M.behind;
      const r = recorder(), f = grFrame(r.ctx, size, s.camX / U);
      const near = (colour: string, want: readonly [number, number, number, number]): number =>
        Math.min(...r.boxes.filter((b) => b.colour === colour).map((b) => Math.max(off(b.corners[0]!.x, want[0]), off(b.corners[0]!.y, want[1]), off(b.corners[2]!.x, want[2]), off(b.corners[2]!.y, want[3]))), 999);
      grScene(r.ctx, s, grMemory({}, s), { f, clock: 1, him: () => {} });
      const inside = (x0: number, x1: number): boolean => grX(f, x1) > 20 && grX(f, x0) < 370;
      const note = (kind: keyof typeof drawn, by: number): void => {
        drawn[kind]++;
        worst = Math.max(worst, by);
        if (by > px && !by2[kind]) by2[kind] = Math.round(by);
      };
      for (const p of c.plats) {
        if (!inside(p.x0, p.x1)) continue;
        const [a, b, y] = [grX(f, p.x0), grX(f, p.x1), grY(f, p.y)];
        if (p.floor) note("bank", near("#B4EC70", [a + 1, y, b - 1, y + 1.9]));
        else note("branch", near("#FFE57E", [b - Math.min(34, (b - a) * 0.3) + 2, y + 0.8, b - 2, y + 2]));
      }
      for (const q of c.trunks) if (inside(q.x, q.x + 30 * U)) note("trunk", near("#6B4526", [grX(f, q.x), grY(f, q.y0), grX(f, q.x) + 34 * 0.66, grY(f, q.y1)]));
      for (const b of c.solids) {
        if (b.kind === "log" || !inside(b.x0, b.x1)) continue;
        const y = b.kind === "hang" ? grY(f, b.y1) : grY(f, b.y0);
        note("gate", near("#7A1420", b.kind === "hang" ? [grX(f, b.x0) + 1, y - 5, grX(f, b.x1) - 1, y - 0.6] : [grX(f, b.x0) + 1, y + 0.6, grX(f, b.x1) - 1, y + 5]));
      }
      for (const q of c.rings) if (q.kind !== GR_WHEEL && inside(q.x, q.x)) note("ring", Math.min(...r.arcs.filter((a) => a.colour === "#F0A01E").map((a) => Math.hypot(a.x - grX(f, grRingX(s, q)), a.y - grY(f, q.y))), 999));
    }
  ok(worst <= px && Object.values(drawn).every((v) => v >= 10), `art: ${Object.entries(drawn).map(([k, v]) => `${v} ${k}s`).join(", ")} drawn where the sim has them, to ${px} px (worst ${worst.toFixed(2)} px${Object.keys(by2).length ? `: ${JSON.stringify(by2)}` : ""})`);
  ok(GR_TALL * U === 2 * M.foot, "art: he stands as tall as the sim has him, his soles on the sim's ground");
  const view = grFrame(recorder().ctx, { width: 390, height: 792 }, 0);
  ok(Math.round(390 / view.u) === 820 && GR_TALL * view.u >= 62 && grY(view, 0) >= 0 && grY(view, 1150 * U) <= 792, `view: 820 units across (the prototype showed 625), leaves to river at once, and the Captain ${Math.round(GR_TALL * view.u)} px tall on a 390 phone`);

  /* 10. The thumb. */
  const on = hung(c, level, vine, -0.5, 10), air: GrState = { ...grClone(on), mode: GR_AIR, ring: -1 };
  const t = grControls();
  t.size.w = 390;
  t.size.h = 792;
  ok(t.tick(air) === null, "thumb: nothing is said before the first touch");
  t.press(200, 400);
  t.move(430);
  ok(t.tick(air)!.a === 1 && t.tick(air)!.b === 0, "thumb: a hold in the air that drifts is a hold and no pull");
  ok(t.tick(on)!.b === 0, "thumb: a catch starts from no pull, wherever the thumb has got to");
  t.move(436);
  ok(t.tick(on)!.b === 0, "thumb: 6 px of drift on the rope is no pull");
  t.move(430 + 64);
  ok(t.tick(on)!.b === GR_PULL, "thumb: 64 px is a full pull");
  t.move(430 + 200);
  t.tick(on);
  t.move(430 + 200 - 70);
  ok(t.tick(on)!.b <= 0, "thumb: past a full pull the grip comes along, so letting out answers at once");
  const count = t.tick(on)!.c;
  t.lift();
  ok(t.tick(on)!.a === 0, "thumb: a lift lets go");
  t.press(200, 780);
  ok(t.tick(on)!.c === ((count + 1) & 3), "thumb: every press is counted");
  t.move(790);
  t.tick(on);
  t.press(200, 740);
  const low = grControls();
  low.size.w = 390;
  low.size.h = 792;
  low.press(200, 740);
  low.tick(on);
  low.move(780);
  ok(low.tick(on)!.b === GR_PULL, "thumb: near the foot of the screen a shorter drag is a full pull");
  ok(grTarget(air) !== undefined, "thumb: the lit ring is the sim's own");
}

/* 11. Three strengths, on dealt courses (24 a level, the levels shared out between the parts: the table of `scripts/grappler/tune.ts table 24 --dealt`). */
{
  const rows: { who: Who; level: GrLevel; s: GrState }[] = [];
  for (const level of GR_LEVEL_NAMES.filter((_, i) => i % parts === part - 1))
    for (let i = 0; i < 24; i++) {
      const [seed, best] = SWING24_DEAL[level][i]!;
      for (const who of ["master", "good", "beginner"] as const) rows.push({ who, level, s: play(seed, level, thinker(who, seed * 31 + 5), { best }) });
    }
  const of = (who: Who) => rows.filter((r) => r.who === who).map((r) => r.s), mean = (a: number[]) => a.reduce((x, y) => x + y, 0) / a.length, mid = (a: number[]) => [...a].sort((x, y) => x - y)[a.length >> 1]!;
  const m = of("master"), g = of("good"), b = of("beginner"), spare = (a: GrState[]) => mean(a.map((s) => (s.done ? (GR_RUN_TICKS - s.done) / 60 : 0)));
  const far = (s: GrState) => s.far / grCourse(s.seed, s.level).finish;
  ok(m.every((s) => s.done > 0) && spare(m) > 14 && spare(m) < 24, `players: the master is always home, ${spare(m).toFixed(1)} s to spare`);
  ok(mid(m.map(grScore)) >= 185, `players: the master scores ${mid(m.map(grScore))} in the middle (${Math.min(...m.map(grScore))} to ${Math.max(...m.map(grScore))})`);
  ok(g.filter((s) => s.done).length >= g.length * 0.5 && g.every((s) => far(s) > 0.8) && spare(g) < 11, `players: the good player is home in ${g.filter((s) => s.done).length} of ${g.length}, ${spare(g).toFixed(1)} s to spare on the whole`);
  ok(b.filter((s) => s.done).length <= b.length * 0.1 && mean(b.map(far)) > 0.55 && mean(b.map(far)) < 0.9, `players: the beginner gets ${Math.round(100 * mean(b.map(far)))}% of the way, and home in ${b.filter((s) => s.done).length} of ${b.length}`);
}

if (failures.length) {
  for (const f of failures) console.log(`  - ${f}`);
  console.log(`FAIL grappler-race-check: ${failures.length} of ${checks} checks failed`);
  process.exit(1);
}
console.log(`PASS grappler-race-check: ${checks} checks (part ${part} of ${parts})`);
