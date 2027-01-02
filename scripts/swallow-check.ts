/**
 * swallow-check (Swallow the Sun, swallowRev 1, Retro, Dec 2026; docs/arcade-standard/swallow.md):
 *
 *  1. space-check-lib.ts: integer-only, pure and deterministic; one deal for everyone; every dealt seed at 200 through the server
 *     replay on its stored proof; the server path; the generator; the standard entry;
 *  2. the system: 37 worlds and the sun, the big ones a rising ladder, nothing on top of the start or of the sun;
 *  3. the rules on built states: steering, eating, being torn, the skim's band, a skim that counts, fading, the sun and its flares;
 *  4. the levels: each adds something to learn, and the plain copy the Games page reads agrees with the sim.
 *
 *   bun scripts/swallow-check.ts
 */
import { CAUSE_FADED, CAUSE_SUN, CAUSE_TORN, DUST, FLARE_LEN, flareAngle, MOON, ROCK, SUN, SWALLOW_EDGE, SWALLOW_HOVER, SWALLOW_LADDER, SWALLOW_LEVELS, SWALLOW_SKIM_PARTS, SWALLOW_STICK, SWALLOW_WORLDS, rimUsed, swallowAt, swallowBand, swallowChecksum, swallowClampStick, swallowGameFor, swallowInit, swallowPlan, swallowSpeed, swallowStdParts, swallowStep, type SwallowBody, type SwallowState } from "../src/lib/arcade/swallow";
import { icos, isin } from "../src/lib/arcade/trig";
import { isDealt, isPlayable, isRanked } from "../src/lib/duel/catalogue";
import { encodeSwallowRun, replaySwallowRun, swallowDealOf } from "../src/lib/duel/swallow";
import { generateSwallow } from "../src/lib/duel/swallow.server";
import { SWALLOW_DEALS } from "../src/lib/duel/swallowDeal.server";
import { SWALLOW_LEVELS_PLAIN, SWALLOW_NORMAL_PLAIN } from "../src/lib/levels/spaceLevels.data";
import { LEVELS, type Level } from "../src/lib/levels/levels";
import { entry } from "./arcade-standard/swallow";
import { common, drag, finish, ok } from "./space-check-lib";
import { SWALLOW_WITNESS, swallowThroughServer } from "./swallow-deal";
import { hoverSwallow } from "./swallow-skill";

await common({
  type: "swallow", field: "swallowRev", source: "src/lib/arcade/swallow.ts", gameFor: swallowGameFor, checksum: swallowChecksum, through: swallowThroughServer, replay: replaySwallowRun, encode: encodeSwallowRun as never,
  deals: SWALLOW_DEALS, witness: SWALLOW_WITNESS, generate: generateSwallow, dealOf: swallowDealOf, entry,
  wander: (t) => drag(t, ((t * 37) % 93) - 46, ((t * 53) % 93) - 46),
});

/* 2. The system. */
for (const level of LEVELS) {
  let bad = 0;
  let onStart = 0;
  let nearSun = 0;
  let unfair = 0;
  for (const seed of SWALLOW_DEALS[level]) {
    const p = swallowPlan(seed, level);
    if (p.worlds !== 37 || p.bodies.filter((b) => b.kind === SUN).length !== 1 || p.bodies.filter((b) => b.kind !== DUST && b.kind !== SUN && b.kind !== MOON).length < 5) bad++;
    const s = swallowInit(seed, level);
    p.bodies.forEach((b, i) => {
      const at = swallowAt(s, i);
      if (b.r > s.r && Math.hypot(at.x - s.x, at.y - s.y) < b.r + s.r) onStart++;
      if (b.kind !== SUN && Math.hypot(b.hx, b.hy) < p.bodies[0]!.r) nearSun++;
    });
    // Something to eat on the first screen.
    if (!p.bodies.some((b, i) => b.kind !== DUST && b.r < s.r && Math.hypot(swallowAt(s, i).x - s.x, swallowAt(s, i).y - s.y) < 170 * 256)) unfair++;
  }
  ok(bad === 0, `system ${level}: 37 worlds and one sun on every deal`);
  ok(onStart === 0, `system ${level}: nothing bigger than you on top of the start (${onStart})`);
  ok(nearSun === 0, `system ${level}: no world has its home inside the sun (${nearSun})`);
  ok(unfair === 0, `system ${level}: a world you can eat on the first screen of every deal (${unfair} without)`);
}
ok(SWALLOW_LADDER > 6, "system: more big worlds than the six skims the score asks for");

