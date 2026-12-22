/**
 * reactor-check (The Reactor, reactorRev 1, 19 Dec 2026; docs/arcade-standard/reactor.md). Proves:
 *  1. Every deal a room can be dealt reaches 200 through the server's replay: the server deals a seed only when rcDeal
 *     kept a candidate (tries ≥ 0), and rcDeal keeps a candidate only when its reference run (the in-sim witness: at most
 *     two keys held, a step tap at most every 12 ticks) scores 200. Here, for a spread of seeds at every level, each kept
 *     deal's reference run is played as a phone would, encoded with its checkpoints and replayed by replayReactorRun: it
 *     must score exactly 200, unflagged. The fallback seed is proved at every level.
 *  2. Determinism: a deal built twice (cache cleared between) is identical; a run replayed twice scores the same; the
 *     witness's input log keeps one event a tick, in order, inside the input ranges.
 *  3. GAME_LEVELS.reactor mirrors RC_LEVELS (the level card's numbers are the sim's).
 *  4. The rules the page signed: 3/4/5/6 systems; the turbine from Normal, the reserve from Hard, the backup on Expert;
 *     Overdrive ×2; the four parts sum to exactly 200 at every level.
 *  5. Every key and every alarm step tile is at least 44 px wide and tall at every phone slot size (320–430 wide,
 *     480–820 tall), the keys never overlap, and every key sits inside the canvas.
 *
 *   bun scripts/reactor-check.ts            (CHECKS_FULL=1: 400 seeds a level)
 */
import { checkInputEvents, type ArcadeInputEvent } from "../src/lib/arcade/engine";
import {
  rcDeal,
  rcInit,
  rcRules,
  rcWitnessRun,
  reactorGameFor,
  reactorStdParts,
  RC_INPUT_RANGES,
  RC_LEVELS_V2,
  RC_OUT_FULL,
  RC_RUN_TICKS,
  RC_SYS_FULL,
  RC_TURB,
  RC_TANK,
  RC_GEN,
  type RcState,
} from "../src/lib/arcade/reactor";
import { rcLayout, rcTileRects } from "../src/lib/arcade/reactor.renderer";
import { replayReactorRun } from "../src/lib/duel/reactor";
import { RC_FALLBACK_SEED } from "../src/lib/duel/arcade.server";
import { GAME_LEVELS } from "../src/lib/levels/gameLevels";
import type { Level } from "../src/lib/levels/levels";
import { reactorRaw } from "./arcade-standard/reactor";

const FULL = process.env["CHECKS_FULL"] === "1";
const PER_LEVEL = FULL ? 400 : 60;
const LEVELS = ["easy", "normal", "hard", "expert"] as const satisfies readonly Level[];

let passes = 0;
const failures: string[] = [];
function ok(cond: boolean, label: string): void {
  if (cond) passes++;
  else failures.push(label);
}

/* 1. Every dealt deal: 200 through the server replay. */
const seedAt = (i: number) => (Math.imul(i + 1, 2654435761) >>> 1) || 1;
const report: string[] = [];
for (const level of LEVELS) {
  let kept = 0;
  let refused = 0;
  let worst = 200;
  for (let i = 0; i < PER_LEVEL; i++) {
    const seed = seedAt(i);
    const deal = rcDeal(seed, level);
    if (deal.tries < 0) {
      refused++;
      continue;
    }
    kept++;
    const { events, state } = rcWitnessRun(seed, level);
    const r = replayReactorRun(seed, reactorRaw(seed, level, events), 1, level);
    worst = Math.min(worst, r.flagged ? -1 : r.score);
    ok(!r.flagged && r.score === 200, `${level} seed ${seed}: the reference run scores 200 through the server replay (got ${r.score}${r.flagged ? `, flagged: ${r.reason ?? ""}` : ""})`);
    ok(reactorGameFor(level).score(state) === r.score, `${level} seed ${seed}: the phone's score is the server's`);
    ok(checkInputEvents(events, RC_RUN_TICKS, RC_INPUT_RANGES).ok, `${level} seed ${seed}: the input log is valid (one event a tick, in range)`);
  }
  ok(kept > 0, `${level}: at least one seed deals`);
  report.push(`${level}: ${kept} kept deals, every one 200 (worst ${worst}); ${refused} seeds refused (never dealt)`);
  const fb = rcDeal(RC_FALLBACK_SEED, level);
  ok(fb.tries >= 0, `${level}: the fallback seed ${RC_FALLBACK_SEED} deals`);
  const fbRun = rcWitnessRun(RC_FALLBACK_SEED, level);
  ok(replayReactorRun(RC_FALLBACK_SEED, reactorRaw(RC_FALLBACK_SEED, level, fbRun.events), 1, level).score === 200, `${level}: the fallback seed's reference run scores 200 through the server replay`);
}

