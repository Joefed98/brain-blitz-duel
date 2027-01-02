/**
 * Flightpath, bullRev 12 (30 Dec 2026, "Sports feel"; docs/arcade-standard/bullseye.md "bullRev 12"). The oracle shoots as a
 * person does: 0.25 s after the arrow is nocked it presses, drags to its aim over eight inputs, waits for the ring to close
 * and lets go inside the steady window on a tick at which the dot is in the X.
 */
import {
  BULLSEYE_REV_TRUE, FP12_DRAW_TICKS, FP12_LEVELS, FP12_OVERHOLD_TICKS, FP12_STD_SPEC, FP13_LEVELS, FP_AIM_MAX, FP_ARROWS, FP_CHECKPOINT_INTERVAL, FP_DRAW, FP_DRAW_MAX, FP_FLY, FP_INPUT_HOLD,
  FP_INPUT_RELEASE, FP_READY, FP_RUN_TICKS, FP_SHOW, flightGame, fpBossAt, fpCheckpoint, fpFlight12, fpGust12, fpInit, fpLean, fpReticle, fpSettings, fpSetup, fpStdParts, fpStep, fpSway,
  fpSwayAmp, type FpArrow, type FpLevel, type FpState,
} from "../../src/lib/arcade/flight10";
import type { ArcadeInputEvent } from "../../src/lib/arcade/engine";
import type { PuzzleData } from "../../src/lib/duel/types";
import * as dealt from "../../src/lib/duel/flightDealV12.server";
import { LEVELS, REACT_TICKS, type GameplayProof } from "../sports-gameplay/proof";

const R = BULLSEYE_REV_TRUE;
const DRAG = 8;
const hold = (t: number, b: number, c: number): ArcadeInputEvent => ({ t, k: FP_INPUT_HOLD, a: FP_DRAW_MAX, b, c, d: 0 });
const loose = (t: number, b: number, c: number): ArcadeInputEvent => ({ t, k: FP_INPUT_RELEASE, a: FP_DRAW_MAX, b, c, d: 0 });

/** The aim that puts the dot in the middle of the X at tick `tr`, the hand steady. */
export function flight12Aim(s: FpState, tr: number): { b: number; c: number } | null {
  const plan = s.setup.arrows[s.arrowIndex]!;
  const boss = fpBossAt(plan, tr + fpFlight12(plan.d));
  const held = { ...s, tick: tr, drawV: FP_DRAW_MAX, breathUsed: 1, steady: fpSettings(s).steady! };
  const w = fpSway(held);
  const b = Math.round((boss.x - w.x - fpLean(held)) / 64);
  const c = Math.round((boss.y - w.y) / 64);
  return Math.abs(b) > FP_AIM_MAX || Math.abs(c) > FP_AIM_MAX ? null : { b, c };
}

