/**
 * Swerve, the space race (swerveRev 6, 31 Dec 2026; docs/arcade-standard/swerve.md "swerveRev 6").
 *  1. Rooms deal it at every level from its own proved deal, with its best run and its 90 second clock; the pin still deals the
 *     rock field.
 *  2. EVERY dealt course scores exactly 200, unflagged, through the server's grade, from its stored proved run.
 *  3. The sim: whole numbers only, the same run twice is the same race, and today's races as recorded (so a later change to
 *     swerveRev 6 is caught).
 *  4. Courses are dealt: no two the same, many orders of formations, rocks of many sizes, more than one way through, a volume.
 *  5. How it flies: the stick is eased, the nose, course, speed and camera never jump, the camera keeps the ship in the picture
 *     through every roll, flip and drift.
 *  6. The skills: lifting the engine keeps the course and speed; a burn turns far tighter than a powered turn; a roll and a flip
 *     pay by rock and cost in open space; the boost has to be earned.
 *  7. A hit: all speed gone, held for 0.5 s, then a quarter more each time up to 1.5 s.
 *  8. The score: 150 for the finish and up to 50 for time; short of it, below 150 by the way flown.
 *  9. The art: the ship and the rocks are drawn where the sim has them, within 2 px.
 *
 * The same is asked of swerveRev 7 (2 Jan 2027) by swerve-sight-check, which runs this file with `--rev=7`,
 * and of swerveRev 8 (the same day, levels that really differ) by swerve-levels-check with `--rev=8`.
 *
 *   bun scripts/swerve-race-check.ts [--part=1/4] [--rev=7|8]
 */
import { createHash } from "node:crypto";
import {
  svrBody,
  svrCheckpoint,
  svrClone,
  svrCoursePoints,
  svrInit,
  svrScore,
  svrStep,
  SVR_FLIP,
  svrFly,
  SVR_HULL,
  SVR_ROLL_LEFT,
  SVR_BOOST,
  SVR_RUN_TICKS,
  type SvrState,
} from "../src/lib/arcade/swerveRace";
import {
  svrCourse,
  svrSkin,
  SVR_LEVEL_NAMES,
  svrLevels,
  type SvrLevel,
  type SvrRev,
} from "../src/lib/arcade/swerveRaceCourse";
import {
  svrCamera,
  svrNewView,
  svrOutline,
  svrScene,
  svrSee,
  SVR_SHIP_POINTS,
} from "../src/lib/arcade/swerveRace.renderer";
import { project } from "../src/lib/three/projection";
import { generateSwerve, pinSwervePreLevels, pinSwervePreRace, pinSwervePreSight } from "../src/lib/duel/arcade.server";
import { gradeAnswer } from "../src/lib/duel/gradeAnswer.server";
import { SWERVE_V6_DEAL, swerveDealV6 } from "../src/lib/duel/swerveDealV6.server";
import { SWERVE_V7_DEAL, swerveDealV7 } from "../src/lib/duel/swerveDealV7.server";
import { SPARE } from "./swerve-race-deal";
import { SWERVE_V8_DEAL, swerveDealV8 } from "../src/lib/duel/swerveDealV8.server";
import { SWERVE_RACE_TIME_MS, type SwervePuzzleData } from "../src/lib/duel/types";
import { raceAnswer, unpackRun } from "./swerve-race/log";
import { proofs } from "./swerve-race/proofs";

const [part, parts] = (process.argv.find((a) => a.startsWith("--part="))?.slice(7) ?? "1/1")
  .split("/")
  .map(Number) as [number, number];
const first = part === 1,
  REV: SvrRev = process.argv.includes("--rev=8") ? 8 : process.argv.includes("--rev=7") ? 7 : 6,
  NAME = REV === 6 ? "swerve-race-check" : `swerve-race-check --rev=${REV}`,
  DEAL = REV === 6 ? SWERVE_V6_DEAL : REV === 7 ? SWERVE_V7_DEAL : SWERVE_V8_DEAL,
  dealt = REV === 6 ? swerveDealV6 : REV === 7 ? swerveDealV7 : swerveDealV8,
  FLY = svrFly(REV),
  BASE = svrLevels(REV).normal.base,
  // What every dealt best run leaves of the 90 seconds: 12 s on swerveRev 6 and 7; on swerveRev 8 a harder level leaves less, on purpose.
  LEFT = REV === 8 ? SPARE : { easy: 720, normal: 720, hard: 720, expert: 720 };
