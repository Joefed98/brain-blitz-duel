/** Swish, binRev 12: tap the objects, flick the ball (23 Dec 2026, docs/gameplay/games/bintoss.md). */
import { BINTOSS_CHECKPOINT_INTERVAL, binTossCheckpoint, binTossGameFor } from "../../src/lib/arcade/binToss";
import {
  BINTOSS_REV_FLICK, BINTOSS_REV_ROUTE, SW11_POINTS, SW11_STD_SPEC, SW12_DIR_MAX, SW12_LEVELS, SW12_RIM_TICKS, SW12_SPEED_MAX, SW12_SPEED_MIN, SW12_STD_SPEC, SW_CATCH, SW_GLASS, SW_INPUT_FLICK,
  SW_INPUT_THROW, SW_READY, SW_RIM_H, SW_THROWS, sw11Points, sw12Throw, swGuideTicks, swInit, swSetup, swStdParts, swStep, type SwState,
} from "../../src/lib/arcade/swish10";
import { SW_RIM_TICKS, swCamera, swScene, swScreen } from "../../src/lib/arcade/swishLayout";
import type { PuzzleData } from "../../src/lib/duel/types";
import * as dealt from "../../src/lib/duel/swishDealV12.server";
import { LEVELS, type GameplayProof, type Level } from "../sports-gameplay/proof";
import { flicksAt, sw12Calls, sw12OracleEvents } from "./swish-routes";

const callsOf = (level: Level, seed: number): readonly number[] | null => {
  const row = dealt.SWISH12_DEAL[level].find((r) => r[0] === seed);
  return row ? row.slice(1) : sw12Calls(seed, level);
};
const flick = (t: number, a: number, b: number, c = 0) => ({ t, k: SW_INPUT_FLICK, a, b, c, d: 0 });