/* 3. The rules. */
const R = 20 * 256;
const world = (x: number, y: number, r: number, over: Partial<SwallowBody> = {}): SwallowBody => ({ kind: ROCK, hx: x * 256, hy: y * 256, or: 1, oa: 0, os: 0, r: r * 256, hue: 0, ...over });
/** You at (400, 0), 20 px across the middle, with only these worlds. */
const scene = (bodies: SwallowBody[], level: Level = "normal", over: Partial<SwallowState> = {}): SwallowState => {
  const s = swallowInit(1, level);
  const plan = { ...s.plan, bodies, worlds: bodies.filter((b) => b.kind !== DUST && b.kind !== SUN).length };
  return { ...s, plan, acted: 1, tick: 1200, x: 400 * 256, y: 0, r: R, mass: R * R, size: bodies.map((b) => b.r * b.r), px: bodies.map(() => 0), py: bodies.map(() => 0), mark: bodies.map(() => 0), rim: bodies.map(() => 0), fresh: 0, freshOn: -1, ...over };
};
const steps = (s: SwallowState, n: number): SwallowState => {
  for (let i = 0; i < n && !s.ended; i++) s = swallowStep(s, null);
  return s;
};
{
  const far = swallowClampStick(300, 400);
  ok(Math.hypot(far.x, far.y) <= SWALLOW_STICK && Math.abs(far.x * 4 - far.y * 3) < 8, "steering: the stick is held to its ring, its direction kept");
  let s = scene([]);
  s = swallowStep(s, drag(s.tick + 1, SWALLOW_STICK, 0));
  let top = 0;
  for (let i = 0; i < 200; i++) {
    const x = s.x;
    s = swallowStep(s, null);
    top = Math.max(top, s.x - x);
  }
  ok(top > swallowSpeed(R) * 0.8 && top <= swallowSpeed(R) + 2, "steering: up to the speed for its size and no faster");
  ok(Math.hypot(s.x, s.y) <= SWALLOW_EDGE * 256 + 2, "steering: held inside the system's edge");
  const half = swallowStep(scene([]), drag(1201, SWALLOW_STICK / 2, 0));
  ok(half.vx > 0 && half.vx < swallowStep(scene([]), drag(1201, SWALLOW_STICK, 0)).vx, "steering: a shorter drag is slower");
}
{
  const small = steps(scene([world(400 + 24, 0, 8)]), 40);
  ok(small.eaten === 1 && small.r > R * 0.98 && small.mass > steps(scene([]), 40).mass, "eating: a smaller world goes in and you grow");
  const dust = steps(scene([world(400 + 10, 0, 3, { kind: DUST })]), 40);
  ok(dust.eaten === 0 && dust.size[0] === 0, "eating: dust feeds you but is no world");
  const big = swallowStep(scene([world(400 + 40, 0, 30)]), null);
  ok(big.bumps === 1 && big.mass < R * R * 0.6 && big.eaten === 0, "torn: touching a bigger one costs a share of you");
  ok(big.ended === 0 && steps(big, 5).bumps === 1, "torn: with a moment's cover after it");
  const thin = swallowStep(scene([world(400 + 34, 0, 30)], "normal", { r: 6 * 256, mass: 36 * 65536 }), null);
  ok(thin.ended === 2 && thin.cause === CAUSE_TORN, "torn: too small to lose any more is the end");
}
{
  const band = swallowBand("normal", R) / 256;
  const gapAt = (gap: number, level: Level = "normal") => swallowStep(scene([world(400 + 20 + 30 + gap, 0, 30)], level), null);
  ok(gapAt(band - 1).skimming === 0 && gapAt(band - 1).size[0]! < 900 * 65536, "skim: inside the band a bigger world loses some of itself");
  ok(gapAt(band + 1).skimming === -1 && gapAt(band + 1).size[0] === 900 * 65536, "skim: outside it, nothing");
  ok(gapAt(1).size[0] === gapAt(band - 1).size[0], "skim: closer peels no faster");
  ok(swallowBand("easy", R) > swallowBand("normal", R) && swallowBand("normal", R) > swallowBand("hard", R) && swallowBand("hard", R) > swallowBand("expert", R), "skim: each level asks for a closer one");
  // Round a world at a rate (1/65536 of a turn a tick; 0 hangs still), a little off its edge, for so many ticks or until it is the smaller.
  const round = (rate: number, ticks: number, over: Partial<SwallowState> = {}) => {
    let s = scene([world(300, 0, 26)], "normal", over);
    let a = 0;
    for (let i = 0; i < ticks && !s.ended && s.size[0]! >= s.mass; i++) {
      const d = Math.sqrt(s.size[0]!) + s.r + 3 * 256;
      const v = Math.trunc((d * rate * 6.2832) / 65536);
      s = { ...s, x: Math.trunc(300 * 256 + (d * icos(a)) / 16384), y: Math.trunc((d * isin(a)) / 16384), vx: Math.trunc((-v * isin(a)) / 16384), vy: Math.trunc((v * icos(a)) / 16384) };
      s = swallowStep(s, null);
      a = (a + rate) & 65535;
    }
    return s;
  };
  const start = 26 * 26 * 65536;
  const quick = 700;
  const flown = round(quick, 14);
  const hung = round(0, 14);
  const used = round(quick, 14, { rim: [0xffffff] });
  const took = (s: SwallowState) => start - s.size[0]!;
  ok(flown.full === 1 && hung.full === 0 && used.full === 0, "skim: the full rate is only for flying round fresh rim");
  ok(took(flown) > took(hung) * (SWALLOW_HOVER - 0.6) && took(hung) > 0, `skim: hanging still beside it peels at about a quarter of the rate (${(took(flown) / took(hung)).toFixed(1)} times less)`);
  ok(took(used) < took(flown) / (SWALLOW_HOVER - 0.6), "skim: and so does going back over rim already used");
  ok(rimUsed(flown.rim[0]!) > rimUsed(hung.rim[0]!) && rimUsed(hung.rim[0]!) <= 1, "skim: the rim remembers where you have been");
  // Peeled until it is the smaller, then drawn in.
  const peeled = (rate: number) => steps({ ...round(rate, 2400), vx: 0, vy: 0 }, 200);
  ok(peeled(quick).eaten === 1 && peeled(quick).skims === 1 && peeled(quick).bumps === 0, "skim: flown round while it was the bigger, then eaten, it counts");
  const lazy = round(0, 2400);
  ok((lazy.mark[0]! & 2) === 0 && rimUsed(lazy.rim[0]!) < SWALLOW_SKIM_PARTS, "skim: a world only hung beside never counts as one");
  ok(steps(scene([world(400 + 24, 0, 8)]), 40).skims === 0, "skim: a world that was always smaller does not");
}
{
  ok(steps(scene([]), 300).mass < R * R, "fading: you shrink all the time");
  ok(steps(scene([], "easy"), 300).mass > steps(scene([]), 300).mass, "fading: slower on Easy");
  const gone = steps(scene([], "normal", { r: 1300, mass: 1300 * 1300 }), 4000);
  ok(gone.ended === 2 && gone.cause === CAUSE_FADED, "fading: away to nothing is the end");
  ok(steps(scene([], "normal", { acted: 0 }), 300).mass === R * R, "fading: not until your first move");
}
{
  const sunAt = (r: number, x: number, level: Level = "normal", mine = R) => scene([world(0, 0, r, { kind: SUN })], level, { x: x * 256, r: mine, mass: mine * mine });
  const burned = swallowStep(sunAt(150, 160), null);
  ok(burned.ended === 2 && burned.cause === CAUSE_SUN, "the sun: touched while it is bigger, the run is over");
  const won = steps(sunAt(18, 20), 60);
  ok(won.ended === 1, "the sun: eaten once it is smaller, the run is won");
  const third = swallowStep(sunAt(24, 48), null);
  const plain = swallowStep(scene([world(0, 0, 24)], "normal", { x: 48 * 256 }), null);
  ok(third.skimming === 0 && 576 * 65536 - third.size[0]! < 576 * 65536 - plain.size[0]!, "the sun: peels slower than a world of its size does");
  // A flare: standing in its line.
  const base = sunAt(154, 0, "expert");
  const a = flareAngle(base.plan, base.tick + 1);
  const out = (154 + FLARE_LEN / 2) * 256;
  const lit = swallowStep({ ...base, x: Math.trunc((out * icos(a)) / 16384), y: Math.trunc((out * isin(a)) / 16384) }, null);
  ok(lit.bumps === 1 && lit.events.some((e) => e.k === "burn"), "the sun: on Expert a flare tears you");
  const calm = { ...sunAt(154, 0, "hard") };
  ok(swallowStep({ ...calm, x: lit.x, y: lit.y }, null).bumps === 0, "the sun: below Expert there are none");
}
ok(swallowStep({ ...scene([]), tick: 75 * 60 - 1 }, null).ended === 3, "time: over at 75 seconds");