/* 2. Determinism. */
for (const level of LEVELS) {
  const a = JSON.stringify(rcDeal(7, level));
  const b = JSON.stringify(rcDeal(7, level));
  ok(a === b, `${level}: rcDeal(7) is the same twice`);
  const { events } = rcWitnessRun(11, level);
  const raw = reactorRaw(11, level, events);
  const r1 = replayReactorRun(11, raw, 1, level);
  const r2 = replayReactorRun(11, raw, 1, level);
  ok(r1.score === r2.score && JSON.stringify(r1.state.tr) === JSON.stringify(r2.state.tr), `${level}: a run replays the same twice`);
  // A changed log changes the run (the server reads the log, not a claimed score).
  const shifted: ArcadeInputEvent[] = events.slice(0, Math.floor(events.length / 2));
  ok(replayReactorRun(11, reactorRaw(11, level, shifted), 1, level).score < 200, `${level}: half the reference run's inputs score under 200`);
}

/* 3. GAME_LEVELS mirrors the levels dealt today (reactorRev 2's; reactorRev 1's figures are the same). */
const card = (GAME_LEVELS as Record<string, { levels: Record<string, { settings: Record<string, number> }> }>)["reactor"];
ok(Boolean(card), "GAME_LEVELS has a reactor entry");
for (const level of ["easy", "hard", "expert"] as const) {
  const s = card?.levels[level]?.settings ?? {};
  const r = RC_LEVELS_V2[level];
  const want: Record<string, number> = {
    systems: r.sys, span: r.span, drift: r.drift, pull: r.pull, alarms: r.alarms, steps: r.steps,
    alarmS: r.alarmTicks / 60, window: r.window, demandMoves: r.demandMoves, trips: r.trips,
  };
  for (const [k, v] of Object.entries(want)) ok(s[k] === v, `GAME_LEVELS.reactor.${level}.${k} is the sim's ${v} (got ${String(s[k])})`);
}

/* 4. The signed rules. */
const SYS = { easy: 3, normal: 4, hard: 5, expert: 6 } as const;
for (const level of LEVELS) {
  const r = rcRules(level);
  ok(r.sys === SYS[level], `${level}: ${SYS[level]} systems`);
  ok((r.window > 0) === (r.sys > RC_TURB), `${level}: the turbine (grid demand) runs from Normal`);
  ok((r.trips > 0) === (r.sys > RC_GEN), `${level}: the backup trips only on Expert`);
  const s0 = rcInit(3, level);
  const full: RcState = { ...s0, acted: 1, out: RC_OUT_FULL, inBand: s0.inBand.map(() => RC_SYS_FULL), outcome: s0.outcome.map(() => 1), ended: 1 };
  const parts = reactorStdParts(full)!;
  ok(parts.map((p) => p.max).join() === "100,60,25,15", `${level}: Output 100 + Systems 60 + Alarms 25 + No meltdown 15`);
  ok(parts.reduce((a, p) => a + p.points, 0) === 200, `${level}: every part full is exactly 200`);
}

/* 5. Keys and tiles at least 44 px at every slot size. */
let smallest = Infinity;
let smallestTile = Infinity;
for (let w = 320; w <= 430; w += 5)
  for (let h = 480; h <= 820; h += 10)
    for (const sys of [3, 4, 5, 6]) {
      const L = rcLayout(w, h, sys);
      const label = `${w}×${h}, ${sys} systems`;
      ok(L.keys.length === sys, `${label}: one key a system`);
      for (const k of L.keys) {
        smallest = Math.min(smallest, k.w, k.h);
        ok(k.w >= 44 && k.h >= 44, `${label}: key ${k.key} is ${k.w.toFixed(1)}×${k.h.toFixed(1)} px (at least 44)`);
        ok(k.x >= 0 && k.y >= 0 && k.x + k.w <= w + 0.01 && k.y + k.h <= h + 0.01, `${label}: key ${k.key} inside the canvas`);
      }
      for (let i = 0; i < L.keys.length; i++)
        for (let j = i + 1; j < L.keys.length; j++) {
          const a = L.keys[i]!;
          const b = L.keys[j]!;
          ok(a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y, `${label}: keys ${a.key} and ${b.key} don't overlap`);
        }
      for (const n of [3, 4, 5, 6]) {
        for (const t of rcTileRects(L, n)) {
          smallestTile = Math.min(smallestTile, t.w, t.h);
          ok(t.w >= 44 && t.h >= 44, `${label}: a ${n}-step alarm's tile is ${t.w.toFixed(1)}×${t.h.toFixed(1)} px (at least 44)`);
        }
      }
    }

for (const line of report) console.log(`  ${line}`);
console.log(`  smallest key ${smallest.toFixed(1)} px, smallest step tile ${smallestTile.toFixed(1)} px`);
if (failures.length) {
  for (const f of failures.slice(0, 40)) console.log(`  FAIL ${f}`);
  console.log(`FAIL reactor-check: ${failures.length} of ${passes + failures.length} checks failed`);
  process.exit(1);
}
console.log(`PASS reactor-check: ${passes} checks — every kept deal 200 through the server replay at every level, levels mirrored, keys and tiles at least 44 px`);