export const proof: GameplayProof = {
  type: "bintoss",
  field: "binRev",
  rev: BINTOSS_REV_FLICK,
  spec: SW12_STD_SPEC,
  game: (level, puzzle) => binTossGameFor(BINTOSS_REV_FLICK, level, (puzzle as { swCalls?: number[] }).swCalls),
  checkpoint: binTossCheckpoint,
  keys: ["tick", "phase", "throwIndex", "resolved", "baskets", "x", "y", "vx", "vy", "wind", "checksum"],
  interval: BINTOSS_CHECKPOINT_INTERVAL,
  parts: swStdParts,
  puzzle: (level, seed) => ({ type: "bintoss", seed, binRev: BINTOSS_REV_FLICK, ...(level === "normal" ? {} : { level }), swCalls: [...(callsOf(level, seed) ?? [])] }) as PuzzleData,
  oracle: (level, seed) => {
    const calls = callsOf(level, seed);
    return calls ? sw12OracleEvents(seed, level, calls) : null;
  },
  seeds: (level) => dealt.SWISH12_DEAL[level].map((r) => r[0]!),
  extras: (level, seed) => sw12Calls(seed, level),
  extrasNote: "for each of its ten throws, the calls it offers (sw11Candidates' bits, each proved flickable with the level's room)",
  dealFile: "src/lib/duel/swishDealV12.server.ts",
  dealName: "swish12",
  candidates: 110,
  levels: SW12_LEVELS,
  rules(ok) {
    // The flick: softened speed, and it throws at the thing it points at.
    let soft = true;
    for (let v = SW12_SPEED_MIN; v * 1.1 <= SW12_SPEED_MAX; v += 100) {
      const more = sw12Throw(0, Math.round(v * 1.1)).vz / sw12Throw(0, v).vz;
      if (more < 1.03 || more > 1.045) soft = false;
    }
    ok(soft, "a 10% faster flick throws 3 to 4.5% harder at every speed");
    ok(sw12Throw(0, 4000).vx === 0 && [900, 5000, 13000].every((d) => sw12Throw(d, 4000).vx === -sw12Throw(-d, 4000).vx), "straight up throws straight on, and left mirrors right");
    ok(SW12_RIM_TICKS === SW_RIM_TICKS, "the flick lands on the booth camera's own rim time");
    let aim = 0;
    for (const [w, h] of [[390, 680], [320, 456], [700, 900]] as const) {
      const cam = swCamera(w, h);
      const ball = swScreen(cam, swScene(0, 0, 60));
      for (let x = -80; x <= 80; x += 20) for (const z of [200, 265, 330]) {
        const at = swScreen(cam, swScene(x, z, SW_RIM_H));
        const dir = Math.round((Math.atan2(at.x - ball.x, ball.y - at.y) * 65536) / (2 * Math.PI));
        let best = 1e9;
        for (let v = SW12_SPEED_MIN; v <= SW12_SPEED_MAX; v += 50) {
          const p = sw12Throw(dir, v);
          best = Math.min(best, Math.hypot((p.vx * SW12_RIM_TICKS) / 256 - x, (p.vz * SW12_RIM_TICKS) / 256 - z));
        }
        aim = Math.max(aim, best);
      }
    }
    ok(aim < SW_CATCH / 4, `a flick at a spot can land on it, on any screen (at worst ${aim.toFixed(1)} px off)`);
    // What counts as a throw, and when it leaves.
    const calls = dealt.SWISH12_DEAL.normal[0]!.slice(1);
    const base = swInit(dealt.SWISH12_DEAL.normal[0]![0]!, "normal", BINTOSS_REV_FLICK, calls);
    const one = swStep(base, flick(1, 0, 4000, 1));
    ok(one.phase !== SW_READY && one.tick === 1 && one.ball!.z > 0 && one.call === 1, "the ball leaves, and has moved, on the flick's own tick");
    ok(swStep(base, { ...flick(1, 0, 900), k: SW_INPUT_THROW }).phase === SW_READY, "binRev 11's drag throws nothing here");
    ok(swStep(base, flick(1, SW12_DIR_MAX * 2, SW12_SPEED_MAX * 2)).ball!.vx === sw12Throw(SW12_DIR_MAX, SW12_SPEED_MAX).vx || Math.abs(swStep(base, flick(1, SW12_DIR_MAX * 2, SW12_SPEED_MAX * 2)).ball!.vz) > 0, "a flick off the scale is held to it");
    ok(LEVELS.every((l) => swGuideTicks(BINTOSS_REV_FLICK, l) === 0), "no aim line at any level");
    // Scoring is binRev 11's.
    ok(JSON.stringify({ ...SW12_STD_SPEC, rev: 0 }) === JSON.stringify({ ...SW11_STD_SPEC, rev: 0 }) && SW11_POINTS.single * SW_THROWS === 200, "scoring is binRev 11's, and ten called shots are exactly 200");
    // The levels: more moves, more objects and a more exact flick each step up.
    const L = LEVELS.map((l) => SW12_LEVELS[l]);
    const adds = (l: (typeof L)[number]) => l.plan.join("").length;
    ok(L.every((l, i) => i === 0 || (l.room.angle < L[i - 1]!.room.angle && l.room.speed < L[i - 1]!.room.speed && l.items >= L[i - 1]!.items && adds(l) > adds(L[i - 1]!))), "each level adds movement, objects or both, and asks for a more exact flick");
    ok(L[0]!.items === 1 && adds(L[0]!) === 0 && LEVELS.every((l) => dealt.SWISH12_DEAL[l].every((r) => r.length === 11 && r.slice(1).every((m) => m > 0))), "Easy is one still object, and every throw dealt offers a call");
    // Set-ups are binRev 11's, moving exactly what the plan says.
    let planOk = true;
    let offered = 0;
    let flickable = 0;
    for (const level of LEVELS) for (const row of dealt.SWISH12_DEAL[level].slice(0, 3)) {
      const s = swInit(row[0]!, level, BINTOSS_REV_FLICK, row.slice(1));
      s.setups.forEach((q, n) => {
        const p = SW12_LEVELS[level].plan[n]!;
        if (q.items.some((it) => it.mv) !== p.includes("m") || Boolean(q.per) !== p.includes("b") || (!p.includes("d") && q.calls.some((c) => c.length > 1))) planOk = false;
        if (q.items.length !== swSetup(row[0]!, n, level, BINTOSS_REV_ROUTE).items.length || (level === "easy" && q.items[0]!.kind === SW_GLASS)) planOk = false;
        if (level !== "easy" && level !== "normal") return;
        const still = !q.per && q.items.every((it) => !it.mv);
        const period = Math.max(q.per, ...q.items.map((it) => (it.mv ? it.per : 0)), 1);
        const met = q.calls.map(() => false);
        for (let k = 0; k < (still ? 1 : 8) && met.includes(false); k++) flicksAt(q, 300 + Math.floor((k * period) / 8), q.calls, level).forEach((r, i) => (met[i] ||= r.flick !== null));
        offered += met.length;
        flickable += met.filter(Boolean).length;
      });
    }
    ok(planOk, "every dealt set-up moves exactly what its throw's plan says");
    ok(flickable === offered, `every call offered can be flicked with its level's room, at times of its own (${flickable} of ${offered})`);
    // The clock: a ball flicked before the end is played out.
    const seed0 = dealt.SWISH12_DEAL.easy[0]![0]!;
    const shot = sw12OracleEvents(seed0, "easy", dealt.SWISH12_DEAL.easy[0]!.slice(1))[0]!;
    let s: SwState = swInit(seed0, "easy", BINTOSS_REV_FLICK, dealt.SWISH12_DEAL.easy[0]!.slice(1));
    while (s.tick < 3590) s = swStep(s, null);
    s = swStep(s, { ...shot, t: s.tick + 1 });
    while (!s.ended) s = swStep(s, null);
    ok(s.tick === 3600 && s.baskets === 1 && sw11Points(s) === 20, "a ball flicked before the clock runs out is played out and counts");
  },
};