let checks = 0;
const failures: string[] = [];
const ok = (cond: boolean, label: string): void => {
  checks++;
  if (!cond) failures.push(label);
};
const deg = (a: readonly number[], b: readonly number[]): number =>
  (Math.acos(
    Math.max(
      -1,
      Math.min(
        1,
        (a[0]! * b[0]! + a[1]! * b[1]! + a[2]! * b[2]!) / (Math.hypot(...a) * Math.hypot(...b)),
      ),
    ),
  ) *
    180) /
  Math.PI;
const MSU = 65536 / 60;
const ev = (t: number, a: number, b: number, engine: number, act = 0, count = 0) => ({
  t,
  k: 1 as const,
  a,
  b,
  c: engine | (act << 1) | (count << 4),
  d: 0 as const,
});
const puzzle = (level: SvrLevel, seed: number, best: number): SwervePuzzleData => ({
  type: "swerve",
  seed,
  swerveRev: REV,
  best,
  timeLimitMs: SWERVE_RACE_TIME_MS,
  ...(level === "normal" ? {} : { level }),
});

/* 1. Rooms. */
if (first)
  for (const level of SVR_LEVEL_NAMES) {
    pinSwervePreSight(REV === 6);
    pinSwervePreLevels(REV === 7);
    const p = generateSwerve(level === "normal" ? undefined : level),
      list = DEAL[level];
    pinSwervePreSight(false);
    pinSwervePreLevels(false);
    ok(
      p.swerveRev === REV &&
        p.level === (level === "normal" ? undefined : level) &&
        list.some(([s, b]) => s === p.seed && b === p.best) &&
        p.timeLimitMs === 93_000,
      `rooms: ${level} deals swerveRev ${REV} from its proved deal, with its best run and its 90 second clock (and 3 s of slack)`,
    );
    pinSwervePreRace(true);
    const five = generateSwerve(level === "normal" ? undefined : level);
    pinSwervePreRace(false);
    ok(
      five.swerveRev === 5 && five.best === undefined && five.timeLimitMs === undefined,
      `rooms: ${level} with swervePreRace pinned deals swerveRev 5 as before`,
    );
    ok(
      list.length === 120 && new Set(list.map(([s]) => s)).size === 120,
      `deal: ${level} has 120 different courses (${list.length})`,
    );
    ok(
      JSON.stringify(dealt(level, 4321)) === JSON.stringify(dealt(level, 4321)),
      `deal: ${level}'s course is the room seed's`,
    );
    ok(
      list.every(([, b]) => SVR_RUN_TICKS - b >= LEFT[level]),
      `deal: ${level}'s best runs all finish with ${LEFT[level] / 60} s or more to spare (slowest ${(Math.max(...list.map(([, b]) => b)) / 60).toFixed(1)} s)`,
    );
    ok(
      proofs(level, REV).length === list.length &&
        proofs(level, REV).every((p2, i) => p2.seed === list[i]![0] && p2.best === list[i]![1]),
      `deal: ${level} has a stored proved run for every course`,
    );
  }

/* 2. 200 on every dealt course, through the server's grade; and 5, how each of those runs moves. */
/** The race's own part of a 390 by 844 phone. */
const PHONE = { width: 390, height: 729 };
const most = { stick: 0, nose: 0, course: 0, cam: 0, camJerk: 0, speed: 0 },
  /** Where the ship's middle has been in the picture, as shares of its width and height: the least and the most. */
  shown = { x0: 1, x1: 0, y0: 1, y1: 0 };
let whole = true,
  seen = 0;