/* 4. The levels. */
for (const level of LEVELS) {
  const lv = SWALLOW_LEVELS[level];
  const p = level === "normal" ? SWALLOW_NORMAL_PLAIN : SWALLOW_LEVELS_PLAIN[level];
  const want = { band: lv.band, strip: lv.strip, ladder: lv.ladder, move: lv.move, tear: lv.tear, sun: lv.sun, fade: lv.fade, pairs: lv.pairs.length, flares: lv.flares ? 1 : 0 };
  ok(JSON.stringify(p) === JSON.stringify(want), `levels ${level}: the plain copy agrees`);
}
ok(!SWALLOW_LEVELS.normal.pairs.length && SWALLOW_LEVELS.hard.pairs.length === 2 && SWALLOW_LEVELS.expert.pairs.length === 3 && SWALLOW_LEVELS.expert.flares && !SWALLOW_LEVELS.hard.flares, "levels: Hard brings pairs that swing round each other, Expert more of them and the flares");
ok(SWALLOW_LEVELS.easy.rings && !SWALLOW_LEVELS.normal.rings, "levels: only Easy rings what is too big to eat");

/* 5. The score's route, and lazy play (27 Dec 2026, Codex's review of the sketch). */
{
  const s = swallowInit(1, "normal");
  const worlds = (eaten: number) => swallowStdParts({ ...s, acted: 1, tick: 4500, ended: 3, eaten })![0]!.points;
  ok(SWALLOW_WORLDS === 34 && worlds(34) === 80 && worlds(37) === 80 && worlds(33) < 80, "score: any 34 of the 37 worlds are full marks, so three may be left behind");
}
/** Most a player who only hangs beside a bigger world may average on a level, of 200 (measured: LAZYNOTE). */
const HOVER_MOST = 100;
for (const level of LEVELS) {
  const runs = SWALLOW_DEALS[level].slice(0, 20).map((seed) => hoverSwallow(seed, level));
  const mean = runs.reduce((a, s) => a + swallowGameFor(level).score(s), 0) / runs.length;
  const skims = runs.reduce((a, s) => a + s.skims, 0) / runs.length;
  const suns = runs.filter((s) => s.ended === 1).length;
  ok(mean <= HOVER_MOST && suns <= 5 && skims < 4, `lazy ${level}: stopping beside every bigger world averages ${mean.toFixed(0)} of 200 (at most ${HOVER_MOST}), ${skims.toFixed(1)} skims, the sun in ${suns} of ${runs.length}`);
}
ok(!isPlayable("swallow") && !isDealt("swallow") && !isRanked("swallow"), "Swallow the Sun is retired: out of Practice, and never dealt in rooms, the Daily, tournaments or Ranked");
finish("swallow-check");
