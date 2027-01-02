/**
 * Downhill's race (31 Dec 2026; docs/build-dec-2026/races-final-dec31.md, docs/arcade-standard/downhill.md): downhillRev 6, its levels made steps
 * (2 Jan 2027), and downhillRev 5, as it was first built. The same shape as the other Sports proofs (scripts/sports-gameplay/proof.ts); its
 * flawless run on a dealt seed is the stored best run (scripts/fixtures/downhill-v6-best.json.gz and downhill-v5-best.json.gz, found by downhill-race-deal.ts).
 */
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { decodeInputEvents, MAX_INPUT_EVENTS } from "../../src/lib/arcade/engine";
import {
  DH_CHECKPOINT_INTERVAL, DH_CHECKPOINT_KEYS, DH_INPUT_ACT, DH_INPUT_LEAN, DH_STAND, DH_TUCK, DOWNHILL_REV, DOWNHILL_REV_V5, DOWNHILL_STD_SPEC, DOWNHILL_STD_SPEC_V5, downhillCheckpoint, downhillGameFor, downhillScore, downhillStdParts, downhillTime, downhillWorld,
  type DownhillState,
} from "../../src/lib/arcade/downhill";
import {
  DOWNHILL_LEVELS_V5, DOWNHILL_LEVELS_V6, DR_BLOCK_GAIN, DR_EV, DR_HOLDS, DR_HUT, DR_MISS_TICKS, DR_MS, DR_RUN_TICKS, DR_VILLAGE, downhillIslandAt, downhillRaceDeal, skiCos, skiSin, skiStart, skiTick, type DownhillRacePlan, type SkiBody,
} from "../../src/lib/arcade/downhillRace";
import { RACE_FLAT, RaceMemory } from "../../src/lib/arcade/downhillRaceShow";
import { downhillRivals, downhillStanding } from "../../src/lib/arcade/downhillRivals";
import { DRAG_FULL, RaceThumb } from "../../src/lib/arcade/downhillThumb";
import { downhillStateCam, dvX, dvZ } from "../../src/lib/arcade/downhillView";
import { project } from "../../src/lib/arcade/chaseCam";
import { DOWNHILL5_DEAL } from "../../src/lib/duel/downhillDealV5.server";
import { DOWNHILL6_DEAL } from "../../src/lib/duel/downhillDealV6.server";
import { DOWNHILL5_TIME_MS } from "../../src/lib/duel/downhill";
import type { PuzzleData } from "../../src/lib/duel/types";
import { LEVELS, type GameplayProof, type Level } from "../sports-gameplay/proof";

export type RaceRev = 5 | 6;
export const DEAL_OF = { 5: DOWNHILL5_DEAL, 6: DOWNHILL6_DEAL } as const;
type Best = Record<Level, Record<string, string>>;
const kept: Partial<Record<RaceRev, Best>> = {};
const best = (rev: RaceRev): Best => (kept[rev] ??= JSON.parse(gunzipSync(readFileSync(new URL(`../fixtures/downhill-v${rev}-best.json.gz`, import.meta.url))).toString()) as Best);
export const parAtOf = (level: Level, seed: number, rev: RaceRev = 6): number[] => DEAL_OF[rev][level].find((r) => r[0] === seed)!.slice(1);
/** The stored best run of a dealt seed. */
export const bestEvents = (level: Level, seed: number, rev: RaceRev = 6) => { const log = best(rev)[level][seed]; return log ? decodeInputEvents(log) : null; };

/** The skis on every tick of that run. */
export const bestTrail = (level: Level, seed: number, rev: RaceRev = 6): SkiBody[] => trailOf(level, seed, parAtOf(level, seed, rev), bestEvents(level, seed, rev)!, rev);
export function trailOf(level: Level, seed: number, parAt: readonly number[], events: readonly { t: number; k: number; a: number; d: number }[], rev: RaceRev = 6): SkiBody[] {
  const game = downhillGameFor(level, rev, parAt), by = new Map(events.map((e) => [e.t, e]));
  const trail: SkiBody[] = [];
  for (let s = game.init(seed); !s.ended; ) trail.push((s = game.step(s, by.get(s.tick + 1) ?? null)).ski!);
  return trail;
}