for (const level of SVR_LEVEL_NAMES) {
  let good = 0,
    n = 0;
  const bad: string[] = [];
  for (const [i, p] of proofs(level, REV).entries()) {
    if (i % parts !== part - 1) continue;
    n++;
    const events = unpackRun(p.run),
      r = gradeAnswer(
        puzzle(level, p.seed, p.best),
        raceAnswer(p.seed, level, p.best, events, REV),
        0,
      ) as { score: number; isCorrect: boolean; extra?: Record<string, unknown> };
    if (
      r.score === 200 &&
      r.isCorrect &&
      r.extra?.["flagged"] === false &&
      r.extra["finished"] === true
    )
      good++;
    else bad.push(`${p.seed}: ${r.score}`);
    if (i % 12 !== part - 1) continue;
    seen++;
    const s = svrInit(p.seed, level, p.best, REV),
      view = svrNewView(true);
    let k = 0,
      was = svrClone(s),
      turn = 0;
    while (!s.done && s.tick < SVR_RUN_TICKS) {
      const e = events[k]?.t === s.tick + 1 ? events[k++]! : null;
      svrStep(s, e);
      whole &&= Object.values(s)
        .flat()
        .every((v) => typeof v === "string" || Number.isSafeInteger(v));
      // The camera on every tick there is, through the hits and the holds too.
      const cam = deg([s.fx, s.fy, s.fz], [was.fx, was.fy, was.fz]);
      most.cam = Math.max(most.cam, cam);
      most.camJerk = Math.max(most.camJerk, Math.abs(cam - turn));
      turn = cam;
      if (!s.holdT && !was.holdT) {
        most.stick = Math.max(most.stick, Math.abs(s.ea - was.ea), Math.abs(s.eb - was.eb));
        most.nose = Math.max(most.nose, deg([s.nx, s.ny, s.nz], [was.nx, was.ny, was.nz]));
        most.course = Math.max(most.course, deg([s.cx, s.cy, s.cz], [was.cx, was.cy, was.cz]));
        // (Lit again after a hold, the ship starts at 4 m/s: SVR_FLY's least.)
        if (was.speed) most.speed = Math.max(most.speed, Math.abs(s.speed - was.speed) / MSU);
      }
      was = svrClone(s);
      // The ship in the picture, every fourth tick, hits and holds too.
      const q = svrSee(view, was, 0);
      if (s.tick % 4 === 0) {
        const c = project(svrCamera(q, PHONE), svrScene(q.p)),
          x = c.x / PHONE.width,
          y = c.y / PHONE.height;
        shown.x0 = Math.min(shown.x0, x);
        shown.x1 = Math.max(shown.x1, x);
        shown.y0 = Math.min(shown.y0, y);
        shown.y1 = Math.max(shown.y1, y);
      }
    }
  }
  ok(
    good === n,
    `200: ${level}: ${good} of ${n} dealt courses (this part) score exactly 200, unflagged, through the server's grade${bad.length ? ` (not: ${bad.slice(0, 4).join(", ")})` : ""}`,
  );
}
ok(seen > 0 && whole, "sim: every number in the state is whole, every tick of the sampled runs");
ok(
  most.stick <= (64 * 256) / FLY.stickEase + 1,
  `feel: the stick is eased: no more than a ${FLY.stickEase}th of its throw in a tick (${most.stick} of ${64 * 256})`,
);
ok(most.nose < 6, `feel: the nose never jumps (${most.nose.toFixed(2)}° in a tick at most)`);
ok(
  most.course < 4,
  `feel: the course never jumps, even in a burn (${most.course.toFixed(2)}° in a tick at most)`,
);
ok(
  most.cam < 2.2 && most.camJerk < 0.6,
  `feel: the camera never snaps (${most.cam.toFixed(2)}° in a tick at most, and no more than ${most.camJerk.toFixed(2)}° different from the tick before)`,
);
ok(
  most.speed < 4,
  `feel: speed is fed in and bled off, never dropped in (${most.speed.toFixed(2)} m/s in a tick at most)`,
);
ok(
  shown.x0 > 0.12 && shown.x1 < 0.88 && shown.y0 > 0.12 && shown.y1 < 0.88,
  `feel: the ship never leaves the picture, through every roll, flip, drift and hit (${[shown.x0, shown.x1].map((v) => Math.round(v * 100)).join(" to ")}% across, ${[shown.y0, shown.y1].map((v) => Math.round(v * 100)).join(" to ")}% down)`,
);

