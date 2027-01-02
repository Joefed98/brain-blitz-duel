/** Curl Champ, curlRev 9: aim, push, sweep (30 Dec 2026; docs/arcade-standard/curling.md "Aim, push, sweep"). */
import { readFileSync } from "node:fs";
import {
  CU, CURL6_EDGE, CURL8_CLOCK_TICKS, CURL8_STONES, CURL9_FROST, CURL9_FROST_LEVELS, CURL9_PAUSE_MS, CURL9_READ_TICKS, CURL9_RUN_TICKS, CURL9_SLIDE_TICKS, CURL_AIM, CURL_INPUT_TAP, CURL_INPUT_THROW, CURL_REDS_V8,
  CURL_TRAVEL, CURLING_REV, CURLING_REV_V9, CURLING_STD_SPEC_V8, CURLING_STD_SPEC_V9, HOG_FAR, cm, curlCall, curlClockTicksFor, curlFrost, curlOnFrost, curlRestAt, curlRunOutlook, curlStonePointsFor, curlStonesFor, curlThrowOutlook,
  curlingCheckpoint, curlingGameFor, curlingStdParts, type CurlingState, type CurlLevel,
} from "../../src/lib/arcade/curling";
import { PUSH9, push9At, push9Lift, push9Weight } from "../../src/lib/arcade/curlingGuide";
import { curlPose } from "../../src/lib/arcade/curlingView";
import type { ArcadeInputEvent } from "../../src/lib/arcade/engine";
import { SPORTS_CHECKPOINT_INTERVAL } from "../../src/lib/arcade/sportsKit";
import { puzzleDurationMs, puzzleRunMs, puzzleTimeLimitMs } from "../../src/lib/duel/catalogue";
import * as dealt from "../../src/lib/duel/curlingDealV9.server";
import { CURLING8_TIME_MS, type PuzzleData } from "../../src/lib/duel/types";
import { curl7Play } from "../sports-controls/curling";
import type { Plans } from "../sports-gameplay-curling-plans";
import { LEVELS, type GameplayProof, type Level } from "../sports-gameplay/proof";

/** curlRev 8's perfect plans: with its frost swept a stone does here exactly what it does there. */
const plans = JSON.parse(readFileSync(new URL("../fixtures/curling-witness-v8.json", import.meta.url), "utf8")) as Plans;
/** A throw, and how it is swept: the frost wiped as it is met, never, or all the way. */
export type FeelThrow = readonly [bx: number, weight: number, turn: number, startX?: number, sweep?: "frost" | "none" | "all"];
export const planOf = (level: Level, seed: number): FeelThrow[] | null => plans[level][seed] ?? null;
const ev = (t: number, k: number, a: number, b = 0, c = 0, d = 0): ArcadeInputEvent => ({ t, k, a, b, c, d });

/** Plays throws as a hand does: `wait` ticks on each aim, then the broom put down and lifted as the throw says. */
export function feelPlay(seed: number, level: Level, throws: readonly FeelThrow[], wait = 200, watch?: (s: CurlingState, next: CurlingState) => void, rev: number = CURLING_REV_V9): { events: ArcadeInputEvent[]; state: CurlingState } {
  const game = curlingGameFor(rev, level);
  let s = game.init(seed);
  const events: ArcadeInputEvent[] = [];
  let k = 0;
  while (!game.isOver(s)) {
    let e: ArcadeInputEvent | null = null;
    const t = throws[k];
    if (s.phase === CURL_AIM && t && s.tick - s.restTick >= wait) {
      e = ev(s.tick + 1, CURL_INPUT_THROW, t[0], 0, t[1] * 2 + t[2], t[3] ?? 0);
      k++;
    } else if (s.phase === CURL_TRAVEL) {
      const how = throws[k - 1]![4] ?? "frost";
      const down = how === "all" || (how === "frost" && curlOnFrost(s, s.active - s.theirs, s.y[s.active]!));
      if (down !== s.sweep > 0 && s.live[s.active]) e = ev(s.tick + 1, CURL_INPUT_TAP, down ? 1 : 0);
    }
    if (e) events.push(e);
    const next = game.step(s, e);
    watch?.(s, next);
    s = next;
  }
  return { events, state: s };
}
const mixed = (sd: number, n: number, sweep?: "none" | "all"): FeelThrow[] =>
  Array.from({ length: CURL8_STONES }, (_, i) => [((sd >> i) % 97) - 48, 240 + (((sd >> (i + 3)) + i * 53) % 420), (n + i) & 1, ((sd >> (i + 1)) % 101) - 50, sweep] as FeelThrow);

