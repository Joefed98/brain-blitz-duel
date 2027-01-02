/**
 * Flightpath, bullRev 11 (docs/gameplay/games/bullseye.md). The oracle shoots as a person does: after the 0.25 s wait it
 * pulls to full draw over six inputs, holds one aim still until the breath runs, and lets go inside it on a tick at which
 * the arrow meets the X.
 */
import {
  BULLSEYE_REV_SETS, FP11_LEVELS, FP11_OVERHOLD_TICKS, FP11_STD_SPEC, FP_AIM_MAX, FP_ARROWS, FP_CHECKPOINT_INTERVAL, FP_DRAW, FP_DRAW_MAX, FP_FLY, FP_INPUT_HOLD,
  FP_INPUT_RELEASE, FP_READY, FP_RUN_TICKS, FP_STILL, FP_WIND_ACC, flightGame, fpBossAt, fpCheckpoint, fpFlightTicks, fpGustAt, fpInit, fpLevelName, fpSets, fpSetup,
  fpStdParts, fpStep, fpSwayAmp, type FpArrow, type FpLevel, type FpState,
} from "../../src/lib/arcade/flight10";
import type { ArcadeInputEvent } from "../../src/lib/arcade/engine";
import type { PuzzleData } from "../../src/lib/duel/types";
import * as dealt from "../../src/lib/duel/flightDealV11.server";
import { fpSway } from "../../src/lib/arcade/flight10";
import { LEVELS, REACT_TICKS, type GameplayProof } from "./proof";

const R = BULLSEYE_REV_SETS;
/** The pull: six inputs 3 ticks apart, the last at full draw. */
const PULL = [170, 340, 510, 680, 850, FP_DRAW_MAX];

/** The aim that puts a release at tick tr, in the held breath, in the middle of the boss as the arrow arrives. */
function aimAt(s: FpState, tr: number): { b: number; c: number } | null {
  const plan = s.setup.arrows[s.arrowIndex]!;
  const T = fpFlightTicks(FP_DRAW_MAX, plan.d);
  let vx = 0;
  let dx = 0;
  for (let t = 1; t <= T; t++) {
    vx += plan.wind * FP_WIND_ACC + fpGustAt(s.rng, fpLevelName(s), tr + t, s.rev, s.arrowIndex);
    dx += vx;
  }
  const boss = fpBossAt(plan, tr + T);
  const sway = fpSway({ ...s, drawV: FP_DRAW_MAX, breath: 1, breathUsed: 1, tick: tr });
  const b = Math.round((boss.x - dx - sway.x) / 64);
  const c = Math.round((boss.y - sway.y) / 64);
  return Math.abs(b) > FP_AIM_MAX || Math.abs(c) > FP_AIM_MAX ? null : { b, c };
}

function oracle(level: FpLevel, seed: number): ArcadeInputEvent[] | null {
  let s = fpInit(seed, level, R);
  const events: ArcadeInputEvent[] = [];
  const play = (at: FpState, evs: readonly ArcadeInputEvent[], until: (x: FpState) => boolean): FpState => {
    let x = at;
    let i = 0;
    while (!until(x) && !x.ended) x = fpStep(x, evs[i]?.t === x.tick + 1 ? evs[i++]! : null);
    return x;
  };
  while (!s.ended && s.arrowIndex < FP_ARROWS) {
    s = play(s, [], (x) => x.phase === FP_READY);
    if (s.ended) break;
    let best: { evs: ArcadeInputEvent[]; end: FpState } | null = null;
    // Steady for half the window, then the first release that is an X.
    for (let wait = REACT_TICKS; wait <= 180 && !best; wait += 6) {
      const full = s.tick + wait + (PULL.length - 1) * 3;
      const tr = full + FP_STILL + Math.floor(FP11_LEVELS[level].breath / 3);
      if (tr >= FP_RUN_TICKS) break;
      const aim = aimAt(s, tr);
      if (!aim) continue;
      const evs: ArcadeInputEvent[] = PULL.map((a, i) => ({ t: s.tick + wait + i * 3, k: FP_INPUT_HOLD, a, b: aim.b, c: aim.c, d: 0 }));
      evs.push({ t: tr, k: FP_INPUT_RELEASE, a: FP_DRAW_MAX, b: aim.b, c: aim.c, d: 0 });
      const n = s.arrows.length;
      const end = play(s, evs, (x) => x.arrows.length > n);
      if (end.arrows[n]?.x10) best = { evs, end };
    }
    if (!best) return null;
    events.push(...best.evs);
    s = best.end;
  }
  return events;
}

const arrow = (over: Partial<FpArrow>): FpArrow => ({ ring: 10, x10: 0, hoopOn: 0, hoop: 0, lx: 0, ly: 0, drawV: FP_DRAW_MAX, gust: 0, ...over });

