/**
 * orbit-craft-check: Orbit on orbitRev 21, the race to the sun in a bigger craft (24 Dec 2026; docs/arcade-standard/orbit.md
 * "orbitRev 21"). What is not the craft's size is orbitRev 20, whose own check (orbit-race-check) still holds it.
 *
 *  1. Rooms deal rev 21 from its bank; the deal pin deals rev 20 exactly as before; the score's parts are rev 20's.
 *  2. Every course reaches exactly 200 through the server's grade on its stored run, inside the target, with no crash or miss
 *     (eight a level; every one of the 128 with --full).
 *  3. The course is rev 20's: every planet and black hole in its place, as many moons, asteroids and belts, no gap to fly
 *     through tighter for the bigger craft than it was for the small one, and belts and orbits as clear of each other.
 *  4. The body: 30 px against 20, in every crash the sim knows, and the slingshot's ring as far out from its moon's touch.
 *  5. orbitRev 20 replays its stored runs to 200 still, with no body in its state.
 *  6. The picture: the craft, on the 2D canvas and in 3D, no more than 2 px outside the body at either end.
 *  7. The 3D view: its data file is the .glb's; the stage's switch gives the race its own view; no painter imports three.js.
 */
import { setDealPin } from "../src/lib/duel/dealEra";
import { readFileSync } from "node:fs";
import { FP, ORBIT_REV_CRAFT, ORBIT_REV_RACE, ORBIT_ROCKET_DIAMETER } from "../src/lib/arcade/orbit";
import { OR, ORBIT_CRAFT_BODY, ORBIT_CRAFT_STD_SPEC, ORBIT_RACE_LEVELS, ORBIT_RACE_STD_SPEC, raceAssist, raceBody, raceFlight, raceInit, type OrbitRaceState, type RaceCourse } from "../src/lib/arcade/orbitRace";
import { orbitStartForPuzzle } from "../src/lib/arcade/orbitRev3";
import { CRAFT_UNITS, craftLong } from "../src/lib/arcade/orbitSun.renderer";
import { generateOrbit, pinOrbitPreCraft } from "../src/lib/duel/arcade.server";
import { ORBIT_CRAFT_EXTRAS, orbitCraftCourseForSeed } from "../src/lib/duel/orbitCraftBank.server";
import { ORBIT_RACE_BANK, orbitRaceCourseForSeed } from "../src/lib/duel/orbitRaceBank.server";
import { ORBITSUN_3D_BOUNDS, ORBITSUN_3D_BYTES, ORBITSUN_3D_URL } from "../src/lib/three/games/orbitSun3d.data";
import { ACTION_LEVELS } from "./action-gameplay-lib";
import { beltRoom, courseOfRow, craftRow, ORBIT_CRAFT_SLOWER, orbitCraftProof, orbitCraftPuzzle, orbitCraftWitness } from "./orbit-craft-deal";
import { orbitRaceProof, orbitRacePuzzle, orbitRaceWitness } from "./orbit-race-deal";
import { tapAt } from "./orbit-race-oracle";
import { boundsOff, readProps } from "./three-props";

const FULL = process.argv.includes("--full") || process.env["CHECKS_FULL"] === "1";
let bad = 0;
const ok = (good: boolean, text: string) => {
  console.log(`${good ? "PASS" : "FAIL"} ${text}`);
  if (!good) bad++;
};
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
const far = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.hypot(a.x - b.x, a.y - b.y);
const BODY = ORBIT_ROCKET_DIAMETER / 2;

/* 1. orbitRev 21 is dealt with arcadePreDifficulty pinned since orbitRev 22 (2 Jan 2027; orbit-paced-check). */
{
  setDealPin("arcadePreDifficulty", true);
  let now = 0, then = 0;
  for (const level of ACTION_LEVELS)
    for (let i = 0; i < 6; i++) {
      const p = generateOrbit(level === "normal" ? undefined : level), row = orbitCraftCourseForSeed(p.seed, level);
      now += Number(p.orbitRev === ORBIT_REV_CRAFT && same([p.planets, p.holes, p.extras], [row.p, row.h, row.x]));
      pinOrbitPreCraft(true);
      const q = generateOrbit(level === "normal" ? undefined : level), old = orbitRaceCourseForSeed(q.seed, level);
      pinOrbitPreCraft(false);
      then += Number(q.orbitRev === ORBIT_REV_RACE && same([q.planets, q.holes, q.extras], [old.p, old.h, old.x]));
    }
  ok(ORBIT_REV_CRAFT === 21 && now === 24, `1: rooms deal orbitRev 21 on the bank's course for their seed (${now}/24)`);
  ok(then === 24, `1: with orbitPreCraft pinned they deal orbitRev 20 as before (${then}/24)`);
  ok(same({ ...ORBIT_CRAFT_STD_SPEC, rev: 0 }, { ...ORBIT_RACE_STD_SPEC, rev: 0 }), "1: the score's parts and line are orbitRev 20's");
  setDealPin("arcadePreDifficulty", false);
}