if (first) {
  /* 3. The same run twice, and today's races as recorded. */
  const digest = (level: SvrLevel): string => {
    const [seed, best] = DEAL[level][7]!,
      s = svrInit(seed, level, best, REV),
      events = unpackRun(proofs(level, REV)[7]!.run),
      out: number[] = [];
    let k = 0;
    while (!s.done && s.tick < SVR_RUN_TICKS) {
      svrStep(s, events[k]?.t === s.tick + 1 ? events[k++]! : null);
      if (s.tick % 10 === 0 || s.done) out.push(svrCheckpoint(s).checksum);
    }
    return createHash("sha256")
      .update(JSON.stringify([out, svrScore(s)]))
      .digest("hex")
      .slice(0, 16);
  };
  const RECORDED: Readonly<Record<SvrLevel, string>> = {
      easy: "7c701f0a82685fab",
      normal: "5883b7a11b889d7c",
      hard: "af7f66f75c058bd3",
      expert: "3f4bedf8b5f81a58",
    },
    RECORDED_7: Readonly<Record<SvrLevel, string>> = {
      easy: "2baf8e5d694b99b3",
      normal: "01beb065169b1e05",
      hard: "3100bc3108cc12bb",
      expert: "34591bb397c42416",
    },
    RECORDED_8: Readonly<Record<SvrLevel, string>> = {
      easy: "a898a4162a564cd4",
      normal: "49997f16cdce139f",
      hard: "ad6066dff8dfc59c",
      expert: "d2118a889e18832f",
    };
  for (const level of SVR_LEVEL_NAMES) {
    const a = digest(level);
    ok(a === digest(level), `sim: ${level}: the same run twice is the same race`);
    ok(
      a === (REV === 6 ? RECORDED : REV === 7 ? RECORDED_7 : RECORDED_8)[level],
      `sim: ${level}: the race plays and scores as recorded on ${REV === 6 ? "31 Dec 2026" : "2 Jan 2027"} (${a})`,
    );
  }

  /* 4. The courses. */
  for (const level of SVR_LEVEL_NAMES) {
    const all = DEAL[level].map(([seed]) => svrCourse(seed, level, REV)),
      order = new Set(all.map((c) => c.parts.map((q) => q.kind).join(" "))),
      opening = new Set(
        all.map((c) =>
          c.parts
            .slice(1, 4)
            .map((q) =>
              q.ways[0]!.posts.map((o) => `${o.x >> 11},${o.y >> 11},${o.z >> 11}`).join(" "),
            )
            .join("|"),
        ),
      );
    ok(
      order.size >= 60,
      `courses: ${level}: at least 60 different orders of formations in the 120 courses (${order.size})`,
    );
    ok(
      opening.size === all.length,
      `courses: ${level}: no two courses open the same way (${opening.size} of ${all.length})`,
    );
    const forks = all.map((c) => c.parts.filter((q) => q.ways.length > 1).length),
      sizes = all.map((c) => {
        const r = c.rocks.map((k) => k.r).sort((a, b) => a - b);
        return r.at(-1)! / r[0]!;
      }),
      wide = all.map((c) =>
        (["x", "y"] as const).map(
          (k) =>
            (Math.max(...c.rocks.map((o) => o[k] + o.r)) -
              Math.min(...c.rocks.map((o) => o[k] - o.r))) /
            256,
        ),
      );
    ok(
      Math.min(...forks) >= 3,
      `courses: ${level}: at least three formations on every course have more than one way through (${Math.min(...forks)})`,
    );
    ok(
      Math.min(...sizes) >= 10,
      `courses: ${level}: the biggest rock is at least ten times the smallest on every course (${Math.min(...sizes).toFixed(0)} times)`,
    );
    ok(
      wide.every(([w, h]) => w! > 250 && h! > 300),
      `courses: ${level}: every course is a volume, over 250 m wide and 300 m tall, rock to rock (least ${Math.min(...wide.map((q) => q[0]!)).toFixed(0)} by ${Math.min(...wide.map((q) => q[1]!)).toFixed(0)} m)`,
    );
  }

  /* 6. The skills, in open space at the start of a course (nothing within reach for the first seconds). */
  // On swerveRev 8 the first course has a rock inside the burn's own turn, so its skills are measured at the start of the second.
  const [SEED] = DEAL.normal[REV === 8 ? 1 : 0]!,
    at = (n: number, list: ReturnType<typeof ev>[], from?: SvrState): SvrState => {
      const s = from ? svrClone(from) : svrInit(SEED, "normal", SVR_RUN_TICKS, REV),
        end = s.tick + n;
      while (s.tick < end) svrStep(s, list.find((e) => e.t === s.tick + 1) ?? null);
      return s;
    };
  const cruise = at(100, []),
    T = cruise.tick,
    dir = (s: SvrState) => [s.cx, s.cy, s.cz];
  const drift = at(40, [ev(T + 1, 32, 0, 0)], cruise);
  ok(
    deg(dir(drift), dir(cruise)) < 0.01 &&
      drift.speed > cruise.speed * 0.97 &&
      deg([drift.nx, drift.ny, drift.nz], dir(drift)) > 100,
    `skills: engine off, the ship keeps its course and its speed (${(drift.speed / MSU).toFixed(1)} of ${(cruise.speed / MSU).toFixed(1)} m/s after two thirds of a second) while the nose swings free (${deg([drift.nx, drift.ny, drift.nz], dir(drift)).toFixed(0)}°)`,
  );
  const powered = at(80, [ev(T + 1, 32, 0, 1)], cruise),
    burn = at(40, [ev(drift.tick + 1, 32, 0, 1)], drift);
  ok(
    burn.burns === 1 && deg(dir(burn), dir(cruise)) > 2 * deg(dir(powered), dir(cruise)),
    `skills: the flip and burn turns more than twice as far as the engine alone in the same time (${deg(dir(burn), dir(cruise)).toFixed(0)}° to ${deg(dir(powered), dir(cruise)).toFixed(0)}°)`,
  );
  const empty = (act: number): number => {
    const plain = at(110, [], cruise),
      did = at(110, [ev(T + 1, 0, 0, 1, act, 1)], cruise);
    return (did.speed + did.surge - plain.speed) / MSU;
  };
  ok(
    empty(SVR_ROLL_LEFT) < -1 && empty(SVR_FLIP) < -1,
    `skills: a roll or a flip in open space costs speed (${empty(SVR_ROLL_LEFT).toFixed(1)} and ${empty(SVR_FLIP).toFixed(1)} m/s)`,
  );
  const none = at(60, [ev(T + 1, 0, 0, 1, SVR_BOOST, 1)], cruise);
  ok(none.boosts === 0 && none.boostT === 0, "skills: there is no boost until it is earned");
  const full = at(55, [ev(T + 1, 0, 0, 1, SVR_BOOST, 1)], { ...cruise, charge: 1000 });
  ok(
    full.boosts === 1 && full.speed / MSU > BASE + 18,
    `skills: a full ring's boost takes it well past the engine's own top speed (${(full.speed / MSU).toFixed(0)} against ${BASE} m/s)`,
  );
  ok(
    FLY.rollPays > FLY.price && FLY.flipPays > FLY.rollPays,
    "skills: a flip pays more than a roll, and both more than they cost",
  );

  /* 7. A hit. */
  const holds: number[] = [];
  {
    const c = svrCourse(SEED, "normal", REV),
      s = svrInit(SEED, "normal", SVR_RUN_TICKS, REV);
    for (let i = 0; i < 7; i++) {
      const k = c.rocks[0]!;
      Object.assign(s, {
        holdT: 0,
        free: 0,
        x: k.x * 256,
        y: k.y * 256,
        z: k.z * 256,
        speed: Math.round(60 * MSU),
      });
      svrStep(s, null);
      holds.push(s.holdN);
      ok(s.speed === 0 && s.holdT > 0, `a hit: speed is gone at once (hit ${i + 1})`);
    }
  }
  ok(
    holds.join() === "30,45,60,75,90,90,90",
    `a hit: held for half a second, a quarter more each time, never over a second and a half (${holds.map((h) => h / 60).join(", ")} s)`,
  );

  /* 8. The score. */
  const [seed, best] = DEAL.normal[0]!,
    len = svrCourse(seed, "normal", REV).len,
    end = (over: Partial<SvrState>) => ({
      ...svrInit(seed, "normal", best, REV),
      acted: 1,
      tick: SVR_RUN_TICKS,
      ...over,
    });
  ok(
    svrScore(end({ far: len, done: best })) === 200 &&
      svrScore(end({ far: len, done: SVR_RUN_TICKS })) === 150,
    "score: the best run's time is 200, the last moment 150",
  );
  ok(
    [0, 1, 25, 50, 75, 99, 100].every((q) => {
      const p = svrCoursePoints(end({ far: Math.floor((len * q) / 100) }));
      return p < 150 && Math.abs(p - 1.49 * q) <= 1;
    }),
    "score: short of the ring it is the way flown, below 150 whatever happens",
  );
  ok(svrScore(svrInit(seed, "normal", best, REV)) === 0, "score: a race nobody touched is nothing");

  /* 9. The art: rocks' outlines on their sim skins, the ship's tips on its hull. */
  const px = 2,
    size = { width: 390, height: 844 },
    s = at(300, []),
    view = svrNewView(true),
    q = svrSee(view, s, 0),
    c = svrCourse(SEED, "normal", REV);
  let worst = 0,
    drawn = 0;
  for (const k of c.rocks) {
    const line = svrOutline(q, size, k);
    if (!line) continue;
    drawn++;
    // The sim's own silhouette: rays through the picture, the furthest out at each angle that still meets the skin.
    const cam = svrCamera(q, size),
      mid = project(cam, svrScene([k.x / 256, k.y / 256, k.z / 256])),
      inside = (x: number, y: number): boolean => {
        let on = false;
        for (let i = 0, j = line.length - 1; i < line.length; j = i++)
          if (
            line[i]!.y > y !== line[j]!.y > y &&
            x <
              ((line[j]!.x - line[i]!.x) * (y - line[i]!.y)) / (line[j]!.y - line[i]!.y) +
                line[i]!.x
          )
            on = !on;
        return on;
      };
    for (let i = 0; i < 300; i++) {
      const a = i * 2.39996323,
        y = 1 - (2 * (i + 0.5)) / 300,
        h = Math.sqrt(1 - y * y),
        d = [Math.cos(a) * h, y, Math.sin(a) * h];
      // Out along this direction to where the sim's skin is.
      let lo = 0,
        hi = k.r * 1.3;
      for (let n = 0; n < 24; n++) {
        const m = (lo + hi) / 2,
          X = Math.round(d[0]! * m),
          Y = Math.round(d[1]! * m),
          Z = Math.round(d[2]! * m);
        if (svrSkin(k, X, Y, Z, Math.round(Math.hypot(X, Y, Z))) > 0) hi = m;
        else lo = m;
      }
      const p = project(
        cam,
        svrScene([(k.x + d[0]! * lo) / 256, (k.y + d[1]! * lo) / 256, (k.z + d[2]! * lo) / 256]),
      );
      if (inside(p.x, p.y)) continue;
      let near = 1e9;
      for (let n = 0, j = line.length - 1; n < line.length; j = n++) {
        const A = line[j]!,
          B = line[n]!,
          L = (B.x - A.x) ** 2 + (B.y - A.y) ** 2 || 1,
          t = Math.max(0, Math.min(1, ((p.x - A.x) * (B.x - A.x) + (p.y - A.y) * (B.y - A.y)) / L));
        near = Math.min(near, Math.hypot(p.x - A.x - t * (B.x - A.x), p.y - A.y - t * (B.y - A.y)));
      }
      // Only rocks near enough to touch in the next second matter to the pixel; a far one is smaller than this anyway.
      if (Math.hypot(p.x - mid.x, p.y - mid.y) < 4000) worst = Math.max(worst, near);
    }
  }
  ok(
    drawn > 5 && worst <= px,
    `art: ${drawn} rocks on screen, every point of the sim's skin inside the drawn outline to ${px} px (worst ${worst.toFixed(2)} px)`,
  );
  // The ship from behind, 20.5 m off: metres to pixels there.
  const scale = size.height / 2 / Math.tan((70 * Math.PI) / 360) / 20.5;
  const reach = (axis: 0 | 1, sign: number): number =>
      Math.max(...SVR_HULL.map(([n, w, r]) => (sign * [n, w][axis]! + r) / 256)),
    shown = (axis: 0 | 1, sign: number): number =>
      Math.max(...SVR_SHIP_POINTS.map((p) => sign * p[axis === 0 ? 2 : 0]!));
  for (const [name, axis, sign] of [
    ["nose", 0, 1],
    ["tail", 0, -1],
    ["right wing", 1, 1],
    ["left wing", 1, -1],
  ] as const)
    ok(
      Math.abs(reach(axis, sign) - shown(axis, sign)) * scale <= px,
      `art: the ship's ${name} is drawn within ${px} px of where it is hit (${(Math.abs(reach(axis, sign) - shown(axis, sign)) * scale).toFixed(1)} px)`,
    );
  const body = svrBody(cruise);
  ok(
    Math.abs(Math.hypot(...body.r) - 65536) < 40 &&
      Math.abs(body.n[0]! * body.r[0]! + body.n[1]! * body.r[1]! + body.n[2]! * body.r[2]!) /
        65536 <
        40,
    "art: the ship's own frame stays square",
  );
}

if (failures.length) {
  for (const f of failures) console.log(`  - ${f}`);
  console.log(`FAIL ${NAME}: ${failures.length} of ${checks} checks failed`);
  process.exit(1);
}
console.log(`PASS ${NAME}: ${checks} checks (part ${part} of ${parts})`);
