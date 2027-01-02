/**
 * Fragile (fragileRev 1, 27 Dec 2026; docs/arcade-standard/fragile.md): its rules, its deal and its picture.
 *
 *  1. The rules on small set-ups: only a gold globe goes through the ring, one with room left bounces off the rail, a faster
 *     flick sends it higher, more globes up fill faster, a hard clash cracks both and a second one breaks them, a gold globe
 *     fades on Hard and Expert only, and the fourth break does not end the run but loses the finish.
 *  2. The levels: each is harder in what it asks (globes, how many up, ring, travel, cracks, the fade, heavy glass), and
 *     lib/levels/gameLevels.ts says the same as the sim.
 *  3. Every dealt seed at every level scores exactly 200 through the server's own replay, un-flagged (800 deals), and the
 *     deal is a function of the room seed and the level.
 *  4. Determinism: whole numbers only in the state, the same log gives the same run, no clock, Math.random or float call in
 *     the sim, and a puzzle without the stamp is not Fragile's.
 *  6. Lazy play pays nothing (Codex's review, 27 Dec 2026): a heap of globes launched and left earns no juggling points, one
 *     finger swept up and down scores under half of what a beginner's aimed saves do, a globe that comes down under the thumb
 *     is never lost there, and only a globe kept up as one of a group for a second, then banked, is a juggled one.
 *  5. The bounds rule: a globe's glass is drawn within 2 px of the circle the sim collides, on the spot it stands.
 *
 *   bun scripts/fragile-check.ts [--part=k/n]   (parts share out section 3's seeds; part 1 runs the rest too; ~35 s whole)
 */
import { setDealPin } from "../src/lib/duel/dealEra";
import { readFileSync } from "node:fs";

import {
  FR_FLOOR_Y, FR_FP, FR_INPUT, FR_KEEP_TICKS, FR_MOUTH_Y, FR_POP, FR_RUN_TICKS, FR_SHIELDS, FR_THUMB_ABOVE, FR_THUMB_BELOW, FR_THUMB_SIDE, fragileFlickHeight, fragileGameFor, fragileInit, FRAGILE_LEVELS, FRAGILE_PACE2_LEVELS, fragileMarked, fragileRate, fragileRingX, fragileRise,
  fragileScore, fragileStdParts, fragileStep, fragileWon, type FragileFlyer, type FragileState,
} from "../src/lib/arcade/fragile";
import { drawFragileWorld, fragileFit } from "../src/lib/arcade/fragile.renderer";
import { fragileDealOf } from "../src/lib/duel/fragile";
import { FRAGILE_DEAL, generateFragile } from "../src/lib/duel/fragileDeal.server";
import { GAME_LEVELS } from "../src/lib/levels/gameLevels";
import { LEVELS, type Level } from "../src/lib/levels/levels";
import { drawRecorder } from "./draw-recorder";
import { HEAPS, lazyRun, SWEEPS } from "./fragile-lazy";
import { fragileOracle, fragilePlay } from "./fragile-player";

// The level pace (2 Jan 2027) has its own check (level-pace-check); this one keeps reading the deals it was written for.
setDealPin("preLevelPace", true);

const [part, parts] = (process.argv.find((a) => a.startsWith("--part="))?.slice(7) ?? "1/1").split("/").map(Number) as [number, number];
let passed = 0;
const failures: string[] = [];
function ok(cond: boolean, msg: string): void {
  if (cond) passed++;
  else {
    failures.push(msg);
    console.log(`  FAIL ${msg}`);
  }
}

