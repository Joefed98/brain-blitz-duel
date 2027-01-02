/**
 * Round Trip (18 Dec 2026, roundTripRev 1, docs/mockups/new-games-dec-2026/games/roundtrip.md): the deal, the solver,
 * the pen's log and the grade.
 *
 *  1. Determinism: every level's deal from a seed, built twice, identical JSON; different seeds give different maps.
 *  2. Every map keeps its level's rules: town count, whole-unit towns inside the margin, every pair at least the level's
 *     gap apart, the clock; Expert: the river (whole points), every town 9 km clear of it, at least four towns on each
 *     bank, the ferry by the gallery's rule (opposite banks, one crossing, the shortest such leg not in the toll-only
 *     best loop); the other levels carry no river, ferry or toll.
 *  3. The best loop is exact (the gallery's src/roundtrip-solve.mjs proof, run on room deals): the stored solution is a
 *     loop through every town from Start, its length re-added equals bestKm, Held–Karp from every other start town
 *     agrees, and a brute-force search of every order equals it on 8-town (Easy) and 11-town (Normal) maps.
 *  4. Crossings are exact integers: a straight leg across the river counts one toll, a leg along one bank none; the
 *     ferry leg costs its distance only.
 *  5. The log: encode/decode round trip; unreadable, late and over-cap events dropped; out-of-order ones moved up;
 *     replay joins, undo, clear, ignores repeats and closes only on Start with every town joined.
 *  6. Scoring on the puzzle standard: a closed best loop at 30 s is 200 (150 + 25 + 25); 10 % over scores no length
 *     points; an open loop stays at most 120 (below the 130 cap); a late close loses speed only; a loop with
 *     crossing legs is never the best.
 *
 *   bun scripts/roundtrip-check.ts            (~5 s)
 *   CHECKS_FULL=1 bun scripts/roundtrip-check.ts
 */
import { setDealPin } from "../src/lib/duel/dealEra";
import {
  ROUND_TRIP_LEVELS,
  ROUND_TRIP_LEVEL_RULES,
  ROUND_TRIP_LOG_PREFIX,
  ROUND_TRIP_EVENT_MAX,
  ROUND_TRIP_TOLL_KM,
  RT_MAP_H,
  RT_MAP_W,
  dealRoundTrip,
  decodeRoundTrip,
  encodeRoundTrip,
  heldKarp,
  legCostKm,
  legCrossings,
  legDistanceKm,
  loopLengthKm,
  pickFerry,
  replayRoundTrip,
  riverCrossings,
  riverSide,
  riverYAt,
  roundTripCosts,
  scoreRoundTrip,
  type RoundTripEvent,
  type RoundTripPuzzleData,
} from "../src/lib/duel/roundTrip";

// The level pace (2 Jan 2027) has its own check (level-pace-check); this one keeps reading the deals it was written for.
setDealPin("preLevelPace", true);

const FULL = process.env["CHECKS_FULL"] === "1";
let passed = 0;
let failed = 0;
function ok(cond: boolean, msg: string): void {
  if (cond) passed++;
  else {
    failed++;
    console.log(`  FAIL ${msg}`);
  }
}
const eq = (a: number, b: number) => Math.abs(a - b) < 1e-9;
const SEEDS = Array.from({ length: FULL ? 120 : 30 }, (_, i) => 0x2a17 + i * 104729);

/** Every one of the (n-1)! orders from town 0, no pruning (the gallery solver's own brute force). */
function bruteFull(C: number[][]): number {
  const n = C.length;
  const rest = Array.from({ length: n - 1 }, (_, i) => i + 1);
  let best = Infinity;
  const perm = (k: number, acc: number, last: number) => {
    if (acc >= best) return; // a partial loop already longer than the best cannot win (no effect on the minimum)
    if (k === rest.length) {
      const v = acc + C[last]![0]!;
      if (v < best) best = v;
      return;
    }
    for (let i = k; i < rest.length; i++) {
      [rest[k], rest[i]] = [rest[i]!, rest[k]!];
      perm(k + 1, acc + C[last]![rest[k]!]!, rest[k]!);
      [rest[k], rest[i]] = [rest[i]!, rest[k]!];
    }
  };
  perm(0, 0, 0);
  return best;
}
function rotate(C: number[][], s: number): number[][] {
  const n = C.length;
  const idx = Array.from({ length: n }, (_, i) => (i + s) % n);
  return idx.map((a) => idx.map((b) => C[a]![b]!));
}