/* 2 and 5. */
const witness = orbitCraftWitness(), before = orbitRaceWitness();
for (const level of ACTION_LEVELS) {
  const n = ORBIT_CRAFT_EXTRAS[level].length, step = FULL ? 1 : Math.floor(n / 8), done: number[] = [];
  let good = 0, all = 0, old = 0, slower = 0;
  for (let i = 0; i < n; i += step) {
    const g = orbitCraftProof(orbitCraftPuzzle(craftRow(i, level, ORBIT_CRAFT_EXTRAS[level][i]!), level), witness[level][i]!.map(tapAt));
    all++;
    good += Number(g.score === 200 && !g.flagged && g.state.finished && !g.state.race.crashes && !g.state.race.misses && g.state.tick <= ORBIT_RACE_LEVELS[level].target && g.state.race.body === ORBIT_CRAFT_BODY);
    const o = orbitRaceProof(orbitRacePuzzle(ORBIT_RACE_BANK[level][i]!, level), before[level][i]!.map(tapAt));
    old += Number(o.score === 200 && !o.flagged && !("body" in o.state.race));
    if (g.state.tick - o.state.tick > ORBIT_CRAFT_SLOWER) slower++;
    done.push(g.state.tick - o.state.tick);
  }
  ok(good === all, `2: ${level}: ${good}/${all} courses reach exactly 200 on the server's grade, inside the target, no crash or miss`);
  ok(old === all, `5: ${level}: ${old}/${all} orbitRev 20 runs still replay to 200, with no body in their state`);
  ok(slower <= 1, `2: ${level}: its proofs run ${Math.min(...done)} to ${Math.max(...done)} ticks against orbitRev 20's (${slower} more than ${ORBIT_CRAFT_SLOWER} slower)`);
}

/* 3. */
for (const level of ACTION_LEVELS) {
  let placed = 0, stock = 0, tight = 1e9, small = 1e9, belts = 0;
  const rows = ORBIT_RACE_BANK[level];
  rows.forEach((row, n) => {
    const a = courseOfRow(row, level), b = courseOfRow(craftRow(n, level, ORBIT_CRAFT_EXTRAS[level][n]!), level, ORBIT_CRAFT_BODY);
    placed += Number(a.planets.every((p, i) => { const q = b.planets[i]!; return p.x === q.x && p.y === q.y && p.ring === q.ring && p.omega === q.omega && p.speed === q.speed && p.dir === q.dir && p.hazard === q.hazard && p.kind === q.kind && p.rot === q.rot && q.r <= p.r; }) && same(a.holes, b.holes));
    stock += Number(a.moons.length === b.moons.length && a.fields.length === b.fields.length && a.fields.every((f, i) => f.rocks.length === b.fields[i]!.rocks.length));
    // From each hop's straight line to the asteroids beside it: what is left for the craft's own half.
    const room = (c: RaceCourse, half: number) => c.fields.map((f) => Math.min(...f.rocks.map((r) => Math.min(...c.planets.slice(0, -1).map((p, i) => {
      const q = c.planets[i + 1]!, l = far(p, q), t = Math.min(1, Math.max(0, ((r.x - p.x) * (q.x - p.x) + (r.y - p.y) * (q.y - p.y)) / (l * l)));
      return far(r, { x: p.x + (q.x - p.x) * t, y: p.y + (q.y - p.y) * t }) - r.r - half;
    })))) / FP);
    const was = room(a, BODY), is = room(b, ORBIT_CRAFT_BODY);
    is.forEach((v, i) => (tight = Math.min(tight, v - was[i]!)));
    for (const f of b.fields) for (const r of f.rocks) small = Math.min(small, r.r / FP);
    belts += Number(beltRoom(b, ORBIT_CRAFT_BODY) >= Math.min(0, beltRoom(a, BODY)) - 0.1);
  });
  ok(placed === rows.length, `3: ${level}: ${placed}/${rows.length} courses keep orbitRev 20's planets, orbits, speeds, belts and black holes`);
  ok(stock === rows.length, `3: ${level}: ${stock}/${rows.length} keep as many moons, fields and asteroids`);
  if (tight > 1e8) ok(level === "easy", "3: easy: no asteroid fields to thread");
  else ok(tight >= -2.5 && small >= 6, `3: ${level}: a field leaves the craft the room it did beside the straight hop (within ${Math.max(0, -tight).toFixed(1)} px), its asteroids ${small.toFixed(1)} px or more`);
  ok(belts === rows.length, `3: ${level}: ${belts}/${rows.length} keep each belt as clear of the next orbit`);
}