/** `rev`: bullRev 13 (the difficulty pass, 2 Jan 2027) is shot the same way on its own levels. */
export function flight12Oracle(level: FpLevel, seed: number, rev: number = R): ArcadeInputEvent[] | null {
  const L = rev > R ? FP13_LEVELS[level] : FP12_LEVELS[level];
  let s = fpInit(seed, level, rev);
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
    for (let wait = REACT_TICKS; wait <= 180 && !best; wait += 6) {
      const press = s.tick + wait;
      const tr = press + FP12_DRAW_TICKS + 8 + L.steady + Math.floor(L.breath / 3);
      if (tr >= FP_RUN_TICKS) break;
      const aim = flight12Aim(s, tr);
      if (!aim) continue;
      const evs = [hold(press, s.aimX, s.aimY)];
      for (let i = 1; i <= DRAG; i++) evs.push(hold(press + 2 + i * 2, Math.round(s.aimX + ((aim.b - s.aimX) * i) / DRAG), Math.round(s.aimY + ((aim.c - s.aimY) * i) / DRAG)));
      evs.push(loose(tr, aim.b, aim.c));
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
  laterPin: "arcadePreDifficulty",
  spec: FP12_STD_SPEC,
  game: (level) => flightGame(level, R),
  checkpoint: fpCheckpoint,
  keys: ["tick", "checksum"],
  interval: FP_CHECKPOINT_INTERVAL,
  parts: fpStdParts,
  puzzle: (level, seed) => ({ type: "bullseye", seed, winds: [], bullRev: R, ...(level === "normal" ? {} : { level }), timeLimitMs: 63_000 }) as PuzzleData,
  oracle: (level, seed) => flight12Oracle(level, seed),
  seeds: (level) => dealt.FLIGHT12_DEAL[level],
  dealFile: "src/lib/duel/flightDealV12.server.ts",
  dealName: "flight12",
  candidates: 260,
  levels: FP12_LEVELS,
  rules(ok) {
    const score = (arrows: FpArrow[]) => flightGame("normal", R).score({ ...fpInit(1, "normal", R), acted: 1, ended: 1, arrows });
    const x = arrow({ x10: 1 });
    ok(score([...Array(10).fill(x), arrow({}), arrow({})]) === 200 && score(Array(12).fill(x)) === 200 && score(Array(12).fill(arrow({}))) === 180, "ten X and two tens are 200, twelve X still 200, twelve tens 180");
    ok(score([arrow({ ring: 9 })]) === 13 && score([arrow({ ring: 9 }), arrow({ ring: 9 })]) === 27, "a half point is dropped once, on the arrow total");

    // The sight is the truth: wherever and whenever it is loosed, the arrow strikes the face at the dot of that tick.
    let far = 0;
    let shots = 0;
    let outside = 0;
    for (const level of LEVELS) for (let k = 1; k <= 12; k++) {
      let s = fpInit(k * 104729, level, R);
      let n = k;
      while (!s.ended) {
        n = (n * 48271) % 2147483647;
        const input = s.phase === FP_READY ? hold(s.tick + 1, s.aimX, s.aimY) : null;
        if (s.phase !== FP_DRAW || s.drawV < FP_DRAW_MAX || n % 37) {
          s = fpStep(s, s.phase === FP_DRAW && n % 5 === 0 ? hold(s.tick + 1, s.aimX + (n % 41) - 20, s.aimY + (n % 29) - 14) : input);
          continue;
        }
        // What the screen would show on the very tick of the release.
        const shown = fpReticle({ ...s, tick: s.tick + 1 });
        const boss = fpBossAt(s.setup.arrows[s.arrowIndex]!, s.tick + 1);
        if (Math.hypot(shown.x - shown.cx, shown.y - shown.cy) > shown.r + 2) outside++;
        s = fpStep(s, loose(s.tick + 1, s.aimX, s.aimY));
        while (s.phase === FP_FLY) s = fpStep(s, null);
        const a = s.arrows.at(-1);
        if (!a) break;
        shots++;
        far = Math.max(far, Math.abs(a.lx - (shown.x - boss.x)), Math.abs(a.ly - (shown.y - boss.y)));
      }
    }
    ok(shots > 300 && far <= 1, `every arrow strikes the face at the dot (${shots} loosed at any moment, the furthest off by ${far} of 256ths of a cm)`);
    ok(outside === 0, "the dot is never outside the ring");

    for (const level of LEVELS) {
      const L = FP12_LEVELS[level];
      const set = (n: number) => Math.floor(n / 3) + 1;
      ok([1, 2, 3, 4, 5, 6].every((k) => fpSetup(k * 7919, level, R).arrows.every((a, n) => {
        const off = Math.hypot(a.start!.x, a.start!.y) / 4;
        return !a.hoop && off >= L.off * 0.74 - 1 && off <= L.off * 1.01 + 1 && (a.wind !== 0) === (L.wind > 0 && set(n) >= L.windFrom) && (a.slide !== 0) === L.slideEnds.includes(set(n)) && (a.d > 1800) === L.farSets.includes(set(n));
      })), `${level}: every arrow starts off the gold; wind, moving boss and longer range come on their own sets`);
      const gusts = (q: number) => Array.from({ length: FP_RUN_TICKS }, (_, t) => fpGust12(77, level, t, (q - 1) * 3));
      ok([1, 2, 3, 4].every((q) => gusts(q).some((g) => g.lean !== 0) === L.gustSets.includes(q)), `${level}'s gusts blow only on its gust sets`);
      ok([1, 2, 3, 4].every((q) => gusts(q).every((g, t, all) => g.lean === 0 || (g.flag !== 0 && Array.from({ length: 24 }, (_, i) => all[t - i]?.flag).every((v) => v === undefined || v !== 0 || all[t - 1]?.lean !== 0)))), `${level}'s flags snap out before a gust leans the sight`);
      // Held still the ring closes, stays closed for the breath, then opens again.
      let s = fpStep(fpInit(5, level, R), hold(1, 0, 0));
      const amps: number[] = [];
      for (let t = 0; t < 400; t++) {
        amps.push(fpSwayAmp(s));
        s = fpStep(s, null);
      }
      const shut = FP12_DRAW_TICKS + L.steady + 4;
      ok(amps[0] === L.sway * 256 && amps.slice(shut, shut + L.breath - 8).every((a) => a === Math.floor((L.hold * 256) / 10)) && amps[shut + L.breath + 40]! > amps[shut]! * 2 && amps[shut + L.breath + FP12_OVERHOLD_TICKS + 8] === (L.sway * 256 * 3) / 2, `${level}: the ring closes, stays closed for its breath, then opens to half again its first size`);
      ok(amps.every((a, t) => t === 0 || Math.abs(a - amps[t - 1]!) <= 256), `${level}: the wobble never jumps`);
    }
    // A slow drag still steadies; a fast one opens the ring; a lift before the bow is drawn shoots nothing and loses nothing.
    let slow = fpStep(fpInit(9, "normal", R), hold(1, 0, 0));
    let fast = slow;
    for (let t = 2; t < 100; t++) {
      slow = fpStep(slow, hold(t, t * 3, 0));
      fast = fpStep(fast, hold(t, (t % 2) * 40, 0));
    }
    ok(slow.breath === 1 && fast.breath === 0 && fast.steady === 0, "a slow drag still steadies the hand, a fast one does not");
    let early = fpStep(fpInit(9, "normal", R), hold(1, 40, 24));
    early = fpStep(early, loose(2, 40, 24));
    ok(early.phase === FP_READY && early.arrows.length === 0 && early.arrowIndex === 0 && early.aimX === 40, "a lift before the bow is drawn lowers it: no arrow is spent and the aim stays");
    // A press during a flight draws the next arrow as soon as it is nocked.
    let q = fpInit(9, "normal", R);
    q = fpStep(q, hold(1, 0, 0));
    while (q.drawV < FP_DRAW_MAX) q = fpStep(q, null);
    q = fpStep(q, loose(q.tick + 1, 0, 0));
    ok(q.phase === FP_FLY, "the arrow is away");
    q = fpStep(q, hold(q.tick + 1, 60, -20));
    while (q.phase === FP_FLY || q.phase === FP_SHOW) q = fpStep(q, null);
    ok(q.phase === FP_DRAW && q.arrowIndex === 1 && q.aimX === 60 && q.aimY === -20, "a press made early draws the next arrow the moment it is nocked");
    // The clock: an arrow already loosed is flown out and counts.
    let c = fpStep(fpInit(3, "easy", R), hold(1, 0, 0));
    while (c.tick < FP_RUN_TICKS - 10) c = fpStep(c, null);
    c = fpStep(c, loose(c.tick + 1, 0, 0));
    ok(c.phase === FP_FLY, "an arrow is in flight 10 ticks before the end");
    while (!c.ended) c = fpStep(c, null);
    ok(c.tick === FP_RUN_TICKS && c.arrows.length === 1 && c.ended === 2, "an arrow shot before the clock runs out is flown out and counts");
    ok(LEVELS.every((l) => JSON.stringify(fpSetup(4242, l, R)) === JSON.stringify(fpSetup(4242, l, R))), "the same deal is the same four sets");
    const old = fpInit(1, "normal", 11);
    ok(old.steady === undefined && old.setup.arrows[0]!.start === undefined && fpInit(1).rev === 10, "older rounds carry none of it");
  },
};