/* 1–4. Deals ----------------------------------------------------------------------------------------------------- */
const t0 = performance.now();
let ferryInBest = 0;
let expertDeals = 0;
let bruteRuns = 0;
for (const level of ROUND_TRIP_LEVELS) {
  const rule = ROUND_TRIP_LEVEL_RULES[level];
  const keys = new Set<string>();
  for (const seed of SEEDS) {
    const p = dealRoundTrip(seed, level);
    const again = dealRoundTrip(seed, level);
    const key = JSON.stringify(p);
    ok(key === JSON.stringify(again), `${level} seed ${seed}: deal is deterministic`);
    keys.add(JSON.stringify(p.towns));
    ok(p.type === "roundtrip" && p.roundTripRev === 1, `${level} seed ${seed}: stamped roundTripRev 1`);
    ok((p.level ?? "normal") === level, `${level} seed ${seed}: carries its level`);
    ok(p.timeLimitMs === rule.timeMs, `${level} seed ${seed}: clock ${p.timeLimitMs}`);
    ok(p.towns.length === rule.towns, `${level} seed ${seed}: ${p.towns.length} towns`);
    ok(
      p.towns.every((t) => Number.isInteger(t.x) && Number.isInteger(t.y) && t.x >= 80 && t.x <= RT_MAP_W - 80 && t.y >= 80 && t.y <= RT_MAP_H - 80),
      `${level} seed ${seed}: towns whole units inside the margin`,
    );
    let minGap = Infinity;
    for (let i = 0; i < p.towns.length; i++)
      for (let j = i + 1; j < p.towns.length; j++) minGap = Math.min(minGap, legDistanceKm(p.towns[i]!, p.towns[j]!));
    ok(minGap >= rule.gapKm, `${level} seed ${seed}: closest pair ${minGap.toFixed(1)} km ≥ ${rule.gapKm}`);

    if (rule.river) {
      expertDeals++;
      const river = p.river!;
      ok(!!river && river.every(([x, y]) => Number.isInteger(x) && Number.isInteger(y)), `${level} seed ${seed}: river in whole units`);
      ok(p.tollKm === ROUND_TRIP_TOLL_KM, `${level} seed ${seed}: toll ${p.tollKm}`);
      ok(p.towns.every((t) => Math.abs(t.y - riverYAt(river, t.x)) >= 90 - 1e-9), `${level} seed ${seed}: every town 9 km clear of the river`);
      const above = p.towns.filter((t) => riverSide(river, t) < 0).length;
      ok(above >= 4 && p.towns.length - above >= 4, `${level} seed ${seed}: ${above} / ${p.towns.length - above} towns a bank`);
      const f = p.ferry!;
      ok(!!f && JSON.stringify(f) === JSON.stringify(pickFerry(p)), `${level} seed ${seed}: ferry by the rule`);
      ok(riverSide(river, p.towns[f[0]]!) !== riverSide(river, p.towns[f[1]]!) && riverCrossings(river, p.towns[f[0]]!, p.towns[f[1]]!) === 1, `${level} seed ${seed}: ferry crosses once between banks`);
      ok(eq(legCostKm(p, f[0], f[1]), legDistanceKm(p.towns[f[0]]!, p.towns[f[1]]!)), `${level} seed ${seed}: the ferry leg is toll-free`);
      // Tolls: every leg's cost is its distance plus 20 km a crossing (the ferry's own leg excepted).
      for (let i = 0; i < p.towns.length; i++)
        for (let j = i + 1; j < p.towns.length; j++) {
          const cross = riverCrossings(river, p.towns[i]!, p.towns[j]!);
          const isFerry = (i === f[0] && j === f[1]) || (i === f[1] && j === f[0]);
          const want = legDistanceKm(p.towns[i]!, p.towns[j]!) + (isFerry ? 0 : cross * ROUND_TRIP_TOLL_KM);
          if (!eq(legCostKm(p, i, j), want)) ok(false, `${level} seed ${seed}: leg ${i}-${j} costs ${legCostKm(p, i, j)} (want ${want})`);
          // A leg's crossings have the parity of the banks it joins.
          if ((cross % 2 === 1) !== (riverSide(river, p.towns[i]!) !== riverSide(river, p.towns[j]!))) ok(false, `${level} seed ${seed}: leg ${i}-${j} crossing parity`);
        }
      const sol = p.solution!;
      if (sol.some((v, i) => { const w = sol[(i + 1) % sol.length]!; return (v === f[0] && w === f[1]) || (v === f[1] && w === f[0]); })) ferryInBest++;
    } else {
      ok(p.river === undefined && p.ferry === undefined && p.tollKm === undefined, `${level} seed ${seed}: no river, ferry or toll`);
    }

    // 3. The best loop.
    const C = roundTripCosts(p);
    const sol = p.solution ?? [];
    ok(sol.length === p.towns.length && sol[0] === 0 && new Set(sol).size === sol.length, `${level} seed ${seed}: solution visits every town once from Start`);
    ok(eq(loopLengthKm(C, sol), p.bestKm), `${level} seed ${seed}: solution length re-added = bestKm`);
    if (seed === SEEDS[0] || seed === SEEDS[1] || FULL) {
      let starts = true;
      for (let s = 1; s < C.length; s++) if (!eq(heldKarp(rotate(C, s)).len, p.bestKm)) starts = false;
      ok(starts, `${level} seed ${seed}: Held–Karp agrees from every start town`);
    }
    if (p.towns.length <= 11 && (p.towns.length <= 8 || SEEDS.indexOf(seed) < (FULL ? 20 : 4))) {
      bruteRuns++;
      const b = bruteFull(C);
      ok(eq(b, p.bestKm), `${level} seed ${seed}: brute force ${b.toFixed(3)} = Held–Karp ${p.bestKm.toFixed(3)}`);
    }
    // On a flat map uncrossing two legs is always shorter, so the best loop never crosses itself (the play hint says so;
    // the Expert tolls break that, and the hint is not shown there).
    if (!rule.river) ok(legCrossings(p.towns, sol, true).length === 0, `${level} seed ${seed}: the best loop has no crossing legs`);
  }
  ok(keys.size === SEEDS.length, `${level}: ${keys.size}/${SEEDS.length} distinct maps`);
}
console.log(`  deals: ${SEEDS.length} a level, ${bruteRuns} brute-force proofs, Expert ferry on the best loop ${ferryInBest}/${expertDeals} (${(performance.now() - t0).toFixed(0)} ms)`);
ok(ferryInBest > 0, "Expert: the ferry is on the best loop on some deals");