export const proof: GameplayProof = {
  type: "curling",
  field: "curlRev",
  rev: CURLING_REV_V9,
  laterPin: "arcadePreDifficulty",
  spec: CURLING_STD_SPEC_V9,
  game: (level) => curlingGameFor(CURLING_REV_V9, level),
  checkpoint: curlingCheckpoint,
  keys: ["tick", "checksum"],
  interval: SPORTS_CHECKPOINT_INTERVAL,
  parts: curlingStdParts,
  puzzle: (level, seed) => ({ type: "curling", seed, curlRev: CURLING_REV_V9, pauseMs: CURL9_PAUSE_MS, timeLimitMs: CURLING8_TIME_MS, ...(level === "normal" ? {} : { level }) }) as PuzzleData,
  oracle: (level, seed) => {
    const p = planOf(level, seed);
    return p ? feelPlay(seed, level, p).events : null;
  },
  seeds: (level) => dealt.CURLING9_DEAL[level],
  dealFile: "src/lib/duel/curlingDealV9.server.ts",
  dealName: "curling9",
  candidates: 140,
  rules(ok) {
    ok(CURLING_REV === 8 && CURLING_REV_V9 === 9 && curlStonesFor(9) === 4 && curlClockTicksFor(9) === CURL8_CLOCK_TICKS, "curlRev 9 throws four stones on 70 s, and the game Live plays stays curlRev 8");
    ok(JSON.stringify({ ...CURLING_STD_SPEC_V9, rev: 0 }) === JSON.stringify({ ...CURLING_STD_SPEC_V8, rev: 0 }) && Array.from({ length: CURL6_EDGE + 9 }, (_, d) => d).every((d) => curlStonePointsFor(9, cm(d), 0) === curlStonePointsFor(8, cm(d), 0)), "scoring is curlRev 8's");

    // The game is kept: with its frost swept a throw leaves exactly the sheet it leaves on curlRev 8.
    let same = 0;
    let runs = 0;
    for (const level of LEVELS) dealt.CURLING9_DEAL[level].slice(0, 6).forEach((sd, n) => {
      for (const t of [planOf(level, sd)!, mixed(sd, n)]) {
        runs++;
        const a = feelPlay(sd, level, t).state;
        const b = curl7Play(sd, level, t.map(([bx, w, turn, sx]) => [bx, 0, w, turn, sx ?? 0, 0] as const), CURLING_REV).state;
        const sheet = (s: CurlingState) => JSON.stringify([s.x, s.y, s.live, s.pts, s.four, s.hits]);
        if (sheet(a) === sheet(b)) same++;
      }
    });
    ok(same === runs, `with the frost swept, the same four throws leave the same sheet and points as curlRev 8 (${same} of ${runs} rounds)`);

    // The frost.
    let laid = true;
    const short: number[] = [];
    let carried = true;
    for (const level of LEVELS) {
      const lvl = level === "normal" ? null : (level as CurlLevel);
      const { bands } = CURL9_FROST_LEVELS[level];
      let far = 0;
      let n = 0;
      for (const sd of dealt.CURLING9_DEAL[level].slice(0, 20)) {
        const frost = curlFrost(sd, lvl);
        if (JSON.stringify(frost) !== JSON.stringify(curlFrost(sd, lvl)) || JSON.stringify(curlingGameFor(9, level).init(sd).frost) !== JSON.stringify(frost)) laid = false;
        for (const way of frost) {
          if (way.length !== bands) laid = false;
          way.forEach(([a, b], i) => {
            if (a > CURL9_FROST.from || b < CURL9_FROST.to || b <= HOG_FAR || a - b < CURL9_FROST.least || a - b > CURL9_FROST.most || (i > 0 && way[i - 1]![1] - a < CURL9_FROST.gap)) laid = false;
          });
        }
        // One draw down a clear sheet, left alone, swept through the frost, and swept all the way.
        const at = (["none", "frost", "all"] as const).map((how) => {
          const game = curlingGameFor(9, level);
          let s = { ...game.init(sd), live: game.init(sd).live.map(() => 0) };
          s = game.step(s, ev(1, CURL_INPUT_THROW, 0, 0, 632));
          while (s.pts.length === 0) {
            const down = s.phase === CURL_TRAVEL && (how === "all" || (how === "frost" && curlOnFrost(s, 0, s.y[s.active]!)));
            s = game.step(s, s.phase === CURL_TRAVEL && down !== s.sweep > 0 ? ev(s.tick + 1, CURL_INPUT_TAP, down ? 1 : 0) : null);
          }
          return s.y.at(-1)! / CU;
        });
        if (!(at[0]! > at[1]! && at[1]! > at[2]!) || Math.abs(at[1]! - curlRestAt(0, 0, 0, 316, 0, 9).y / CU) > 0.01) carried = false;
        far += at[0]! - at[1]!;
        n++;
      }
      short.push(Math.round(far / n));
    }
    ok(laid, "every stone's frost is the seed's own, past the hog line's far side, with clean ice between the bands");
    ok(carried, "unswept frost leaves a stone short, sweeping it away brings it exactly to its throw, and sweeping clean ice carries it on");
    ok(short.every((v, i) => i === 0 || v > short[i - 1]!) && short[0]! >= 30 && short[3]! <= 330, `a draw left alone stops ${short.join(", ")} cm short (easy to expert)`);
    ok(LEVELS.every((l) => CURL_REDS_V8[l].placed === 2), "the reds are curlRev 8's");

    // What the player is shown is what happens.
    let told = 0;
    let tell = 0;
    let ringed = 0;
    let rings = 0;
    for (const sd of dealt.CURLING9_DEAL.normal.slice(0, 10)) {
      let shown: { x: number; y: number } | null = null;
      feelPlay(sd, "normal", mixed(sd, 1), 90, (s, next) => {
        if (s.phase === CURL_AIM && next.held) {
          const [bx, , c, sx] = next.held as readonly [number, number, number, number];
          const o = curlThrowOutlook(s, sx, bx, 0, c >> 1, c & 1);
          shown = { x: o.x, y: o.y };
        }
        if (s.phase === CURL_TRAVEL && next.phase !== CURL_TRAVEL && shown) {
          const i = next.theirs + next.thrown - 1;
          tell++;
          if (next.x[i]! / CU === shown.x && next.y[i]! / CU === shown.y) told++;
        }
      });
      let ring: { x: number; y: number } | null = null;
      feelPlay(sd, "normal", mixed(sd, 0, "none"), 90, (s, next) => {
        if (s.phase === CURL_TRAVEL && s.travelTicks === 60) {
          const o = curlRunOutlook(s);
          ring = { x: o.x, y: o.y };
        }
        if (s.phase === CURL_TRAVEL && next.phase !== CURL_TRAVEL && ring) {
          const i = next.theirs + next.thrown - 1;
          rings++;
          if (next.x[i]! / CU === ring.x && next.y[i]! / CU === ring.y) ringed++;
          ring = null;
        }
      });
    }
    ok(told === tell && tell >= 40, `the aim's ghost stops exactly where the stone does with its frost swept (${told} of ${tell} throws)`);
    ok(ringed === rings && rings >= 30, `the running ring stops exactly where the stone does with the broom up (${ringed} of ${rings})`);
    let worst = 0;
    for (const x of [-120, -40, 0, 60, 120]) for (const y of [-100, 0, 120, 220]) for (const turn of [0, 1]) for (const sx of [-80, 0, 50]) {
      const c = curlCall(sx, x, y, turn);
      const r = curlRestAt(sx, c.broomX, 0, c.weight, turn, 9);
      worst = Math.max(worst, Math.hypot(r.x / CU - x, r.y / CU - y));
    }
    ok(worst < 3, `the throw called for a place stops there with either turn (${worst.toFixed(1)} cm out at most)`);

    // The push: by distance, the mark always at the same reach, and safe to give up.
    const calls = [160, 240, 316, 420, 600];
    ok(calls.every((c) => push9Weight(PUSH9.call, c) === c && push9Weight(PUSH9.call + PUSH9.hold, c) === c && push9Weight(PUSH9.call - PUSH9.hold, c) === c && Math.abs(push9At(c, c) - PUSH9.call) < 1), "the called weight is always the same push, and holds a little either side");
    ok(calls.every((c) => push9Weight(PUSH9.least - 1, c) === null && push9Weight(PUSH9.most, c)! >= Math.min(1000, c + 500) && Array.from({ length: PUSH9.most - PUSH9.least }, (_, i) => push9Weight(PUSH9.least + i, c)!).every((w, i, a) => i === 0 || w >= a[i - 1]!)), "a push goes on up to a takeout, and let go near where it began it throws nothing");
    ok(push9Lift([{ px: 150, t: 0 }, { px: 150, t: 100 }, { px: 141, t: 190 }], 141, 200) === 150 && push9Lift([{ px: 90, t: 0 }, { px: 150, t: 195 }], 150, 200) === 150, "a finger slipping as it lifts throws what it held, and one still moving throws where it is");

    // The clock, and how long it all takes.
    const p = proof.puzzle("normal", dealt.CURLING9_DEAL.normal[0]!);
    ok(puzzleRunMs(p) === 70_000 && puzzleTimeLimitMs(p) === 73_000, "the shown clock is 70 s");
    ok(puzzleDurationMs(p) >= (CURL9_RUN_TICKS / 60) * 1000 + 3000, "the round is given as long as the longest run");
    let bad = 0;
    let most = 0;
    let least = Infinity;
    let jump = 0;
    let turnJump = 0;
    for (const sd of dealt.CURLING9_DEAL.normal.slice(0, 12)) {
      let eye: number[] | null = null;
      const all = CURL8_CLOCK_TICKS / 4 + CURL9_READ_TICKS - 1;
      const { state } = feelPlay(sd, "normal", mixed(sd, 1), all, (s, next) => {
        const runs = s.phase === CURL_AIM && s.tick + 1 - s.restTick > CURL9_READ_TICKS;
        if (next.clock! - s.clock! !== (runs ? 1 : 0)) bad++;
        if (next.over) return;
        const c = curlPose(next);
        const now = [c.eye.x, c.eye.h, c.eye.z, (Math.atan2(c.eye.h - c.at.h, c.at.z - c.eye.z) * 180) / Math.PI];
        if (eye) {
          jump = Math.max(jump, Math.hypot(now[0]! - eye[0]!, now[1]! - eye[1]!, now[2]! - eye[2]!));
          turnJump = Math.max(turnJump, Math.abs(now[3]! - eye[3]!));
        }
        eye = now;
      });
      if (state.thrown !== CURL8_STONES || state.redNext !== 1) bad++;
      least = Math.min(least, state.tick / 60);
      most = Math.max(most, state.tick / 60);
    }
    ok(bad === 0, "the 70 s run only while the player aims, from a second after the last stone stopped");
    ok(least >= 90 && most <= 112, `a round that uses all its time lasts under two minutes (${least.toFixed(1)} to ${most.toFixed(1)} s, ${CURL9_SLIDE_TICKS / 60} s slides out)`);
    ok(jump <= 0.8 && turnJump <= 2.5, `the camera is never cut: at most ${jump.toFixed(2)} m and ${turnJump.toFixed(1)} degrees between two ticks of play (curlRev 8: 7 m)`);
    const game = curlingGameFor(9, "normal");
    let s = game.init(p.type === "curling" ? p.seed : 1);
    while (!game.isOver(s) && s.tick <= CURL9_RUN_TICKS) s = game.step(s, null);
    ok(s.over === 1 && s.clock === CURL8_CLOCK_TICKS, "left alone, the round ends when the 70 s do");
  },
};