if (part === 1) {
  /* ---- 1. the rules ---- */
  const globe = (o: Partial<FragileFlyer>): FragileFlyer => ({ id: 0, x: 195 * FR_FP, y: 300 * FR_FP, vx: 0, vy: 0, f: 0, gold: 0, cd: 0, cracks: 0, hold: 0, str: 0, saved: 0, kept: 0, ...o });
  const hall = (level: Level, up: FragileFlyer[], o: Partial<FragileState> = {}): FragileState => ({ ...fragileInit(3, level), next: up.length, up, ...o });
  const run = (s: FragileState, ticks: number) => {
    for (let i = 0; i < ticks && !s.ended; i++) s = fragileStep(s, null);
    return s;
  };
  const full = (level: Level) => FRAGILE_LEVELS[level].fill * 100;
  /** One globe just under the ring, on its way up into it. */
  const under = (o: Partial<FragileFlyer>, level: Level) => {
    const s = hall(level, []);
    return run({ ...s, next: 1, up: [globe({ x: fragileRingX(s, 4), y: (FR_MOUTH_Y + s.rack[0]!.r + 6) * FR_FP, vy: -4 * FR_FP, ...o })] }, 4);
  };
  for (const level of LEVELS) {
    const lv = FRAGILE_LEVELS[level];
    ok(under({ f: full(level) }, level).banked === 1, `${level}: a gold globe flicked into the ring is home`);
    const early = under({ f: full(level) - 4000 }, level);
    ok(early.banked === 0 && early.up.length === 1 && early.up[0]!.vy > 0, `${level}: a globe with room left bounces off the rail`);
    const wide = under({ f: full(level), x: (fragileRingX(hall(level, []), 4) > 195 * FR_FP ? 40 : 350) * FR_FP }, level);
    ok(wide.banked === 0, `${level}: a gold globe that misses the ring is not home`);
    const fallen = run(hall(level, [globe({ y: (FR_FLOOR_Y - 40) * FR_FP, vy: 4 * FR_FP })]), 20);
    ok(fallen.smashed === 1 && fallen.pops.some((p) => p.k === FR_POP.smash), `${level}: a globe on the spikes breaks`);
    const held = run(hall(level, [globe({ f: full(level), y: 200 * FR_FP, vy: -3 * FR_FP })]), 1);
    ok(held.up[0]!.f === full(level), `${level}: a full globe is full`);
    const old = run(hall(level, [globe({ f: full(level), gold: lv.gold, y: 200 * FR_FP })]), 1);
    ok(lv.gold ? old.up[0]!.f < full(level) : old.up[0]!.f === full(level), `${level}: a gold globe ${lv.gold ? "fades when it is left too long" : "stays gold"}`);
  }
  ok(fragileFlickHeight(14 * FR_FP) > fragileFlickHeight(6 * FR_FP), "a faster flick is a higher one");
  ok([2, 3, 4, 5].every((n) => fragileRate(n) > fragileRate(n - 1)), "each globe more in the air fills them all faster");
  ok(fragileRise(50, 200) > fragileRise(31, 200), "a heavy globe needs more push for the same height");
  const clash = (level: Level, cracks: number) => {
    const s = fragileInit(3, level);
    const r = s.rack[0]!.r + s.rack[1]!.r;
    return run({ ...s, next: 2, up: [globe({ id: 0, x: 150 * FR_FP, vx: 9 * FR_FP, cracks }), globe({ id: 1, x: (150 + r + 4) * FR_FP, vx: -9 * FR_FP, cracks })] }, 2);
  };
  ok(clash("easy", 0).up.every((g) => g.cracks === 0), "easy: glass on glass only knocks");
  for (const level of ["normal", "hard", "expert"] as const) {
    ok(clash(level, 0).up.length === 2 && clash(level, 0).up.every((g) => g.cracks === 1), `${level}: a hard clash cracks both`);
    ok(clash(level, 1).smashed === 2, `${level}: a cracked globe breaks at the next one`);
  }
  // A flick with the finger itself: up through a globe at its middle.
  {
    let s = hall("normal", [globe({ y: 450 * FR_FP, vy: FR_FP })]);
    for (let i = 0; i < 6; i++) s = fragileStep(s, { t: s.tick + 1, k: FR_INPUT, a: 195, b: 500 - i * 14, c: 1, d: 0 });
    ok(s.up[0]!.vy < -4 * FR_FP && s.pops.some((p) => p.k === FR_POP.flick), "a finger swept up through a globe flicks it up");
    let still = hall("normal", [globe({ y: 450 * FR_FP, vy: FR_FP })]);
    for (let i = 0; i < 6; i++) still = fragileStep(still, { t: still.tick + 1, k: FR_INPUT, a: 195, b: 450, c: 1, d: 0 });
    ok(still.up[0]!.vy > 0, "a finger held still does nothing to it");
  }
  // The juggle mark: a globe flicked again since the stand, kept up with enough others for a second as it fills.
  for (const level of LEVELS) {
    const lv = FRAGILE_LEVELS[level];
    const float = (n: number, saved: number): FragileState => hall(level, Array.from({ length: n }, (_, id) => globe({ id, x: (60 + id * 62) * FR_FP, y: 300 * FR_FP, vy: -5 * FR_FP, saved })));
    const kept = run(float(lv.up, 1), FR_KEEP_TICKS);
    ok(kept.up.length === lv.up && kept.up.every(fragileMarked) && kept.pops.filter((p) => p.k === FR_POP.mark).length === lv.up, `${level}: ${lv.up} globes kept up together for a second all earn their mark`);
    ok(run(float(lv.up, 0), FR_KEEP_TICKS).up.every((g) => g.kept === 0), `${level}: globes only launched earn none`);
    ok(run(float(lv.up - 1, 1), FR_KEEP_TICKS).up.every((g) => g.kept === 0), `${level}: one fewer is not a group`);
    ok(under({ f: full(level), saved: 1, kept: FR_KEEP_TICKS }, level).juggled === 1 && under({ f: full(level), saved: 1, kept: FR_KEEP_TICKS - 1 }, level).juggled === 0, `${level}: only a marked globe is a juggled one, and only when it is banked`);
  }
  // Under the thumb: it comes up again with half its light, wherever in the thumb's shadow it came down.
  {
    let lost = 0;
    let tried = 0;
    for (const level of LEVELS)
      for (let dx = -FR_THUMB_SIDE; dx <= FR_THUMB_SIDE; dx += 17)
        for (let y = FR_FLOOR_Y - 20 - FR_THUMB_BELOW + 12; y <= FR_FLOOR_Y - 20 + FR_THUMB_ABOVE - 12; y += 11) {
          let s = hall(level, [globe({ x: (195 + dx) * FR_FP, y: (FR_FLOOR_Y - 60) * FR_FP, vy: 6 * FR_FP, f: 8000 })]);
          for (let i = 0; i < 12; i++) s = fragileStep(s, { t: s.tick + 1, k: FR_INPUT, a: 195, b: y, c: 1, d: 0 });
          tried++;
          if (s.smashed || s.up.length !== 1) lost++;
        }
    ok(tried > 100 && lost === 0, `no globe is lost under the thumb (${lost} of ${tried})`);
    let s = hall("normal", [globe({ y: (FR_FLOOR_Y - 60) * FR_FP, vy: 6 * FR_FP, f: full("normal") - 2000 })]);
    let before = 0;
    while (!s.pops.some((p) => p.k === FR_POP.hop) && s.tick < 40) {
      before = s.up[0]!.f;
      s = fragileStep(s, { t: s.tick + 1, k: FR_INPUT, a: 195, b: FR_FLOOR_Y - 60, c: 1, d: 0 });
    }
    ok(s.tick < 40 && s.up[0]!.vy < 0 && before - s.up[0]!.f > full("normal") * 0.45, "it hops back up with half its light, so it is a mercy and not a trick");
  }
  ok(!fragileWon({ ended: 1, smashed: FR_SHIELDS }) && fragileWon({ ended: 1, smashed: FR_SHIELDS - 1 }) && !fragileWon({ ended: 2, smashed: 0 }), "the finish: every globe in or gone with a shield left");
  ok(fragileScore(run(fragileInit(3, "normal"), FR_RUN_TICKS)) === 0, "no touch scores nothing");

  /* ---- 2. the levels ---- */
  const L = LEVELS.map((l) => FRAGILE_LEVELS[l]);
  for (let i = 1; i < L.length; i++) {
    const [a, b] = [L[i - 1]!, L[i]!];
    ok(b.n > a.n && b.up >= a.up && b.ring < a.ring && b.move > a.move && b.g > a.g, `${LEVELS[i]} asks more than ${LEVELS[i - 1]}: globes, up at once, ring, travel and weight`);
  }
  ok(L[0]!.crack === 0 && L[1]!.crack > 0 && L[1]!.gold === 0 && L[2]!.gold > L[3]!.gold && L[2]!.heavy === 0 && L[3]!.heavy > 0, "a new thing to master at each level: cracks, the fade, heavy glass");
  const said = (GAME_LEVELS as unknown as Record<string, { levels: Record<string, { settings: Record<string, number> }> }>)["fragile"]!.levels;
  for (const [level, { settings: s }] of Object.entries(said)) {
    const v = FRAGILE_PACE2_LEVELS[level as Level];
    ok(s["globes"] === v.n && s["up"] === v.up && s["gravity"] === v.g && s["ring"] === v.ring && s["travel"] === v.move && s["gold"] === v.gold && s["heavy"] === v.heavy, `gameLevels ${level} is the sim's`);
  }
  for (const level of LEVELS) for (const seed of [1, 2, 3]) ok(fragileInit(seed, level).rack.length === FRAGILE_LEVELS[level].n && fragileInit(seed, level).rack.filter((g) => g.heavy).length === FRAGILE_LEVELS[level].heavy, `${level} ${seed}: the rack is the level's`);

  /* ---- 4. determinism ---- */
  const source = readFileSync("src/lib/arcade/fragile.ts", "utf8").replace(/\/\*[\s\S]*?\*\/|\/\/.*/g, "");
  ok(!/Math\.(random|sin|cos|sqrt|hypot|atan2|pow|exp)|Date\b|performance\b/.test(source), "the sim calls no clock, no Math.random and no float function");
  const whole = (v: unknown): boolean => (typeof v === "number" ? Number.isSafeInteger(v) : Array.isArray(v) ? v.every(whole) : v && typeof v === "object" ? Object.values(v).every(whole) : true);
  for (const level of LEVELS) {
    const seed = FRAGILE_DEAL[level][5]!;
    const { events, state } = fragilePlay(seed, level, "good");
    const game = fragileGameFor(level);
    const byTick = new Map(events.map((e) => [e.t, e]));
    let s = game.init(seed);
    let ints = true;
    while (!game.isOver(s)) {
      s = game.step(s, byTick.get(s.tick + 1) ?? null);
      ints &&= whole(s);
    }
    ok(ints, `${level}: every number in the run is a whole one`);
    ok(JSON.stringify(s) === JSON.stringify(state), `${level}: the same log is the same run`);
  }
  ok(fragileDealOf({ type: "fragile", seed: 7 }) === null && fragileDealOf({ type: "fragile", seed: 7, fragileRev: 5 }) === null && [1, 2, 3, 4].every((rev) => fragileDealOf({ type: "fragile", seed: 7, fragileRev: rev }) !== null), "only its own stamps are read");

  /* ---- 6. lazy play ---- */
  for (const level of LEVELS) {
    const seeds = FRAGILE_DEAL[level].slice(0, 12);
    const mean = (f: (seed: number) => number) => seeds.reduce((a, seed) => a + f(seed), 0) / seeds.length;
    const juggled = (s: FragileState) => fragileStdParts(s).find((p) => p.key === "up")!.points;
    for (const [name, hand] of Object.entries(HEAPS)) {
      const runs = new Map(seeds.map((seed) => [seed, lazyRun(seed, level, hand)]));
      ok(Math.max(...[...runs.values()].map(juggled)) === 0, `${level}: a heap earns no juggling points (${name})`);
      ok(mean((seed) => fragileScore(runs.get(seed)!)) <= 5, `${level}: a heap is worth next to nothing (${name})`);
    }
    const aimed = mean((seed) => fragileScore(fragilePlay(seed, level, "beginner").state));
    const best = Object.entries(SWEEPS)
      .map(([name, hand]) => ({ name, score: mean((seed) => fragileScore(lazyRun(seed, level, hand))) }))
      .sort((a, b) => b.score - a.score)[0]!;
    ok(best.score * 2 < aimed, `${level}: the best blind sweep averages ${best.score.toFixed(0)}, a beginner's aimed saves ${aimed.toFixed(0)} (${best.name})`);
    console.log(`  ${level}: best blind sweep ${best.score.toFixed(0)}, a beginner's aimed saves ${aimed.toFixed(0)}`);
  }

  /* ---- 5. the bounds rule ---- */
  for (const level of LEVELS) {
    let drawn = 0;
    let far = 0;
    const seed = FRAGILE_DEAL[level][0]!;
    const { events } = fragilePlay(seed, level, "great");
    const byTick = new Map(events.map((e) => [e.t, e]));
    let s = fragileInit(seed, level);
    while (!s.ended) {
      s = fragileStep(s, byTick.get(s.tick + 1) ?? null);
      if (s.tick % 97 || s.ended) continue;
      const rec = drawRecorder();
      drawFragileWorld(rec.ctx, s, fragileFit(390, 700), null);
      for (const g of s.up) {
        drawn++;
        const r = s.rack[g.id]!.r;
        // The glass's own outline: the circle nearest the sim's, there and that size.
        const off = Math.min(...rec.arcs.map((a) => Math.hypot(a.x - g.x / FR_FP, a.y - g.y / FR_FP) + Math.abs(a.r - r)));
        far = Math.max(far, off);
      }
    }
    ok(drawn > 20 && far <= 2, `${level}: ${drawn} globes drawn within 2 px of what collides (worst ${far.toFixed(2)})`);
  }
}

/* ---- 3. the deal ---- */
let proved = 0;
for (const level of LEVELS) {
  const seeds = FRAGILE_DEAL[level];
  if (part === 1) {
    ok(seeds.length === 200 && new Set(seeds).size === 200, `${level}: 200 different seeds`);
    ok([0, 1, 199, 200, 987654].every((room) => generateFragile(room, level).seed === seeds[room % 200] && JSON.stringify(generateFragile(room, level)) === JSON.stringify(generateFragile(room, level))), `${level}: the deal is the room seed's`);
  }
  seeds.forEach((seed, i) => {
    if (i % parts !== part - 1) return;
    const run = fragileOracle(seed, level);
    if (run?.result.score === 200 && !run.result.flagged && run.result.won) proved++;
    else ok(false, `${level} seed ${seed}: no 200 through the server's replay`);
  });
}
passed += proved;
console.log(`${failures.length ? "FAIL" : "PASS"} fragile-check: ${passed} passed, ${failures.length} failed; ${proved} dealt seeds proved at 200 through the server's replay${parts > 1 ? ` (part ${part}/${parts})` : ""}`);
process.exit(failures.length ? 1 : 0);