// 4. Crossings on a hand-built river: a flat river at y = 800.
{
  const river: [number, number][] = [];
  for (let x = -20; x <= RT_MAP_W + 20; x += 20) river.push([x, 800]);
  ok(riverCrossings(river, { x: 100, y: 300 }, { x: 900, y: 1300 }) === 1, "flat river: a leg across crosses once");
  ok(riverCrossings(river, { x: 100, y: 300 }, { x: 900, y: 500 }) === 0, "flat river: a leg on one bank crosses none");
  const wavy: [number, number][] = river.map(([x]) => [x, x > 400 && x < 800 ? 700 : 900]);
  ok(riverCrossings(wavy, { x: 100, y: 800 }, { x: 1100, y: 800 }) === 2, "bumped river: a leg crossing it twice counts two");
  ok(Number.isInteger(riverCrossings(wavy, { x: 100, y: 1 }, { x: 1100, y: 1599 })), "crossings are whole numbers");
}

/* 5. The log ------------------------------------------------------------------------------------------------------ */
{
  const p = dealRoundTrip(SEEDS[0]!, "easy");
  const sol = p.solution!;
  const ev: RoundTripEvent[] = [...sol.slice(1).map((town, i) => ({ k: "join" as const, town, t: 1000 * (i + 1) })), { k: "join", town: 0, t: 9000 }];
  const enc = encodeRoundTrip(ev);
  ok(enc.startsWith(ROUND_TRIP_LOG_PREFIX), "log: prefixed");
  ok(JSON.stringify(decodeRoundTrip(enc).events) === JSON.stringify(ev), "log: encode → decode round trip");
  const r = replayRoundTrip(p, decodeRoundTrip(enc).events);
  ok(r.closed && r.closedAt === 9000 && JSON.stringify(r.order) === JSON.stringify(sol), "replay: the best loop closes on Start");
  const bad = decodeRoundTrip(`${ROUND_TRIP_LOG_PREFIX}1@10,zz,2@x,3@5,u@20,x@30,4@99999`, 50_000);
  ok(bad.events.length === 4 && bad.diag.dropped === 3 && bad.diag.clamped === 1, `log: repairs (${JSON.stringify(bad.diag)})`);
  ok(bad.events[1]!.t === 10, "log: an out-of-order event moves up to the one before");
  ok(decodeRoundTrip("garbage").events.length === 0, "log: an unprefixed answer is empty");
  const many = encodeRoundTrip(Array.from({ length: ROUND_TRIP_EVENT_MAX + 50 }, (_, i) => ({ k: "undo" as const, t: i })));
  ok(decodeRoundTrip(many).events.length === ROUND_TRIP_EVENT_MAX, "log: capped at the event limit");
  // Replay rules.
  const r2 = replayRoundTrip(p, [
    { k: "join", town: 0, t: 1 }, // Start before every town: ignored
    { k: "join", town: 1, t: 2 },
    { k: "join", town: 1, t: 3 }, // repeat: ignored
    { k: "join", town: 99, t: 4 }, // unknown: ignored
    { k: "join", town: 2, t: 5 },
    { k: "undo", t: 6 },
    { k: "join", town: 3, t: 7 },
  ]);
  ok(JSON.stringify(r2.order) === "[0,1,3]" && r2.ignored === 3 && r2.undos === 1 && !r2.closed, `replay: joins, repeats, undo (${JSON.stringify(r2)})`);
  const r3 = replayRoundTrip(p, [{ k: "join", town: 1, t: 1 }, { k: "clear", t: 2 }, { k: "join", town: 2, t: 3 }]);
  ok(JSON.stringify(r3.order) === "[0,2]" && r3.clears === 1, "replay: clear goes back to Start");
  const after = replayRoundTrip(p, [...ev, { k: "undo", t: 9500 }]);
  ok(after.closed && after.ignored === 1, "replay: nothing after the close counts");
}

