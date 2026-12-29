/** Curl Champ, curlRev 7: one flowing delivery (23 Dec 2026, docs/gameplay/games/curling.md). */
import { readFileSync } from "node:fs";
import {
  CU, CURL6_RUN_TICKS, CURL7_PAUSE_MS, CURL7_PUSH_DRAW, CURL7_PUSH_MAX, CURL7_RUN_TICKS, CURL7_RUNUP, CURL7_SLIDE_TICKS, CURL7_SWING_TICKS, CURL_AIM, CURL_INPUT_PUSH, CURL_INPUT_TAP, CURL_INPUT_THROW,
  CURL_SLIDE, CURL_START_MAX, CURL_TRAVEL, CURLING_REV_V7 as CURLING_REV, CURLING_REV_V6, CURLING_RUN_TICKS, CURLING_STD_SPEC_V6, CURLING_STD_SPEC_V7, CURLING_STONES, curlDrawZone, curlHeldAt, curlPushWeight, curlRelease, curlRestAt,
  curlingCheckpoint, curlingGameFor, curlingStdParts, HOG_NEAR, pushForWeight, type CurlingState,
} from "../../src/lib/arcade/curling";
import { BrushMeter, CURL7_FIRST_STROKE_PX, CURL7_HOOK_DEG, CURL7_RAIL_K, CURL7_STONE_ROW, CURL7_STROKE_PX, curlHook } from "../../src/lib/arcade/curlingHand";
import { CURL_VIEW_AIM, curlProject, curlUnproject } from "../../src/lib/arcade/curling.renderer";
import { CURL_CAM_AIM, CURL_RAIL_Z, curlPose, curlShot, type CurlPose } from "../../src/lib/arcade/curlingView";
import type { ArcadeInputEvent } from "../../src/lib/arcade/engine";
import { SPORTS_CHECKPOINT_INTERVAL } from "../../src/lib/arcade/sportsKit";
import { puzzleDurationMs, puzzleRunMs, puzzleTimeLimitMs } from "../../src/lib/duel/catalogue";
import * as dealt from "../../src/lib/duel/curlingDealV6.server";
import type { PuzzleData } from "../../src/lib/duel/types";
import type { Plans } from "../sports-gameplay-curling-plans";
import { LEVELS, type GameplayProof, type Level } from "../sports-gameplay/proof";

/** curlRev 6's perfect plans: the same throws do the same here. */
const plans = JSON.parse(readFileSync(new URL("../fixtures/curling-witness-v6.json", import.meta.url), "utf8")) as Plans;
const AIM_TICKS = 150;
const PUSH_TICKS = 18;

type Throw = readonly [bx: number, by: number, weight: number, turn: number, startX: number, strokes: number];
const ev = (t: number, k: number, a: number, b = 0, c = 0, d = 0): ArcadeInputEvent => ({ t, k, a, b, c, d });

/** Plays throws as a finger does (on curlRev 7 each with its push-off), a stroke every 8 ticks from 60 ticks into the slide. */
export function curl7Play(seed: number, level: Level, throws: readonly Throw[], rev: number = CURLING_REV, wait = AIM_TICKS): { events: ArcadeInputEvent[]; state: CurlingState } {
  const game = curlingGameFor(rev, level);
  let s = game.init(seed);
  const events: ArcadeInputEvent[] = [];
  let ready = -1;
  let k = 0;
  while (!game.isOver(s)) {
    let e: ArcadeInputEvent | null = null;
    const t = throws[k];
    if (s.phase === CURL_AIM && t) {
      if (ready < 0) ready = s.tick;
      const left = ready + wait - s.tick;
      if (left <= 0) {
        e = ev(s.tick + 1, CURL_INPUT_THROW, t[0], t[1], t[2] * 2 + t[3], t[4]);
        k++;
        ready = -1;
      } else if (rev >= 7 && left <= PUSH_TICKS && left % 2 === 0) e = ev(s.tick + 1, CURL_INPUT_PUSH, Math.round(((PUSH_TICKS + 2 - left) * CURL7_PUSH_MAX) / (PUSH_TICKS + 2)), t[4]);
    } else if (s.phase === CURL_TRAVEL && k > 0 && s.travelTicks >= 60 && s.travelTicks % 8 === 0 && (s.travelTicks - 60) / 8 < throws[k - 1]![5]) e = ev(s.tick + 1, CURL_INPUT_TAP, 1);
    if (e) events.push(e);
    s = game.step(s, e);
  }
  return { events, state: s };
}
const sheet = (s: CurlingState) => JSON.stringify([s.x, s.y, s.live, s.team, s.curl, s.pts, s.four, s.sweeps, s.hits, curlingStdParts(s)!.map((p) => p.points)]);
const plan = (level: Level, seed: number): Throw[] | null => plans[level][seed]?.map(([bx, weight, turn]) => [bx, 0, weight, turn, 0, 0] as const) ?? null;

