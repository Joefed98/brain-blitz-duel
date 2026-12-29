// bun scripts/action-controls-check.ts
import { equal, ok, match } from "node:assert/strict";
import { moonControlProof, moonControlVisible, onMoonVine } from "./moon-control-proof";
import {
  moonGameFor,
  moonDeal,
  moonCheckpoint,
  ninjaMetres,
  NINJA_CHECKPOINT_INTERVAL,
  NINJA_INPUT_TAP,
  MODE_FLIGHT,
  MOON_HUMAN_LAND_TICKS,
  MOON_HUMAN_MOVE_TICKS,
  MOON_HUMAN_REACT_TICKS,
  type MoonLevel,
} from "../src/lib/arcade/ricochetNinja";
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import { encodeMoonRun } from "../src/lib/duel/ricochet";
import { gradeAnswer } from "../src/lib/duel/gradeAnswer.server";
import { skylineGameFor, skylineStdParts, SKYLINE_STD_SPEC_V14 } from "../src/lib/arcade/skyline";
import { stdHelp } from "../src/lib/arcade/arcadeStandard";

// skylineRev 14's own words (rooms deal skylineRev 15, with no gold floors, since 22 Dec 2026).
const help = stdHelp(SKYLINE_STD_SPEC_V14);
match(help, /Easy awards 3 points for the first trim or 6 for a first perfect/);
match(help, /3, 6, 10, 13, 16, 20/);
match(help, /Normal, Hard and Expert give 5 points for a trim or 10 for a perfect/);

function verifyGold(lv: MoonLevel | null) {
  const state = skylineGameFor(14, lv).init(1);
  const totals = lv === "easy" ? [0, 3, 6, 10, 13, 16, 20] : [0, 5, 10, 15, 20];
  for (let golds = 0; golds <= 5; golds++)
    for (let perfectGold = 0; perfectGold <= golds; perfectGold++) {
      equal(
        skylineStdParts({ ...state, golds, perfectGold })!.find((p) => p.key === "gold")!.points,
        totals[Math.min(totals.length - 1, golds + perfectGold)],
      );
    }
}

// The first two runs are diagnostic comparisons only. Never submit an
// atomic or naively converted route as a proof.
function grade(seed: number, lv: MoonLevel | null, events: ArcadeInputEvent[], live: boolean) {
  const game = moonGameFor(7, lv);
  let s = game.init(seed),
    i = 0,
    rest = 0,
    down = 0,
    catches = 0,
    vineTaps = 0;
  const checks: ReturnType<typeof moonCheckpoint>[] = [];
  const vines: number[] = [];
  while (!game.isOver(s)) {
    const e = events[i]?.t === s.tick + 1 ? events[i]! : null;
    if (live && e) {
      equal(e.k, NINJA_INPUT_TAP);
      equal(Math.abs(e.a), 1);
      equal(e.b, i % 2 === 0 ? 1 : -1);
      if (e.b === 1) {
        ok(e.t >= (down ? down + MOON_HUMAN_MOVE_TICKS : MOON_HUMAN_REACT_TICKS));
        if (s.mode !== MODE_FLIGHT) ok(e.t - rest >= MOON_HUMAN_LAND_TICKS);
        down = e.t;
        if (onMoonVine(s)) vines.push(i);
      } else {
        equal(e.a, events[i - 1]!.a);
        ok(e.t - down >= 3);
      }
    }
    const prev = s;
    s = game.step(s, e);
    if (e) i++;
    if (s.mode !== prev.mode && s.mode !== MODE_FLIGHT) {
      rest = s.tick;
      if (onMoonVine(s)) catches++;
    }
    if (e?.b === -1 && onMoonVine(prev) && s.mode === MODE_FLIGHT) vineTaps++;
    if (s.tick % NINJA_CHECKPOINT_INTERVAL === 0) checks.push(moonCheckpoint(s));
  }
  equal(i, events.length);
  if (live) equal(i % 2, 0);
  const raw = encodeMoonRun({
    seed,
    claimedScore: game.score(s),
    events,
    endTick: s.tick,
    checkpoints: checks,
  });
  const result = gradeAnswer(
    { type: "ricochet", seed, ricoRev: 7, ...(lv ? { level: lv } : {}) },
    raw,
    0,
  );
  equal(Boolean((result.extra as { flagged?: boolean })?.flagged), false);
  equal(result.score, game.score(s));
  return {
    base: game.score({ ...s, ocExtra: 0 }),
    metres: ninjaMetres(s),
    score: result.score,
    catches,
    vineTaps,
    vines,
  };
}