/* 6. Scoring ------------------------------------------------------------------------------------------------------ */
for (const level of ROUND_TRIP_LEVELS) {
  const p = dealRoundTrip(SEEDS[2]!, level);
  const sol = p.solution!;
  const at = (ms: number, order = sol): RoundTripEvent[] => [...order.slice(1).map((town, i) => ({ k: "join" as const, town, t: Math.round((ms * (i + 1)) / order.length) })), { k: "join", town: 0, t: ms }];
  const best = scoreRoundTrip(p, replayRoundTrip(p, at(30_000)));
  ok(best.score === 200 && best.closed, `${level}: best loop closed at 30 s is 200 (got ${best.score})`);
  ok(best.parts.base === 150 && best.length === 25 && best.speed === 25, `${level}: 150 + 25 length + 25 speed (${JSON.stringify(best.parts)})`);
  const late = scoreRoundTrip(p, replayRoundTrip(p, at(p.timeLimitMs - 1000)));
  ok(late.closed && late.length === 25 && late.speed < 25 && late.score >= 175 && late.score < 200, `${level}: a late best loop loses speed only (${late.score})`);
  // A worse loop: swap two neighbouring towns (if it is longer).
  let worst = 200;
  for (let i = 1; i + 1 < sol.length; i++) {
    const o = [...sol];
    [o[i], o[i + 1]] = [o[i + 1]!, o[i]!];
    const s = scoreRoundTrip(p, replayRoundTrip(p, at(30_000, o)));
    if (s.lenKm > p.bestKm * (1 + 1e-9)) {
      ok(s.score < 200 && s.score >= 175, `${level}: a longer loop scores below 200 (${s.score})`);
      if (s.over !== null && s.over >= 0.1) ok(s.length === 0, `${level}: 10 % over earns no length points`);
      ok(s.length <= 24, `${level}: a longer loop takes at most 24 length points (${s.length})`);
    }
    worst = Math.min(worst, s.score);
    if (!p.river && legCrossings(p.towns, o, true).length) ok(s.lenKm > p.bestKm, `${level}: a loop with crossing legs is longer than the best`);
  }
  ok(worst >= 150, `${level}: every closed loop scores at least 150`);
  // Open loops.
  const open = scoreRoundTrip(p, replayRoundTrip(p, at(30_000).slice(0, -1)));
  ok(!open.closed && open.score <= 120 && open.score > 0, `${level}: every town but no close is ≤ 120 (${open.score})`);
  const none = scoreRoundTrip(p, replayRoundTrip(p, []));
  ok(none.score === 0, `${level}: nothing drawn is 0`);
}

console.log(`${failed ? "FAIL" : "PASS"}: roundtrip-check ${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