export const proof: GameplayProof = {
  type: "bullseye",
  field: "bullRev",
  rev: R,
  spec: FP11_STD_SPEC,
  game: (level) => flightGame(level, R),
  checkpoint: fpCheckpoint,
  keys: ["tick", "checksum"],
  interval: FP_CHECKPOINT_INTERVAL,
  parts: fpStdParts,
  puzzle: (level, seed) => ({ type: "bullseye", seed, winds: [], bullRev: R, ...(level === "normal" ? {} : { level }), timeLimitMs: 63_000 }) as PuzzleData,
  oracle,
  seeds: (level) => dealt.FLIGHT_DEAL[level],
  dealFile: "src/lib/duel/flightDealV11.server.ts",
  dealName: "flight",
  laterPin: "sportsPreFeel",
  candidates: 260,
  levels: FP11_LEVELS,
  rules(ok) {
    const score = (arrows: FpArrow[]) => flightGame("normal", R).score({ ...fpInit(1, "normal", R), acted: 1, ended: 1, arrows });
    const x = arrow({ x10: 1 });
    ok(score([...Array(10).fill(x), arrow({}), arrow({})]) === 200 && score(Array(12).fill(x)) === 200 && score(Array(12).fill(arrow({}))) === 180, "ten X and two tens are 200, twelve X still 200, twelve tens 180");
    ok(score([arrow({ ring: 9 })]) === 13 && score([arrow({ ring: 9 }), arrow({ ring: 9 })]) === 27, "a half point is dropped once, on the arrow total (9 is 13, 9 and 9 are 27)");
    ok([150, 120, 90, 60].every((b, i) => FP11_LEVELS[LEVELS[i]!].breath === b), "the steady windows are 2.5, 2, 1.5 and 1 s");
    for (const level of LEVELS) {
      const L = FP11_LEVELS[level];
      ok(!L.heartbeat && L.hoops === 0, `${level} has no heartbeat and no hoops in its settings`);
      const set = (n: number) => Math.floor(n / 3) + 1;
      ok([1, 2, 3, 4, 5, 6].every((k) => fpSetup(k * 7919, level, R).arrows.every((a, n) => !a.hoop && (a.wind !== 0) === (L.wind > 0 && set(n) >= L.windFrom) && (a.slide !== 0) === L.slideEnds.includes(set(n)) && (a.d > 1800) === L.farSets.includes(set(n)))), `${level}'s wind, moving boss and longer range come on their own sets, with no hoop`);
      ok([1, 2, 3, 4].every((q) => Array.from({ length: FP_RUN_TICKS }, (_, t) => fpGustAt(77, level, t, R, (q - 1) * 3)).some((g) => g !== 0) === L.gustSets.includes(q)), `${level}'s gusts blow only on its gust sets`);
    }
    const N = FP11_LEVELS.normal;
    ok(N.windFrom === 2 && N.gustSets[0] === 3 && N.slideEnds[0] === 4, "Normal brings in wind, gusts and the moving boss a set at a time");
    // Overholding: the sway drops while the breath runs, then keeps growing.
    let s = fpInit(5, "normal", R);
    s = fpStep(s, { t: 1, k: FP_INPUT_HOLD, a: FP_DRAW_MAX, b: 0, c: 0, d: 0 });
    const amps: number[] = [];
    for (let t = 0; t < 400; t++) {
      amps.push(fpSwayAmp(s));
      s = fpStep(s, null);
    }
    const out = FP_STILL + N.breath;
    ok(s.phase === FP_DRAW && amps[30]! * 2 < amps[1]! && amps[out + 4]! > amps[1]! && amps[out + 60]! > amps[out + 10]! && amps[out + FP11_OVERHOLD_TICKS + 5]! >= amps[1]! * 2.9, "steady drops the sway to a third; held on past it the sway grows to three times its size");
    // The clock: an arrow already shot is flown out and counts.
    const evs = oracle("easy", dealt.FLIGHT_DEAL.easy[0]!)!;
    const shot = evs.find((e) => e.k === FP_INPUT_RELEASE)!;
    let c = fpInit(dealt.FLIGHT_DEAL.easy[0]!, "easy", R);
    while (c.tick < FP_RUN_TICKS - 10) c = fpStep(c, c.tick === 20 ? { ...shot, t: 21, k: FP_INPUT_HOLD } : null);
    c = fpStep(c, { ...shot, t: c.tick + 1 });
    ok(c.phase === FP_FLY, "an arrow is in flight 10 ticks before the end");
    while (!c.ended) c = fpStep(c, null);
    ok(c.tick === FP_RUN_TICKS && c.arrows.length === 1 && c.ended === 2, "an arrow shot before the clock runs out is flown out and counts");
    // The recap, and the same deal twice.
    const q = fpSets({ arrows: [arrow({ x10: 1 }), arrow({ ring: 9, lx: 256 * 8 }), arrow({ ring: 8, lx: -256 * 4 }), arrow({ ring: 0 })] });
    ok(q[0]!.rings === 27 && q[0]!.xs === 1 && q[0]!.group === 12 && q[1]!.group === null, "a set's recap: rings out of 30, X count, the furthest two arrows' distance");
    ok(LEVELS.every((l) => JSON.stringify(fpSetup(4242, l, R)) === JSON.stringify(fpSetup(4242, l, R))), "the same deal is the same four sets");
    ok(fpInit(1).rev === 10 && fpInit(1).over === undefined, "a round without the stamp stays bullRev 10");
  },
};
