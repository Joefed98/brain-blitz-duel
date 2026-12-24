/** Swish, binRev 11 (docs/gameplay/games/bintoss.md). */
import { BINTOSS_CHECKPOINT_INTERVAL, binTossCheckpoint, binTossGameFor } from "../../src/lib/arcade/binToss";
import {
  BINTOSS_REV_ROUTE, SW11_LEVELS, SW11_POINTS, SW11_STD_SPEC, SW_GLASS, SW_INPUT_THROW, SW_RUN_TICKS, SW_THROWS, sw11Points, swInit, swishGame, swStdParts, swStep,
  type SwState, type SwThrow,
} from "../../src/lib/arcade/swish10";
import type { PuzzleData } from "../../src/lib/duel/types";
import * as dealt from "../../src/lib/duel/swishDealV11.server";
import { swTry } from "../swish10-oracle";
import { LEVELS, type GameplayProof, type Level } from "./proof";
import { sw11Calls, sw11OracleEvents } from "./swish-routes";

const callsOf = (level: Level, seed: number): readonly number[] | null => {
  const row = dealt.SWISH_DEAL[level].find((r) => r[0] === seed);
  return row ? row.slice(1) : sw11Calls(seed, level);
};
const t = (over: Partial<SwThrow>): SwThrow => ({ in: 1, bank: 0, called: 0, call: 0, order: [], out: 1, crack: 0, rim: 0, ...over });

export const proof: GameplayProof = {
  type: "bintoss",
  field: "binRev",
  rev: BINTOSS_REV_ROUTE,
  laterPin: "sportsPreControls",
  spec: SW11_STD_SPEC,
  game: (level, puzzle) => binTossGameFor(BINTOSS_REV_ROUTE, level, (puzzle as { swCalls?: number[] }).swCalls),
  checkpoint: binTossCheckpoint,
  keys: ["tick", "phase", "throwIndex", "resolved", "baskets", "x", "y", "vx", "vy", "wind", "checksum"],
  interval: BINTOSS_CHECKPOINT_INTERVAL,
  parts: swStdParts,
  puzzle: (level, seed) => ({ type: "bintoss", seed, binRev: BINTOSS_REV_ROUTE, ...(level === "normal" ? {} : { level }), swCalls: [...(callsOf(level, seed) ?? [])] }) as PuzzleData,
  oracle: (level, seed) => {
    const calls = callsOf(level, seed);
    return calls ? sw11OracleEvents(seed, level, calls) : null;
  },
  seeds: (level) => dealt.SWISH_DEAL[level].map((r) => r[0]!),
  extras: (level, seed) => sw11Calls(seed, level),
  extrasNote: "for each of its ten throws, the calls it offers (sw11Candidates' bits, each proved possible)",
  dealFile: "src/lib/duel/swishDealV11.server.ts",
  dealName: "swish",
  candidates: 80,
  levels: SW11_LEVELS,
  rules(ok) {
    const seed = dealt.SWISH_DEAL.hard[0]![0]!;
    const base = swInit(seed, "hard", BINTOSS_REV_ROUTE, dealt.SWISH_DEAL.hard[0]!.slice(1));
    const at = (n: number, over: Partial<SwThrow>) => sw11Points({ setups: base.setups.slice(n), throws: [t(over)] });
    const dn = base.setups.findIndex((s) => s.calls.some((c) => c.length > 1));
    const dc = base.setups[dn]!.calls.findIndex((c) => c.length > 1) + 1;
    ok(at(dn, {}) === 10 && at(dn, { order: [0] }) === 15 && at(dn, { order: [0], call: 1, called: 1 }) === 20 && at(dn, { order: [0, 1], call: dc, called: 1 }) === 25 && at(dn, { order: [1], call: 1 }) === 10 && at(dn, { in: 0 }) === 0, "straight 10, uncalled 15, called 20, two called 25, a missed call 10, a miss 0");
    ok(SW11_POINTS.single * SW_THROWS === 200, "ten called shots are exactly 200");
    // The plan: Normal brings its three mechanics in one at a time, Hard two at once, Expert all three.
    const N = SW11_LEVELS.normal.plan;
    ok(N.every((p) => p.length <= 1) && ["m", "b", "d"].every((x) => N.includes(x)) && SW11_LEVELS.hard.plan.every((p) => p.length === 2) && SW11_LEVELS.expert.plan.every((p) => p === "mbd"), "Normal adds a moving item, a moving bucket and two-item calls apart; Hard two at a time; Expert all");
    let planOk = true;
    let feasible = 0;
    let offered = 0;
    let few = true;
    for (const level of LEVELS) for (const row of dealt.SWISH_DEAL[level].slice(0, 3)) {
      const s = swInit(row[0]!, level, BINTOSS_REV_ROUTE, row.slice(1));
      s.setups.forEach((q, n) => {
        const p = SW11_LEVELS[level].plan[n]!;
        if (q.items.some((it) => it.mv) !== (p.includes("m") && q.items.length > 0) || Boolean(q.per) !== p.includes("b") || (!p.includes("d") && q.calls.some((c) => c.length > 1))) planOk = false;
        if (q.items.length < 1 || q.items.length > 3 || q.calls.length < 1 || q.calls.length > 4) few = false;
        // Every offered call can be sunk: a fresh search with a finer grid at a time of its own.
        if (level === "normal" || level === "easy") {
          for (const c of q.calls) {
            offered++;
            let hit = false;
            for (let phase = 0; phase < (q.per || q.items.some((it) => it.mv) ? 6 : 1) && !hit; phase++)
              for (let vz = 400; vz <= 1792 && !hit; vz += 44) for (let vx = -1792; vx <= 1792 && !hit; vx += 44) {
                const r = swTry(q, 300 + phase * 37, vx, vz);
                let k = 0;
                for (const i of r.order) if (i === c[k]) k++;
                if (r.out === 1 && k >= c.length) hit = true;
              }
            if (hit) feasible++;
          }
        }
      });
    }
    ok(planOk, "every dealt set-up moves exactly what its throw's plan says");
    ok(few, "every throw has one to three items and one to four calls");
    ok(feasible === offered, `every call offered can be sunk (${feasible} of ${offered})`);
    // Glass: its first bank is a crack, its second drops the ball.
    ok(dealt.SWISH_DEAL.easy.every((r) => swInit(r[0]!, "easy", BINTOSS_REV_ROUTE, r.slice(1)).setups.every((q) => q.items.length === 1 && q.items[0]!.kind !== SW_GLASS)), "Easy has one item and no glass");
    // The clock: a ball thrown before the end is played out.
    const calls = dealt.SWISH_DEAL.easy[0]!.slice(1);
    const seed0 = dealt.SWISH_DEAL.easy[0]![0]!;
    const shot = sw11OracleEvents(seed0, "easy", calls)[0]!;
    let s: SwState = swInit(seed0, "easy", BINTOSS_REV_ROUTE, calls);
    while (s.tick < SW_RUN_TICKS - 10) s = swStep(s, null);
    s = swStep(s, { ...shot, t: s.tick + 1, k: SW_INPUT_THROW });
    while (!s.ended) s = swStep(s, null);
    ok(s.tick === SW_RUN_TICKS && s.throws.length === 1 && s.baskets === 1 && sw11Points(s) === 20, "a ball thrown before the clock runs out is played out and counts");
    ok(swishGame("hard").score(swInit(1, "hard")) === 0 && (swInit(1, "hard").rev ?? 0) === 10, "a round without the stamp stays binRev 10");
  },
};