// Add a sustained climb on an actual catch, then let go, slide and tap.
// Also exercise keeping an airborne press down across the catch.
function heldRoute(
  seed: number,
  lv: MoonLevel | null,
  events: ArcadeInputEvent[],
  vines: number[],
  through: boolean,
) {
  const game = moonGameFor(7, lv);
  for (const i of vines) {
    if (i < 2) continue;
    const press = events[i]!,
      prior = events[i - 1]!;
    for (const slide of [12, 24, 18, 9]) {
      const up = press.t + 12;
      const trial = [
        ...events.slice(0, through ? i - 1 : i),
        ...(through ? [] : [press]),
        { ...prior, t: up, a: through ? prior.a : press.a },
        ...events.slice(i).map((e) => ({ ...e, t: e.t + 12 + slide })),
      ];
      let s = game.init(seed),
        j = 0;
      const advance = (t: number) => {
        while (!game.isOver(s) && s.tick < t)
          s = game.step(s, trial[j]?.t === s.tick + 1 ? trial[j++]! : null);
        return s;
      };
      const before = advance(press.t - 1),
        high = advance(up - 1),
        released = advance(up),
        low = advance(up + slide - 1),
        launched = advance(up + slide + 3);
      if (
        ![before, high, released, low].every(onMoonVine) ||
        high.y <= before.y ||
        low.y >= high.y ||
        launched.mode !== MODE_FLIGHT ||
        launched.hits
      )
        continue;
      if (through && (before.pressTick ?? 0) >= 0) continue;
      if (!moonControlVisible(game, game.init(seed), trial)) continue;
      equal(grade(seed, lv, trial, true).score, 200);
      return [seed, press.t, up, up + slide + 3];
    }
  }
  return null;
}

for (const lv of ["easy", null, "hard", "expert"] as const) {
  verifyGold(lv);
  let atomic = 0,
    naive = 0,
    catches = 0,
    taps = 0,
    held = null,
    through = null;
  for (let n = 0; n < 48; n++) {
    const seed = 12345 + n * 7919;
    const w = moonDeal(seed, 7, lv).witness;
    if (n < 16) {
      const old = w.map(({ t, a }) => ({ t, k: NINJA_INPUT_TAP, a, b: 0, c: 0, d: 0 }));
      const pairs = old
        .flatMap((e) => [
          { ...e, a: e.a || 1, b: 1 },
          { ...e, a: e.a || 1, b: -1, t: e.t + 3 },
        ])
        .filter((e) => e.t <= moonGameFor(7, lv).runTicks);
      if (grade(seed, lv, old, false).score === 200) atomic++;
      const converted = grade(seed, lv, pairs, false);
      if (converted.score === 200) naive++;
      if (!n) console.log(lv ?? "normal", "fallback 12345, naive", converted.score);
    }
    const events = moonControlProof(seed, lv);
    for (let i = 1; i < events.length; i += 2) equal(events[i]!.t - events[i - 1]!.t, 3);
    const result = grade(seed, lv, events, true);
    equal(result.score, 200);
    equal(result.base, 200);
    if (!n)
      console.log(
        "fallback live",
        result.score,
        "without Overcharge",
        result.base,
        "metres",
        result.metres,
      );
    catches += result.catches;
    taps += result.vineTaps;
    held ??= heldRoute(seed, lv, events, result.vines, false);
    through ??= heldRoute(seed, lv, events, result.vines, true);
  }
  console.log(lv ?? "normal", { atomic, naive, live: 48, catches, taps, held, through });
  ok(held && through && taps && catches);
}
