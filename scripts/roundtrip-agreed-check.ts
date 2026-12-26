/**
 * Round Trip on its agreed rules (roundTripRev 2, 22 Dec 2026; docs/gameplay/games/roundtrip.md). ~20 s; CHECKS_FULL=1
 * 200 seeds a level.
 *  1. Deals: the stored best is the exact shortest loop, tolls in (Held–Karp from another start town agrees); Hard's towns
 *     stand in clusters where going to the nearest town next costs at least 5 % over; every deal reaches 200 from the
 *     phone's half alone.
 *  2. A closed loop: Undo opens it, the last close is the one timed and measured, Finish ends it, a closed loop left at
 *     time is scored as it stands, an opened one is open.
 *  3. The same loop drawn the other way, and an equal loop, score the same; crossing legs are never refused.
 *  4. Tolls: a leg over the river pays every crossing, the ferry's own leg one fewer; the pen's live price agrees.
 *  5. Open loops: 120 × legs ÷ towns. The fast-and-poor against slow-and-careful figures are printed for tuning.
 */
import { ROUND_TRIP_LEVEL_RULES, encodeRoundTrip, heldKarp, legCrossings, legDistanceKm, loopLengthKm, riverCrossings, roundTripCosts, type RoundTripEvent, type RoundTripPuzzleData } from "../src/lib/duel/roundTrip";
import { ROUND_TRIP_AGREED, ROUND_TRIP_REV_AGREED, nearestTownLoop, penLegCostKm } from "../src/lib/duel/agreed/roundTrip";
import { FULL, LEVELS, deal, dealBasics, done, grade, ok, partsOf, publicHalf, roomSeeds } from "./logic-agreed-b-kit";

const draw = (order: readonly number[], closeMs: number, startMs = 0): RoundTripEvent[] => [
  ...order.slice(1).map((town, i) => ({ k: "join" as const, town, t: Math.round(startMs + ((closeMs - startMs) * (i + 1)) / order.length) })),
  { k: "join", town: 0, t: closeMs },
];
const seeds = roomSeeds(FULL ? 200 : 25);