/* 4. */
{
  const row = craftRow(0, "expert", ORBIT_CRAFT_EXTRAS.expert[0]!), c = courseOfRow(row, "expert", ORBIT_CRAFT_BODY), s = orbitStartForPuzzle(orbitCraftPuzzle(row, "expert"))!() as OrbitRaceState;
  ok(ORBIT_CRAFT_BODY * 2 === 30 * FP && ORBIT_ROCKET_DIAMETER === 20 * FP && raceBody(s.race) === ORBIT_CRAFT_BODY && raceInit(c, "expert").race.body === ORBIT_CRAFT_BODY, "4: the body is 30 px, orbitRev 20's 20");
  // One asteroid beside a launch, moved out a pixel at a time: the furthest that still catches the craft.
  const touch = (body: number | undefined, r: number) => {
    const p = c.planets[0]!, bare = { planets: c.planets.map((q) => ({ ...q, hazard: -1 })), holes: [], moons: [], ...(body === undefined ? {} : { body }) };
    const from = { x: p.x, y: p.y - p.ring };
    let last = 0;
    for (let off = 0; off < 60; off++) {
      const rocks = [{ x: from.x + (p.dir * 60 * FP) , y: from.y - off * FP, r: r * FP }], q = { ...p, ring: p.ring };
      const f = raceFlight({ ...bare, fields: [{ ax: 0, ay: 0, bx: 0, by: 0, rocks }] } as never, 0, q, from, 49152, 0, -1);
      if (f.hit === "crash") last = off;
    }
    return last;
  };
  const wide = touch(ORBIT_CRAFT_BODY, 10), narrow = touch(undefined, 10);
  ok(wide - narrow === 5, `4: an asteroid catches the bigger craft 5 px further off its line (${narrow} px, now ${wide})`);
  ok(raceAssist({ body: ORBIT_CRAFT_BODY }) - ORBIT_CRAFT_BODY === OR.assist - BODY && raceAssist({}) === OR.assist, "4: the slingshot's ring is as far outside a moon's touch as it was");
}

/* 6 and 7. */
{
  const { props, bytes, tag } = await readProps("public/3d/orbit/craft.glb"), off = boundsOff(props, ORBITSUN_3D_BOUNDS), b = ORBITSUN_3D_BOUNDS["craft"]!;
  ok(bytes === ORBITSUN_3D_BYTES && ORBITSUN_3D_URL.endsWith(tag) && off < 0.002, `7: the data file's bytes, address and bounds are the .glb's (${bytes} bytes)`);
  for (const [name, course, body] of [["orbitRev 21", courseOfRow(craftRow(0, "normal", ORBIT_CRAFT_EXTRAS.normal[0]!), "normal", ORBIT_CRAFT_BODY), ORBIT_CRAFT_BODY], ["orbitRev 20", courseOfRow(ORBIT_RACE_BANK.normal[0]!, "normal"), BODY]] as const) {
    const long = craftLong(raceInit(course, "normal")), model = ((b.max[1]! - b.min[1]!) * long) / CRAFT_UNITS;
    ok(long <= (body * 2) / FP + 4 && model <= long && model > long - 1.5, `6: ${name}'s craft is ${long} px long (the model ${model.toFixed(1)} and its dark edge) on a ${(body * 2) / FP} px body`);
  }
  const read = (f: string) => readFileSync(`src/lib/${f}`, "utf8");
  ok(/isRaceState\(state\)\) return \(await import\("\.\/orbitSun3d"\)\)/.test(read("three/games/orbit3d.ts")), "7: the stage's 3D switch gives the race its own view, in its own chunk");
  ok(["arcade/orbitRace.ts", "arcade/orbitSun.renderer.ts", "arcade/orbitFinish.renderer.ts", "arcade/orbitArt.renderer.ts"].every((f) => !/(from |import\()"(three|@\/lib\/three)/.test(read(f))), "7: the sim and the 2D painter import no three.js");
}

console.log(bad ? `\nFAIL: ${bad} line(s)` : "\nPASS: orbit-craft-check");
process.exit(bad ? 1 : 0);