/** A straight, even, steep and empty hill: the skis alone. */
const EMPTY: DownhillRacePlan = { gates: [], parts: [], lips: [], island: { y0: 0, y1: 0, x: 0, w: 0, chute: 1 }, bends: [{ y: 0, g: 200 }, { y: 100000, g: 200 }], slopes: Array(3400).fill(200) as number[], finish: 100000 };
const hill = (g: number): DownhillRacePlan => ({ ...EMPTY, slopes: Array(3400).fill(g) as number[] });
/** Skis for `n` ticks, `act` and `ask` read each tick. */
function ski(p: DownhillRacePlan, q: SkiBody, n: number, act: (i: number) => number = () => 0, ask?: (i: number) => number): SkiBody {
  for (let i = 0; i < n; i++) {
    if (ask) q.ask = ask(i) * 64;
    skiTick(p, q, act(i));
  }
  return q;
}
const ms = (q: SkiBody) => q.v / DR_MS;
/** Down for `held` ticks of every `beat`. */
const poles = (beat: number, held: number) => (i: number) => (i % beat === 0 ? 2 : i % beat === held ? 3 : 0);

const raceProof = (rev: RaceRev): GameplayProof => ({
  type: "downhill",
  field: "downhillRev",
  rev,
  spec: rev === 6 ? DOWNHILL_STD_SPEC : DOWNHILL_STD_SPEC_V5,
  game: (level, puzzle) => downhillGameFor(level, rev, (puzzle as unknown as { parAt: number[] }).parAt),
  checkpoint: downhillCheckpoint,
  keys: DH_CHECKPOINT_KEYS,
  interval: DH_CHECKPOINT_INTERVAL,
  parts: downhillStdParts,
  puzzle: (level, seed) => ({ type: "downhill", seed, downhillRev: rev, ...(level === "normal" ? {} : { level }), parAt: parAtOf(level, seed, rev), timeLimitMs: DOWNHILL5_TIME_MS }) as PuzzleData,
  oracle: (level, seed) => bestEvents(level, seed, rev),
  seeds: (level) => DEAL_OF[rev][level].map((r) => r[0]!),
  levels: rev === 6 ? DOWNHILL_LEVELS_V6 : DOWNHILL_LEVELS_V5,
  rules(ok) {
    const w = downhillWorld(rev), deal = DEAL_OF[rev], parAtOfRev = (level: Level, seed: number) => parAtOf(level, seed, rev), seedsOf = (level: Level) => deal[level].map((r) => r[0]!);
    ok(DOWNHILL_REV === 6 && DOWNHILL_REV_V5 === 5 && w.runTicks === 5400 && DR_RUN_TICKS === 5400 && DOWNHILL5_TIME_MS === 93_000, "a 90 s clock");
    ok(w.courseMax === 150 && w.timeMax === 50 && w.unfinishedMax < 150 && w.missTicks === 120 && DR_MISS_TICKS === 120, "150 for finishing and 50 for time, under 150 short of the finish, and two seconds for a missed gate");

    /* ---- the mountain: six parts, dealt so differently that none can be learnt */
    for (const level of LEVELS) {
      const plans = deal[level].map((r) => downhillRaceDeal(r[0]!, level, rev));
      ok(plans.every((p) => p.parts.length === 6 && p.parts[0]!.kind === DR_HUT && p.parts[5]!.kind === DR_VILLAGE && new Set(p.parts.map((q) => q.kind)).size === 6 && p.parts.every((q, i) => i === 0 || q.y0 === p.parts[i - 1]!.y1)), `${level}: six parts end to end, the hut first and the village last`);
      ok(new Set(plans.map((p) => p.finish)).size === 1, `${level}: the mountain is the same length on every deal (${plans[0]!.finish / 20} m)`);
      ok(new Set(plans.map((p) => p.parts.map((q) => q.kind).join())).size >= 16, `${level}: ${new Set(plans.map((p) => p.parts.map((q) => q.kind).join())).size} orders of its parts are dealt`);
      const share: number[] = [];
      for (let a = 0; a < plans.length; a++) for (let b = 0; b < a; b++) {
        const A = plans[a]!, B = plans[b]!;
        // How many of A's gates stand where B has one (4 m down the hill, 2 m across).
        const same = A.gates.filter((g) => B.gates.some((q) => Math.abs(q.y - g.y) < 80 && Math.abs(q.x - g.x) < 40)).length;
        share.push((A.gates.length - same) / A.gates.length);
      }
      share.sort((a, b) => a - b);
      const mid = share[share.length >> 1]!;
      ok(share[0]! >= 0.15 && mid >= 0.85, `${level}: any two dealt courses differ in at least ${Math.round(share[0]! * 100)}% of their gates, and two picked at random in ${Math.round(mid * 100)}%`);
      ok(plans.every((p) => p.gates.every((g) => Math.abs(g.x - 195) + g.hw <= 432 + 26 && (!downhillIslandAt(p.island, g.y) || Math.abs(g.x - p.island.x) - g.hw >= downhillIslandAt(p.island, g.y)))), `${level}: every gate stands on the piste and clear of the trees`);
    }
    if (rev === 5) {
      const L = LEVELS.map((l) => DOWNHILL_LEVELS_V5[l]);
      ok(L.every((l, i) => i === 0 || (l.steep > L[i - 1]!.steep && l.wide[3] < L[i - 1]!.wide[3] && l.slalom[1] < L[i - 1]!.slalom[1] && l.lip[1] > L[i - 1]!.lip[1])), "each level is steeper, its gates narrower and closer, and its rolls sharper than the one before");
    } else {
      const L = LEVELS.map((l) => DOWNHILL_LEVELS_V6[l]), long = LEVELS.map((l) => downhillRaceDeal(1, l, 6).finish / 20);
      ok(L.every((l, i) => i === 0 || (long[i]! >= long[i - 1]! + 40 && l.steep > L[i - 1]!.steep && l.wide[2] > L[i - 1]!.wide[2] && l.wide[3] < L[i - 1]!.wide[3] && l.slalom[1] < L[i - 1]!.slalom[1] && l.slalom[3] <= L[i - 1]!.slalom[3] && l.lip[1] > L[i - 1]!.lip[1])), `each level is a longer mountain (${long.join(", ")} m), steeper, its turns wider across, its gates narrower, its slalom closer and its rolls sharper than the one before`);
    }

    /* ---- the skis: a clean carve keeps its speed, a skid loses it */
    const run = (ask: (i: number) => number) => {
      const q = skiStart();
      q.v = 18 * DR_MS;
      return ski(EMPTY, q, 180, undefined, ask);
    };
    const rolled = run((i) => Math.round(38 * Math.sin((i * Math.PI) / 90))), thrown = run((i) => (Math.floor(i / 30) % 2 ? -64 : 64));
    ok(rolled.skids === 0 && thrown.skids > 0 && ms(rolled) > ms(thrown) + 3, `three seconds of smooth turns leave him at ${ms(rolled).toFixed(1)} m/s with no skid, thrown turns at ${ms(thrown).toFixed(1)}`);
    const arc = (v: number) => {
      const q = skiStart();
      q.v = v * DR_MS;
      ski(EMPTY, q, 60, undefined, () => 48);
      return { th: q.th / 65536 };
    };
    ok(arc(12).th > arc(24).th * 1.3 && arc(24).th > 0.1, "the faster he goes, the longer the same lean's bend");
    const fold = ski(hill(200), Object.assign(skiStart(), { v: 18 * DR_MS }), 180, (i) => (i === 0 ? 2 : 0)), tall = ski(hill(200), Object.assign(skiStart(), { v: 18 * DR_MS }), 180);
    ok(ms(fold) > ms(tall) + 1, `folded for three seconds he is ${(ms(fold) - ms(tall)).toFixed(1)} m/s quicker than standing`);
    ok(Math.abs(skiSin(65536) - Math.sin(1) * 65536) < 40 && Math.abs(skiCos(65536) - Math.cos(1) * 65536) < 40, "the integer sine and cosine are the real ones");

    /* ---- the push */
    const out = (act?: (i: number) => number) => ski(hill(60), skiStart(), 240, act);
    const beat = out(poles(38, 9)), none = out(), hammer = out(poles(6, 3)), quick = out(poles(16, 6)), late = out(poles(70, 9)), long = out(poles(38, 30));
    ok(ms(beat) > ms(none) + 3 && beat.jabs === 0 && beat.full >= 5, `four seconds of pushing in rhythm: ${ms(beat).toFixed(1)} m/s against ${ms(none).toFixed(1)} with none`);
    ok(hammer.jabs > 30 && ms(hammer) < ms(none) + 0.8 && ms(quick) < ms(beat) / 2, `hammering is worth nothing: ${ms(hammer).toFixed(1)} m/s, and at twice the rhythm ${ms(quick).toFixed(1)}`);
    ok(ms(late) < ms(beat) && ms(late) > ms(none), "slower than the rhythm pays less");
    ok(ms(long) < ms(beat), "the lift is half of it: held down, the push has no follow-through");
    const fast = ski(EMPTY, Object.assign(skiStart(), { v: 12 * DR_MS }), 60, poles(38, 9));
    ok(fast.full + fast.part === 0, "once he is moving fast the poles have nothing to push on");

    /* ---- the gates */
    const gate = (x: number, edge: number) => {
      const p: DownhillRacePlan = { ...EMPTY, gates: [{ x: 195, y: 40, hw: 60, part: 0 }] }, q = Object.assign(skiStart(), { v: 15 * DR_MS, x: x * 256, edge: edge * 64, ask: edge * 64 });
      let ev = 0;
      const before = q.v;
      for (let i = 0; i < 20 && q.gate < 0; i++) ev |= skiTick(p, q, 0);
      return { q, ev, gain: q.v - before };
    };
    const arm = gate(195 + 50, 34), clean = gate(195, 34), pole = gate(195 + 56, 0), wide = gate(195 + 80, 0);
    ok((arm.ev & DR_EV.block) > 0 && arm.q.taken === 1 && arm.gain > clean.gain + DR_BLOCK_GAIN / 2, `leaning into a gate knocks its pole flat and gives him ${((arm.gain - clean.gain) / DR_MS).toFixed(2)} m/s`);
    ok((pole.ev & DR_EV.fall) > 0 && pole.q.v === 0 && pole.q.hold === 30, "upright into a pole he falls: all his speed, and half a second");
    ok((wide.ev & DR_EV.miss) > 0 && wide.q.missed === 1 && wide.q.v > 0, "outside the pole the gate is missed, and he skis on");
    ok(JSON.stringify(DR_HOLDS) === "[30,45,60,75,90]", "the holds after a fall grow from half a second to one and a half");

    /* ---- the rolls */
    const over = (at: number, act: number) => {
      const p: DownhillRacePlan = { ...EMPTY, lips: [{ y: 600, k: 190, x: 195, w: 200 }] }, q = Object.assign(skiStart(), { v: 20 * DR_MS });
      let high = 0, air = 0, was = 0;
      while (q.y < 1600 * 256) {
        skiTick(p, q, act && !was && q.y >= (600 - at) * 256 ? ((was = 1), 2) : 0);
        high = Math.max(high, q.h);
        if (q.air > 1) air++;
      }
      return { high: high / 5120, air, v: ms(q), low: q.lows };
    };
    const flown = over(0, 0), soaked = over(60, 2);
    ok(flown.high > 0.4 && flown.air > 25 && soaked.low === 1 && soaked.high < flown.high / 2 && soaked.air < flown.air / 2 && soaked.v > flown.v, `standing over a roll he flies ${flown.high.toFixed(1)} m high for ${(flown.air / 60).toFixed(1)} s; crouched before the lip, ${soaked.high.toFixed(1)} m and he is quicker`);

    /* ---- the clock, live */
    const seed = seedsOf("normal")[0]!, parAt = parAtOfRev("normal", seed), game = downhillGameFor("normal", rev, parAt), log = new Map(bestEvents("normal", seed, rev)!.map((e) => [e.t, e]));
    let s = game.init(seed) as DownhillState, splits = 0, middle = true;
    const memory = new RaceMemory(), knocked = new Set<number>();
    while (!game.isOver(s)) {
      s = game.step(s, log.get(s.tick + 1) ?? null) as DownhillState;
      memory.see(s);
      for (const i of memory.flat.keys()) if ((memory.over(s, i)?.a ?? 0) > RACE_FLAT * 0.95) knocked.add(i);
      if (s.splits!.length > splits) {
        splits = s.splits!.length;
        const at = downhillStanding(s, splits - 1);
        ok(at !== null, `a standing against the five at the end of part ${splits}`);
      }
      if (s.tick % 5 === 0) {
        const c = downhillStateCam(s), z = dvZ(s.py / 256), p = project(c, { x: dvX(s.px / 256), y: c.hill.y(z) + 1, z });
        if (!p || p.x < 130 || p.x > 260) middle = false;
      }
    }
    ok(s.ended === 1 && splits === 5 && downhillTime(s) === parAt[5]! - 30, `the best run's five splits and its finish, half a second inside par`);
    ok(knocked.size === s.ski!.blocks && knocked.size > 3, `all ${knocked.size} poles he leant into go down flat`);
    ok(middle, "the camera keeps him in the middle third of the screen, on either way round the trees");
    ok(log.size < MAX_INPUT_EVENTS && DR_RUN_TICKS < MAX_INPUT_EVENTS, `the best run's log is ${log.size} of ${MAX_INPUT_EVENTS} entries, and one a tick for the whole clock still fits`);
    let lost = game.init(seed) as DownhillState, seen = -1;
    // Straight down, touching nothing after one lean of nought.
    while (!game.isOver(lost)) {
      const was = downhillTime(lost), missed = lost.missed;
      lost = game.step(lost, lost.tick === 0 ? { t: 1, k: DH_INPUT_LEAN, a: 0, b: 0, c: 0, d: 0 } : null) as DownhillState;
      if (lost.missed > missed && seen < 0) seen = downhillTime(lost) - was;
    }
    ok(seen === DR_MISS_TICKS + 1, "a missed gate is on the clock on the tick he passes it");
    ok(lost.ended !== 1 && downhillScore(lost) < 150 && downhillScore(lost) > 0, `straight down without a turn does not finish and scores ${downhillScore(lost)}`);

    /* ---- the score */
    const done = (time: number): DownhillState => ({ ...s, tick: time, endTick: time, missed: 0, ended: 1 });
    ok(downhillScore(done(parAt[5]!)) === 200 && downhillScore(done(parAt[5]! + 120)) < 200 && downhillScore(done(DR_RUN_TICKS)) === 150, "a finish at par is 200, slower is less, and on the last tick 150");
    const short = (share: number): DownhillState => ({ ...s, ended: 2, py: Math.trunc(s.plan.finish * share) * 256 });
    ok(downhillScore(short(0.999)) < 150 && downhillScore(short(0.5)) < downhillScore(short(0.8)) && downhillScore(short(0.5)) >= 70, `short of the finish it goes by distance: half way ${downhillScore(short(0.5))}, the last metre ${downhillScore(short(0.999))}`);

    /* ---- the five others */
    for (const level of LEVELS) {
      const p = downhillGameFor(level, rev, parAtOfRev(level, seedsOf(level)[1]!)).init(seedsOf(level)[1]!) as DownhillState, five = downhillRivals(p.plan), ends = five.map((r) => r.splits[5]!);
      ok(five.length === 5 && new Set(ends).size === 5 && Math.min(...ends) > p.plan.par && ends.every((e) => five.every((r) => r.splits.every((t, i) => i === 0 || t > r.splits[i - 1]!)) && e < DR_RUN_TICKS * 1.2), `${level}: five others, home between ${(Math.min(...ends) / 60).toFixed(1)} and ${(Math.max(...ends) / 60).toFixed(1)} s, none as quick as the best run`);
    }
    {
      // Side by side with the best run: each keeps his own side, and slides over where their ways cross.
      let beside = 0, close = 0, most = 0;
      for (const level of LEVELS) for (const seed of seedsOf(level).slice(0, 6)) {
        const p = downhillGameFor(level, rev, parAtOfRev(level, seed)).init(seed) as DownhillState, m = new RaceMemory(), was: number[] = [];
        bestTrail(level, seed, rev)!.forEach((q, k) => downhillRivals(p.plan).forEach((r, i) => {
          const x = dvX(q.x / 256), at = dvZ(q.y / 256), o = r.at(k + 1), off = m.aside(i, o.x - x, o.s - at, at, k + 1);
          if (at > 45 && Math.abs(o.s - at) < 1) {
            beside++;
            if (Math.abs(o.x + off - x) < 1) close++;
          }
          most = Math.max(most, Math.abs(off - (was[i] ?? off)) * 60);
          was[i] = off;
        }));
      }
      ok(beside > 500 && close < beside / 10 && most < 4.1, `side by side with another skier he has a metre and more (${close} of ${beside} ticks nearer, where their ways cross), and nobody jumps across`);
    }

    /* ---- one thumb */
    const thumb = (script: (t: RaceThumb, tick: number) => void, n: number) => {
      const t = new RaceThumb(), acts: [number, number][] = [];
      let lean = 0;
      for (let i = 1; i <= n; i++) {
        script(t, i);
        const e = t.tick(i);
        if (e?.k === DH_INPUT_ACT) acts.push([i, e.a]);
        if (e?.k === DH_INPUT_LEAN) lean = e.a;
      }
      return { acts, lean };
    };
    const swipe = thumb((t, i) => (i === 10 ? t.touch("down", 200, 400) : i > 10 && i < 16 ? t.touch("move", 201, 400 + (i - 10) * 12) : i === 18 ? t.touch("up", 201, 460) : undefined), 60);
    ok(swipe.acts.length === 2 && swipe.acts[0]![1] === DH_TUCK && swipe.acts[1]![1] === DH_STAND && swipe.acts[0]![0] <= 13 && swipe.lean === 0, `a quick swipe down goes in ${swipe.acts[0]?.[0] ?? 0} − 10 ticks after the finger lands and the lift ends it`);
    const held = thumb((t, i) => (i === 10 ? t.touch("down", 200, 400) : i > 10 && i < 60 ? t.touch("move", 200, 400 + (i - 10) * 2) : undefined), 200);
    ok(held.acts.length === 1 && held.acts[0]![1] === DH_TUCK, "a slow drag down and hold stays down");
    const slide = thumb((t, i) => (i === 10 ? t.touch("down", 200, 400) : i > 10 && i < 40 ? t.touch("move", 200 + (i - 10) * 4, 400 + (i - 10)) : undefined), 60);
    ok(slide.acts.length === 0 && slide.lean === 64, `a sideways drag that wanders down is only a lean, and ${DRAG_FULL} px is all of it`);
    const both = thumb((t, i) => (i === 10 ? t.touch("down", 200, 400) : i > 10 && i <= 32 ? t.touch("move", 200 + (i - 10) * 2, 400) : i > 40 && i < 50 ? t.touch("move", 244, 400 + (i - 40) * 6) : undefined), 80);
    ok(both.acts.length === 1 && both.lean === 32, "he can fold down in the middle of a turn and keep the lean");
    const keys = thumb((t, i) => (i === 5 ? void t.key("down", "ArrowUp") : i === 6 ? void t.key("up", "ArrowUp") : i === 30 ? void t.key("down", "ArrowDown") : i === 60 ? void t.key("up", "ArrowDown") : i === 70 ? void t.key("down", "ArrowLeft") : undefined), 120);
    ok(keys.acts.map((a) => a[1]).join() === [DH_TUCK, DH_STAND, DH_TUCK, DH_STAND].join() && keys.lean < -40, "↑ is one push, ↓ is held, ← leans him left");
    const tilt = thumb((t, i) => ((t.tilt = 30), i === 40 ? t.touch("down", 200, 400) : i > 40 && i < 46 ? t.touch("move", 200, 400 + (i - 40) * 10) : i === 50 ? t.touch("up", 200, 450) : undefined), 80);
    ok(tilt.lean === 30 && tilt.acts.length === 2, "with tilt on, the phone leans him and the finger still pushes");
  },
});
/** The race as rooms deal it. */
export const proof: GameplayProof = raceProof(6);
/** The race as first built: rooms dealt it until 2 Jan 2027. */
export const proofV5: GameplayProof = { ...raceProof(5), laterPin: "downhillPreLevels", laterLevels: true };