export const proof: GameplayProof = {
  type: "curling",
  field: "curlRev",
  rev: CURLING_REV,
  laterPin: "arcadePreB",
  spec: CURLING_STD_SPEC_V7,
  game: (level) => curlingGameFor(CURLING_REV, level),
  checkpoint: curlingCheckpoint,
  keys: ["tick", "checksum"],
  interval: SPORTS_CHECKPOINT_INTERVAL,
  parts: curlingStdParts,
  puzzle: (level, seed) => ({ type: "curling", seed, curlRev: CURLING_REV, pauseMs: CURL7_PAUSE_MS, ...(level === "normal" ? {} : { level }) }) as PuzzleData,
  oracle: (level, seed) => {
    const p = plan(level, seed);
    return p ? curl7Play(seed, level, p).events : null;
  },
  seeds: (level) => dealt.CURLING_DEAL[level],
  dealFile: "src/lib/duel/curlingDealV6.server.ts",
  dealName: "curling",
  candidates: 60,
  rules(ok) {
    ok(CURLING_REV === 7 && JSON.stringify({ ...CURLING_STD_SPEC_V7, rev: 0 }) === JSON.stringify({ ...CURLING_STD_SPEC_V6, rev: 0 }), "scoring is curlRev 6's");
    const seed = dealt.CURLING_DEAL.normal[0]!;

    // The same throws, starts and strokes do exactly what they do on curlRev 6.
    let same = 0;
    let runs = 0;
    for (const level of LEVELS) dealt.CURLING_DEAL[level].slice(0, 6).forEach((sd, n) => {
      const mixed = Array.from({ length: CURLING_STONES }, (_, i): Throw => [((sd >> i) % 97) - 48, ((n * 31 + i * 17) % 120) - 60, 240 + (((sd >> (i + 3)) + i * 53) % 420), (n + i) & 1, (((sd >> (i + 1)) % 101) * 2 - 100) % (CURL_START_MAX + 1), (i * n) % 14]);
      for (const t of [plan(level, sd)!, mixed]) {
        runs++;
        const a = curl7Play(sd, level, t).state;
        const b = curl7Play(sd, level, t, CURLING_REV_V6).state;
        if (sheet(a) === sheet(b) && a.clock === b.clock) same++;
      }
    });
    ok(same === runs, `the same throws and strokes leave the same sheet, score and clock as curlRev 6 (${same} of ${runs} rounds)`);

    // The delivery, tick by tick.
    const game = curlingGameFor(CURLING_REV, "normal");
    const idle = (s: CurlingState, n: number) => { for (let i = 0; i < n; i++) s = game.step(s, null); return s; };
    const s0 = idle(game.init(seed), 30);
    const off = game.step(s0, ev(31, CURL_INPUT_PUSH, 30, 20));
    ok(off.phase === CURL_AIM && off.out! > 0 && off.swing === 1 && game.score(off) === 0 && off.clock === 31, "the push moves the hero and the stone on its own tick, scores nothing and is on the player's clock");
    let back = idle(game.step(off, ev(32, CURL_INPUT_PUSH, 0, 20)), 40);
    ok(back.out === 0 && back.swing === 0 && back.thrown === 0 && curlShot(back) === "aim", "a push let go without a throw takes him back to his place");
    back = game.step(s0, ev(31, CURL_INPUT_THROW, 0, 0, 632, 0));
    ok(back.phase === CURL_SLIDE && back.thrown === 0, "the lift starts the slide");
    let s = back;
    let ticks = 0;
    while (s.phase === CURL_SLIDE) { s = game.step(s, ev(s.tick + 1, CURL_INPUT_TAP, 1)); ticks++; }
    ok(ticks === CURL7_SLIDE_TICKS && s.clock === back.clock && s.sweeps === 0 && s.thrown === 1 && s.phase === CURL_TRAVEL, `he lets go ${CURL7_SLIDE_TICKS} ticks later, off the player's clock`);
    ok(s.y[s.active] === HOG_NEAR * CU && game.step(s, null).y[s.active]! < HOG_NEAR * CU, "at the near hog line");

    // The slide out: always forward, and onto the hog line at the stone's own pace and line, whatever the push and power.
    let forward = true;
    let gap = 0;
    let bend = 0;
    let lens = 0;
    for (const weight of [1, 150, 316, 600, 1000]) for (const pushed of [0, 20, CURL7_PUSH_MAX]) for (const [sx, bx] of [[0, 0], [100, -60], [-80, 90]] as const) {
      let q = s0;
      for (let i = 0; i < 12; i++) q = game.step(q, pushed ? ev(q.tick + 1, CURL_INPUT_PUSH, Math.max(1, Math.round((pushed * (i + 1)) / 12)), sx) : null);
      q = game.step(q, ev(q.tick + 1, CURL_INPUT_THROW, bx, 0, weight * 2, sx));
      let pose = curlPose(q);
      let last = 0;
      while (q.phase === CURL_SLIDE) {
        const out = q.out!;
        const next = game.step(q, null);
        if (next.phase === CURL_SLIDE) {
          if (next.out! < out) forward = false;
        } else last = CURL7_RUNUP * CU - out;
        const here = next.phase === CURL_SLIDE ? curlHeldAt(next, { broomX: 0, broomY: 0 }) : { x: next.x[next.active]! / CU, y: next.y[next.active]! / CU };
        if (next.phase !== CURL_SLIDE) bend = Math.max(bend, Math.abs(here.x - sx), Math.abs(here.y - HOG_NEAR));
        const p = curlPose(next);
        if (next.phase === CURL_SLIDE || next.phase === CURL_TRAVEL) lens = Math.max(lens, next.swing === CURL7_SWING_TICKS || next.phase === CURL_TRAVEL ? Math.abs(p.eye.z - pose.eye.z) : 0);
        pose = p;
        q = next;
      }
      const v = curlRelease(bx, 0, weight, sx, 7);
      gap = Math.max(gap, Math.abs(last - Math.hypot(v.vx, v.vy)) / CU);
    }
    ok(forward, "the stone only ever goes forward on the way to the line");
    ok(gap < 0.5, `and is at its own release speed there (${gap.toFixed(2)} cm a tick out at most)`);
    ok(bend < 0.01, "on the start and line it was aimed from");
    ok(lens < 0.25, `the camera goes out with it (${lens.toFixed(2)} m a tick at most) and carries on at the release`);

    // The camera's swing from the aim to behind him.
    const pose = (swing: number): CurlPose => curlPose({ ...s0, swing, out: 0, pushX: 0 });
    ok(JSON.stringify(curlPose(s0)) === JSON.stringify(CURL_CAM_AIM), "aiming, the camera is the signed one");
    ok(Math.abs(pose(1).eye.z - CURL_CAM_AIM.eye.z) < 0.3 && pose(CURL7_SWING_TICKS).eye.z < -CURL7_RUNUP / 100 - 5, "it leaves the aim gently and ends behind the hero");

    // The finger.
    let trip = 0;
    for (let w = 1; w <= 1000; w += 3) trip = Math.max(trip, Math.abs(curlPushWeight(pushForWeight(w)) - w));
    ok(trip <= 1 && curlPushWeight(100) === 1 && curlPushWeight(9000) === 1000, "every power on the bar has its push, held to the bar's ends");
    const speed = (w: number) => { const v = curlRelease(0, 0, w, 0, 7); return Math.hypot(v.vx, v.vy); };
    const soft = [900, 1000, 1200, 1600].every((v) => { const more = speed(curlPushWeight(v * 1.1)) / speed(curlPushWeight(v)); return more > 1.015 && more < 1.03; });
    ok(soft, "a push 10% faster throws about 2.5% faster");
    const zone = curlDrawZone(0, 0, 0, 0, 7)!;
    ok(zone.tee === curlDrawZone(0, 0, 0, 0, 6)!.tee && Math.abs(curlPushWeight(CURL7_PUSH_DRAW) - zone.tee) <= 3, "an even push is a draw to the tee");
    const swipe = (deg: number, wobble = 0) => Array.from({ length: 25 }, (_, i) => {
      const t = i * 10;
      const late = Math.max(0, t - 160);
      const a = (deg * Math.PI) / 180;
      return { t, x: late * Math.sin(a) + wobble * Math.sin(t / 30), y: -Math.min(t, 160) - late * Math.cos(a) };
    });
    ok(curlHook(swipe(0)) === null && curlHook(swipe(CURL7_HOOK_DEG - 8)) === null && curlHook(swipe(8, 2)) === null, "a straight push, or a thumb's gentle arc, keeps the turn picked");
    ok(curlHook(swipe(40)) === 0 && curlHook(swipe(-40)) === 1, "a hook right turns it In, a hook left Out");
    ok(curlRestAt(0, 0, 0, 316, 0, 7).x > 60 * CU && curlRestAt(0, 0, 0, 316, 1, 7).x < -60 * CU, "and the stone curls the way the push hooked");
    const rub = new BrushMeter(0, 0);
    let strokes = 0;
    for (let x = 0; x <= 24 + CURL7_STROKE_PX * 3; x += 2) if (rub.move(x, 0, true)) strokes++;
    ok(strokes === 4 && CURL7_FIRST_STROKE_PX < CURL7_STROKE_PX && ![...Array(200)].some((_, i) => new BrushMeter(0, 0).move(i * 3, 0, false)), "each stroke's length on the ice ahead of the stone is one stroke, and none behind it");
    let off2 = 0;
    for (let bx = -180; bx <= 180; bx += 20) for (let by = -180; by <= 180; by += 20) {
      const p = curlProject(bx, by, CURL_VIEW_AIM);
      const q = curlUnproject(p.sx, p.sy, CURL_VIEW_AIM)!;
      off2 = Math.max(off2, Math.hypot(q.x - bx, q.y - by), p.sy >= CURL7_STONE_ROW ? 99 : 0);
    }
    ok(off2 < 0.01, "a finger on the house is that place on the sheet");
    const rail = curlProject(0, HOG_NEAR - CURL_RAIL_Z * 100, CURL_VIEW_AIM);
    ok(rail.sy > CURL7_STONE_ROW + 60 && rail.k === CURL7_RAIL_K, "the start rail is the stone's part of the screen, and the stone stays under the finger");

    // The clock.
    const p = proof.puzzle("normal", seed);
    ok(puzzleRunMs(p) === 120_000 && puzzleTimeLimitMs(p) === 123_000, "the shown clock is 120 s");
    ok(CURL7_RUN_TICKS === CURL6_RUN_TICKS + CURLING_STONES * CURL7_SLIDE_TICKS && puzzleDurationMs(p) >= (CURL7_RUN_TICKS / 60) * 1000 + 3000, `the round can last ${(CURLING_STONES * CURL7_SLIDE_TICKS) / 60} s longer than curlRev 6's, and is given it`);
    let late = game.init(seed);
    while (late.clock! < CURLING_RUN_TICKS - 5) late = game.step(late, null);
    late = game.step(late, ev(late.tick + 1, CURL_INPUT_THROW, 0, 0, 632, 0));
    while (!game.isOver(late) && late.tick <= CURL7_RUN_TICKS) late = game.step(late, null);
    ok(late.over === 1 && late.pts.length === 1, "a stone let go before time runs out is slid out, thrown and counted");
  },
};