for (const level of LEVELS) {
  const rule = ROUND_TRIP_LEVEL_RULES[level];
  let top = 0;
  let nearest = 0;
  for (const seed of seeds) {
    const p = deal<RoundTripPuzzleData>("roundtrip", level, seed);
    const at = `${level} seed ${seed}`;
    if (seed === seeds[0]) dealBasics("roundtrip", level, seed, ["solution"]);
    const n = p.towns.length;
    ok(p.roundTripRev === ROUND_TRIP_REV_AGREED && n === rule.towns && p.timeLimitMs === rule.timeMs, `${at}: stamp, towns and clock`);
    ok(p.towns.every((a, i) => p.towns.every((b, j) => i === j || legDistanceKm(a, b) >= rule.gapKm)), `${at}: no two towns closer than ${rule.gapKm} km`);
    const pub = publicHalf(p);
    const C = roundTripCosts(pub);
    const tour = heldKarp(C).tour;
    const turned = p.towns.map((_, i) => (i + 1) % n);
    ok(Math.abs(heldKarp(turned.map((a) => turned.map((b) => C[a]![b]!))).len - p.bestKm) < 1e-9, `${at}: the best is exact from another start`);
    const near = loopLengthKm(C, nearestTownLoop(C)) / p.bestKm - 1;
    nearest += near;
    if (level === "hard") {
      ok(near >= ROUND_TRIP_AGREED.hardNearestOver, `${at}: nearest town next is ${(near * 100).toFixed(1)} % over`);
      // Four groups: joining towns closer than a spread's width leaves at most four pieces.
      const seen = new Set<number>();
      let pieces = 0;
      for (let s = 0; s < n; s++) {
        if (seen.has(s)) continue;
        pieces++;
        const todo = [s];
        while (todo.length) {
          const a = todo.pop()!;
          if (seen.has(a)) continue;
          seen.add(a);
          for (let b = 0; b < n; b++) if (!seen.has(b) && legDistanceKm(p.towns[a]!, p.towns[b]!) <= 2 * ROUND_TRIP_AGREED.hardSpreadKm) todo.push(b);
        }
      }
      ok(pieces <= ROUND_TRIP_AGREED.hardClusters.length, `${at}: ${pieces} groups of towns`);
    }
    const limit = p.timeLimitMs;
    const send = (events: RoundTripEvent[], left = 0, received?: number) => grade(p, encodeRoundTrip(events), left, received);
    const best = [...draw(tour, 28_000), { k: "finish" as const, t: 29_500 }];
    const g = send(best, limit - 29_500, limit - 29_600);
    if (g.score === 200 && g.isCorrect && g.storedMs === limit - 28_000) top++;
    else ok(false, `${at}: the best loop, finished, scores 200 (got ${g.score})`);
    if (seed !== seeds[0] && seed !== seeds[1] && seed !== seeds[2]) continue;

    // 2. Revising a closed loop.
    ok(send(draw(tour, 28_000)).score === 200, `${at}: closed and left to the clock, it still counts`);
    const poor = [0, ...tour.slice(1).sort((a, b) => a - b)];
    const revised = [...draw(poor, 20_000), { k: "clear" as const, t: 21_000 }, ...draw(tour, 50_000, 21_000)];
    const straight = send(draw(tour, 50_000));
    ok(send(revised).score === straight.score && send(revised).storedMs === limit - 50_000, `${at}: a revised loop is scored on its last close, never the earlier one`);
    const undone = [...draw(tour, 20_000), { k: "undo" as const, t: 21_000 }];
    const open = send(undone);
    ok(!open.isCorrect && open.score === Math.round((120 * (n - 1)) / n), `${at}: an undone close is an open loop (${open.score})`);
    const again = send([...undone, { k: "join" as const, town: 0, t: 45_000 }]);
    ok(again.isCorrect && again.storedMs === limit - 45_000 && again.score < 200 && again.score === send(draw(tour, 45_000)).score, `${at}: closing again takes the new time`);
    ok(send([...best, { k: "undo" as const, t: 30_000 }, { k: "clear" as const, t: 31_000 }]).score === 200, `${at}: nothing after Finish counts`);
    ok(send([{ k: "finish" as const, t: 10 }, ...draw(tour, 28_000)]).score === 200, `${at}: Finish on an open loop does nothing`);
    ok(!grade(p, encodeRoundTrip(draw(tour, 28_000)), limit - 20_000, limit - 20_000).isCorrect, `${at}: a close after the receipt does not count`);

    // 3. Reversed, and crossing legs.
    ok(send(draw([0, ...tour.slice(1).reverse()], 28_000)).score === 200, `${at}: the best loop the other way round`);
    for (let i = 1; i + 2 < n; i++) {
      const o = [...tour.slice(0, i), ...tour.slice(i, i + 3).reverse(), ...tour.slice(i + 3)];
      if (!legCrossings(p.towns, o, true).length) continue;
      const x = send(draw(o, 28_000));
      ok(x.isCorrect && x.score >= 175 && (x.score < 200 || Math.abs(loopLengthKm(C, o) - p.bestKm) < 1e-6), `${at}: a crossing loop is accepted at its own length (${x.score})`);
      break;
    }
    // Every loop no longer than the best scores 200 (an equal alternative included).
    for (let i = 1; i < n; i++)
      for (let j = i + 1; j < n; j++) {
        const o = [...tour.slice(0, i), ...tour.slice(i, j + 1).reverse(), ...tour.slice(j + 1)];
        const len = loopLengthKm(C, o);
        const s = send(draw(o, 28_000)).score;
        if ((len <= p.bestKm * (1 + 1e-9)) !== (s === 200)) ok(false, `${at}: ${len} km against ${p.bestKm} scores ${s}`);
      }

    // 4. Tolls.
    if (p.river) {
      const [a, b] = p.ferry!;
      ok(Math.abs(C[a]![b]! - legDistanceKm(p.towns[a]!, p.towns[b]!)) < 1e-9, `${at}: the ferry leg has no toll`);
      for (let i = 0; i < n; i++)
        for (let j = 0; j < n; j++) {
          if (i === j || (i === a && j === b) || (i === b && j === a)) continue;
          const c = riverCrossings(p.river, p.towns[i]!, p.towns[j]!);
          if (Math.abs(C[i]![j]! - legDistanceKm(p.towns[i]!, p.towns[j]!) - 20 * c) > 1e-9 || Math.abs(penLegCostKm(p, i, p.towns[j]!) - C[i]![j]!) > 1e-9) ok(false, `${at}: leg ${i}-${j} pays ${c} crossings, live and scored`);
        }
    }
    // 5. Open.
    for (const legs of [0, 1, Math.floor(n / 2), n - 1]) {
      const o = send(draw(tour, 28_000).slice(0, legs));
      ok(!o.isCorrect && o.score === Math.round((120 * legs) / n), `${at}: ${legs} legs open score ${o.score}`);
    }
    ok(partsOf(send(draw(poor, 28_000))).base === 150, `${at}: any closed loop is 150`);
    if (seed === seeds[0]) {
      const careful = [0.6, 0.8, 1].map((share) => send(draw(tour, Math.round(limit * share))).score);
      console.log(`  ${level}: a poor loop closed by 30 s ${send(draw(poor, 28_000)).score}; the best loop at 60 / 80 / 100 % of the clock ${careful.join(" / ")}`);
    }
  }
  ok(top === seeds.length, `${level}: ${top}/${seeds.length} deals reach 200`);
  console.log(`  ${level}: ${top}/${seeds.length} deals reach 200; nearest town next is ${((nearest / seeds.length) * 100).toFixed(1)} % over the best`);
}
done("roundtrip-agreed");
